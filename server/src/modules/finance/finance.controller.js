import { financeService } from './finance.service.js';

export const financeController = {
  async getOverview(_req, res) { res.json({ data: await financeService.getOverview() }); },
  async listCategories(_req, res) { res.json({ data: await financeService.listCategories() }); },
  async listBudgets(_req, res) { res.json({ data: await financeService.listBudgets() }); },
  async createBudget(req, res) { res.status(201).json({ data: await financeService.createBudget(req.body, req.user.id) }); },
  async proposeAdjustment(req, res) { res.status(201).json({ data: await financeService.proposeBudgetAdjustment(Number(req.params.id), req.body, req.user.id) }); },
  async approveAdjustment(req, res) { res.json({ data: await financeService.approveBudgetAdjustment(Number(req.params.id), req.user.id) }); },
  async listTransactions(_req, res) { res.json({ data: await financeService.listTransactions() }); },
  async createTransaction(req, res) { res.status(201).json({ data: await financeService.createTransaction(req.body, req.user.id) }); },
  async listAdvances(_req, res) { res.json({ data: await financeService.listAdvances() }); },
  async createAdvance(req, res) { res.status(201).json({ data: await financeService.createAdvance(req.body, req.user.id) }); },
  async approveAdvance(req, res) { res.json({ data: await financeService.approveAdvance(Number(req.params.id)) }); },
  async disburseAdvance(req, res) { res.json({ data: await financeService.disburseAdvance(Number(req.params.id)) }); },
  async settleAdvance(req, res) { res.json({ data: await financeService.settleAdvance(Number(req.params.id), req.body, req.user.id) }); },
  async listReceivables(_req, res) { res.json({ data: await financeService.listReceivables() }); },
  async listPayables(_req, res) { res.json({ data: await financeService.listPayables() }); },
  async listPayrolls(_req, res) { res.json({ data: await financeService.listPayrolls() }); },
  async generatePayroll(req, res) { res.status(201).json({ data: await financeService.generatePayroll(req.body, req.user.id) }); },
};
