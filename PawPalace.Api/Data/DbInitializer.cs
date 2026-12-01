using System.Globalization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using PawPalace.Api.Entities;
using PawPalace.Api.Entities.Master;
using PawPalace.Api.Entities.Shop;

namespace PawPalace.Api.Data;

public static class DbInitializer
{
    public static async Task InitializeAsync(IServiceProvider serviceProvider)
    {
        using var scope = serviceProvider.CreateScope();
        var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>()
            .CreateLogger("DbInitializer");
        var configuration = scope.ServiceProvider.GetRequiredService<IConfiguration>();
        var masterDb = scope.ServiceProvider.GetRequiredService<MasterDbContext>();

        // 1. Migrate Master DB (pawpalace_master)
        logger.LogInformation("Đang kiểm tra và chạy migration cho MasterDbContext (pawpalace_master)...");
        await masterDb.Database.MigrateAsync();

        // 2. Đăng ký tenant mặc định 'demo-shop' trỏ tới database 'pawpalace_shop_demo'
        var defaultTenantKey = configuration["MultiTenancy:DefaultTenantKey"] ?? "demo-shop";
        var defaultShopName = configuration["MultiTenancy:DefaultShopName"] ?? "PawPalace Demo Shop";
        var defaultCustomDomain = configuration["MultiTenancy:DefaultCustomDomain"] ?? "demo.pawpalace.vn";
        var defaultShopConnection = configuration.GetConnectionString("DefaultShopConnection")
            ?? "Host=localhost;Port=5432;Database=pawpalace_shop_demo;Username=postgres;Password=pawpalace_secret";

        var demoTenant = await masterDb.Tenants
            .FirstOrDefaultAsync(t => t.TenantKey == defaultTenantKey);

        if (demoTenant is null)
        {
            demoTenant = new Tenant
            {
                Id = Guid.NewGuid(),
                TenantKey = defaultTenantKey,
                ShopName = defaultShopName,
                CustomDomain = defaultCustomDomain,
                ConnectionString = defaultShopConnection,
                IsActive = true,
                CreatedAt = DateTime.UtcNow
            };

            masterDb.Tenants.Add(demoTenant);
            await masterDb.SaveChangesAsync();
            logger.LogInformation("Đã đăng ký tenant mặc định '{TenantKey}' -> pawpalace_shop_demo.", defaultTenantKey);
        }

        // 3. Migrate tất cả các Shop DB đang hoạt động (tự động tạo DB pawpalace_shop_demo nếu chưa có)
        var activeTenants = await masterDb.Tenants
            .AsNoTracking()
            .Where(t => t.IsActive)
            .ToListAsync();

        foreach (var tenant in activeTenants)
        {
            logger.LogInformation("Đang chạy migration cho ShopDbContext của tenant '{TenantKey}'...", tenant.TenantKey);

            var shopOptions = new DbContextOptionsBuilder<ShopDbContext>()
                .UseNpgsql(tenant.ConnectionString)
                .Options;

            await using var shopDb = new ShopDbContext(shopOptions);
            await shopDb.Database.MigrateAsync();

            if (string.Equals(tenant.TenantKey, defaultTenantKey, StringComparison.OrdinalIgnoreCase))
            {
                await SeedDemoShopDataAsync(shopDb, logger);
            }
        }
    }

    private static async Task SeedDemoShopDataAsync(ShopDbContext db, ILogger logger)
    {
        if (!await db.Products.AnyAsync())
        {
            db.Products.AddRange(BuildSeedProducts());
            await db.SaveChangesAsync();
            logger.LogInformation("Đã nạp dữ liệu mẫu Products & ProductVariants (10 sản phẩm).");
        }

        if (!await db.SpaServicePackages.AnyAsync())
        {
            db.SpaServicePackages.AddRange(BuildSeedSpaServices());
            await db.SaveChangesAsync();
            logger.LogInformation("Đã nạp dữ liệu mẫu SpaServicePackages (8 gói dịch vụ).");
        }

        if (!await db.HotelRoomTiers.AnyAsync())
        {
            db.HotelRoomTiers.AddRange(BuildSeedHotelRooms());
            await db.SaveChangesAsync();
            logger.LogInformation("Đã nạp dữ liệu mẫu HotelRoomTiers (3 hạng phòng).");
        }

        if (!await db.Bookings.AnyAsync())
        {
            db.Bookings.AddRange(BuildSeedBookings());
            await db.SaveChangesAsync();
            logger.LogInformation("Đã nạp dữ liệu mẫu Bookings (4 lịch hẹn).");
        }

        if (!await db.Orders.AnyAsync())
        {
            db.Orders.AddRange(BuildSeedOrders());
            await db.SaveChangesAsync();
            logger.LogInformation("Đã nạp dữ liệu mẫu Orders & OrderItems (3 đơn hàng).");
        }

        if (!await db.PetProfiles.AnyAsync())
        {
            db.PetProfiles.AddRange(BuildSeedPetProfiles());
            await db.SaveChangesAsync();
            logger.LogInformation("Đã nạp dữ liệu mẫu PetProfiles & PetVisitLogs (6 hồ sơ thú cưng).");
        }

        if (!await db.AdminUsers.AnyAsync())
        {
            var hasher = new PasswordHasher<AdminUser>();
            var admin = new AdminUser
            {
                Id = Guid.NewGuid(),
                Username = "admin",
                Email = "admin@pawpalace.vn",
                Phone = "02838886868",
                FullName = "Quản trị viên PawPalace",
                Role = "SuperAdmin",
                IsActive = true,
                CreatedAt = DateTime.UtcNow,
                UpdatedAt = DateTime.UtcNow
            };
            admin.PasswordHash = hasher.HashPassword(admin, "Admin@123");

            db.AdminUsers.Add(admin);
            await db.SaveChangesAsync();
            logger.LogInformation("Đã tạo tài khoản quản trị mặc định (admin@pawpalace.vn / Admin@123).");
        }
        else
        {
            var defaultAdmin = await db.AdminUsers.FirstOrDefaultAsync(a => a.Username == "admin");
            if (defaultAdmin is not null && string.IsNullOrWhiteSpace(defaultAdmin.Phone))
            {
                defaultAdmin.Phone = "02838886868";
                defaultAdmin.UpdatedAt = DateTime.UtcNow;
                await db.SaveChangesAsync();
            }
        }

        if (!await db.CustomerUsers.AnyAsync())
        {
            var memberHasher = new PasswordHasher<CustomerUser>();
            var member = new CustomerUser
            {
                Id = "mem-seed-01",
                MemberCode = "PP-MEM-2026",
                FullName = "Nguyễn Trọng Nghĩa",
                Phone = "0901234567",
                Email = "nghia@pawpalace.vn",
                PetName = "Mochi",
                PetSpecies = PetSpecies.Dog,
                Points = 150,
                Tier = "Silver",
                DiscountPercent = 5,
                IsActive = true,
                JoinedAt = Utc("2026-10-15T09:00:00Z"),
                UpdatedAt = Utc("2026-11-20T14:30:00Z"),
                PointHistory =
                [
                    new MemberPointHistoryItem
                    {
                        Id = "ph-03",
                        Title = "Hoàn thành Combo Tắm Vệ Sinh Toàn Diện",
                        Description = "Tích điểm dịch vụ Spa cho bé Mochi",
                        PointsDelta = 30,
                        Category = "spa",
                        CreatedAt = Utc("2026-11-20T14:30:00Z")
                    },
                    new MemberPointHistoryItem
                    {
                        Id = "ph-02",
                        Title = "Mua Hạt Royal Canin Mini Adult 2kg",
                        Description = "Tích điểm đơn hàng cửa hàng PawPalace",
                        PointsDelta = 20,
                        Category = "shop",
                        CreatedAt = Utc("2026-11-08T10:15:00Z")
                    },
                    new MemberPointHistoryItem
                    {
                        Id = "ph-01",
                        Title = "Quà tặng chào mừng Thành viên mới",
                        Description = "Thưởng kích hoạt tài khoản PawPalace Club",
                        PointsDelta = 100,
                        Category = "bonus",
                        CreatedAt = Utc("2026-10-15T09:00:00Z")
                    }
                ]
            };
            member.PasswordHash = memberHasher.HashPassword(member, "pawpalace123");

            db.CustomerUsers.Add(member);
            await db.SaveChangesAsync();
            logger.LogInformation("Đã nạp dữ liệu mẫu CustomerUsers (1 thành viên).");
        }

        logger.LogInformation(
            "========================================================================\n" +
            "  [PawPalace API] TÀI KHOẢN QUẢN TRỊ MẶC ĐỊNH (/login -> /admin)\n" +
            "  • Username / Email / SĐT : admin | admin@pawpalace.vn | 02838886868\n" +
            "  • Mật khẩu               : Admin@123\n" +
            "  • Quyền                  : admin (SuperAdmin)\n" +
            "========================================================================");
    }

