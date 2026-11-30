# PawPalace — Tài liệu Kiến trúc Backend, Database & Hạ tầng Multi-Tenant

*Tài liệu tổng hợp thiết kế hệ thống **ASP.NET Core Web API (.NET 9)**, **PostgreSQL 16 (Docker)**, kiến trúc **SaaS Multi-Tenant (Database-per-Tenant)**, toàn bộ **27 API Endpoints nghiệp vụ** và quy chuẩn tích hợp dữ liệu thật với **PawPalace.Frontend (Next.js App Router + TypeScript)**.*

---

## 1. Tổng quan Kiến trúc & Stack Công nghệ

Hệ thống Backend được xây dựng theo phương pháp **Code-First (EF Core)** kết hợp kiến trúc **Hybrid Multi-Tenant (Shared API Runtime + Isolated Database per Tenant)**. Mô hình này tối ưu chi phí vận hành trên một cụm máy chủ/VPS khi thương mại hóa cho nhiều cửa hàng thú cưng nhưng vẫn đảm bảo **cô lập dữ liệu vật lý tuyệt đối** giữa các shop, dễ dàng sao lưu/khôi phục hoặc nâng cấp riêng lẻ từng cửa hàng.

### Stack Công nghệ
| Thành phần | Công nghệ / Phiên bản | Vai trò |
|---|---|---|
| **Backend Framework** | ASP.NET Core Web API (`.NET 9.0`) | Cung cấp RESTful API chuẩn `camelCase` bọc trong `ApiResponse<T>` |
| **ORM & DB Driver** | EF Core `9.0.4` + `Npgsql.EntityFrameworkCore.PostgreSQL` `9.0.4` | Code-First Migrations, LINQ, JSONB mapping, Transaction |
| **Database Engine** | PostgreSQL 16 (`postgres:16-alpine` trên Docker) | 1 Engine chạy đồng thời `pawpalace_master` và các DB shop riêng |
| **Authentication** | `Microsoft.AspNetCore.Authentication.JwtBearer` `9.0.4` + `PasswordHasher<AdminUser>` | Đăng nhập Quản trị viên, cấp HS256 JWT Bearer Token |
| **Caching** | `IMemoryCache` (ASP.NET Core built-in) | Cache kết quả lookup `X-Tenant-Id` → `ConnectionString` |
| **API Docs** | `Swashbuckle.AspNetCore` `7.2.0` | Swagger UI tích hợp sẵn header `X-Tenant-Id` và nút `Authorize` (Bearer) |
| **Frontend Client** | Next.js 15 App Router + TypeScript (`PawPalace.Frontend`) | Storefront khách hàng & Admin Portal gọi API thật (`NEXT_PUBLIC_MOCK_MODE=false`) |

