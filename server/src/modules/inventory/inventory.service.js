import { AppError } from '../../utils/AppError.js';
import { inventoryRepository } from './inventory.repository.js';

export const inventoryService = {
  async listUnits() { return inventoryRepository.findUnits(); },
  async listMaterials() { return inventoryRepository.findMaterials(); },
  async createMaterial(data) {
    const id = await inventoryRepository.createMaterial(data);
    return { id };
  },
  async listSuppliers() { return inventoryRepository.findSuppliers(); },
  async createSupplier(data) {
    const id = await inventoryRepository.createSupplier(data);
    return { id };
  },
  async listWarehouses() { return inventoryRepository.findWarehouses(); },
  async createWarehouse(data) {
    if (data.warehouse_type === 'PROJECT' && !data.project_id) {
      throw new AppError(400, 'PROJECT_REQUIRED', 'Kho công trình phải liên kết với một công trình');
    }
    const id = await inventoryRepository.createWarehouse(data);
    return { id };
  },
  async listInventory(filters) { return inventoryRepository.findInventory(filters); },
  async listVouchers(filters) { return inventoryRepository.findVouchers(filters); },
  async getVoucher(id) {
    const v = await inventoryRepository.findVoucherById(id);
    if (!v) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy phiếu kho');
    return v;
  },
  async createVoucher(data, actorId) {
    if (data.transaction_type === 'RECEIPT' && !data.destination_warehouse_id) {
      throw new AppError(400, 'WAREHOUSE_REQUIRED', 'Phiếu nhập phải chọn kho nhận');
    }
    if (data.transaction_type === 'ISSUE' && !data.source_warehouse_id) {
      throw new AppError(400, 'WAREHOUSE_REQUIRED', 'Phiếu xuất phải chọn kho xuất');
    }
    if (data.transaction_type === 'TRANSFER') {
      if (!data.source_warehouse_id || !data.destination_warehouse_id) {
        throw new AppError(400, 'WAREHOUSE_REQUIRED', 'Phiếu điều chuyển phải chọn kho nguồn và kho đích');
      }
      if (data.source_warehouse_id === data.destination_warehouse_id) {
        throw new AppError(400, 'SAME_WAREHOUSE', 'Kho nguồn và kho đích không được trùng nhau');
      }
    }
    const id = await inventoryRepository.createVoucher(data, actorId);
    return inventoryRepository.findVoucherById(id);
  },
  async confirmVoucher(id, actorId) {
    await inventoryRepository.confirmVoucher(id, actorId);
    return inventoryRepository.findVoucherById(id);
  },
  async rejectVoucher(id, { reject_reason }, actorId) {
    const ok = await inventoryRepository.rejectVoucher(id, actorId, reject_reason);
    if (!ok) throw new AppError(422, 'INVALID_STATUS', 'Phiếu không tồn tại hoặc đã được xử lý');
    return inventoryRepository.findVoucherById(id);
  },
  async listEquipment() { return inventoryRepository.findEquipment(); },
  async createEquipment(data) {
    const id = await inventoryRepository.createEquipment(data);
    return inventoryRepository.findEquipmentById(id);
  },
  async updateEquipmentStatus(id, data, actorId) {
    const eq = await inventoryRepository.findEquipmentById(id);
    if (!eq) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy thiết bị');
    await inventoryRepository.updateEquipmentStatus(id, eq, data, actorId);
    return inventoryRepository.findEquipmentById(id);
  },
};
