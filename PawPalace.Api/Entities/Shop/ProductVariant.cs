namespace PawPalace.Api.Entities.Shop;

public class ProductVariant
{
    public string Id { get; set; } = string.Empty;
    public string ProductId { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public decimal PriceAdjustment { get; set; }
    public int Stock { get; set; }

    public Product Product { get; set; } = null!;
}
