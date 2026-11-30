using PawPalace.Api.DTOs.Bookings;
using PawPalace.Api.DTOs.Orders;
using PawPalace.Api.DTOs.Pets;
using PawPalace.Api.DTOs.Products;
using PawPalace.Api.Entities.Shop;

namespace PawPalace.Api.Services;

public static class EntityMapper
{
    public static ProductDto ToDto(this Product entity) => new()
    {
        Id = entity.Id,
        Name = entity.Name,
        Slug = entity.Slug,
        Sku = entity.Sku,
        Category = entity.Category,
        PetTarget = entity.PetTarget,
        Price = entity.Price,
        OriginalPrice = entity.OriginalPrice,
        Stock = entity.Stock,
        ImageUrl = entity.ImageUrl,
        Gallery = entity.Gallery,
        ShortDescription = entity.ShortDescription,
        Description = entity.Description,
        Brand = entity.Brand,
        Rating = entity.Rating,
        ReviewCount = entity.ReviewCount,
        IsPublished = entity.IsPublished,
        IsFeatured = entity.IsFeatured,
        CreatedAt = entity.CreatedAt,
        UpdatedAt = entity.UpdatedAt,
        Variants = entity.Variants
            .OrderBy(v => v.Id)
            .Select(v => v.ToDto())
            .ToList()
    };

    public static ProductVariantDto ToDto(this ProductVariant entity) => new()
    {
        Id = entity.Id,
        Label = entity.Label,
        PriceAdjustment = entity.PriceAdjustment,
        Stock = entity.Stock
    };

    public static SpaServicePackageDto ToDto(this SpaServicePackage entity) => new()
    {
        Id = entity.Id,
        PetSpecies = entity.PetSpecies,
        Name = entity.Name,
        Tagline = entity.Tagline,
        DurationMinutes = entity.DurationMinutes,
        ImageUrl = entity.ImageUrl,
        Highlights = entity.Highlights,
        Popular = entity.Popular,
        Tiers = entity.Tiers.Select(t => new WeightPriceTierDto
        {
            Label = t.Label,
            MinKg = t.MinKg,
            MaxKg = t.MaxKg,
            Price = t.Price
        }).ToList()
    };

    public static HotelRoomTierDto ToDto(this HotelRoomTier entity) => new()
    {
        Id = entity.Id,
        Name = entity.Name,
        Subtitle = entity.Subtitle,
        PricePerNight = entity.PricePerNight,
        Dimensions = entity.Dimensions,
        MaxWeightKg = entity.MaxWeightKg,
        Badge = entity.Badge,
        ImageUrl = entity.ImageUrl,
        GalleryImages = entity.GalleryImages,
        GalleryCaptions = entity.GalleryCaptions,
        DescriptionDetail = entity.DescriptionDetail,
        DetailedAmenities = entity.DetailedAmenities.Select(a => new HotelDetailedAmenityDto
        {
            Icon = a.Icon,
            Title = a.Title,
            Detail = a.Detail
        }).ToList(),
        Features = entity.Features,
        Highlighted = entity.Highlighted
    };

    public static BookingDto ToDto(this Booking entity) => new()
    {
        Id = entity.Id,
        BookingCode = entity.BookingCode,
        Type = entity.Type,
        PetName = entity.PetName,
        PetSpecies = entity.PetSpecies,
        PetBreed = entity.PetBreed,
        PetWeightKg = entity.PetWeightKg,
        HealthNotes = entity.HealthNotes,
        ServiceId = entity.ServiceId,
        ServiceName = entity.ServiceName,
        AppointmentDate = entity.AppointmentDate,
        AppointmentTime = entity.AppointmentTime,
        CheckOutDate = entity.CheckOutDate,
        Nights = entity.Nights,
        EstimatedPrice = entity.EstimatedPrice,
        OwnerName = entity.OwnerName,
        OwnerPhone = entity.OwnerPhone,
        OwnerEmail = entity.OwnerEmail,
        Status = entity.Status,
        CreatedAt = entity.CreatedAt
    };

    public static OrderDto ToDto(this Order entity) => new()
    {
        Id = entity.Id,
        OrderCode = entity.OrderCode,
        CustomerName = entity.CustomerName,
        CustomerPhone = entity.CustomerPhone,
        ShippingAddress = entity.ShippingAddress,
        Note = entity.Note,
        PaymentMethod = entity.PaymentMethod,
        Subtotal = entity.Subtotal,
        ShippingFee = entity.ShippingFee,
        TotalAmount = entity.TotalAmount,
        Status = entity.Status,
        CreatedAt = entity.CreatedAt,
        Items = entity.Items.Select(i => i.ToDto()).ToList()
    };

    public static OrderItemDto ToDto(this OrderItem entity) => new()
    {
        ProductId = entity.ProductId,
        ProductName = entity.ProductName,
        ProductSlug = entity.ProductSlug,
        ImageUrl = entity.ImageUrl,
        VariantLabel = entity.VariantLabel,
        UnitPrice = entity.UnitPrice,
        Quantity = entity.Quantity
    };

    public static PetProfileDto ToDto(this PetProfile entity) => new()
    {
        Id = entity.Id,
        PetCode = entity.PetCode,
        Name = entity.Name,
        Species = entity.Species,
        Breed = entity.Breed,
        Gender = entity.Gender,
        BirthDate = entity.BirthDate,
        AgeText = entity.AgeText,
        WeightKg = entity.WeightKg,
        AvatarUrl = entity.AvatarUrl,
        OwnerName = entity.OwnerName,
        OwnerPhone = entity.OwnerPhone,
        OwnerEmail = entity.OwnerEmail,
        Allergies = entity.Allergies,
        Temperament = entity.Temperament,
        HealthNotes = entity.HealthNotes,
        VisitCount = entity.VisitCount,
        LastVisitDate = entity.LastVisitDate,
        CreatedAt = entity.CreatedAt,
        UpdatedAt = entity.UpdatedAt,
        VisitHistory = entity.VisitHistory
            .OrderByDescending(v => v.Date)
            .ThenByDescending(v => v.Id)
            .Select(v => v.ToDto())
            .ToList()
    };

    public static PetVisitLogDto ToDto(this PetVisitLog entity) => new()
    {
        Id = entity.Id,
        BookingCode = entity.BookingCode,
        Date = entity.Date,
        ServiceType = entity.ServiceType,
        ServiceName = entity.ServiceName,
        WeightKgAtVisit = entity.WeightKgAtVisit,
        StaffNote = entity.StaffNote,
        Status = entity.Status
    };
}