    private static DateTime Utc(string iso) =>
        DateTime.SpecifyKind(
            DateTime.Parse(iso, CultureInfo.InvariantCulture, DateTimeStyles.AdjustToUniversal),
            DateTimeKind.Utc);

    private static DateOnly Date(string yyyyMmDd) =>
        DateOnly.ParseExact(yyyyMmDd, "yyyy-MM-dd", CultureInfo.InvariantCulture);

    private static List<Product> BuildSeedProducts() =>
    [
        new Product
        {
            Id = "prod-01",
            Name = "Hạt Dinh Dưỡng Royal Canin Mini Adult Cho Chó Nhỏ",
            Slug = "hat-dinh-duong-royal-canin-mini-adult-cho-cho-nho",
            Sku = "PP-FOOD-001",
            Category = ProductCategory.Food,
            PetTarget = PetTarget.Dog,
            Price = 385000,
            OriginalPrice = 430000,
            Stock = 42,
            ImageUrl = "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=900&q=80",
            ShortDescription = "Công thức cân bằng năng lượng, bổ sung EPA-DHA giúp mượt lông và hỗ trợ tiêu hóa cho chó trưởng thành dưới 10kg.",
            Description = "Hạt Royal Canin Mini Adult được nghiên cứu riêng cho các giống chó nhỏ như Poodle, Pomeranian, Chihuahua và Corgi. Kích thước hạt vừa vặn giúp giảm mảng bám cao răng, tăng cường sức khỏe da lông nhờ phức hợp Omega-3 và L-Carnitine hỗ trợ duy trì vóc dáng chuẩn.",
            Brand = "Royal Canin",
            Rating = 4.9m,
            ReviewCount = 128,
            IsPublished = true,
            IsFeatured = true,
            CreatedAt = Utc("2026-10-12T08:30:00Z"),
            UpdatedAt = Utc("2026-11-20T09:00:00Z"),
            Variants =
            [
                new ProductVariant { Id = "v-01-a", ProductId = "prod-01", Label = "Túi 800g", PriceAdjustment = -165000, Stock = 18 },
                new ProductVariant { Id = "v-01-b", ProductId = "prod-01", Label = "Túi 2kg", PriceAdjustment = 0, Stock = 16 },
                new ProductVariant { Id = "v-01-c", ProductId = "prod-01", Label = "Túi 4kg", PriceAdjustment = 310000, Stock = 8 }
            ]
        },
        new Product
        {
            Id = "prod-02",
            Name = "Pate Cá Ngừ & Cá Hồi Nguyên Miếng PawFresh Cho Mèo",
            Slug = "pate-ca-ngu-ca-hoi-nguyen-mieng-pawfresh-cho-meo",
            Sku = "PP-FOOD-002",
            Category = ProductCategory.Food,
            PetTarget = PetTarget.Cat,
            Price = 165000,
            OriginalPrice = 195000,
            Stock = 64,
            ImageUrl = "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=900&q=80",
            ShortDescription = "Lốc 6 lon pate tươi không chất bảo quản, giàu Taurine bảo vệ thị lực và hệ tim mạch cho mèo mọi lứa tuổi.",
            Description = "Chế biến từ thịt cá ngừ đại dương và cá hồi Na Uy hấp cách thủy, giữ trọn độ ẩm tự nhiên giúp hạn chế sỏi thận ở mèo ít uống nước. Không ngũ cốc, không muối, phù hợp cả mèo kén ăn và mèo sau triệt sản.",
            Brand = "PawFresh Nutrition",
            Rating = 4.8m,
            ReviewCount = 94,
            IsPublished = true,
            IsFeatured = true,
            CreatedAt = Utc("2026-10-15T10:00:00Z"),
            UpdatedAt = Utc("2026-11-18T11:15:00Z"),
            Variants =
            [
                new ProductVariant { Id = "v-02-a", ProductId = "prod-02", Label = "Vị Cá Ngừ & Cá Hồi (Lốc 6 lon)", PriceAdjustment = 0, Stock = 34 },
                new ProductVariant { Id = "v-02-b", ProductId = "prod-02", Label = "Vị Gà Xé & Bí Đỏ (Lốc 6 lon)", PriceAdjustment = -10000, Stock = 30 }
            ]
        },
        new Product
        {
            Id = "prod-03",
            Name = "Sữa Tắm Thảo Mộc Hữu Cơ Yến Mạch & Hoa Cúc PawSpa",
            Slug = "sua-tam-thao-moc-huu-co-yen-mach-hoa-cuc-pawspa",
            Sku = "PP-GRM-001",
            Category = ProductCategory.Grooming,
            PetTarget = PetTarget.All,
            Price = 290000,
            OriginalPrice = 340000,
            Stock = 35,
            ImageUrl = "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=900&q=80",
            ShortDescription = "Độ pH 6.8 chuẩn da thú cưng, làm dịu kích ứng, khử mùi tự nhiên và lưu hương thảo mộc thư giãn đến 5 ngày.",
            Description = "Chiết xuất từ tinh chất yến mạch keo, hoa cúc La Mã và tinh dầu tràm trà nguyên chất, không chứa Sulfate hay Paraben. An toàn tuyệt đối cho chó mèo có làn da nhạy cảm, giúp lông bông tơi và dễ chải mượt ngay sau lần tắm đầu tiên.",
            Brand = "PawSpa Botanical",
            Rating = 4.9m,
            ReviewCount = 156,
            IsPublished = true,
            IsFeatured = true,
            CreatedAt = Utc("2026-10-18T14:20:00Z"),
            UpdatedAt = Utc("2026-11-21T08:00:00Z"),
            Variants =
            [
                new ProductVariant { Id = "v-03-a", ProductId = "prod-03", Label = "Hương Hoa Cúc 500ml", PriceAdjustment = 0, Stock = 20 },
                new ProductVariant { Id = "v-03-b", ProductId = "prod-03", Label = "Hương Bạc Hà Trà Xanh 500ml", PriceAdjustment = 0, Stock = 15 }
            ]
        },
        new Product
        {
            Id = "prod-04",
            Name = "Xịt Dưỡng Lông Bóng Mượt & Gỡ Rối Argan Silk",
            Slug = "xit-duong-long-bong-muot-go-roi-argan-silk",
            Sku = "PP-GRM-002",
            Category = ProductCategory.Grooming,
            PetTarget = PetTarget.All,
            Price = 225000,
            Stock = 28,
            ImageUrl = "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=900&q=80",
            ShortDescription = "Xịt dưỡng phun sương siêu mịn từ dầu Argan & Vitamin B5 giúp gỡ rối nhanh, hạn chế tĩnh điện cho chó mèo lông dài.",
            Description = "Lý tưởng cho Poodle, Bichon, Mèo Ba Tư và Anh Lông Dài. Công thức không bết dính, tạo lớp màng dưỡng ẩm nhẹ bảo vệ sợi lông khỏi bụi bẩn và tia UV mỗi khi ra ngoài dạo chơi.",
            Brand = "PawSpa Botanical",
            Rating = 4.7m,
            ReviewCount = 62,
            IsPublished = true,
            IsFeatured = false,
            CreatedAt = Utc("2026-10-20T09:00:00Z"),
            UpdatedAt = Utc("2026-11-19T10:30:00Z"),
            Variants =
            [
                new ProductVariant { Id = "v-04-a", ProductId = "prod-04", Label = "Chai 200ml - Hương Cotton", PriceAdjustment = 0, Stock = 18 },
                new ProductVariant { Id = "v-04-b", ProductId = "prod-04", Label = "Chai 350ml - Hương Trà Trắng", PriceAdjustment = 85000, Stock = 10 }
            ]
        },
        new Product
        {
            Id = "prod-05",
            Name = "Áo Hoodie Cotton Bạc Hà Thoáng Khí Cho Thú Cưng",
            Slug = "ao-hoodie-cotton-bac-ha-thoang-khi-cho-thu-cung",
            Sku = "PP-APP-001",
            Category = ProductCategory.Apparel,
            PetTarget = PetTarget.All,
            Price = 189000,
            OriginalPrice = 230000,
            Stock = 30,
            ImageUrl = "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=900&q=80",
            ShortDescription = "Chất liệu 100% cotton co giãn 4 chiều mềm mịn, thiết kế dáng ôm thoải mái giúp giữ ấm phòng điều hòa.",
            Description = "Áo hoodie thiết kế đường may tinh tế không cọ xát vùng nách, dễ dàng mặc vào tháo ra. Tông màu xanh bạc hà và xanh pastel thanh lịch giúp bé nổi bật khi dạo phố hay chụp ảnh kỷ niệm.",
            Brand = "PawStyle Studio",
            Rating = 4.8m,
            ReviewCount = 77,
            IsPublished = true,
            IsFeatured = true,
            CreatedAt = Utc("2026-10-25T11:45:00Z"),
            UpdatedAt = Utc("2026-11-22T07:20:00Z"),
            Variants =
            [
                new ProductVariant { Id = "v-05-a", ProductId = "prod-05", Label = "Size S (2 - 4kg)", PriceAdjustment = 0, Stock = 10 },
                new ProductVariant { Id = "v-05-b", ProductId = "prod-05", Label = "Size M (4 - 7kg)", PriceAdjustment = 15000, Stock = 12 },
                new ProductVariant { Id = "v-05-c", ProductId = "prod-05", Label = "Size L (7 - 12kg)", PriceAdjustment = 30000, Stock = 8 }
            ]
        },
        new Product
        {
            Id = "prod-06",
            Name = "Bộ Yếm Dắt Phản Quang Chống Giật AeroWalk Pro",
            Slug = "bo-yem-dat-phan-quang-chong-giat-aerowalk-pro",
            Sku = "PP-APP-002",
            Category = ProductCategory.Apparel,
            PetTarget = PetTarget.Dog,
            Price = 265000,
            OriginalPrice = 310000,
            Stock = 24,
            ImageUrl = "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=900&q=80",
            ShortDescription = "Lưới thoáng khí 3D phân bổ lực kéo đều lên ngực, tích hợp dải phản quang 360° an toàn khi dạo buổi tối.",
            Description = "Bộ yếm kèm dây dắt dài 1.5m với móc khóa hợp kim nhôm siêu nhẹ chịu lực tốt. Bảo vệ vùng cổ và khí quản của cún yêu ngay cả khi bé chạy nhảy phấn khích.",
            Brand = "AeroWalk",
            Rating = 4.9m,
            ReviewCount = 83,
            IsPublished = true,
            IsFeatured = false,
            CreatedAt = Utc("2026-10-28T13:10:00Z"),
            UpdatedAt = Utc("2026-11-20T15:40:00Z"),
            Variants =
            [
                new ProductVariant { Id = "v-06-a", ProductId = "prod-06", Label = "Size S - Xanh Ngọc", PriceAdjustment = 0, Stock = 9 },
                new ProductVariant { Id = "v-06-b", ProductId = "prod-06", Label = "Size M - Xanh Indigo", PriceAdjustment = 20000, Stock = 10 },
                new ProductVariant { Id = "v-06-c", ProductId = "prod-06", Label = "Size L - Xanh Indigo", PriceAdjustment = 40000, Stock = 5 }
            ]
        },
        new Product
        {
            Id = "prod-07",
            Name = "Trụ Cào Móng Cat Tree Mini Gỗ Sồi & Dây Thừng Sisal",
            Slug = "tru-cao-mong-cat-tree-mini-go-soi-day-thung-sisal",
            Sku = "PP-TOY-001",
            Category = ProductCategory.Toys,
            PetTarget = PetTarget.Cat,
            Price = 540000,
            OriginalPrice = 620000,
            Stock = 15,
            ImageUrl = "https://images.unsplash.com/photo-1545249390-6bdfa286032f?auto=format&fit=crop&w=900&q=80",
            ShortDescription = "Thiết kế tối giản chuẩn Bắc Âu với đệm nằm êm ái, dây thừng sisal tự nhiên giúp mèo giải tỏa năng lượng và bảo vệ sofa.",
            Description = "Khung gỗ sồi chắc chắn chịu tải lên đến 15kg, đệm lót tháo rời giặt máy tiện lợi. Đi kèm bóng treo lục lạc kích thích bản năng săn mồi của mèo nhà.",
            Brand = "NordicPaws",
            Rating = 4.9m,
            ReviewCount = 51,
            IsPublished = true,
            IsFeatured = true,
            CreatedAt = Utc("2026-11-02T09:15:00Z"),
            UpdatedAt = Utc("2026-11-21T16:00:00Z"),
            Variants =
            [
                new ProductVariant { Id = "v-07-a", ProductId = "prod-07", Label = "Mẫu 2 Tầng (Cao 65cm)", PriceAdjustment = 0, Stock = 9 },
                new ProductVariant { Id = "v-07-b", ProductId = "prod-07", Label = "Mẫu 3 Tầng (Cao 95cm)", PriceAdjustment = 220000, Stock = 6 }
            ]
        },
        new Product
        {
            Id = "prod-08",
            Name = "Bóng Tương Tác Nhả Thức Ăn Thông Minh IQ Ball",
            Slug = "bong-tuong-tac-nha-thuc-an-thong-minh-iq-ball",
            Sku = "PP-TOY-002",
            Category = ProductCategory.Toys,
            PetTarget = PetTarget.Dog,
            Price = 175000,
            Stock = 38,
            ImageUrl = "https://images.unsplash.com/photo-1535930891776-0c2dfb7fda1a?auto=format&fit=crop&w=900&q=80",
            ShortDescription = "Chất liệu cao su thực phẩm siêu bền, giúp giảm stress khi bé ở nhà một mình và hỗ trợ ăn chậm tiêu hóa tốt.",
            Description = "Chỉ cần cho hạt khô hoặc bánh thưởng vào bên trong, bé sẽ lăn bóng để lấy thức ăn qua khe điều chỉnh độ khó. Dễ dàng tháo đôi vệ sinh sạch sẽ sau mỗi lần chơi.",
            Brand = "SmartPet Play",
            Rating = 4.7m,
            ReviewCount = 45,
            IsPublished = true,
            IsFeatured = false,
            CreatedAt = Utc("2026-11-05T16:40:00Z"),
            UpdatedAt = Utc("2026-11-22T12:00:00Z"),
            Variants =
            [
                new ProductVariant { Id = "v-08-a", ProductId = "prod-08", Label = "Đường kính 7cm (Chó nhỏ)", PriceAdjustment = 0, Stock = 22 },
                new ProductVariant { Id = "v-08-b", ProductId = "prod-08", Label = "Đường kính 10cm (Chó vừa & lớn)", PriceAdjustment = 35000, Stock = 16 }
            ]
        },
        new Product
        {
            Id = "prod-09",
            Name = "Bánh Thưởng Canxi & Sữa Non Hỗ Trợ Xương Khớp NutriChew",
            Slug = "banh-thuong-canxi-sua-non-ho-tro-xuong-khop-nutrichew",
            Sku = "PP-FOOD-003",
            Category = ProductCategory.Food,
            PetTarget = PetTarget.Dog,
            Price = 145000,
            Stock = 50,
            ImageUrl = "https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80",
            ShortDescription = "Bánh thưởng huấn luyện bổ sung Canxi Nano, Glucosamine và lợi khuẩn Probiotic giúp răng chắc khỏe.",
            Description = "Hương vị sữa non thơm nhẹ tự nhiên, cấu trúc giòn xốp hỗ trợ làm sạch kẽ răng và giảm hôi miệng hiệu quả. Đóng hộp zip tiện lợi mang theo mỗi lần tập luyện cùng bé.",
            Brand = "PawFresh Nutrition",
            Rating = 4.8m,
            ReviewCount = 68,
            IsPublished = true,
            IsFeatured = true,
            CreatedAt = Utc("2026-11-09T08:00:00Z"),
            UpdatedAt = Utc("2026-11-23T09:10:00Z"),
            Variants =
            [
                new ProductVariant { Id = "v-09-a", ProductId = "prod-09", Label = "Hũ 180g - Vị Sữa Non", PriceAdjustment = 0, Stock = 30 },
                new ProductVariant { Id = "v-09-b", ProductId = "prod-09", Label = "Hũ 350g - Vị Sữa Non & Bạc Hà", PriceAdjustment = 95000, Stock = 20 }
            ]
        },
        new Product
        {
            Id = "prod-10",
            Name = "Bộ Bàn Chải & Kem Đánh Răng Enzyme Bạc Hà Cho Thú Cưng",
            Slug = "bo-ban-chai-kem-danh-rang-enzyme-bac-ha-cho-thu-cung",
            Sku = "PP-GRM-003",
            Category = ProductCategory.Grooming,
            PetTarget = PetTarget.All,
            Price = 195000,
            Stock = 19,
            ImageUrl = "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80",
            ShortDescription = "Công thức Enzyme sinh học nuốt được an toàn, loại bỏ mảng bám và giữ hơi thở thơm mát cho chó mèo.",
            Description = "Sản phẩm đang chuẩn bị mở bán đợt mới. Bộ sản phẩm gồm 1 tuýp kem đánh răng 90g, 1 bàn chải 2 đầu lông siêu mềm và 2 bàn chải xỏ ngón silicone.",
            Brand = "PawSpa Botanical",
            Rating = 4.8m,
            ReviewCount = 31,
            IsPublished = false,
            IsFeatured = false,
            CreatedAt = Utc("2026-11-20T10:00:00Z"),
            UpdatedAt = Utc("2026-11-24T09:00:00Z"),
            Variants =
            [
                new ProductVariant { Id = "v-10-a", ProductId = "prod-10", Label = "Bộ Tiêu Chuẩn 4 Món", PriceAdjustment = 0, Stock = 19 }
            ]
        }
    ];

