using PawPalace.Api.DTOs.Bookings;
using PawPalace.Api.Entities;

namespace PawPalace.Api.DTOs.Pets;

public class PetVisitLogDto
{
    public string Id { get; set; } = string.Empty;
    public string? BookingCode { get; set; }
    public DateOnly Date { get; set; }
    public BookingType ServiceType { get; set; }
    public string ServiceName { get; set; } = string.Empty;
    public decimal WeightKgAtVisit { get; set; }
    public string StaffNote { get; set; } = string.Empty;
    public BookingStatus? Status { get; set; }
}

public class CreatePetVisitLogDto
{
    public string? BookingCode { get; set; }
    public DateOnly Date { get; set; }
    public BookingType ServiceType { get; set; }
    public string ServiceName { get; set; } = string.Empty;
    public decimal WeightKgAtVisit { get; set; }
    public string StaffNote { get; set; } = string.Empty;
    public BookingStatus? Status { get; set; }
}

public class PetProfileDto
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
    public List<PetVisitLogDto> VisitHistory { get; set; } = new();
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class CreatePetProfileDto
{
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
}

public class UpdatePetProfileDto
{
    public string? Name { get; set; }
    public PetSpecies? Species { get; set; }
    public string? Breed { get; set; }
    public PetGender? Gender { get; set; }
    public DateOnly? BirthDate { get; set; }
    public string? AgeText { get; set; }
    public decimal? WeightKg { get; set; }
    public string? AvatarUrl { get; set; }
    public string? OwnerName { get; set; }
    public string? OwnerPhone { get; set; }
    public string? OwnerEmail { get; set; }
    public string? Allergies { get; set; }
    public string? Temperament { get; set; }
    public string? HealthNotes { get; set; }
}

public class SyncFromBookingDto
{
    public BookingDto Booking { get; set; } = null!;
    public string? StaffNote { get; set; }
}