### Cấu trúc Thư mục Dự án (`PawPalace_Project`)
```text
PawPalace_Project/
├── docker-compose.yml                              # PostgreSQL 16 Alpine + persistent volume pawpalace_pgdata
├── docs/
│   └── BACKEND_ARCHITECTURE.md                     # Tài liệu kiến trúc hệ thống (file này)
├── PawPalace.Api/                                  # Backend ASP.NET Core Web API (.NET 9)
│   ├── Controllers/
│   │   ├── AuthController.cs                       # Đăng nhập Admin, JWT /me, logout
│   │   ├── BookingsController.cs                   # Đặt lịch Spa/Hotel + Auto Pet CRM Sync
│   │   ├── OrdersController.cs                     # Đơn hàng + DB Transaction trừ/hoàn tồn kho
│   │   ├── PetsController.cs                       # Hồ sơ Thú cưng (Pet CRM) & nhật ký Groomer
│   │   ├── ProductsController.cs                   # CRUD Sản phẩm, Variants, Slug SEO, Toggle Publish
│   │   ├── ReportsController.cs                    # KPI tổng quan & Báo cáo doanh thu đa chiều
│   │   ├── ServicesAndRoomsController.cs           # Danh sách gói Spa & hạng phòng Khách sạn
│   │   └── SystemController.cs                     # Kiểm tra Tenant đang resolve & thống kê DB
│   ├── Data/
│   │   ├── MasterDbContext.cs                      # DbContext quản lý danh mục Tenants (pawpalace_master)
│   │   ├── ShopDbContext.cs                        # DbContext động theo Tenant (pawpalace_shop_*)
│   │   ├── DesignTimeDbContextFactory.cs           # Factory phục vụ lệnh dotnet ef migrations
│   │   ├── DbInitializer.cs                        # Auto-migrate & Seed toàn bộ dữ liệu mẫu tiếng Việt
│   │   └── Migrations/
│   │       ├── Master/                             # Migration InitialMaster
│   │       └── Shop/                               # Migration InitialShop
│   ├── DTOs/
│   │   ├── Common/ApiResponse.cs                   # Envelope chuẩn { success, data, message, errors, timestamp }
│   │   ├── Auth/AuthDtos.cs                        # DTO đăng nhập & thông tin Admin
│   │   ├── Bookings/BookingDtos.cs                 # DTO Booking, SpaServicePackage, HotelRoomTier
│   │   ├── Orders/OrderDtos.cs                     # DTO Order & OrderItem
│   │   ├── Pets/PetDtos.cs                         # DTO PetProfile & PetVisitLog
│   │   ├── Products/ProductDtos.cs                 # DTO Product & ProductVariant
│   │   ├── Reports/ReportDtos.cs                   # DTO Overview & ReportSummary
│   │   └── Tenants/TenantInfoDto.cs                # DTO Tenant & TenantDatabaseSummary
│   ├── Entities/
│   │   ├── Enums.cs                                # Enums đồng bộ snake_case với Frontend TypeScript
│   │   ├── Master/Tenant.cs                        # Entity bảng Tenants
│   │   └── Shop/                                   # 10 Entity nghiệp vụ của từng Shop
│   ├── Middleware/
│   │   ├── TenantResolutionMiddleware.cs           # Đọc X-Tenant-Id & gán TenantContext cho request
│   │   └── TenantHeaderOperationFilter.cs          # Tự thêm header X-Tenant-Id vào mọi API trên Swagger
│   ├── Services/
│   │   ├── ITenantProvider.cs / TenantProvider.cs  # Scoped provider lưu ConnectionString của request hiện tại
│   │   ├── ITenantResolverService.cs / TenantResolverService.cs # Tra cứu Tenant từ MasterDB + IMemoryCache
│   │   ├── PetCrmSyncService.cs                    # Nghiệp vụ đồng bộ tự động Booking ↔ PetProfiles
│   │   ├── JwtTokenService.cs                      # Sinh HS256 JWT Bearer Token cho Admin
│   │   ├── EntityMapper.cs                         # Mapping Entity → DTO
│   │   └── SlugHelper.cs                           # Sinh slug tiếng Việt chuẩn SEO & chuẩn hóa SĐT
│   ├── Properties/launchSettings.json              # HTTP: 5210, HTTPS: 7005
│   ├── appsettings.json                            # Cấu hình MasterConnection, Jwt, Cors, MultiTenancy
│   ├── appsettings.Development.json                # Override Development (RequireAdminAuth=false)
│   └── Program.cs                                  # DI, JWT, CORS, JSON, Swagger, Pipeline & Auto-Migration
└── PawPalace.Frontend/                             # Frontend Next.js 15 App Router + TypeScript
    ├── .env.local / .env.example                   # NEXT_PUBLIC_API_URL, MOCK_MODE=false, TENANT_ID=demo-shop
    └── src/services/                               # apiClient, productService, bookingService, orderService, petService
```

---

## 2. Kiến trúc Multi-Tenant & Luồng Xử lý Request

Mỗi cửa hàng (Shop/Tenant) sở hữu một khóa định danh duy nhất `TenantKey` (ví dụ: `demo-shop`, `petcare-hcm`) được lưu kèm `ConnectionString` trong cơ sở dữ liệu trung tâm `pawpalace_master`. Khi Frontend gửi request kèm header `X-Tenant-Id`, hệ thống tự động định tuyến `ShopDbContext` kết nối đúng vào database vật lý riêng của cửa hàng đó.

