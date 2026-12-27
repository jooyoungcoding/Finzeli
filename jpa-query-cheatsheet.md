# Bảng Từ Điển Toàn Tập: Spring Data JPA Repository (Đầy Đủ 100% Từ Khóa)

Tài liệu tra cứu **đầy đủ 100% toàn bộ từ khóa tự sinh SQL (Derived Query Methods)** được hỗ trợ trong Spring Data JPA (kèm cả các từ đồng nghĩa và tham số đặc biệt) và cách viết **`@Query`**, lấy ví dụ trực tiếp từ dự án **Personal Finance** (`Category`, `Transaction`, `BankAccount`, `Budget`, `User`...).

---

## 1. Công thức ghép tên hàm & 3 Quy tắc "Sống Còn"

Mọi tên hàm tự sinh SQL trong `Repository` đều lắp ghép như xếp Lego theo đúng thứ tự:

```text
[1. Hành động đầu hàm] + [2. TênBiếnJava] + [3. TừKhóaĐiềuKiện] + [4. And/Or ...] + [5. OrderBy + TênBiến + Asc/Desc]
```

**Ví dụ giải phẫu 1 hàm thực tế trong `CategoryRepository`:**
```java
List<Category> findByUser_IdAndArchivedFalseOrderByCreatedAtAsc(UUID userId);
//             ├───┘ ├───┘ │   ├───────────┘ ├─────┴───────┴──┘
//           SELECT  user.id AND archived=false ORDER BY createdAt ASC
```

### ⚠️ 3 Quy tắc bắt buộc phải nhớ (Sai là App báo lỗi lúc khởi động)
1. **Luôn dùng TÊN BIẾN JAVA trong class `@Entity`, KHÔNG dùng tên cột SQL:**
   * Trong `Category.java` viết `@Column(name = "is_archived") private boolean archived;` → Trên tên hàm phải viết **`Archived`** (viết `IsArchived` là lỗi ngay!).
2. **Dùng dấu gạch dưới `_` để đi xuyên qua khóa ngoại (`@ManyToOne`):**
   * Trong `Category.java` có `private User user;` (bên trong `User` có `private UUID id;`) → Viết **`User_Id`** để trỏ tới `category.user.id` (`user_id` dưới SQL).
   * Tương tự với danh mục cha `private Category parent;` → Viết **`Parent_Id`**.
3. **Thứ tự tham số trong ngoặc `(...)` phải khớp đúng thứ tự các điều kiện cần truyền giá trị:**
   * Các từ khóa đã chốt sẵn giá trị như `True`, `False`, `IsNull`, `IsNotNull` thì **KHÔNG truyền tham số** vào ngoặc.
   * Ví dụ: `findByIdAndUser_IdAndArchivedFalse(UUID id, UUID userId)` → `Id` ăn vào tham số 1 (`id`), `User_Id` ăn vào tham số 2 (`userId`), còn `ArchivedFalse` tự hiểu `= false` nên không có tham số thứ 3.

---

## 2. Nhóm hàm CÓ SẴN miễn phí (Không cần khai báo trong `Repository`)

Ngay khi bạn viết `public interface CategoryRepository extends JpaRepository<Category, UUID>`, Spring đã tặng sẵn bộ hàm nền tảng này — cứ sang `Service` chấm gọi luôn:

| Hàm gọi ở `Service` | Câu SQL tương đương | Lưu ý khi dùng trong dự án |
| :--- | :--- | :--- |
| `repo.save(entity)` | `INSERT` (nếu mới) hoặc `UPDATE` (nếu đã có `id`) | Trì hoãn bắn SQL tới cuối `@Transactional`. |
| `repo.saveAndFlush(entity)` | Giống `save()` nhưng **ép bắn SQL ngay lập tức** | Dùng khi cần bọc `try-catch (DataIntegrityViolationException)` bắt lỗi trùng Unique Index tại chỗ. |
| `repo.saveAll(list)` | Lưu hàng loạt phần tử trong `List` | Dùng khi cập nhật nhiều bản ghi con cùng lúc (VD: gỡ `parent` của các danh mục con). |
| `repo.findById(id)` | `SELECT * FROM ... WHERE id = ?` (Trả về `Optional<T>`) | ⚠️ **Cẩn thận lỗi bảo mật IDOR:** Chỉ dùng cho bảng `users` chính chủ; với dữ liệu con (`Category`, `Transaction`...) luôn tự viết `findByIdAndUser_Id...`! |
| `repo.existsById(id)` | Kiểm tra `id` có tồn tại không (`boolean`) | Nhẹ hơn `findById` vì không tải toàn bộ cột lên RAM. |
| `repo.delete(entity)` | `DELETE FROM ... WHERE id = ?` (Xóa vật lý) | Chỉ dùng cho bảng xóa thật (như `RefreshToken`); các bảng nghiệp vụ chính của dự án dùng **xóa mềm** (`archived = true` hoặc `deletedAt = now()`). |

