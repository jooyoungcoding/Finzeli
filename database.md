# Tài liệu Cấu trúc Cơ sở Dữ liệu (`database.md`)

Tài liệu này mô tả toàn bộ cấu trúc cơ sở dữ liệu **PostgreSQL 17** của dự án **Personal Finance (Finzeli)**, được tổng hợp trực tiếp từ các bản Flyway migration (`V1` → `V8`) và tầng JPA Entity trong `apps/backend`.

---

## 1. Tổng quan Hệ thống Database

- **Hệ quản trị CSDL:** PostgreSQL 17 (chạy qua Docker Compose tại `127.0.0.1:5432`, database mặc định `finance`).
- **Quản lý Schema:** Flyway (`apps/backend/src/main/resources/db/migration/V1..V8`). Hibernate đặt chế độ `ddl-auto: validate` (chỉ kiểm tra khớp schema, không tự sửa bảng) và múi giờ JDBC `UTC`.
- **Quy ước chung:**
  - Toàn bộ khóa chính của 13 bảng nghiệp vụ đều sử dụng `UUID` sinh tự động bằng `gen_random_uuid()`.
  - Giá trị tiền tệ dùng kiểu `NUMERIC(15, 2)` (tối đa 13 chữ số phần nguyên và 2 chữ số thập phân — tránh sai số dấu phẩy động).
  - Thời điểm phát sinh dùng `TIMESTAMPTZ` (lưu kèm múi giờ chuẩn UTC).

### Bảng tổng hợp 13 bảng nghiệp vụ

