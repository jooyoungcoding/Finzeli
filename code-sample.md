# Hướng Dẫn Viết REST API Trong Cấu Trúc Dự Án Hiện Tại (Ví dụ thực tế: `categories`)

Tài liệu này là **hướng dẫn chuẩn cách viết một bộ REST API hoàn chỉnh** dựa sát 100% theo kiến trúc hiện tại của dự án **Personal Finance** (quy ước chia package, cơ chế bảo mật JWT, bộ bắt lỗi tập trung, cấu hình Hibernate `ddl-auto: validate`, `open-in-view: false` và Flyway PostgreSQL).

Để dễ hình dung nhất và không bị trừu tượng, toàn bộ hướng dẫn dưới đây lấy trực tiếp **4 API CRUD của module `categories`** trong dự án làm ví dụ xuyên suốt. Nhờ vậy:
1. Bạn nhìn thấy rõ **trong cấu trúc dự án này một API được tổ chức và vận hành ra sao** qua một tính năng thật.
2. Khi cần tự gõ code tay, bạn biết chính xác **bắt đầu từ file nào trước, file nào sau** để IDE không bao giờ bị báo đỏ do thiếu class phụ thuộc.
3. Mọi đoạn code và Annotation đều có giải thích rõ: **Ý nghĩa là gì — Tại sao trong kiến trúc dự án cần nó — Không có thì bug gì sẽ xuất hiện**.

---

## 1. Bức tranh toàn cảnh: 1 Request trong dự án đi qua những đâu?

Trong kiến trúc hiện tại của dự án, mọi HTTP Request gọi vào Backend đều đi theo đúng luồng cố định sau (minh họa trực tiếp qua `Category`):

```mermaid
flowchart LR
    Client["Mobile / Web App<br/>(Gửi JWT Bearer Token)"] --> Filter["JwtAuthenticationFilter<br/>(Giải mã JWT -> lấy UUID userId)"]
    Filter --> Controller["CategoryController<br/>(Nhận HTTP, kiểm tra @Valid DTO)"]
    Controller --> Service["CategoryService<br/>(Xử lý nghiệp vụ, @Transactional)"]
    Service --> Repo["CategoryRepository<br/>(Spring Data JPA tự sinh SQL)"]
    Repo --> Entity["Category Entity<br/>(Map object Java <-> dòng DB)"]
    Entity --> DB[("PostgreSQL<br/>Bảng categories")]
    Controller -. "Nếu có lỗi (@Valid / ResponseStatusException)" .-> Advice["ApiExceptionHandler<br/>(Đóng gói JSON lỗi chuẩn)"]
```

### 4 API CRUD chuẩn RESTful lấy làm ví dụ minh họa (`categories`)

| Nhóm CRUD | HTTP Method & URL | Status chuẩn của dự án | Mô tả hành vi |
| :--- | :--- | :---: | :--- |
| **1. Create** | `POST /api/categories` | `201 Created` | Tạo danh mục thu/chi mới cho user đang đăng nhập (kèm `icon`, `color`, `parentId` tùy chọn) và trả kèm Header `Location`. |
| **2. Read** | `GET /api/categories?type=expense`<br/>`GET /api/categories/{categoryId}` | `200 OK` | Lấy danh sách danh mục đang hoạt động của user (hỗ trợ lọc theo `income`/`expense`) hoặc xem chi tiết 1 danh mục. |
| **3. Update** | `PUT /api/categories/{categoryId}` | `200 OK` | Cập nhật `name`, `type`, `icon`, `color`, `parentId` của danh mục thuộc sở hữu user. |
| **4. Delete** | `DELETE /api/categories/{categoryId}` | `204 No Content` | **Xóa mềm (Soft Delete)** bằng cách bật `is_archived = true` để bảo toàn lịch sử các giao dịch cũ. |

### Bước chuẩn bị bắt buộc trước khi code bất kỳ API nào: Đối chiếu Schema Flyway

Trong `application.yml`, dự án bật **`spring.jpa.hibernate.ddl-auto: validate`**. Nghĩa là Hibernate **không tự tạo hay tự sửa bảng**, mà sẽ kiểm tra chéo từng trường bạn viết trong Java với các cột thật dưới PostgreSQL ngay lúc khởi động — lệch tên cột hoặc khai báo thừa cột đã xóa là server từ chối chạy ngay.

Vì vậy, trước khi viết API cho bảng nào, ta luôn đọc đến bản migration mới nhất của bảng đó. Ví dụ với bảng `categories` (qua `V4` → `V7` → `V8`):
* `user_id`: `UUID NOT NULL` (Từ bản `V8`, cột `is_system` đã bị xóa hoàn toàn; mọi danh mục đều thuộc về 1 user).
* `parent_id`: `UUID NULL`, có constraint `parent_id <> id` (không được tự làm cha chính mình).
* `name`: `TEXT NOT NULL`, không được rỗng (`length(trim(name)) > 0`), và có **Unique Index** `(user_id, type, lower(name)) WHERE is_archived = false` (không trùng tên không phân biệt hoa/thường trong cùng 1 user và cùng `type` khi chưa bị xóa mềm).
* `type`: `TEXT NOT NULL`, chỉ chấp nhận `'income'` hoặc `'expense'` (chữ thường!).
* `icon`: `TEXT NOT NULL DEFAULT 'layers'`, không được rỗng.
* `color`: `TEXT NOT NULL DEFAULT '#6DB6FE'`, bắt buộc khớp Regex mã màu Hex `^#[0-9A-Fa-f]{6}$`.
* `is_archived`: `BOOLEAN NOT NULL DEFAULT false`.
* `created_at`, `updated_at`: `TIMESTAMPTZ NOT NULL`.

---

## 2. Sơ đồ File của 1 Module, Ý nghĩa từng File & Thứ tự Gõ Code Tay

Dự án chia thư mục theo từng mảng nghiệp vụ độc lập (`auth/`, `user/`, `bankaccount/`, `category/`, `transaction/`, `budget/`, `notification/`...).

> **Kinh nghiệm gõ code tay trong kiến trúc này:**
> Tuyệt đối **đừng code `Controller` trước!** Nếu viết `Controller` trước, IDE sẽ báo đỏ toàn bộ vì `Service` và `DTO` chưa tồn tại. Hãy luôn gõ **từ tầng thấp nhất đi lên (Bottom-Up)** theo thứ tự **Bước 1 → Bước 6** dưới đây: viết tới đâu IDE biên dịch xanh mượt và tự gợi ý code (`Ctrl + Space`) chuẩn tới đó.

Ví dụ cấu trúc đầy đủ của thư mục `apps/backend/src/main/java/com/jooyoung/finance/category/`:

```text
category/
├── package-info.java              (Đã có sẵn - giữ nguyên)
├── CategoryType.java              👉 [Bước 1.1] TẠO MỚI (Enum khóa giá trị: income / expense)
├── CategoryTypeConverter.java     👉 [Bước 1.2] TẠO MỚI (Bộ chuyển đổi Enum <-> TEXT trong DB)
├── Category.java                  👉 [Bước 2]   VIẾT VÀO FILE CÓ SẴN (JPA Entity ánh xạ bảng categories)
├── dto/
│   ├── CreateCategoryRequest.java 👉 [Bước 3.1] TẠO MỚI (Khuôn JSON đầu vào khi Tạo)
│   ├── UpdateCategoryRequest.java 👉 [Bước 3.2] TẠO MỚI (Khuôn JSON đầu vào khi Sửa)
│   └── CategoryResponse.java      👉 [Bước 3.3] TẠO MỚI (Khuôn JSON trả về cho Client)
├── CategoryRepository.java        👉 [Bước 4]   VIẾT VÀO FILE CÓ SẴN (Tầng giao tiếp Database)
├── CategoryService.java           👉 [Bước 5]   VIẾT VÀO FILE CÓ SẴN (Tầng xử lý nghiệp vụ)
└── CategoryController.java        👉 [Bước 6]   VIẾT VÀO FILE CÓ SẴN (Tầng mở cổng HTTP REST API)
```

### Ý nghĩa & Vai trò của từng File trong Cấu trúc Dự án

#### A. Các file bên trong một module nghiệp vụ (minh họa qua `category/`)