    private static List<SpaServicePackage> BuildSeedSpaServices() =>
    [
        // DOG PACKAGES
        new SpaServicePackage
        {
            Id = "spa-dog-bath",
            PetSpecies = PetSpecies.Dog,
            Name = "Combo Tắm Vệ Sinh Toàn Diện",
            Tagline = "Làm sạch sâu 10 bước chuẩn Spa y khoa, dịu nhẹ với da nhạy cảm.",
            DurationMinutes = 60,
            ImageUrl = "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=900&q=80",
            Popular = true,
            Highlights =
            [
                "Kiểm tra da lông & gỡ rối trước khi tắm",
                "Tắm 2 lần sữa tắm thảo mộc hữu cơ + xả dưỡng mượt",
                "Vắt tuyến hôi, vệ sinh tai, cạo lông bàn chân & bụng",
                "Cắt mài móng tròn an toàn + sấy tạo phồng & xịt dưỡng"
            ],
            Tiers =
            [
                new WeightPriceTier { Label = "Dưới 5kg", MinKg = 0, MaxKg = 5, Price = 220000 },
                new WeightPriceTier { Label = "5 – 10kg", MinKg = 5, MaxKg = 10, Price = 290000 },
                new WeightPriceTier { Label = "10 – 20kg", MinKg = 10, MaxKg = 20, Price = 390000 },
                new WeightPriceTier { Label = "Trên 20kg", MinKg = 20, MaxKg = null, Price = 520000 }
            ]
        },
        new SpaServicePackage
        {
            Id = "spa-dog-grooming",
            PetSpecies = PetSpecies.Dog,
            Name = "Cắt Tỉa Lông Nghệ Thuật (Grooming)",
            Tagline = "Tạo kiểu thẩm mỹ theo chuẩn giống chó bởi Stylist có chứng chỉ quốc tế.",
            DurationMinutes = 110,
            ImageUrl = "https://images.unsplash.com/photo-1591769225440-811ad7d6eab3?auto=format&fit=crop&w=900&q=80",
            Popular = false,
            Highlights =
            [
                "Bao gồm trọn gói Combo Tắm Vệ Sinh Toàn Diện 10 bước",
                "Tư vấn tạo kiểu Teddy, Boo, Lion hoặc cắt gọn mùa hè",
                "Cắt tỉa hoàn toàn bằng kéo Nhật cao cấp, không gây kích ứng",
                "Tặng ảnh check-in studio mini sau khi hoàn thiện"
            ],
            Tiers =
            [
                new WeightPriceTier { Label = "Dưới 5kg", MinKg = 0, MaxKg = 5, Price = 420000 },
                new WeightPriceTier { Label = "5 – 10kg", MinKg = 5, MaxKg = 10, Price = 540000 },
                new WeightPriceTier { Label = "10 – 20kg", MinKg = 10, MaxKg = 20, Price = 690000 },
                new WeightPriceTier { Label = "Trên 20kg", MinKg = 20, MaxKg = null, Price = 880000 }
            ]
        },
        new SpaServicePackage
        {
            Id = "spa-dog-hygiene",
            PetSpecies = PetSpecies.Dog,
            Name = "Cắt Mài Móng & Vệ Sinh Tai",
            Tagline = "Chăm sóc nhanh gọn định kỳ giúp bé đi lại thoải mái và phòng viêm tai.",
            DurationMinutes = 25,
            ImageUrl = "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80",
            Popular = false,
            Highlights =
            [
                "Cắt móng đúng chuẩn an toàn không chạm tủy",
                "Mài tròn đầu móng giảm trầy xước sàn nhà và da chủ",
                "Nhổ lông tai nhẹ nhàng & lau dung dịch kháng khuẩn chuyên dụng",
                "Cạo gọn lông đệm chân giúp bám sàn tốt hơn"
            ],
            Tiers =
            [
                new WeightPriceTier { Label = "Dưới 5kg", MinKg = 0, MaxKg = 5, Price = 90000 },
                new WeightPriceTier { Label = "5 – 10kg", MinKg = 5, MaxKg = 10, Price = 110000 },
                new WeightPriceTier { Label = "10 – 20kg", MinKg = 10, MaxKg = 20, Price = 140000 },
                new WeightPriceTier { Label = "Trên 20kg", MinKg = 20, MaxKg = null, Price = 170000 }
            ]
        },
        new SpaServicePackage
        {
            Id = "spa-dog-herbal",
            PetSpecies = PetSpecies.Dog,
            Name = "Dưỡng Lông & Trị Liệu Thảo Dược",
            Tagline = "Sục Ozone kết hợp tinh chất thảo mộc phục hồi da khô, rụng lông và nấm nhẹ.",
            DurationMinutes = 75,
            ImageUrl = "https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=900&q=80",
            Popular = false,
            Highlights =
            [
                "Ngâm bồn sục khí Micro-Bubble Ozone diệt khuẩn tự nhiên",
                "Ủ mặt nạ bùn khoáng & tinh dầu Argan phục hồi nang lông",
                "Massage thư giãn giảm căng thẳng cho chó lớn tuổi",
                "Sấy ion âm khóa ẩm giúp lông mềm mượt vượt trội"
            ],
            Tiers =
            [
                new WeightPriceTier { Label = "Dưới 5kg", MinKg = 0, MaxKg = 5, Price = 340000 },
                new WeightPriceTier { Label = "5 – 10kg", MinKg = 5, MaxKg = 10, Price = 430000 },
                new WeightPriceTier { Label = "10 – 20kg", MinKg = 10, MaxKg = 20, Price = 560000 },
                new WeightPriceTier { Label = "Trên 20kg", MinKg = 20, MaxKg = null, Price = 710000 }
            ]
        },

        // CAT PACKAGES
        new SpaServicePackage
        {
            Id = "spa-cat-bath",
            PetSpecies = PetSpecies.Cat,
            Name = "Combo Tắm Vệ Sinh Toàn Diện",
            Tagline = "Không gian Spa tách biệt yên tĩnh 100% không tiếng chó sủa, giảm stress tối đa cho mèo.",
            DurationMinutes = 60,
            ImageUrl = "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=900&q=80",
            Popular = true,
            Highlights =
            [
                "Tắm tẩy dầu nhờn đuôi (stud tail) & làm sạch ố vàng tự nhiên",
                "Sử dụng sữa tắm hữu cơ không hương liệu gắt an toàn khi mèo liếm lông",
                "Cắt móng, vệ sinh mắt mũi tai bằng nước muối sinh lý & dung dịch chuyên biệt",
                "Lồng sấy tĩnh âm cao cấp kết hợp chải bông tơi giảm rụng lông"
            ],
            Tiers =
            [
                new WeightPriceTier { Label = "Dưới 5kg", MinKg = 0, MaxKg = 5, Price = 250000 },
                new WeightPriceTier { Label = "5 – 10kg", MinKg = 5, MaxKg = 10, Price = 330000 },
                new WeightPriceTier { Label = "10 – 20kg", MinKg = 10, MaxKg = 20, Price = 430000 },
                new WeightPriceTier { Label = "Trên 20kg", MinKg = 20, MaxKg = null, Price = 520000 }
            ]
        },
        new SpaServicePackage
        {
            Id = "spa-cat-grooming",
            PetSpecies = PetSpecies.Cat,
            Name = "Cắt Tỉa Lông Nghệ Thuật (Grooming)",
            Tagline = "Tạo dáng gọn gàng, giảm búi lông vón cục cho mèo Anh Lông Dài, Ba Tư, Ragdoll.",
            DurationMinutes = 95,
            ImageUrl = "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=900&q=80",
            Popular = false,
            Highlights =
            [
                "Bao gồm trọn gói Combo Tắm Vệ Sinh Toàn Diện dành cho mèo",
                "Cắt tạo kiểu sư tử (Lion Cut) hoặc tỉa gọn thoáng mát giữ đuôi bông",
                "Chuyên viên có kỹ thuật trấn an mèo nhát nước chuyên nghiệp",
                "Tặng súp thưởng dinh dưỡng sau buổi chăm sóc"
            ],
            Tiers =
            [
                new WeightPriceTier { Label = "Dưới 5kg", MinKg = 0, MaxKg = 5, Price = 450000 },
                new WeightPriceTier { Label = "5 – 10kg", MinKg = 5, MaxKg = 10, Price = 560000 },
                new WeightPriceTier { Label = "10 – 20kg", MinKg = 10, MaxKg = 20, Price = 690000 },
                new WeightPriceTier { Label = "Trên 20kg", MinKg = 20, MaxKg = null, Price = 820000 }
            ]
        },
        new SpaServicePackage
        {
            Id = "spa-cat-hygiene",
            PetSpecies = PetSpecies.Cat,
            Name = "Cắt Mài Móng & Vệ Sinh Tai",
            Tagline = "Vệ sinh nhẹ nhàng, xử lý ráy tai và cắt móng sắc nhọn nhanh chóng trong 20 phút.",
            DurationMinutes = 20,
            ImageUrl = "https://images.unsplash.com/photo-1519052537078-e6302a4968d4?auto=format&fit=crop&w=900&q=80",
            Popular = false,
            Highlights =
            [
                "Cắt móng gọn gàng bằng kềm chuyên dụng cho mèo",
                "Vệ sinh tai sâu nhẹ nhàng, kiểm tra dấu hiệu rận tai",
                "Lau ghèn mắt & làm sạch vùng cằm giảm mụn cằm mèo",
                "Cạo gọn lông lòng bàn chân chống trượt"
            ],
            Tiers =
            [
                new WeightPriceTier { Label = "Dưới 5kg", MinKg = 0, MaxKg = 5, Price = 95000 },
                new WeightPriceTier { Label = "5 – 10kg", MinKg = 5, MaxKg = 10, Price = 115000 },
                new WeightPriceTier { Label = "10 – 20kg", MinKg = 10, MaxKg = 20, Price = 145000 },
                new WeightPriceTier { Label = "Trên 20kg", MinKg = 20, MaxKg = null, Price = 175000 }
            ]
        },
        new SpaServicePackage
        {
            Id = "spa-cat-herbal",
            PetSpecies = PetSpecies.Cat,
            Name = "Dưỡng Lông & Trị Liệu Thảo Dược",
            Tagline = "Phục hồi lớp lông mềm như nhung, hỗ trợ kiểm soát nấm da & giảm rụng lông theo mùa.",
            DurationMinutes = 75,
            ImageUrl = "https://images.unsplash.com/photo-1533738363-b7f9aef128ce?auto=format&fit=crop&w=900&q=80",
            Popular = false,
            Highlights =
            [
                "Tắm dầu dưỡng hữu cơ kết hợp tinh chất hoa cúc & nha đam tươi",
                "Ủ kem dưỡng Keratin thực vật giúp giảm rụng lông đến 70%",
                "Chải bỏ lớp lông chết nhẹ nhàng bằng lược chuyên dụng",
                "Kiểm tra da dưới đèn Wood miễn phí phát hiện sớm nấm da"
            ],
            Tiers =
            [
                new WeightPriceTier { Label = "Dưới 5kg", MinKg = 0, MaxKg = 5, Price = 360000 },
                new WeightPriceTier { Label = "5 – 10kg", MinKg = 5, MaxKg = 10, Price = 450000 },
                new WeightPriceTier { Label = "10 – 20kg", MinKg = 10, MaxKg = 20, Price = 580000 },
                new WeightPriceTier { Label = "Trên 20kg", MinKg = 20, MaxKg = null, Price = 700000 }
            ]
        }
    ];

