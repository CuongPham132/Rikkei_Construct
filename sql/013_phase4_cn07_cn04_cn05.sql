CREATE TABLE contract_proposals (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  proposal_code VARCHAR(50) NOT NULL,
  project_id BIGINT UNSIGNED NOT NULL,
  contract_name VARCHAR(255) NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  proposed_value DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  start_date DATE NULL,
  end_date DATE NULL,
  contract_content TEXT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'CHO_DUYET',
  proposed_by BIGINT UNSIGNED NOT NULL,
  reviewed_by BIGINT UNSIGNED NULL,
  reviewed_at DATETIME(3) NULL,
  review_note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_contract_proposals_code (proposal_code),
  KEY idx_contract_proposals_project (project_id, status),
  CONSTRAINT fk_contract_proposals_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE RESTRICT,
  CONSTRAINT fk_contract_proposals_proposer FOREIGN KEY (proposed_by) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_contract_proposals_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE contracts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  contract_code VARCHAR(50) NOT NULL,
  proposal_id BIGINT UNSIGNED NOT NULL,
  project_id BIGINT UNSIGNED NOT NULL,
  contract_name VARCHAR(255) NOT NULL,
  customer_name VARCHAR(255) NOT NULL,
  original_value DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  current_value DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  start_date DATE NULL,
  end_date DATE NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'DANG_THUC_HIEN',
  approved_by BIGINT UNSIGNED NOT NULL,
  approved_at DATETIME(3) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_contracts_code (contract_code),
  UNIQUE KEY uq_contracts_proposal (proposal_id),
  KEY idx_contracts_project (project_id, status),
  CONSTRAINT fk_contracts_proposal FOREIGN KEY (proposal_id) REFERENCES contract_proposals (id) ON DELETE RESTRICT,
  CONSTRAINT fk_contracts_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE RESTRICT,
  CONSTRAINT fk_contracts_approver FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE contract_appendices (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  contract_id BIGINT UNSIGNED NOT NULL,
  appendix_code VARCHAR(50) NOT NULL,
  appendix_name VARCHAR(255) NOT NULL,
  content TEXT NULL,
  value_adjustment DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  new_end_date DATE NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'CHO_PHE_DUYET',
  proposed_by BIGINT UNSIGNED NOT NULL,
  approved_by BIGINT UNSIGNED NULL,
  approved_at DATETIME(3) NULL,
  review_note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_contract_appendices_code (appendix_code),
  KEY idx_contract_appendices_contract (contract_id, status),
  CONSTRAINT fk_contract_appendices_contract FOREIGN KEY (contract_id) REFERENCES contracts (id) ON DELETE RESTRICT,
  CONSTRAINT fk_contract_appendices_proposer FOREIGN KEY (proposed_by) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_contract_appendices_approver FOREIGN KEY (approved_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE contract_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  contract_id BIGINT UNSIGNED NOT NULL,
  changed_by BIGINT UNSIGNED NOT NULL,
  action_type VARCHAR(50) NOT NULL,
  old_value TEXT NULL,
  new_value TEXT NULL,
  reason TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_contract_history_contract (contract_id, created_at),
  CONSTRAINT fk_contract_history_contract FOREIGN KEY (contract_id) REFERENCES contracts (id) ON DELETE RESTRICT,
  CONSTRAINT fk_contract_history_user FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE project_budgets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NOT NULL,
  budget_code VARCHAR(50) NOT NULL,
  total_budget DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
  created_by BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_project_budgets_project (project_id),
  UNIQUE KEY uq_project_budgets_code (budget_code),
  CONSTRAINT fk_project_budgets_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE RESTRICT,
  CONSTRAINT fk_project_budgets_user FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE budget_adjustments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  budget_id BIGINT UNSIGNED NOT NULL,
  old_amount DECIMAL(15,2) NOT NULL,
  proposed_amount DECIMAL(15,2) NOT NULL,
  reason TEXT NOT NULL,
  proposed_by BIGINT UNSIGNED NOT NULL,
  reviewed_by BIGINT UNSIGNED NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'CHO_DUYET',
  reviewed_at DATETIME(3) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_budget_adjustments_budget (budget_id, status),
  CONSTRAINT fk_budget_adjustments_budget FOREIGN KEY (budget_id) REFERENCES project_budgets (id) ON DELETE RESTRICT,
  CONSTRAINT fk_budget_adjustments_proposer FOREIGN KEY (proposed_by) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_budget_adjustments_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE receivables (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NOT NULL,
  contract_id BIGINT UNSIGNED NULL,
  debtor_name VARCHAR(255) NOT NULL,
  total_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  paid_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  due_date DATE NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'UNPAID',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_receivables_project (project_id, status),
  CONSTRAINT fk_receivables_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE RESTRICT,
  CONSTRAINT fk_receivables_contract FOREIGN KEY (contract_id) REFERENCES contracts (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payables (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NULL,
  supplier_id BIGINT UNSIGNED NULL,
  creditor_name VARCHAR(255) NOT NULL,
  total_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  paid_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  due_date DATE NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'UNPAID',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_payables_project (project_id, status),
  CONSTRAINT fk_payables_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL,
  CONSTRAINT fk_payables_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE project_costs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NOT NULL,
  transaction_id BIGINT UNSIGNED NULL,
  cost_category VARCHAR(50) NOT NULL,
  cost_name VARCHAR(255) NOT NULL,
  amount DECIMAL(15,2) NOT NULL,
  cost_date DATE NOT NULL,
  is_out_of_budget TINYINT(1) NOT NULL DEFAULT 0,
  reason TEXT NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_project_costs_tx (transaction_id),
  KEY idx_project_costs_project (project_id, cost_category),
  CONSTRAINT fk_project_costs_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE RESTRICT,
  CONSTRAINT fk_project_costs_tx FOREIGN KEY (transaction_id) REFERENCES financial_transactions (id) ON DELETE RESTRICT,
  CONSTRAINT fk_project_costs_user FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE payrolls (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  payroll_code VARCHAR(50) NOT NULL,
  employee_id BIGINT UNSIGNED NOT NULL,
  payroll_month INT NOT NULL,
  payroll_year INT NOT NULL,
  work_days DECIMAL(5,2) NOT NULL DEFAULT 0.00,
  base_salary DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  allowance_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  deduction_amount DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  total_salary DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  status VARCHAR(30) NOT NULL DEFAULT 'DRAFT',
  created_by BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payrolls_code (payroll_code),
  UNIQUE KEY uq_payrolls_emp_period (employee_id, payroll_month, payroll_year),
  CONSTRAINT fk_payrolls_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE RESTRICT,
  CONSTRAINT fk_payrolls_user FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE attendance (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  employee_id BIGINT UNSIGNED NOT NULL,
  project_id BIGINT UNSIGNED NULL,
  attendance_date DATE NOT NULL,
  work_days DECIMAL(4,2) NOT NULL DEFAULT 1.00,
  attendance_status VARCHAR(30) NOT NULL DEFAULT 'BINH_THUONG',
  confirmation_status VARCHAR(30) NOT NULL DEFAULT 'CHO_XAC_NHAN',
  confirmed_by BIGINT UNSIGNED NULL,
  confirmed_at DATETIME(3) NULL,
  note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_attendance_emp_date (employee_id, attendance_date),
  KEY idx_attendance_status (confirmation_status, attendance_date),
  CONSTRAINT fk_attendance_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE RESTRICT,
  CONSTRAINT fk_attendance_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE SET NULL,
  CONSTRAINT fk_attendance_confirmer FOREIGN KEY (confirmed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE attendance_corrections (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  attendance_id BIGINT UNSIGNED NOT NULL,
  employee_id BIGINT UNSIGNED NOT NULL,
  requested_work_days DECIMAL(4,2) NOT NULL,
  reason TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'CHO_XU_LY',
  reviewed_by BIGINT UNSIGNED NULL,
  reviewed_at DATETIME(3) NULL,
  review_note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_att_corr_att (attendance_id, status),
  CONSTRAINT fk_att_corr_att FOREIGN KEY (attendance_id) REFERENCES attendance (id) ON DELETE RESTRICT,
  CONSTRAINT fk_att_corr_emp FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE RESTRICT,
  CONSTRAINT fk_att_corr_rev FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO financial_categories (name, transaction_type) VALUES
  ('Thanh toán hợp đồng', 'INCOME'),
  ('Chi phí vật tư', 'EXPENSE'),
  ('Chi phí nhân công', 'EXPENSE'),
  ('Chi phí khác', 'EXPENSE');

INSERT IGNORE INTO permissions (code, name, module_code, action, description) VALUES
  ('CN07_VIEW', 'Xem hợp đồng', 'CN07', 'VIEW', 'Xem danh sách và chi tiết hợp đồng'),
  ('CN07_PROPOSE', 'Đề xuất hợp đồng & phụ lục', 'CN07', 'CREATE', 'Tạo đề xuất hợp đồng và phụ lục'),
  ('CN07_APPROVE', 'Phê duyệt hợp đồng & phụ lục', 'CN07', 'APPROVE', 'Chỉ Giám đốc phê duyệt hợp đồng và phụ lục'),
  ('CN04_VIEW', 'Xem tài chính', 'CN04', 'VIEW', 'Xem tổng quan tài chính, thu chi, công nợ'),
  ('CN04_MANAGE', 'Quản lý thu chi, tạm ứng, lương', 'CN04', 'UPDATE', 'Ghi nhận thu chi, giải ngân, hoàn ứng, bảng lương'),
  ('CN04_APPROVE', 'Phê duyệt tài chính', 'CN04', 'APPROVE', 'Phê duyệt điều chỉnh ngân sách và tạm ứng'),
  ('CN05_ATTENDANCE_RECORD', 'Ghi nhận chấm công', 'CN05', 'CREATE', 'Nhân viên chấm công và gửi yêu cầu điều chỉnh'),
  ('CN05_ATTENDANCE_CONFIRM', 'Xác nhận chấm công', 'CN05', 'APPROVE', 'Quản lý xác nhận và duyệt điều chỉnh chấm công');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'DIRECTOR' AND p.code IN ('CN07_VIEW', 'CN07_APPROVE', 'CN04_VIEW', 'CN04_APPROVE');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'MANAGER' AND p.code IN ('CN07_VIEW', 'CN07_PROPOSE', 'CN04_VIEW', 'CN05_ATTENDANCE_CONFIRM');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'ACCOUNTANT' AND p.code IN ('CN07_VIEW', 'CN04_VIEW', 'CN04_MANAGE');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'EMPLOYEE' AND p.code IN ('CN05_ATTENDANCE_RECORD');