| Tên file | Loại khai báo | Ý nghĩa & Vai trò trong cấu trúc dự án | Tương đương bên Node.js / TypeScript |
| :--- | :--- | :--- | :--- |
| **`package-info.java`** | `package` | File tài liệu hóa (Javadoc) cấp thư mục của Java, mô tả ngắn gọn mục đích của cả gói `category`. Không chứa logic chạy code. | Phần comment mô tả ở đầu file `index.ts` của một module. |
| **`CategoryType.java`** | `public enum` | Khóa cứng tập giá trị hợp lệ của **riêng cột `type`** chỉ được là `INCOME` hoặc `EXPENSE`, giúp IDE bắt lỗi gõ sai chính tả ngay lúc viết code thay vì dùng `String` tự do. | `export type CategoryType = 'income' \| 'expense'` |
| **`CategoryTypeConverter.java`** | `public class` | **"Thông dịch viên" Java ↔ PostgreSQL**: Tự động đổi hằng số chữ HOA `CategoryType.EXPENSE` của Java sang chữ thường `"expense"` khi lưu xuống DB (để khớp constraint `CHECK (type IN ('income', 'expense'))`) và dịch ngược lại khi đọc lên. | Không cần bên TS (vì union string bên TS đã là chuỗi chữ thường sẵn). |
| **`Category.java`** | `public class` (`@Entity`) | Đại diện cho **toàn bộ bảng `categories`** dưới Database. Mỗi đối tượng `Category` tương ứng với 1 dòng trong bảng, ánh xạ đủ 10 cột (`id`, `user_id`, `parent_id`, `name`, `type`, `icon`, `color`, `is_archived`, `created_at`, `updated_at`). | Model / Schema của Prisma, TypeORM hoặc Sequelize. |
| **`dto/CreateCategoryRequest.java`** | `public record` | Khuôn hứng và kiểm tra tính hợp lệ (`@NotBlank`, `@Size`, `@Pattern`) của **JSON Body** gửi lên khi gọi API **Tạo mới** (`POST /api/categories`). | Zod / Joi validation schema cho `req.body` của API Create. |
| **`dto/UpdateCategoryRequest.java`** | `public record` | Khuôn hứng và kiểm tra tính hợp lệ của **JSON Body** gửi lên khi gọi API **Cập nhật** (`PUT /api/categories/{id}`). Tách riêng khỏi `Create` vì quy tắc bắt buộc trường khi Sửa có thể khác khi Tạo (VD: `type` bắt buộc `@NotNull`). | Zod / Joi validation schema cho `req.body` của API Update. |
| **`dto/CategoryResponse.java`** | `public record` | Khuôn định dạng **JSON trả về** cho Frontend/Mobile. Chỉ trích xuất đúng các trường an toàn UI cần dùng, ngăn lộ thông tin nhạy cảm của `User` (như `passwordHash`) và tránh lỗi `LazyInitializationException` của Hibernate. | Hàm serializer / mapper format object trước khi `res.json(...)`. |
| **`CategoryRepository.java`** | `public interface` | Tầng **truy cập Database**. Chỉ cần khai báo tên hàm theo quy tắc (VD: `findByUser_Id...`), Spring Data JPA sẽ tự động sinh class viết câu lệnh SQL ở hậu trường lúc chạy. | Tầng Repository / các lệnh `prisma.category.findMany(...)`. |
| **`CategoryService.java`** | `public class` (`@Service`) | **"Bộ não" xử lý nghiệp vụ**: Kiểm tra quyền sở hữu, chuẩn hóa dữ liệu (`trim`, viết hoa mã màu), kiểm tra trùng tên, kiểm tra vòng lặp cha–con, xử lý xóa mềm (`archive`) và quản lý giao dịch `@Transactional`. | File `category.service.ts` chứa business logic. |
| **`CategoryController.java`** | `public class` (`@RestController`) | **"Cổng lễ tân" HTTP**: Định nghĩa đường dẫn URL (`/api/categories`), nhận `userId` từ JWT, kích hoạt `@Valid` kiểm tra DTO, gọi `CategoryService` và quyết định mã HTTP trả về (`201`, `200`, `204`). | Router + Controller trong Express / NestJS (`router.get`, `router.post`...). |

#### B. Các file hạ tầng dùng chung toàn dự án (Đã có sẵn ngoài package — chỉ sử dụng, không viết lại)

* **`auth/JwtAuthenticationFilter.java`**: Chặn trước mọi request, đọc header `Authorization: Bearer <token>`, giải mã lấy `UUID userId` rồi gắn vào `SecurityContext` (để mọi Controller lấy ra bằng `@AuthenticationPrincipal UUID userId`).
* **`config/SecurityConfig.java`**: Cấu hình bảo mật trung tâm — chặn tất cả API `/api/**` (trừ `/api/auth/**`) bắt buộc phải có JWT hợp lệ mới được truy cập.
* **`config/ApiExceptionHandler.java`**: Trạm bắt lỗi tập trung toàn dự án — tự động biến lỗi `@Valid` và `ResponseStatusException` từ mọi Service/Controller thành cục JSON lỗi chuẩn `{ timestamp, status, message, errors }`.

#### C. Giải đáp 2 thắc mắc rất dễ gặp về cách chia file trong dự án

1. **Tại sao đã có `Category.java` rồi còn phải tách thêm `CategoryType.java` và `CategoryTypeConverter.java`?**
   * `Category.java` đại diện cho **cả bảng** (10 cột), còn `CategoryType.java` chỉ khóa giá trị cho **1 cột `type`** (thu hoặc chi). Java không có kiểu `'income' | 'expense'` viết gộp 1 dòng như TypeScript nên phải tách ra `public enum` riêng.
   * Còn `CategoryTypeConverter.java` bắt buộc phải có vì chuẩn Java viết hằng số enum **IN HOA** (`EXPENSE`), trong khi PostgreSQL của dự án chặn cứng `CHECK (type IN ('income', 'expense'))` **chữ thường**. Có Converter đứng giữa phiên dịch thì code Java giữ đúng chuẩn mà lưu xuống DB không bị nổ lỗi SQL (đây là pattern thống nhất toàn dự án, giống hệt cặp `AccountStatus` + `AccountStatusConverter` ở `user/` và `SetupMethod` + `SetupMethodConverter` ở `bankaccount/`).
2. **Tại sao chỉ có `CreateCategoryRequest` và `UpdateCategoryRequest`, còn `GET` và `DELETE` không có file `*Request.java`?**
   * Trong kiến trúc Spring Boot, file `*Request.java` chỉ tạo khi client gửi **cục JSON trong phần thân HTTP (`@RequestBody` — tương đương `req.body`)**.
   * Còn `GET` và `DELETE` không gửi JSON Body: thông tin ai gọi lấy từ JWT Header (`@AuthenticationPrincipal UUID userId`), ID cần xem/xóa nằm ngay trên đường dẫn URL (`@PathVariable UUID categoryId` — tương đương `req.params.id`), và bộ lọc nằm trên thanh URL (`@RequestParam String type` — tương đương `req.query.type`). Các biến đơn trên URL được khai báo thẳng ở tham số hàm Controller là gọn và chuẩn nhất.

---

## Bước 1: Viết Enum & Converter cho cột phân loại (`CategoryType` & `CategoryTypeConverter`)

Trong dự án, bất kỳ cột nào dưới DB bị giới hạn tập giá trị chữ thường qua `CHECK (... IN (...))` đều bắt đầu bằng việc tạo cặp `Enum` + `Converter` (giống mẫu `SetupMethod.java` + `SetupMethodConverter.java` trong package `bankaccount`).

### 1.1. Tạo file mới `category/CategoryType.java`

```java
package com.jooyoung.finance.category;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;
import java.util.Locale;

public enum CategoryType {
    INCOME("income"),
    EXPENSE("expense");

    private final String value;

    CategoryType(String value) {
        this.value = value;
    }

    @JsonValue
    public String getValue() {
        return value;
    }

    @JsonCreator
    public static CategoryType fromValue(String raw) {
        if (raw == null) {
            return null;
        }
        String normalized = raw.trim().toLowerCase(Locale.ROOT);
        for (CategoryType type : values()) {
            if (type.value.equals(normalized)) {
                return type;
            }
        }
        throw new IllegalArgumentException("Unknown category type: " + raw);
    }
}
```

### 1.2. Tạo file mới `category/CategoryTypeConverter.java`

