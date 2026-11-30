using PawPalace.Api.Entities;

namespace PawPalace.Api.DTOs.Reports;

public class ReportOverviewDto
{
    public int TotalProducts { get; set; }
    public int PublishedProducts { get; set; }
    public int HiddenProducts { get; set; }
    public int TotalBookings { get; set; }
    public int PendingBookings { get; set; }
    public int TotalOrders { get; set; }
    public int PendingOrders { get; set; }
    public int TotalPets { get; set; }
    public int ReturningPets { get; set; }
    public decimal RetentionRate { get; set; }
    public decimal ShopRevenue { get; set; }
    public decimal SpaRevenue { get; set; }
    public decimal HotelRevenue { get; set; }
    public decimal TotalRevenue { get; set; }
    public decimal GrossProfit { get; set; }
}

public class ReportTimePointDto
{
    public string Key { get; set; } = string.Empty;
    public string Label { get; set; } = string.Empty;
    public string FullLabel { get; set; } = string.Empty;
    public decimal ShopRevenue { get; set; }
    public decimal SpaRevenue { get; set; }
    public decimal HotelRevenue { get; set; }
    public decimal TotalRevenue { get; set; }
    public decimal GrossProfit { get; set; }
    public int OrderCount { get; set; }
    public int BookingCount { get; set; }
    public int TotalCustomers { get; set; }
}

public class TopProductPerformanceDto
{
    public string ProductId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public string ImageUrl { get; set; } = string.Empty;
    public ProductCategory Category { get; set; }
    public int UnitsSold { get; set; }
    public decimal Revenue { get; set; }
}

public class TopServicePerformanceDto
{
    public string ServiceId { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public BookingType Type { get; set; }
    public int BookingCount { get; set; }
    public decimal Revenue { get; set; }
}

public class ReportSummaryDto
{
    public string Granularity { get; set; } = "day";
    public List<ReportTimePointDto> Points { get; set; } = new();
    public decimal TotalRevenue { get; set; }
    public decimal GrossProfit { get; set; }
    public decimal GrowthPercent { get; set; }
    public decimal ShopRevenue { get; set; }
    public decimal SpaRevenue { get; set; }
    public decimal HotelRevenue { get; set; }
    public decimal ServiceRevenue { get; set; }
    public decimal ShopSharePct { get; set; }
    public decimal ServiceSharePct { get; set; }
    public int TotalOrders { get; set; }
    public int TotalBookings { get; set; }
    public int TotalCustomers { get; set; }
    public decimal Aov { get; set; }
    public decimal RetentionRate { get; set; }
    public int ReturningPetsCount { get; set; }
    public int TotalPetsCount { get; set; }
    public List<TopProductPerformanceDto> TopProducts { get; set; } = new();
    public List<TopServicePerformanceDto> TopServices { get; set; } = new();
}
