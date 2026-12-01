using System.Security.Claims;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PawPalace.Api.Data;
using PawPalace.Api.DTOs.Auth;
using PawPalace.Api.DTOs.Common;
using PawPalace.Api.Entities;
using PawPalace.Api.Entities.Shop;
using PawPalace.Api.Services;

namespace PawPalace.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class AuthController : ControllerBase
{
    private static readonly Regex VietnamPhoneRegex = new(
        @"^(0|\+84)[3|5|7|8|9][0-9]{8}$",
        RegexOptions.Compiled);

    private static readonly Regex BasicEmailRegex = new(
        @"^[^@\s]+@[^@\s]+\.[^@\s]+$",
        RegexOptions.Compiled);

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
    /// Đăng nhập hợp nhất cho cả Quản trị viên (AdminUsers) và Thành viên (CustomerUsers)
    /// bằng Email, Số điện thoại hoặc Username + Mật khẩu.
    /// </summary>
    [HttpPost("login")]
    public async Task<ActionResult<ApiResponse<AuthResponseDto?>>> Login(
        [FromBody] LoginRequestDto request,
        CancellationToken cancellationToken)
    {
        var identifier = request.GetNormalizedIdentifier();
        if (string.IsNullOrWhiteSpace(identifier) || string.IsNullOrWhiteSpace(request.Password))
        {
            return BadRequest(ApiResponse<AuthResponseDto?>.Fail(
                "Vui lòng nhập đầy đủ tên đăng nhập/email/số điện thoại và mật khẩu."));
        }

        var normalizedLower = identifier.ToLowerInvariant();
        var normalizedPhone = SlugHelper.NormalizePhone(identifier);
        var tenantKey = _tenantProvider.CurrentTenant?.TenantKey ?? "demo-shop";

        // 1. Kiểm tra tài khoản Quản trị (AdminUsers) theo Username, Email hoặc SĐT
        var admin = await _db.AdminUsers.FirstOrDefaultAsync(
            u => u.Username.ToLower() == normalizedLower ||
                 u.Email.ToLower() == normalizedLower ||
                 (u.Phone != null && u.Phone == normalizedPhone),
            cancellationToken);

        if (admin is not null)
        {
            if (!admin.IsActive)
            {
                return StatusCode(StatusCodes.Status403Forbidden,
                    ApiResponse<AuthResponseDto?>.Fail("Tài khoản quản trị hiện đang bị khóa. Vui lòng liên hệ hỗ trợ."));
            }

            var adminHasher = new PasswordHasher<AdminUser>();
            var adminVerify = adminHasher.VerifyHashedPassword(admin, admin.PasswordHash, request.Password);
            if (adminVerify == PasswordVerificationResult.Failed)
            {
                return Unauthorized(ApiResponse<AuthResponseDto?>.Fail(
                    "Tài khoản hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại."));
            }

            if (adminVerify == PasswordVerificationResult.SuccessRehashNeeded)
            {
                admin.PasswordHash = adminHasher.HashPassword(admin, request.Password);
            }

            admin.LastLoginAt = DateTime.UtcNow;
            admin.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(cancellationToken);

            var (token, expiresAt) = _jwtTokenService.GenerateAdminToken(admin, tenantKey);
            var adminResponse = BuildAdminAuthResponse(admin, tenantKey, token, expiresAt);

            return Ok(ApiResponse<AuthResponseDto?>.Ok(
                adminResponse,
                $"Chào mừng quản trị viên {admin.FullName} quay trở lại!"));
        }

        // 2. Kiểm tra tài khoản Thành viên (CustomerUsers) theo SĐT hoặc Email
        var member = await _db.CustomerUsers.FirstOrDefaultAsync(
            c => c.Phone == normalizedPhone ||
                 (c.Email != null && c.Email.ToLower() == normalizedLower),
            cancellationToken);

        if (member is null)
        {
            return Unauthorized(ApiResponse<AuthResponseDto?>.Fail(
                "Tài khoản hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại."));
        }

        if (!member.IsActive)
        {
            return StatusCode(StatusCodes.Status403Forbidden,
                ApiResponse<AuthResponseDto?>.Fail("Tài khoản thành viên hiện đang tạm khóa. Vui lòng liên hệ PawPalace."));
        }

        var memberHasher = new PasswordHasher<CustomerUser>();
        var memberVerify = memberHasher.VerifyHashedPassword(member, member.PasswordHash, request.Password);
        if (memberVerify == PasswordVerificationResult.Failed)
        {
            return Unauthorized(ApiResponse<AuthResponseDto?>.Fail(
                "Tài khoản hoặc mật khẩu không chính xác. Vui lòng kiểm tra lại."));
        }

        if (memberVerify == PasswordVerificationResult.SuccessRehashNeeded)
        {
            member.PasswordHash = memberHasher.HashPassword(member, request.Password);
            member.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(cancellationToken);
        }

        var (memberToken, memberExpiresAt) = _jwtTokenService.GenerateMemberToken(member, tenantKey);
        var memberResponse = BuildMemberAuthResponse(member, tenantKey, memberToken, memberExpiresAt);

        return Ok(ApiResponse<AuthResponseDto?>.Ok(
            memberResponse,
            $"Đăng nhập thành công! Chào mừng {member.FullName}."));
    }