```java
package com.jooyoung.finance.category;

import jakarta.persistence.AttributeConverter;
import jakarta.persistence.Converter;

@Converter
public class CategoryTypeConverter implements AttributeConverter<CategoryType, String> {

    @Override
    public String convertToDatabaseColumn(CategoryType attribute) {
        return attribute == null ? null : attribute.getValue();
    }

    @Override
    public CategoryType convertToEntityAttribute(String dbData) {
        return CategoryType.fromValue(dbData);
    }
}
```

### Giải thích chi tiết Bước 1

| Thành phần | Ý nghĩa | Tại sao cần trong dự án? | Không có thì Bug gì xuất hiện? |
| :--- | :--- | :--- | :--- |
| `enum CategoryType` thay vì dùng `String` trần | Giới hạn giá trị của loại danh mục trong Java chỉ có thể là `INCOME` hoặc `EXPENSE`. | Giúp trình biên dịch kiểm tra kiểu ngay lúc gõ code ở mọi tầng, không sợ gõ nhầm `"expence"` ở chỗ này hay `"Expense"` ở chỗ khác. | Dữ liệu rác lọt sâu vào tầng Service/DB mới phát hiện ra, dễ sinh lỗi `500 Internal Server Error`. |
| `@JsonValue` trên `getValue()` | Báo cho thư viện Jackson: khi biến object Java thành JSON trả về cho Frontend/Mobile, hãy xuất chuỗi `"expense"` / `"income"` chữ thường. | Mobile App (`category.type.ts`) đang định nghĩa kiểu chữ thường `CategoryType = 'income' \| 'expense'`. | Jackson mặc định xuất tên hằng số chữ HOA (`"EXPENSE"`), làm lệch kiểu dữ liệu với Mobile App. |
| `@JsonCreator` trên `fromValue(...)` | Báo cho Jackson: khi đọc JSON từ `@RequestBody` gửi lên, hãy dùng hàm này để đổi chuỗi `"expense"` thành `CategoryType.EXPENSE`. | Cho phép nhận linh hoạt `"expense"`, `"EXPENSE"` nhờ `.trim().toLowerCase(Locale.ROOT)`. Nếu gửi `"abc"`, hàm ném `IllegalArgumentException` -> Jackson bọc thành `HttpMessageNotReadableException` -> `ApiExceptionHandler` bắt và trả về `400 Bad Request`. | Gửi `"expense"` chữ thường lên sẽ bị Jackson báo lỗi không đọc được JSON (`400 Bad Request`) vì mặc định Jackson chỉ tìm chữ HOA `"EXPENSE"`. |
| `CategoryTypeConverter` (`AttributeConverter`) | Cầu nối tự động đổi `CategoryType.EXPENSE` -> `"expense"` khi `INSERT/UPDATE` xuống DB, và đổi `"expense"` -> `CategoryType.EXPENSE` khi `SELECT` từ DB lên. | Trong Java hằng số viết HOA (`EXPENSE`), nhưng trong PostgreSQL có constraint `CHECK (type IN ('income', 'expense'))` bắt buộc chữ thường. | Nếu dùng `@Enumerated(EnumType.STRING)` mặc định của JPA, Hibernate sẽ lưu chữ `"EXPENSE"` hoa xuống DB -> **PostgreSQL nổ lỗi vi phạm `categories_type_chk` ngay khi lưu!** |

---

## Bước 2: Viết JPA Entity ánh xạ bảng Database (`category/Category.java`)

Tầng Entity trong dự án luôn tuân thủ phong cách đóng gói chặt chẽ (giống `BankAccount.java` và `User.java`): dùng `FetchType.LAZY` cho các khóa ngoại, có `protected` constructor rỗng cho Hibernate, tự cập nhật ngày giờ qua `@PrePersist` / `@PreUpdate`, và thay các hàm `set...` bừa bãi bằng các hàm hành vi rõ nghĩa (`updateDetails`, `archive`).

*(Mở file `Category.java` đang có dòng `// TODO` và viết theo cấu trúc chuẩn dưới đây)*

```java
package com.jooyoung.finance.category;

import com.jooyoung.finance.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "categories")
public class Category {

    public static final String DEFAULT_ICON = "layers";
    public static final String DEFAULT_COLOR = "#6DB6FE";

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "parent_id")
    private Category parent;

    @Column(name = "name", nullable = false)
    private String name;

    @Convert(converter = CategoryTypeConverter.class)
    @Column(name = "type", nullable = false)
    private CategoryType type;

    @Column(name = "icon", nullable = false)
    private String icon = DEFAULT_ICON;

    @Column(name = "color", nullable = false)
    private String color = DEFAULT_COLOR;

    @Column(name = "is_archived", nullable = false)
    private boolean archived;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected Category() {
    }

    public Category(
        User user,
        Category parent,
        String name,
        CategoryType type,
        String icon,
        String color
    ) {
        this.user = Objects.requireNonNull(user, "user must not be null");
        this.parent = parent;
        this.name = Objects.requireNonNull(name, "name must not be null");
        this.type = Objects.requireNonNull(type, "type must not be null");
        this.icon = Objects.requireNonNull(icon, "icon must not be null");
        this.color = Objects.requireNonNull(color, "color must not be null");
        this.archived = false;
    }

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        if (this.icon == null || this.icon.isBlank()) {
            this.icon = DEFAULT_ICON;
        }
        if (this.color == null || this.color.isBlank()) {
            this.color = DEFAULT_COLOR;
        }
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }

    public void updateDetails(
        String name,
        CategoryType type,
        String icon,
        String color,
        Category parent
    ) {
        this.name = Objects.requireNonNull(name, "name must not be null");
        this.type = Objects.requireNonNull(type, "type must not be null");
        this.icon = Objects.requireNonNull(icon, "icon must not be null");
        this.color = Objects.requireNonNull(color, "color must not be null");
        this.parent = parent;
    }

    public void clearParent() {
        this.parent = null;
    }

    public void archive() {
        this.archived = true;
        this.parent = null;
    }

    public UUID getId() {
        return id;
    }

    public User getUser() {
        return user;
    }

    public Category getParent() {
        return parent;
    }

    public String getName() {
        return name;
    }

    public CategoryType getType() {
        return type;
    }

    public String getIcon() {
        return icon;
    }

    public String getColor() {
        return color;
    }

    public boolean isArchived() {
        return archived;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
```

### Giải thích chi tiết Bước 2

