import http from './http.js';

export const accountsApi = {
  list: (params) => http.get('/accounts', { params }).then((r) => r.data),
  create: (data) => http.post('/accounts', data).then((r) => r.data.data),
  update: (id, data) => http.put(`/accounts/${id}`, data).then((r) => r.data.data),
  updateStatus: (id, data) => http.patch(`/accounts/${id}/status`, data).then((r) => r.data.data),
  assignRoles: (id, roleIds) => http.put(`/accounts/${id}/roles`, { roleIds }).then((r) => r.data.data),
};

export const rolesApi = {
  list: () => http.get('/roles').then((r) => r.data.data),
  listPermissions: () => http.get('/roles/permissions').then((r) => r.data.data),
  updatePermissions: (id, permissionIds) => http.put(`/roles/${id}/permissions`, { permissionIds }).then((r) => r.data.data),
};

export const systemLogsApi = {
  list: (params) => http.get('/system-logs', { params }).then((r) => r.data),
};

export const notificationsApi = {
  list: (params) => http.get('/notifications', { params }).then((r) => r.data),
  unreadCount: () => http.get('/notifications/unread-count').then((r) => r.data.unreadCount),
  markRead: (id) => http.patch(`/notifications/${id}/read`).then((r) => r.data),
  markAllRead: () => http.patch('/notifications/read-all').then((r) => r.data),
};

export const attachmentsApi = {
  list: (entityType, entityId) => http.get('/attachments', { params: { entityType, entityId } }).then((r) => r.data.data),
  upload: (entityType, entityId, file) => {
    const form = new FormData();
    form.append('entityType', entityType);
    form.append('entityId', String(entityId));
    form.append('file', file);
    return http.post('/attachments', form, { headers: { 'Content-Type': 'multipart/form-data' } }).then((r) => r.data.data);
  },
  downloadUrl: (id) => `/api/attachments/${id}/download`,
  remove: (id) => http.delete(`/attachments/${id}`).then((r) => r.data),
};
