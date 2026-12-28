import { AppError } from '../../utils/AppError.js';
import { reportsRepository } from './reports.repository.js';

const isDirector = (actor) => actor.roles.includes('DIRECTOR') || actor.roles.includes('ACCOUNTANT');
const hasPerm = (actor, code) => actor.permissions.includes(code);

export const reportsService = {
  async dashboard(actor) {
    const data = await reportsRepository.getDashboard({ userId: actor.id, isDirector: isDirector(actor) });
    return { data, generatedAt: new Date().toISOString() };
  },

  async projects(filters, actor) {
    if (!hasPerm(actor, 'CN01_VIEW')) throw new AppError(403, 'FORBIDDEN', 'Không có quyền xem báo cáo công trình');
    const data = await reportsRepository.getProjectsReport({ ...filters, userId: actor.id, isDirector: isDirector(actor) });
    return { data, generatedAt: new Date().toISOString() };
  },

  async progress(filters, actor) {
    if (!hasPerm(actor, 'CN02_VIEW')) throw new AppError(403, 'FORBIDDEN', 'Không có quyền xem báo cáo tiến độ');
    const data = await reportsRepository.getProgressReport({ ...filters, userId: actor.id, isDirector: isDirector(actor) });
    return { data, generatedAt: new Date().toISOString() };
  },

  async inventory(actor) {
    if (!hasPerm(actor, 'CN03_VIEW')) throw new AppError(403, 'FORBIDDEN', 'Không có quyền xem báo cáo kho');
    const data = await reportsRepository.getInventoryReport();
    return { data, generatedAt: new Date().toISOString() };
  },

  async finance(filters, actor) {
    if (!hasPerm(actor, 'CN04_VIEW')) throw new AppError(403, 'FORBIDDEN', 'Không có quyền xem báo cáo tài chính');
    const data = await reportsRepository.getFinanceReport(filters);
    return { data, generatedAt: new Date().toISOString() };
  },

  async hr(filters, actor) {
    if (!hasPerm(actor, 'CN05_VIEW')) throw new AppError(403, 'FORBIDDEN', 'Không có quyền xem báo cáo nhân sự');
    const data = await reportsRepository.getHrReport(filters);
    return { data, generatedAt: new Date().toISOString() };
  },

  async site(filters, actor) {
    if (!hasPerm(actor, 'CN06_VIEW')) throw new AppError(403, 'FORBIDDEN', 'Không có quyền xem báo cáo công trường');
    const data = await reportsRepository.getSiteReport({ ...filters, userId: actor.id, isDirector: isDirector(actor) });
    return { data, generatedAt: new Date().toISOString() };
  },

  async contracts(filters, actor) {
    if (!hasPerm(actor, 'CN07_VIEW')) throw new AppError(403, 'FORBIDDEN', 'Không có quyền xem báo cáo hợp đồng');
    const data = await reportsRepository.getContractsReport(filters);
    return { data, generatedAt: new Date().toISOString() };
  },
};
