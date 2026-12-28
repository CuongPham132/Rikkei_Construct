ALTER TABLE employees
  ADD COLUMN department VARCHAR(100) NULL AFTER position,
  ADD COLUMN hire_date DATE NULL AFTER department;

ALTER TABLE project_members
  ADD COLUMN end_date DATE NULL AFTER joined_at,
  ADD COLUMN assigned_by BIGINT UNSIGNED NULL AFTER end_date,
  ADD COLUMN note TEXT NULL AFTER assigned_by,
  ADD CONSTRAINT fk_project_members_assigned_by FOREIGN KEY (assigned_by) REFERENCES users (id) ON DELETE SET NULL;

CREATE TABLE project_proposals (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  proposal_code VARCHAR(50) NOT NULL,
  project_name VARCHAR(255) NOT NULL,
  investor_name VARCHAR(255) NULL,
  investor_phone VARCHAR(20) NULL,
  location VARCHAR(500) NOT NULL,
  description TEXT NULL,
  estimated_value DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  expected_start_date DATE NULL,
  expected_end_date DATE NULL,
  proposed_by BIGINT UNSIGNED NOT NULL,
  proposal_date DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  status VARCHAR(30) NOT NULL DEFAULT 'CHO_DUYET',
  review_note TEXT NULL,
  reviewed_by BIGINT UNSIGNED NULL,
  reviewed_at DATETIME(3) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_project_proposals_code (proposal_code),
  KEY idx_project_proposals_status (status, proposal_date),
  KEY idx_project_proposals_proposed_by (proposed_by),
  CONSTRAINT fk_project_proposals_proposed_by FOREIGN KEY (proposed_by) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_project_proposals_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE projects
  ADD COLUMN proposal_id BIGINT UNSIGNED NULL AFTER project_code,
  ADD COLUMN actual_end_date DATE NULL AFTER expected_end_date,
  ADD COLUMN closed_at DATETIME(3) NULL AFTER status,
  ADD COLUMN closed_by BIGINT UNSIGNED NULL AFTER closed_at,
  ADD UNIQUE KEY uq_projects_proposal (proposal_id),
  ADD CONSTRAINT fk_projects_proposal FOREIGN KEY (proposal_id) REFERENCES project_proposals (id) ON DELETE RESTRICT,
  ADD CONSTRAINT fk_projects_closed_by FOREIGN KEY (closed_by) REFERENCES users (id) ON DELETE SET NULL;

CREATE TABLE project_managers (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NOT NULL,
  employee_id BIGINT UNSIGNED NOT NULL,
  manager_type VARCHAR(20) NOT NULL DEFAULT 'PRIMARY',
  assigned_by BIGINT UNSIGNED NOT NULL,
  assigned_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  end_date DATETIME(3) NULL,
  note TEXT NULL,
  active_primary_project_id BIGINT UNSIGNED GENERATED ALWAYS AS (
    CASE WHEN manager_type = 'PRIMARY' AND end_date IS NULL THEN project_id ELSE NULL END
  ) STORED,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_active_primary_project (active_primary_project_id),
  KEY idx_project_managers_project (project_id, end_date),
  KEY idx_project_managers_employee (employee_id, end_date),
  CONSTRAINT fk_project_managers_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE RESTRICT,
  CONSTRAINT fk_project_managers_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE RESTRICT,
  CONSTRAINT fk_project_managers_assigned_by FOREIGN KEY (assigned_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE project_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NOT NULL,
  changed_by BIGINT UNSIGNED NOT NULL,
  action_type VARCHAR(50) NOT NULL,
  field_name VARCHAR(100) NULL,
  old_value TEXT NULL,
  new_value TEXT NULL,
  reason TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_project_history_project_created (project_id, created_at),
  KEY idx_project_history_changed_by (changed_by),
  CONSTRAINT fk_project_history_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE RESTRICT,
  CONSTRAINT fk_project_history_changed_by FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO permissions (code, name, module_code, action, description) VALUES
  ('CN01_PROPOSE', 'Đề xuất công trình', 'CN01', 'CREATE', 'Tạo đề xuất công trình mới'),
  ('CN01_UPDATE', 'Cập nhật công trình', 'CN01', 'UPDATE', 'Cập nhật thông tin và trạng thái công trình'),
  ('CN01_ASSIGN_MANAGER', 'Phân công quản lý công trình', 'CN01', 'UPDATE', 'Chỉ định quản lý chính và hỗ trợ'),
  ('CN01_CLOSE', 'Đóng công trình', 'CN01', 'APPROVE', 'Đóng hồ sơ công trình đã hoàn thành'),
  ('CN05_VIEW', 'Xem nhân sự', 'CN05', 'VIEW', 'Xem danh sách và hồ sơ nhân viên'),
  ('CN05_MANAGE', 'Quản lý hồ sơ nhân viên', 'CN05', 'UPDATE', 'Thêm, sửa và đổi trạng thái nhân viên'),
  ('CN05_ASSIGN', 'Phân công nhân viên vào công trình', 'CN05', 'UPDATE', 'Phân công nhân sự tham gia công trình');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'DIRECTOR' AND p.code IN ('CN01_PROPOSE', 'CN01_ASSIGN_MANAGER', 'CN01_CLOSE', 'CN05_VIEW');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'MANAGER' AND p.code IN ('CN01_VIEW', 'CN01_PROPOSE', 'CN01_UPDATE', 'CN05_VIEW', 'CN05_MANAGE', 'CN05_ASSIGN');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'ACCOUNTANT' AND p.code IN ('CN05_VIEW');
