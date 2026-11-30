using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PawPalace.Api.Data;
using PawPalace.Api.DTOs.Common;
using PawPalace.Api.DTOs.Tenants;
using PawPalace.Api.Services;

namespace PawPalace.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class SystemController : ControllerBase
{
    private readonly ITenantProvider _tenantProvider;
    private readonly ShopDbContext _shopDbContext;

    public SystemController(
        ITenantProvider tenantProvider,
        ShopDbContext shopDbContext)
    {
        _tenantProvider = tenantProvider;
        _shopDbContext = shopDbContext;
    }

    /// <summary>
    /// Kiểm tra thông tin Tenant hiện tại được resolve từ header X-Tenant-Id.
    /// </summary>
    [HttpGet("tenant")]
    public ActionResult<ApiResponse<TenantInfoDto>> GetCurrentTenant()
    {
        var tenant = _tenantProvider.CurrentTenant!;
        var dto = new TenantInfoDto
        {
            Id = tenant.Id,
            TenantKey = tenant.TenantKey,
            ShopName = tenant.ShopName,
            CustomDomain = tenant.CustomDomain,
            IsActive = tenant.IsActive,
            CreatedAt = tenant.CreatedAt
        };

        return Ok(ApiResponse<TenantInfoDto>.Ok(dto, "Resolve thông tin cửa hàng thành công"));
    }

    /// <summary>
    /// Thống kê số lượng bản ghi trong database riêng của Tenant hiện tại.
    /// </summary>
    [HttpGet("summary")]
    public async Task<ActionResult<ApiResponse<TenantDatabaseSummaryDto>>> GetTenantSummary(
        CancellationToken cancellationToken)
    {
        var tenant = _tenantProvider.CurrentTenant!;
        var summary = new TenantDatabaseSummaryDto
        {
            Tenant = new TenantInfoDto
            {
                Id = tenant.Id,
                TenantKey = tenant.TenantKey,
                ShopName = tenant.ShopName,
                CustomDomain = tenant.CustomDomain,
                IsActive = tenant.IsActive,
                CreatedAt = tenant.CreatedAt
            },
            ProductCount = await _shopDbContext.Products.CountAsync(cancellationToken),
            ProductVariantCount = await _shopDbContext.ProductVariants.CountAsync(cancellationToken),
            SpaServiceCount = await _shopDbContext.SpaServicePackages.CountAsync(cancellationToken),
            HotelRoomCount = await _shopDbContext.HotelRoomTiers.CountAsync(cancellationToken),
            BookingCount = await _shopDbContext.Bookings.CountAsync(cancellationToken),
            OrderCount = await _shopDbContext.Orders.CountAsync(cancellationToken),
            OrderItemCount = await _shopDbContext.OrderItems.CountAsync(cancellationToken),
            PetProfileCount = await _shopDbContext.PetProfiles.CountAsync(cancellationToken),
            PetVisitLogCount = await _shopDbContext.PetVisitLogs.CountAsync(cancellationToken),
            AdminUserCount = await _shopDbContext.AdminUsers.CountAsync(cancellationToken)
        };

        return Ok(ApiResponse<TenantDatabaseSummaryDto>.Ok(summary, "Lấy tổng quan dữ liệu cửa hàng thành công"));
    }
}
