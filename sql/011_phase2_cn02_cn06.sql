ALTER TABLE tasks
  ADD COLUMN is_extra TINYINT(1) NOT NULL DEFAULT 0 AFTER progress_percent,
  ADD COLUMN extra_reason TEXT NULL AFTER is_extra;

ALTER TABLE task_assignees
  ADD COLUMN assigned_by BIGINT UNSIGNED NULL AFTER employee_id,
  ADD COLUMN assigned_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) AFTER assigned_by,
  ADD COLUMN ended_at DATETIME(3) NULL AFTER assigned_at,
  ADD COLUMN note TEXT NULL AFTER ended_at,
  ADD CONSTRAINT fk_task_assignees_assigned_by FOREIGN KEY (assigned_by) REFERENCES users (id) ON DELETE SET NULL;

CREATE TABLE task_reports (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  task_id BIGINT UNSIGNED NOT NULL,
  employee_id BIGINT UNSIGNED NOT NULL,
  report_content TEXT NOT NULL,
  difficulty TEXT NULL,
  proposed_solution TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_task_reports_task (task_id, created_at),
  KEY idx_task_reports_employee (employee_id),
  CONSTRAINT fk_task_reports_task FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE RESTRICT,
  CONSTRAINT fk_task_reports_employee FOREIGN KEY (employee_id) REFERENCES employees (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE task_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  task_id BIGINT UNSIGNED NOT NULL,
  changed_by BIGINT UNSIGNED NOT NULL,
  action_type VARCHAR(50) NOT NULL,
  field_name VARCHAR(100) NULL,
  old_value TEXT NULL,
  new_value TEXT NULL,
  reason TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_task_history_task (task_id, created_at),
  CONSTRAINT fk_task_history_task FOREIGN KEY (task_id) REFERENCES tasks (id) ON DELETE RESTRICT,
  CONSTRAINT fk_task_history_user FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE construction_sites (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  project_id BIGINT UNSIGNED NOT NULL,
  site_code VARCHAR(50) NOT NULL,
  site_name VARCHAR(255) NOT NULL,
  address VARCHAR(500) NULL,
  description TEXT NULL,
  site_status VARCHAR(30) NOT NULL DEFAULT 'DANG_HOAT_DONG',
  start_date DATE NULL,
  expected_end_date DATE NULL,
  actual_end_date DATE NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_construction_sites_code (site_code),
  KEY idx_construction_sites_project (project_id, site_status),
  CONSTRAINT fk_construction_sites_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE site_diaries (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  site_id BIGINT UNSIGNED NOT NULL,
  project_id BIGINT UNSIGNED NOT NULL,
  diary_code VARCHAR(50) NOT NULL,
  diary_date DATE NOT NULL,
  weather VARCHAR(100) NULL,
  work_description TEXT NOT NULL,
  workforce_count INT NOT NULL DEFAULT 0,
  equipment_description TEXT NULL,
  material_description TEXT NULL,
  issues TEXT NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_site_diaries_code (diary_code),
  KEY idx_site_diaries_site_date (site_id, diary_date),
  KEY idx_site_diaries_project (project_id),
  CONSTRAINT fk_site_diaries_site FOREIGN KEY (site_id) REFERENCES construction_sites (id) ON DELETE RESTRICT,
  CONSTRAINT fk_site_diaries_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE RESTRICT,
  CONSTRAINT fk_site_diaries_user FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE site_incidents (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  site_id BIGINT UNSIGNED NOT NULL,
  diary_id BIGINT UNSIGNED NULL,
  incident_code VARCHAR(50) NOT NULL,
  incident_title VARCHAR(255) NOT NULL,
  incident_description TEXT NOT NULL,
  severity VARCHAR(30) NOT NULL DEFAULT 'MEDIUM',
  reported_by BIGINT UNSIGNED NOT NULL,
  reported_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  status VARCHAR(30) NOT NULL DEFAULT 'CHO_XU_LY',
  assigned_to BIGINT UNSIGNED NULL,
  resolved_at DATETIME(3) NULL,
  resolution_note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_site_incidents_code (incident_code),
  KEY idx_site_incidents_site_status (site_id, status),
  CONSTRAINT fk_site_incidents_site FOREIGN KEY (site_id) REFERENCES construction_sites (id) ON DELETE RESTRICT,
  CONSTRAINT fk_site_incidents_diary FOREIGN KEY (diary_id) REFERENCES site_diaries (id) ON DELETE SET NULL,
  CONSTRAINT fk_site_incidents_reporter FOREIGN KEY (reported_by) REFERENCES users (id) ON DELETE RESTRICT,
  CONSTRAINT fk_site_incidents_assignee FOREIGN KEY (assigned_to) REFERENCES employees (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE incident_history (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  incident_id BIGINT UNSIGNED NOT NULL,
  changed_by BIGINT UNSIGNED NOT NULL,
  old_status VARCHAR(30) NULL,
  new_status VARCHAR(30) NOT NULL,
  action_description TEXT NULL,
  reason TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_incident_history_incident (incident_id, created_at),
  CONSTRAINT fk_incident_history_incident FOREIGN KEY (incident_id) REFERENCES site_incidents (id) ON DELETE RESTRICT,
  CONSTRAINT fk_incident_history_user FOREIGN KEY (changed_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE acceptance_records (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  site_id BIGINT UNSIGNED NOT NULL,
  project_id BIGINT UNSIGNED NOT NULL,
  work_category_id BIGINT UNSIGNED NULL,
  acceptance_code VARCHAR(50) NOT NULL,
  acceptance_name VARCHAR(255) NOT NULL,
  acceptance_date DATE NOT NULL,
  acceptance_content TEXT NOT NULL,
  result VARCHAR(30) NOT NULL,
  corrective_action TEXT NULL,
  created_by BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_acceptance_records_code (acceptance_code),
  KEY idx_acceptance_records_site (site_id, acceptance_date),
  KEY idx_acceptance_records_category (work_category_id),
  CONSTRAINT fk_acceptance_records_site FOREIGN KEY (site_id) REFERENCES construction_sites (id) ON DELETE RESTRICT,
  CONSTRAINT fk_acceptance_records_project FOREIGN KEY (project_id) REFERENCES projects (id) ON DELETE RESTRICT,
  CONSTRAINT fk_acceptance_records_category FOREIGN KEY (work_category_id) REFERENCES work_categories (id) ON DELETE SET NULL,
  CONSTRAINT fk_acceptance_records_user FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO permissions (code, name, module_code, action, description) VALUES
  ('CN02_VIEW', 'Xem tiến độ', 'CN02', 'VIEW', 'Xem hạng mục, công việc và tiến độ'),
  ('CN02_MANAGE', 'Quản lý kế hoạch tiến độ', 'CN02', 'UPDATE', 'Tạo hạng mục, công việc, giao việc và điều chỉnh'),
  ('CN02_UPDATE_PROGRESS', 'Cập nhật tiến độ công việc', 'CN02', 'UPDATE', 'Cập nhật tiến độ và gửi báo cáo công việc được giao'),
  ('CN06_VIEW', 'Xem công trường', 'CN06', 'VIEW', 'Xem thông tin công trường, nhật ký, sự cố, nghiệm thu'),
  ('CN06_MANAGE', 'Quản lý công trường', 'CN06', 'UPDATE', 'Tạo/sửa công trường, xử lý sự cố, lập nghiệm thu'),
  ('CN06_DIARY_CREATE', 'Ghi nhật ký công trường', 'CN06', 'CREATE', 'Ghi nhận nhật ký thi công tại công trường'),
  ('CN06_INCIDENT_REPORT', 'Báo cáo sự cố công trường', 'CN06', 'CREATE', 'Gửi báo cáo sự cố tại công trường');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'DIRECTOR' AND p.code IN ('CN02_VIEW', 'CN06_VIEW');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'MANAGER' AND p.code IN ('CN02_VIEW', 'CN02_MANAGE', 'CN06_VIEW', 'CN06_MANAGE', 'CN06_DIARY_CREATE', 'CN06_INCIDENT_REPORT');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'EMPLOYEE' AND p.code IN ('CN02_VIEW', 'CN02_UPDATE_PROGRESS', 'CN06_VIEW', 'CN06_DIARY_CREATE', 'CN06_INCIDENT_REPORT');
