using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PawPalace.Api.Data;
using PawPalace.Api.DTOs.Common;
using PawPalace.Api.DTOs.Orders;
using PawPalace.Api.Entities;
using PawPalace.Api.Entities.Shop;
using PawPalace.Api.Services;

namespace PawPalace.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class OrdersController : ControllerBase
{
    private readonly ShopDbContext _db;

    public OrdersController(ShopDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// Lấy danh sách đơn hàng kèm items (hỗ trợ lọc theo status, search).
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<OrderDto>>>> GetAll(
        [FromQuery] string? status,
        [FromQuery] string? search,
        CancellationToken cancellationToken)
    {
        var query = _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) &&
            !string.Equals(status, "all", StringComparison.OrdinalIgnoreCase) &&
            Enum.TryParse<OrderStatus>(status.Trim().Replace("_", string.Empty), true, out var parsedStatus))
        {
            query = query.Where(o => o.Status == parsedStatus);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var kw = search.Trim().ToLower();
            query = query.Where(o =>
                o.OrderCode.ToLower().Contains(kw) ||
                o.CustomerName.ToLower().Contains(kw) ||
                o.CustomerPhone.Contains(kw) ||
                o.ShippingAddress.ToLower().Contains(kw));
        }

        var orders = await query
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(cancellationToken);

        return Ok(ApiResponse<List<OrderDto>>.Ok(
            orders.Select(o => o.ToDto()).ToList(),
            "Lấy danh sách đơn hàng thành công"));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<ApiResponse<OrderDto?>>> GetById(
        string id,
        CancellationToken cancellationToken)
    {
        var order = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id || o.OrderCode == id, cancellationToken);

        if (order is null)
        {
            return NotFound(ApiResponse<OrderDto?>.Fail("Không tìm thấy đơn hàng"));
        }

