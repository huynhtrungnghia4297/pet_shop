using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PawPalace.Api.Data;
using PawPalace.Api.DTOs.Bookings;
using PawPalace.Api.DTOs.Common;
using PawPalace.Api.Entities;
using PawPalace.Api.Services;

namespace PawPalace.Api.Controllers;

[ApiController]
[Route("api")]
public sealed class ServicesAndRoomsController : ControllerBase
{
    private readonly ShopDbContext _db;

    public ServicesAndRoomsController(ShopDbContext db)
    {
        _db = db;
    }

    /// <summary>
    /// Lấy danh sách các gói dịch vụ Spa & Grooming (hỗ trợ filter theo species: dog | cat).
    /// </summary>
    [HttpGet("spa-packages")]
    public async Task<ActionResult<ApiResponse<List<SpaServicePackageDto>>>> GetSpaPackages(
        [FromQuery] string? species,
        CancellationToken cancellationToken)
    {
        var query = _db.SpaServicePackages.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(species) &&
            !string.Equals(species, "all", StringComparison.OrdinalIgnoreCase) &&
            Enum.TryParse<PetSpecies>(species.Trim(), true, out var parsedSpecies))
        {
            query = query.Where(s => s.PetSpecies == parsedSpecies);
        }

        var packages = await query
            .OrderByDescending(s => s.Popular)
            .ThenBy(s => s.Id)
            .ToListAsync(cancellationToken);

        return Ok(ApiResponse<List<SpaServicePackageDto>>.Ok(
            packages.Select(p => p.ToDto()).ToList(),
            "Lấy danh sách gói dịch vụ Spa thành công"));
    }

    /// <summary>
    /// Lấy danh sách các hạng phòng Khách sạn Thú cưng kèm galleryImages và detailedAmenities.
    /// </summary>
    [HttpGet("hotel-rooms")]
    public async Task<ActionResult<ApiResponse<List<HotelRoomTierDto>>>> GetHotelRooms(
        CancellationToken cancellationToken)
    {
        var rooms = await _db.HotelRoomTiers
            .AsNoTracking()
            .OrderBy(r => r.PricePerNight)
            .ToListAsync(cancellationToken);

        return Ok(ApiResponse<List<HotelRoomTierDto>>.Ok(
            rooms.Select(r => r.ToDto()).ToList(),
            "Lấy danh sách hạng phòng Khách sạn thú cưng thành công"));
    }
}