| Thành phần | Ý nghĩa | Tại sao cần trong dự án? | Không có thì Bug gì xuất hiện? |
| :--- | :--- | :--- | :--- |
| `@Entity` & `@Table(name = "categories")` | Đánh dấu class này đại diện cho bảng `categories` dưới PostgreSQL. | Để Hibernate quản lý vòng đời đối tượng và ánh xạ đúng tên bảng số nhiều của dự án. | Thiếu `@Entity`: `CategoryRepository` báo lỗi `Not a managed type` ngay lúc khởi động. Thiếu `@Table(name = "categories")`: Hibernate tự đoán tên bảng là `category` (số ít) -> lệch tên bảng `categories` -> **sập app khi start** do `ddl-auto: validate`! |
| **Không khai báo trường `isSystem`** | Phản ánh đúng trạng thái bảng sau bản migration mới nhất (`V8__remove_category_is_system.sql`). | `V8` đã chạy `DROP COLUMN is_system`. Đây là nguyên tắc sống còn khi làm việc với Flyway: luôn đối chiếu tới file `V` cao nhất. | Nếu chỉ đọc file `V4` cũ mà khai báo `private boolean system;`, Hibernate tìm cột `is_system` không thấy và ném lỗi `SchemaManagementException: missing column [is_system]` làm app không chạy lên được. |
| `@Id` + `@GeneratedValue(strategy = GenerationType.UUID)` | Khai báo khóa chính `id` tự sinh chuỗi UUID ngẫu nhiên. | Toàn bộ các bảng nghiệp vụ trong dự án đều dùng khóa chính `UUID`. Khi gọi `new Category(...)`, Hibernate tự sinh UUID trước khi `INSERT`. | Thiếu `@GeneratedValue`: khi gọi `save()`, `id` bị `null` -> nổ lỗi `IdentifierGenerationException` hoặc lỗi `NOT NULL` dưới DB. |
| `@ManyToOne(fetch = FetchType.LAZY, optional = false)` trên `user` | Nhiều `Category` thuộc về 1 `User`. `LAZY` nghĩa là **chỉ khi nào thực sự đọc thông tin chi tiết của `User` mới query bảng `users`**. | Mặc định của `@ManyToOne` trong JPA là `EAGER` (luôn tự động query kèm bảng `users`). Ghi rõ `LAZY` giúp câu lệnh lấy danh sách cực nhẹ. | Không ghi `fetch = FetchType.LAZY`: dính lỗi hiệu năng kinh điển **N+1 Query** (tải danh sách mà bắn thêm hàng loạt câu query thừa vào bảng `users`). |
| `@ManyToOne(fetch = FetchType.LAZY)` trên `parent` | Quan hệ tự tham chiếu (Self-referencing): một `Category` con có thể trỏ tới một `Category` cha (hoặc `null` nếu là danh mục gốc). | Ánh xạ cột `parent_id UUID REFERENCES categories(id)`. | Nếu đặt `optional = false` ở đây thì sẽ không thể tạo danh mục gốc (`parent_id = NULL`) được nữa! |
| `@Convert(converter = CategoryTypeConverter.class)` | Gắn bộ chuyển đổi vừa viết ở Bước 1.2 vào trường `type`. | Đổi `CategoryType` <-> `'income'`/`'expense'`. | Thiếu dòng này: Hibernate dùng mặc định số thứ tự (`0`, `1`) làm sai kiểu cột `TEXT` và sập lúc validate schema! |
| `updatable = false` trên `created_at` | Khóa cứng cột `created_at`, không bao giờ đưa cột này vào câu lệnh `UPDATE`. | Thời gian tạo chỉ được ghi 1 lần duy nhất lúc `INSERT`. | Nếu ai đó vô tình gán nhầm, mốc thời gian tạo ban đầu bị ghi đè mất. |
| `protected Category() {}` | Constructor rỗng với phạm vi `protected`. | Khi đọc dữ liệu từ DB lên, Hibernate dùng cơ chế Reflection để khởi tạo object rỗng trước rồi mới bơm giá trị các cột vào. | Nếu đã viết constructor có tham số mà **quên viết constructor rỗng**, Hibernate nổ lỗi `InstantiationException: No default constructor for entity` ngay khi `SELECT`! Để `protected` để ngăn code bên ngoài gọi `new Category()` thiếu dữ liệu bắt buộc. |
| `@PrePersist` (`onCreate`) & `@PreUpdate` (`onUpdate`) | Tự động chạy ngay trước khi Hibernate bắn lệnh `INSERT` (`@PrePersist`) hoặc `UPDATE` (`@PreUpdate`). | Tự động gán `createdAt`, `updatedAt = Instant.now()` và giá trị mặc định. Mặc dù PostgreSQL có `DEFAULT now()`, câu lệnh `INSERT` của Hibernate gửi toàn bộ các cột đi (kể cả `null` nếu biến Java chưa được gán!). | Không có `@PrePersist`: Hibernate gửi `created_at = NULL`, `updated_at = NULL` xuống DB -> **nổ lỗi `PSQLException: null value in column "created_at" violates not-null constraint`**! Không có `@PreUpdate`: sửa xong `updated_at` vẫn giữ nguyên giờ cũ. |
| Dùng hàm nghiệp vụ `updateDetails(...)`, `archive()`, `clearParent()` thay vì viết `setId()`, `setUser()` tràn lan | Đóng gói hành vi đúng chuẩn OOP đang dùng ở `User.java` và `BankAccount.java`. | Chỉ cho phép thay đổi những trường được phép đổi; khóa cứng không cho đổi `id` hoặc chuyển quyền sở hữu `user` sang người khác. | Mở `setUser(...)` / `setId(...)` công khai rất dễ dẫn tới bug gán nhầm làm hỏng khóa chính hoặc rò rỉ dữ liệu sang tài khoản khác. |

---

## Bước 3: Viết bộ DTO Đầu vào & Đầu ra (`category/dto/*`)

Trong kiến trúc dự án, **Controller không bao giờ nhận hoặc trả trực tiếp class Entity (`Category`)** mà luôn đi qua các `public record` trong thư mục con `dto/`:
1. **Bảo mật (Chống Mass Assignment)**: Nếu nhận thẳng `Category` ở `@RequestBody`, client có thể chèn thêm `"id"`, `"archived": true`, `"createdAt"` vào JSON để làm sai lệch dữ liệu.
2. **Tránh sập JSON (`LazyInitializationException` & Lộ dữ liệu nhạy cảm)**: Trong `Category` có `private User user` đặt `FetchType.LAZY`. Nếu trả thẳng `Category` ra ngoài Controller (nơi Transaction đã đóng do `open-in-view: false`), Jackson cố đọc vào `user` sẽ nổ lỗi `500` ngay — hoặc tệ hơn là trả lộ luôn `passwordHash` bên trong `User`!
3. **Chuẩn Java 21 `record`**: Ngắn gọn, bất biến (immutable), Java tự sinh sẵn constructor, hàm đọc dữ liệu (`request.name()`), `equals()`, `hashCode()`, `toString()`.

### 3.1. Tạo file mới `category/dto/CreateCategoryRequest.java`

```java
package com.jooyoung.finance.category.dto;

import com.jooyoung.finance.category.CategoryType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record CreateCategoryRequest(
    @NotBlank(message = "Category name is required")
    @Size(max = 100, message = "Category name must be at most 100 characters")
    String name,

    CategoryType type,

    @NotBlank(message = "Icon is required")
    @Size(max = 50, message = "Icon key must be at most 50 characters")
    String icon,

    @NotBlank(message = "Color is required")
    @Pattern(
        regexp = "^\\s*#[0-9A-Fa-f]{6}\\s*$",
        message = "Color must be a valid 6-digit hex code (e.g. #6DB6FE)"
    )
    String color,

    UUID parentId
) {
}
```
*(Ghi chú: Trường `type` không gắn `@NotNull` để tương thích với Mobile `AddCategoryScreen.tsx` / `CreateCategoryInput`, nơi `type?: CategoryType` có thể bỏ trống và mặc định là `'expense'`. Tầng Service sẽ tự gán `CategoryType.EXPENSE` nếu client không gửi `type`).*

### 3.2. Tạo file mới `category/dto/UpdateCategoryRequest.java`

```java
package com.jooyoung.finance.category.dto;

import com.jooyoung.finance.category.CategoryType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.util.UUID;

public record UpdateCategoryRequest(
    @NotBlank(message = "Category name is required")
    @Size(max = 100, message = "Category name must be at most 100 characters")
    String name,

    @NotNull(message = "Category type is required")
    CategoryType type,

    @NotBlank(message = "Icon is required")
    @Size(max = 50, message = "Icon key must be at most 50 characters")
    String icon,

    @NotBlank(message = "Color is required")
    @Pattern(
        regexp = "^\\s*#[0-9A-Fa-f]{6}\\s*$",
        message = "Color must be a valid 6-digit hex code (e.g. #6DB6FE)"
    )
    String color,

    UUID parentId
) {
}
```

### 3.3. Tạo file mới `category/dto/CategoryResponse.java`

```java
package com.jooyoung.finance.category.dto;

import com.jooyoung.finance.category.Category;
import com.jooyoung.finance.category.CategoryType;
import java.time.Instant;
import java.util.UUID;

public record CategoryResponse(
    UUID id,
    UUID userId,
    UUID parentId,
    String name,
    CategoryType type,
    String icon,
    String color,
    boolean isArchived,
    Instant createdAt,
    Instant updatedAt
) {
    public static CategoryResponse from(Category category) {
        UUID parentId = category.getParent() != null ? category.getParent().getId() : null;
        return new CategoryResponse(
            category.getId(),
            category.getUser().getId(),
            parentId,
            category.getName(),
            category.getType(),
            category.getIcon(),
            category.getColor(),
            category.isArchived(),
            category.getCreatedAt(),
            category.getUpdatedAt()
        );
    }
}
```

### Giải thích chi tiết Bước 3

