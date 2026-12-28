INSERT IGNORE INTO permissions (code, name, module_code, action, description) VALUES
  ('CN08_VIEW', 'Xem báo cáo và thống kê', 'CN08', 'VIEW', 'Xem bảng điều khiển và các báo cáo tổng hợp'),
  ('CN08_EXPORT', 'Xuất báo cáo', 'CN08', 'EXPORT', 'Xuất dữ liệu báo cáo ra Excel hoặc PDF');

INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id FROM roles r, permissions p
WHERE r.code IN ('DIRECTOR', 'MANAGER', 'ACCOUNTANT') AND p.code IN ('CN08_VIEW', 'CN08_EXPORT');
