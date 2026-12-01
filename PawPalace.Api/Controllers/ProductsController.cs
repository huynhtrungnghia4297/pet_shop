using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PawPalace.Api.Data;
using PawPalace.Api.DTOs.Common;
using PawPalace.Api.DTOs.Products;
using PawPalace.Api.Entities;
using PawPalace.Api.Entities.Shop;
using PawPalace.Api.Services;

namespace PawPalace.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class ProductsController : ControllerBase
{
    private readonly ShopDbContext _db;

    public ProductsController(ShopDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// Lấy danh sách sản phẩm kèm variants. Hỗ trợ lọc theo category, species/petTarget, search, priceRange, sortBy, publishedOnly/isPublished và phân trang tùy chọn (page/pageSize).
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<ProductDto>>>> GetAll(
        [FromQuery] string? category,
        [FromQuery] string? species,
        [FromQuery] string? petTarget,
        [FromQuery] string? search,
        [FromQuery] string? priceRange,
        [FromQuery] string? sortBy,
        [FromQuery] bool? publishedOnly,
        [FromQuery] bool? isPublished,
        [FromQuery] int? page,
        [FromQuery] int? pageSize,
        CancellationToken cancellationToken = default)
    {
        var query = _db.Products
            .AsNoTracking()
            .Include(p => p.Variants)
            .AsQueryable();

        if (publishedOnly == true || isPublished == true)
        {
            query = query.Where(p => p.IsPublished);
        }
        else if (isPublished == false)
        {
            query = query.Where(p => !p.IsPublished);
        }

        if (!string.IsNullOrWhiteSpace(category) &&
            !string.Equals(category, "all", StringComparison.OrdinalIgnoreCase) &&
            Enum.TryParse<ProductCategory>(category.Trim(), true, out var parsedCat))
        {
            query = query.Where(p => p.Category == parsedCat);
        }

        var targetFilter = !string.IsNullOrWhiteSpace(species) ? species : petTarget;
        if (!string.IsNullOrWhiteSpace(targetFilter) &&
            !string.Equals(targetFilter, "all", StringComparison.OrdinalIgnoreCase) &&
            !string.Equals(targetFilter, "any", StringComparison.OrdinalIgnoreCase) &&
            Enum.TryParse<PetTarget>(targetFilter.Trim(), true, out var parsedTarget))
        {
            query = query.Where(p => p.PetTarget == parsedTarget || p.PetTarget == PetTarget.All);
        }

        if (!string.IsNullOrWhiteSpace(priceRange))
        {
            switch (priceRange.Trim().ToLowerInvariant())
            {
                case "under200":
                    query = query.Where(p => p.Price < 200000m);
                    break;
                case "200to400":
                    query = query.Where(p => p.Price >= 200000m && p.Price <= 400000m);
                    break;
                case "over400":
                    query = query.Where(p => p.Price > 400000m);
                    break;
            }
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var kw = search.Trim().ToLower();
            query = query.Where(p =>
                p.Name.ToLower().Contains(kw) ||
                p.Sku.ToLower().Contains(kw) ||
                p.Brand.ToLower().Contains(kw) ||
                p.ShortDescription.ToLower().Contains(kw));
        }

        var ordered = (sortBy ?? "newest").Trim().ToLowerInvariant() switch
        {
            "price_asc" => query.OrderBy(p => p.Price).ThenByDescending(p => p.CreatedAt),
            "price_desc" => query.OrderByDescending(p => p.Price).ThenByDescending(p => p.CreatedAt),
            _ => query.OrderByDescending(p => p.CreatedAt)
        };

        var totalCount = await ordered.CountAsync(cancellationToken);
        Response.Headers["X-Total-Count"] = totalCount.ToString();

        IQueryable<Product> finalQuery = ordered;
        if (page.HasValue && pageSize.HasValue && page.Value > 0 && pageSize.Value > 0)
        {
            var clampedSize = Math.Clamp(pageSize.Value, 1, 100);
            finalQuery = ordered
                .Skip((page.Value - 1) * clampedSize)
                .Take(clampedSize);
        }

        var items = await finalQuery.ToListAsync(cancellationToken);

        var dtos = items.Select(p => p.ToDto()).ToList();
        return Ok(ApiResponse<List<ProductDto>>.Ok(dtos, "Lấy danh sách sản phẩm thành công"));
    }

    /// <summary>
    /// Lấy chi tiết sản phẩm theo Slug (khớp productService.getBySlug).
    /// </summary>
    [HttpGet("slug/{slug}")]
    public async Task<ActionResult<ApiResponse<ProductDto?>>> GetBySlug(
        string slug,
        CancellationToken cancellationToken)
    {
        var product = await _db.Products
            .AsNoTracking()
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Slug == slug, cancellationToken);

        if (product is null)
        {
            return NotFound(ApiResponse<ProductDto?>.Fail("Không tìm thấy sản phẩm"));
        }

        return Ok(ApiResponse<ProductDto?>.Ok(product.ToDto(), "Tìm thấy sản phẩm"));
    }

