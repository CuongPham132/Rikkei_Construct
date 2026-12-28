import { AppError } from '../utils/AppError.js';
import { usersRepository } from '../modules/users/users.repository.js';

/**
 * Kiểm tra tài khoản tồn tại và đang hoạt động (ACTIVE).
 * Gắn req.user = { id, status, roles, permissions }.
 */
export async function requireActiveUser(req, _res, next) {
  try {
    const user = await usersRepository.findByIdWithAccess(req.user.id);
    if (!user) {
      return next(new AppError(401, 'UNAUTHORIZED', 'Tài khoản không còn tồn tại'));
    }
    if (user.status !== 'ACTIVE') {
      return next(new AppError(403, 'ACCOUNT_LOCKED', 'Tài khoản đã bị khóa hoặc ngừng hoạt động'));
    }
    req.user = {
      id: user.id,
      status: user.status,
      roles: user.roles,
      permissions: user.permissions,
    };
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Kiểm tra người dùng có ít nhất một vai trò trong danh sách cho phép.
 * @param  {...string} allowedRoles
 */
export function requireRole(...allowedRoles) {
  return (req, _res, next) => {
    const roles = req.user?.roles ?? [];
    if (!allowedRoles.some((r) => roles.includes(r))) {
      return next(new AppError(403, 'FORBIDDEN', 'Bạn không có vai trò phù hợp để thực hiện thao tác này'));
    }
    next();
  };
}

/**
 * Kiểm tra người dùng có ít nhất một quyền chức năng trong danh sách cho phép.
 * @param  {...string} requiredPermissions
 */
export function requirePermission(...requiredPermissions) {
  return (req, _res, next) => {
    const permissions = req.user?.permissions ?? [];
    if (!requiredPermissions.some((p) => permissions.includes(p))) {
      return next(new AppError(403, 'FORBIDDEN', 'Bạn không có quyền thực hiện chức năng này'));
    }
    next();
  };
}
