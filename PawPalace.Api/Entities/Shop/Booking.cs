namespace PawPalace.Api.Entities.Shop;

public class Booking
{
    public string Id { get; set; } = string.Empty;
    public string BookingCode { get; set; } = string.Empty;
    public BookingType Type { get; set; }
    public string PetName { get; set; } = string.Empty;
    public PetSpecies PetSpecies { get; set; }
    public string PetBreed { get; set; } = string.Empty;
    public decimal PetWeightKg { get; set; }
    public string? HealthNotes { get; set; }
    public string ServiceId { get; set; } = string.Empty;
    public string ServiceName { get; set; } = string.Empty;
    public DateOnly AppointmentDate { get; set; }
    public string? AppointmentTime { get; set; }
    public DateOnly? CheckOutDate { get; set; }
    public int? Nights { get; set; }
    public decimal EstimatedPrice { get; set; }
    public string OwnerName { get; set; } = string.Empty;
    public string OwnerPhone { get; set; } = string.Empty;
    public string? OwnerEmail { get; set; }
    public BookingStatus Status { get; set; } = BookingStatus.Pending;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