### Sơ đồ Kiến trúc tổng thể
```mermaid
flowchart LR
    FE["PawPalace.Frontend<br/>Next.js (localhost:3000)<br/>Header: X-Tenant-Id + Bearer"]
    CORS["CORS Policy<br/>PawPalaceFrontend"]
    MW["TenantResolutionMiddleware<br/>(Fallback 'demo-shop' in Dev)"]
    CACHE["IMemoryCache<br/>TTL 10m / Sliding 3m"]
    MASTER[("PostgreSQL 16<br/>pawpalace_master<br/>(Tenants)")]
    PROVIDER["ITenantProvider<br/>(Scoped per Request)"]
    AUTH["JWT Bearer Auth<br/>& AdminWrite Policy"]
    CTRL["API Controllers<br/>(Products, Bookings, Orders, Pets, Reports, Auth)"]
    SHOP1[("pawpalace_shop_demo<br/>(10 bảng nghiệp vụ)")]
    SHOPN[("pawpalace_shop_n<br/>(Shop mở rộng SaaS)")]

    FE --> CORS --> MW
    MW --> CACHE
    CACHE -- "Cache Miss" --> MASTER
    MASTER --> CACHE
    MW --> PROVIDER
    PROVIDER --> AUTH --> CTRL
    CTRL -- "ShopDbContext (dynamic)" --> SHOP1
    CTRL -. "Tenant khác" .-> SHOPN
```

### Luồng Xử lý Request Chi tiết
1. **CORS (`PawPalaceFrontend`):** Cho phép origin `http://localhost:3000`, cho phép gửi header `X-Tenant-Id`, `Authorization` và expose lại header `X-Tenant-Id`.
2. **Tenant Resolution (`TenantResolutionMiddleware`):**
   - Bỏ qua các đường dẫn tĩnh/tài liệu (`/swagger`, `/openapi`, `/favicon.ico`) và preflight `OPTIONS`.
   - Đọc giá trị từ header `X-Tenant-Id`. Trong môi trường `Development`, nếu không truyền header sẽ fallback về `MultiTenancy:DefaultTenantKey` (`demo-shop`). Ở `Production`, thiếu header sẽ trả về HTTP `400 Bad Request`.
   - Tra cứu qua `TenantResolverService` (ưu tiên `IMemoryCache` thời hạn tuyệt đối 10 phút / sliding 3 phút; cache miss sẽ truy vấn `MasterDbContext.Tenants`).
   - Không tìm thấy tenant → HTTP `404 Not Found`; tenant có `IsActive = false` → HTTP `403 Forbidden`.
   - Hợp lệ → nạp `TenantContext` vào `ITenantProvider` (Scoped) và phản hồi thêm header `X-Tenant-Id`.
3. **Khởi tạo `ShopDbContext` động:** `ShopDbContext.OnConfiguring()` lấy `ConnectionString` từ `ITenantProvider.GetConnectionString()` và gọi `UseNpgsql(connectionString)`. Npgsql tự động tái sử dụng internal connection pool theo từng chuỗi kết nối, tránh rò rỉ pool trên mỗi request.

---

## 3. Thiết kế Cơ sở dữ liệu (PostgreSQL 16)

### 3.1. Database Trung tâm: `pawpalace_master` (`MasterDbContext`)
Quản lý danh mục cửa hàng tham gia nền tảng SaaS.

| Bảng | Cột chính | Kiểu PostgreSQL | Ràng buộc / Index |
|---|---|---|---|
| **`Tenants`** | `Id` | `uuid` | Primary Key |
| | `TenantKey` | `varchar(100)` | **Unique Index**, Not Null (VD: `demo-shop`) |
| | `ShopName` | `varchar(200)` | Not Null |
| | `CustomDomain` | `varchar(255)` | **Filtered Unique Index** (`WHERE "CustomDomain" IS NOT NULL`) |
| | `ConnectionString` | `varchar(1000)` | Not Null (trỏ tới `pawpalace_shop_*`) |
| | `IsActive` | `boolean` | Default `true` |
| | `CreatedAt` | `timestamptz` | Default `NOW()` |

### 3.2. Database Riêng của từng Shop: `pawpalace_shop_demo` (`ShopDbContext`)