| Thành phần | Ý nghĩa | Tại sao cần trong dự án? | Không có thì Bug gì xuất hiện? |
| :--- | :--- | :--- | :--- |
| `@NotBlank` (cho `String`) vs `@NotNull` (cho `Enum`, `UUID`, `BigDecimal`...) | `@NotBlank` kiểm tra chuỗi **không `null`, không rỗng `""`, và không chỉ chứa dấu cách `"   "`**. Còn kiểu khác `String` (như `CategoryType type`) thì phải dùng `@NotNull`. | Khớp với constraint `CHECK (length(trim(name)) > 0)` dưới DB và giúp `ApiExceptionHandler` trả lỗi `400` chỉ rõ từng field sai. | Nếu chỉ dùng `@NotNull` cho chuỗi tên, `"name": "   "` sẽ lọt qua Controller xuống DB gây lỗi SQL `500`. Ngược lại gắn nhầm `@NotBlank` lên biến `Enum`/`UUID` sẽ nổ lỗi `UnexpectedTypeException`! |
| `@Pattern(regexp = "^\\s*#[0-9A-Fa-f]{6}\\s*$")` | Bắt buộc mã màu phải có dấu `#` và đúng 6 ký tự hệ thập lục phân (`0-9`, `A-F`, `a-f`). | Khớp với constraint `categories_color_hex_chk` trong migration `V7`. | User gửi `"color": "blue"` hoặc `"#FFF"` (3 ký tự) sẽ làm nổ lỗi SQL `DataIntegrityViolationException` (`500`). |
| Hàm static `CategoryResponse.from(Category)` | Gom logic chuyển đổi từ `Entity` -> `DTO` về một nơi duy nhất (chuẩn dự án giống hệt `BankAccountResponse.from`). | Giúp code ở Service rất sạch (`.map(CategoryResponse::from)`), đồng thời kiểm tra `null` tập trung ở `category.getParent()`. | Nếu viết `category.getParent().getId()` mà quên kiểm tra `!= null`, mọi danh mục gốc (không có cha) sẽ nổ lỗi **`NullPointerException` (`500`)** ngay lập tức! |

---

## Bước 4: Viết Tầng Giao tiếp Database (`category/CategoryRepository.java`)

Trong dự án, Repository luôn là **`public interface` kế thừa `JpaRepository`**, và khi đặt tên hàm truy vấn dữ liệu của người dùng phải luôn giữ **2 nguyên tắc bảo mật**:
1. Luôn kẹp **`User_Id`** để đảm bảo user đang đăng nhập chỉ chạm được vào dữ liệu của chính mình.
2. Luôn kẹp **`ArchivedFalse`** (hoặc `DeletedAtIsNull`) để bỏ qua các bản ghi đã xóa mềm.

*(Mở file `CategoryRepository.java` có sẵn và viết như sau)*

```java
package com.jooyoung.finance.category;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, UUID> {

    List<Category> findByUser_IdAndArchivedFalseOrderByCreatedAtAsc(UUID userId);

    List<Category> findByUser_IdAndTypeAndArchivedFalseOrderByCreatedAtAsc(
        UUID userId,
        CategoryType type
    );

    Optional<Category> findByIdAndUser_IdAndArchivedFalse(UUID id, UUID userId);

    boolean existsByUser_IdAndTypeAndNameIgnoreCaseAndArchivedFalse(
        UUID userId,
        CategoryType type,
        String name
    );

    boolean existsByUser_IdAndTypeAndNameIgnoreCaseAndArchivedFalseAndIdNot(
        UUID userId,
        CategoryType type,
        String name,
        UUID excludedId
    );

    boolean existsByParent_IdAndArchivedFalse(UUID parentId);

    List<Category> findByParent_IdAndUser_IdAndArchivedFalse(UUID parentId, UUID userId);
}
```

### Giải thích chi tiết Bước 4 (Cách Spring tự dịch tên hàm sang SQL)

| Hàm khai báo | Câu SQL tương đương mà Spring tự sinh ra | Không có hoặc viết thiếu điều kiện thì Bug gì xuất hiện? |
| :--- | :--- | :--- |
| `extends JpaRepository<Category, UUID>` | Cung cấp sẵn toàn bộ bộ hàm nền tảng: `save()`, `saveAndFlush()`, `saveAll()`, `findById()`, `delete()`... (`Category` là Entity, `UUID` là kiểu dữ liệu của `@Id`). | Quên `extends JpaRepository`: Spring **không tạo Bean** cho `CategoryRepository`, làm `CategoryService` báo lỗi `NoSuchBeanDefinitionException` không khởi động được app! |
| `findByUser_IdAndArchivedFalseOrderByCreatedAtAsc` | `SELECT * FROM categories WHERE user_id = ? AND is_archived = false ORDER BY created_at ASC` *(Dấu gạch dưới `User_Id` chỉ định đi vào trường `user` rồi lấy `id`)*. | Thiếu `ArchivedFalse`: Danh mục user đã bấm xóa vẫn hiện lù lù trên màn hình. Thiếu `OrderByCreatedAtAsc`: Mỗi lần sửa 1 danh mục, PostgreSQL có thể đảo lộn vị trí ô danh mục trên lưới UI! |
| `findByIdAndUser_IdAndArchivedFalse(id, userId)` | `SELECT * FROM categories WHERE id = ? AND user_id = ? AND is_archived = false` | **LỖ HỔNG BẢO MẬT NGHIÊM TRỌNG (IDOR)** nếu dùng `findById(id)` mặc định! Nếu chỉ tìm theo `id`, User A chỉ cần truyền `categoryId` của User B là xem, sửa hoặc xóa được danh mục của User B! |
| `existsByUser_IdAndTypeAndNameIgnoreCaseAndArchivedFalse` | Kiểm tra xem user này đã có danh mục cùng `type` trùng tên (không phân biệt hoa/thường `LOWER(name) = LOWER(?)`) đang hoạt động chưa. | Nếu không check trước bằng `IgnoreCase` mà user đã có `"Ăn uống"` rồi tạo thêm `"ăn uống"`, code chạy thẳng xuống DB và va vào unique index `categories_user_type_name_uidx`. |
| `...AndIdNot(..., UUID excludedId)` | Giống hàm trên nhưng thêm `AND id <> excludedId` dùng riêng cho API **Update**. | **Bug kinh điển khi làm API Update:** Nếu dùng chung hàm `existsBy...` của Create cho Update, khi user mở danh mục `"Ăn uống"` lên chỉ để đổi màu icon (giữ nguyên tên `"Ăn uống"`), hoặc đổi chữ hoa `"ăn uống"` -> `"Ăn Uống"`, hệ thống tự thấy chính bản ghi đó trong DB và báo lỗi *"Tên danh mục đã tồn tại"* không cho lưu! |
| `existsByParent_IdAndArchivedFalse` & `findByParent_IdAndUser_IdAndArchivedFalse` | Kiểm tra và lấy danh sách các danh mục con đang trỏ vào danh mục cha này. | Dùng khi Update `type` (chặn đổi cha từ `expense` sang `income` khi đang có con `expense`) và khi Soft Delete (tách các danh mục con ra thành danh mục gốc trước khi ẩn cha). |

---

## Bước 5: Viết Tầng Xử lý Nghiệp vụ (`category/CategoryService.java`)

Tầng `Service` là nơi tập trung toàn bộ quy tắc nghiệp vụ của dự án (theo đúng chuẩn `AuthService.java` và `BankAccountService.java`): tiêm dependency qua Constructor, quản lý `@Transactional`, chuẩn hóa chuỗi đầu vào, chuyển `Entity -> Response DTO` ngay trước khi thoát khỏi hàm, và ném `ResponseStatusException` khi có lỗi nghiệp vụ.

*(Mở file `CategoryService.java` có sẵn và viết như sau)*

