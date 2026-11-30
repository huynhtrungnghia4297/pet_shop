namespace PawPalace.Api.Entities.Shop;

public class HotelDetailedAmenity
{
    public HotelAmenityIconKey Icon { get; set; }
    public string Title { get; set; } = string.Empty;
    public string Detail { get; set; } = string.Empty;
}

public class HotelRoomTier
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
    public List<HotelDetailedAmenity> DetailedAmenities { get; set; } = new();
    public List<string> Features { get; set; } = new();
    public bool Highlighted { get; set; }
}
