ALTER TABLE users
  ADD COLUMN status VARCHAR(30) NOT NULL DEFAULT 'ACTIVE' AFTER name,
  ADD COLUMN last_login_at DATETIME(3) NULL AFTER status;

CREATE TABLE permissions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(80) NOT NULL,
  name VARCHAR(150) NOT NULL,
  module_code VARCHAR(30) NOT NULL,
  action VARCHAR(30) NOT NULL,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_permissions_code (code),
  KEY idx_permissions_module_action (module_code, action)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE role_permissions (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id BIGINT UNSIGNED NOT NULL,
  permission_id BIGINT UNSIGNED NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_role_permissions_role_perm (role_id, permission_id),
  KEY idx_role_permissions_perm (permission_id),
  CONSTRAINT fk_role_permissions_role FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE,
  CONSTRAINT fk_role_permissions_perm FOREIGN KEY (permission_id) REFERENCES permissions (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE system_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  action_type VARCHAR(50) NOT NULL,
  module_code VARCHAR(30) NOT NULL,
  target_type VARCHAR(50) NULL,
  target_id BIGINT UNSIGNED NULL,
  description TEXT NULL,
  ip_address VARCHAR(45) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_system_logs_user_created (user_id, created_at),
  KEY idx_system_logs_module_created (module_code, created_at),
  KEY idx_system_logs_target (target_type, target_id),
  CONSTRAINT fk_system_logs_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO roles (code, name, description) VALUES
  ('ADMIN', 'Quản trị viên', 'Quản trị tài khoản, phân quyền và cấu hình hệ thống'),
  ('DIRECTOR', 'Giám đốc', 'Điều hành công ty và phê duyệt các đề xuất nghiệp vụ'),
  ('MANAGER', 'Quản lý', 'Quản lý công trình, tiến độ, vật tư và công trường'),
  ('ACCOUNTANT', 'Kế toán', 'Quản lý thu chi, công nợ, tạm ứng và bảng lương'),
  ('EMPLOYEE', 'Nhân viên', 'Thực hiện công việc được giao và cập nhật tiến độ');

INSERT IGNORE INTO permissions (code, name, module_code, action, description) VALUES
  ('CN01_VIEW', 'Xem công trình', 'CN01', 'VIEW', 'Xem danh sách và chi tiết công trình'),
  ('CN01_APPROVE', 'Phê duyệt đề xuất công trình', 'CN01', 'APPROVE', 'Chỉ Giám đốc được phê duyệt đề xuất công trình'),
  ('CN09_ACCOUNT_MANAGE', 'Quản lý tài khoản', 'CN09', 'UPDATE', 'Tạo, khóa, mở khóa tài khoản người dùng'),
  ('CN09_ROLE_MANAGE', 'Quản lý vai trò và phân quyền', 'CN09', 'UPDATE', 'Quản lý vai trò và gán quyền chức năng'),
  ('CN09_LOG_VIEW', 'Xem nhật ký hệ thống', 'CN09', 'VIEW', 'Tra cứu lịch sử hoạt động hệ thống');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'ADMIN' AND p.code IN ('CN09_ACCOUNT_MANAGE', 'CN09_ROLE_MANAGE', 'CN09_LOG_VIEW');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code = 'DIRECTOR' AND p.code IN ('CN01_VIEW', 'CN01_APPROVE', 'CN09_LOG_VIEW');
