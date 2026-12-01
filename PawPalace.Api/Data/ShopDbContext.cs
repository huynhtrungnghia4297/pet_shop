using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using PawPalace.Api.Entities;
using PawPalace.Api.Entities.Shop;
using PawPalace.Api.Services;

namespace PawPalace.Api.Data;

public class ShopDbContext : DbContext
{
    private static readonly JsonSerializerOptions JsonbSerializerOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull,
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.SnakeCaseLower) }
    };

    private readonly ITenantProvider? _tenantProvider;

    public ShopDbContext(
        DbContextOptions<ShopDbContext> options,
        ITenantProvider? tenantProvider = null)
        : base(options)
    {
        _tenantProvider = tenantProvider;
    }

    // Nhóm Cửa hàng
    public DbSet<Product> Products => Set<Product>();
    public DbSet<ProductVariant> ProductVariants => Set<ProductVariant>();
    public DbSet<Order> Orders => Set<Order>();
    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    // Nhóm Dịch vụ & Lưu trú
    public DbSet<SpaServicePackage> SpaServicePackages => Set<SpaServicePackage>();
    public DbSet<HotelRoomTier> HotelRoomTiers => Set<HotelRoomTier>();
    public DbSet<Booking> Bookings => Set<Booking>();

    // Nhóm CRM Thú cưng
    public DbSet<PetProfile> PetProfiles => Set<PetProfile>();
    public DbSet<PetVisitLog> PetVisitLogs => Set<PetVisitLog>();

    // Nhóm Quản trị & Thành viên
    public DbSet<AdminUser> AdminUsers => Set<AdminUser>();
    public DbSet<CustomerUser> CustomerUsers => Set<CustomerUser>();

    protected override void OnConfiguring(DbContextOptionsBuilder optionsBuilder)
    {
        if (!optionsBuilder.IsConfigured && _tenantProvider is not null)
        {
            var connectionString = _tenantProvider.GetConnectionString();
            optionsBuilder.UseNpgsql(connectionString);
        }

        base.OnConfiguring(optionsBuilder);
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        var productCategoryConverter = CreateSnakeCaseEnumConverter<ProductCategory>();
        var petTargetConverter = CreateSnakeCaseEnumConverter<PetTarget>();
        var petSpeciesConverter = CreateSnakeCaseEnumConverter<PetSpecies>();
        var bookingTypeConverter = CreateSnakeCaseEnumConverter<BookingType>();
        var bookingStatusConverter = CreateSnakeCaseEnumConverter<BookingStatus>();
        var orderStatusConverter = CreateSnakeCaseEnumConverter<OrderStatus>();
        var paymentMethodConverter = CreateSnakeCaseEnumConverter<PaymentMethod>();
        var petGenderConverter = CreateSnakeCaseEnumConverter<PetGender>();

        // 1. Products
        modelBuilder.Entity<Product>(entity =>
        {
            entity.ToTable("Products");
            entity.HasKey(p => p.Id);

            entity.Property(p => p.Id).HasMaxLength(64);
            entity.Property(p => p.Name).IsRequired().HasMaxLength(300);
            entity.Property(p => p.Slug).IsRequired().HasMaxLength(300);
            entity.Property(p => p.Sku).IsRequired().HasMaxLength(100);
            entity.Property(p => p.Category).HasConversion(productCategoryConverter).HasMaxLength(30);
            entity.Property(p => p.PetTarget).HasConversion(petTargetConverter).HasMaxLength(20);
            entity.Property(p => p.Price).HasColumnType("numeric(18,2)");
            entity.Property(p => p.OriginalPrice).HasColumnType("numeric(18,2)");
            entity.Property(p => p.ImageUrl).IsRequired().HasMaxLength(1000);
            entity.Property(p => p.ShortDescription).IsRequired().HasMaxLength(1000);
            entity.Property(p => p.Description).IsRequired();
            entity.Property(p => p.Brand).IsRequired().HasMaxLength(150);
            entity.Property(p => p.Rating).HasColumnType("numeric(3,2)");

            entity.Property(p => p.Gallery)
                .HasColumnType("jsonb")
                .HasConversion(CreateNullableJsonbConverter<List<string>>())
                .Metadata.SetValueComparer(CreateNullableJsonbComparer<List<string>>());

            entity.HasIndex(p => p.Slug).IsUnique();
            entity.HasIndex(p => p.Sku).IsUnique();
            entity.HasIndex(p => new { p.Category, p.PetTarget, p.IsPublished });
        });

        // 2. ProductVariants
        modelBuilder.Entity<ProductVariant>(entity =>
        {
            entity.ToTable("ProductVariants");
            entity.HasKey(v => v.Id);

            entity.Property(v => v.Id).HasMaxLength(64);
            entity.Property(v => v.ProductId).IsRequired().HasMaxLength(64);
            entity.Property(v => v.Label).IsRequired().HasMaxLength(200);
            entity.Property(v => v.PriceAdjustment).HasColumnType("numeric(18,2)");

            entity.HasOne(v => v.Product)
                .WithMany(p => p.Variants)
                .HasForeignKey(v => v.ProductId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        // 3. Orders
        modelBuilder.Entity<Order>(entity =>
        {
            entity.ToTable("Orders");
            entity.HasKey(o => o.Id);

            entity.Property(o => o.Id).HasMaxLength(64);
            entity.Property(o => o.OrderCode).IsRequired().HasMaxLength(50);
            entity.Property(o => o.CustomerName).IsRequired().HasMaxLength(200);
            entity.Property(o => o.CustomerPhone).IsRequired().HasMaxLength(30);
            entity.Property(o => o.ShippingAddress).IsRequired().HasMaxLength(500);
            entity.Property(o => o.Note).HasMaxLength(1000);
            entity.Property(o => o.PaymentMethod).HasConversion(paymentMethodConverter).HasMaxLength(30);
            entity.Property(o => o.Subtotal).HasColumnType("numeric(18,2)");
            entity.Property(o => o.ShippingFee).HasColumnType("numeric(18,2)");
            entity.Property(o => o.TotalAmount).HasColumnType("numeric(18,2)");
            entity.Property(o => o.Status).HasConversion(orderStatusConverter).HasMaxLength(30);

            entity.HasIndex(o => o.OrderCode).IsUnique();
            entity.HasIndex(o => o.Status);
            entity.HasIndex(o => o.CreatedAt);
        });

        // 4. OrderItems
        modelBuilder.Entity<OrderItem>(entity =>
        {
            entity.ToTable("OrderItems");
            entity.HasKey(i => i.Id);

            entity.Property(i => i.OrderId).IsRequired().HasMaxLength(64);
            entity.Property(i => i.ProductId).IsRequired().HasMaxLength(64);
            entity.Property(i => i.ProductName).IsRequired().HasMaxLength(300);
            entity.Property(i => i.ProductSlug).IsRequired().HasMaxLength(300);
            entity.Property(i => i.ImageUrl).IsRequired().HasMaxLength(1000);
            entity.Property(i => i.VariantLabel).IsRequired().HasMaxLength(200);
            entity.Property(i => i.UnitPrice).HasColumnType("numeric(18,2)");

            entity.HasOne(i => i.Order)
                .WithMany(o => o.Items)
                .HasForeignKey(i => i.OrderId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(i => i.Product)
                .WithMany()
                .HasForeignKey(i => i.ProductId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        // 5. SpaServicePackages
        modelBuilder.Entity<SpaServicePackage>(entity =>
        {
            entity.ToTable("SpaServicePackages");
            entity.HasKey(s => s.Id);

            entity.Property(s => s.Id).HasMaxLength(64);
            entity.Property(s => s.PetSpecies).HasConversion(petSpeciesConverter).HasMaxLength(20);
            entity.Property(s => s.Name).IsRequired().HasMaxLength(250);
            entity.Property(s => s.Tagline).IsRequired().HasMaxLength(500);
            entity.Property(s => s.ImageUrl).IsRequired().HasMaxLength(1000);

            entity.Property(s => s.Highlights)
                .HasColumnType("jsonb")
                .HasConversion(CreateJsonbConverter<List<string>>())
                .Metadata.SetValueComparer(CreateJsonbComparer<List<string>>());

            entity.Property(s => s.Tiers)
                .HasColumnType("jsonb")
                .HasConversion(CreateJsonbConverter<List<WeightPriceTier>>())
                .Metadata.SetValueComparer(CreateJsonbComparer<List<WeightPriceTier>>());

            entity.HasIndex(s => s.PetSpecies);
        });

        // 6. HotelRoomTiers
        modelBuilder.Entity<HotelRoomTier>(entity =>
        {
            entity.ToTable("HotelRoomTiers");
            entity.HasKey(h => h.Id);

            entity.Property(h => h.Id).HasMaxLength(64);
            entity.Property(h => h.Name).IsRequired().HasMaxLength(250);
            entity.Property(h => h.Subtitle).IsRequired().HasMaxLength(500);
            entity.Property(h => h.PricePerNight).HasColumnType("numeric(18,2)");
            entity.Property(h => h.Dimensions).IsRequired().HasMaxLength(100);
            entity.Property(h => h.MaxWeightKg).HasColumnType("numeric(6,2)");
            entity.Property(h => h.Badge).IsRequired().HasMaxLength(100);
            entity.Property(h => h.ImageUrl).IsRequired().HasMaxLength(1000);
            entity.Property(h => h.DescriptionDetail).IsRequired();

            entity.Property(h => h.GalleryImages)
                .HasColumnType("jsonb")
                .HasConversion(CreateJsonbConverter<List<string>>())
                .Metadata.SetValueComparer(CreateJsonbComparer<List<string>>());

            entity.Property(h => h.GalleryCaptions)
                .HasColumnType("jsonb")
                .HasConversion(CreateNullableJsonbConverter<List<string>>())
                .Metadata.SetValueComparer(CreateNullableJsonbComparer<List<string>>());

            entity.Property(h => h.DetailedAmenities)
                .HasColumnType("jsonb")
                .HasConversion(CreateJsonbConverter<List<HotelDetailedAmenity>>())
                .Metadata.SetValueComparer(CreateJsonbComparer<List<HotelDetailedAmenity>>());

            entity.Property(h => h.Features)
                .HasColumnType("jsonb")
                .HasConversion(CreateJsonbConverter<List<string>>())
                .Metadata.SetValueComparer(CreateJsonbComparer<List<string>>());
        });

        // 7. Bookings
        modelBuilder.Entity<Booking>(entity =>
        {
            entity.ToTable("Bookings");
            entity.HasKey(b => b.Id);

            entity.Property(b => b.Id).HasMaxLength(64);
            entity.Property(b => b.BookingCode).IsRequired().HasMaxLength(50);
            entity.Property(b => b.Type).HasConversion(bookingTypeConverter).HasMaxLength(20);
            entity.Property(b => b.PetName).IsRequired().HasMaxLength(150);
            entity.Property(b => b.PetSpecies).HasConversion(petSpeciesConverter).HasMaxLength(20);
            entity.Property(b => b.PetBreed).IsRequired().HasMaxLength(150);
            entity.Property(b => b.PetWeightKg).HasColumnType("numeric(6,2)");
            entity.Property(b => b.ServiceId).IsRequired().HasMaxLength(64);
            entity.Property(b => b.ServiceName).IsRequired().HasMaxLength(250);
            entity.Property(b => b.AppointmentTime).HasMaxLength(10);
            entity.Property(b => b.EstimatedPrice).HasColumnType("numeric(18,2)");
            entity.Property(b => b.OwnerName).IsRequired().HasMaxLength(200);
            entity.Property(b => b.OwnerPhone).IsRequired().HasMaxLength(30);
            entity.Property(b => b.OwnerEmail).HasMaxLength(255);
            entity.Property(b => b.Status).HasConversion(bookingStatusConverter).HasMaxLength(30);

            entity.HasIndex(b => b.BookingCode).IsUnique();
            entity.HasIndex(b => new { b.Type, b.Status });
            entity.HasIndex(b => b.AppointmentDate);
            entity.HasIndex(b => b.OwnerPhone);
        });

        // 8. PetProfiles
        modelBuilder.Entity<PetProfile>(entity =>
        {
            entity.ToTable("PetProfiles");
            entity.HasKey(p => p.Id);

            entity.Property(p => p.Id).HasMaxLength(64);
            entity.Property(p => p.PetCode).IsRequired().HasMaxLength(50);
            entity.Property(p => p.Name).IsRequired().HasMaxLength(150);
            entity.Property(p => p.Species).HasConversion(petSpeciesConverter).HasMaxLength(20);
            entity.Property(p => p.Breed).IsRequired().HasMaxLength(150);
            entity.Property(p => p.Gender).HasConversion(petGenderConverter).HasMaxLength(20);
            entity.Property(p => p.AgeText).IsRequired().HasMaxLength(100);
            entity.Property(p => p.WeightKg).HasColumnType("numeric(6,2)");
            entity.Property(p => p.AvatarUrl).IsRequired().HasMaxLength(1000);
            entity.Property(p => p.OwnerName).IsRequired().HasMaxLength(200);
            entity.Property(p => p.OwnerPhone).IsRequired().HasMaxLength(30);
            entity.Property(p => p.OwnerEmail).HasMaxLength(255);

            entity.HasIndex(p => p.PetCode).IsUnique();
            entity.HasIndex(p => new { p.OwnerPhone, p.Name });
        });

        // 9. PetVisitLogs
        modelBuilder.Entity<PetVisitLog>(entity =>
        {
            entity.ToTable("PetVisitLogs");
            entity.HasKey(v => v.Id);

            entity.Property(v => v.Id).HasMaxLength(64);
            entity.Property(v => v.PetProfileId).IsRequired().HasMaxLength(64);
            entity.Property(v => v.BookingCode).HasMaxLength(50);
            entity.Property(v => v.ServiceType).HasConversion(bookingTypeConverter).HasMaxLength(20);
            entity.Property(v => v.ServiceName).IsRequired().HasMaxLength(250);
            entity.Property(v => v.WeightKgAtVisit).HasColumnType("numeric(6,2)");
            entity.Property(v => v.StaffNote).IsRequired();
            entity.Property(v => v.Status).HasConversion(bookingStatusConverter).HasMaxLength(30);

            entity.HasOne(v => v.PetProfile)
                .WithMany(p => p.VisitHistory)
                .HasForeignKey(v => v.PetProfileId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasIndex(v => v.BookingCode);
        });

        // 10. AdminUsers
        modelBuilder.Entity<AdminUser>(entity =>
        {
            entity.ToTable("AdminUsers");
            entity.HasKey(a => a.Id);

            entity.Property(a => a.Username).IsRequired().HasMaxLength(100);
            entity.Property(a => a.Email).IsRequired().HasMaxLength(255);
            entity.Property(a => a.Phone).HasMaxLength(30);
            entity.Property(a => a.PasswordHash).IsRequired().HasMaxLength(500);
            entity.Property(a => a.FullName).IsRequired().HasMaxLength(200);
            entity.Property(a => a.Role).IsRequired().HasMaxLength(50);
            entity.Property(a => a.IsActive).HasDefaultValue(true);

            entity.HasIndex(a => a.Username).IsUnique();
            entity.HasIndex(a => a.Email).IsUnique();
            entity.HasIndex(a => a.Phone);
        });

        // 11. CustomerUsers (PawPalace Member Club)
        modelBuilder.Entity<CustomerUser>(entity =>
        {
            entity.ToTable("CustomerUsers");
            entity.HasKey(c => c.Id);

            entity.Property(c => c.Id).HasMaxLength(64);
            entity.Property(c => c.MemberCode).IsRequired().HasMaxLength(50);
            entity.Property(c => c.FullName).IsRequired().HasMaxLength(200);
            entity.Property(c => c.Phone).IsRequired().HasMaxLength(30);
            entity.Property(c => c.Email).HasMaxLength(255);
            entity.Property(c => c.PasswordHash).IsRequired().HasMaxLength(500);
            entity.Property(c => c.PetName).HasMaxLength(100);
            entity.Property(c => c.PetSpecies).HasConversion(petSpeciesConverter).HasMaxLength(20);
            entity.Property(c => c.Tier).IsRequired().HasMaxLength(30);
            entity.Property(c => c.IsActive).HasDefaultValue(true);

            entity.Property(c => c.PointHistory)
                .HasColumnType("jsonb")
                .HasConversion(CreateJsonbConverter<List<MemberPointHistoryItem>>())
                .Metadata.SetValueComparer(CreateJsonbComparer<List<MemberPointHistoryItem>>());

            entity.HasIndex(c => c.MemberCode).IsUnique();
            entity.HasIndex(c => c.Phone).IsUnique();
            entity.HasIndex(c => c.Email);
        });
    }

    private static ValueConverter<TEnum, string> CreateSnakeCaseEnumConverter<TEnum>()
        where TEnum : struct, Enum
    {
        return new ValueConverter<TEnum, string>(
            v => JsonNamingPolicy.SnakeCaseLower.ConvertName(v.ToString()),
            v => Enum.Parse<TEnum>(v.Replace("_", string.Empty), true));
    }

    private static ValueConverter<T, string> CreateJsonbConverter<T>() where T : new()
    {
        return new ValueConverter<T, string>(
            v => JsonSerializer.Serialize(v, JsonbSerializerOptions),
            v => string.IsNullOrWhiteSpace(v)
                ? new T()
                : JsonSerializer.Deserialize<T>(v, JsonbSerializerOptions) ?? new T());
    }

    private static ValueConverter<T?, string?> CreateNullableJsonbConverter<T>() where T : class
    {
        return new ValueConverter<T?, string?>(
            v => v == null ? null : JsonSerializer.Serialize(v, JsonbSerializerOptions),
            v => string.IsNullOrWhiteSpace(v)
                ? null
                : JsonSerializer.Deserialize<T>(v, JsonbSerializerOptions));
    }

    private static ValueComparer<T> CreateJsonbComparer<T>() where T : new()
    {
        return new ValueComparer<T>(
            (l, r) => JsonSerializer.Serialize(l, JsonbSerializerOptions) == JsonSerializer.Serialize(r, JsonbSerializerOptions),
            v => JsonSerializer.Serialize(v, JsonbSerializerOptions).GetHashCode(),
            v => JsonSerializer.Deserialize<T>(JsonSerializer.Serialize(v, JsonbSerializerOptions), JsonbSerializerOptions) ?? new T());
    }

    private static ValueComparer<T?> CreateNullableJsonbComparer<T>() where T : class
    {
        return new ValueComparer<T?>(
            (l, r) => JsonSerializer.Serialize(l, JsonbSerializerOptions) == JsonSerializer.Serialize(r, JsonbSerializerOptions),
            v => v == null ? 0 : JsonSerializer.Serialize(v, JsonbSerializerOptions).GetHashCode(),
            v => v == null
                ? null
                : JsonSerializer.Deserialize<T>(JsonSerializer.Serialize(v, JsonbSerializerOptions), JsonbSerializerOptions));
    }
}