---

## 3. Từ Điển Đầy Đủ 100% Từ Khóa Ghép Tên Hàm Của Spring Data JPA

### Bảng A — Phần mở đầu hàm (Toàn bộ tiền tố Hành động & Kiểu trả về)

| Từ khóa chuẩn *(và các từ đồng nghĩa)* | Kiểu trả về ở đầu dòng | Ý nghĩa SQL | Ví dụ thực tế |
| :--- | :--- | :--- | :--- |
| **`findBy...`** *(nhiều dòng)*<br/>*(Đồng nghĩa: `readBy`, `getBy`, `queryBy`, `searchBy`, `streamBy`)* | `List<T>` *(hoặc `Stream<T>`)* | Lấy danh sách tất cả dòng khớp điều kiện (không có trả về `[]` rỗng) | `List<Category> findByUser_IdAndArchivedFalse(UUID userId);` |
| **`findBy...`** *(1 dòng duy nhất)* | `Optional<T>` | Lấy tối đa 1 dòng (bọc `Optional` để `.orElseThrow(...)` bắn lỗi `404` gọn gàng) | `Optional<Category> findByIdAndUser_IdAndArchivedFalse(UUID id, UUID userId);` |
| **`findDistinctBy...`**<br/>*(hoặc `find...DistinctBy...`)* | `List<T>` | `SELECT DISTINCT ...` (Loại bỏ các dòng bị lặp khi có `JOIN` bảng con) | `List<Category> findDistinctByUser_IdAndArchivedFalse(UUID userId);` |
| **`findFirstBy...`** / **`findTopBy...`**<br/>**`findFirst<N>By...`** / **`findTop<N>By...`** | `Optional<T>` *(1 dòng)*<br/>`List<T>` *(N dòng)* | `LIMIT 1` hoặc `LIMIT N` (Lấy 1 hoặc N bản ghi đầu tiên) | `List<Transaction> findTop5ByUser_IdOrderByOccurredAtDesc(UUID userId);` *(5 giao dịch mới nhất)* |
| **`existsBy...`** | `boolean` | Kiểm tra có ít nhất 1 dòng thỏa mãn không (`true`/`false`) — tối ưu nhất | `boolean existsByParent_IdAndArchivedFalse(UUID parentId);` |
| **`countBy...`** / **`countDistinctBy...`** | `long` | `SELECT COUNT(*)` / `SELECT COUNT(DISTINCT ...)` | `long countByUser_IdAndReadAtIsNull(UUID userId);` *(Đếm thông báo chưa đọc)* |
| **`deleteBy...`**<br/>*(Đồng nghĩa: `removeBy...`)* | `void` hoặc `long` *(số dòng đã xóa)* | `DELETE FROM ... WHERE ...` (Cần gắn `@Transactional` ở Service) | `long deleteByExpiresAtBefore(Instant now);` *(Dọn token hết hạn)* |

---

### Bảng B — So sánh Bằng, Khác, `boolean` (`true`/`false`) và `NULL`

| Từ khóa chuẩn *(và đồng nghĩa)* | Mảnh SQL sinh ra | Tham số cần truyền | Ví dụ thực tế |
| :--- | :--- | :---: | :--- |
| *(Không gắn gì)*<br/>*(Đồng nghĩa: `Is`, `Equals`)* | `col = ?` | 1 tham số | `findByUser_IdAndType(UUID userId, CategoryType type)` |
| **`Not`**<br/>*(Đồng nghĩa: `IsNot`)* | `col <> ?` | 1 tham số | `existsBy...AndIdNot(..., UUID excludedId)` *(Trừ chính nó ra khi check trùng tên lúc Update)* |
| **`True`**<br/>*(Đồng nghĩa: `IsTrue`)* | `col = true` | *Không truyền* | `findByUser_IdAndDefaultAccountTrue(UUID userId)` *(Tìm ví mặc định)* |
| **`False`**<br/>*(Đồng nghĩa: `IsFalse`)* | `col = false` | *Không truyền* | `findByUser_IdAndArchivedFalse(UUID userId)` *(Chỉ lấy bản ghi chưa xóa mềm)* |
| **`IsNull`**<br/>*(Đồng nghĩa: `Null`)* | `col IS NULL` | *Không truyền* | `findByUser_IdAndDeletedAtIsNull(UUID userId)` *(Giao dịch chưa xóa mềm — bảng `transactions` dùng `deleted_at`)* |
| **`IsNotNull`**<br/>*(Đồng nghĩa: `NotNull`)* | `col IS NOT NULL` | *Không truyền* | `findByUser_IdAndParent_IdIsNotNull(UUID userId)` *(Chỉ lấy các danh mục con)* |

