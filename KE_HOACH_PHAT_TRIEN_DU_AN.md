# KẾ HOẠCH PHÁT TRIỂN DỰ ÁN: PHẦN MỀM QUẢN LÝ XÂY DỰNG (MVP)

## 1. Giới thiệu dự án

Dự án **Phần mềm Quản lý Xây dựng** là hệ thống web hỗ trợ quản lý hoạt động thi công, tiến độ, vật tư – kho bãi và thu chi – chi phí cho doanh nghiệp xây dựng dân dụng quy mô nhỏ và vừa. Hệ thống được phát triển trên nền tảng source gốc `base_react_express` (React + Vite + Node.js Express + MySQL `mysql2`) theo kiến trúc **Modular Monolith**.

## 2. Bối cảnh và bài toán

Các công ty xây dựng dân dụng quy mô nhỏ và vừa thường quản lý đồng thời từ **1 đến 5 công trình**. Việc theo dõi bằng sổ sách hoặc bảng tính rời rạc dẫn đến:
- Khó nắm bắt tiến độ thực tế từng hạng mục, công việc và hình ảnh hiện trường.
- Thất thoát hoặc lệch số liệu vật tư giữa kho tổng công ty và kho tại từng công trình.
- Không kiểm soát kịp thời dòng tiền thu – chi, tạm ứng và mức độ vượt ngân sách của từng công trình.
- Dữ liệu nhân sự, vật tư và báo cáo bị phân mảnh, khó tổng hợp ở cấp công ty.

Bài toán đặt ra là xây dựng một hệ thống tập trung, liên kết dữ liệu xuyên suốt từ cấp công ty đến từng công trình, tận dụng tối đa nền tảng sẵn có của `base_react_express` và không mở rộng ngoài phạm vi MVP.

## 3. Mục tiêu sản phẩm

- **Số hóa quy trình cốt lõi**: Tạo công trình → lập kế hoạch hạng mục/công việc → phân công nhân sự → điều phối vật tư → cập nhật tiến độ & hình ảnh → ghi nhận thu chi → tổng hợp báo cáo.
- **Liên kết dữ liệu hai cấp**: Thống nhất danh mục dùng chung ở cấp công ty (nhân viên, vật tư, kho tổng) và dữ liệu vận hành theo từng công trình (tiến độ, kho công trình, thu chi, tệp đính kèm).
- **Kiểm soát ngân sách và tồn kho**: Theo dõi nhập – xuất – điều chuyển – tồn kho theo từng kho; so sánh ngân sách dự kiến với chi phí thực tế theo công trình.

## 4. Đối tượng sử dụng

- **Ban giám đốc / Quản lý công ty**: Theo dõi tổng quan tất cả công trình, báo cáo tiến độ, chi phí, tồn kho và so sánh ngân sách.
- **Chỉ huy trưởng / Quản lý công trình**: Lập kế hoạch hạng mục, phân công công việc, cập nhật tiến độ, hình ảnh và quản lý kho công trình.
- **Nhân viên kỹ thuật / Giám sát hiện trường**: Cập nhật trạng thái, phần trăm hoàn thành công việc và tải lên hình ảnh tiến độ.
- **Thủ kho / Phụ trách vật tư**: Quản lý nhập kho, xuất kho từ kho tổng xuống công trình, mua giao thẳng công trình và theo dõi tồn kho.
- **Phụ trách thu chi / Hành chính**: Ghi nhận khoản thu, khoản chi, tạm ứng và tổng hợp chi phí công trình.

## 5. Phạm vi chức năng MVP

### A. Năm phân hệ nghiệp vụ chính

