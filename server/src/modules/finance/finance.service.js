import { AppError } from '../../utils/AppError.js';
import { financeRepository } from './finance.repository.js';
import { hrRepository } from '../hr/hr.repository.js';

export const financeService = {
  async getOverview() { return financeRepository.getOverview(); },
  async listCategories() { return financeRepository.findCategories(); },
  async listBudgets() { return financeRepository.findBudgets(); },
  async createBudget(data, actorId) {
    const id = await financeRepository.createBudget(data, actorId);
    return financeRepository.findBudgetById(id);
  },
  async proposeBudgetAdjustment(budgetId, data, actorId) {
    const b = await financeRepository.findBudgetById(budgetId);
    if (!b) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy ngân sách');
    const id = await financeRepository.createBudgetAdjustment(budgetId, b.total_budget, data, actorId);
    return financeRepository.findAdjustmentById(id);
  },
  async approveBudgetAdjustment(adjId, actorId) {
    const adj = await financeRepository.findAdjustmentById(adjId);
    if (!adj) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đề xuất điều chỉnh');
    if (adj.status !== 'CHO_DUYET') throw new AppError(422, 'INVALID_STATUS', 'Đề xuất đã được xử lý');
    await financeRepository.approveBudgetAdjustment(adj, actorId);
    return financeRepository.findBudgetById(adj.budget_id);
  },
  async listTransactions() { return financeRepository.findTransactions(); },
  async createTransaction(data, actorId) {
    const id = await financeRepository.createTransaction(data, actorId);
    return { id };
  },
  async listAdvances() { return financeRepository.findAdvances(); },
  async createAdvance(data, actorId) {
    const emp = await hrRepository.findEmployeeByUserId(actorId);
    if (!emp) throw new AppError(400, 'NO_EMPLOYEE', 'Tài khoản chưa liên kết hồ sơ nhân viên');
    const id = await financeRepository.createAdvance(data.project_id, emp.id, data.amount, data.reason, actorId);
    return financeRepository.findAdvanceById(id);
  },
  async approveAdvance(id) {
    const adv = await financeRepository.findAdvanceById(id);
    if (!adv) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đề nghị tạm ứng');
    if (adv.status !== 'CHO_DUYET') throw new AppError(422, 'INVALID_STATUS', 'Đề nghị đã được xử lý');
    await financeRepository.updateAdvanceStatus(id, 'DA_DUYET');
    return financeRepository.findAdvanceById(id);
  },
  async disburseAdvance(id) {
    const adv = await financeRepository.findAdvanceById(id);
    if (!adv) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy đề nghị tạm ứng');
    if (adv.status !== 'DA_DUYET') {
      throw new AppError(422, 'NOT_APPROVED', 'Chỉ được giải ngân đề nghị tạm ứng đã được Giám đốc phê duyệt');
    }
    await financeRepository.updateAdvanceStatus(id, 'DA_GIAI_NGAN');
    return financeRepository.findAdvanceById(id);
  },
  async settleAdvance(id, data, actorId) {
    const adv = await financeRepository.findAdvanceById(id);
    if (!adv) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy khoản tạm ứng');
    if (adv.status !== 'DA_GIAI_NGAN') {
      throw new AppError(422, 'INVALID_STATUS', 'Chỉ quyết toán khoản tạm ứng đã giải ngân');
    }
    await financeRepository.createSettlement(id, data.settled_amount, data.note, actorId);
    return financeRepository.findAdvanceById(id);
  },
  async listReceivables() { return financeRepository.findReceivables(); },
  async listPayables() { return financeRepository.findPayables(); },
  async listPayrolls() { return financeRepository.findPayrolls(); },
  async generatePayroll(data, actorId) {
    const workDays = await financeRepository.findConfirmedWorkDays(data.employee_id, data.payroll_month, data.payroll_year);
    const id = await financeRepository.createPayroll(data, workDays, actorId);
    return { id, work_days: workDays };
  },
};
