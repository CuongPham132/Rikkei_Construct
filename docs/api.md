# Tài liệu API – Rikkei Construct

- **Base URL:** `/api`
- **Xác thực:** `Authorization: Bearer <access_token>` (JWT)
- **Thứ tự middleware:** `requireAuth` → `requirePermission(...)` → `validate(zodSchema)` → `controller`
- **Định dạng lỗi:** `{ "error": { "code": "...", "message": "...", "details"?: [...] } }`

## 1. Xác thực & Hệ thống (CN09)
- `POST /api/auth/login` – Đăng nhập (public)
- `POST /api/auth/logout` – Đăng xuất (`requireAuth`)
- `GET /api/auth/me` – Thông tin người dùng & quyền (`requireAuth`)
- `POST /api/auth/change-password` – Đổi mật khẩu (`requireAuth`)
- `GET/POST/PATCH /api/accounts` – Quản lý tài khoản (`CN09_ACCOUNT_MANAGE`)
- `GET/POST /api/roles` – Quản lý vai trò & quyền (`CN09_ROLE_MANAGE`)
- `GET /api/system-logs` – Nhật ký hệ thống (`CN09_LOG_VIEW`)
- `GET/PATCH /api/notifications` – Thông báo nội bộ (`requireAuth`)
- `GET/POST /api/attachments` – Tệp đính kèm dùng chung (`requireAuth`)

## 2. Công trình (CN01)
- `GET/POST /api/projects/proposals` – Danh sách & tạo đề xuất (`CN01_VIEW` / `CN01_PROPOSE`)
- `POST /api/projects/proposals/:id/approve` – Phê duyệt đề xuất (`CN01_APPROVE`)
- `GET/PUT /api/projects`, `GET /api/projects/:id` – Danh sách, chi tiết, cập nhật (`CN01_VIEW` / `CN01_MANAGE`)

## 3. Tiến độ (CN02) & Công trường (CN06)
- `GET/POST /api/progress/tasks`, `POST /api/progress/tasks/:id/assign`, `PATCH /api/progress/tasks/:id/progress`, `PATCH /api/progress/tasks/:id/deadline`, `POST /api/progress/tasks/:id/reports`
- `GET/POST /api/site/sites`, `GET/POST /api/site/diaries`, `GET/POST /api/site/incidents`, `PATCH /api/site/incidents/:id/status`, `GET/POST /api/site/acceptances`

## 4. Vật tư & Kho (CN03)
- `GET/POST /api/inventory/materials`, `GET/POST /api/inventory/warehouses`, `GET/POST /api/inventory/suppliers`, `GET /api/inventory/stock`
- `GET/POST /api/inventory/vouchers`, `POST /api/inventory/vouchers/:id/confirm`, `POST /api/inventory/vouchers/:id/reject`
- `GET/POST /api/inventory/equipment`, `PATCH /api/inventory/equipment/:id/status`

## 5. Nhân sự (CN05), Tài chính (CN04), Hợp đồng (CN07), Báo cáo (CN08)
- `GET/POST /api/hr/employees`, `GET/POST /api/attendance`, `POST /api/attendance/:id/confirm`, `POST /api/attendance/:id/corrections`
- `GET /api/finance/overview`, `GET/POST /api/finance/transactions`, `GET/POST /api/finance/budgets`, `GET/POST /api/finance/advances`, `POST /api/finance/advances/:id/approve`, `POST /api/finance/advances/:id/disburse`, `POST /api/finance/advances/:id/settle`, `GET/POST /api/finance/payrolls`
- `GET/POST /api/contracts/proposals`, `POST /api/contracts/proposals/:id/approve`, `GET /api/contracts`, `POST /api/contracts/:id/appendices`, `POST /api/contracts/appendices/:id/approve`
- `GET /api/reports/dashboard`, `GET /api/reports/projects`, `GET /api/reports/progress`, `GET /api/reports/export`