#### Sơ đồ Quan hệ Thực thể (ERD)
```mermaid
erDiagram
    Products ||--o{ ProductVariants : "has variants (Cascade)"
    Products ||--o{ OrderItems : "referenced by (Restrict)"
    Orders ||--o{ OrderItems : "contains items (Cascade)"
    PetProfiles ||--o{ PetVisitLogs : "has history (Cascade)"

    Products {
        varchar Id PK
        varchar Name
        varchar Slug UK
        varchar Sku UK
        varchar Category
        varchar PetTarget
        numeric Price
        numeric OriginalPrice
        int Stock
        jsonb Gallery
        boolean IsPublished
        boolean IsFeatured
    }

    ProductVariants {
        varchar Id PK
        varchar ProductId FK
        varchar Label
        numeric PriceAdjustment
        int Stock
    }

    Orders {
        varchar Id PK
        varchar OrderCode UK
        varchar CustomerName
        varchar CustomerPhone
        varchar ShippingAddress
        varchar PaymentMethod
        numeric Subtotal
        numeric ShippingFee
        numeric TotalAmount
        varchar Status
    }

    OrderItems {
        uuid Id PK
        varchar OrderId FK
        varchar ProductId FK
        varchar ProductName
        varchar VariantLabel
        numeric UnitPrice
        int Quantity
    }

    SpaServicePackages {
        varchar Id PK
        varchar PetSpecies
        varchar Name
        int DurationMinutes
        jsonb Highlights
        boolean Popular
        jsonb Tiers
    }

    HotelRoomTiers {
        varchar Id PK
        varchar Name
        numeric PricePerNight
        varchar Dimensions
        numeric MaxWeightKg
        jsonb GalleryImages
        jsonb GalleryCaptions
        jsonb DetailedAmenities
        jsonb Features
    }

    Bookings {
        varchar Id PK
        varchar BookingCode UK
        varchar Type
        varchar PetName
        varchar PetSpecies
        numeric PetWeightKg
        varchar ServiceId
        varchar ServiceName
        date AppointmentDate
        varchar AppointmentTime
        date CheckOutDate
        int Nights
        numeric EstimatedPrice
        varchar OwnerPhone
        varchar Status
    }

    PetProfiles {
        varchar Id PK
        varchar PetCode UK
        varchar Name
        varchar Species
        varchar Breed
        varchar Gender
        numeric WeightKg
        varchar OwnerName
        varchar OwnerPhone
        text Allergies
        text Temperament
        text HealthNotes
        int VisitCount
        date LastVisitDate
    }

    PetVisitLogs {
        varchar Id PK
        varchar PetProfileId FK
        varchar BookingCode
        date Date
        varchar ServiceType
        varchar ServiceName
        numeric WeightKgAtVisit
        text StaffNote
        varchar Status
    }

    AdminUsers {
        uuid Id PK
        varchar Username UK
        varchar Email UK
        varchar PasswordHash
        varchar FullName
        varchar Role
        boolean IsActive
        timestamptz LastLoginAt
    }
```

#### Danh sách 10 bảng nghiệp vụ & Quy ước Lưu trữ
| Nhóm | Bảng | Ghi chú thiết kế & Index |
|---|---|---|
| **Cửa hàng** | `Products` | Unique Index trên `Slug`, `Sku`; Composite Index `(Category, PetTarget, IsPublished)`; cột `Gallery` kiểu `jsonb` |
| | `ProductVariants` | FK `ProductId` → `Products(Id)` (`ON DELETE CASCADE`); quản lý giá chênh lệch (`PriceAdjustment`) và tồn kho riêng (`Stock`) |
| | `Orders` | Unique Index `OrderCode`; Index `Status`, `CreatedAt` |
| | `OrderItems` | FK `OrderId` → `Orders(Id)` (`CASCADE`); FK `ProductId` → `Products(Id)` (`RESTRICT` bảo vệ lịch sử đơn hàng); lưu snapshot tên/ảnh/giá tại thời điểm mua |
| **Dịch vụ & Lưu trú** | `SpaServicePackages` | Index `PetSpecies`; lưu `Highlights` (`string[]`) và `Tiers` (`WeightPriceTier[]`) dạng `jsonb` |
| | `HotelRoomTiers` | Lưu `GalleryImages`, `GalleryCaptions`, `DetailedAmenities`, `Features` dạng `jsonb` |
| | `Bookings` | Unique Index `BookingCode`; Index `(Type, Status)`, `AppointmentDate`, `OwnerPhone`; `AppointmentDate` & `CheckOutDate` dùng kiểu `date` (`DateOnly`) |
| **CRM Thú cưng** | `PetProfiles` | Unique Index `PetCode`; Composite Index `(OwnerPhone, Name)` tối ưu tra cứu nhận diện khách quen |
| | `PetVisitLogs` | FK `PetProfileId` → `PetProfiles(Id)` (`CASCADE`); Index `BookingCode` để đồng bộ cập nhật trạng thái không tạo trùng log |
| **Quản trị** | `AdminUsers` | Unique Index `Username`, `Email`; `PasswordHash` băm bằng ASP.NET Core Identity `PasswordHasher` (PBKDF2) |