        return Ok(ApiResponse<OrderDto?>.Ok(order.ToDto(), "Thành công"));
    }

    /// <summary>
    /// Tạo đơn hàng mới trong Database Transaction: kiểm tra tồn kho từng biến thể, trừ tồn kho thật, tính tổng tiền và tự sinh mã PP-ORD-xxxx.
    /// </summary>
    [HttpPost]
    public async Task<ActionResult<ApiResponse<OrderDto?>>> Create(
        [FromBody] CreateOrderDto payload,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(payload.CustomerName) ||
            string.IsNullOrWhiteSpace(payload.CustomerPhone) ||
            string.IsNullOrWhiteSpace(payload.ShippingAddress))
        {
            return BadRequest(ApiResponse<OrderDto?>.Fail(
                "Vui lòng điền đầy đủ họ tên, số điện thoại và địa chỉ giao hàng."));
        }

        if (payload.Items is null || payload.Items.Count == 0)
        {
            return BadRequest(ApiResponse<OrderDto?>.Fail(
                "Đơn hàng phải có ít nhất 1 sản phẩm."));
        }

        await using var tx = await _db.Database.BeginTransactionAsync(cancellationToken);

        try
        {
            var productIds = payload.Items.Select(i => i.ProductId).Distinct().ToList();
            var products = await _db.Products
                .Include(p => p.Variants)
                .Where(p => productIds.Contains(p.Id))
                .ToListAsync(cancellationToken);

            var orderId = $"ord-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Random.Shared.Next(10, 99)}";
            var orderItems = new List<OrderItem>();
            decimal computedSubtotal = 0;

            foreach (var reqItem in payload.Items)
            {
                if (reqItem.Quantity <= 0)
                {
                    await tx.RollbackAsync(cancellationToken);
                    return BadRequest(ApiResponse<OrderDto?>.Fail(
                        $"Số lượng sản phẩm '{reqItem.ProductName}' phải lớn hơn 0."));
                }

                var product = products.FirstOrDefault(p => p.Id == reqItem.ProductId);
                if (product is null)
                {
                    await tx.RollbackAsync(cancellationToken);
                    return BadRequest(ApiResponse<OrderDto?>.Fail(
                        $"Sản phẩm '{reqItem.ProductName}' (ID: {reqItem.ProductId}) không tồn tại trong hệ thống."));
                }

                var variant = product.Variants.FirstOrDefault(v =>
                    string.Equals(v.Label.Trim(), reqItem.VariantLabel.Trim(), StringComparison.OrdinalIgnoreCase));

                if (variant is not null)
                {
                    if (variant.Stock < reqItem.Quantity)
                    {
                        await tx.RollbackAsync(cancellationToken);
                        return BadRequest(ApiResponse<OrderDto?>.Fail(
                            $"Sản phẩm '{product.Name}' ({variant.Label}) không đủ tồn kho (còn {variant.Stock}, yêu cầu {reqItem.Quantity})."));
                    }

                    variant.Stock -= reqItem.Quantity;
                }
                else
                {
                    if (product.Stock < reqItem.Quantity)
                    {
                        await tx.RollbackAsync(cancellationToken);
                        return BadRequest(ApiResponse<OrderDto?>.Fail(
                            $"Sản phẩm '{product.Name}' không đủ tồn kho (còn {product.Stock}, yêu cầu {reqItem.Quantity})."));
                    }
                }

                product.Stock = product.Variants.Count > 0
                    ? product.Variants.Sum(v => v.Stock)
                    : Math.Max(0, product.Stock - reqItem.Quantity);
                product.UpdatedAt = DateTime.UtcNow;

                var unitPrice = variant is not null
                    ? Math.Max(0, product.Price + variant.PriceAdjustment)
                    : (reqItem.UnitPrice > 0 ? reqItem.UnitPrice : product.Price);

                computedSubtotal += unitPrice * reqItem.Quantity;

                orderItems.Add(new OrderItem
                {
                    Id = Guid.NewGuid(),
                    OrderId = orderId,
                    ProductId = product.Id,
                    ProductName = string.IsNullOrWhiteSpace(reqItem.ProductName) ? product.Name : reqItem.ProductName.Trim(),
                    ProductSlug = string.IsNullOrWhiteSpace(reqItem.ProductSlug) ? product.Slug : reqItem.ProductSlug.Trim(),
                    ImageUrl = string.IsNullOrWhiteSpace(reqItem.ImageUrl) ? product.ImageUrl : reqItem.ImageUrl.Trim(),
                    VariantLabel = variant?.Label ?? reqItem.VariantLabel.Trim(),
                    UnitPrice = unitPrice,
                    Quantity = reqItem.Quantity
                });
            }

            var shippingFee = payload.ShippingFee >= 0
                ? payload.ShippingFee
                : (computedSubtotal >= 500000 ? 0 : 30000);
            var totalAmount = computedSubtotal + shippingFee;

            var orderCode = await GenerateUniqueOrderCodeAsync(cancellationToken);
            var order = new Order
            {
                Id = orderId,
                OrderCode = orderCode,
                CustomerName = payload.CustomerName.Trim(),
                CustomerPhone = SlugHelper.NormalizePhone(payload.CustomerPhone),
                ShippingAddress = payload.ShippingAddress.Trim(),
                Note = string.IsNullOrWhiteSpace(payload.Note) ? null : payload.Note.Trim(),
                PaymentMethod = payload.PaymentMethod,
                Subtotal = computedSubtotal,
                ShippingFee = shippingFee,
                TotalAmount = totalAmount,
                Status = OrderStatus.Pending,
                CreatedAt = DateTime.UtcNow,
                Items = orderItems
            };

            _db.Orders.Add(order);
            await _db.SaveChangesAsync(cancellationToken);
            await tx.CommitAsync(cancellationToken);

            return CreatedAtAction(
                nameof(GetById),
                new { id = order.Id },
                ApiResponse<OrderDto?>.Ok(order.ToDto(), "Tạo đơn hàng thành công"));
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }
    }

    /// <summary>
    /// Cập nhật trạng thái đơn hàng. Tự động hoàn lại tồn kho nếu đơn chuyển sang trạng thái 'cancelled'.
    /// </summary>
    [Authorize(Policy = "AdminWrite")]
    [HttpPatch("{id}/status")]
    public async Task<ActionResult<ApiResponse<OrderDto?>>> UpdateStatus(
        string id,
        [FromBody] UpdateOrderStatusDto payload,
        CancellationToken cancellationToken)
    {
        var order = await _db.Orders
            .Include(o => o.Items)
            .FirstOrDefaultAsync(o => o.Id == id, cancellationToken);

        if (order is null)
        {
            return NotFound(ApiResponse<OrderDto?>.Fail("Không tìm thấy đơn hàng"));
        }

        if (order.Status == payload.Status)
        {
            return Ok(ApiResponse<OrderDto?>.Ok(order.ToDto(), "Trạng thái đơn hàng không thay đổi"));
        }

        await using var tx = await _db.Database.BeginTransactionAsync(cancellationToken);

        try
        {
            var wasCancelled = order.Status == OrderStatus.Cancelled;
            var willBeCancelled = payload.Status == OrderStatus.Cancelled;

            if (!wasCancelled && willBeCancelled)
            {
                // Hoàn lại tồn kho khi hủy đơn
                await AdjustStockForOrderItemsAsync(order.Items, restore: true, cancellationToken);
            }
            else if (wasCancelled && !willBeCancelled)
            {
                // Khôi phục đơn đã hủy -> kiểm tra và trừ tồn kho trở lại
                var error = await AdjustStockForOrderItemsAsync(order.Items, restore: false, cancellationToken);
                if (error is not null)
                {
                    await tx.RollbackAsync(cancellationToken);
                    return BadRequest(ApiResponse<OrderDto?>.Fail(error));
                }
            }

            order.Status = payload.Status;
            await _db.SaveChangesAsync(cancellationToken);
            await tx.CommitAsync(cancellationToken);

            var msg = willBeCancelled
                ? "Đã hủy đơn hàng và hoàn lại tồn kho"
                : "Cập nhật trạng thái đơn hàng thành công";

            return Ok(ApiResponse<OrderDto?>.Ok(order.ToDto(), msg));
        }
        catch
        {
            await tx.RollbackAsync(cancellationToken);
            throw;
        }
    }

    private async Task<string?> AdjustStockForOrderItemsAsync(
        ICollection<OrderItem> items,
        bool restore,
        CancellationToken cancellationToken)
    {
        var productIds = items.Select(i => i.ProductId).Distinct().ToList();
        var products = await _db.Products
            .Include(p => p.Variants)
            .Where(p => productIds.Contains(p.Id))
            .ToListAsync(cancellationToken);

        foreach (var item in items)
        {
            var product = products.FirstOrDefault(p => p.Id == item.ProductId);
            if (product is null) continue;

            var variant = product.Variants.FirstOrDefault(v =>
                string.Equals(v.Label.Trim(), item.VariantLabel.Trim(), StringComparison.OrdinalIgnoreCase));

            if (restore)
            {
                if (variant is not null)
                {
                    variant.Stock += item.Quantity;
                }
                product.Stock = product.Variants.Count > 0
                    ? product.Variants.Sum(v => v.Stock)
                    : product.Stock + item.Quantity;
            }
            else
            {
                if (variant is not null)
                {
                    if (variant.Stock < item.Quantity)
                    {
                        return $"Không thể mở lại đơn: '{product.Name}' ({variant.Label}) chỉ còn {variant.Stock} sản phẩm.";
                    }
                    variant.Stock -= item.Quantity;
                }
                else if (product.Stock < item.Quantity)
                {
                    return $"Không thể mở lại đơn: '{product.Name}' chỉ còn {product.Stock} sản phẩm.";
                }

                product.Stock = product.Variants.Count > 0
                    ? product.Variants.Sum(v => v.Stock)
                    : Math.Max(0, product.Stock - item.Quantity);
            }

            product.UpdatedAt = DateTime.UtcNow;
        }

        return null;
    }

    private async Task<string> GenerateUniqueOrderCodeAsync(CancellationToken cancellationToken)
    {
        while (true)
        {
            var code = $"PP-ORD-{Random.Shared.Next(1000, 9999)}";
            var exists = await _db.Orders.AnyAsync(o => o.OrderCode == code, cancellationToken);
            if (!exists)
            {
                return code;
            }
        }
    }
}