---

### Bảng C — Xử lý Chuỗi (`String`): Chống trùng tên, `LIKE` & Ô tìm kiếm (Search)

| Từ khóa chuẩn *(và đồng nghĩa)* | Mảnh SQL sinh ra | Ví dụ thực tế & Khác biệt cần biết |
| :--- | :--- | :--- |
| **`IgnoreCase`**<br/>*(Đồng nghĩa: `IgnoringCase`)* | `LOWER(col) = LOWER(?)` | `existsByUser_IdAndTypeAndNameIgnoreCaseAndArchivedFalse(...)` *(Áp dụng cho **1 cột** đứng ngay trước nó)* |
| **`AllIgnoreCase`**<br/>*(Đồng nghĩa: `AllIgnoringCase`)* | Áp dụng `LOWER(...)` cho **tất cả cột chữ** trong hàm | `findByTitleAndMerchantNameAllIgnoreCase(String title, String merchant)` *(Gắn 1 lần ở cuối tên hàm thay vì gõ `IgnoreCase` nhiều lần)* |
| **`Containing`**<br/>*(Đồng nghĩa: `IsContaining`, `Contains`)* | `col LIKE '%?%'` *(Spring **tự bọc `%`** hai đầu)* | `findByUser_IdAndTitleContaining(UUID userId, String keyword)` |
| **`NotContaining`**<br/>*(Đồng nghĩa: `IsNotContaining`, `NotContains`)* | `col NOT LIKE '%?%'` *(Spring **tự bọc `%`** hai đầu)* | `findByUser_IdAndTitleNotContaining(UUID userId, String excludedWord)` |
| **`ContainingIgnoreCase`** | `LOWER(col) LIKE LOWER('%?%')` | `findByUser_IdAndTitleContainingIgnoreCase(UUID userId, String keyword)` *(Chuẩn nhất khi làm ô Search!)* |
| **`StartingWith`**<br/>*(Đồng nghĩa: `IsStartingWith`, `StartsWith`)* | `col LIKE '?%'` *(Tự gắn `%` ở cuối)* | `findByMccCodeStartingWith(String prefix)` |
| **`EndingWith`**<br/>*(Đồng nghĩa: `IsEndingWith`, `EndsWith`)* | `col LIKE '%?'` *(Tự gắn `%` ở đầu)* | `findByEmailEndingWith(String domain)` *(VD: `"@gmail.com"`)* |
| **`Like`** / **`NotLike`**<br/>*(Đồng nghĩa: `IsLike` / `IsNotLike`)* | `col LIKE ?` / `col NOT LIKE ?` *(**Không** tự bọc `%`)* | `findByNameLike(String pattern)` *(Bạn tự truyền ký tự đại diện `%` hoặc `_` trong tham số, VD: `"Ăn_uống%"`)* |

---

### Bảng D — Xử lý Số tiền (`BigDecimal`, `Integer`) & Thời gian (`Instant`, `LocalDate`)

