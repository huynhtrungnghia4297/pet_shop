namespace PawPalace.Api.Entities.Shop;

public class WeightPriceTier
{
    public string Label { get; set; } = string.Empty;
    public decimal MinKg { get; set; }
    public decimal? MaxKg { get; set; }
    public decimal Price { get; set; }
}

public class SpaServicePackage
{
    public string Id { get; set; } = string.Empty;
    public PetSpecies PetSpecies { get; set; }
    public string Name { get; set; } = string.Empty;
    public string Tagline { get; set; } = string.Empty;
    public int DurationMinutes { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public List<string> Highlights { get; set; } = new();
    public bool Popular { get; set; }
    public List<WeightPriceTier> Tiers { get; set; } = new();
}
