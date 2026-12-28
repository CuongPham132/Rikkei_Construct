import { inventoryService } from './inventory.service.js';

export const inventoryController = {
  async listUnits(_req, res) { res.json({ data: await inventoryService.listUnits() }); },
  async listMaterials(_req, res) { res.json({ data: await inventoryService.listMaterials() }); },
  async createMaterial(req, res) { res.status(201).json({ data: await inventoryService.createMaterial(req.body) }); },
  async listSuppliers(_req, res) { res.json({ data: await inventoryService.listSuppliers() }); },
  async createSupplier(req, res) { res.status(201).json({ data: await inventoryService.createSupplier(req.body) }); },
  async listWarehouses(_req, res) { res.json({ data: await inventoryService.listWarehouses() }); },
  async createWarehouse(req, res) { res.status(201).json({ data: await inventoryService.createWarehouse(req.body) }); },
  async listInventory(req, res) {
    res.json({
      data: await inventoryService.listInventory({
        warehouseId: req.query.warehouse_id ? Number(req.query.warehouse_id) : undefined,
        shortageOnly: req.query.shortage === 'true',
      }),
    });
  },
  async listVouchers(req, res) {
    res.json({ data: await inventoryService.listVouchers({ type: req.query.type, status: req.query.status }) });
  },
  async getVoucher(req, res) { res.json({ data: await inventoryService.getVoucher(Number(req.params.id)) }); },
  async createVoucher(req, res) { res.status(201).json({ data: await inventoryService.createVoucher(req.body, req.user.id) }); },
  async confirmVoucher(req, res) { res.json({ data: await inventoryService.confirmVoucher(Number(req.params.id), req.user.id) }); },
  async rejectVoucher(req, res) { res.json({ data: await inventoryService.rejectVoucher(Number(req.params.id), req.body, req.user.id) }); },
  async listEquipment(_req, res) { res.json({ data: await inventoryService.listEquipment() }); },
  async createEquipment(req, res) { res.status(201).json({ data: await inventoryService.createEquipment(req.body) }); },
  async updateEquipmentStatus(req, res) { res.json({ data: await inventoryService.updateEquipmentStatus(Number(req.params.id), req.body, req.user.id) }); },
};
