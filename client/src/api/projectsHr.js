import http from './http.js';

export const hrApi = {
  listEmployees: (params) => http.get('/hr/employees', { params }).then((r) => r.data),
  getEmployee: (id) => http.get(`/hr/employees/${id}`).then((r) => r.data.data),
  createEmployee: (data) => http.post('/hr/employees', data).then((r) => r.data.data),
  updateEmployee: (id, data) => http.put(`/hr/employees/${id}`, data).then((r) => r.data.data),
  updateEmployeeStatus: (id, status) => http.patch(`/hr/employees/${id}/status`, { status }).then((r) => r.data.data),
  listAssignments: (params) => http.get('/hr/assignments', { params }).then((r) => r.data),
  assignToProject: (data) => http.post('/hr/assignments', data).then((r) => r.data.data),
  endAssignment: (id) => http.patch(`/hr/assignments/${id}/end`).then((r) => r.data),
};

export const projectsApi = {
  listProposals: (params) => http.get('/projects/proposals', { params }).then((r) => r.data),
  createProposal: (data) => http.post('/projects/proposals', data).then((r) => r.data.data),
  approveProposal: (id, review_note) => http.post(`/projects/proposals/${id}/approve`, { review_note }).then((r) => r.data.data),
  rejectProposal: (id, review_note) => http.post(`/projects/proposals/${id}/reject`, { review_note }).then((r) => r.data.data),
  listProjects: (params) => http.get('/projects', { params }).then((r) => r.data),
  getProject: (id) => http.get(`/projects/${id}`).then((r) => r.data.data),
  updateProject: (id, data) => http.put(`/projects/${id}`, data).then((r) => r.data.data),
  updateStatus: (id, data) => http.patch(`/projects/${id}/status`, data).then((r) => r.data.data),
  assignManager: (id, data) => http.post(`/projects/${id}/managers`, data).then((r) => r.data.data),
  closeProject: (id) => http.post(`/projects/${id}/close`).then((r) => r.data.data),
  getHistory: (id) => http.get(`/projects/${id}/history`).then((r) => r.data.data),
};