    /// <summary>
    /// Đăng ký tài khoản Thành viên PawPalace Club mới (+100 điểm thưởng chào mừng, hạng Silver).
    /// </summary>
    [HttpPost("register")]
    public async Task<ActionResult<ApiResponse<AuthResponseDto?>>> Register(
        [FromBody] RegisterRequestDto request,
        CancellationToken cancellationToken)
    {
        var fullName = request.FullName?.Trim() ?? string.Empty;
        var phone = SlugHelper.NormalizePhone(request.Phone ?? string.Empty);
        var email = string.IsNullOrWhiteSpace(request.Email)
            ? null
            : request.Email.Trim().ToLowerInvariant();
        var password = request.Password ?? string.Empty;

        var validationErrors = new List<string>();
        if (fullName.Length < 2)
        {
            validationErrors.Add("Vui lòng nhập họ tên đầy đủ (tối thiểu 2 ký tự).");
        }
        if (!VietnamPhoneRegex.IsMatch(phone))
        {
            validationErrors.Add("Số điện thoại Việt Nam không hợp lệ (VD: 0912345678).");
        }
        if (email is not null && !BasicEmailRegex.IsMatch(email))
        {
            validationErrors.Add("Địa chỉ email không đúng định dạng.");
        }
        if (password.Length < 6)
        {
            validationErrors.Add("Mật khẩu phải có ít nhất 6 ký tự.");
        }

        if (validationErrors.Count > 0)
        {
            return BadRequest(ApiResponse<AuthResponseDto?>.Fail(
                validationErrors[0],
                validationErrors));
        }

        // Kiểm tra trùng SĐT hoặc Email trong shop hiện tại
        var phoneTaken = await _db.CustomerUsers.AnyAsync(c => c.Phone == phone, cancellationToken)
            || await _db.AdminUsers.AnyAsync(a => a.Phone == phone, cancellationToken);
        var emailTaken = email is not null && (
            await _db.CustomerUsers.AnyAsync(
                c => c.Email != null && c.Email.ToLower() == email,
                cancellationToken)
            || await _db.AdminUsers.AnyAsync(
                a => a.Email.ToLower() == email,
                cancellationToken));

        if (phoneTaken || emailTaken)
        {
            return Conflict(ApiResponse<AuthResponseDto?>.Fail(
                "Email hoặc số điện thoại này đã được đăng ký tài khoản."));
        }

        var now = DateTime.UtcNow;
        var memberCode = await GenerateUniqueMemberCodeAsync(cancellationToken);
        var welcomePoints = 100;

        var newMember = new CustomerUser
        {
            Id = $"mem-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Random.Shared.Next(10, 99)}",
            MemberCode = memberCode,
            FullName = fullName,
            Phone = phone,
            Email = email,
            PetName = string.IsNullOrWhiteSpace(request.PetName) ? null : request.PetName.Trim(),
            PetSpecies = request.PetSpecies ?? PetSpecies.Dog,
            Points = welcomePoints,
            Tier = "Silver",
            DiscountPercent = 5,
            IsActive = true,
            JoinedAt = now,
            UpdatedAt = now,
            PointHistory =
            [
                new MemberPointHistoryItem
                {
                    Id = $"ph-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}",
                    Title = "Quà tặng chào mừng Thành viên mới",
                    Description = "Tặng ngay 100 điểm thưởng khi đăng ký PawPalace Club",
                    PointsDelta = welcomePoints,
                    Category = "bonus",
                    CreatedAt = now
                }
            ]
        };

        var hasher = new PasswordHasher<CustomerUser>();
        newMember.PasswordHash = hasher.HashPassword(newMember, password);

        _db.CustomerUsers.Add(newMember);
        await _db.SaveChangesAsync(cancellationToken);

        var tenantKey = _tenantProvider.CurrentTenant?.TenantKey ?? "demo-shop";
        var (token, expiresAt) = _jwtTokenService.GenerateMemberToken(newMember, tenantKey);
        var response = BuildMemberAuthResponse(newMember, tenantKey, token, expiresAt);

        return Ok(ApiResponse<AuthResponseDto?>.Ok(
            response,
            "Đăng ký thành viên thành công! Bạn được tặng 100 điểm thưởng chào mừng."));
    }