| STT | Phân hệ | Chức năng cốt lõi trong MVP |
|---|---|---|
| 1 | **Quản lý công trình** | Tạo, cập nhật thông tin công trình (chủ đầu tư, địa điểm, thời gian, ngân sách dự kiến, trạng thái); theo dõi tổng quan từng công trình. |
| 2 | **Quản lý tiến độ** | Quản lý hạng mục thi công, công việc cụ thể, phân công nhân viên, ngày bắt đầu/kết thúc, trạng thái, phần trăm hoàn thành, cập nhật hình ảnh tiến độ. |
| 3 | **Quản lý vật tư và kho** | Danh mục vật tư & đơn vị tính; 1 kho tổng cấp công ty + kho riêng từng công trình; nhập kho, xuất kho (từ kho tổng xuống công trình hoặc mua giao thẳng công trình), điều chuyển vật tư, theo dõi nhập–xuất–tồn, ghi nhận chi phí vật tư theo công trình. |
| 4 | **Quản lý chi phí** | Lập ngân sách công trình; ghi nhận khoản thu, khoản chi, tạm ứng; tổng hợp chi phí vật tư, nhân công, chi khác; so sánh ngân sách với chi phí thực tế (không phải phần mềm kế toán chuyên nghiệp). |
| 5 | **Báo cáo và thống kê** | Tổng số công trình, số công trình đang thi công, theo dõi tiến độ, tổng hợp chi phí, báo cáo nhập–xuất–tồn kho, so sánh ngân sách và chi phí thực tế. |

### B. Hai nhóm chức năng hỗ trợ

1. **Tài khoản và quản lý nhân sự cơ bản**: Đăng nhập, đăng xuất; quản lý tài khoản người dùng; vai trò và quyền hạn; hồ sơ nhân viên, chức vụ; phân công nhân viên vào công trình (chưa chấm công, tính lương, chế độ nhân sự).
2. **Quản lý tệp và thông báo cơ bản**: Đính kèm hình ảnh/tài liệu vào công trình hoặc công việc; phân loại tệp; tải lên và tải xuống; thông báo các hoạt động quan trọng (chưa xây dựng hệ thống quản lý tài liệu phức tạp).

## 6. Các chức năng chưa triển khai (loại khỏi MVP)

Các chức năng sau được chuyển sang giai đoạn sau và **không đưa vào MVP dưới bất kỳ tên gọi nào**:
- Quản lý khách hàng; Tiếp nhận nhu cầu xây dựng; Quản lý khảo sát khách hàng.
- Lập và quản lý báo giá; Quản lý hợp đồng chuyên sâu.
- Chấm công và tính lương; Quản lý tổ đội chuyên sâu.
- Nhật ký công trường nâng cao; Quản lý chất lượng chuyên sâu; Quản lý thiết bị, máy móc.
- Quản lý tài liệu phiên bản nâng cao; Quy trình phê duyệt động.
- Kế toán chuyên nghiệp; Hóa đơn điện tử và quản lý thuế.
- Ứng dụng di động.

## 7. Quy trình nghiệp vụ tổng thể

```mermaid
flowchart LR
    A[1. Tạo công trình & Ngân sách] --> B[2. Lập hạng mục & Công việc]
    B --> C[3. Phân công nhân viên]
    C --> D[4. Quản lý vật tư: Nhập / Xuất / Điều chuyển]
    D --> E[5. Cập nhật tiến độ & Hình ảnh]
    E --> F[6. Ghi nhận Thu / Chi / Tạm ứng]
    F --> G[7. Báo cáo Tiến độ, Vật tư & Ngân sách]
```

Các phân hệ liên kết dữ liệu chặt chẽ:
- Công việc gắn với hạng mục và công trình; nhân viên được phân công từ danh mục nhân sự chung.
- Giao dịch xuất kho hoặc mua giao thẳng gắn với công trình và tự động đóng góp vào tổng hợp chi phí vật tư của công trình đó.
- Khoản thu/chi/tạm ứng gắn với công trình để phục vụ đối chiếu ngân sách dự kiến.

## 8. Mô hình quản lý cấp công ty và công trình

| Cấp quản lý | Dữ liệu & Chức năng thuộc cấp | Nguyên tắc tổ chức |
|---|---|---|
| **Cấp công ty** | Danh sách công trình, Danh sách nhân viên, Danh mục vật tư, Kho tổng, Báo cáo tổng hợp | Nhân viên và vật tư dùng chung 1 danh mục toàn công ty; không nhân bản danh mục theo từng công trình. |
| **Cấp công trình** | Tiến độ (hạng mục, công việc), Nhân sự được phân công, Kho công trình, Thu chi & chi phí, Hình ảnh & tài liệu | Một nhân viên có thể tham gia nhiều công trình; tồn kho quản lý riêng theo từng kho; mọi giao dịch vật tư/chi phí phát sinh ở công trình phải gắn mã công trình. |