```java
package com.jooyoung.finance.category;

import com.jooyoung.finance.category.dto.CategoryResponse;
import com.jooyoung.finance.category.dto.CreateCategoryRequest;
import com.jooyoung.finance.category.dto.UpdateCategoryRequest;
import com.jooyoung.finance.user.User;
import com.jooyoung.finance.user.UserRepository;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class CategoryService {

    private static final Pattern HEX_COLOR_PATTERN = Pattern.compile("^#[0-9A-Fa-f]{6}$");

    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;

    public CategoryService(
        CategoryRepository categoryRepository,
        UserRepository userRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public CategoryResponse createCategory(UUID userId, CreateCategoryRequest request) {
        User user = userRepository.findById(userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User account not found"));

        String normalizedName = normalizeName(request.name());
        CategoryType resolvedType = request.type() != null ? request.type() : CategoryType.EXPENSE;
        String normalizedIcon = normalizeIcon(request.icon());
        String normalizedColor = normalizeColor(request.color());

        if (categoryRepository.existsByUser_IdAndTypeAndNameIgnoreCaseAndArchivedFalse(
            userId,
            resolvedType,
            normalizedName
        )) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "A category with this name already exists"
            );
        }

        Category parent = resolveParentForCreate(userId, request.parentId(), resolvedType);

        Category category = new Category(
            user,
            parent,
            normalizedName,
            resolvedType,
            normalizedIcon,
            normalizedColor
        );

        Category savedCategory = saveAndFlushHandlingDuplicate(category);
        return CategoryResponse.from(savedCategory);
    }

    @Transactional(readOnly = true)
    public List<CategoryResponse> listCategories(UUID userId, CategoryType type) {
        List<Category> categories = (type == null)
            ? categoryRepository.findByUser_IdAndArchivedFalseOrderByCreatedAtAsc(userId)
            : categoryRepository.findByUser_IdAndTypeAndArchivedFalseOrderByCreatedAtAsc(userId, type);

        return categories.stream()
            .map(CategoryResponse::from)
            .toList();
    }

    @Transactional(readOnly = true)
    public CategoryResponse getCategory(UUID userId, UUID categoryId) {
        Category category = findActiveCategoryOwnedByUser(userId, categoryId);
        return CategoryResponse.from(category);
    }

    @Transactional
    public CategoryResponse updateCategory(
        UUID userId,
        UUID categoryId,
        UpdateCategoryRequest request
    ) {
        Category category = findActiveCategoryOwnedByUser(userId, categoryId);

        String normalizedName = normalizeName(request.name());
        CategoryType requestedType = request.type();
        if (requestedType == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category type is required");
        }
        String normalizedIcon = normalizeIcon(request.icon());
        String normalizedColor = normalizeColor(request.color());

        if (requestedType != category.getType()
            && categoryRepository.existsByParent_IdAndArchivedFalse(categoryId)) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Cannot change type of a category that has active subcategories"
            );
        }

        if (categoryRepository.existsByUser_IdAndTypeAndNameIgnoreCaseAndArchivedFalseAndIdNot(
            userId,
            requestedType,
            normalizedName,
            categoryId
        )) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "A category with this name already exists"
            );
        }

        Category parent = resolveParentForUpdate(userId, category, request.parentId(), requestedType);

        category.updateDetails(
            normalizedName,
            requestedType,
            normalizedIcon,
            normalizedColor,
            parent
        );

        Category savedCategory = saveAndFlushHandlingDuplicate(category);
        return CategoryResponse.from(savedCategory);
    }

    @Transactional
    public void deleteCategory(UUID userId, UUID categoryId) {
        Category category = findActiveCategoryOwnedByUser(userId, categoryId);

        List<Category> children = categoryRepository
            .findByParent_IdAndUser_IdAndArchivedFalse(categoryId, userId);
        for (Category child : children) {
            child.clearParent();
        }
        if (!children.isEmpty()) {
            categoryRepository.saveAll(children);
        }

        category.archive();
        categoryRepository.save(category);
    }

    private Category findActiveCategoryOwnedByUser(UUID userId, UUID categoryId) {
        return categoryRepository
            .findByIdAndUser_IdAndArchivedFalse(categoryId, userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Category not found"));
    }

    private Category resolveParentForCreate(
        UUID userId,
        UUID parentId,
        CategoryType childType
    ) {
        if (parentId == null) {
            return null;
        }
        Category parent = categoryRepository
            .findByIdAndUser_IdAndArchivedFalse(parentId, userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Parent category not found"));

        if (parent.getType() != childType) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Parent category must have the same type"
            );
        }
        return parent;
    }

    private Category resolveParentForUpdate(
        UUID userId,
        Category currentCategory,
        UUID parentId,
        CategoryType targetType
    ) {
        if (parentId == null) {
            return null;
        }
        if (parentId.equals(currentCategory.getId())) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Category cannot be its own parent"
            );
        }

        Category parent = categoryRepository
            .findByIdAndUser_IdAndArchivedFalse(parentId, userId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Parent category not found"));

        if (parent.getType() != targetType) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Parent category must have the same type"
            );
        }

        // Chống tạo vòng lặp phả hệ cha - con (VD: A là cha của B, giờ lại gán B làm cha của A).
        Category cursor = parent.getParent();
        while (cursor != null) {
            if (cursor.getId().equals(currentCategory.getId())) {
                throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Circular category hierarchy is not allowed"
                );
            }
            cursor = cursor.getParent();
        }

        return parent;
    }

    private Category saveAndFlushHandlingDuplicate(Category category) {
        try {
            return categoryRepository.saveAndFlush(category);
        } catch (DataIntegrityViolationException ex) {
            throw new ResponseStatusException(
                HttpStatus.CONFLICT,
                "A category with this name already exists",
                ex
            );
        }
    }

    private static String normalizeName(String rawName) {
        if (rawName == null || rawName.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Category name is required");
        }
        String trimmed = rawName.trim();
        if (trimmed.length() > 100) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Category name must be at most 100 characters"
            );
        }
        return trimmed;
    }

    private static String normalizeIcon(String rawIcon) {
        if (rawIcon == null || rawIcon.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Icon is required");
        }
        String trimmed = rawIcon.trim();
        if (trimmed.length() > 50) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Icon key must be at most 50 characters"
            );
        }
        return trimmed;
    }

    private static String normalizeColor(String rawColor) {
        if (rawColor == null || rawColor.isBlank()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Color is required");
        }
        String normalized = rawColor.trim().toUpperCase(Locale.ROOT);
        if (!HEX_COLOR_PATTERN.matcher(normalized).matches()) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Color must be a valid 6-digit hex code (e.g. #6DB6FE)"
            );
        }
        return normalized;
    }
}
```

### Giải thích chi tiết Bước 5

| Kỹ thuật chuẩn ở tầng Service | Ý nghĩa & Tại sao cần trong dự án? | Không có thì Bug gì xuất hiện? |
| :--- | :--- | :--- |
| **Constructor Injection** (`private final ...` + hàm khởi tạo `public CategoryService(...)`) | Tiêm `CategoryRepository` và `UserRepository` vào qua Constructor thay vì viết `@Autowired` trên biến. Từ khóa `final` đảm bảo dependency không bao giờ bị gán `null`. | Nếu viết `@Autowired private CategoryRepository repo;`: khi viết Unit Test không có Spring bạn không thể truyền mock qua `new CategoryService(mockRepo, mockUserRepo)` được (bị `NullPointerException`). |
| **`@Transactional` trên các hàm Ghi** (`create`, `update`, `delete`) | Gói toàn bộ các câu lệnh SQL của hàm vào **1 giao dịch duy nhất (All-or-Nothing)**. Ví dụ ở `deleteCategory`: vừa gỡ `parent` của các danh mục con, vừa `archive` danh mục cha. | Không có `@Transactional`: nếu gỡ `parent` của 3 danh mục con xong mà bước lưu danh mục cha bị lỗi mạng/DB, dữ liệu rơi vào trạng thái **nửa vời** (cha chưa xóa mà con đã mất cha!). |
| **`@Transactional(readOnly = true)` + chuyển `CategoryResponse.from(...)` ngay bên trong Service** | Tối ưu tốc độ đọc (tắt cơ chế Dirty Checking của Hibernate) **VÀ giữ phiên kết nối Hibernate mở trong lúc đọc `category.getUser().getId()` / `category.getParent().getId()`**. | Trong `application.yml` của dự án đang đặt **`spring.jpa.open-in-view: false`**. Nếu bạn trả `Category` ra khỏi `Service` rồi mới gọi `CategoryResponse.from()` ở `Controller`, phiên Hibernate đã đóng -> chạm vào đối tượng `LAZY` sẽ **nổ lỗi `LazyInitializationException: could not initialize proxy - no Session` (`500`)**! |
| **Đã check `existsBy...` rồi tại sao vẫn phải bọc `try-catch (DataIntegrityViolationException)` quanh `saveAndFlush`?** | Xử lý **Race Condition (2 request đến cùng một mili-giây)** — ví dụ user bấm đúp 2 lần liên tiếp vào nút "Add" trên điện thoại. Cả 2 Thread cùng chạy qua dòng `existsBy...` và đều thấy `false`, sau đó cùng chạy `INSERT`. Nhờ `saveAndFlush` (ép bắn SQL ngay bên trong khối `try`), request thứ 2 đụng Unique Index dưới PostgreSQL sẽ bị `catch` tóm lại và trả về `409 Conflict` sạch sẽ! | Nếu chỉ dùng `save()` (không có `Flush`), Hibernate trì hoãn câu `INSERT` đến tận lúc kết thúc hàm (bên ngoài khối `try-catch`!), làm khối `catch` trở nên vô tác dụng và văng lỗi `500 Internal Server Error` ra mặt user! |
| **Tại sao `deleteCategory` lại gọi `category.archive()` (Soft Delete) thay vì `categoryRepository.delete(category)` (Hard Delete)?** | Trong schema dự án (`V4`, `V5`, `V8`):<br/>• `transactions.category_id` có `ON DELETE SET NULL`.<br/>• `budgets.category_id` và `mcc_mappings.category_id` có `ON DELETE CASCADE`.<br/>• Unique index tên danh mục có điều kiện `WHERE is_archived = false`. | Nếu gọi xóa cứng `repository.delete()`: **Toàn bộ giao dịch chi tiêu trong quá khứ của danh mục đó bị mất phân loại (`category_id = NULL`), làm sai lệch biểu đồ thống kê các tháng trước**, đồng thời xóa bay luôn ngân sách cũ! Ngược lại, dùng `archive()` (`is_archived = true`) vừa giữ nguyên lịch sử giao dịch cũ, vừa ẩn khỏi danh sách hiện tại, mà sau này user tạo lại danh mục trùng tên cũ vẫn được (nhờ `WHERE is_archived = false`). |
| **Tại sao trong `deleteCategory` phải duyệt `children` gọi `child.clearParent()`?** | SQL `ON DELETE SET NULL` chỉ tự chạy khi có lệnh `DELETE FROM` vật lý. Vì ta xóa mềm bằng lệnh `UPDATE categories SET is_archived = true`, PostgreSQL không tự gỡ `parent_id` của các danh mục con. | Không gỡ `parent` của các danh mục con: Các danh mục con vẫn còn sống nhưng lại trỏ `parentId` vào một danh mục cha đã bị xóa (`404`), gây lỗi hiển thị cây danh mục ở Frontend! |
| **Vòng lặp `while (cursor != null)` trong `resolveParentForUpdate`** | Ngăn chặn chu trình khép kín (`A -> B -> C -> A`). PostgreSQL chỉ chặn được tự trỏ chính mình (`A -> A` qua `parent_id <> id`), không tự chặn được vòng lặp bắc cầu nhiều cấp. | Nếu user gán A làm cha của B, rồi sửa A nhận B làm cha: sau này bất kỳ hàm nào duyệt cây danh mục từ con lên cha sẽ bị **lặp vô tận treo cứng CPU hoặc tràn bộ nhớ `StackOverflowError`**! |

