namespace PawPalace.Api.Services;

public interface ITenantResolverService
{
    Task<TenantContext?> ResolveByKeyAsync(string tenantKey, CancellationToken cancellationToken = default);
    void InvalidateCache(string tenantKey);
}
