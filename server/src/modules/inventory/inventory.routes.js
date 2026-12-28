import { Router } from 'express';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { validate } from '../../middlewares/validate.js';
import { requireAuth } from '../../middlewares/auth.js';
import { requireActiveUser, requirePermission } from '../../middlewares/rbac.js';
import { inventoryController } from './inventory.controller.js';
import {
  createMaterialSchema,
  createSupplierSchema,
  createWarehouseSchema,
  createVoucherSchema,
  rejectVoucherSchema,
  createEquipmentSchema,
  updateEquipmentStatusSchema,
} from './inventory.schema.js';

const router = Router();
router.use(requireAuth, requireActiveUser);

router.get('/units', requirePermission('CN03_VIEW'), asyncHandler(inventoryController.listUnits));
router.get('/materials', requirePermission('CN03_VIEW'), asyncHandler(inventoryController.listMaterials));
router.post('/materials', requirePermission('CN03_MANAGE'), validate({ body: createMaterialSchema }), asyncHandler(inventoryController.createMaterial));

router.get('/suppliers', requirePermission('CN03_VIEW'), asyncHandler(inventoryController.listSuppliers));
router.post('/suppliers', requirePermission('CN03_SUPPLIER_MANAGE'), validate({ body: createSupplierSchema }), asyncHandler(inventoryController.createSupplier));

router.get('/warehouses', requirePermission('CN03_VIEW'), asyncHandler(inventoryController.listWarehouses));
router.post('/warehouses', requirePermission('CN03_MANAGE'), validate({ body: createWarehouseSchema }), asyncHandler(inventoryController.createWarehouse));

router.get('/stock', requirePermission('CN03_VIEW'), asyncHandler(inventoryController.listInventory));

router.get('/vouchers', requirePermission('CN03_VIEW'), asyncHandler(inventoryController.listVouchers));
router.get('/vouchers/:id', requirePermission('CN03_VIEW'), asyncHandler(inventoryController.getVoucher));
router.post('/vouchers', requirePermission('CN03_VOUCHER_CREATE'), validate({ body: createVoucherSchema }), asyncHandler(inventoryController.createVoucher));
router.post('/vouchers/:id/confirm', requirePermission('CN03_VOUCHER_CONFIRM'), asyncHandler(inventoryController.confirmVoucher));
router.post('/vouchers/:id/reject', requirePermission('CN03_VOUCHER_CONFIRM'), validate({ body: rejectVoucherSchema }), asyncHandler(inventoryController.rejectVoucher));

router.get('/equipment', requirePermission('CN03_VIEW'), asyncHandler(inventoryController.listEquipment));
router.post('/equipment', requirePermission('CN03_MANAGE'), validate({ body: createEquipmentSchema }), asyncHandler(inventoryController.createEquipment));
router.patch('/equipment/:id/status', requirePermission('CN03_MANAGE'), validate({ body: updateEquipmentStatusSchema }), asyncHandler(inventoryController.updateEquipmentStatus));

export default router;
