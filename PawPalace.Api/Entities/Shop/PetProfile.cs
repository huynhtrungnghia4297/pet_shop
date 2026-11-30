namespace PawPalace.Api.Entities.Shop;

public class PetProfile
{
    public string Id { get; set; } = string.Empty;
    public string PetCode { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public PetSpecies Species { get; set; }
    public string Breed { get; set; } = string.Empty;
    public PetGender Gender { get; set; }
    public DateOnly? BirthDate { get; set; }
    public string AgeText { get; set; } = string.Empty;
    public decimal WeightKg { get; set; }
    public string AvatarUrl { get; set; } = string.Empty;
    public string OwnerName { get; set; } = string.Empty;
    public string OwnerPhone { get; set; } = string.Empty;
    public string? OwnerEmail { get; set; }
    public string? Allergies { get; set; }
    public string? Temperament { get; set; }
    public string? HealthNotes { get; set; }
    public int VisitCount { get; set; }
    public DateOnly LastVisitDate { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<PetVisitLog> VisitHistory { get; set; } = new List<PetVisitLog>();
}
