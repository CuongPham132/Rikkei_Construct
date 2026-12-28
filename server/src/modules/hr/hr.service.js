import { AppError } from '../../utils/AppError.js';
import { query } from '../../config/db.js';
import { hrRepository } from './hr.repository.js';
import { systemLogsService } from '../system-logs/systemLogs.service.js';

export const hrService = {
  async listEmployees(filters) {
    return hrRepository.findAllEmployees(filters);
  },

  async getEmployee(id, actor) {
    const emp = await hrRepository.findEmployeeById(id);
    if (!emp) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy nhân viên');
    const canViewAll = actor.permissions.includes('CN05_VIEW');
    if (!canViewAll && emp.user_id !== actor.id) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn chỉ được xem hồ sơ cá nhân của mình');
    }
    return emp;
  },

  async createEmployee(data, actorId, ipAddress) {
    if (await hrRepository.findEmployeeByCode(data.employee_code)) {
      throw new AppError(409, 'EMPLOYEE_CODE_TAKEN', 'Mã nhân viên đã tồn tại');
    }
    const id = await hrRepository.createEmployee(data);
    await systemLogsService.record({
      userId: actorId,
      actionType: 'CREATE_EMPLOYEE',
      moduleCode: 'CN05',
      targetType: 'EMPLOYEE',
      targetId: id,
      description: `Tạo hồ sơ nhân viên ${data.employee_code} - ${data.full_name}`,
      ipAddress,
    });
    return hrRepository.findEmployeeById(id);
  },

  async updateEmployee(id, data, actorId, ipAddress) {
    const existing = await hrRepository.findEmployeeById(id);
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy nhân viên');
    await hrRepository.updateEmployee(id, data);
    await systemLogsService.record({
      userId: actorId,
      actionType: 'UPDATE_EMPLOYEE',
      moduleCode: 'CN05',
      targetType: 'EMPLOYEE',
      targetId: id,
      description: `Cập nhật hồ sơ nhân viên ${existing.employee_code}`,
      ipAddress,
    });
    return hrRepository.findEmployeeById(id);
  },

  async updateEmployeeStatus(id, { status }, actorId, ipAddress) {
    const existing = await hrRepository.findEmployeeById(id);
    if (!existing) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy nhân viên');
    await hrRepository.updateEmployeeStatus(id, status);
    await systemLogsService.record({
      userId: actorId,
      actionType: 'UPDATE_EMPLOYEE_STATUS',
      moduleCode: 'CN05',
      targetType: 'EMPLOYEE',
      targetId: id,
      description: `Đổi trạng thái nhân viên ${existing.employee_code} thành ${status}`,
      ipAddress,
    });
    return hrRepository.findEmployeeById(id);
  },

  async listAssignments(filters) {
    return hrRepository.findAssignments(filters);
  },

  async assignToProject(data, actorId, ipAddress) {
    const emp = await hrRepository.findEmployeeById(data.employee_id);
    if (!emp) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy nhân viên');
    if (emp.status !== 'ACTIVE') {
      throw new AppError(422, 'EMPLOYEE_NOT_ACTIVE', 'Nhân viên đã nghỉ việc hoặc tạm nghỉ, không thể phân công mới');
    }
    const [proj] = await query('SELECT id, status FROM projects WHERE id = ? LIMIT 1', [data.project_id]);
    if (!proj) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy công trình');
    if (proj.status === 'DA_DONG') {
      throw new AppError(422, 'PROJECT_CLOSED', 'Công trình đã đóng, không thể phân công thêm');
    }
    if (await hrRepository.findActiveAssignment(data.project_id, data.employee_id)) {
      throw new AppError(409, 'ALREADY_ASSIGNED', 'Nhân viên đang được phân công tại công trình này');
    }
    const id = await hrRepository.createAssignment(data, actorId);
    await systemLogsService.record({
      userId: actorId,
      actionType: 'ASSIGN_EMPLOYEE_PROJECT',
      moduleCode: 'CN05',
      targetType: 'PROJECT_ASSIGNMENT',
      targetId: id,
      description: `Phân công nhân viên ${emp.employee_code} vào công trình #${data.project_id}`,
      ipAddress,
    });
    return { id };
  },

  async endAssignment(id, actorId, ipAddress) {
    const ok = await hrRepository.endAssignment(id);
    if (!ok) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy phân công đang hoạt động');
    await systemLogsService.record({
      userId: actorId,
      actionType: 'END_EMPLOYEE_PROJECT',
      moduleCode: 'CN05',
      targetType: 'PROJECT_ASSIGNMENT',
      targetId: id,
      description: `Kết thúc phân công #${id}`,
      ipAddress,
    });
    return { message: 'Đã kết thúc phân công' };
  },
};
