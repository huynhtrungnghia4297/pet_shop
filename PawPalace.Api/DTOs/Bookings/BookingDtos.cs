using PawPalace.Api.Entities;

namespace PawPalace.Api.DTOs.Bookings;

public class WeightPriceTierDto
{
    public string Label { get; set; } = string.Empty;
    public decimal MinKg { get; set; }
    public decimal? MaxKg { get; set; }
    public decimal Price { get; set; }
}

public class SpaServicePackageDto
{
    public string Id { get; set; } = string.Empty;
    public PetSpecies PetSpecies { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Tagline { get; set; } = string.Empty;
    public int DurationMinutes { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public List<string> Highlights { get; set; } = new();
    public bool? Popular { get; set; }
    public List<WeightPriceTierDto> Tiers { get; set; } = new();
}

public class HotelDetailedAmenityDto
{
    public HotelAmenityIconKey Icon { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Detail { get; set; } = string.Empty;
}

public class HotelRoomTierDto
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Subtitle { get; set; } = string.Empty;
    public decimal PricePerNight { get; set; }
    public string Dimensions { get; set; } = string.Empty;
    public decimal MaxWeightKg { get; set; }
    public string Badge { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public List<string> GalleryImages { get; set; } = new();
    public List<string>? GalleryCaptions { get; set; }
    public string DescriptionDetail { get; set; } = string.Empty;
    public List<HotelDetailedAmenityDto> DetailedAmenities { get; set; } = new();
    public List<string> Features { get; set; } = new();
    public bool? Highlighted { get; set; }
}

public class BookingDto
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
    public BookingStatus Status { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class CreateBookingDto
{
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
}

public class UpdateBookingStatusDto
{
    public BookingStatus Status { get; set; }
}
