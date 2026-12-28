import { AppError } from '../../utils/AppError.js';
import { projectsRepository } from './projects.repository.js';
import { hrRepository } from '../hr/hr.repository.js';
import { systemLogsService } from '../system-logs/systemLogs.service.js';

const isDirector = (actor) => actor.roles.includes('DIRECTOR');
const hasCompanyProjectView = (actor) => actor.roles.includes('DIRECTOR') || actor.roles.includes('ACCOUNTANT');

async function ensureProjectAccess(projectId, actor) {
  const project = await projectsRepository.findProjectById(projectId);
  if (!project) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy công trình');
  if (hasCompanyProjectView(actor)) return project;
  const assigned = await projectsRepository.isUserManagerOfProject(projectId, actor.id);
  if (!assigned) {
    throw new AppError(403, 'FORBIDDEN', 'Bạn không phụ trách công trình này');
  }
  return project;
}

export const projectsService = {
  async listProposals(filters, actor) {
    return projectsRepository.findAllProposals({ ...filters, userId: actor.id, isDirector: isDirector(actor) });
  },

  async createProposal(data, actorId, ipAddress) {
    const id = await projectsRepository.createProposal(data, actorId);
    await systemLogsService.record({
      userId: actorId,
      actionType: 'CREATE_PROJECT_PROPOSAL',
      moduleCode: 'CN01',
      targetType: 'PROJECT_PROPOSAL',
      targetId: id,
      description: `Tạo đề xuất công trình: ${data.project_name}`,
      ipAddress,
    });
    return projectsRepository.findProposalById(id);
  },

  async approveProposal(id, { review_note }, actorId, ipAddress) {
    const proposal = await projectsRepository.findProposalById(id);
    if (!proposal) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đề xuất');
    if (proposal.status !== 'CHO_DUYET') {
      throw new AppError(422, 'INVALID_STATUS', 'Đề xuất đã được xử lý trước đó');
    }
    const projectId = await projectsRepository.approveProposalAndCreateProject(proposal, actorId, review_note);
    await systemLogsService.record({
      userId: actorId,
      actionType: 'APPROVE_PROJECT_PROPOSAL',
      moduleCode: 'CN01',
      targetType: 'PROJECT',
      targetId: projectId,
      description: `Phê duyệt đề xuất ${proposal.proposal_code} → tạo công trình #${projectId}`,
      ipAddress,
    });
    return projectsRepository.findProjectById(projectId);
  },

  async rejectProposal(id, { review_note }, actorId, ipAddress) {
    const proposal = await projectsRepository.findProposalById(id);
    if (!proposal) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đề xuất');
    if (proposal.status !== 'CHO_DUYET') {
      throw new AppError(422, 'INVALID_STATUS', 'Đề xuất đã được xử lý trước đó');
    }
    await projectsRepository.rejectProposal(id, actorId, review_note);
    await systemLogsService.record({
      userId: actorId,
      actionType: 'REJECT_PROJECT_PROPOSAL',
      moduleCode: 'CN01',
      targetType: 'PROJECT_PROPOSAL',
      targetId: id,
      description: `Từ chối đề xuất ${proposal.proposal_code}: ${review_note}`,
      ipAddress,
    });
    return projectsRepository.findProposalById(id);
  },

  async listProjects(filters, actor) {
    return projectsRepository.findAllProjects({ ...filters, userId: actor.id, isDirector: hasCompanyProjectView(actor) });
  },

  async getProjectById(id, actor) {
    const project = await ensureProjectAccess(id, actor);
    const managers = await projectsRepository.findManagersByProject(id);
    return { ...project, managers };
  },

  async updateProject(id, data, actor, ipAddress) {
    const project = await ensureProjectAccess(id, actor);
    if (project.status === 'DA_DONG') {
      throw new AppError(422, 'PROJECT_CLOSED', 'Công trình đã đóng, không thể chỉnh sửa');
    }
    await projectsRepository.updateProject(id, data, actor.id);
    await systemLogsService.record({
      userId: actor.id,
      actionType: 'UPDATE_PROJECT',
      moduleCode: 'CN01',
      targetType: 'PROJECT',
      targetId: id,
      description: `Cập nhật công trình ${project.project_code}`,
      ipAddress,
    });
    return this.getProjectById(id, actor);
  },

  async updateStatus(id, { status, reason }, actor, ipAddress) {
    const project = await ensureProjectAccess(id, actor);
    if (project.status === 'DA_DONG') {
      throw new AppError(422, 'PROJECT_CLOSED', 'Công trình đã đóng');
    }
    if (status === 'TAM_DUNG' && !reason) {
      throw new AppError(400, 'REASON_REQUIRED', 'Tạm dừng công trình phải có lý do');
    }
    await projectsRepository.updateProjectStatus(id, project.status, status, reason, actor.id);
    await systemLogsService.record({
      userId: actor.id,
      actionType: 'CHANGE_PROJECT_STATUS',
      moduleCode: 'CN01',
      targetType: 'PROJECT',
      targetId: id,
      description: `Đổi trạng thái ${project.project_code}: ${project.status} → ${status}`,
      ipAddress,
    });
    return this.getProjectById(id, actor);
  },

  async assignManager(id, data, actorId, ipAddress) {
    const project = await projectsRepository.findProjectById(id);
    if (!project) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy công trình');
    if (project.status === 'DA_DONG') {
      throw new AppError(422, 'PROJECT_CLOSED', 'Công trình đã đóng');
    }
    const emp = await hrRepository.findEmployeeById(data.employee_id);
    if (!emp || emp.status !== 'ACTIVE') {
      throw new AppError(422, 'INVALID_EMPLOYEE', 'Nhân viên không tồn tại hoặc không còn hoạt động');
    }
    await projectsRepository.assignManager(id, data, actorId);
    await systemLogsService.record({
      userId: actorId,
      actionType: 'ASSIGN_PROJECT_MANAGER',
      moduleCode: 'CN01',
      targetType: 'PROJECT',
      targetId: id,
      description: `Phân công ${emp.full_name} (${data.manager_type}) cho công trình ${project.project_code}`,
      ipAddress,
    });
    return projectsRepository.findManagersByProject(id);
  },

  async closeProject(id, actorId, ipAddress) {
    const project = await projectsRepository.findProjectById(id);
    if (!project) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy công trình');
    if (project.status !== 'HOAN_THANH') {
      throw new AppError(422, 'NOT_COMPLETED', 'Chỉ được đóng công trình đang ở trạng thái Hoàn thành');
    }
    await projectsRepository.closeProject(id, actorId);
    await systemLogsService.record({
      userId: actorId,
      actionType: 'CLOSE_PROJECT',
      moduleCode: 'CN01',
      targetType: 'PROJECT',
      targetId: id,
      description: `Đóng công trình ${project.project_code}`,
      ipAddress,
    });
    return projectsRepository.findProjectById(id);
  },

  async getHistory(id, actor) {
    await ensureProjectAccess(id, actor);
    return projectsRepository.findHistory(id);
  },
};