## 9. Phân tích source hiện tại

### 9.1. Cấu trúc thư mục
Dự án sử dụng **npm workspaces** (`package.json` gốc khai báo `"workspaces": ["client", "server"]`):
- `client/`: Ứng dụng Frontend React + Vite.
  - `src/api/`: `http.js`, `auth.js`, `items.js`
  - `src/components/`: `Layout.jsx`, `ProtectedRoute.jsx`
  - `src/context/`: `AuthContext.jsx`
  - `src/pages/`: `Login.jsx`, `Register.jsx`, `Dashboard.jsx`, `Items.jsx`
- `server/`: Ứng dụng Backend Express.
  - `migrations/`: `001_create_users.sql`, `002_create_items.sql`
  - `scripts/`: `migrate.js`, `seed.js`
  - `src/config/`: `env.js`, `db.js`
  - `src/middlewares/`: `auth.js`, `validate.js`, `errorHandler.js`, `notFound.js`
  - `src/modules/auth/`: `auth.routes.js`, `auth.controller.js`, `auth.service.js`, `auth.schema.js`
  - `src/modules/items/`: `items.routes.js`, `items.controller.js`, `items.service.js`, `items.repository.js`, `items.schema.js`
  - `src/modules/users/`: `users.repository.js`
  - `src/utils/`: `AppError.js`, `asyncHandler.js`

### 9.2. Công nghệ đang sử dụng
- **Frontend** (`client/package.json`): React `^18.3.1`, React Router DOM `^6.28.0`, Axios `^1.7.9`, Vite `^6.0.7`.
- **Backend** (`server/package.json`): Node.js (`>=20`, ESM `"type": "module"`), Express `^4.21.2`, `mysql2` `^3.12.0`, `zod` `^3.24.1`, `jsonwebtoken` `^9.0.2`, `bcryptjs` `^2.4.3`, `helmet` `^8.0.0`, `cors` `^2.8.5`, `morgan` `^1.10.0`, `dotenv` `^16.4.7`.

### 9.3. Cách tổ chức Frontend & Backend
- **Frontend**: `App.jsx` định tuyến với `ProtectedRoute` và `Layout`. `AuthContext.jsx` quản lý phiên đăng nhập qua `localStorage` (`TOKEN_KEY = 'token'`) và gọi `/api/auth/me`. `http.js` tự động gắn `Authorization: Bearer <token>` và chuyển về `/login` khi gặp `401`.
- **Backend**: Tổ chức theo mô hình phân lớp `routes → controller → service → repository` kết hợp `schema` (Zod). `app.js` cấu hình middleware bảo mật (`helmet`, `cors`), logging (`morgan`), parse JSON (`1mb`), endpoint `/api/health`, mount `/api/auth` và `/api/items`, cuối cùng là `notFound` và `errorHandler`.

### 9.4. Xác thực, phân quyền, API và Cơ sở dữ liệu
- **Xác thực**: Dùng JWT (`server/src/middlewares/auth.js` - `requireAuth`). Token chứa `sub` (user ID), middleware kiểm tra Bearer token và gán `req.user = { id }`.
- **Phân quyền hiện tại**: **Chưa có phân quyền theo vai trò (RBAC)**. Hiện tại chỉ có kiểm tra sở hữu bản ghi (`owner_id`) ở module `items`.
- **API**: Chuẩn hóa lỗi qua `AppError` và `errorHandler.js` dưới dạng `{ error: { code, message, details? } }`.
- **CSDL & Migration**: Dùng file SQL tuần tự (`001_...`, `002_...`) chạy qua `server/scripts/migrate.js`. Hiện chỉ có 2 bảng: `users` (`id`, `email`, `password_hash`, `name`, `created_at`, `updated_at`) và `items` (`id`, `owner_id`, `title`, `description`, `created_at`, `updated_at`).

