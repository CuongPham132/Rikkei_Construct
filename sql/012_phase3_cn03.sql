ALTER TABLE materials
  ADD COLUMN min_stock DECIMAL(15,3) NOT NULL DEFAULT 0.000 AFTER reference_price,
  ADD COLUMN description TEXT NULL AFTER min_stock;

CREATE TABLE suppliers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  supplier_code VARCHAR(50) NOT NULL,
  supplier_name VARCHAR(255) NOT NULL,
  phone VARCHAR(20) NULL,
  email VARCHAR(100) NULL,
  address VARCHAR(500) NULL,
  tax_code VARCHAR(50) NULL,
  note TEXT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_suppliers_code (supplier_code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE inventory (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  warehouse_id BIGINT UNSIGNED NOT NULL,
  material_id BIGINT UNSIGNED NOT NULL,
  quantity DECIMAL(15,3) NOT NULL DEFAULT 0.000,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_inventory_warehouse_material (warehouse_id, material_id),
  KEY idx_inventory_material (material_id),
  CONSTRAINT chk_inventory_quantity CHECK (quantity >= 0),
  CONSTRAINT fk_inventory_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (id) ON DELETE RESTRICT,
  CONSTRAINT fk_inventory_material FOREIGN KEY (material_id) REFERENCES materials (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE inventory_transactions
  ADD COLUMN supplier_id BIGINT UNSIGNED NULL AFTER project_id,
  ADD COLUMN confirmed_by BIGINT UNSIGNED NULL AFTER created_by,
  ADD COLUMN confirmed_at DATETIME(3) NULL AFTER confirmed_by,
  ADD COLUMN reject_reason TEXT NULL AFTER note,
  ADD CONSTRAINT fk_inventory_tx_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers (id) ON DELETE RESTRICT,
  ADD CONSTRAINT fk_inventory_tx_confirmed_by FOREIGN KEY (confirmed_by) REFERENCES users (id) ON DELETE SET NULL;

CREATE TABLE equipment (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  equipment_code VARCHAR(50) NOT NULL,
  equipment_name VARCHAR(255) NOT NULL,
  category VARCHAR(100) NULL,
  serial_number VARCHAR(100) NULL,
  purchase_date DATE NULL,
  warehouse_id BIGINT UNSIGNED NULL,
  project_id BIGINT UNSIGNED NULL,
  current_status VARCHAR(30) NOT NULL DEFAULT 'SAN_SANG',
  description TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_equipment_code (equipment_code),
  KEY idx_equipment_warehouse (warehouse_id, current_status),
  KEY idx_equipment_project (project_id, current_status),
  CONSTRAINT fk_equipment_warehouse FOREIGN KEY (warehouse_id) REFERENCES warehouses (id) ON DELETE SET NULL,
  CONSTRAINT fk_equipment_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE equipment_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  equipment_id BIGINT UNSIGNED NOT NULL,
  old_warehouse_id BIGINT UNSIGNED NULL,
  new_warehouse_id BIGINT UNSIGNED NULL,
  old_project_id BIGINT UNSIGNED NULL,
  new_project_id BIGINT UNSIGNED NULL,
  old_status VARCHAR(30) NULL,
  new_status VARCHAR(30) NOT NULL,
  changed_by BIGINT UNSIGNED NOT NULL,
  reason TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_equipment_history_eq (equipment_id, created_at),
  CONSTRAINT fk_equipment_history_eq FOREIGN KEY (equipment_id) REFERENCES equipment (id) ON DELETE RESTRICT,
  CONSTRAINT fk_equipment_history_user FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO units (name, symbol) VALUES ('Bao', 'bao'), ('Tấn', 'tấn'), ('Khối', 'm3'), ('Cái', 'cái');

INSERT IGNORE INTO permissions (code, name, module_code, action, description) VALUES
  ('CN03_VIEW', 'Xem vật tư, kho và thiết bị', 'CN03', 'VIEW', 'Tra cứu danh mục, tồn kho và lịch sử'),
  ('CN03_MANAGE', 'Quản lý danh mục vật tư, kho, thiết bị', 'CN03', 'UPDATE', 'Thêm, sửa vật tư, kho, thiết bị'),
  ('CN03_SUPPLIER_MANAGE', 'Quản lý nhà cung cấp', 'CN03', 'UPDATE', 'Thêm, sửa nhà cung cấp'),
  ('CN03_VOUCHER_CREATE', 'Lập phiếu nhập/xuất/điều chuyển', 'CN03', 'CREATE', 'Lập phiếu kho'),
  ('CN03_VOUCHER_CONFIRM', 'Xác nhận phiếu kho', 'CN03', 'APPROVE', 'Xác nhận hoặc từ chối phiếu kho');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'DIRECTOR' AND p.code IN ('CN03_VIEW');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'MANAGER' AND p.code IN ('CN03_VIEW', 'CN03_MANAGE', 'CN03_SUPPLIER_MANAGE', 'CN03_VOUCHER_CREATE', 'CN03_VOUCHER_CONFIRM');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'ACCOUNTANT' AND p.code IN ('CN03_VIEW', 'CN03_SUPPLIER_MANAGE');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'EMPLOYEE' AND p.code IN ('CN03_VIEW', 'CN03_VOUCHER_CREATE');
