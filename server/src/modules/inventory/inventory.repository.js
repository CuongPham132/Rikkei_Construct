import { query, execute, pool } from '../../config/db.js';
import { AppError } from '../../utils/AppError.js';

export const inventoryRepository = {
  async findUnits() {
    return query('SELECT * FROM units ORDER BY id ASC');
  },

  async findMaterials() {
    return query(
      `SELECT m.*, u.name AS unit_name, u.symbol AS unit_symbol
       FROM materials m
       INNER JOIN units u ON u.id = m.unit_id
       ORDER BY m.id DESC`,
    );
  },

  async createMaterial(data) {
    const res = await execute(
      `INSERT INTO materials (material_code, name, unit_id, reference_price, min_stock, description, status)
       VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')`,
      [data.material_code, data.name, data.unit_id, data.reference_price ?? 0, data.min_stock ?? 0, data.description || null],
    );
    return res.insertId;
  },

  async findSuppliers() {
    return query('SELECT * FROM suppliers ORDER BY id DESC');
  },

  async createSupplier(data) {
    const res = await execute(
      `INSERT INTO suppliers (supplier_code, supplier_name, phone, email, address, tax_code, status)
       VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE')`,
      [data.supplier_code, data.supplier_name, data.phone || null, data.email || null, data.address || null, data.tax_code || null],
    );
    return res.insertId;
  },

  async findWarehouses() {
    return query(
      `SELECT w.*, p.project_code, p.project_name
       FROM warehouses w
       LEFT JOIN projects p ON p.id = w.project_id
       ORDER BY w.id DESC`,
    );
  },

  async findWarehouseById(id) {
    const rows = await query('SELECT * FROM warehouses WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async createWarehouse(data) {
    const res = await execute(
      `INSERT INTO warehouses (warehouse_code, warehouse_name, warehouse_type, project_id, address, status)
       VALUES (?, ?, ?, ?, ?, 'ACTIVE')`,
      [data.warehouse_code, data.warehouse_name, data.warehouse_type, data.project_id || null, data.address || null],
    );
    return res.insertId;
  },

  async findInventory({ warehouseId, shortageOnly }) {
    const conditions = [];
    const params = [];
    if (warehouseId) {
      conditions.push('i.warehouse_id = ?');
      params.push(warehouseId);
    }
    if (shortageOnly) {
      conditions.push('i.quantity < m.min_stock');
    }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return query(
      `SELECT i.*, w.warehouse_code, w.warehouse_name, m.material_code, m.name AS material_name, m.min_stock, u.name AS unit_name
       FROM inventory i
       INNER JOIN warehouses w ON w.id = i.warehouse_id
       INNER JOIN materials m ON m.id = i.material_id
       INNER JOIN units u ON u.id = m.unit_id
       ${where}
       ORDER BY w.id, m.id`,
      params,
    );
  },

  async findVouchers({ type, status }) {
    const conditions = [];
    const params = [];
    if (type) { conditions.push('it.transaction_type = ?'); params.push(type); }
    if (status) { conditions.push('it.status = ?'); params.push(status); }
    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    return query(
      `SELECT it.*, sw.warehouse_name AS source_warehouse_name, dw.warehouse_name AS destination_warehouse_name,
              p.project_name, s.supplier_name, u1.name AS created_by_name, u2.name AS confirmed_by_name
       FROM inventory_transactions it
       LEFT JOIN warehouses sw ON sw.id = it.source_warehouse_id
       LEFT JOIN warehouses dw ON dw.id = it.destination_warehouse_id
       LEFT JOIN projects p ON p.id = it.project_id
       LEFT JOIN suppliers s ON s.id = it.supplier_id
       LEFT JOIN users u1 ON u1.id = it.created_by
       LEFT JOIN users u2 ON u2.id = it.confirmed_by
       ${where}
       ORDER BY it.id DESC`,
      params,
    );
  },

  async findVoucherById(id) {
    const rows = await query('SELECT * FROM inventory_transactions WHERE id = ? LIMIT 1', [id]);
    if (!rows[0]) return null;
    const details = await query(
      `SELECT d.*, m.material_code, m.name AS material_name, u.name AS unit_name
       FROM inventory_transaction_details d
       INNER JOIN materials m ON m.id = d.material_id
       INNER JOIN units u ON u.id = m.unit_id
       WHERE d.transaction_id = ?`,
      [id],
    );
    return { ...rows[0], items: details };
  },

  async createVoucher(data, createdBy) {
    const prefix = data.transaction_type === 'RECEIPT' ? 'PN' : data.transaction_type === 'ISSUE' ? 'PX' : 'DC';
    const code = `${prefix}-${Date.now().toString().slice(-6)}`;
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [res] = await conn.query(
        `INSERT INTO inventory_transactions
         (transaction_code, transaction_type, source_warehouse_id, destination_warehouse_id, project_id, supplier_id, transaction_date, created_by, note, status)
         VALUES (?, ?, ?, ?, ?, ?, NOW(), ?, ?, 'CHO_XAC_NHAN')`,
        [
          code,
          data.transaction_type,
          data.source_warehouse_id || null,
          data.destination_warehouse_id || null,
          data.project_id || null,
          data.supplier_id || null,
          createdBy,
          data.note || null,
        ],
      );
      const txId = res.insertId;
      for (const item of data.items) {
        const totalAmount = Number(item.quantity) * Number(item.unit_price || 0);
        await conn.query(
          `INSERT INTO inventory_transaction_details (transaction_id, material_id, quantity, unit_price, total_amount)
           VALUES (?, ?, ?, ?, ?)`,
          [txId, item.material_id, item.quantity, item.unit_price || 0, totalAmount],
        );
      }
      await conn.commit();
      return txId;
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async confirmVoucher(voucherId, confirmedBy) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      const [vRows] = await conn.query('SELECT * FROM inventory_transactions WHERE id = ? FOR UPDATE', [voucherId]);
      const voucher = vRows[0];
      if (!voucher) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy phiếu kho');
      if (voucher.status !== 'CHO_XAC_NHAN') {
        throw new AppError(422, 'INVALID_STATUS', 'Phiếu kho đã được xử lý trước đó');
      }

      const [details] = await conn.query('SELECT * FROM inventory_transaction_details WHERE transaction_id = ?', [voucherId]);

      for (const item of details) {
        const qty = Number(item.quantity);
        if (voucher.transaction_type === 'ISSUE' || voucher.transaction_type === 'TRANSFER') {
          const [invRows] = await conn.query(
            'SELECT id, quantity FROM inventory WHERE warehouse_id = ? AND material_id = ? FOR UPDATE',
            [voucher.source_warehouse_id, item.material_id],
          );
          const currentQty = invRows[0] ? Number(invRows[0].quantity) : 0;
          if (currentQty < qty) {
            throw new AppError(422, 'INSUFFICIENT_STOCK', `Không đủ tồn kho cho vật tư #${item.material_id} (tồn: ${currentQty}, cần: ${qty})`);
          }
          await conn.query('UPDATE inventory SET quantity = quantity - ? WHERE id = ?', [qty, invRows[0].id]);
        }

        if (voucher.transaction_type === 'RECEIPT' || voucher.transaction_type === 'TRANSFER') {
          await conn.query(
            `INSERT INTO inventory (warehouse_id, material_id, quantity)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE quantity = quantity + VALUES(quantity)`,
            [voucher.destination_warehouse_id, item.material_id, qty],
          );
        }
      }

      await conn.query(
        `UPDATE inventory_transactions SET status = 'DA_XAC_NHAN', confirmed_by = ?, confirmed_at = NOW(3) WHERE id = ?`,
        [confirmedBy, voucherId],
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },

  async rejectVoucher(voucherId, confirmedBy, reason) {
    const res = await execute(
      `UPDATE inventory_transactions SET status = 'TU_CHOI', confirmed_by = ?, confirmed_at = NOW(3), reject_reason = ?
       WHERE id = ? AND status = 'CHO_XAC_NHAN'`,
      [confirmedBy, reason, voucherId],
    );
    return res.affectedRows > 0;
  },

  async findEquipment() {
    return query(
      `SELECT e.*, w.warehouse_name, p.project_name
       FROM equipment e
       LEFT JOIN warehouses w ON w.id = e.warehouse_id
       LEFT JOIN projects p ON p.id = e.project_id
       ORDER BY e.id DESC`,
    );
  },

  async findEquipmentById(id) {
    const rows = await query('SELECT * FROM equipment WHERE id = ? LIMIT 1', [id]);
    return rows[0] ?? null;
  },

  async createEquipment(data) {
    const res = await execute(
      `INSERT INTO equipment (equipment_code, equipment_name, category, serial_number, warehouse_id, project_id, current_status, description)
       VALUES (?, ?, ?, ?, ?, ?, 'SAN_SANG', ?)`,
      [data.equipment_code, data.equipment_name, data.category || null, data.serial_number || null, data.warehouse_id || null, data.project_id || null, data.description || null],
    );
    return res.insertId;
  },

  async updateEquipmentStatus(id, oldEq, data, actorId) {
    const conn = await pool.getConnection();
    try {
      await conn.beginTransaction();
      await conn.query(
        'UPDATE equipment SET warehouse_id = ?, project_id = ?, current_status = ? WHERE id = ?',
        [data.warehouse_id ?? null, data.project_id ?? null, data.current_status, id],
      );
      await conn.query(
        `INSERT INTO equipment_history (equipment_id, old_warehouse_id, new_warehouse_id, old_project_id, new_project_id, old_status, new_status, changed_by, reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, oldEq.warehouse_id, data.warehouse_id ?? null, oldEq.project_id, data.project_id ?? null, oldEq.current_status, data.current_status, actorId, data.reason],
      );
      await conn.commit();
    } catch (err) {
      await conn.rollback();
      throw err;
    } finally {
      conn.release();
    }
  },
};