---

## Bước 6: Viết REST Controller Mở Cổng API (`category/CategoryController.java`)

Trong dự án, tầng `Controller` luôn được giữ mỏng gọn (giống `BankAccountController.java` và `AuthController.java`): không xử lý logic DB tại đây, chỉ nhận HTTP request, rút `UUID userId` từ JWT qua `@AuthenticationPrincipal`, kích hoạt `@Valid`, gọi `Service` và trả về đúng mã HTTP Status.

*(Mở file `CategoryController.java` có sẵn và viết như sau)*

```java
package com.jooyoung.finance.category;

import com.jooyoung.finance.category.dto.CategoryResponse;
import com.jooyoung.finance.category.dto.CreateCategoryRequest;
import com.jooyoung.finance.category.dto.UpdateCategoryRequest;
import jakarta.validation.Valid;
import java.net.URI;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/categories")
public class CategoryController {

    private final CategoryService categoryService;

    public CategoryController(CategoryService categoryService) {
        this.categoryService = categoryService;
    }

    @PostMapping
    public ResponseEntity<CategoryResponse> createCategory(
        @AuthenticationPrincipal UUID userId,
        @Valid @RequestBody CreateCategoryRequest request
    ) {
        UUID authenticatedUserId = requireAuthenticatedUser(userId);
        CategoryResponse created = categoryService.createCategory(authenticatedUserId, request);
        URI location = URI.create("/api/categories/" + created.id());
        return ResponseEntity.created(location).body(created);
    }

    @GetMapping
    public List<CategoryResponse> listCategories(
        @AuthenticationPrincipal UUID userId,
        @RequestParam(name = "type", required = false) String type
    ) {
        UUID authenticatedUserId = requireAuthenticatedUser(userId);
        CategoryType parsedType = parseOptionalType(type);
        return categoryService.listCategories(authenticatedUserId, parsedType);
    }

    @GetMapping("/{categoryId}")
    public CategoryResponse getCategory(
        @AuthenticationPrincipal UUID userId,
        @PathVariable UUID categoryId
    ) {
        UUID authenticatedUserId = requireAuthenticatedUser(userId);
        return categoryService.getCategory(authenticatedUserId, categoryId);
    }

    @PutMapping("/{categoryId}")
    public CategoryResponse updateCategory(
        @AuthenticationPrincipal UUID userId,
        @PathVariable UUID categoryId,
        @Valid @RequestBody UpdateCategoryRequest request
    ) {
        UUID authenticatedUserId = requireAuthenticatedUser(userId);
        return categoryService.updateCategory(authenticatedUserId, categoryId, request);
    }

    @DeleteMapping("/{categoryId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteCategory(
        @AuthenticationPrincipal UUID userId,
        @PathVariable UUID categoryId
    ) {
        UUID authenticatedUserId = requireAuthenticatedUser(userId);
        categoryService.deleteCategory(authenticatedUserId, categoryId);
    }

    private static UUID requireAuthenticatedUser(UUID userId) {
        if (userId == null) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Authentication required");
        }
        return userId;
    }

    private static CategoryType parseOptionalType(String rawType) {
        if (rawType == null || rawType.isBlank()) {
            return null;
        }
        try {
            return CategoryType.fromValue(rawType);
        } catch (IllegalArgumentException ex) {
            throw new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "Category type must be 'income' or 'expense'",
                ex
            );
        }
    }
}
```

### Giải thích chi tiết Bước 6

