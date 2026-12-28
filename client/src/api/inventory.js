import http from './http.js';

export const inventoryApi = {
  listUnits: () => http.get('/inventory/units').then((r) => r.data.data),
  listMaterials: () => http.get('/inventory/materials').then((r) => r.data.data),
  createMaterial: (data) => http.post('/inventory/materials', data).then((r) => r.data.data),
  listSuppliers: () => http.get('/inventory/suppliers').then((r) => r.data.data),
  createSupplier: (data) => http.post('/inventory/suppliers', data).then((r) => r.data.data),
  listWarehouses: () => http.get('/inventory/warehouses').then((r) => r.data.data),
  createWarehouse: (data) => http.post('/inventory/warehouses', data).then((r) => r.data.data),
  listStock: (params) => http.get('/inventory/stock', { params }).then((r) => r.data.data),
  listVouchers: (params) => http.get('/inventory/vouchers', { params }).then((r) => r.data.data),
  createVoucher: (data) => http.post('/inventory/vouchers', data).then((r) => r.data.data),
  confirmVoucher: (id) => http.post(`/inventory/vouchers/${id}/confirm`).then((r) => r.data.data),
  rejectVoucher: (id, reject_reason) => http.post(`/inventory/vouchers/${id}/reject`, { reject_reason }).then((r) => r.data.data),
  listEquipment: () => http.get('/inventory/equipment').then((r) => r.data.data),
  createEquipment: (data) => http.post('/inventory/equipment', data).then((r) => r.data.data),
  updateEquipmentStatus: (id, data) => http.patch(`/inventory/equipment/${id}/status`, data).then((r) => r.data.data),
};