| Từ khóa chuẩn *(và đồng nghĩa)* | Mảnh SQL sinh ra | Tham số cần truyền | Ví dụ thực tế |
| :--- | :--- | :---: | :--- |
| **`GreaterThan`** *(hoặc `IsGreaterThan`)* | `col > ?` | 1 tham số | `findByUser_IdAndAmountGreaterThan(UUID userId, BigDecimal minAmount)` |
| **`GreaterThanEqual`** *(hoặc `IsGreaterThanEqual`)* | `col >= ?` | 1 tham số | `findByUser_IdAndAmountGreaterThanEqual(UUID userId, BigDecimal minAmount)` |
| **`LessThan`** *(hoặc `IsLessThan`)* | `col < ?` | 1 tham số | `findByUser_IdAndCurrentBalanceLessThan(UUID userId, BigDecimal threshold)` |
| **`LessThanEqual`** *(hoặc `IsLessThanEqual`)* | `col <= ?` | 1 tham số | `findByUser_IdAndTargetDateLessThanEqual(UUID userId, LocalDate deadline)` |
| **`Between`** *(hoặc `IsBetween`)* | `col BETWEEN ? AND ?` | **2 tham số** (`start`, `end`) | `findByUser_IdAndOccurredAtBetween(UUID userId, Instant from, Instant to)` |
| **`After`** *(hoặc `IsAfter`)* | `col > ?` *(dùng cho mốc thời gian sau)* | 1 tham số | `findByUser_IdAndOccurredAtAfter(UUID userId, Instant since)` |
| **`Before`** *(hoặc `IsBefore`)* | `col < ?` *(dùng cho mốc thời gian trước)* | 1 tham số | `findByExpiresAtBefore(Instant now)` |

---

### Bảng E — Tập hợp (`IN`) & Kiểm tra danh sách quan hệ con (`@OneToMany`)

| Từ khóa chuẩn *(và đồng nghĩa)* | Mảnh SQL / JPQL sinh ra | Tham số cần truyền | Ví dụ thực tế |
| :--- | :--- | :---: | :--- |
| **`In`** *(hoặc `IsIn`)* | `col IN (?, ?, ...)` | `Collection<T>` (`List`/`Set`) | `findByUser_IdAndCategory_IdIn(UUID userId, List<UUID> categoryIds)` |
| **`NotIn`** *(hoặc `IsNotIn`)* | `col NOT IN (?, ?, ...)` | `Collection<T>` (`List`/`Set`) | `findByUser_IdAndStatusNotIn(UUID userId, List<BudgetStatus> statuses)` |
| **`IsEmpty`** *(hoặc `Empty`)* | `collection IS EMPTY` | *Không truyền* | `findByChildrenIsEmpty()` *(Chỉ dùng khi Entity có khai báo `List<...> children` dạng `@OneToMany`)* |
| **`IsNotEmpty`** *(hoặc `NotEmpty`)* | `collection IS NOT EMPTY` | *Không truyền* | `findByChildrenIsNotEmpty()` *(Tìm các bản ghi cha có ít nhất 1 phần tử con trong `@OneToMany`)* |

---

### Bảng F — Nối điều kiện, Sắp xếp & 3 Tham số động đặc biệt ở cuối hàm

| Thành phần | Ý nghĩa SQL / Hành vi | Ví dụ thực tế |
| :--- | :--- | :--- |
| **`And`** / **`Or`** | `WHERE A AND B` / `WHERE A OR B` | `findByEmailIgnoreCaseOrMobileNumber(String email, String mobile)` |
| **`OrderBy<Biến>Asc`** / **`Desc`** | `ORDER BY col ASC` / `DESC` *(Sắp xếp cố định trên tên hàm; nối nhiều cột không lặp lại chữ `OrderBy`)* | `...OrderByDefaultAccountDescCreatedAtAsc` |
| Tham số cuối **`Sort`** | Sắp xếp **động** do người dùng chọn trên giao diện (không cần ghi `OrderBy` lên tên hàm) | `List<Transaction> findByUser_Id(UUID userId, Sort sort);`<br/>*(Gọi: `Sort.by(Sort.Direction.DESC, "amount")`)* |
| Tham số cuối **`Limit`** | Giới hạn số dòng **động** `LIMIT ?` (thay vì chốt cứng `Top5` trên tên hàm) | `List<Transaction> findByUser_IdOrderByOccurredAtDesc(UUID userId, Limit limit);`<br/>*(Gọi: `Limit.of(10)`)* |
| Tham số cuối **`Pageable`** | Phân trang (`LIMIT ? OFFSET ?`) kèm sắp xếp động:<br/>• Trả `Page<T>`: Có chạy thêm `COUNT(*)` tính tổng số trang.<br/>• Trả `Slice<T>`: **Không** chạy `COUNT(*)`, cực nhẹ cho cuộn vô tận (*Infinite Scroll*) trên Mobile! | `Slice<Transaction> findByUser_IdAndDeletedAtIsNull(UUID userId, Pageable pageable);` |

