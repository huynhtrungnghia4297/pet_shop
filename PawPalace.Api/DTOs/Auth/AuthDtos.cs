namespace PawPalace.Api.DTOs.Auth;

public class AdminLoginRequestDto
{
    public string? Username { get; set; }
    public string? Identifier { get; set; }
    public string Password { get; set; } = string.Empty;

    public string GetNormalizedIdentifier() =>
        (!string.IsNullOrWhiteSpace(Username) ? Username : Identifier ?? string.Empty).Trim();
}

public class AdminUserDto
{
    public Guid Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Role { get; set; } = string.Empty;
    public string TenantKey { get; set; } = string.Empty;
    public DateTime? LastLoginAt { get; set; }
}

public class AdminLoginResponseDto
{
    public AdminUserDto User { get; set; } = null!;
    public string AccessToken { get; set; } = string.Empty;
    public string TokenType { get; set; } = "Bearer";
    public DateTime ExpiresAt { get; set; }
}
