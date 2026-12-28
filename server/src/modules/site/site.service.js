import { AppError } from '../../utils/AppError.js';
import { siteRepository } from './site.repository.js';
import { projectsRepository } from '../projects/projects.repository.js';

const isDirector = (actor) => actor.roles.includes('DIRECTOR');

async function ensureManagerOfProject(projectId, actor) {
  if (isDirector(actor)) return;
  const ok = await projectsRepository.isUserManagerOfProject(projectId, actor.id);
  if (!ok) throw new AppError(403, 'FORBIDDEN', 'Bạn không phụ trách công trình này');
}

export const siteService = {
  async listSites(filters) {
    return siteRepository.findSites(filters);
  },

  async createSite(data, actor) {
    await ensureManagerOfProject(data.project_id, actor);
    const id = await siteRepository.createSite(data);
    return siteRepository.findSiteById(id);
  },

  async listDiaries(filters) {
    return siteRepository.findDiaries(filters);
  },

  async createDiary(data, actor) {
    const site = await siteRepository.findSiteById(data.site_id);
    if (!site) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy công trường');
    const id = await siteRepository.createDiary(data, site.project_id, actor.id);
    return { id };
  },

  async listIncidents(filters) {
    return siteRepository.findIncidents(filters);
  },

  async createIncident(data, actor) {
    const site = await siteRepository.findSiteById(data.site_id);
    if (!site) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy công trường');
    const id = await siteRepository.createIncident(data, actor.id);
    return siteRepository.findIncidentById(id);
  },

  async updateIncidentStatus(id, data, actor) {
    const inc = await siteRepository.findIncidentById(id);
    if (!inc) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy sự cố');
    const site = await siteRepository.findSiteById(inc.site_id);
    await ensureManagerOfProject(site.project_id, actor);
    if (data.status === 'DA_XU_LY' && !data.resolution_note) {
      throw new AppError(400, 'NOTE_REQUIRED', 'Khi chuyển sang Đã xử lý phải nhập kết quả xử lý');
    }
    await siteRepository.updateIncidentStatus(id, inc.status, data, actor.id);
    return siteRepository.findIncidentById(id);
  },

  async listAcceptances(filters) {
    return siteRepository.findAcceptances(filters);
  },

  async createAcceptance(data, actor) {
    const site = await siteRepository.findSiteById(data.site_id);
    if (!site) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy công trường');
    await ensureManagerOfProject(site.project_id, actor);
    if (data.result === 'KHONG_DAT' && !data.corrective_action) {
      throw new AppError(400, 'CORRECTIVE_REQUIRED', 'Nghiệm thu Không đạt phải ghi nội dung cần khắc phục');
    }
    const id = await siteRepository.createAcceptance(data, site.project_id, actor.id);
    return { id };
  },
};