> 📌 **Ghi chú tránh nhầm lẫn tài liệu:** Trong tài liệu tổng của họ nhà Spring Data còn có 3 từ khóa **`Regex` (`MatchesRegex`)**, **`Near`**, **`Within`** — 3 từ này **chỉ dành cho MongoDB / NoSQL**, **KHÔNG hỗ trợ trên JPA / PostgreSQL** (nếu cần khớp Regex `~` trên PostgreSQL, hãy viết trong `@Query(..., nativeQuery = true)`).

---

## 4. Thực hành: 14 Ví dụ Ghép Tên Hàm Từ Dễ Đến Khó (Sát 100% Dự Án)

Mỗi ví dụ dưới đây đi theo đúng luồng tư duy: **Đề bài tiếng Việt → Tách từng mảnh Lego → Hàm hoàn chỉnh trong Repository → Câu SQL tương đương**.

---

### 🟢 Cấp độ 1: Ghép cơ bản (1–2 điều kiện)

#### Ví dụ 1 (`UserRepository`): Tìm tài khoản theo Email không phân biệt HOA/thường lúc Đăng nhập
* **Tách mảnh:** `findBy` (lấy 1 dòng) + `Email` (biến `email`) + `IgnoreCase` (không phân biệt hoa/thường)
* **Hàm Java:**
  ```java
  Optional<User> findByEmailIgnoreCase(String email);
  ```
* **SQL sinh ra:** `SELECT * FROM users WHERE LOWER(email) = LOWER(?);`

#### Ví dụ 2 (`CategoryRepository`): Lấy chi tiết 1 danh mục của đúng chủ sở hữu và chưa xóa mềm
* **Tách mảnh:** `findBy` + `Id` + `And` + `User_Id` + `And` + `ArchivedFalse`
* **Hàm Java:**
  ```java
  Optional<Category> findByIdAndUser_IdAndArchivedFalse(UUID id, UUID userId);
  ```
* **SQL sinh ra:** `SELECT * FROM categories WHERE id = ? AND user_id = ? AND is_archived = false;`

#### Ví dụ 3 (`NotificationRepository`): Đếm số thông báo chưa đọc để hiện chấm đỏ trên chuông
* *(Giả sử `Notification.java` có `private boolean read;` ánh xạ cột `is_read`)*
* **Tách mảnh:** `countBy` (đếm số lượng) + `User_Id` + `And` + `ReadFalse`
* **Hàm Java:**
  ```java
  long countByUser_IdAndReadFalse(UUID userId);
  ```
* **SQL sinh ra:** `SELECT COUNT(*) FROM notifications WHERE user_id = ? AND is_read = false;`

#### Ví dụ 4 (`CategoryRepository`): Chỉ lấy các danh mục CHA (danh mục gốc, có `parent_id` bằng `NULL`)
* **Tách mảnh:** `findBy` + `User_Id` + `And` + `ParentIsNull` + `And` + `ArchivedFalse` + `OrderByCreatedAtAsc`
* **Hàm Java:**
  ```java
  List<Category> findByUser_IdAndParentIsNullAndArchivedFalseOrderByCreatedAtAsc(UUID userId);
  ```
* **SQL sinh ra:** `SELECT * FROM categories WHERE user_id = ? AND parent_id IS NULL AND is_archived = false ORDER BY created_at ASC;`

---

### 🟡 Cấp độ 2: Ghép trung bình (Tìm kiếm chữ, Số tiền, Ngày tháng, `Top N`, Danh sách `In`)

#### Ví dụ 5 (`TransactionRepository`): Ô tìm kiếm giao dịch theo tiêu đề (`title`) chứa từ khóa bất kỳ
* *(Bảng `transactions` xóa mềm bằng cột `deleted_at TIMESTAMPTZ`, nên điều kiện chưa xóa là `DeletedAtIsNull`)*
* **Tách mảnh:** `findBy` + `User_Id` + `And` + `TitleContainingIgnoreCase` + `And` + `DeletedAtIsNull` + `OrderByOccurredAtDesc`
* **Hàm Java:**
  ```java
  List<Transaction> findByUser_IdAndTitleContainingIgnoreCaseAndDeletedAtIsNullOrderByOccurredAtDesc(
      UUID userId,
      String keyword
  );
  ```
* **SQL sinh ra:**
  ```sql
  SELECT * FROM transactions
  WHERE user_id = ? AND LOWER(title) LIKE LOWER('%' || ? || '%') AND deleted_at IS NULL
  ORDER BY occurred_at DESC;
  ```

