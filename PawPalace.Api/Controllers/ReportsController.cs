using System.Globalization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PawPalace.Api.Data;
using PawPalace.Api.DTOs.Common;
using PawPalace.Api.DTOs.Reports;
using PawPalace.Api.Entities;

namespace PawPalace.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class ReportsController : ControllerBase
{
    private readonly ShopDbContext _db;

    public ReportsController(ShopDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// KPI tổng quan thời gian thực từ PostgreSQL cho trang /admin Dashboard.
    /// </summary>
    [HttpGet("overview")]
    public async Task<ActionResult<ApiResponse<ReportOverviewDto>>> GetOverview(
        CancellationToken cancellationToken)
    {
        var products = await _db.Products.AsNoTracking().ToListAsync(cancellationToken);
        var bookings = await _db.Bookings.AsNoTracking().ToListAsync(cancellationToken);
        var orders = await _db.Orders.AsNoTracking().ToListAsync(cancellationToken);
        var pets = await _db.PetProfiles.AsNoTracking().ToListAsync(cancellationToken);

        var validOrders = orders.Where(o => o.Status != OrderStatus.Cancelled).ToList();
        var validBookings = bookings.Where(b => b.Status != BookingStatus.Cancelled).ToList();

        var shopRev = validOrders.Sum(o => o.TotalAmount);
        var spaRev = validBookings.Where(b => b.Type == BookingType.Spa).Sum(b => b.EstimatedPrice);
        var hotelRev = validBookings.Where(b => b.Type == BookingType.Hotel).Sum(b => b.EstimatedPrice);
        var totalRev = shopRev + spaRev + hotelRev;
        var grossProfit = CalcGrossProfit(shopRev, spaRev, hotelRev);

        var totalPets = pets.Count;
        var returningPets = pets.Count(p => p.VisitCount >= 2);
        var retentionRate = totalPets > 0
            ? Math.Round((decimal)returningPets / totalPets * 100m, 1)
            : 0m;

        var overview = new ReportOverviewDto
        {
            TotalProducts = products.Count,
            PublishedProducts = products.Count(p => p.IsPublished),
            HiddenProducts = products.Count(p => !p.IsPublished),
            TotalBookings = bookings.Count,
            PendingBookings = bookings.Count(b => b.Status == BookingStatus.Pending),
            TotalOrders = orders.Count,
            PendingOrders = orders.Count(o => o.Status == OrderStatus.Pending),
            TotalPets = totalPets,
            ReturningPets = returningPets,
            RetentionRate = retentionRate,
            ShopRevenue = shopRev,
            SpaRevenue = spaRev,
            HotelRevenue = hotelRev,
            TotalRevenue = totalRev,
            GrossProfit = grossProfit
        };

        return Ok(ApiResponse<ReportOverviewDto>.Ok(overview, "Lấy chỉ số KPI tổng quan thành công"));
    }

    /// <summary>
    /// Báo cáo tổng hợp đa chiều từ PostgreSQL cho /admin/reports theo day | week | month | year | custom.
    /// </summary>
    [HttpGet("summary")]
    public async Task<ActionResult<ApiResponse<ReportSummaryDto>>> GetSummary(
        [FromQuery] string granularity = "day",
        [FromQuery] string range = "7d",
        [FromQuery] string? startDate = null,
        [FromQuery] string? endDate = null,
        CancellationToken cancellationToken = default)
    {
        var normalizedGranularity = (granularity ?? "day").Trim().ToLowerInvariant();
        if (normalizedGranularity is not ("day" or "week" or "month" or "year" or "custom"))
        {
            normalizedGranularity = "day";
        }

        var orders = await _db.Orders
            .AsNoTracking()
            .Include(o => o.Items)
            .Where(o => o.Status != OrderStatus.Cancelled)
            .ToListAsync(cancellationToken);

        var bookings = await _db.Bookings
            .AsNoTracking()
            .Where(b => b.Status != BookingStatus.Cancelled)
            .ToListAsync(cancellationToken);

        var products = await _db.Products.AsNoTracking().ToListAsync(cancellationToken);
        var pets = await _db.PetProfiles.AsNoTracking().ToListAsync(cancellationToken);

        var points = BuildTimeSeriesPoints(
            normalizedGranularity,
            range,
            startDate,
            endDate,
            orders,
            bookings);

        var shopRevenue = points.Sum(p => p.ShopRevenue);
        var spaRevenue = points.Sum(p => p.SpaRevenue);
        var hotelRevenue = points.Sum(p => p.HotelRevenue);
        var serviceRevenue = spaRevenue + hotelRevenue;
        var totalRevenue = shopRevenue + serviceRevenue;
        var grossProfit = points.Sum(p => p.GrossProfit);
        var totalOrders = points.Sum(p => p.OrderCount);
        var totalBookings = points.Sum(p => p.BookingCount);
        var totalCustomers = totalOrders + totalBookings;
        var aov = totalCustomers > 0 ? Math.Round(totalRevenue / totalCustomers, 0) : 0m;

        var shopSharePct = totalRevenue > 0 ? Math.Round(shopRevenue / totalRevenue * 100m, 1) : 0m;
        var serviceSharePct = totalRevenue > 0 ? Math.Round(serviceRevenue / totalRevenue * 100m, 1) : 0m;

        // Calculate real growth comparing second half vs first half of period buckets
        var growthPercent = CalculatePeriodGrowth(points);

        // Pet CRM retention rate (visitCount >= 2)
        var totalPetsCount = pets.Count;
        var returningPetsCount = pets.Count(p => p.VisitCount >= 2);
        var retentionRate = totalPetsCount > 0
            ? Math.Round((decimal)returningPetsCount / totalPetsCount * 100m, 1)
            : 0m;

        // Top selling products directly aggregated from PostgreSQL OrderItems
        var productDict = products.ToDictionary(p => p.Id);
        var topProducts = orders
            .SelectMany(o => o.Items)
            .GroupBy(i => i.ProductId)
            .Select(g =>
            {
                productDict.TryGetValue(g.Key, out var prod);
                var first = g.First();
                return new TopProductPerformanceDto
                {
                    ProductId = g.Key,
                    Name = prod?.Name ?? first.ProductName,
                    ImageUrl = prod?.ImageUrl ?? first.ImageUrl,
                    Category = prod?.Category ?? ProductCategory.Food,
                    UnitsSold = g.Sum(x => x.Quantity),
                    Revenue = g.Sum(x => x.UnitPrice * x.Quantity)
                };
            })
            .OrderByDescending(p => p.Revenue)
            .Take(5)
            .ToList();

        // Top services & rooms directly aggregated from PostgreSQL Bookings
        var topServices = bookings
            .GroupBy(b => new { b.ServiceId, b.ServiceName, b.Type })
            .Select(g => new TopServicePerformanceDto
            {
                ServiceId = g.Key.ServiceId,
                Name = g.Key.ServiceName,
                Type = g.Key.Type,
                BookingCount = g.Count(),
                Revenue = g.Sum(x => x.EstimatedPrice)
            })
            .OrderByDescending(s => s.Revenue)
            .Take(5)
            .ToList();

        var summary = new ReportSummaryDto
        {
            Granularity = normalizedGranularity,
            Points = points,
            TotalRevenue = totalRevenue,
            GrossProfit = grossProfit,
            GrowthPercent = growthPercent,
            ShopRevenue = shopRevenue,
            SpaRevenue = spaRevenue,
            HotelRevenue = hotelRevenue,
            ServiceRevenue = serviceRevenue,
            ShopSharePct = shopSharePct,
            ServiceSharePct = serviceSharePct,
            TotalOrders = totalOrders,
            TotalBookings = totalBookings,
            TotalCustomers = totalCustomers,
            Aov = aov,
            RetentionRate = retentionRate,
            ReturningPetsCount = returningPetsCount,
            TotalPetsCount = totalPetsCount,
            TopProducts = topProducts,
            TopServices = topServices
        };

        return Ok(ApiResponse<ReportSummaryDto>.Ok(summary, "Tổng hợp báo cáo kinh doanh thành công"));
    }

    private static List<ReportTimePointDto> BuildTimeSeriesPoints(
        string granularity,
        string range,
        string? startDate,
        string? endDate,
        List<Entities.Shop.Order> orders,
        List<Entities.Shop.Booking> bookings)
    {
        var points = new List<ReportTimePointDto>();
        var latestOrderDate = orders.Count > 0 ? DateOnly.FromDateTime(orders.Max(o => o.CreatedAt)) : DateOnly.FromDateTime(DateTime.UtcNow);
        var latestBookingDate = bookings.Count > 0 ? bookings.Max(b => b.AppointmentDate) : DateOnly.FromDateTime(DateTime.UtcNow);
        var anchor = latestOrderDate > latestBookingDate ? latestOrderDate : latestBookingDate;

        if (granularity == "day")
        {
            var days = string.Equals(range, "30d", StringComparison.OrdinalIgnoreCase) ? 30 : 7;
            for (var i = days - 1; i >= 0; i--)
            {
                var day = anchor.AddDays(-i);
                var dayOrders = orders.Where(o => DateOnly.FromDateTime(o.CreatedAt) == day).ToList();
                var dayBookings = bookings.Where(b => b.AppointmentDate == day).ToList();

                points.Add(MakePoint(
                    day.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                    day.ToString("dd/MM", CultureInfo.InvariantCulture),
                    $"Ngày {day:dd/MM/yyyy}",
                    dayOrders,
                    dayBookings));
            }
        }
        else if (granularity == "week")
        {
            for (var w = 7; w >= 0; w--)
            {
                var weekEnd = anchor.AddDays(-w * 7);
                var weekStart = weekEnd.AddDays(-6);
                var weekNum = 8 - w;

                var wOrders = orders.Where(o =>
                {
                    var d = DateOnly.FromDateTime(o.CreatedAt);
                    return d >= weekStart && d <= weekEnd;
                }).ToList();

                var wBookings = bookings.Where(b =>
                    b.AppointmentDate >= weekStart && b.AppointmentDate <= weekEnd).ToList();

                points.Add(MakePoint(
                    $"W{weekNum}",
                    $"Tuần {weekNum}",
                    $"Tuần {weekNum} ({weekStart:dd/MM} – {weekEnd:dd/MM})",
                    wOrders,
                    wBookings));
            }
        }
        else if (granularity == "month")
        {
            var year = anchor.Year;
            for (var m = 1; m <= 12; m++)
            {
                var mOrders = orders.Where(o => o.CreatedAt.Year == year && o.CreatedAt.Month == m).ToList();
                var mBookings = bookings.Where(b => b.AppointmentDate.Year == year && b.AppointmentDate.Month == m).ToList();

                points.Add(MakePoint(
                    $"{year}-{m:D2}",
                    $"T{m}",
                    $"Tháng {m:D2}/{year}",
                    mOrders,
                    mBookings));
            }
        }
        else if (granularity == "year")
        {
            var currentYear = anchor.Year;
            for (var y = currentYear - 2; y <= currentYear; y++)
            {
                var yOrders = orders.Where(o => o.CreatedAt.Year == y).ToList();
                var yBookings = bookings.Where(b => b.AppointmentDate.Year == y).ToList();

                points.Add(MakePoint(
                    y.ToString(CultureInfo.InvariantCulture),
                    $"Năm {y}",
                    $"Tổng kết Năm {y}",
                    yOrders,
                    yBookings));
            }
        }
        else
        {
            var start = DateOnly.TryParse(startDate, out var parsedStart) ? parsedStart : anchor.AddDays(-13);
            var end = DateOnly.TryParse(endDate, out var parsedEnd) ? parsedEnd : anchor;
            if (end < start) end = start;
            if (end.DayNumber - start.DayNumber > 60) end = start.AddDays(60);

            for (var d = start; d <= end; d = d.AddDays(1))
            {
                var dOrders = orders.Where(o => DateOnly.FromDateTime(o.CreatedAt) == d).ToList();
                var dBookings = bookings.Where(b => b.AppointmentDate == d).ToList();

                points.Add(MakePoint(
                    d.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
                    d.ToString("dd/MM", CultureInfo.InvariantCulture),
                    $"Ngày {d:dd/MM/yyyy}",
                    dOrders,
                    dBookings));
            }
        }

        return points;
    }

    private static ReportTimePointDto MakePoint(
        string key,
        string label,
        string fullLabel,
        List<Entities.Shop.Order> bucketOrders,
        List<Entities.Shop.Booking> bucketBookings)
    {
        var shopRev = bucketOrders.Sum(o => o.TotalAmount);
        var spaRev = bucketBookings.Where(b => b.Type == BookingType.Spa).Sum(b => b.EstimatedPrice);
        var hotelRev = bucketBookings.Where(b => b.Type == BookingType.Hotel).Sum(b => b.EstimatedPrice);
        var totalRev = shopRev + spaRev + hotelRev;

        return new ReportTimePointDto
        {
            Key = key,
            Label = label,
            FullLabel = fullLabel,
            ShopRevenue = shopRev,
            SpaRevenue = spaRev,
            HotelRevenue = hotelRev,
            TotalRevenue = totalRev,
            GrossProfit = CalcGrossProfit(shopRev, spaRev, hotelRev),
            OrderCount = bucketOrders.Count,
            BookingCount = bucketBookings.Count,
            TotalCustomers = bucketOrders.Count + bucketBookings.Count
        };
    }

    private static decimal CalcGrossProfit(decimal shop, decimal spa, decimal hotel) =>
        Math.Round(shop * 0.38m + spa * 0.68m + hotel * 0.72m, 0);

    private static decimal CalculatePeriodGrowth(List<ReportTimePointDto> points)
    {
        if (points.Count < 2) return 0m;
        var mid = points.Count / 2;
        var prevSum = points.Take(mid).Sum(p => p.TotalRevenue);
        var currSum = points.Skip(mid).Sum(p => p.TotalRevenue);
        if (prevSum <= 0) return currSum > 0 ? 100m : 0m;
        return Math.Round((currSum - prevSum) / prevSum * 100m, 1);
    }
}
