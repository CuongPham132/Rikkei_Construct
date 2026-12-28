import http from './http.js';

export const contractsApi = {
  listProposals: () => http.get('/contracts/proposals').then((r) => r.data.data),
  createProposal: (data) => http.post('/contracts/proposals', data).then((r) => r.data.data),
  approveProposal: (id, review_note) => http.post(`/contracts/proposals/${id}/approve`, { review_note }).then((r) => r.data.data),
  rejectProposal: (id, review_note) => http.post(`/contracts/proposals/${id}/reject`, { review_note }).then((r) => r.data.data),
  listContracts: () => http.get('/contracts').then((r) => r.data.data),
  getContract: (id) => http.get(`/contracts/${id}`).then((r) => r.data.data),
  createAppendix: (id, data) => http.post(`/contracts/${id}/appendices`, data).then((r) => r.data.data),
  approveAppendix: (id) => http.post(`/contracts/appendices/${id}/approve`).then((r) => r.data.data),
};

export const financeApi = {
  getOverview: () => http.get('/finance/overview').then((r) => r.data.data),
  listCategories: () => http.get('/finance/categories').then((r) => r.data.data),
  listBudgets: () => http.get('/finance/budgets').then((r) => r.data.data),
  createBudget: (data) => http.post('/finance/budgets', data).then((r) => r.data.data),
  proposeAdjustment: (id, data) => http.post(`/finance/budgets/${id}/adjustments`, data).then((r) => r.data.data),
  approveAdjustment: (id) => http.post(`/finance/budget-adjustments/${id}/approve`).then((r) => r.data.data),
  listTransactions: () => http.get('/finance/transactions').then((r) => r.data.data),
  createTransaction: (data) => http.post('/finance/transactions', data).then((r) => r.data.data),
  listAdvances: () => http.get('/finance/advances').then((r) => r.data.data),
  createAdvance: (data) => http.post('/finance/advances', data).then((r) => r.data.data),
  approveAdvance: (id) => http.post(`/finance/advances/${id}/approve`).then((r) => r.data.data),
  disburseAdvance: (id) => http.post(`/finance/advances/${id}/disburse`).then((r) => r.data.data),
  settleAdvance: (id, data) => http.post(`/finance/advances/${id}/settle`, data).then((r) => r.data.data),
  listReceivables: () => http.get('/finance/receivables').then((r) => r.data.data),
  listPayables: () => http.get('/finance/payables').then((r) => r.data.data),
  listPayrolls: () => http.get('/finance/payrolls').then((r) => r.data.data),
  generatePayroll: (data) => http.post('/finance/payrolls', data).then((r) => r.data.data),
};

export const attendanceApi = {
  list: () => http.get('/hr/attendance').then((r) => r.data.data),
  record: (data) => http.post('/hr/attendance', data).then((r) => r.data.data),
  confirm: (id) => http.post(`/hr/attendance/${id}/confirm`).then((r) => r.data),
  requestCorrection: (id, data) => http.post(`/hr/attendance/${id}/corrections`, data).then((r) => r.data.data),
  approveCorrection: (id) => http.post(`/hr/attendance/corrections/${id}/approve`).then((r) => r.data),
};
