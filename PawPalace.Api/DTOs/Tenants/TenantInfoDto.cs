namespace PawPalace.Api.DTOs.Tenants;

public class TenantInfoDto
{
    public Guid Id { get; set; }
    public string TenantKey { get; set; } = string.Empty;
    public string ShopName { get; set; } = string.Empty;
    public string? CustomDomain { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class TenantDatabaseSummaryDto
{
    public TenantInfoDto Tenant { get; set; } = null!;
    public int ProductCount { get; set; }
    public int ProductVariantCount { get; set; }
    public int SpaServiceCount { get; set; }
    public int HotelRoomCount { get; set; }
    public int BookingCount { get; set; }
    public int OrderCount { get; set; }
    public int OrderItemCount { get; set; }
    public int PetProfileCount { get; set; }
    public int PetVisitLogCount { get; set; }
    public int AdminUserCount { get; set; }
}