    /// <summary>
    /// Lấy chi tiết sản phẩm theo Id hoặc Slug (phục vụ /shop/[slug] và Admin).
    /// </summary>
    [HttpGet("{idOrSlug}")]
    public async Task<ActionResult<ApiResponse<ProductDto?>>> GetByIdOrSlug(
        string idOrSlug,
        CancellationToken cancellationToken)
    {
        var product = await _db.Products
            .AsNoTracking()
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == idOrSlug || p.Slug == idOrSlug, cancellationToken);

        if (product is null)
        {
            return NotFound(ApiResponse<ProductDto?>.Fail("Không tìm thấy sản phẩm"));
        }

        return Ok(ApiResponse<ProductDto?>.Ok(product.ToDto(), "Tìm thấy sản phẩm"));
    }

    /// <summary>
    /// Tạo sản phẩm mới kèm danh sách biến thể, tự động sinh Slug tiếng Việt chuẩn SEO nếu trùng.
    /// </summary>
    [Authorize(Policy = "AdminWrite")]
    [HttpPost]
    public async Task<ActionResult<ApiResponse<ProductDto>>> Create(
        [FromBody] CreateProductDto payload,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(payload.Name))
        {
            return BadRequest(ApiResponse<ProductDto>.Fail("Tên sản phẩm không được để trống."));
        }

        var now = DateTime.UtcNow;
        var baseSlug = SlugHelper.SlugifyVi(
            !string.IsNullOrWhiteSpace(payload.Slug) ? payload.Slug : payload.Name);
        if (string.IsNullOrWhiteSpace(baseSlug))
        {
            baseSlug = $"san-pham-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}";
        }

        var uniqueSlug = await EnsureUniqueSlugAsync(baseSlug, null, cancellationToken);
        var sku = await EnsureUniqueSkuAsync(payload.Sku, payload.Category, cancellationToken);

        var productId = $"prod-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}";
        var validVariants = (payload.Variants ?? [])
            .Where(v => !string.IsNullOrWhiteSpace(v.Label))
            .ToList();

        var variants = validVariants.Count > 0
            ? validVariants.Select((v, idx) => new ProductVariant
            {
                Id = string.IsNullOrWhiteSpace(v.Id) || awaitVariantIdTakenSync(v.Id)
                    ? $"var-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{idx + 1}"
                    : v.Id.Trim(),
                ProductId = productId,
                Label = v.Label.Trim(),
                PriceAdjustment = v.PriceAdjustment,
                Stock = Math.Max(0, v.Stock)
            }).ToList()
            :
            [
                new ProductVariant
                {
                    Id = $"var-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-1",
                    ProductId = productId,
                    Label = "Tiêu chuẩn",
                    PriceAdjustment = 0,
                    Stock = Math.Max(0, payload.Stock)
                }
            ];

        // Ensure unique variant IDs against DB
        for (var i = 0; i < variants.Count; i++)
        {
            var vid = variants[i].Id;
            if (await _db.ProductVariants.AnyAsync(x => x.Id == vid, cancellationToken) ||
                variants.Take(i).Any(x => x.Id == vid))
            {
                variants[i].Id = $"var-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Random.Shared.Next(100, 999)}-{i + 1}";
            }
        }

        var totalStock = payload.Stock > 0
            ? payload.Stock
            : variants.Sum(v => v.Stock);

        var product = new Product
        {
            Id = productId,
            Name = payload.Name.Trim(),
            Slug = uniqueSlug,
            Sku = sku,
            Category = payload.Category,
            PetTarget = payload.PetTarget,
            Price = Math.Max(0, payload.Price),
            OriginalPrice = payload.OriginalPrice is > 0 ? payload.OriginalPrice : null,
            Stock = Math.Max(0, totalStock),
            ImageUrl = payload.ImageUrl.Trim(),
            ShortDescription = string.IsNullOrWhiteSpace(payload.ShortDescription)
                ? payload.Description.Trim()[..Math.Min(160, payload.Description.Trim().Length)]
                : payload.ShortDescription.Trim(),
            Description = string.IsNullOrWhiteSpace(payload.Description)
                ? payload.ShortDescription.Trim()
                : payload.Description.Trim(),
            Brand = string.IsNullOrWhiteSpace(payload.Brand) ? "PawPalace Select" : payload.Brand.Trim(),
            Rating = 5.0m,
            ReviewCount = 1,
            IsPublished = payload.IsPublished,
            IsFeatured = payload.IsFeatured ?? true,
            CreatedAt = now,
            UpdatedAt = now,
            Variants = variants
        };

        _db.Products.Add(product);
        await _db.SaveChangesAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetByIdOrSlug),
            new { idOrSlug = product.Id },
            ApiResponse<ProductDto>.Ok(product.ToDto(), "Thêm sản phẩm mới thành công"));
    }

    /// <summary>
    /// Cập nhật sản phẩm và đồng bộ thêm/sửa/xóa ProductVariants.
    /// </summary>
    [Authorize(Policy = "AdminWrite")]
    [HttpPut("{id}")]
    public async Task<ActionResult<ApiResponse<ProductDto?>>> Update(
        string id,
        [FromBody] UpdateProductDto payload,
        CancellationToken cancellationToken)
    {
        var product = await _db.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

        if (product is null)
        {
            return NotFound(ApiResponse<ProductDto?>.Fail("Không tìm thấy sản phẩm"));
        }

        if (!string.IsNullOrWhiteSpace(payload.Name))
        {
            product.Name = payload.Name.Trim();
        }

        if (!string.IsNullOrWhiteSpace(payload.Slug))
        {
            var normalizedSlug = SlugHelper.SlugifyVi(payload.Slug);
            if (!string.IsNullOrWhiteSpace(normalizedSlug) && normalizedSlug != product.Slug)
            {
                product.Slug = await EnsureUniqueSlugAsync(normalizedSlug, product.Id, cancellationToken);
            }
        }

        if (!string.IsNullOrWhiteSpace(payload.Sku) && payload.Sku.Trim() != product.Sku)
        {
            var trimmedSku = payload.Sku.Trim();
            var skuExists = await _db.Products.AnyAsync(p => p.Sku == trimmedSku && p.Id != product.Id, cancellationToken);
            if (!skuExists)
            {
                product.Sku = trimmedSku;
            }
        }

        if (payload.Category.HasValue) product.Category = payload.Category.Value;
        if (payload.PetTarget.HasValue) product.PetTarget = payload.PetTarget.Value;
        if (payload.Price.HasValue) product.Price = Math.Max(0, payload.Price.Value);
        if (payload.OriginalPrice.HasValue)
        {
            product.OriginalPrice = payload.OriginalPrice.Value > 0 ? payload.OriginalPrice.Value : null;
        }
        if (payload.Stock.HasValue) product.Stock = Math.Max(0, payload.Stock.Value);
        if (!string.IsNullOrWhiteSpace(payload.ImageUrl)) product.ImageUrl = payload.ImageUrl.Trim();
        if (payload.ShortDescription is not null) product.ShortDescription = payload.ShortDescription.Trim();
        if (payload.Description is not null) product.Description = payload.Description.Trim();
        if (!string.IsNullOrWhiteSpace(payload.Brand)) product.Brand = payload.Brand.Trim();
        if (payload.IsPublished.HasValue) product.IsPublished = payload.IsPublished.Value;
        if (payload.IsFeatured.HasValue) product.IsFeatured = payload.IsFeatured.Value;

        if (payload.Variants is not null)
        {
            var incoming = payload.Variants
                .Where(v => !string.IsNullOrWhiteSpace(v.Label))
                .ToList();

            var incomingIds = incoming
                .Where(v => !string.IsNullOrWhiteSpace(v.Id))
                .Select(v => v.Id.Trim())
                .ToHashSet(StringComparer.Ordinal);

            // Remove variants deleted in UI
            var toRemove = product.Variants
                .Where(existing => !incomingIds.Contains(existing.Id))
                .ToList();
            if (toRemove.Count > 0)
            {
                _db.ProductVariants.RemoveRange(toRemove);
            }

            // Update existing or add new variants
            for (var i = 0; i < incoming.Count; i++)
            {
                var v = incoming[i];
                var existing = product.Variants.FirstOrDefault(x => x.Id == v.Id);
                if (existing is not null)
                {
                    existing.Label = v.Label.Trim();
                    existing.PriceAdjustment = v.PriceAdjustment;
                    existing.Stock = Math.Max(0, v.Stock);
                }
                else
                {
                    var newId = string.IsNullOrWhiteSpace(v.Id)
                        ? $"var-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{i + 1}"
                        : v.Id.Trim();

                    if (await _db.ProductVariants.AnyAsync(x => x.Id == newId, cancellationToken))
                    {
                        newId = $"var-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Random.Shared.Next(100, 999)}-{i + 1}";
                    }

                    var newVariant = new ProductVariant
                    {
                        Id = newId,
                        ProductId = product.Id,
                        Label = v.Label.Trim(),
                        PriceAdjustment = v.PriceAdjustment,
                        Stock = Math.Max(0, v.Stock)
                    };
                    _db.ProductVariants.Add(newVariant);
                }
            }
        }

        product.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);

        return Ok(ApiResponse<ProductDto?>.Ok(product.ToDto(), "Cập nhật sản phẩm thành công"));
    }

    /// <summary>
    /// Bật/tắt nhanh trạng thái mở bán (isPublished).
    /// </summary>
    [Authorize(Policy = "AdminWrite")]
    [HttpPatch("{id}/publish")]
    public async Task<ActionResult<ApiResponse<ProductDto?>>> TogglePublish(
        string id,
        [FromBody] TogglePublishDto payload,
        CancellationToken cancellationToken)
    {
        var product = await _db.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

        if (product is null)
        {
            return NotFound(ApiResponse<ProductDto?>.Fail("Không tìm thấy sản phẩm"));
        }

        product.IsPublished = payload.IsPublished;
        product.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);

        var msg = product.IsPublished
            ? "Đã mở bán sản phẩm trên Storefront"
            : "Đã ẩn sản phẩm khỏi Storefront";

        return Ok(ApiResponse<ProductDto?>.Ok(product.ToDto(), msg));
    }

    /// <summary>
    /// Xóa sản phẩm khỏi hệ thống.
    /// </summary>
    [Authorize(Policy = "AdminWrite")]
    [HttpDelete("{id}")]
    public async Task<ActionResult<ApiResponse<bool>>> Delete(
        string id,
        CancellationToken cancellationToken)
    {
        var product = await _db.Products
            .Include(p => p.Variants)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

        if (product is null)
        {
            return NotFound(ApiResponse<bool>.Fail("Không tìm thấy sản phẩm"));
        }

        var hasOrderItems = await _db.OrderItems.AnyAsync(i => i.ProductId == id, cancellationToken);
        if (hasOrderItems)
        {
            return BadRequest(ApiResponse<bool>.Fail(
                "Không thể xóa sản phẩm đã phát sinh đơn hàng. Vui lòng tắt trạng thái mở bán (isPublished = false)."));
        }

        _db.Products.Remove(product);
        await _db.SaveChangesAsync(cancellationToken);

        return Ok(ApiResponse<bool>.Ok(true, "Đã xóa sản phẩm"));
    }

    /// <summary>
    /// Trừ tồn kho hàng loạt theo danh sách biến thể (tương thích productService.decrementStock).
    /// </summary>
    [HttpPost("decrement-stock")]
    public async Task<ActionResult<ApiResponse<bool>>> DecrementStock(
        [FromBody] DecrementStockRequestDto request,
        CancellationToken cancellationToken)
    {
        if (request.Items is null || request.Items.Count == 0)
        {
            return Ok(ApiResponse<bool>.Ok(true, "Không có sản phẩm cần cập nhật tồn kho"));
        }

        var productIds = request.Items.Select(i => i.ProductId).Distinct().ToList();
        var products = await _db.Products
            .Include(p => p.Variants)
            .Where(p => productIds.Contains(p.Id))
            .ToListAsync(cancellationToken);

        foreach (var item in request.Items)
        {
            var product = products.FirstOrDefault(p => p.Id == item.ProductId);
            if (product is null) continue;

            var variant = product.Variants.FirstOrDefault(
                v => string.Equals(v.Label, item.VariantLabel, StringComparison.OrdinalIgnoreCase));

            if (variant is not null)
            {
                variant.Stock = Math.Max(0, variant.Stock - item.Quantity);
            }

            product.Stock = Math.Max(0, product.Stock - item.Quantity);
            product.UpdatedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync(cancellationToken);
        return Ok(ApiResponse<bool>.Ok(true, "Đã cập nhật tồn kho tự động"));
    }

    private static bool awaitVariantIdTakenSync(string id) => string.IsNullOrWhiteSpace(id);

    private async Task<string> EnsureUniqueSlugAsync(
        string baseSlug,
        string? excludeProductId,
        CancellationToken cancellationToken)
    {
        var candidate = baseSlug;
        var suffix = 2;

        while (await _db.Products.AnyAsync(
            p => p.Slug == candidate && (excludeProductId == null || p.Id != excludeProductId),
            cancellationToken))
        {
            candidate = $"{baseSlug}-{suffix}";
            suffix++;
        }

        return candidate;
    }

    private async Task<string> EnsureUniqueSkuAsync(
        string? requestedSku,
        ProductCategory category,
        CancellationToken cancellationToken)
    {
        if (!string.IsNullOrWhiteSpace(requestedSku))
        {
            var trimmed = requestedSku.Trim().ToUpperInvariant();
            if (!await _db.Products.AnyAsync(p => p.Sku == trimmed, cancellationToken))
            {
                return trimmed;
            }
        }

        var catPrefix = category switch
        {
            ProductCategory.Food => "FOOD",
            ProductCategory.Grooming => "GRM",
            ProductCategory.Apparel => "APP",
            ProductCategory.Toys => "TOY",
            _ => "GEN"
        };

        while (true)
        {
            var candidate = $"PP-{catPrefix}-{Random.Shared.Next(100, 999)}";
            if (!await _db.Products.AnyAsync(p => p.Sku == candidate, cancellationToken))
            {
                return candidate;
            }
        }
    }
}
