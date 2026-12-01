using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Microsoft.IdentityModel.Tokens;
using PawPalace.Api.Entities.Shop;

namespace PawPalace.Api.Services;

public interface IJwtTokenService
{
    (string Token, DateTime ExpiresAt) GenerateAdminToken(AdminUser user, string tenantKey);
    (string Token, DateTime ExpiresAt) GenerateMemberToken(CustomerUser member, string tenantKey);
}

public sealed class JwtTokenService : IJwtTokenService
{
    private readonly IConfiguration _configuration;

    public JwtTokenService(IConfiguration configuration)
    {
        _configuration = configuration;
    }

    public (string Token, DateTime ExpiresAt) GenerateAdminToken(AdminUser user, string tenantKey)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.UniqueName, user.Username),
            new(JwtRegisteredClaimNames.Email, user.Email),
            new(ClaimTypes.Name, user.FullName),
            new(ClaimTypes.Role, "admin"),
            new("admin_role", user.Role),
            new("account_type", "admin"),
            new("tenant_key", tenantKey),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        return BuildSignedToken(claims);
    }

    public (string Token, DateTime ExpiresAt) GenerateMemberToken(CustomerUser member, string tenantKey)
    {
        var claims = new List<Claim>
        {
            new(JwtRegisteredClaimNames.Sub, member.Id),
            new(JwtRegisteredClaimNames.UniqueName, member.Phone),
            new(JwtRegisteredClaimNames.Email, member.Email ?? string.Empty),
            new(ClaimTypes.Name, member.FullName),
            new(ClaimTypes.Role, "customer"),
            new("account_type", "customer"),
            new("member_code", member.MemberCode),
            new("tenant_key", tenantKey),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
        };

        return BuildSignedToken(claims);
    }

    private (string Token, DateTime ExpiresAt) BuildSignedToken(IEnumerable<Claim> claims)
    {
        var secret = _configuration["Jwt:SecretKey"]
            ?? "PawPalace_SuperSecret_JWT_SigningKey_2026_MultiTenant_Min32Chars!";
        var issuer = _configuration["Jwt:Issuer"] ?? "PawPalace.Api";
        var audience = _configuration["Jwt:Audience"] ?? "PawPalace.Frontend";
        var expireMinutes = _configuration.GetValue<int?>("Jwt:ExpireMinutes") ?? 720;

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(secret));
        var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);
        var expiresAt = DateTime.UtcNow.AddMinutes(expireMinutes);

        var token = new JwtSecurityToken(
            issuer: issuer,
            audience: audience,
            claims: claims,
            notBefore: DateTime.UtcNow,
            expires: expiresAt,
            signingCredentials: credentials);

        return (new JwtSecurityTokenHandler().WriteToken(token), expiresAt);
    }
}
