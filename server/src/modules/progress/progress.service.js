import { AppError } from '../../utils/AppError.js';
import { progressRepository } from './progress.repository.js';
import { projectsRepository } from '../projects/projects.repository.js';
import { hrRepository } from '../hr/hr.repository.js';

const isDirector = (actor) => actor.roles.includes('DIRECTOR');

async function ensureManagerOfProject(projectId, actor) {
  if (isDirector(actor)) return;
  const ok = await projectsRepository.isUserManagerOfProject(projectId, actor.id);
  if (!ok) throw new AppError(403, 'FORBIDDEN', 'Bạn không phụ trách công trình này');
}

export const progressService = {
  async listCategories(projectId) {
    return progressRepository.findCategoriesByProject(projectId);
  },

  async createCategory(data, actor) {
    await ensureManagerOfProject(data.project_id, actor);
    const id = await progressRepository.createCategory(data);
    return progressRepository.findCategoryById(id);
  },

  async listTasks(filters) {
    return progressRepository.findTasks(filters);
  },

  async myTasks(actor) {
    const emp = await hrRepository.findEmployeeByUserId(actor.id);
    if (!emp) return [];
    return progressRepository.findMyTasks(emp.id);
  },

  async createTask(data, actor) {
    await ensureManagerOfProject(data.project_id, actor);
    const cat = await progressRepository.findCategoryById(data.work_category_id);
    if (!cat || cat.project_id !== data.project_id) {
      throw new AppError(400, 'INVALID_CATEGORY', 'Hạng mục không thuộc công trình này');
    }
    if (data.is_extra && !data.extra_reason) {
      throw new AppError(400, 'REASON_REQUIRED', 'Công việc phát sinh phải có lý do');
    }
    const id = await progressRepository.createTask(data, actor.id);
    return progressRepository.findTaskById(id);
  },

  async assignTask(taskId, { employee_id, reason }, actor) {
    const task = await progressRepository.findTaskById(taskId);
    if (!task) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy công việc');
    if (task.status === 'DONE') {
      throw new AppError(400, 'TASK_DONE', 'Công việc đã hoàn thành, không thể giao lại');
    }
    await ensureManagerOfProject(task.project_id, actor);

    const member = await hrRepository.findActiveAssignment(task.project_id, employee_id);
    if (!member) {
      throw new AppError(422, 'NOT_PROJECT_MEMBER', 'Nhân viên chưa được phân công vào công trình này');
    }
    await progressRepository.assignTask(taskId, employee_id, actor.id, reason);
    return progressRepository.findTaskById(taskId);
  },

  async updateProgress(taskId, data, actor) {
    const task = await progressRepository.findTaskById(taskId);
    if (!task) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy công việc');
    if (task.status === 'DONE') {
      throw new AppError(400, 'TASK_DONE', 'Công việc đã hoàn thành, không thể cập nhật tiến độ');
    }
    const emp = await hrRepository.findEmployeeByUserId(actor.id);
    if (!emp || task.assignee_id !== emp.id) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn chỉ được cập nhật công việc được giao cho mình');
    }
    if (data.status === 'DONE' && data.progress_percent !== 100) {
      throw new AppError(400, 'INVALID_PROGRESS', 'Công việc hoàn thành phải có tiến độ 100%');
    }
    await progressRepository.updateProgress(taskId, data, actor.id);
    return progressRepository.findTaskById(taskId);
  },

  async createReport(taskId, data, actor) {
    const task = await progressRepository.findTaskById(taskId);
    if (!task) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy công việc');
    const emp = await hrRepository.findEmployeeByUserId(actor.id);
    if (!emp || task.assignee_id !== emp.id) {
      throw new AppError(403, 'FORBIDDEN', 'Bạn chỉ được báo cáo công việc được giao cho mình');
    }
    const id = await progressRepository.createReport(taskId, emp.id, data);
    return { id };
  },

  async listReports(taskId) {
    return progressRepository.findReports(taskId);
  },

  async adjustDeadline(taskId, data, actor) {
    const task = await progressRepository.findTaskById(taskId);
    if (!task) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy công việc');
    if (task.status === 'DONE') {
      throw new AppError(400, 'TASK_DONE', 'Công việc đã hoàn thành, không thể điều chỉnh thời hạn');
    }
    await ensureManagerOfProject(task.project_id, actor);
    await progressRepository.adjustDeadline(taskId, task.end_date, data, actor.id);
    return progressRepository.findTaskById(taskId);
  },

  async listHistory(taskId) {
    return progressRepository.findHistory(taskId);
  },
};
