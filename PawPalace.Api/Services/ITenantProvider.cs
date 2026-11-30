namespace PawPalace.Api.Services;

public sealed record TenantContext(
    Guid Id,
    string TenantKey,
    string ShopName,
    string? CustomDomain,
    string ConnectionString,
    bool IsActive,
    DateTime CreatedAt);

public interface ITenantProvider
{
    TenantContext? CurrentTenant { get; }
    bool HasTenant { get; }
    string GetConnectionString();
    void SetTenant(TenantContext tenant);
}