#### Quy chuẩn Enum (`snake_case` đồng bộ DB & JSON)
Tất cả enum đều được chuyển đổi thành chuỗi `snake_case` cả khi lưu vào PostgreSQL (`ValueConverter`) lẫn khi serialize JSON (`JsonStringEnumConverter(JsonNamingPolicy.SnakeCaseLower)`):
* `ProductCategory`: `food`, `grooming`, `apparel`, `toys`
* `PetTarget`: `dog`, `cat`, `all`
* `PetSpecies`: `dog`, `cat`
* `BookingType`: `spa`, `hotel`
* `BookingStatus`: `pending`, `confirmed`, `in_progress`, `completed`, `cancelled`
* `OrderStatus`: `pending`, `confirmed`, `shipping`, `delivered`, `completed`, `cancelled`
* `PaymentMethod`: `cod`, `qr_transfer`
* `PetGender`: `male`, `female`
* `HotelAmenityIconKey`: `air`, `shield`, `utensils`, `camera`, `sparkles`, `bed`, `trees`, `heart`

---

## 4. Hợp đồng API & Danh mục Endpoints

### 4.1. Chuẩn Response Envelope (`ApiResponse<T>`)
Mọi phản hồi thành công, lỗi validation (`InvalidModelStateResponseFactory`), lỗi xác thực (`401`/`403`), lỗi tenant (`404`) và lỗi hệ thống (`UseExceptionHandler` `500`) đều bọc thống nhất theo định dạng khớp với `PawPalace.Frontend/src/types/index.ts`:

```json
{
  "success": true,
  "data": { },
  "message": "Thành công",
  "errors": null,
  "timestamp": "2026-12-01T00:00:00Z"
}
```
* Tên thuộc tính: **`camelCase`** (`PropertyNamingPolicy = JsonNamingPolicy.CamelCase`).
* Thuộc tính `null` được bỏ qua khi serialize (`DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull`).
* `DateOnly` serialize chuẩn `"YYYY-MM-DD"`; `DateTime` serialize chuẩn UTC ISO-8601.

### 4.2. Danh sách đầy đủ 27 API Endpoints

#### Hệ thống & Multi-Tenant (`/api/system`)
| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/system/tenant` | Trả về `TenantInfoDto` đang được resolve từ `X-Tenant-Id` |
| `GET` | `/api/system/summary` | Thống kê số bản ghi của toàn bộ 10 bảng trong DB của tenant hiện tại |

#### Xác thực Quản trị (`/api/auth`)
| Method | Endpoint | Bảo vệ | Mô tả |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Đăng nhập bằng `username` (hoặc `identifier`/email) + `password`, trả về `user` + HS256 `accessToken` |
| `GET` | `/api/auth/me` | `[Authorize]` | Xác thực JWT Bearer Token và trả về thông tin quản trị viên hiện tại |
| `POST` | `/api/auth/logout` | Public | Trả về xác nhận đăng xuất |

#### Cửa hàng & Sản phẩm (`/api/products`)
| Method | Endpoint | Bảo vệ | Mô tả |
|---|---|---|---|
| `GET` | `/api/products` | Public | Danh sách sản phẩm kèm `variants`. Hỗ trợ query: `category`, `species`/`petTarget`, `search`, `publishedOnly`/`isPublished` |
| `GET` | `/api/products/slug/{slug}` | Public | Chi tiết sản phẩm theo Slug SEO |
| `GET` | `/api/products/{idOrSlug}` | Public | Chi tiết sản phẩm theo `Id` hoặc `Slug` (phục vụ `/shop/[slug]` và Admin) |
| `POST` | `/api/products` | `AdminWrite` | Tạo sản phẩm mới + `ProductVariants`; tự sinh Slug tiếng Việt chuẩn SEO chống trùng (`-2`, `-3`, ...) và mã SKU |
| `PUT` | `/api/products/{id}` | `AdminWrite` | Cập nhật sản phẩm và đồng bộ thêm/sửa/xóa `ProductVariants` |
| `PATCH` | `/api/products/{id}/publish` | `AdminWrite` | Bật/tắt nhanh `isPublished` (`{ "isPublished": true/false }`) |
| `DELETE` | `/api/products/{id}` | `AdminWrite` | Xóa sản phẩm (từ chối với thông báo rõ ràng nếu sản phẩm đã phát sinh đơn hàng) |
| `POST` | `/api/products/decrement-stock` | Public | Trừ tồn kho hàng loạt theo danh sách biến thể |

#### Dịch vụ Spa & Khách sạn (`/api/spa-packages`, `/api/hotel-rooms`)
| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/spa-packages` | Danh sách gói Spa & bảng giá theo cân nặng (`tiers`); hỗ trợ query `species=dog\|cat` |
| `GET` | `/api/hotel-rooms` | Danh sách 3 hạng phòng Khách sạn kèm `galleryImages`, `galleryCaptions`, `detailedAmenities`, `features` |