### 9.5. Phân loại kết quả đánh giá source

| Thành phần | Trạng thái | Căn cứ trong source |
|---|---|---|
| Khung dự án Modular Monolith (React + Express + MySQL) | **Đã có** | `package.json`, `server/src/app.js`, `client/src/App.jsx` |
| Hệ thống Migration SQL & Seed | **Đã có** | `server/scripts/migrate.js`, `server/scripts/seed.js` |
| Validate đầu vào (Zod) & Xử lý lỗi tập trung | **Đã có** | `server/src/middlewares/validate.js`, `errorHandler.js`, `AppError.js` |
| Axios interceptor, AuthContext, ProtectedRoute | **Đã có** | `client/src/api/http.js`, `context/AuthContext.jsx`, `ProtectedRoute.jsx` |
| Xác thực JWT & Bảng `users` | **Đã có nhưng cần điều chỉnh** | `server/src/middlewares/auth.js`, `001_create_users.sql` (cần bổ sung vai trò, liên kết nhân viên, trạng thái tài khoản) |
| Giao diện `Layout.jsx` & `Dashboard.jsx` | **Đã có nhưng cần điều chỉnh** | `client/src/components/Layout.jsx`, `pages/Dashboard.jsx` (cần điều chỉnh menu điều hướng và widget theo 5 phân hệ) |
| Phân quyền RBAC & Quản lý nhân sự | **Chưa có, cần phát triển** | Chưa có bảng `roles`, `employees`, `project_members` |
| 5 phân hệ nghiệp vụ (Công trình, Tiến độ, Vật tư/Kho, Chi phí, Báo cáo) | **Chưa có, cần phát triển** | Hiện chỉ có module mẫu `items` |
| Upload/Download tệp & Thông báo | **Chưa có, cần phát triển** | Chưa có middleware upload (như `multer`) và bảng lưu trữ tệp/thông báo |

## 10. Công nghệ và kiến trúc dự kiến

- **Giữ nguyên stack gốc**: React + Vite, Node.js + Express, MySQL (`mysql2`), Zod, JWT, kiến trúc Modular Monolith.
- **Đề xuất bổ sung (chỉ đề xuất, chưa cài đặt)**:
  - `multer` (Backend): Xử lý upload hình ảnh tiến độ và tài liệu đính kèm (`multipart/form-data`).

## 11. Định hướng tái sử dụng source

- **Giữ nguyên và tái sử dụng**: `server/src/config/env.js`, `db.js`, `middlewares/validate.js`, `errorHandler.js`, `notFound.js`, `utils/AppError.js`, `asyncHandler.js`, `scripts/migrate.js`, `client/src/api/http.js`, `components/ProtectedRoute.jsx`.
- **Tham khảo làm mẫu**: Cấu trúc `server/src/modules/items/` làm chuẩn để nhân bản cho các module mới (`projects`, `tasks`, `materials`, `warehouses`, `expenses`, `reports`, `employees`, `files`, `notifications`).
- **Không dùng trong sản phẩm cuối**: Có thể ẩn hoặc gỡ route `/api/items` và trang `Items.jsx` khi các module nghiệp vụ chính đã hoàn thiện.

## 12. Kế hoạch triển khai theo giai đoạn

