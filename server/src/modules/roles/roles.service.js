import { AppError } from '../../utils/AppError.js';
import { rolesRepository } from './roles.repository.js';
import { systemLogsService } from '../system-logs/systemLogs.service.js';

export const rolesService = {
  async list() {
    return rolesRepository.findAllWithPermissions();
  },

  async listPermissions() {
    return rolesRepository.findAllPermissions();
  },

  async updatePermissions(roleId, { permissionIds }, actorId, ipAddress) {
    const role = await rolesRepository.findById(roleId);
    if (!role) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy vai trò');
    await rolesRepository.replacePermissions(roleId, permissionIds);
    await systemLogsService.record({
      userId: actorId,
      actionType: 'UPDATE_ROLE_PERMISSIONS',
      moduleCode: 'CN09',
      targetType: 'ROLE',
      targetId: roleId,
      description: `Cập nhật quyền cho vai trò ${role.code}: [${permissionIds.join(', ')}]`,
      ipAddress,
    });
    const all = await rolesRepository.findAllWithPermissions();
    return all.find((r) => r.id === roleId);
  },
};
