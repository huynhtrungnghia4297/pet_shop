using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PawPalace.Api.Data;
using PawPalace.Api.DTOs.Auth;
using PawPalace.Api.DTOs.Common;
using PawPalace.Api.Entities.Shop;
using PawPalace.Api.Services;

namespace PawPalace.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class AuthController : ControllerBase
{
    private readonly ShopDbContext _db;
    private readonly ITenantProvider _tenantProvider;
    private readonly IJwtTokenService _jwtTokenService;

    public AuthController(
        ShopDbContext db,
        ITenantProvider tenantProvider,
        IJwtTokenService jwtTokenService)
    {
        _db = db;
        _tenantProvider = tenantProvider;
        _jwtTokenService = jwtTokenService;
    }

    /// <summary>
    /// Đăng nhập tài khoản Quản trị (AdminUsers) và cấp JWT Bearer Token.
    /// </summary>
    [HttpPost("login")]
    public async Task<ActionResult<ApiResponse<AdminLoginResponseDto?>>> Login(
        [FromBody] AdminLoginRequestDto request,
        CancellationToken cancellationToken)
    {
        var identifier = request.GetNormalizedIdentifier();
        if (string.IsNullOrWhiteSpace(identifier) || string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest(ApiResponse<AdminLoginResponseDto?>.Fail(
                "Vui lòng nhập đầy đủ tên đăng nhập/email và mật khẩu."));
        }

        var normalized = identifier.ToLowerInvariant();
        var admin = await _db.AdminUsers
            .FirstOrDefaultAsync(
                u => u.Username.ToLower() == normalized || u.Email.ToLower() == normalized,
                cancellationToken);

        if (admin is null)
        {
            return Unauthorized(ApiResponse<AdminLoginResponseDto?>.Fail(
                "Tên đăng nhập/Email hoặc mật khẩu không chính xác."));
        }

        if (!admin.IsActive)
        {
            return StatusCode(StatusCodes.Status403Forbidden,
                ApiResponse<AdminLoginResponseDto?>.Fail("Tài khoản quản trị hiện đang bị khóa."));
        }

        var hasher = new PasswordHasher<AdminUser>();
        var verifyResult = hasher.VerifyHashedPassword(admin, admin.PasswordHash, request.Password);
        if (verifyResult == PasswordVerificationResult.Failed)
        {
            return Unauthorized(ApiResponse<AdminLoginResponseDto?>.Fail(
                "Tên đăng nhập/Email hoặc mật khẩu không chính xác."));
        }

        if (verifyResult == PasswordVerificationResult.SuccessRehashNeeded)
        {
            admin.PasswordHash = hasher.HashPassword(admin, request.Password);
        }

        admin.LastLoginAt = DateTime.UtcNow;
        admin.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);

        var tenantKey = _tenantProvider.CurrentTenant?.TenantKey ?? "demo-shop";
        var (token, expiresAt) = _jwtTokenService.GenerateAdminToken(admin, tenantKey);

        var response = new AdminLoginResponseDto
        {
            User = new AdminUserDto
            {
                Id = admin.Id,
                Username = admin.Username,
                Email = admin.Email,
                FullName = admin.FullName,
                Role = admin.Role,
                TenantKey = tenantKey,
                LastLoginAt = admin.LastLoginAt
            },
            AccessToken = token,
            TokenType = "Bearer",
            ExpiresAt = expiresAt
        };

        return Ok(ApiResponse<AdminLoginResponseDto?>.Ok(response, "Đăng nhập quản trị thành công"));
    }

    /// <summary>
    /// Lấy thông tin quản trị viên hiện tại từ JWT Token.
    /// </summary>
    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<ApiResponse<AdminUserDto?>>> GetCurrentAdmin(
        CancellationToken cancellationToken)
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("sub");

        if (!Guid.TryParse(sub, out var adminId))
        {
            return Unauthorized(ApiResponse<AdminUserDto?>.Fail("Token không hợp lệ."));
        }

        var admin = await _db.AdminUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == adminId && u.IsActive, cancellationToken);

        if (admin is null)
        {
            return Unauthorized(ApiResponse<AdminUserDto?>.Fail("Tài khoản không tồn tại hoặc đã bị khóa."));
        }

        var tenantKey = _tenantProvider.CurrentTenant?.TenantKey ?? "demo-shop";
        return Ok(ApiResponse<AdminUserDto?>.Ok(new AdminUserDto
        {
            Id = admin.Id,
            Username = admin.Username,
            Email = admin.Email,
            FullName = admin.FullName,
            Role = admin.Role,
            TenantKey = tenantKey,
            LastLoginAt = admin.LastLoginAt
        }, "Lấy thông tin tài khoản quản trị thành công"));
    }

    [HttpPost("logout")]
    public ActionResult<ApiResponse<bool>> Logout()
    {
        return Ok(ApiResponse<bool>.Ok(true, "Đã đăng xuất thành công"));
    }
}