#### Lịch hẹn Spa & Khách sạn (`/api/bookings`)
| Method | Endpoint | Bảo vệ | Mô tả |
|---|---|---|---|
| `GET` | `/api/bookings` | Public | Danh sách lịch hẹn; hỗ trợ lọc `status`, `serviceType`/`type`, `search` |
| `GET` | `/api/bookings/{id}` | Public | Chi tiết lịch hẹn theo `Id` hoặc `BookingCode` |
| `POST` | `/api/bookings` | Public | Đặt lịch mới trong Transaction: tự sinh `PP-SPA-xxxx`/`PP-HTL-xxxx` và **tự động đồng bộ Pet CRM** |
| `PATCH` | `/api/bookings/{id}/status` | `AdminWrite` | Cập nhật trạng thái và **tự đồng bộ `PetVisitLog`** khi chuyển `confirmed` / `in_progress` / `completed` |
| `DELETE` | `/api/bookings/{id}` | `AdminWrite` | Xóa lịch hẹn |

#### Đơn hàng Cửa hàng (`/api/orders`)
| Method | Endpoint | Bảo vệ | Mô tả |
|---|---|---|---|
| `GET` | `/api/orders` | Public | Danh sách đơn hàng kèm `items`; hỗ trợ lọc `status`, `search` |
| `GET` | `/api/orders/{id}` | Public | Chi tiết đơn hàng theo `Id` hoặc `OrderCode` |
| `POST` | `/api/orders` | Public | Tạo đơn hàng trong **Database Transaction**: kiểm tra tồn kho từng biến thể (rollback HTTP 400 nếu thiếu hàng), trừ tồn kho thật, tính tổng tiền và tự sinh mã `PP-ORD-xxxx` |
| `PATCH` | `/api/orders/{id}/status` | `AdminWrite` | Cập nhật trạng thái đơn hàng trong Transaction: **tự động hoàn tồn kho khi hủy đơn (`cancelled`)** và trừ lại nếu mở lại đơn đã hủy |

#### Hồ sơ Thú cưng CRM (`/api/pets`)
| Method | Endpoint | Bảo vệ | Mô tả |
|---|---|---|---|
| `GET` | `/api/pets` | Public | Danh sách hồ sơ thú cưng kèm `visitHistory`; hỗ trợ `search`, `species`, `vipOnly=true` (`visitCount >= 3`) |
| `GET` | `/api/pets/lookup` | Public | Tra cứu nhanh khách quen theo query `?phone=...&name=...` |
| `GET` | `/api/pets/{id}` | Public | Chi tiết hồ sơ thú cưng theo `Id` hoặc `PetCode` |
| `POST` | `/api/pets` | `AdminWrite` | Tạo mới hồ sơ thú cưng (tự sinh mã `PP-PET-xxx`) |
| `PUT` | `/api/pets/{id}` | `AdminWrite` | Cập nhật cân nặng, dị ứng, tính cách, tình trạng sức khỏe |
| `POST` | `/api/pets/{id}/visit-logs` *(và `/visits`)* | `AdminWrite` | Thêm ghi chú chăm sóc của Groomer, tự cập nhật `weightKg`, `visitCount` và `lastVisitDate` |
| `POST` | `/api/pets/sync-from-booking` | Public | Đồng bộ trực tiếp một `BookingDto` vào hệ thống Pet CRM |
| `DELETE` | `/api/pets/{id}` | `AdminWrite` | Xóa hồ sơ thú cưng |

#### Báo cáo & Thống kê (`/api/reports`)
| Method | Endpoint | Mô tả |
|---|---|---|
| `GET` | `/api/reports/overview` | KPI thời gian thực từ PostgreSQL cho `/admin` (sản phẩm, lịch hẹn, đơn hàng, tổng doanh thu, lãi gộp, tỷ lệ khách quay lại) |
| `GET` | `/api/reports/summary` | Báo cáo đa chiều cho `/admin/reports` (`granularity=day\|week\|month\|year\|custom`, `range=7d\|30d`, `startDate`, `endDate`), cơ cấu Shop/Spa/Hotel, Top 5 sản phẩm bán chạy, Top 5 dịch vụ |