| Annotation / Đoạn code | Ý nghĩa | Tại sao cần trong dự án? | Không có thì Bug gì xuất hiện? |
| :--- | :--- | :--- | :--- |
| `@RestController` (= `@Controller` + `@ResponseBody`) | Khai báo đây là REST API Controller: mọi giá trị `return` từ các hàm sẽ được tự động chuyển thành chuỗi **JSON** ghi vào HTTP Response Body. | Chuẩn cho Backend REST API phục vụ Mobile/Web. | Nếu gõ nhầm thành `@Controller` (thiếu chữ `Rest`), Spring tưởng giá trị trả về là **tên file giao diện HTML** -> nổ lỗi `500 Circular view path` hoặc `404`! |
| `@RequestMapping("/api/categories")` | Đặt tiền tố URL chung cho cả class. Trong `SecurityConfig.java`, mọi URL `/api/**` (trừ `/api/auth/**`) đều tự động nằm trong `.anyRequest().authenticated()` (bắt buộc có JWT). | Khỏi phải lặp lại chuỗi `"/api/categories"` trên từng hàm `@GetMapping`, `@PostMapping`... | Thiếu dòng này: các API bị đẩy ra gốc `/` (`POST /`, `GET /{categoryId}`) làm xung đột đường dẫn toàn hệ thống. |
| `@AuthenticationPrincipal UUID userId` + `requireAuthenticatedUser(userId)` | Lấy trực tiếp `UUID userId` của người đang gọi API ra từ `SecurityContext`. *(Trong `JwtAuthenticationFilter.java` dòng 39–40, dự án đã gán `userId` làm `principal` của `UsernamePasswordAuthenticationToken`)*. | **Tuyệt đối không bao giờ nhận `userId` từ body JSON hay query param của client gửi lên!** Lấy từ JWT đảm bảo user nào chỉ thao tác được trên dữ liệu của chính user đó. | Nếu tin tưởng `userId` do client gửi trong JSON: bất kỳ ai cũng giả mạo được `userId` của người khác để tạo/xóa dữ liệu của họ! Còn hàm `requireAuthenticatedUser` phòng vệ lớp 2 tránh `NullPointerException` trong test nếu chưa gắn filter bảo mật. |
| `@Valid` đứng trước `@RequestBody` | Kích hoạt bộ kiểm tra các annotation `@NotBlank`, `@Size`, `@Pattern`, `@NotNull` mà bạn đã gắn trong DTO ở Bước 3. | Nếu dữ liệu sai, Spring ném `MethodArgumentNotValidException` ngay ở cửa Controller (không cho lọt vào Service), và `ApiExceptionHandler` trả về JSON `400 Bad Request` liệt kê rõ từng trường lỗi (`errors.name`, `errors.color`). | **Bug cực hay gặp của người mới:** Đã gắn đầy đủ `@NotBlank`, `@Pattern` trong file DTO nhưng **quên gõ chữ `@Valid`** ở tham số Controller -> Toàn bộ validation trong DTO **bị bỏ qua 100% như chưa từng viết**! |
| **Tại sao `@RequestParam String type` dùng `String` rồi tự gọi `parseOptionalType`, thay vì viết `@RequestParam CategoryType type`?** | **Bẫy ngầm của Spring MVC:** `@JsonCreator` bạn viết trong `CategoryType` chỉ được **Jackson** dùng khi đọc JSON ở `@RequestBody`. Còn `@RequestParam` trên thanh URL (`?type=expense`) lại do bộ `StringToEnumConverter` của Spring xử lý — mặc định nó tìm tên hằng số chữ HOA (`EXPENSE`)! | Nhận `String` rồi tự gọi `CategoryType.fromValue(rawType)` giúp `?type=expense` chữ thường chạy mượt mà, và nếu ai truyền `?type=abc` thì ném `ResponseStatusException(400)` khớp hoàn toàn với `ApiExceptionHandler`. | Nếu khai báo `@RequestParam CategoryType type` và client gọi `GET /api/categories?type=expense` (chữ thường): Spring quăng `MethodArgumentTypeMismatchException` làm API thất bại ngay lập tức! |
| `ResponseEntity.created(location).body(created)` ở `@PostMapping` | Trả về mã HTTP **`201 Created`** kèm Header `Location: /api/categories/<uuid>` và JSON danh mục vừa tạo (giống hệt `BankAccountController`). | Đúng chuẩn RESTful của dự án khi tạo mới một tài nguyên thành công. | Nếu chỉ trả `CategoryResponse` bình thường, Spring mặc định trả `200 OK` (vẫn chạy nhưng không đồng nhất chuẩn `201 Created` của dự án). |
| `@ResponseStatus(HttpStatus.NO_CONTENT)` ở `@DeleteMapping` | Trả về mã HTTP **`204 No Content`** (thành công, body rỗng) khi xóa xong (giống hệt `AuthController.logout`). | Hàm `void` xóa xong không cần trả lại dữ liệu gì nữa. | Không gắn `@ResponseStatus(HttpStatus.NO_CONTENT)`: hàm `void` mặc định trả về `200 OK` với body trắng trơn, nhiều HTTP client trên Frontend gọi `res.json()` khi thấy `200` sẽ bị lỗi parse JSON rỗng! (Thấy `204` thì client tự biết không parse body). |

---

## 3. Cách Tự Kiểm Thử Bộ API Sau Khi Code Xong

Sau khi hoàn thiện đủ 6 bước và chạy Backend lên (mặc định tại `http://127.0.0.1:8080`), bạn mở Terminal kiểm thử trọn vòng đời API bằng `curl` như sau:

### Bước 0: Đăng nhập (hoặc Đăng ký) để lấy `ACCESS_TOKEN`
```bash
curl -s -X POST http://127.0.0.1:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ban@example.com",
    "password": "MatKhauCuaBan123!"
  }'
```
*(Copy chuỗi `accessToken` trong kết quả trả về thay vào `<TOKEN>` ở các lệnh dưới).*

### 1. Test CREATE (`POST /api/categories`) -> Mong đợi `201 Created`
```bash
curl -i -X POST http://127.0.0.1:8080/api/categories \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Ăn uống",
    "type": "expense",
    "icon": "utensils",
    "color": "#3299FF"
  }'
```
*(Thử chạy lại y nguyên lệnh này lần 2 -> Bạn sẽ thấy `409 Conflict` `"A category with this name already exists"`. Thử đổi `"color": "sai-mau"` -> Bạn sẽ thấy `400 Bad Request` kèm chi tiết `errors.color`).*

### 2. Test READ (`GET /api/categories`) -> Mong đợi `200 OK`
```bash
# Lấy toàn bộ danh mục của tôi
curl -s http://127.0.0.1:8080/api/categories \
  -H "Authorization: Bearer <TOKEN>"

# Chỉ lọc danh mục chi tiêu (expense)
curl -s "http://127.0.0.1:8080/api/categories?type=expense" \
  -H "Authorization: Bearer <TOKEN>"

# Xem chi tiết 1 danh mục theo ID vừa tạo
curl -s http://127.0.0.1:8080/api/categories/<CATEGORY_ID> \
  -H "Authorization: Bearer <TOKEN>"
```

### 3. Test UPDATE (`PUT /api/categories/{categoryId}`) -> Mong đợi `200 OK`
```bash
curl -i -X PUT http://127.0.0.1:8080/api/categories/<CATEGORY_ID> \
  -H "Authorization: Bearer <TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Ăn uống & Cafe",
    "type": "expense",
    "icon": "utensils",
    "color": "#00D09E",
    "parentId": null
  }'
```

### 4. Test DELETE (`DELETE /api/categories/{categoryId}`) -> Mong đợi `204 No Content`
```bash
curl -i -X DELETE http://127.0.0.1:8080/api/categories/<CATEGORY_ID> \
  -H "Authorization: Bearer <TOKEN>"
```
*(Sau khi xóa xong, gọi lại `GET /api/categories` sẽ thấy danh sách rỗng `[]`, và gọi `GET /api/categories/<CATEGORY_ID>` sẽ trả về `404 Not Found`, nhưng dưới DB bản ghi vẫn còn với `is_archived = true` để bảo toàn lịch sử!).*

---

## 4. Tóm tắt "Công thức 6 Bước" Để Áp Dụng Cho Mọi API Khác Trong Dự Án

Khi đã nắm vững ví dụ `categories` ở trên, bạn áp dụng y nguyên quy trình 6 bước này cho mọi module tiếp theo (`transaction`, `budget`, `mcc`, `notification`, `saving_goal`...):

1. **Đọc file SQL Migration mới nhất (`db/migration/V*.sql`)**: Kiểm tra chính xác tên bảng, tên cột, kiểu `NOT NULL`, `CHECK (...)` và `UNIQUE INDEX` (vì dự án bật `ddl-auto: validate`).
2. **Bước 1 — Enum & Converter**: Mọi cột phân loại/trạng thái giới hạn chữ thường (`type`, `status`, `period_type`, `source`) -> Tạo `Enum` (có `@JsonValue` + `@JsonCreator`) đi kèm `AttributeConverter`.
3. **Bước 2 — Entity (`@Entity`)**: Dùng `FetchType.LAZY` cho mọi `@ManyToOne`, luôn có `protected Constructor()` rỗng, dùng `@PrePersist` / `@PreUpdate` gán ngày giờ, và viết hàm hành vi (`updateDetails`, `archive`) thay vì mở `setter` bừa bãi.
4. **Bước 3 — DTO (`public record`)**: Tách riêng `Create...Request`, `Update...Request` (gắn `@NotBlank`, `@NotNull`, `@Size`, `@Pattern`, `@DecimalMin`...) và `...Response` (có hàm static `from(Entity)` kiểm tra `null` an toàn).
5. **Bước 4 — Repository (`public interface ... extends JpaRepository`)**: Mọi câu query tìm/sửa/xóa của user **luôn phải kẹp `User_Id`** (chống lỗi bảo mật IDOR) và điều kiện chưa xóa mềm (`ArchivedFalse` hoặc `DeletedAtIsNull`).
6. **Bước 5 & 6 — Service & Controller**:
   * Ghi dữ liệu: gắn `@Transactional`, dùng `saveAndFlush` bọc `DataIntegrityViolationException` khi có Unique Index.
   * Đọc dữ liệu: gắn `@Transactional(readOnly = true)` và map sang `Response DTO` **ngay trong Service** (tránh lỗi `LazyInitializationException` do `open-in-view: false`).
   * Controller: lấy `userId` từ `@AuthenticationPrincipal UUID userId`, luôn đặt `@Valid` trước `@RequestBody`, trả đúng HTTP Status (`201` cho POST tạo mới, `200` cho GET/PUT, `204` cho DELETE).