#### Ví dụ 6 (`TransactionRepository`): Lấy toàn bộ giao dịch trong 1 tháng (từ đầu tháng đến cuối tháng)
* **Tách mảnh:** `findBy` + `User_Id` + `And` + `OccurredAtBetween` *(nhận 2 mốc thời gian)* + `And` + `DeletedAtIsNull` + `OrderByOccurredAtDesc`
* **Hàm Java:**
  ```java
  List<Transaction> findByUser_IdAndOccurredAtBetweenAndDeletedAtIsNullOrderByOccurredAtDesc(
      UUID userId,
      Instant startOfMonth,
      Instant endOfMonth
  );
  ```
* **SQL sinh ra:**
  ```sql
  SELECT * FROM transactions
  WHERE user_id = ? AND occurred_at BETWEEN ? AND ? AND deleted_at IS NULL
  ORDER BY occurred_at DESC;
  ```

#### Ví dụ 7 (`TransactionRepository`): Lọc các khoản chi tiêu "lớn" có số tiền từ 1.000.000đ trở lên (`>=`)
* **Tách mảnh:** `findBy` + `User_Id` + `And` + `Type` + `And` + `AmountGreaterThanEqual` + `And` + `DeletedAtIsNull`
* **Hàm Java:**
  ```java
  List<Transaction> findByUser_IdAndTypeAndAmountGreaterThanEqualAndDeletedAtIsNull(
      UUID userId,
      TransactionType type,
      BigDecimal minAmount
  );
  ```
* **SQL sinh ra:** `SELECT * FROM transactions WHERE user_id = ? AND type = ? AND amount >= ? AND deleted_at IS NULL;`

#### Ví dụ 8 (`TransactionRepository`): Lọc giao dịch thuộc nhiều danh mục được user tick chọn cùng lúc (`IN (...)`)
* **Tách mảnh:** `findBy` + `User_Id` + `And` + `Category_IdIn` *(truyền vào `List<UUID>`)* + `And` + `DeletedAtIsNull`
* **Hàm Java:**
  ```java
  List<Transaction> findByUser_IdAndCategory_IdInAndDeletedAtIsNullOrderByOccurredAtDesc(
      UUID userId,
      List<UUID> categoryIds
  );
  ```
* **SQL sinh ra:** `SELECT * FROM transactions WHERE user_id = ? AND category_id IN (?, ?, ...) AND deleted_at IS NULL ORDER BY occurred_at DESC;`

#### Ví dụ 9 (`TransactionRepository`): Lấy đúng 5 giao dịch gần nhất để hiện lên màn hình Home
* **Tách mảnh:** `findTop5By` (`LIMIT 5`) + `User_Id` + `And` + `DeletedAtIsNull` + `OrderByOccurredAtDesc`
* **Hàm Java:**
  ```java
  List<Transaction> findTop5ByUser_IdAndDeletedAtIsNullOrderByOccurredAtDesc(UUID userId);
  ```
* **SQL sinh ra:** `SELECT * FROM transactions WHERE user_id = ? AND deleted_at IS NULL ORDER BY occurred_at DESC LIMIT 5;`

#### Ví dụ 10 (`CategoryRepository`): So sánh kiểm tra trùng tên lúc **Tạo mới (POST)** vs lúc **Cập nhật (PUT)**
* **Khi Tạo mới:** Chỉ cần kiểm tra xem tên đó đã tồn tại chưa:
  ```java
  boolean existsByUser_IdAndTypeAndNameIgnoreCaseAndArchivedFalse(
      UUID userId, CategoryType type, String name
  );
  ```
* **Khi Cập nhật:** Phải gắn thêm **`AndIdNot`** ở đuôi để trừ chính danh mục đang sửa ra (nếu không, user giữ nguyên tên cũ chỉ đổi màu icon cũng bị báo lỗi trùng tên!):
  ```java
  boolean existsByUser_IdAndTypeAndNameIgnoreCaseAndArchivedFalseAndIdNot(
      UUID userId, CategoryType type, String name, UUID excludedId
  );
  ```

---

### 🔴 Cấp độ 3: Ghép nâng cao (Sắp xếp nhiều cột, Đi xuyên 2 tầng khóa ngoại, Kiểm tra khoảng ngày)

#### Ví dụ 11 (`BankAccountRepository`): Sắp xếp theo 2 cột liên tiếp (Ví mặc định lên đầu, còn lại xếp theo ngày tạo)
* **Tách mảnh:** `findBy` + `User_Id` + `And` + `ArchivedFalse` + `OrderBy` + `DefaultAccountDesc` *(true đứng trước false)* + `CreatedAtAsc`
* **Hàm Java:**
  ```java
  List<BankAccount> findByUser_IdAndArchivedFalseOrderByDefaultAccountDescCreatedAtAsc(UUID userId);
  ```
