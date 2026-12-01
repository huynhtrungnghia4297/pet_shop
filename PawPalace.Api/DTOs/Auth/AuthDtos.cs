using PawPalace.Api.Entities;

namespace PawPalace.Api.DTOs.Auth;

public class LoginRequestDto
{
    public string? Identifier { get; set; }
    public string? Username { get; set; }
    public string? Email { get; set; }
    public string? Phone { get; set; }
    public string Password { get; set; } = string.Empty;

    public string GetNormalizedIdentifier()
    {
        var candidate = !string.IsNullOrWhiteSpace(Identifier)
            ? Identifier
            : !string.IsNullOrWhiteSpace(Username)
                ? Username
                : !string.IsNullOrWhiteSpace(Email)
                    ? Email
                    : Phone ?? string.Empty;
        return candidate.Trim();
    }
}

public class RegisterRequestDto
{
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string Password { get; set; } = string.Empty;
    public string? PetName { get; set; }
    public PetSpecies? PetSpecies { get; set; }
}

public class PointHistoryItemDto
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int PointsDelta { get; set; }
    public string Category { get; set; } = "bonus";
    public DateTime CreatedAt { get; set; }
}

public class MemberDto
{
    public string Id { get; set; } = string.Empty;
    public string MemberCode { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string? PetName { get; set; }
    public PetSpecies? PetSpecies { get; set; }
    public int Points { get; set; }
    public string Tier { get; set; } = "Silver";
    public string MembershipTier { get; set; } = "Silver";
    public int DiscountPercent { get; set; } = 5;
    public string Role { get; set; } = "customer"; // "admin" | "customer"
    public DateTime JoinedAt { get; set; }
    public List<PointHistoryItemDto> PointHistory { get; set; } = new();
}

public class AuthUserSummaryDto
{
    public string Id { get; set; } = string.Empty;
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Role { get; set; } = "customer"; // "admin" | "customer"
    public string MembershipTier { get; set; } = "Silver";
    public int Points { get; set; }
    public string TenantKey { get; set; } = string.Empty;
    public DateTime? LastLoginAt { get; set; }
}

public class AuthResponseDto
{
    public AuthUserSummaryDto User { get; set; } = null!;
    public MemberDto Member { get; set; } = null!;
    public string Role { get; set; } = "customer"; // "admin" | "customer"
    public string Token { get; set; } = string.Empty;
    public string AccessToken { get; set; } = string.Empty;
    public string TokenType { get; set; } = "Bearer";
    public DateTime ExpiresAt { get; set; }
}
