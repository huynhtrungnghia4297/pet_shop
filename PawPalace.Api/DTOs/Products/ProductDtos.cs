using PawPalace.Api.Entities;

namespace PawPalace.Api.DTOs.Products;

public class ProductVariantDto
{
    public string Id { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public decimal PriceAdjustment { get; set; }
    public int Stock { get; set; }
}

public class ProductDto
{
    public string Id { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public ProductCategory Category { get; set; }
    public PetTarget PetTarget { get; set; }
    public decimal Price { get; set; }
    public decimal? OriginalPrice { get; set; }
    public int Stock { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public List<string>? Gallery { get; set; }
    public string ShortDescription { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Brand { get; set; } = string.Empty;
    public decimal Rating { get; set; }
    public int ReviewCount { get; set; }
    public List<ProductVariantDto> Variants { get; set; } = new();
    public bool IsPublished { get; set; }
    public bool? IsFeatured { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime UpdatedAt { get; set; }
}

public class CreateProductDto
{
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    public string? Sku { get; set; }
    public ProductCategory Category { get; set; }
    public PetTarget PetTarget { get; set; }
    public decimal Price { get; set; }
    public decimal? OriginalPrice { get; set; }
    public int Stock { get; set; }
    public string ImageUrl { get; set; } = string.Empty;
    public string ShortDescription { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string Brand { get; set; } = string.Empty;
    public List<ProductVariantDto> Variants { get; set; } = new();
    public bool IsPublished { get; set; }
    public bool? IsFeatured { get; set; }
}

public class UpdateProductDto
{
    public string? Name { get; set; }
    public string? Slug { get; set; }
    public string? Sku { get; set; }
    public ProductCategory? Category { get; set; }
    public PetTarget? PetTarget { get; set; }
    public decimal? Price { get; set; }
    public decimal? OriginalPrice { get; set; }
    public int? Stock { get; set; }
    public string? ImageUrl { get; set; }
    public string? ShortDescription { get; set; }
    public string? Description { get; set; }
    public string? Brand { get; set; }
    public List<ProductVariantDto>? Variants { get; set; }
    public bool? IsPublished { get; set; }
    public bool? IsFeatured { get; set; }
}

public class TogglePublishDto
{
    public bool IsPublished { get; set; }
}

public class DecrementStockItemDto
{
    public string ProductId { get; set; } = string.Empty;
    public string VariantLabel { get; set; } = string.Empty;
    public int Quantity { get; set; }
}

public class DecrementStockRequestDto
{
    public List<DecrementStockItemDto> Items { get; set; } = new();
}