* **SQL sinh ra:** `SELECT * FROM bank_accounts WHERE user_id = ? AND is_archived = false ORDER BY is_default DESC, created_at ASC;`

#### Ví dụ 12 (`SavingGoalContributionRepository`): Đi xuyên **2 tầng khóa ngoại** (`Goal_User_Id`)
* **Bài toán:** Bảng `saving_goal_contributions` (lịch sử nạp/rút hũ tiết kiệm) không có cột `user_id` trực tiếp, mà chỉ có `goal_id` trỏ sang bảng `saving_goals` (bảng `saving_goals` mới có `user_id`). Làm sao lấy lịch sử của 1 hũ mà vẫn kiểm tra hũ đó thuộc về đúng User đang đăng nhập?
* **Tách mảnh:** Dùng 2 dấu gạch dưới `Goal_User_Id` (`contribution.getGoal().getUser().getId()`)!
* **Hàm Java:**
  ```java
  List<SavingGoalContribution> findByGoal_IdAndGoal_User_IdOrderByContributedAtDesc(
      UUID goalId,
      UUID userId
  );
  ```
* **SQL sinh ra:** Spring tự động `JOIN saving_goals` ngầm cho bạn:
  ```sql
  SELECT c.* FROM saving_goal_contributions c
  JOIN saving_goals g ON c.goal_id = g.id
  WHERE c.goal_id = ? AND g.user_id = ?
  ORDER BY c.contributed_at DESC;
  ```

#### Ví dụ 13 (`BudgetRepository`): Tìm Ngân sách (`Budget`) đang chạy của 1 danh mục tại ngày hôm nay
* **Bài toán:** Tìm ngân sách của user cho danh mục `categoryId`, đang ở trạng thái `ACTIVE`, có `startDate <= today` và `endDate >= today`.
* **Tách mảnh:** `findBy` + `User_Id` + `And` + `Category_Id` + `And` + `Status` + `And` + `StartDateLessThanEqual` + `And` + `EndDateGreaterThanEqual`
* **Hàm Java:**
  ```java
  List<Budget> findByUser_IdAndCategory_IdAndStatusAndStartDateLessThanEqualAndEndDateGreaterThanEqual(
      UUID userId,
      UUID categoryId,
      BudgetStatus status,
      LocalDate todayForStart,
      LocalDate todayForEnd
  );
  ```
  *(Mẹo: Như ví dụ 13 này tên hàm bắt đầu khá dài và phải truyền biến `today` 2 lần — trong thực tế đến ngưỡng này chuyển sang viết `@Query` ở Mục 6 sẽ đẹp và gọn hơn!).*

#### Ví dụ 14 (`AiChatMessageRepository`): Lấy lịch sử tin nhắn của 1 phiên chat AI có phân trang
* **Tách mảnh:** `findBy` + `Session_Id` + `And` + `Session_User_Id` *(chống xem trộm chat người khác)* + tham số `Pageable`
* **Hàm Java:**
  ```java
  Page<AiChatMessage> findBySession_IdAndSession_User_IdOrderByCreatedAtAsc(
      UUID sessionId,
      UUID userId,
      Pageable pageable
  );
  ```

---

## 5. Bảng "5 Lỗi Ghép Sai Kinh Điển" Làm Sập App Lúc Khởi Động & Cách Sửa

