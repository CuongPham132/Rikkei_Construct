import http from './http.js';

export const progressApi = {
  listCategories: (project_id) => http.get('/progress/work-categories', { params: { project_id } }).then((r) => r.data.data),
  createCategory: (data) => http.post('/progress/work-categories', data).then((r) => r.data.data),
  listTasks: (params) => http.get('/progress/tasks', { params }).then((r) => r.data.data),
  myTasks: () => http.get('/progress/tasks/my-tasks').then((r) => r.data.data),
  createTask: (data) => http.post('/progress/tasks', data).then((r) => r.data.data),
  assignTask: (id, data) => http.post(`/progress/tasks/${id}/assign`, data).then((r) => r.data.data),
  updateProgress: (id, data) => http.post(`/progress/tasks/${id}/progress`, data).then((r) => r.data.data),
  createReport: (id, data) => http.post(`/progress/tasks/${id}/reports`, data).then((r) => r.data.data),
  listReports: (id) => http.get(`/progress/tasks/${id}/reports`).then((r) => r.data.data),
  adjustDeadline: (id, data) => http.patch(`/progress/tasks/${id}/deadline`, data).then((r) => r.data.data),
  listHistory: (id) => http.get(`/progress/tasks/${id}/history`).then((r) => r.data.data),
};

export const siteApi = {
  listSites: (project_id) => http.get('/site/sites', { params: { project_id } }).then((r) => r.data.data),
  createSite: (data) => http.post('/site/sites', data).then((r) => r.data.data),
  listDiaries: (params) => http.get('/site/diaries', { params }).then((r) => r.data.data),
  createDiary: (data) => http.post('/site/diaries', data).then((r) => r.data.data),
  listIncidents: (params) => http.get('/site/incidents', { params }).then((r) => r.data.data),
  createIncident: (data) => http.post('/site/incidents', data).then((r) => r.data.data),
  updateIncidentStatus: (id, data) => http.patch(`/site/incidents/${id}/status`, data).then((r) => r.data.data),
  listAcceptances: (params) => http.get('/site/acceptances', { params }).then((r) => r.data.data),
  createAcceptance: (data) => http.post('/site/acceptances', data).then((r) => r.data.data),
};