| STT | Tên bảng | Nhóm nghiệp vụ | Migration | Trạng thái JPA Entity (Backend) | Mô tả ngắn |
| :---: | :--- | :--- | :---: | :--- | :--- |
| 1 | [`users`](#31-bảng-users--hồ-sơ--tài-khoản-người-dùng) | Auth & User | `V2`, `V3`, `V4` | ✅ Đã map (`User.java`) | Thông tin tài khoản, đăng nhập và tùy chọn tiền tệ/múi giờ |
| 2 | [`refresh_tokens`](#32-bảng-refresh_tokens--phiên-đăng-nhập--làm-mới-jwt) | Auth & User | `V2` | ✅ Đã map (`RefreshToken.java`) | Quản lý refresh token xoay vòng và thời hạn phiên 90 ngày |
| 3 | [`bank_accounts`](#41-bảng-bank_accounts--ví--số-dư-tài-khoản) | Ví & Nhập số dư | `V4` | ✅ Đã map (`BankAccount.java`) | Các bản ghi số dư/ví của người dùng (không lưu thông tin nhạy cảm ngân hàng) |
| 4 | [`balance_imports`](#42-bảng-balance_imports--lịch-sử-quét-ảnh--nhập-sao-kê) | Ví & Nhập số dư | `V4` | ⏳ Chưa map Entity | Lô xử lý nhập số dư/giao dịch từ ảnh chụp màn hình, CSV, PDF |
| 5 | [`categories`](#51-bảng-categories--danh-mục-thu--chi) | Danh mục & Giao dịch | `V4`, `V7`, `V8` | ⏳ Skeleton (`Category.java`) | Danh mục thu/chi do từng người dùng tự tạo (kèm chọn `icon`, `color`) |
| 6 | [`mcc_mappings`](#52-bảng-mcc_mappings--ánh-xạ-mã-mcc-theo-người-dùng) | Danh mục & Giao dịch | `V4`, `V8` | ⏳ Skeleton (`MccMapping.java`) | Ánh xạ mã Merchant Category Code (4 số) sang danh mục riêng của từng user |
| 7 | [`transactions`](#53-bảng-transactions--sổ-cái-giao-dịch) | Danh mục & Giao dịch | `V4` | ⏳ Skeleton (`Transaction.java`) | Lưu toàn bộ giao dịch thu nhập, chi tiêu và chuyển khoản nội bộ |
| 8 | [`budgets`](#61-bảng-budgets--hạn-mức-ngân-sách) | Ngân sách & Tiết kiệm | `V5` | ⏳ Skeleton (`Budget.java`) | Ngân sách chi tiêu theo ngày/tuần/tháng/tùy chỉnh và ngưỡng cảnh báo |
| 9 | [`saving_goals`](#62-bảng-saving_goals--mục-tiêu-tiết-kiệm) | Ngân sách & Tiết kiệm | `V5` | ⏳ Chưa map Entity | Các mục tiêu tích lũy tài chính (mua xe, du lịch, quỹ khẩn cấp...) |
| 10 | [`saving_goal_contributions`](#63-bảng-saving_goal_contributions--lịch-sử-nạp--rút-mục-tiêu-tiết-kiệm) | Ngân sách & Tiết kiệm | `V5` | ⏳ Chưa map Entity | Nhật ký từng lần nạp vào hoặc rút ra khỏi mục tiêu tiết kiệm |
| 11 | [`notifications`](#71-bảng-notifications--thông-báo-trong-ứng-dụng) | Thông báo & AI Chat | `V6` | ⏳ Skeleton (`Notification.java`) | Thông báo vượt ngân sách, đạt cột mốc tiết kiệm, báo cáo tuần, gợi ý AI |
| 12 | [`ai_chat_sessions`](#72-bảng-ai_chat_sessions--phiên-trò-chuyện-trợ-lý-ai) | Thông báo & AI Chat | `V6` | ⏳ Chưa map Entity | Danh sách các cuộc hội thoại với trợ lý tài chính AI |
| 13 | [`ai_chat_messages`](#73-bảng-ai_chat_messages--tin-nhắn-trong-phiên-ai-chat) | Thông báo & AI Chat | `V6` | ⏳ Chưa map Entity | Nội dung từng tin nhắn (`user`/`assistant`/`system`) và thống kê token |

---

## 2. Sơ đồ Quan hệ Thực thể (ERD)

```mermaid
erDiagram
    users ||--o{ refresh_tokens : "sở hữu"
    users ||--o{ bank_accounts : "sở hữu"
    users ||--o{ balance_imports : "thực hiện"
    users ||--o{ categories : "tự tạo & sở hữu"
    users ||--o{ mcc_mappings : "cấu hình ánh xạ MCC"
    users ||--o{ transactions : "ghi nhận"
    users ||--o{ budgets : "thiết lập"
    users ||--o{ saving_goals : "đặt mục tiêu"
    users ||--o{ notifications : "nhận"
    users ||--o{ ai_chat_sessions : "trò chuyện"

    bank_accounts ||--o{ balance_imports : "nhập vào"
    bank_accounts ||--o{ transactions : "phát sinh trên"

    categories ||--o{ categories : "danh mục cha (parent_id)"
    categories ||--o{ mcc_mappings : "gắn với mã MCC"
    categories ||--o{ transactions : "phân loại"
    categories ||--o{ budgets : "giới hạn theo"

    balance_imports ||--o{ transactions : "tạo ra từ lô import"

    saving_goals ||--o{ saving_goal_contributions : "ghi nhận đóng góp"
    transactions ||--o{ saving_goal_contributions : "liên kết giao dịch"

    ai_chat_sessions ||--o{ ai_chat_messages : "chứa tin nhắn"
```

---

## 3. Nhóm Auth & Người dùng (`V2`, `V3`, `V4`)

### 3.1. Bảng `users` — Hồ sơ & Tài khoản Người dùng
Lưu thông tin định danh, thông tin xác thực và cấu hình cá nhân hóa của người dùng.

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh duy nhất của người dùng. |
| `full_name` | `TEXT` | `NOT NULL` | — | Họ và tên đầy đủ của người dùng (hiển thị lời chào trên Home và trang Profile). |
| `email` | `TEXT` | `NOT NULL`, `UNIQUE` | — | Địa chỉ email dùng để đăng nhập. Có constraint bắt buộc lưu chữ thường (`email = lower(email)`). |
| `mobile_number` | `TEXT` | `NOT NULL`, `UNIQUE` | — | Số điện thoại liên hệ của người dùng, không được trùng lặp giữa các tài khoản. |
| `date_of_birth` | `DATE` | `NOT NULL` | — | Ngày tháng năm sinh (chỉ lưu ngày, không kèm giờ). |
| `password_hash` | `TEXT` | `NOT NULL` | — | Chuỗi mật khẩu đã băm (BCrypt), tuyệt đối không lưu mật khẩu thô. |
| `account_status` | `TEXT` | `NOT NULL` | `'balance_setup'` | Trạng thái onboarding của tài khoản:<br>• `'balance_setup'`: Vừa đăng ký xong, cần thiết lập số dư ban đầu.<br>• `'active'`: Đã hoàn tất thiết lập và sử dụng bình thường. |
| `default_currency` | `TEXT` | `NOT NULL` | `'VND'` | Mã tiền tệ chuẩn ISO 4217 gồm 3 chữ cái in hoa (`^[A-Z]{3}$`, VD: `'VND'`, `'USD'`). Dùng làm đơn vị tiền mặc định khi tổng hợp báo cáo. |
| `timezone` | `TEXT` | `NOT NULL` | `'Asia/Ho_Chi_Minh'` | Múi giờ IANA của người dùng để tính đúng ranh giới ngày/tuần/tháng cho ngân sách và thống kê. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm tạo tài khoản. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm cập nhật hồ sơ gần nhất. |

---

### 3.2. Bảng `refresh_tokens` — Phiên đăng nhập & Làm mới JWT
Quản lý cơ chế xoay vòng Refresh Token (mặc định 30 ngày) trong giới hạn phiên đăng nhập tối đa (mặc định 90 ngày). Khi xóa `users`, toàn bộ token bị xóa theo (`ON DELETE CASCADE`).

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh bản ghi refresh token. |
| `user_id` | `UUID` | `FK`, `NOT NULL` | — | Khóa ngoại trỏ tới `users(id)` (`ON DELETE CASCADE`). Chủ sở hữu phiên đăng nhập. |
| `token_hash` | `TEXT` | `NOT NULL`, `UNIQUE` | — | Giá trị băm (SHA-256) của refresh token gửi cho client; giúp bảo mật ngay cả khi lộ DB. |
| `expires_at` | `TIMESTAMPTZ` | `NOT NULL` | — | Thời điểm hết hạn của riêng refresh token hiện tại (VD: sau 30 ngày không mở app). Phải `<= session_expires_at`. |
| `session_expires_at` | `TIMESTAMPTZ` | `NOT NULL` | — | Thời hạn tối đa tuyệt đối của phiên đăng nhập tính từ lần login gốc (VD: 90 ngày). Quá mốc này buộc đăng nhập lại dù vẫn còn refresh. |
| `revoked_at` | `TIMESTAMPTZ` | `NULL` | `NULL` | Thời điểm token bị thu hồi (khi user bấm Logout hoặc khi token cũ đã được đổi sang token mới). `NULL` nghĩa là chưa bị thu hồi. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm phát hành refresh token này. |

- **Chỉ mục tối ưu:** Có partial index `refresh_tokens_active_user_idx` chỉ đánh trên các dòng `WHERE revoked_at IS NULL` để truy vấn/thu hồi phiên đang hoạt động cực nhanh.

---

## 4. Nhóm Ví / Số dư & Nhập dữ liệu (`V4`)

### 4.1. Bảng `bank_accounts` — Ví / Số dư Tài khoản
Lưu các nguồn tiền/ví của người dùng. Theo triết lý bảo mật của dự án, bảng này **không lưu tên ngân hàng thật, số tài khoản hay mật khẩu/OTP ngân hàng**.

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh của ví/tài khoản số dư. |
| `user_id` | `UUID` | `FK`, `NOT NULL` | — | Khóa ngoại trỏ tới `users(id)` (`ON DELETE CASCADE`). Người sở hữu ví. |
| `name` | `TEXT` | `NOT NULL` | `'Main Balance'` | Tên hiển thị của ví do người dùng đặt (không được để chuỗi rỗng). |
| `currency` | `TEXT` | `NOT NULL` | `'VND'` | Mã tiền tệ ISO 3 ký tự in hoa của ví (`'VND'`, `'USD'`, `'KRW'`...). |
| `initial_balance` | `NUMERIC(15, 2)` | `NOT NULL` | `0` | Số dư khởi tạo ban đầu lúc người dùng mới tạo ví/thiết lập số dư. |
| `current_balance` | `NUMERIC(15, 2)` | `NOT NULL` | `0` | Số dư hiện tại của ví (biến động tăng/giảm theo các giao dịch thu/chi). |
| `setup_method` | `TEXT` | `NOT NULL` | `'manual'` | Phương thức người dùng đã chọn để khởi tạo số dư:<br>• `'scan_balance'`: Quét ảnh chụp màn hình số dư.<br>• `'import_statement'`: Nhập file sao kê.<br>• `'manual'`: Nhập tay trực tiếp. |
| `is_default` | `BOOLEAN` | `NOT NULL` | `false` | Đánh dấu ví chính mặc định để ưu tiên hiển thị trên màn hình Home. |
| `is_archived` | `BOOLEAN` | `NOT NULL` | `false` | Đánh dấu ví đã lưu trữ/ẩn (xóa mềm để giữ toàn vẹn lịch sử giao dịch cũ). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm tạo ví. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm cập nhật số dư hoặc thông tin ví gần nhất. |

- **Ràng buộc đặc biệt:** Partial Unique Index `bank_accounts_user_default_uidx` (`WHERE is_default = true AND is_archived = false`) đảm bảo **mỗi người dùng chỉ có tối đa 1 ví mặc định đang hoạt động** tại một thời điểm.

---

### 4.2. Bảng `balance_imports` — Lịch sử Quét ảnh & Nhập Sao kê
Quản lý từng đợt (batch) người dùng tải ảnh chụp số dư hoặc file sao kê CSV/PDF lên theo luồng: **Xem trước (Preview) → Xác nhận (Confirm) → Hoàn tác (Undo)**.

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh của lô import. |
| `user_id` | `UUID` | `FK`, `NOT NULL` | — | Khóa ngoại trỏ tới `users(id)` (`ON DELETE CASCADE`). Người thực hiện import. |
| `account_id` | `UUID` | `FK`, `NOT NULL` | — | Khóa ngoại trỏ tới `bank_accounts(id)` (`ON DELETE CASCADE`). Ví đích nhận số dư/giao dịch từ lần import này. |
| `import_type` | `TEXT` | `NOT NULL` | — | Loại nguồn dữ liệu đầu vào:<br>• `'balance_screenshot'`: Ảnh chụp màn hình số dư.<br>• `'csv_statement'`: Tệp sao kê CSV.<br>• `'pdf_statement'`: Tệp sao kê PDF. |
| `file_name` | `TEXT` | `NULL` | `NULL` | Tên tệp gốc người dùng tải lên (để hiển thị lịch sử import dễ nhận biết). |
| `status` | `TEXT` | `NOT NULL` | `'pending'` | Trạng thái xử lý lô import:<br>• `'pending'`: Vừa tải lên, đang chờ trích xuất.<br>• `'parsed'`: Đã đọc xong dữ liệu, chờ user xem trước & xác nhận.<br>• `'confirmed'`: User đã xác nhận lưu vào sổ giao dịch.<br>• `'failed'`: Tệp lỗi hoặc không đọc được dữ liệu. |
| `imported_count` | `INT` | `NOT NULL` | `0` | Số lượng giao dịch đã được tạo thành công từ lô này (`>= 0`). |
| `raw_summary` | `JSONB` | `NULL` | `NULL` | Kết quả bóc tách tạm thời / thống kê tóm tắt dạng JSON (số dư đọc được, khoảng ngày sao kê, lỗi dòng...) phục vụ bước preview. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm bắt đầu lô import. |

---

## 5. Nhóm Danh mục, MCC & Giao dịch (`V4`, `V7`, `V8`)

### 5.1. Bảng `categories` — Danh mục Thu / Chi
Lưu **danh mục thu/chi do từng người dùng tự tạo** (hệ thống không tạo sẵn danh mục mặc định, khởi tạo màn hình Categories ở trạng thái Empty State). Cho phép chọn biểu tượng (`icon`) và màu sắc (`color`) cho từng danh mục, đồng thời hỗ trợ phân cấp cha – con.

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh duy nhất của danh mục. |
| `user_id` | `UUID` | `FK`, `NOT NULL` | — | Trỏ tới `users(id)` (`ON DELETE CASCADE`). Chủ sở hữu danh mục — mọi danh mục đều bắt buộc thuộc về một người dùng cụ thể (`NOT NULL` từ `V8`). |
| `parent_id` | `UUID` | `FK`, `NULL` | `NULL` | Tự tham chiếu tới `categories(id)` (`ON DELETE SET NULL`). Cho phép tạo danh mục con; `NULL` là danh mục cấp gốc. Không cho phép tự trỏ chính mình (`parent_id <> id`). |
| `name` | `TEXT` | `NOT NULL` | — | Tên hiển thị của danh mục (VD: `'Ăn uống'`, `'Đi lại'`). Không được rỗng; không trùng tên (`UNIQUE (user_id, type, lower(name)) WHERE is_archived = false`) trong phạm vi cùng người dùng và cùng `type`. |
| `type` | `TEXT` | `NOT NULL` | — | Bản chất dòng tiền của danh mục:<br>• `'expense'`: Danh mục chi tiêu.<br>• `'income'`: Danh mục thu nhập. |
| `icon` | `TEXT` | `NOT NULL` | `'layers'` | Tên khóa icon (Lucide icon key, VD: `'utensils'`, `'shopping-bag'`, `'car'`, `'layers'`) do người dùng chọn để hiển thị biểu tượng danh mục. Có constraint `categories_icon_nonempty_chk` bắt buộc không được rỗng (`length(trim(icon)) > 0`). |
| `color` | `TEXT` | `NOT NULL` | `'#6DB6FE'` | Mã màu Hex 6 ký tự của ô danh mục do người dùng chọn (VD: `'#6DB6FE'`, `'#0068FF'`, `'#00D09E'`). Có constraint `categories_color_hex_chk` kiểm tra định dạng chuẩn `#RRGGBB` (`^#[0-9A-Fa-f]{6}$`). |
| `is_archived` | `BOOLEAN` | `NOT NULL` | `false` | `true` khi danh mục bị ẩn/ngừng sử dụng (giữ nguyên liên kết cho các giao dịch lịch sử đã gắn danh mục này). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm tạo danh mục. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm cập nhật tên, `icon` hoặc `color` của danh mục gần nhất. |

---

### 5.2. Bảng `mcc_mappings` — Ánh xạ Mã MCC theo Người dùng
Bảng lưu quy tắc ánh xạ **Merchant Category Code** (mã ngành hàng 4 chữ số trên giao dịch thẻ/ngân hàng) vào **danh mục riêng do chính người dùng đó tạo**, phục vụ phân loại giao dịch tự động / một chạm. (Từ `V8`, bảng được chuyển từ toàn cục sang phạm vi từng `user_id`).

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh bản ghi ánh xạ MCC. |
| `user_id` | `UUID` | `FK`, `NOT NULL` | — | Khóa ngoại trỏ tới `users(id)` (`ON DELETE CASCADE`). Người dùng sở hữu quy tắc ánh xạ này. |
| `mcc_code` | `TEXT` | `NOT NULL` | — | Mã MCC chuẩn quốc tế gồm đúng 4 chữ số (`^[0-9]{4}$`, VD: `'5411'`, `'5812'`). Kết hợp với `user_id` tạo ràng buộc duy nhất `UNIQUE (user_id, mcc_code)`. |
| `category_id` | `UUID` | `FK`, `NOT NULL` | — | Khóa ngoại trỏ tới `categories(id)` (`ON DELETE CASCADE`). Danh mục của người dùng sẽ được gắn tự động khi gặp mã `mcc_code` tương ứng. |
| `description` | `TEXT` | `NULL` | `NULL` | Mô tả/ghi chú tên ngành hàng của mã MCC (VD: `'Grocery Stores and Supermarkets'`). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm tạo quy tắc ánh xạ. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm cập nhật quy tắc ánh xạ gần nhất. |

---

### 5.3. Bảng `transactions` — Sổ cái Giao dịch
Bảng trung tâm ghi nhận toàn bộ biến động thu nhập, chi tiêu và chuyển tiền nội bộ của người dùng.

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh giao dịch. |
| `user_id` | `UUID` | `FK`, `NOT NULL` | — | Trỏ tới `users(id)` (`ON DELETE CASCADE`). Chủ sở hữu giao dịch. |
| `account_id` | `UUID` | `FK`, `NOT NULL` | — | Trỏ tới `bank_accounts(id)` (`ON DELETE RESTRICT` — ngăn xóa cứng ví khi vẫn còn giao dịch; phải dùng `is_archived` trên ví). |
| `category_id` | `UUID` | `FK`, `NULL` | `NULL` | Trỏ tới `categories(id)` (`ON DELETE SET NULL`). Cho phép `NULL` khi giao dịch chưa được phân loại (uncategorized) hoặc là giao dịch `transfer`. |
| `import_batch_id` | `UUID` | `FK`, `NULL` | `NULL` | Trỏ tới `balance_imports(id)` (`ON DELETE SET NULL`). Lưu vết giao dịch được sinh ra từ đợt import sao kê nào để hỗ trợ hoàn tác (undo). |
| `type` | `TEXT` | `NOT NULL` | — | Loại giao dịch:<br>• `'income'`: Khoản thu.<br>• `'expense'`: Khoản chi.<br>• `'transfer'`: Chuyển khoản nội bộ. |
| `amount` | `NUMERIC(15, 2)` | `NOT NULL` | — | Số tiền giao dịch. **Luôn là số dương (`amount > 0`)**; chiều cộng hay trừ do trường `type` quyết định. |
| `currency` | `TEXT` | `NOT NULL` | `'VND'` | Mã tiền tệ ISO 3 chữ cái in hoa của giao dịch (`^[A-Z]{3}$`). |
| `title` | `TEXT` | `NULL` | `NULL` | Tiêu đề ngắn hiển thị trên danh sách giao dịch (VD: `'Coffee'`, `'Salary'`, `'Rent'`). |
| `merchant_name` | `TEXT` | `NULL` | `NULL` | Tên đơn vị chấp nhận thanh toán / cửa hàng trích xuất từ sao kê hoặc thông báo (VD: `'Circle K'`, `'Grab'`). |
| `note` | `TEXT` | `NULL` | `NULL` | Ghi chú chi tiết thêm của người dùng cho giao dịch. |
| `occurred_at` | `TIMESTAMPTZ` | `NOT NULL` | — | Thời điểm thực tế phát sinh giao dịch (dùng làm mốc lọc Daily/Weekly/Monthly và tính ngân sách). |
| `source` | `TEXT` | `NOT NULL` | `'manual'` | Nguồn tạo giao dịch:<br>• `'manual'`: Người dùng nhập tay.<br>• `'import_statement'`: Từ file sao kê.<br>• `'scan_balance'`: Từ quét ảnh.<br>• `'ai_chat'`: Nhập qua hội thoại AI.<br>• `'recurring'`: Tự động tạo định kỳ. |
| `external_ref` | `TEXT` | `NULL` | `NULL` | Mã tham chiếu giao dịch từ nguồn bên ngoài/sao kê. Kết hợp với `user_id` tạo Unique Index chống tạo trùng giao dịch khi import nhiều lần. |
| `deleted_at` | `TIMESTAMPTZ` | `NULL` | `NULL` | Dấu thời gian xóa mềm (Soft Delete). `NULL` nghĩa là giao dịch đang hiệu lực; khác `NULL` nghĩa là đã xóa vào thùng rác. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm bản ghi được lưu vào hệ thống. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm chỉnh sửa giao dịch gần nhất. |

---

## 6. Nhóm Ngân sách & Mục tiêu Tiết kiệm (`V5`)

### 6.1. Bảng `budgets` — Hạn mức Ngân sách
Cho phép đặt trần chi tiêu tổng hoặc theo từng danh mục cụ thể trong một chu kỳ thời gian.

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh ngân sách. |
| `user_id` | `UUID` | `FK`, `NOT NULL` | — | Trỏ tới `users(id)` (`ON DELETE CASCADE`). Người thiết lập ngân sách. |
| `category_id` | `UUID` | `FK`, `NULL` | `NULL` | Trỏ tới `categories(id)` (`ON DELETE CASCADE`).<br>• Khác `NULL`: Ngân sách riêng cho 1 danh mục (VD: Ăn uống 1.000.000đ/tuần).<br>• Bằng `NULL`: Ngân sách tổng cho toàn bộ chi tiêu của người dùng. |
| `name` | `TEXT` | `NOT NULL` | — | Tên hiển thị của gói ngân sách (không được rỗng). |
| `amount_limit` | `NUMERIC(15, 2)` | `NOT NULL` | — | Số tiền chi tiêu tối đa cho phép trong kỳ (`amount_limit > 0`). |
| `period_type` | `TEXT` | `NOT NULL` | — | Chu kỳ ngân sách:<br>• `'daily'`: Theo ngày.<br>• `'weekly'`: Theo tuần.<br>• `'monthly'`: Theo tháng.<br>• `'custom'`: Khoảng ngày tùy chọn (bắt buộc phải có `end_date`). |
| `start_date` | `DATE` | `NOT NULL` | — | Ngày bắt đầu áp dụng ngân sách. |
| `end_date` | `DATE` | `NULL` | `NULL` | Ngày kết thúc ngân sách (`end_date >= start_date`). Bắt buộc khác `NULL` khi `period_type = 'custom'`. |
| `is_recurring` | `BOOLEAN` | `NOT NULL` | `true` | `true` nếu tự động lặp lại hạn mức này sang kỳ kế tiếp; `false` nếu chỉ áp dụng 1 lần. |
| `alert_threshold_pct` | `SMALLINT` | `NOT NULL` | `80` | Ngưỡng phần trăm (`1` → `100`) để bắn thông báo cảnh báo sắp chạm trần ngân sách (mặc định cảnh báo khi tiêu đạt 80%). |
| `status` | `TEXT` | `NOT NULL` | `'active'` | Trạng thái hoạt động:<br>• `'active'`: Đang theo dõi.<br>• `'paused'`: Tạm dừng cảnh báo.<br>• `'archived'`: Đã kết thúc/lưu trữ. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm tạo ngân sách. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm cập nhật gần nhất. |

---

### 6.2. Bảng `saving_goals` — Mục tiêu Tiết kiệm
Quản lý các quỹ tích lũy theo mục tiêu (hiển thị ở vòng tròn tiến độ *Savings On Goals* trên trang Home).

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh mục tiêu tiết kiệm. |
| `user_id` | `UUID` | `FK`, `NOT NULL` | — | Trỏ tới `users(id)` (`ON DELETE CASCADE`). Chủ sở hữu mục tiêu. |
| `name` | `TEXT` | `NOT NULL` | — | Tên mục tiêu tiết kiệm (VD: `'Quỹ khẩn cấp'`, `'Mua xe'`, `'Du lịch'`). |
| `icon` | `TEXT` | `NULL` | `NULL` | Khóa biểu tượng minh họa cho mục tiêu (VD: `'car'`, `'plane'`). |
| `color` | `TEXT` | `NULL` | `NULL` | Mã màu hiển thị của thẻ/vòng tiến độ mục tiêu. |
| `target_amount` | `NUMERIC(15, 2)` | `NOT NULL` | — | Số tiền mục tiêu cần đạt tới (`target_amount > 0`). |
| `current_amount` | `NUMERIC(15, 2)` | `NOT NULL` | `0` | Số tiền thực tế đã tích lũy được hiện tại (`current_amount >= 0`). |
| `target_date` | `DATE` | `NULL` | `NULL` | Ngày dự kiến muốn hoàn thành mục tiêu (tùy chọn). |
| `status` | `TEXT` | `NOT NULL` | `'in_progress'` | Trạng thái mục tiêu:<br>• `'in_progress'`: Đang tích lũy.<br>• `'completed'`: Đã đạt mục tiêu.<br>• `'cancelled'`: Đã hủy bỏ. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm tạo mục tiêu. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm cập nhật số tiền tích lũy hoặc trạng thái gần nhất. |

---

### 6.3. Bảng `saving_goal_contributions` — Lịch sử Nạp / Rút Mục tiêu Tiết kiệm
Lưu chi tiết từng lần bỏ tiền vào hoặc rút tiền ra khỏi một `saving_goals`.

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh lần đóng góp. |
| `goal_id` | `UUID` | `FK`, `NOT NULL` | — | Trỏ tới `saving_goals(id)` (`ON DELETE CASCADE`). Mục tiêu nhận hoặc xuất tiền. |
| `transaction_id` | `UUID` | `FK`, `NULL` | `NULL` | Trỏ tới `transactions(id)` (`ON DELETE SET NULL`). Liên kết tùy chọn tới giao dịch trừ/cộng tiền tương ứng trong ví chính. |
| `type` | `TEXT` | `NOT NULL` | — | Chiều biến động:<br>• `'deposit'`: Nạp thêm vào quỹ tiết kiệm.<br>• `'withdraw'`: Rút tiền từ quỹ tiết kiệm ra. |
| `amount` | `NUMERIC(15, 2)` | `NOT NULL` | — | Số tiền nạp hoặc rút (`amount > 0`). |
| `note` | `TEXT` | `NULL` | `NULL` | Ghi chú cho lần đóng góp này. |
| `contributed_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm thực hiện nạp/rút. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm tạo bản ghi. |

---

## 7. Nhóm Thông báo & Trợ lý AI Chat (`V6`)

### 7.1. Bảng `notifications` — Thông báo trong Ứng dụng
Lưu hộp thư thông báo (hiển thị khi bấm biểu tượng chuông ở góc trên bên phải các màn hình).

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh thông báo. |
| `user_id` | `UUID` | `FK`, `NOT NULL` | — | Trỏ tới `users(id)` (`ON DELETE CASCADE`). Người nhận thông báo. |
| `type` | `TEXT` | `NOT NULL` | — | Phân loại thông báo:<br>• `'budget_warning'`: Sắp chạm ngưỡng ngân sách.<br>• `'budget_exceeded'`: Đã vượt quá ngân sách.<br>• `'goal_milestone'`: Đạt cột mốc tiết kiệm.<br>• `'weekly_summary'`: Tóm tắt tài chính hàng tuần.<br>• `'ai_insight'`: Nhận xét/gợi ý thông minh từ AI.<br>• `'system'`: Thông báo hệ thống chung. |
| `title` | `TEXT` | `NOT NULL` | — | Tiêu đề ngắn gọn của thông báo (không được rỗng). |
| `body` | `TEXT` | `NOT NULL` | — | Nội dung chi tiết của thông báo (không được rỗng). |
| `reference_type` | `TEXT` | `NULL` | `NULL` | Loại thực thể liên kết để điều hướng khi chạm vào thông báo (VD: `'budget'`, `'saving_goal'`, `'transaction'`). Phải đồng thời `NULL` hoặc đồng thời khác `NULL` với `reference_id`. |
| `reference_id` | `UUID` | `NULL` | `NULL` | ID của thực thể được nhắc tới trong `reference_type`. |
| `payload` | `JSONB` | `NULL` | `NULL` | Dữ liệu bổ sung dạng JSON tối giản (VD: phần trăm ngân sách đã dùng, số tiền vượt) để UI hiển thị linh hoạt. |
| `is_read` | `BOOLEAN` | `NOT NULL` | `false` | Trạng thái đã đọc (`false` = chưa đọc, `true` = đã đọc). |
| `read_at` | `TIMESTAMPTZ` | `NULL` | `NULL` | Thời điểm người dùng mở đọc thông báo. Ràng buộc chặt với `is_read`: chưa đọc thì `read_at IS NULL`, đã đọc thì `read_at IS NOT NULL`. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm tạo thông báo. |

---

### 7.2. Bảng `ai_chat_sessions` — Phiên Trò chuyện Trợ lý AI
Quản lý danh sách các luồng hội thoại giữa người dùng và trợ lý tài chính AI.

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh phiên chat. |
| `user_id` | `UUID` | `FK`, `NOT NULL` | — | Trỏ tới `users(id)` (`ON DELETE CASCADE`). Chủ sở hữu cuộc trò chuyện. |
| `title` | `TEXT` | `NULL` | `NULL` | Tiêu đề cuộc trò chuyện (có thể để `NULL` lúc mới mở và tự đặt theo câu hỏi đầu tiên). |
| `archived_at` | `TIMESTAMPTZ` | `NULL` | `NULL` | Thời điểm người dùng lưu trữ/ẩn cuộc trò chuyện (`NULL` là vẫn đang hiển thị bình thường). |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm bắt đầu phiên chat. |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm có tin nhắn mới nhất trong phiên (dùng để sắp xếp phiên gần nhất lên đầu). |

---

### 7.3. Bảng `ai_chat_messages` — Tin nhắn trong Phiên AI Chat
Lưu từng lượt lời thoại theo thứ tự thời gian trong một `ai_chat_sessions` cùng thông số token tiêu thụ.

| Tên trường (`Column`) | Kiểu dữ liệu | Bắt buộc | Mặc định | Ý nghĩa & Quy tắc nghiệp vụ |
| :--- | :--- | :---: | :--- | :--- |
| `id` | `UUID` | `PK`, `NOT NULL` | `gen_random_uuid()` | Mã định danh tin nhắn. |
| `session_id` | `UUID` | `FK`, `NOT NULL` | — | Trỏ tới `ai_chat_sessions(id)` (`ON DELETE CASCADE`). Phiên chat chứa tin nhắn này. |
| `role` | `TEXT` | `NOT NULL` | — | Vai trò người gửi tin nhắn:<br>• `'user'`: Câu hỏi/yêu cầu của người dùng.<br>• `'assistant'`: Câu trả lời của AI.<br>• `'system'`: Ngữ cảnh hệ thống. |
| `content` | `TEXT` | `NOT NULL` | — | Nội dung văn bản của tin nhắn (không được rỗng). |
| `metadata` | `JSONB` | `NULL` | `NULL` | Dữ liệu cấu trúc đính kèm (VD: giao dịch nháp AI vừa trích xuất từ câu chat, biểu đồ mini, kết quả gọi tool). |
| `prompt_tokens` | `INT` | `NULL` | `NULL` | Số lượng token đầu vào của lượt gọi LLM (`>= 0`), phục vụ theo dõi chi phí. |
| `completion_tokens` | `INT` | `NULL` | `NULL` | Số lượng token đầu ra AI sinh ra (`>= 0`). |
| `model_name` | `TEXT` | `NULL` | `NULL` | Tên model AI đã trả lời lượt tin nhắn này. |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `now()` | Thời điểm tạo tin nhắn (đánh index tăng dần `ASC` theo `session_id` để tải lịch sử hội thoại đúng thứ tự). |

---

## 8. Trạng thái Dữ liệu Khởi tạo (Seed Data)

- Ở bản migration `V4`, hệ thống từng tạo 15 danh mục mẫu (`is_system = true`, `user_id = NULL`) và 7 mã MCC toàn cục.
- Từ bản migration **`V8`** (`V8__remove_category_is_system.sql`), toàn bộ danh mục hệ thống và trường `is_system` đã được **gỡ bỏ hoàn toàn**:
  - Database khởi tạo bảng `categories` và `mcc_mappings` **rỗng (không có dữ liệu mẫu dựng sẵn)**.
  - Mỗi người dùng mới khi mở màn hình **Categories** sẽ bắt đầu từ trạng thái **Empty State** và chủ động tự tạo danh mục, chọn `icon`, `color` cũng như quy tắc ánh xạ MCC riêng cho mình.
