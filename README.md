# Base React + Express + MySQL

Bộ khung dự án: **React (Vite)** + **Node.js Express** + **MySQL (`mysql2`)**. Không dùng Docker, MySQL chạy local và kết nối qua `server/.env`.

## Yêu cầu
- Node.js ≥ 20
- MySQL 8+ đang chạy trên máy, và một **database rỗng** đã tạo sẵn, ví dụ:
  ```sql
  CREATE DATABASE base_app CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  ```

## Chạy lần đầu
```bash
npm install                      # cài cả client và server (npm workspaces)
cp server/.env.example server/.env   # Windows PowerShell: Copy-Item server/.env.example server/.env
# mở server/.env: điền DB_PORT / DB_USER / DB_PASSWORD / DB_NAME và JWT_SECRET (chuỗi dài ngẫu nhiên)
npm run migrate                  # tạo bảng
npm run seed                     # (tuỳ chọn) user demo@example.com / Demo@12345 + vài item
npm run dev                      # server :4000 + client :5173
```
Mở http://localhost:5173. Kiểm tra server và DB: http://localhost:4000/api/health.

## Lệnh
| Lệnh | Việc |
|---|---|
| `npm run dev` | chạy cả server và client |
| `npm run dev:server` / `dev:client` | chạy riêng từng phần |
| `npm run migrate` | áp dụng các file `server/migrations/*.sql` chưa chạy |
| `npm run seed` | tạo dữ liệu mẫu (chạy lại không lỗi) |
| `npm run build` | build client vào `client/dist` |
| `npm run start` | chạy server (không watch) |

## Cấu trúc
```
server/
  migrations/        file SQL đánh số 001_, 002_ ... chạy theo thứ tự
  scripts/           migrate.js, seed.js
  src/
    config/          env.js (đọc + kiểm tra biến), db.js (pool mysql2)
    middlewares/     auth (JWT), validate (zod), errorHandler, notFound
    modules/<tên>/   routes → controller → service → repository (+ schema zod)
client/
  src/api/           axios (http.js gắn token, tự về /login khi 401)
  src/context/       AuthContext
  src/pages/         Login, Register, Dashboard, Items
```

## API
Lỗi luôn có dạng `{ "error": { "code", "message", "details"? } }`.

| Method | Đường dẫn | Ghi chú |
|---|---|---|
| GET | `/api/health` | 200, hoặc 503 `DB_UNAVAILABLE` |
| POST | `/api/auth/register` | `{email, password(8–72), name}` → 201 `{user, token}` |
| POST | `/api/auth/login` | `{email, password}` → `{user, token}` |
| GET | `/api/auth/me` | cần `Authorization: Bearer <token>` |
| GET | `/api/items?page=1&limit=10` | `{data, page, limit, total}`, `limit` tối đa 100 |
| POST/GET/PATCH/DELETE | `/api/items[/:id]` | chỉ thao tác trên item của chính mình |

## Thêm module mới
1. Thêm `server/migrations/00N_<tên>.sql`, chạy `npm run migrate`.
2. Sao chép `server/src/modules/items/` thành module mới, đổi tên bảng/trường, schema zod.
3. Mount router trong `server/src/app.js`: `app.use('/api/<tên>', <tên>Routes)`.
4. Thêm file `client/src/api/<tên>.js` và trang trong `client/src/pages/`, khai báo route ở `App.jsx`.

## Lưu ý
- `JWT_SECRET` bắt buộc; thiếu thì server không khởi động.
- Mật khẩu tối đa 72 ký tự (giới hạn của bcrypt).
- Không commit `server/.env`.
- **Thư viện bổ sung**: `antd` + `@ant-design/icons` (giao diện ERP Dashboard), `multer` (upload tệp đính kèm).
- **Cấu hình MySQL 8 local**: Đã bật `allowPublicKeyRetrieval: true` trong `server/src/config/db.js` và `server/scripts/migrate.js` để `mysql2` kết nối được plugin `caching_sha2_password` khi chạy local không TLS.
- **Thư mục SQL**: Toàn bộ file migration (`001`–`014`) được đặt tại `sql/` ở gốc dự án.
- **Tính năng chính (Demo)**: Luồng nghiệp vụ trung tâm *Đề xuất công trình → Giám đốc phê duyệt → Phân công nhân sự & Quản lý → Lập tiến độ & Giao việc → Nhập/Xuất/Điều chuyển kho → Thu/Chi & Báo cáo*.

## Dữ liệu mẫu & Tài khoản demo

### Nạp dữ liệu mẫu toàn diện (CN01–CN09)
```bash
node server/scripts/seed/test/test-data.seed.js
node server/scripts/seed/test/test-data.verify.js
```

### Tài khoản demo theo vai trò (Mật khẩu chung: `Test@12345`)
- **Giám đốc (`DIRECTOR`):** `test_director@rikkei.vn`
- **Quản lý (`MANAGER`):** `test_manager1@rikkei.vn`, `test_manager2@rikkei.vn`, `test_manager3@rikkei.vn`
- **Kế toán (`ACCOUNTANT`):** `test_accountant1@rikkei.vn`, `test_accountant2@rikkei.vn`
- **Nhân viên (`EMPLOYEE`):** `test_staff1@rikkei.vn` (đến `test_staff7@rikkei.vn`)
- **Quản trị viên (`ADMIN`):** `test_admin@rikkei.vn`
