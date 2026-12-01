namespace PawPalace.Api.Entities.Shop;

public class MemberPointHistoryItem
{
    public string Id { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public int PointsDelta { get; set; }
    public string Category { get; set; } = "bonus"; // bonus | spa | hotel | shop
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class CustomerUser
{
    public string Id { get; set; } = string.Empty;
    public string MemberCode { get; set; } = string.Empty;
    public string FullName { get; set; } = string.Empty;
    public string Phone { get; set; } = string.Empty;
    public string? Email { get; set; }
    public string PasswordHash { get; set; } = string.Empty;
    public string? PetName { get; set; }
    public PetSpecies? PetSpecies { get; set; }
    public int Points { get; set; } = 100;
    public string Tier { get; set; } = "Silver"; // Silver | Gold | Diamond
    public int DiscountPercent { get; set; } = 5;
    public List<MemberPointHistoryItem> PointHistory { get; set; } = new();
    public bool IsActive { get; set; } = true;
    public DateTime JoinedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}
