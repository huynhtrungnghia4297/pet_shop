namespace PawPalace.Api.Entities.Shop;

public class PetVisitLog
{
    public string Id { get; set; } = string.Empty;
    public string PetProfileId { get; set; } = string.Empty;
    public string? BookingCode { get; set; }
    public DateOnly Date { get; set; }
    public BookingType ServiceType { get; set; }
    public string ServiceName { get; set; } = string.Empty;
    public decimal WeightKgAtVisit { get; set; }
    public string StaffNote { get; set; } = string.Empty;
    public BookingStatus? Status { get; set; }

    public PetProfile PetProfile { get; set; } = null!;
}
