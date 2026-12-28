import bcrypt from 'bcryptjs';
import { AppError } from '../../utils/AppError.js';
import { usersRepository } from '../users/users.repository.js';
import { accountsRepository } from './accounts.repository.js';
import { systemLogsService } from '../system-logs/systemLogs.service.js';

const toPublic = ({ password_hash: _omit, ...user }) => user;

export const accountsService = {
  async list(filters) {
    return accountsRepository.findAll(filters);
  },

  async getById(id) {
    const user = await usersRepository.findByIdWithAccess(id);
    if (!user) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy tài khoản');
    return toPublic(user);
  },

  async create({ email, password, name, roleIds }, actorId, ipAddress) {
    if (await usersRepository.findByEmail(email)) {
      throw new AppError(409, 'EMAIL_TAKEN', 'Email đã tồn tại');
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const id = await usersRepository.create({ email, passwordHash, name });
    if (roleIds.length > 0) {
      await accountsRepository.replaceRoles(id, roleIds);
    }
    await systemLogsService.record({
      userId: actorId,
      actionType: 'CREATE_ACCOUNT',
      moduleCode: 'CN09',
      targetType: 'USER',
      targetId: id,
      description: `Tạo tài khoản ${email}`,
      ipAddress,
    });
    return this.getById(id);
  },

  async update(id, { email, name }, actorId, ipAddress) {
    const existing = await usersRepository.findById(id);
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy tài khoản');
    const byEmail = await usersRepository.findByEmail(email);
    if (byEmail && byEmail.id !== id) {
      throw new AppError(409, 'EMAIL_TAKEN', 'Email đã được sử dụng bởi tài khoản khác');
    }
    await accountsRepository.updateProfile(id, { email, name });
    await systemLogsService.record({
      userId: actorId,
      actionType: 'UPDATE_ACCOUNT',
      moduleCode: 'CN09',
      targetType: 'USER',
      targetId: id,
      description: `Cập nhật tài khoản #${id} (${email})`,
      ipAddress,
    });
    return this.getById(id);
  },

  async updateStatus(id, { status, reason }, actorId, ipAddress) {
    if (id === actorId && status !== 'ACTIVE') {
      throw new AppError(400, 'CANNOT_LOCK_SELF', 'Không thể tự khóa tài khoản đang đăng nhập');
    }
    const existing = await usersRepository.findById(id);
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy tài khoản');
    await accountsRepository.updateStatus(id, status);
    await systemLogsService.record({
      userId: actorId,
      actionType: status === 'ACTIVE' ? 'UNLOCK_ACCOUNT' : 'LOCK_ACCOUNT',
      moduleCode: 'CN09',
      targetType: 'USER',
      targetId: id,
      description: `Đổi trạng thái tài khoản #${id} thành ${status}${reason ? `: ${reason}` : ''}`,
      ipAddress,
    });
    return this.getById(id);
  },

  async assignRoles(id, { roleIds }, actorId, ipAddress) {
    const existing = await usersRepository.findById(id);
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy tài khoản');
    await accountsRepository.replaceRoles(id, roleIds);
    await systemLogsService.record({
      userId: actorId,
      actionType: 'ASSIGN_ROLES',
      moduleCode: 'CN09',
      targetType: 'USER',
      targetId: id,
      description: `Cập nhật vai trò cho tài khoản #${id}: [${roleIds.join(', ')}]`,
      ipAddress,
    });
    return this.getById(id);
  },
};