    /// <summary>
    /// Lấy thông tin tài khoản hiện tại (Admin hoặc Thành viên) từ JWT Token.
    /// </summary>
    [Authorize]
    [HttpGet("me")]
    public async Task<ActionResult<ApiResponse<MemberDto?>>> GetCurrentAccount(
        CancellationToken cancellationToken)
    {
        var sub = User.FindFirstValue(ClaimTypes.NameIdentifier)
            ?? User.FindFirstValue("sub");
        var role = User.FindFirstValue(ClaimTypes.Role)
            ?? User.FindFirstValue("account_type")
            ?? string.Empty;

        if (string.IsNullOrWhiteSpace(sub))
        {
            return Unauthorized(ApiResponse<MemberDto?>.Fail("Phiên đăng nhập không hợp lệ."));
        }

        var isAdmin = string.Equals(role, "admin", StringComparison.OrdinalIgnoreCase)
            || string.Equals(role, "SuperAdmin", StringComparison.OrdinalIgnoreCase)
            || string.Equals(role, "ShopAdmin", StringComparison.OrdinalIgnoreCase);

        if (isAdmin && Guid.TryParse(sub, out var adminId))
        {
            var admin = await _db.AdminUsers
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.Id == adminId && u.IsActive, cancellationToken);

            if (admin is null)
            {
                return Unauthorized(ApiResponse<MemberDto?>.Fail("Tài khoản quản trị không tồn tại hoặc đã bị khóa."));
            }

            return Ok(ApiResponse<MemberDto?>.Ok(
                MapAdminToMemberDto(admin),
                "Lấy thông tin quản trị viên thành công"));
        }

        var member = await _db.CustomerUsers
            .AsNoTracking()
            .FirstOrDefaultAsync(c => c.Id == sub && c.IsActive, cancellationToken);

        if (member is null)
        {
            return Unauthorized(ApiResponse<MemberDto?>.Fail("Tài khoản không tồn tại hoặc đã bị khóa."));
        }

        return Ok(ApiResponse<MemberDto?>.Ok(
            MapCustomerToMemberDto(member),
            "Lấy thông tin thành viên thành công"));
    }

    [HttpPost("logout")]
    public ActionResult<ApiResponse<bool>> Logout()
    {
        return Ok(ApiResponse<bool>.Ok(true, "Đã đăng xuất thành công"));
    }

    private static AuthResponseDto BuildAdminAuthResponse(
        AdminUser admin,
        string tenantKey,
        string token,
        DateTime expiresAt) => new()
    {
        User = new AuthUserSummaryDto
        {
            Id = admin.Id.ToString(),
            Username = admin.Username,
            Email = admin.Email,
            Phone = admin.Phone,
            FullName = admin.FullName,
            Role = "admin",
            MembershipTier = "Diamond",
            Points = 2000,
            TenantKey = tenantKey,
            LastLoginAt = admin.LastLoginAt
        },
        Member = MapAdminToMemberDto(admin),
        Role = "admin",
        Token = token,
        AccessToken = token,
        TokenType = "Bearer",
        ExpiresAt = expiresAt
    };

    private static AuthResponseDto BuildMemberAuthResponse(
        CustomerUser member,
        string tenantKey,
        string token,
        DateTime expiresAt) => new()
    {
        User = new AuthUserSummaryDto
        {
            Id = member.Id,
            Username = member.Phone,
            Email = member.Email ?? string.Empty,
            Phone = member.Phone,
            FullName = member.FullName,
            Role = "customer",
            MembershipTier = member.Tier,
            Points = member.Points,
            TenantKey = tenantKey,
            LastLoginAt = DateTime.UtcNow
        },
        Member = MapCustomerToMemberDto(member),
        Role = "customer",
        Token = token,
        AccessToken = token,
        TokenType = "Bearer",
        ExpiresAt = expiresAt
    };

    private static MemberDto MapAdminToMemberDto(AdminUser admin) => new()
    {
        Id = admin.Id.ToString(),
        MemberCode = "PP-ADMIN",
        FullName = admin.FullName,
        Phone = admin.Phone ?? "02838886868",
        Email = admin.Email,
        Points = 2000,
        Tier = "Diamond",
        MembershipTier = "Diamond",
        DiscountPercent = 15,
        Role = "admin",
        JoinedAt = admin.CreatedAt,
        PointHistory = []
    };

    private static MemberDto MapCustomerToMemberDto(CustomerUser member) => new()
    {
        Id = member.Id,
        MemberCode = member.MemberCode,
        FullName = member.FullName,
        Phone = member.Phone,
        Email = member.Email,
        PetName = member.PetName,
        PetSpecies = member.PetSpecies,
        Points = member.Points,
        Tier = member.Tier,
        MembershipTier = member.Tier,
        DiscountPercent = member.DiscountPercent,
        Role = "customer",
        JoinedAt = member.JoinedAt,
        PointHistory = member.PointHistory
            .OrderByDescending(h => h.CreatedAt)
            .Select(h => new PointHistoryItemDto
            {
                Id = h.Id,
                Title = h.Title,
                Description = h.Description,
                PointsDelta = h.PointsDelta,
                Category = h.Category,
                CreatedAt = h.CreatedAt
            })
            .ToList()
    };

    private async Task<string> GenerateUniqueMemberCodeAsync(CancellationToken cancellationToken)
    {
        while (true)
        {
            var code = $"PP-MEM-{Random.Shared.Next(1000, 9999)}";
            if (!await _db.CustomerUsers.AnyAsync(c => c.MemberCode == code, cancellationToken))
            {
                return code;
            }
        }
    }
}
