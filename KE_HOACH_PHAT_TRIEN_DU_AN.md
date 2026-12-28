# KẾ HOẠCH PHÁT TRIỂN DỰ ÁN: RIKKEI CONSTRUCT (PHẦN MỀM QUẢN LÝ XÂY DỰNG)

## 1. Giới thiệu dự án

**Rikkei Construct** là hệ thống web quản lý hoạt động xây dựng cho doanh nghiệp quy mô vừa, quản lý đồng thời nhiều công trình. Hệ thống được phát triển trên nền tảng source gốc `base_react_express` theo kiến trúc **Modular Monolith**.

## 2. Phạm vi chức năng (9 phân hệ CN01–CN09)

| Mã | Phân hệ | Phạm vi chính |
|---|---|---|
| **CN01** | Quản lý công trình | Đề xuất công trình, Giám đốc phê duyệt, tạo hồ sơ chính thức, phân công Quản lý chính/hỗ trợ, vòng đời 6 trạng thái, lịch sử & đóng công trình |
| **CN02** | Quản lý tiến độ | Hạng mục, công việc chi tiết, phân công nhân viên, cập nhật tiến độ (0–100%), báo cáo tình trạng, công việc phát sinh, quá hạn & lịch sử |
| **CN03** | Quản lý vật tư & kho | Danh mục vật tư, nhà cung cấp, kho chung & kho công trình, nhập/xuất/điều chuyển kho, tồn kho, thiếu hụt, máy móc thiết bị |
| **CN04** | Quản lý tài chính | Ngân sách & điều chỉnh, thu/chi, tạm ứng & quyết toán, công nợ phải thu/phải trả, chi phí công trình, bảng lương & phụ cấp |
| **CN05** | Quản lý nhân sự | Hồ sơ nhân viên, phân công công trình, chấm công (nhiều ca/công trình/ngày), xác nhận & điều chỉnh chấm công, tổng hợp ngày công |
| **CN06** | Quản lý công trường | Thông tin công trường, nhật ký công trường, báo cáo & xử lý sự cố, biên bản nghiệm thu (Đạt/Không đạt) |
| **CN07** | Quản lý hợp đồng | Đề xuất & phê duyệt hợp đồng với chủ đầu tư, phụ lục hợp đồng, tình hình thực hiện & lịch sử |
| **CN08** | Báo cáo & thống kê | Dashboard tổng quan Giám đốc, 7 nhóm báo cáo tổng hợp từ dữ liệu nguồn `CN01`–`CN07`, lọc & xuất Excel/PDF |
| **CN09** | Tài khoản & hệ thống | Đăng nhập/xuất, quản lý tài khoản, vai trò, phân quyền (RBAC + phạm vi công trình), nhật ký hệ thống, thông báo & tệp đính kèm dùng chung |

## 3. Quyết định công nghệ đã chốt

