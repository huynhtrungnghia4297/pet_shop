using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Caching.Memory;
using PawPalace.Api.Data;

namespace PawPalace.Api.Services;

public sealed class TenantResolverService : ITenantResolverService
{
    private const string CacheKeyPrefix = "tenant_key:";
    private static readonly TimeSpan CacheDuration = TimeSpan.FromMinutes(10);

    private readonly MasterDbContext _masterDbContext;
    private readonly IMemoryCache _memoryCache;

    public TenantResolverService(
        MasterDbContext masterDbContext,
        IMemoryCache memoryCache)
    {
        _masterDbContext = masterDbContext;
        _memoryCache = memoryCache;
    }

    public async Task<TenantContext?> ResolveByKeyAsync(
        string tenantKey,
        CancellationToken cancellationToken = default)
    {
        if (string.IsNullOrWhiteSpace(tenantKey))
        {
            return null;
        }

        var normalizedKey = tenantKey.Trim().ToLowerInvariant();
        var cacheKey = $"{CacheKeyPrefix}{normalizedKey}";

        if (_memoryCache.TryGetValue<TenantContext>(cacheKey, out var cachedTenant))
        {
            return cachedTenant;
        }

        var entity = await _masterDbContext.Tenants
            .AsNoTracking()
            .FirstOrDefaultAsync(
                t => t.TenantKey.ToLower() == normalizedKey,
                cancellationToken);

        if (entity is null)
        {
            return null;
        }

        var tenantContext = new TenantContext(
            entity.Id,
            entity.TenantKey,
            entity.ShopName,
            entity.CustomDomain,
            entity.ConnectionString,
            entity.IsActive,
            entity.CreatedAt);

        _memoryCache.Set(cacheKey, tenantContext, new MemoryCacheEntryOptions
        {
            AbsoluteExpirationRelativeToNow = CacheDuration,
            SlidingExpiration = TimeSpan.FromMinutes(3)
        });

        return tenantContext;
    }

    public void InvalidateCache(string tenantKey)
    {
        if (string.IsNullOrWhiteSpace(tenantKey))
        {
            return;
        }

        var normalizedKey = tenantKey.Trim().ToLowerInvariant();
        _memoryCache.Remove($"{CacheKeyPrefix}{normalizedKey}");
    }
}