| Giai đoạn | Mục tiêu | Công việc chính | Kết quả đầu ra | Điều kiện chuyển giai đoạn |
|---|---|---|---|---|
| **1. Phân tích yêu cầu & source** | Nắm vững nghiệp vụ MVP và nền tảng source gốc | Rà soát phạm vi, phân tích source, chốt quy trình & mô hình 2 cấp | Tài liệu `KE_HOACH_PHAT_TRIEN_DU_AN.md` | Chủ dự án duyệt phạm vi và kế hoạch |
| **2. Thiết kế kiến trúc & nghiệp vụ** | Chuẩn hóa luồng xử lý, phân quyền và API | Thiết kế ma trận phân quyền (RBAC), danh sách API endpoints, luồng trạng thái công trình/công việc/kho | Tài liệu đặc tả API & phân quyền | Chốt xong các điểm cần làm rõ về nghiệp vụ |
| **3. Thiết kế CSDL & ERD** | Xây dựng mô hình dữ liệu quan hệ chặt chẽ | Thiết kế ERD cho 5 phân hệ + nhân sự + tệp/thông báo; viết các file SQL migration | Sơ đồ ERD & bộ file `server/migrations/` | Kiểm tra toàn vẹn khóa ngoại, không dư thừa |
| **4. Nền tảng người dùng, RBAC & Công trình** | Hoàn thiện lõi hệ thống và phân hệ 1 | Nâng cấp `auth`/RBAC; xây dựng module Nhân viên, Chức vụ, Công trình, Phân công nhân sự | API + UI quản lý tài khoản, nhân sự, công trình | Đăng nhập phân quyền hoạt động, tạo/gán nhân sự vào công trình thành công |
| **5. Tiến độ & Vật tư – Kho** | Triển khai 2 phân hệ vận hành cốt lõi | Xây dựng Hạng mục, Công việc, Cập nhật tiến độ & ảnh; Danh mục vật tư, Kho tổng, Kho công trình, Nhập/Xuất/Điều chuyển | API + UI Tiến độ và Vật tư – Kho | Tồn kho tính đúng theo giao dịch; ảnh tiến độ tải lên/xem được |
| **6. Chi phí & Báo cáo** | Kiểm soát tài chính và tổng hợp số liệu | Xây dựng Ngân sách, Thu/Chi/Tạm ứng; liên kết chi phí vật tư; Báo cáo tổng hợp & so sánh ngân sách | API + UI Chi phí, Báo cáo & Thông báo | Số liệu báo cáo khớp với giao dịch kho và thu chi |
| **7. Kiểm thử & Hoàn thiện** | Đảm bảo chất lượng trước khi bàn giao | Kiểm thử luồng nghiệp vụ end-to-end, kiểm tra phân quyền, xử lý lỗi, tối ưu giao diện & tài liệu hướng dẫn | Hệ thống hoàn chỉnh, sẵn sàng chạy demo/triển khai | Pass toàn bộ test case MVP, không còn lỗi nghiêm trọng |

## 13. Rủi ro và vấn đề cần làm rõ

1. **Cơ chế phân quyền (RBAC)**: Cần xác nhận danh sách vai trò cụ thể (ví dụ: Admin/Giám đốc, Chỉ huy trưởng, Thủ kho, Kế toán nội bộ, Nhân viên) và quyền chi tiết trên từng phân hệ.
2. **Định giá xuất kho vật tư**: Khi xuất vật tư từ kho tổng xuống công trình để ghi nhận chi phí vật tư, tính theo giá nhập gần nhất, giá bình quân gia quyền hay nhập tay đơn giá tại thời điểm xuất?
3. **Lưu trữ tệp đính kèm**: Hình ảnh tiến độ và tài liệu lưu trực tiếp trên thư mục local của server (`uploads/`) hay dịch vụ lưu trữ ngoài?
4. **Quy trình tạm ứng**: Tạm ứng nhân viên/nhà thầu phụ có cần bước hoàn ứng/quyết toán riêng hay chỉ ghi nhận như một loại khoản chi/thu trong công trình?

## 14. Kết luận và định hướng tiếp theo

Source `base_react_express` cung cấp nền tảng kỹ thuật gọn nhẹ, rõ ràng và phù hợp hoàn toàn với định hướng công nghệ của dự án Phần mềm Quản lý Xây dựng. Việc giữ nguyên kiến trúc Modular Monolith và tái sử dụng các thành phần lõi sẽ giúp tập trung nguồn lực vào xử lý nghiệp vụ liên kết giữa Công trình – Tiến độ – Vật tư – Chi phí.

**Định hướng tiếp theo**: Sau khi chủ dự án xác nhận tài liệu kế hoạch và làm rõ 4 vấn đề ở Mục 13, dự án sẽ chuyển sang **Giai đoạn 2 (Thiết kế kiến trúc, phân quyền, API)** và **Giai đoạn 3 (Thiết kế CSDL & ERD)**.
