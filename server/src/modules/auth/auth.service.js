import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/AppError.js';
import { usersRepository } from '../users/users.repository.js';
import { systemLogsService } from '../system-logs/systemLogs.service.js';

// hash giả để so sánh khi email không tồn tại, tránh lộ email qua thời gian phản hồi
const DUMMY_HASH = bcrypt.hashSync('dummy-password', 10);

const toPublic = ({ password_hash: _omit, ...user }) => user;
const signToken = (userId) => jwt.sign({ sub: String(userId) }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
const emailTaken = () => new AppError(409, 'EMAIL_TAKEN', 'Email đã được đăng ký');

export const authService = {
  async register({ email, password, name }, ipAddress = null) {
    if (await usersRepository.findByEmail(email)) throw emailTaken();
    const passwordHash = await bcrypt.hash(password, 10);
    let id;
    try {
      id = await usersRepository.create({ email, passwordHash, name });
    } catch (err) {
      if (err?.code === 'ER_DUP_ENTRY') throw emailTaken(); // hai request đồng thời
      throw err;
    }
    const user = await usersRepository.findByIdWithAccess(id);
    await systemLogsService.record({
      userId: id,
      actionType: 'REGISTER',
      moduleCode: 'CN09',
      targetType: 'USER',
      targetId: id,
      description: `Đăng ký tài khoản ${email}`,
      ipAddress,
    });
    return { user: toPublic(user), token: signToken(id) };
  },

  async login({ email, password }, ipAddress = null) {
    const user = await usersRepository.findByEmail(email);
    const ok = await bcrypt.compare(password, user?.password_hash ?? DUMMY_HASH);
    if (!user || !ok) {
      await systemLogsService.record({
        userId: user?.id ?? null,
        actionType: 'LOGIN_FAILED',
        moduleCode: 'CN09',
        targetType: 'USER',
        targetId: user?.id ?? null,
        description: `Đăng nhập thất bại với email ${email}`,
        ipAddress,
      });
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Email hoặc mật khẩu không đúng');
    }
    if (user.status !== 'ACTIVE') {
      throw new AppError(403, 'ACCOUNT_LOCKED', 'Tài khoản đã bị khóa hoặc ngừng hoạt động');
    }
    await usersRepository.updateLastLogin(user.id);
    const fullUser = await usersRepository.findByIdWithAccess(user.id);
    await systemLogsService.record({
      userId: user.id,
      actionType: 'LOGIN',
      moduleCode: 'CN09',
      targetType: 'USER',
      targetId: user.id,
      description: `Đăng nhập thành công (${email})`,
      ipAddress,
    });
    return { user: toPublic(fullUser), token: signToken(user.id) };
  },

  async me(userId) {
    const user = await usersRepository.findByIdWithAccess(userId);
    if (!user) throw new AppError(401, 'UNAUTHORIZED', 'Tài khoản không còn tồn tại');
    if (user.status !== 'ACTIVE') {
      throw new AppError(403, 'ACCOUNT_LOCKED', 'Tài khoản đã bị khóa hoặc ngừng hoạt động');
    }
    return toPublic(user);
  },

  async logout(userId, ipAddress = null) {
    await systemLogsService.record({
      userId,
      actionType: 'LOGOUT',
      moduleCode: 'CN09',
      targetType: 'USER',
      targetId: userId,
      description: 'Đăng xuất khỏi hệ thống',
      ipAddress,
    });
    return { message: 'Đăng xuất thành công' };
  },

  async changePassword(userId, { currentPassword, newPassword }, ipAddress = null) {
    const user = await usersRepository.findById(userId);
    if (!user) throw new AppError(401, 'UNAUTHORIZED', 'Tài khoản không còn tồn tại');
    if (user.status !== 'ACTIVE') {
      throw new AppError(403, 'ACCOUNT_LOCKED', 'Tài khoản đã bị khóa hoặc ngừng hoạt động');
    }
    const ok = await bcrypt.compare(currentPassword, user.password_hash);
    if (!ok) {
      throw new AppError(400, 'INVALID_PASSWORD', 'Mật khẩu hiện tại không đúng');
    }
    const newHash = await bcrypt.hash(newPassword, 10);
    await usersRepository.updatePasswordHash(userId, newHash);
    await systemLogsService.record({
      userId,
      actionType: 'CHANGE_PASSWORD',
      moduleCode: 'CN09',
      targetType: 'USER',
      targetId: userId,
      description: 'Đổi mật khẩu tài khoản cá nhân',
      ipAddress,
    });
    return { message: 'Đổi mật khẩu thành công' };
  },
};