---

## 5. Bảo mật JWT & Quy tắc Nghiệp vụ Cốt lõi

### 5.1. Cơ chế Xác thực JWT & Policy `AdminWrite`
* `JwtTokenService` ký token bằng thuật toán **HMAC-SHA256** với các claims: `sub` (Admin `Id`), `unique_name`, `email`, `name`, `role`, `tenant_key`, `jti`.
* Chính sách bảo vệ route ghi dữ liệu quản trị `[Authorize(Policy = "AdminWrite")]` được điều khiển qua `Jwt:RequireAdminAuth`:
  * **`appsettings.json` (Production):** `RequireAdminAuth = true` — bắt buộc phải có `Authorization: Bearer <token>` hợp lệ.
  * **`appsettings.Development.json` (Development):** `RequireAdminAuth = false` — cho phép kiểm thử nhanh các trang `/admin/*` cục bộ mà không bị chặn 401 trong khi vẫn giữ endpoint `/api/auth/me` yêu cầu `[Authorize]` thực sự.

### 5.2. Transaction Tồn kho Đơn hàng (`OrdersController`)
* Khi `POST /api/orders` được gọi, toàn bộ luồng chạy trong `BeginTransactionAsync()`:
  1. Nạp danh sách `Products` + `ProductVariants` liên quan.
  2. Kiểm tra `variant.Stock >= item.Quantity` (hoặc `product.Stock` nếu sản phẩm không dùng biến thể). Nếu bất kỳ dòng hàng nào không đủ tồn kho → `RollbackAsync()` ngay lập tức và trả HTTP `400` với thông báo tiếng Việt chi tiết.
  3. Trừ tồn kho trên từng `ProductVariant`, đồng bộ lại `Product.Stock = Variants.Sum(v => v.Stock)`, tính `Subtotal`/`TotalAmount` từ giá thực tế trong DB, lưu `Order` + `OrderItems` và `CommitAsync()`.
* Khi `PATCH /api/orders/{id}/status` chuyển từ trạng thái đang hoạt động sang `cancelled`, hệ thống chạy transaction cộng hoàn lại đúng số lượng đã mua vào cả `ProductVariant.Stock` và `Product.Stock`.

### 5.3. Đồng bộ Tự động Lịch hẹn ↔ Pet CRM (`PetCrmSyncService`)
* Khóa nhận diện thú cưng: chuẩn hóa số điện thoại chủ nuôi (`ownerPhone` bỏ khoảng trắng) + tên thú cưng (`petName` không phân biệt hoa/thường).
* **Khách quen (đã có `PetProfile`):**
  * Nếu `BookingCode` chưa có trong `PetVisitLogs`: thêm mới `PetVisitLog`, tăng `VisitCount += 1`, cập nhật `WeightKg` và `LastVisitDate`.
  * Nếu `BookingCode` đã tồn tại (VD khi Admin duyệt `confirmed` hoặc hoàn tất `completed`): cập nhật trực tiếp trạng thái & ghi chú trên `PetVisitLog` tương ứng, tránh nhân đôi bản ghi.
* **Khách lần đầu:** tự động khởi tạo `PetProfile` mới với mã `PP-PET-xxx`, avatar mặc định theo loài (`dog`/`cat`) và bản ghi `PetVisitLog` đầu tiên.

---

## 6. Tích hợp `PawPalace.Frontend` (Live API Mode)

### Biến môi trường (`PawPalace.Frontend/.env.local`)
```env
NEXT_PUBLIC_API_URL=http://localhost:5210/api
NEXT_PUBLIC_MOCK_MODE=false
NEXT_PUBLIC_TENANT_ID=demo-shop
NEXT_PUBLIC_SITE_URL=https://pawpalace.vn
```

### Chuẩn hóa `apiClient.ts` & Đồng bộ UI thời gian thực
* Hàm `fetchApi<T>()` trong `src/services/apiClient.ts` tự động đính kèm trên mọi request:
  * `Content-Type: application/json`
  * `Accept: application/json`
  * `X-Tenant-Id: process.env.NEXT_PUBLIC_TENANT_ID || 'demo-shop'`
  * `Authorization: Bearer <token>` (tự đọc từ `localStorage` nếu đã đăng nhập)