Tuân thủ [requirement.md](file:///d:/Công%20nghệ%20nền%20tảng/base_react_express/requirement.md) của source gốc:
- **Frontend**: React + Vite + **JavaScript**, Ant Design, React Router DOM, Axios.
- **Backend**: Node.js + Express + **JavaScript ESM**, Zod, JWT, `bcryptjs`, Multer (tải tệp khi cần).
- **Cơ sở dữ liệu**: **MySQL 8** + **`mysql2` (SQL thuần, không dùng ORM)**.
- **Không sử dụng**: TypeScript, Prisma, Docker hoặc Docker Compose.

## 4. Các quyết định nghiệp vụ & kỹ thuật đã thống nhất

1. **Tiến độ (`CN02`)**: Định hướng tính tiến độ tổng thể theo **trọng số khối lượng công việc**. Chưa tự ý triển khai công thức tính cho đến khi quy định rõ trường dữ liệu và cách tính.
2. **Tài chính & Lương (`CN04`)**:
   - Phiên bản 1 **chưa tự động tính lương thực nhận**. Hệ thống hỗ trợ tổng hợp chấm công đã xác nhận, lương cơ bản và phụ cấp để Kế toán lập bảng lương.
   - **Chưa đặt hạn mức chi tiêu cố định** cho Quản lý.
   - **Tạm ứng** vẫn phải được Giám đốc phê duyệt trước khi Kế toán giải ngân.
3. **Chấm công (`CN05`)**:
   - Cho phép **nhiều bản ghi chấm công trong một ngày** nếu nhân viên làm nhiều ca hoặc nhiều công trình.
   - Phải **tránh cộng trùng ngày công** khi tổng hợp lương (bổ sung quy tắc dữ liệu tương ứng vào DLD).

## 5. Checklist rà soát bắt buộc trước khi code (Pre-Code Checklist)

Trước khi bắt đầu Phase 0, cần thực hiện và xác nhận:
1. Đối chiếu lại danh sách 57+1 bảng với ERD và từ điển dữ liệu.
2. Kiểm tra các bảng còn thiếu hoặc tên bảng chưa thống nhất giữa các tài liệu.
3. Rà soát quan hệ giữa `FINANCIAL_TRANSACTION`, `RECEIPT`, `PAYMENT` và `PROJECT_COST` để tránh ghi nhận trùng tiền.
4. Rà soát cơ chế khóa tồn kho (`SELECT ... FOR UPDATE` trong Transaction) khi xác nhận phiếu xuất và điều chuyển kho.
5. Cập nhật HLD theo đúng công nghệ đã xác nhận (JavaScript ESM + `mysql2`, bỏ TypeScript/Prisma).

## 6. Kế hoạch triển khai 6 Phase

| Phase | Phạm vi | Nội dung chính (CSDL + API + UI) | Tiêu chí hoàn thành & Điều kiện chuyển Phase |
|---|---|---|---|
| **Phase 0** | **CN09 lõi & Dùng chung** | `ACCOUNT`, `ROLE`, `PERMISSION`, `ACCOUNT_ROLE`, `ROLE_PERMISSION`, `SYSTEM_LOG`, `NOTIFICATION`, `ATTACHMENT`; Middleware `requireAuth`, `requireRole`, `requirePermission`, `auditLog`, `upload` (Multer); Ant Design Layout ERP, Login, Quản lý tài khoản/vai trò/quyền, Nhật ký | Đăng nhập 5 vai trò hoạt động; tài khoản khóa bị chặn; Admin không tự có quyền duyệt nghiệp vụ; không lỗi `500` |
| **Phase 1** | **CN05 cơ bản + CN01** | `EMPLOYEE`, `PROJECT_ASSIGNMENT`, `PROJECT_PROPOSAL`, `PROJECT`, `PROJECT_MANAGER`, `PROJECT_HISTORY` | Luồng Đề xuất → Giám đốc duyệt (Transaction) → Phân công Quản lý chính → Vòng đời 6 trạng thái → Đóng công trình chạy thông suốt |
| **Phase 2** | **CN02 + CN06** | `WORK_ITEM`, `TASK`, `TASK_ASSIGNMENT`, `TASK_PROGRESS`, `TASK_REPORT`, `TASK_HISTORY`, `CONSTRUCTION_SITE`, `SITE_DIARY`, `SITE_INCIDENT`, `INCIDENT_HISTORY`, `ACCEPTANCE_RECORD` | Nhân viên chỉ cập nhật việc được giao; nghiệm thu Không đạt bắt buộc có khắc phục; upload ảnh hoạt động |
| **Phase 3** | **CN03** | `MATERIAL`, `SUPPLIER`, `WAREHOUSE`, `INVENTORY`, `GOODS_RECEIPT` (+ detail), `GOODS_ISSUE` (+ detail), `STOCK_TRANSFER` (+ detail), `EQUIPMENT`, `EQUIPMENT_HISTORY` | Xác nhận phiếu dùng Transaction + khóa tồn kho, không bao giờ âm tồn kho |
| **Phase 4** | **CN07 + CN04 + Chấm công/Lương** | `CONTRACT_PROPOSAL`, `CONTRACT`, `CONTRACT_APPENDIX`, `CONTRACT_IMPLEMENTATION`, `CONTRACT_HISTORY`; 14 bảng `CN04`; `ATTENDANCE`, `ATTENDANCE_CORRECTION`, `ATTENDANCE_HISTORY` | Phụ lục duyệt mới đổi giá trị hợp đồng; Tạm ứng duyệt mới giải ngân; Bảng lương lấy chấm công đã xác nhận, không cộng trùng ngày công |
| **Phase 5** | **CN08 & Hoàn thiện** | Dashboard Giám đốc, 7 nhóm báo cáo tổng hợp từ `CN01`–`CN07`, xuất Excel/PDF; kiểm thử end-to-end 5 vai trò | Số liệu báo cáo khớp dữ liệu gốc; đạt toàn bộ tiêu chí `requirement.md` |