| Lỗi hay mắc phải | Viết SAI ❌ | Viết ĐÚNG ✅ | Giải thích ngắn |
| :--- | :--- | :--- | :--- |
| **1. Dùng tên cột SQL thay vì tên biến Java** | `findByIsArchivedFalse()` | `findByArchivedFalse()` | Biến trong `Category.java` tên là `archived` (không có chữ `is`). |
| **2. Lặp lại chữ `OrderBy` 2 lần** | `...OrderByTypeAscOrderByNameAsc` | `...OrderByTypeAscNameAsc` | Từ khóa `OrderBy` chỉ xuất hiện **1 lần duy nhất**, các cột sau nối thẳng vào luôn. |
| **3. Truyền thừa tham số cho `True` / `False` / `IsNull`** | `findByArchivedFalse(boolean b)` | `findByArchivedFalse()` | Đã chốt chữ `False` trên tên hàm thì trong ngoặc không nhận tham số `boolean` nữa. |
| **4. Chỉ truyền 1 tham số cho `Between`** | `findByOccurredAtBetween(Instant d)` | `findByOccurredAtBetween(Instant from, Instant to)` | `Between` luôn đòi hỏi **đúng 2 tham số** (điểm đầu & điểm cuối). |
| **5. Bẫy độ ưu tiên `And` trộn lẫn `Or`** | `findByUser_IdAndTitleContainingOrNoteContaining(...)` | **Dùng `@Query` có ngoặc tròn `(...)`** | SQL ưu tiên `AND` trước `OR`, nên hàm bên trái bị hiểu thành `(user_id = ? AND title LIKE ?) OR (note LIKE ?)` → **Lộ sạch giao dịch của user khác có khớp `note`!** Phải dùng `@Query` viết rõ `WHERE user_id = :userId AND (title ILIKE ... OR note ILIKE ...)`. |

---

## 6. Khi nào DỪNG ghép tên hàm và chuyển sang `@Query`?

Đừng cố ghép tên hàm khi gặp **1 trong 3 dấu hiệu** sau:
1. Cần tính toán thống kê: **`SUM`, `AVG`, `MIN`, `MAX`, `GROUP BY`, `HAVING`** (ghép tên hàm không hỗ trợ).
2. Cần **`JOIN` nhiều bảng** hoặc điều kiện `(A OR B) AND C` phức tạp.
3. Tên hàm ghép xong dài quá 4 điều kiện gây khó đọc.

Lúc này, dùng **`@Query`** — **bạn tự đặt tên hàm ngắn gọn tùy thích**, và viết thẳng câu SQL chuẩn PostgreSQL (`nativeQuery = true`):

```java
import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface CategoryRepository extends JpaRepository<Category, UUID> {

    // Ví dụ: Lấy tất cả danh mục của user có tổng tiền chi tiêu > minAmount (VD: 1.000.000đ)
    @Query(value = """
        SELECT c.*
        FROM categories c
        JOIN transactions t ON t.category_id = c.id
        WHERE c.user_id = :userId
          AND c.is_archived = false
          AND t.type = 'expense'
          AND t.deleted_at IS NULL
        GROUP BY c.id
        HAVING SUM(t.amount) > :minAmount
        """, nativeQuery = true)
    List<Category> findCategoriesSpentOver(
        @Param("userId") UUID userId,
        @Param("minAmount") BigDecimal minAmount
    );
}
```
> **Lưu ý bảo mật khi viết `@Query`:** Luôn truyền biến qua dấu hai chấm **`:tenBien`** đi kèm `@Param("tenBien")` như trên (Spring sẽ tự chuyển thành Prepared Statement chống **SQL Injection** 100%). Tuyệt đối không bao giờ cộng chuỗi kiểu `"WHERE user_id = '" + userId + "'"`.

---

## 7. Mẹo phân trang nhanh (`Pageable`) cho danh sách dài (như Lịch sử giao dịch)

Với bảng có hàng ngàn dòng như `transactions`, bạn không cần đổi tên hàm mà chỉ cần thêm tham số `Pageable` vào cuối bất kỳ hàm `findBy...` nào:

```java
// Trong TransactionRepository:
Page<Transaction> findByUser_IdAndDeletedAtIsNull(UUID userId, Pageable pageable);

// Khi gọi ở TransactionService (trang 0 = trang đầu tiên, lấy 20 dòng, mới nhất lên đầu):
Pageable pageRequest = PageRequest.of(0, 20, Sort.by(Sort.Direction.DESC, "occurredAt"));
Page<Transaction> page = transactionRepository.findByUser_IdAndDeletedAtIsNull(userId, pageRequest);
```

---

## 8. Nguồn tra cứu nhanh khi quên từ khóa

* **Bảng tra cứu chính thức 1 trang của Spring:** [Spring Data JPA — Query Keywords Reference](https://docs.spring.io/spring-data/jpa/reference/repositories/query-keywords-reference.html)
* **Hướng dẫn kèm ví dụ dễ đọc trên Baeldung:** [Derived Query Methods in Spring Data JPA](https://www.baeldung.com/spring-data-derived-queries)
* **Mẹo ngay trên IDE:** Sau khi `interface` đã `extends JpaRepository<Entity, UUID>`, gõ `findBy` rồi bấm **`Ctrl + Space`** để IDE tự gợi ý tên các biến trong Entity!