* Khi Backend trả về lỗi nghiệp vụ (VD HTTP `400` hết hàng) dưới dạng JSON `ApiResponse<T>`, `fetchApi` parse và trả về nguyên vẹn object `{ success: false, data: null, message }` giúp UI xử lý mượt mà không gây crash.
* **Cơ chế đồng bộ sự kiện `pawpalace:data-updated`:** Sau khi các hàm ghi dữ liệu thật (`create`, `update`, `togglePublish`, `remove`, `updateStatus`, `addVisitLog`) trả về `res.success === true`, service gọi `notifyDataSync(key)` để cập nhật tức thì mọi component đang lắng nghe:
  * Tạo/hủy đơn hàng → phát tín hiệu cho cả `ORDERS_STORAGE_KEY` và `PRODUCTS_STORAGE_KEY` (tồn kho tự cập nhật).
  * Tạo/cập nhật lịch hẹn → phát tín hiệu cho cả `BOOKINGS_STORAGE_KEY` và `PETS_STORAGE_KEY` (hồ sơ Pet CRM tự cập nhật).

---

## 7. Hướng dẫn Vận hành, Migration & Mở rộng SaaS

### 7.1. Khởi chạy toàn bộ hệ thống Local
```powershell
# 1. Khởi động PostgreSQL 16 (Docker)
cd d:\PawPalace_Project
docker compose up -d

# 2. Chạy Backend API (tự động migrate pawpalace_master, pawpalace_shop_demo & seed dữ liệu mẫu)
cd d:\PawPalace_Project\PawPalace.Api
dotnet run
# -> HTTP API:   http://localhost:5210
# -> Swagger UI: http://localhost:5210/swagger/index.html
# -> (Tùy chọn HTTPS port 7005: chạy 'dotnet dev-certs https --trust' rồi 'dotnet run --launch-profile https')

# 3. Chạy Frontend Next.js (kết nối Live API)
cd d:\PawPalace_Project\PawPalace.Frontend
npm run dev
# -> Storefront: http://localhost:3000
# -> Admin:      http://localhost:3000/admin
```

### 7.2. Dữ liệu Seed & Tài khoản Mặc định (`demo-shop`)
Khi khởi chạy lần đầu trên database trống, `DbInitializer` nạp idempotent toàn bộ dữ liệu tiếng Việt khớp 100% `seedData.ts`:
* **Tenant mặc định:** `TenantKey = demo-shop`, `ShopName = PawPalace Demo Shop`, database riêng `pawpalace_shop_demo`.
* **Tài khoản Admin mặc định:** Username `admin` | Email `admin@pawpalace.vn` | Password `Admin@123` | Role `SuperAdmin`.
* **Dữ liệu nghiệp vụ:** `10` sản phẩm (`22` biến thể), `8` gói Spa, `3` hạng phòng Khách sạn, `4` lịch hẹn, `3` đơn hàng (`5` dòng chi tiết), `6` hồ sơ thú cưng (`15` nhật ký ghé thăm).

### 7.3. Quản lý EF Core Migrations cho 2 DbContext
```powershell
cd d:\PawPalace_Project\PawPalace.Api

# Thêm migration mới cho MasterDbContext (pawpalace_master)
dotnet ef migrations add <MigrationName> --context MasterDbContext --output-dir Data/Migrations/Master

# Thêm migration mới cho ShopDbContext (áp dụng tự động cho mọi Shop DB khi khởi động)
dotnet ef migrations add <MigrationName> --context ShopDbContext --output-dir Data/Migrations/Shop
```

### 7.4. Quy trình Onboarding một Cửa hàng (Tenant) mới
1. Thêm 1 bản ghi vào bảng `"Tenants"` trong `pawpalace_master` với `TenantKey` mới (VD: `happy-paws-hn`) và `ConnectionString` trỏ tới database mới (VD: `Database=pawpalace_shop_happypaws`).
2. Khởi động lại API (hoặc gọi `ShopDbContext.Database.MigrateAsync()` cho tenant đó): EF Core + Npgsql sẽ tự động tạo database `pawpalace_shop_happypaws` và áp dụng toàn bộ 10 bảng nghiệp vụ hoàn toàn tách biệt với `demo-shop`.
3. Trỏ Frontend của cửa hàng mới với `NEXT_PUBLIC_TENANT_ID=happy-paws-hn` (hoặc gửi header `X-Tenant-Id: happy-paws-hn`).