    private static List<HotelRoomTier> BuildSeedHotelRooms() =>
    [
        new HotelRoomTier
        {
            Id = "hotel-standard",
            Name = "Phòng Tiêu Chuẩn (Standard)",
            Subtitle = "Sạch sẽ, ấm cúng, đầy đủ tiện nghi nghỉ dưỡng hằng ngày.",
            PricePerNight = 220000,
            Dimensions = "1.0m × 1.0m × 1.2m",
            MaxWeightKg = 12,
            Badge = "Phổ biến",
            Highlighted = false,
            ImageUrl = "https://images.unsplash.com/photo-1601758124510-52d02ddb7cbd?auto=format&fit=crop&w=900&q=80",
            GalleryImages =
            [
                "https://images.unsplash.com/photo-1601758124510-52d02ddb7cbd?auto=format&fit=crop&w=1000&q=85",
                "https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=1000&q=85",
                "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=1000&q=85",
                "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1000&q=85"
            ],
            GalleryCaptions =
            [
                "Toàn cảnh khu phòng Standard sạch sẽ, thoáng sáng tự nhiên",
                "Góc đệm nằm êm ái và sàn kháng khuẩn an toàn cho bàn chân bé",
                "Khẩu phần hạt dinh dưỡng và bát ăn inox khử khuẩn từng bữa",
                "Khu vực yên tĩnh dành riêng cho các bé mèo nhạy cảm"
            ],
            DescriptionDetail = "Phòng Tiêu Chuẩn (Standard) được thiết kế tối ưu cho chó nhỏ và mèo lưu trú ngắn hoặc dài ngày. Không gian thoáng khí, lát gạch kháng khuẩn chống trượt và được khử trùng bằng tia UV-C mỗi ngày để bé luôn thoải mái như ở nhà.",
            DetailedAmenities =
            [
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Air, Title = "Điều hòa & Lọc khí HEPA", Detail = "Duy trì nhiệt độ ổn định 24–26°C, lọc bụi mịn và lông rụng 24/7." },
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Shield, Title = "Khử khuẩn UV-C hằng ngày", Detail = "Vệ sinh khay cát, sàn phòng và khử khuẩn không khí chuẩn y khoa." },
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Utensils, Title = "2 bữa ăn dinh dưỡng chuẩn", Detail = "Hạt nhập khẩu cao cấp hoặc chuẩn bị đúng thực đơn riêng ba mẹ gửi." },
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Heart, Title = "Cập nhật Zalo 2 lần/ngày", Detail = "Gửi ảnh & video báo cáo tình trạng ăn uống, vui chơi sáng và tối." }
            ],
            Features =
            [
                "Điều hòa 2 chiều ổn định 24–26°C và máy lọc không khí HEPA",
                "Khử khuẩn phòng bằng tia UV-C & dung dịch an toàn mỗi ngày",
                "2 bữa ăn hạt cao cấp hoặc theo khẩu phần chủ gửi",
                "Cập nhật ảnh & video hoạt động của bé 2 lần/ngày qua Zalo"
            ]
        },
        new HotelRoomTier
        {
            Id = "hotel-vip",
            Name = "Phòng VIP Suite",
            Subtitle = "Không gian rộng rãi ốp kính cường lực cao cấp, khu vui chơi riêng.",
            PricePerNight = 380000,
            Dimensions = "1.6m × 1.5m × 2.0m",
            MaxWeightKg = 25,
            Badge = "Được yêu thích",
            Highlighted = true,
            ImageUrl = "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=900&q=80",
            GalleryImages =
            [
                "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1000&q=85",
                "https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=1000&q=85",
                "https://images.unsplash.com/photo-1545249390-6bdfa286032f?auto=format&fit=crop&w=1000&q=85",
                "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=1000&q=85"
            ],
            GalleryCaptions =
            [
                "Không gian VIP Suite rộng gấp đôi, vách kính cường lực cách âm",
                "Giường nệm Memory Foam cao cấp hỗ trợ cột sống và khớp cho bé",
                "Trụ cào móng gỗ sồi & bộ đồ chơi giải tỏa năng lượng trong phòng",
                "Khu vực sân chơi riêng sạch khuẩn với nhân viên tương tác mỗi ngày"
            ],
            DescriptionDetail = "Phòng VIP Suite mang lại diện tích rộng gấp đôi hạng Standard với vách kính cường lực sang trọng giúp giảm tiếng ồn tối đa. Phù hợp cho các bé năng động, giống chó trung bình hoặc gia đình muốn gửi 2 bé ở chung gần gũi.",
            DetailedAmenities =
            [
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Bed, Title = "Giường nệm Memory Foam", Detail = "Đệm nằm êm ái bọc vải chống bám lông, giặt hấp tiệt trùng mỗi lượt." },
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Utensils, Title = "Thực đơn nâng cấp 3 bữa", Detail = "2 bữa hạt dinh dưỡng + 1 bữa pate tươi hoặc thịt gà/cá hồi hấp." },
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Trees, Title = "Sân chơi riêng 2 lượt/ngày", Detail = "30 phút/lượt vận động tự do cùng nhân viên chăm sóc thú cưng." },
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Air, Title = "Điều hòa & Khử mùi Ion âm", Detail = "Hệ thống cấp khí tươi liên tục giữ phòng luôn thơm mát dịu nhẹ." },
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Sparkles, Title = "Chải lông & Lau mắt hằng ngày", Detail = "Kiểm tra da lông, vệ sinh vùng mắt mũi nhẹ nhàng mỗi buổi sáng." }
            ],
            Features =
            [
                "Tất cả tiện ích hạng Standard + không gian rộng gấp đôi",
                "Giường nệm memory foam êm ái + trụ cào móng / đồ chơi riêng",
                "Thực đơn nâng cấp 2 bữa hạt + 1 bữa pate tươi / thịt hấp dinh dưỡng",
                "Dắt dạo sân chơi riêng 2 lượt/ngày (30 phút/lượt) cùng nhân viên chăm sóc"
            ]
        },
        new HotelRoomTier
        {
            Id = "hotel-camera-247",
            Name = "Phòng Camera Riêng 24/7",
            Subtitle = "Trải nghiệm nghỉ dưỡng 5 sao với Camera HD quan sát trực tiếp mọi lúc.",
            PricePerNight = 520000,
            Dimensions = "2.0m × 1.8m × 2.2m",
            MaxWeightKg = 40,
            Badge = "VIP 5 Sao",
            Highlighted = false,
            ImageUrl = "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=900&q=80",
            GalleryImages =
            [
                "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=1000&q=85",
                "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=1000&q=85",
                "https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=1000&q=85",
                "https://images.unsplash.com/photo-1535930891776-0c2dfb7fda1a?auto=format&fit=crop&w=1000&q=85"
            ],
            GalleryCaptions =
            [
                "Phòng Suite hạng nhất 2.0m × 1.8m sang trọng tích hợp Camera góc rộng 24/7",
                "Đặc quyền vệ sinh tai & cắt móng miễn phí khi lưu trú từ 3 đêm",
                "Góc quan sát Full HD rõ nét cả ngày lẫn đêm có đàm thoại 2 chiều",
                "Khu vực thư giãn và đồ chơi tương tác IQ dành riêng cho bé"
            ],
            DescriptionDetail = "Hạng phòng cao cấp nhất tại PawPalace với diện tích lên tới 3.6m² và tài khoản Camera Full HD góc rộng riêng biệt. Ba mẹ có thể mở điện thoại ngắm bé ăn ngủ mọi lúc, trò chuyện qua mic 2 chiều và hoàn toàn an tâm trong những chuyến đi dài.",
            DetailedAmenities =
            [
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Camera, Title = "Camera Full HD Riêng 24/7", Detail = "Cấp tài khoản riêng tư xem trực tuyến ngày & đêm, hỗ trợ đàm thoại 2 chiều." },
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Bed, Title = "Suite Siêu Rộng 3.6m²", Detail = "Phù hợp cả giống chó lớn đến 40kg hoặc 2–3 bé cùng gia đình." },
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Utensils, Title = "Thực đơn thiết kế riêng", Detail = "Bữa ăn chuẩn dinh dưỡng + máy lọc nước tuần hoàn thay mới liên tục." },
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Sparkles, Title = "Tặng gói Vệ sinh Tai & Móng", Detail = "Miễn phí hoàn toàn gói chăm sóc vệ sinh tai – cắt mài móng khi ở từ 3 đêm." },
                new HotelDetailedAmenity { Icon = HotelAmenityIconKey.Shield, Title = "Chăm sóc 1-1 ưu tiên", Detail = "Nhân viên trực kiểm tra sức khỏe, nhịp ăn uống và vận động mỗi 3 giờ." }
            ],
            Features =
            [
                "Tài khoản Camera Full HD riêng biệt xem trực tuyến 24/7 trên điện thoại",
                "Hỗ trợ đàm thoại 2 chiều để ba mẹ trò chuyện cùng bé từ xa",
                "Thực đơn dinh dưỡng thiết kế riêng + nước lọc tinh khiết thay mới liên tục",
                "Miễn phí gói vệ sinh tai – cắt móng khi lưu trú từ 3 đêm trở lên"
            ]
        }
    ];

    private static List<Booking> BuildSeedBookings() =>
    [
        new Booking
        {
            Id = "bk-01",
            BookingCode = "PP-SPA-2601",
            Type = BookingType.Spa,
            PetName = "Mochi",
            PetSpecies = PetSpecies.Dog,
            PetBreed = "Poodle Toy",
            PetWeightKg = 4.2m,
            HealthNotes = "Bé hơi nhạy cảm vùng tai, vui lòng dùng sữa tắm hoa cúc.",
            ServiceId = "spa-dog-grooming",
            ServiceName = "Cắt Tỉa Lông Nghệ Thuật (Grooming)",
            AppointmentDate = Date("2026-11-26"),
            AppointmentTime = "09:30",
            EstimatedPrice = 420000,
            OwnerName = "Nguyễn Minh Anh",
            OwnerPhone = "0912345678",
            OwnerEmail = "minhanh@gmail.com",
            Status = BookingStatus.Pending,
            CreatedAt = Utc("2026-11-24T14:20:00Z")
        },
        new Booking
        {
            Id = "bk-02",
            BookingCode = "PP-HTL-2602",
            Type = BookingType.Hotel,
            PetName = "Bơ",
            PetSpecies = PetSpecies.Cat,
            PetBreed = "Anh Lông Ngắn (ALN)",
            PetWeightKg = 5.5m,
            HealthNotes = "Bé ăn hạt không ngũ cốc, đã tiêm đủ 3 mũi vaccine.",
            ServiceId = "hotel-camera-247",
            ServiceName = "Phòng Camera Riêng 24/7",
            AppointmentDate = Date("2026-11-27"),
            CheckOutDate = Date("2026-11-30"),
            Nights = 3,
            EstimatedPrice = 1560000,
            OwnerName = "Trần Quốc Bảo",
            OwnerPhone = "0987654321",
            Status = BookingStatus.Confirmed,
            CreatedAt = Utc("2026-11-24T09:10:00Z")
        },
        new Booking
        {
            Id = "bk-03",
            BookingCode = "PP-SPA-2603",
            Type = BookingType.Spa,
            PetName = "Cà Phê",
            PetSpecies = PetSpecies.Dog,
            PetBreed = "Corgi Pembroke",
            PetWeightKg = 11.5m,
            HealthNotes = "Rụng lông nhiều, cần chải kỹ lớp lông lót.",
            ServiceId = "spa-dog-herbal",
            ServiceName = "Dưỡng Lông & Trị Liệu Thảo Dược",
            AppointmentDate = Date("2026-11-25"),
            AppointmentTime = "14:00",
            EstimatedPrice = 560000,
            OwnerName = "Lê Thảo Vy",
            OwnerPhone = "0903456789",
            Status = BookingStatus.InProgress,
            CreatedAt = Utc("2026-11-23T17:45:00Z")
        },
        new Booking
        {
            Id = "bk-04",
            BookingCode = "PP-HTL-2604",
            Type = BookingType.Hotel,
            PetName = "Bông",
            PetSpecies = PetSpecies.Dog,
            PetBreed = "Bichon Frise",
            PetWeightKg = 6.0m,
            ServiceId = "hotel-vip",
            ServiceName = "Phòng VIP Suite",
            AppointmentDate = Date("2026-11-20"),
            CheckOutDate = Date("2026-11-23"),
            Nights = 3,
            EstimatedPrice = 1140000,
            OwnerName = "Phạm Hoàng Nam",
            OwnerPhone = "0938112233",
            Status = BookingStatus.Completed,
            CreatedAt = Utc("2026-11-18T11:00:00Z")
        }
    ];

    private static List<Order> BuildSeedOrders() =>
    [
        new Order
        {
            Id = "ord-01",
            OrderCode = "PP-ORD-8821",
            CustomerName = "Đỗ Ngọc Hân",
            CustomerPhone = "0909887766",
            ShippingAddress = "128 Nguyễn Thị Minh Khai, Quận 3, TP. Hồ Chí Minh",
            Note = "Giao giờ hành chính, gọi trước 15 phút.",
            PaymentMethod = PaymentMethod.QrTransfer,
            Subtotal = 1060000,
            ShippingFee = 0,
            TotalAmount = 1060000,
            Status = OrderStatus.Pending,
            CreatedAt = Utc("2026-11-24T16:30:00Z"),
            Items =
            [
                new OrderItem
                {
                    OrderId = "ord-01",
                    ProductId = "prod-01",
                    ProductName = "Hạt Dinh Dưỡng Royal Canin Mini Adult Cho Chó Nhỏ",
                    ProductSlug = "hat-dinh-duong-royal-canin-mini-adult-cho-cho-nho",
                    ImageUrl = "https://images.unsplash.com/photo-1589924691995-400dc9ecc119?auto=format&fit=crop&w=900&q=80",
                    VariantLabel = "Túi 2kg",
                    UnitPrice = 385000,
                    Quantity = 2
                },
                new OrderItem
                {
                    OrderId = "ord-01",
                    ProductId = "prod-03",
                    ProductName = "Sữa Tắm Thảo Mộc Hữu Cơ Yến Mạch & Hoa Cúc PawSpa",
                    ProductSlug = "sua-tam-thao-moc-huu-co-yen-mach-hoa-cuc-pawspa",
                    ImageUrl = "https://images.unsplash.com/photo-1516734212186-a967f81ad0d7?auto=format&fit=crop&w=900&q=80",
                    VariantLabel = "Hương Hoa Cúc 500ml",
                    UnitPrice = 290000,
                    Quantity = 1
                }
            ]
        },
        new Order
        {
            Id = "ord-02",
            OrderCode = "PP-ORD-8820",
            CustomerName = "Vũ Gia Huy",
            CustomerPhone = "0977223344",
            ShippingAddress = "45 Phan Xích Long, Quận Phú Nhuận, TP. Hồ Chí Minh",
            PaymentMethod = PaymentMethod.Cod,
            Subtotal = 540000,
            ShippingFee = 0,
            TotalAmount = 540000,
            Status = OrderStatus.Shipping,
            CreatedAt = Utc("2026-11-23T11:15:00Z"),
            Items =
            [
                new OrderItem
                {
                    OrderId = "ord-02",
                    ProductId = "prod-07",
                    ProductName = "Trụ Cào Móng Cat Tree Mini Gỗ Sồi & Dây Thừng Sisal",
                    ProductSlug = "tru-cao-mong-cat-tree-mini-go-soi-day-thung-sisal",
                    ImageUrl = "https://images.unsplash.com/photo-1545249390-6bdfa286032f?auto=format&fit=crop&w=900&q=80",
                    VariantLabel = "Mẫu 2 Tầng (Cao 65cm)",
                    UnitPrice = 540000,
                    Quantity = 1
                }
            ]
        },
        new Order
        {
            Id = "ord-03",
            OrderCode = "PP-ORD-8819",
            CustomerName = "Hoàng Lan Chi",
            CustomerPhone = "0918445566",
            ShippingAddress = "202 Trần Duy Hưng, Quận Cầu Giấy, Hà Nội",
            PaymentMethod = PaymentMethod.QrTransfer,
            Subtotal = 534000,
            ShippingFee = 0,
            TotalAmount = 534000,
            Status = OrderStatus.Completed,
            CreatedAt = Utc("2026-11-21T08:40:00Z"),
            Items =
            [
                new OrderItem
                {
                    OrderId = "ord-03",
                    ProductId = "prod-02",
                    ProductName = "Pate Cá Ngừ & Cá Hồi Nguyên Miếng PawFresh Cho Mèo",
                    ProductSlug = "pate-ca-ngu-ca-hoi-nguyen-mieng-pawfresh-cho-meo",
                    ImageUrl = "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=900&q=80",
                    VariantLabel = "Vị Cá Ngừ & Cá Hồi (Lốc 6 lon)",
                    UnitPrice = 165000,
                    Quantity = 2
                },
                new OrderItem
                {
                    OrderId = "ord-03",
                    ProductId = "prod-05",
                    ProductName = "Áo Hoodie Cotton Bạc Hà Thoáng Khí Cho Thú Cưng",
                    ProductSlug = "ao-hoodie-cotton-bac-ha-thoang-khi-cho-thu-cung",
                    ImageUrl = "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=900&q=80",
                    VariantLabel = "Size M (4 - 7kg)",
                    UnitPrice = 204000,
                    Quantity = 1
                }
            ]
        }
    ];

    private static List<PetProfile> BuildSeedPetProfiles() =>
    [
        new PetProfile
        {
            Id = "pet-01",
            PetCode = "PP-PET-001",
            Name = "Mochi",
            Species = PetSpecies.Dog,
            Breed = "Poodle Toy",
            Gender = PetGender.Female,
            BirthDate = Date("2024-03-12"),
            AgeText = "2 tuổi 8 tháng",
            WeightKg = 4.2m,
            AvatarUrl = "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=400&q=80",
            OwnerName = "Nguyễn Minh Anh",
            OwnerPhone = "0912345678",
            OwnerEmail = "minhanh@gmail.com",
            Allergies = "Dị ứng sữa tắm hương liệu nồng",
            Temperament = "Hiền lành, hơi nhạy cảm khi vệ sinh tai",
            HealthNotes = "Da vùng tai hơi mỏng, ưu tiên dùng sữa tắm hoa cúc hữu cơ PawSpa pH 6.8 và sấy gió ấm mức nhẹ.",
            VisitCount = 4,
            LastVisitDate = Date("2026-11-26"),
            CreatedAt = Utc("2026-08-25T09:00:00Z"),
            UpdatedAt = Utc("2026-11-24T14:20:00Z"),
            VisitHistory =
            [
                new PetVisitLog { Id = "vl-01-4", PetProfileId = "pet-01", BookingCode = "PP-SPA-2601", Date = Date("2026-11-26"), ServiceType = BookingType.Spa, ServiceName = "Cắt Tỉa Lông Nghệ Thuật (Grooming)", WeightKgAtVisit = 4.2m, StaffNote = "Lịch hẹn sắp tới: Cắt form Teddy gọn mặt, dùng sữa tắm hoa cúc không hương liệu.", Status = BookingStatus.Pending },
                new PetVisitLog { Id = "vl-01-3", PetProfileId = "pet-01", BookingCode = "PP-SPA-2512", Date = Date("2026-10-28"), ServiceType = BookingType.Spa, ServiceName = "Combo Tắm Vệ Sinh Toàn Diện", WeightKgAtVisit = 4.1m, StaffNote = "Bé ngoan, lông bông mượt. Đã vệ sinh tai nhẹ nhàng và mài móng tròn.", Status = BookingStatus.Completed },
                new PetVisitLog { Id = "vl-01-2", PetProfileId = "pet-01", BookingCode = "PP-SPA-2409", Date = Date("2026-09-30"), ServiceType = BookingType.Spa, ServiceName = "Cắt Tỉa Lông Nghệ Thuật (Grooming)", WeightKgAtVisit = 4.0m, StaffNote = "Tỉa kiểu Teddy tròn, da khỏe, không còn dấu hiệu đỏ nhẹ ở tai.", Status = BookingStatus.Completed },
                new PetVisitLog { Id = "vl-01-1", PetProfileId = "pet-01", BookingCode = "PP-SPA-2305", Date = Date("2026-08-25"), ServiceType = BookingType.Spa, ServiceName = "Combo Tắm Vệ Sinh Toàn Diện", WeightKgAtVisit = 3.9m, StaffNote = "Lần đầu tới Spa, hơi bỡ ngỡ 5 phút đầu sau đó rất hợp tác.", Status = BookingStatus.Completed }
            ]
        },
        new PetProfile
        {
            Id = "pet-02",
            PetCode = "PP-PET-002",
            Name = "Bơ",
            Species = PetSpecies.Cat,
            Breed = "Anh Lông Ngắn (ALN)",
            Gender = PetGender.Male,
            BirthDate = Date("2023-11-05"),
            AgeText = "3 tuổi",
            WeightKg = 5.5m,
            AvatarUrl = "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=400&q=80",
            OwnerName = "Trần Quốc Bảo",
            OwnerPhone = "0987654321",
            Allergies = "Dị ứng ngũ cốc (chỉ ăn hạt Grain-free)",
            Temperament = "Nhát tiếng máy sấy lớn, thích phòng yên tĩnh",
            HealthNotes = "Đã tiêm đủ 3 mũi vaccine + triệt sản. Cần dùng lồng sấy tĩnh âm và cho ăn khẩu phần riêng.",
            VisitCount = 3,
            LastVisitDate = Date("2026-11-27"),
            CreatedAt = Utc("2026-09-02T10:00:00Z"),
            UpdatedAt = Utc("2026-11-24T09:10:00Z"),
            VisitHistory =
            [
                new PetVisitLog { Id = "vl-02-3", PetProfileId = "pet-02", BookingCode = "PP-HTL-2602", Date = Date("2026-11-27"), ServiceType = BookingType.Hotel, ServiceName = "Phòng Camera Riêng 24/7", WeightKgAtVisit = 5.5m, StaffNote = "Lưu trú 3 đêm (27/11 – 30/11). Đã chuẩn bị phòng khu mèo tách biệt và pate cá hồi.", Status = BookingStatus.Confirmed },
                new PetVisitLog { Id = "vl-02-2", PetProfileId = "pet-02", BookingCode = "PP-SPA-2488", Date = Date("2026-10-12"), ServiceType = BookingType.Spa, ServiceName = "Combo Tắm Vệ Sinh Toàn Diện", WeightKgAtVisit = 5.4m, StaffNote = "Tắm tẩy dầu đuôi, sấy bằng lồng tĩnh âm nên bé nằm ngủ rất ngoan.", Status = BookingStatus.Completed },
                new PetVisitLog { Id = "vl-02-1", PetProfileId = "pet-02", BookingCode = "PP-HTL-2390", Date = Date("2026-09-02"), ServiceType = BookingType.Hotel, ServiceName = "Phòng VIP Suite", WeightKgAtVisit = 5.3m, StaffNote = "Ăn uống tốt, đi vệ sinh đúng khay, không có biểu hiện stress.", Status = BookingStatus.Completed }
            ]
        },
        new PetProfile
        {
            Id = "pet-03",
            PetCode = "PP-PET-003",
            Name = "Cà Phê",
            Species = PetSpecies.Dog,
            Breed = "Corgi Pembroke",
            Gender = PetGender.Male,
            BirthDate = Date("2023-06-20"),
            AgeText = "3 tuổi 5 tháng",
            WeightKg = 11.5m,
            AvatarUrl = "https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=400&q=80",
            OwnerName = "Lê Thảo Vy",
            OwnerPhone = "0903456789",
            Allergies = "Không ghi nhận dị ứng",
            Temperament = "Thân thiện, cực kỳ năng động, thích được massage",
            HealthNotes = "Lông lót dày, rụng nhiều theo mùa. Đang duy trì liệu trình tắm sục Ozone + ủ dưỡng lông 3 tuần/lần.",
            VisitCount = 5,
            LastVisitDate = Date("2026-11-25"),
            CreatedAt = Utc("2026-07-10T08:30:00Z"),
            UpdatedAt = Utc("2026-11-25T14:00:00Z"),
            VisitHistory =
            [
                new PetVisitLog { Id = "vl-03-5", PetProfileId = "pet-03", BookingCode = "PP-SPA-2603", Date = Date("2026-11-25"), ServiceType = BookingType.Spa, ServiceName = "Dưỡng Lông & Trị Liệu Thảo Dược", WeightKgAtVisit = 11.5m, StaffNote = "Đang thực hiện ngâm bồn sục Ozone và chải bỏ lớp lông chết vùng mông & cổ.", Status = BookingStatus.InProgress },
                new PetVisitLog { Id = "vl-03-4", PetProfileId = "pet-03", BookingCode = "PP-SPA-2520", Date = Date("2026-11-04"), ServiceType = BookingType.Spa, ServiceName = "Dưỡng Lông & Trị Liệu Thảo Dược", WeightKgAtVisit = 11.6m, StaffNote = "Lông giảm rụng khoảng 60% so với tháng trước, da sạch gàu.", Status = BookingStatus.Completed },
                new PetVisitLog { Id = "vl-03-3", PetProfileId = "pet-03", BookingCode = "PP-SPA-2410", Date = Date("2026-10-14"), ServiceType = BookingType.Spa, ServiceName = "Combo Tắm Vệ Sinh Toàn Diện", WeightKgAtVisit = 11.8m, StaffNote = "Cạo gọn lông bàn chân chống trượt và tỉa dáng mông trái tim.", Status = BookingStatus.Completed }
            ]
        },
        new PetProfile
        {
            Id = "pet-04",
            PetCode = "PP-PET-004",
            Name = "Bông",
            Species = PetSpecies.Dog,
            Breed = "Bichon Frise",
            Gender = PetGender.Female,
            BirthDate = Date("2024-09-01"),
            AgeText = "2 tuổi 2 tháng",
            WeightKg = 6.0m,
            AvatarUrl = "https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=400&q=80",
            OwnerName = "Phạm Hoàng Nam",
            OwnerPhone = "0938112233",
            Temperament = "Dễ gần, quấn người, thích chơi bóng ở sân chơi",
            HealthNotes = "Lông trắng dễ ố vùng khóe mắt, cần lau dung dịch làm sạch mắt dịu nhẹ mỗi sáng khi lưu trú.",
            VisitCount = 2,
            LastVisitDate = Date("2026-11-20"),
            CreatedAt = Utc("2026-10-19T11:00:00Z"),
            UpdatedAt = Utc("2026-11-23T10:00:00Z"),
            VisitHistory =
            [
                new PetVisitLog { Id = "vl-04-2", PetProfileId = "pet-04", BookingCode = "PP-HTL-2604", Date = Date("2026-11-20"), ServiceType = BookingType.Hotel, ServiceName = "Phòng VIP Suite", WeightKgAtVisit = 6.0m, StaffNote = "Hoàn thành lưu trú 3 đêm. Bé ăn hết khẩu phần, lông trắng sạch không vón rối.", Status = BookingStatus.Completed },
                new PetVisitLog { Id = "vl-04-1", PetProfileId = "pet-04", BookingCode = "PP-SPA-2460", Date = Date("2026-10-19"), ServiceType = BookingType.Spa, ServiceName = "Cắt Tỉa Lông Nghệ Thuật (Grooming)", WeightKgAtVisit = 5.9m, StaffNote = "Tạo kiểu đầu tròn đặc trưng Bichon, dùng dầu gội dưỡng trắng.", Status = BookingStatus.Completed }
            ]
        },
        new PetProfile
        {
            Id = "pet-05",
            PetCode = "PP-PET-005",
            Name = "Kuro",
            Species = PetSpecies.Cat,
            Breed = "Scottish Fold (Tai Cụp)",
            Gender = PetGender.Male,
            BirthDate = Date("2024-01-18"),
            AgeText = "2 tuổi 10 tháng",
            WeightKg = 4.8m,
            AvatarUrl = "https://images.unsplash.com/photo-1519052537078-e6302a4968d4?auto=format&fit=crop&w=400&q=80",
            OwnerName = "Đỗ Ngọc Hân",
            OwnerPhone = "0909887766",
            Allergies = "Dị ứng tinh dầu cam chanh & sả",
            Temperament = "Điềm tĩnh, hơi cảnh giác khi cắt móng chân sau",
            HealthNotes = "Giống tai cụp cần vệ sinh ráy tai định kỳ 2 tuần/lần để phòng viêm tai ngoài.",
            VisitCount = 3,
            LastVisitDate = Date("2026-11-16"),
            CreatedAt = Utc("2026-09-12T15:00:00Z"),
            UpdatedAt = Utc("2026-11-16T16:30:00Z"),
            VisitHistory =
            [
                new PetVisitLog { Id = "vl-05-3", PetProfileId = "pet-05", BookingCode = "PP-SPA-2571", Date = Date("2026-11-16"), ServiceType = BookingType.Spa, ServiceName = "Cắt Mài Móng & Vệ Sinh Tai", WeightKgAtVisit = 4.8m, StaffNote = "Vệ sinh tai sạch, tai khô thoáng không có dấu hiệu rận tai.", Status = BookingStatus.Completed },
                new PetVisitLog { Id = "vl-05-2", PetProfileId = "pet-05", BookingCode = "PP-SPA-2492", Date = Date("2026-10-22"), ServiceType = BookingType.Spa, ServiceName = "Dưỡng Lông & Trị Liệu Thảo Dược", WeightKgAtVisit = 4.7m, StaffNote = "Ủ Keratin thực vật giúp giảm búi lông hiệu quả.", Status = BookingStatus.Completed }
            ]
        },
        new PetProfile
        {
            Id = "pet-06",
            PetCode = "PP-PET-006",
            Name = "Lulu",
            Species = PetSpecies.Dog,
            Breed = "Pomeranian (Phốc Sóc)",
            Gender = PetGender.Female,
            BirthDate = Date("2025-05-10"),
            AgeText = "1 tuổi 6 tháng",
            WeightKg = 3.1m,
            AvatarUrl = "https://images.unsplash.com/photo-1601758228041-f3b2795255f1?auto=format&fit=crop&w=400&q=80",
            OwnerName = "Hoàng Lan Chi",
            OwnerPhone = "0918445566",
            Temperament = "Nhát máy sấy & người lạ, cần trò chuyện nhẹ trước khi tắm",
            HealthNotes = "Lông 2 lớp dày, tuyệt đối không cạo sát da (chỉ tỉa tạo dáng Boo bằng kéo).",
            VisitCount = 1,
            LastVisitDate = Date("2026-11-18"),
            CreatedAt = Utc("2026-11-18T10:20:00Z"),
            UpdatedAt = Utc("2026-11-18T11:45:00Z"),
            VisitHistory =
            [
                new PetVisitLog { Id = "vl-06-1", PetProfileId = "pet-06", BookingCode = "PP-SPA-2585", Date = Date("2026-11-18"), ServiceType = BookingType.Spa, ServiceName = "Combo Tắm Vệ Sinh Toàn Diện", WeightKgAtVisit = 3.1m, StaffNote = "Lần đầu đến PawPalace. Dùng chế độ sấy siêu êm, bé thích thú sau 10 phút làm quen.", Status = BookingStatus.Completed }
            ]
        }
    ];
}
