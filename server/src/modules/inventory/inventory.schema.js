import { z } from 'zod';

export const createMaterialSchema = z.object({
  material_code: z.string().trim().min(1).max(50),
  name: z.string().trim().min(1).max(200),
  unit_id: z.coerce.number().int().positive(),
  reference_price: z.coerce.number().min(0).default(0),
  min_stock: z.coerce.number().min(0).default(0),
  description: z.string().trim().optional().nullable(),
});

export const createSupplierSchema = z.object({
  supplier_code: z.string().trim().min(1).max(50),
  supplier_name: z.string().trim().min(1).max(255),
  phone: z.string().trim().max(20).optional().nullable(),
  email: z.string().trim().max(100).optional().nullable(),
  address: z.string().trim().max(500).optional().nullable(),
  tax_code: z.string().trim().max(50).optional().nullable(),
});

export const createWarehouseSchema = z.object({
  warehouse_code: z.string().trim().min(1).max(50),
  warehouse_name: z.string().trim().min(1).max(200),
  warehouse_type: z.enum(['CENTRAL', 'PROJECT']).default('PROJECT'),
  project_id: z.coerce.number().int().positive().optional().nullable(),
  address: z.string().trim().optional().nullable(),
});

const voucherItemSchema = z.object({
  material_id: z.coerce.number().int().positive(),
  quantity: z.coerce.number().positive('Số lượng phải lớn hơn 0'),
  unit_price: z.coerce.number().min(0).default(0),
});

export const createVoucherSchema = z.object({
  transaction_type: z.enum(['RECEIPT', 'ISSUE', 'TRANSFER']),
  source_warehouse_id: z.coerce.number().int().positive().optional().nullable(),
  destination_warehouse_id: z.coerce.number().int().positive().optional().nullable(),
  project_id: z.coerce.number().int().positive().optional().nullable(),
  supplier_id: z.coerce.number().int().positive().optional().nullable(),
  note: z.string().trim().optional().nullable(),
  items: z.array(voucherItemSchema).min(1, 'Phiếu phải có ít nhất 1 dòng vật tư'),
});

export const rejectVoucherSchema = z.object({
  reject_reason: z.string().trim().min(1, 'Vui lòng nhập lý do từ chối'),
});

export const createEquipmentSchema = z.object({
  equipment_code: z.string().trim().min(1).max(50),
  equipment_name: z.string().trim().min(1).max(255),
  category: z.string().trim().max(100).optional().nullable(),
  serial_number: z.string().trim().max(100).optional().nullable(),
  warehouse_id: z.coerce.number().int().positive().optional().nullable(),
  project_id: z.coerce.number().int().positive().optional().nullable(),
  description: z.string().trim().optional().nullable(),
});

export const updateEquipmentStatusSchema = z.object({
  warehouse_id: z.coerce.number().int().positive().optional().nullable(),
  project_id: z.coerce.number().int().positive().optional().nullable(),
  current_status: z.enum(['SAN_SANG', 'DANG_SU_DUNG', 'DANG_BAO_TRI', 'HU_HONG', 'NGUNG_SU_DUNG']),
  reason: z.string().trim().min(1, 'Vui lòng nhập lý do điều chuyển/thay đổi'),
});
