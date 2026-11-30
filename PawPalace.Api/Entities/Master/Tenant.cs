namespace PawPalace.Api.Entities.Master;

public class Tenant
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string TenantKey { get; set; } = string.Empty;
    public string ShopName { get; set; } = string.Empty;
    public string? CustomDomain { get; set; }
    public string ConnectionString { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
