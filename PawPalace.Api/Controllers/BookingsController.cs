using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PawPalace.Api.Data;
using PawPalace.Api.DTOs.Bookings;
using PawPalace.Api.DTOs.Common;
using PawPalace.Api.Entities;
using PawPalace.Api.Entities.Shop;
using PawPalace.Api.Services;

namespace PawPalace.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class BookingsController : ControllerBase
{
    private readonly ShopDbContext _db;
    private readonly IPetCrmSyncService _petCrmSync;

    public BookingsController(
        ShopDbContext db,
        IPetCrmSyncService petCrmSync)
    {
        _db = db;
        _petCrmSync = petCrmSync;
    }

    /// <summary>
    /// Lấy danh sách lịch hẹn Spa & Khách sạn (hỗ trợ lọc theo status, serviceType/type, search).
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<BookingDto>>>> GetAll(
        [FromQuery] string? status,
        [FromQuery] string? serviceType,
        [FromQuery] string? type,
        [FromQuery] string? search,
        CancellationToken cancellationToken)
    {
        var query = _db.Bookings.AsNoTracking().AsQueryable();

        if (!string.IsNullOrWhiteSpace(status) &&
            !string.Equals(status, "all", StringComparison.OrdinalIgnoreCase) &&
            Enum.TryParse<BookingStatus>(status.Trim().Replace("_", string.Empty), true, out var parsedStatus))
        {
            query = query.Where(b => b.Status == parsedStatus);
        }

        var typeParam = !string.IsNullOrWhiteSpace(serviceType) ? serviceType : type;
        if (!string.IsNullOrWhiteSpace(typeParam) &&
            !string.Equals(typeParam, "all", StringComparison.OrdinalIgnoreCase) &&
            Enum.TryParse<BookingType>(typeParam.Trim(), true, out var parsedType))
        {
            query = query.Where(b => b.Type == parsedType);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var kw = search.Trim().ToLower();
            query = query.Where(b =>
                b.BookingCode.ToLower().Contains(kw) ||
                b.PetName.ToLower().Contains(kw) ||
                b.PetBreed.ToLower().Contains(kw) ||
                b.OwnerName.ToLower().Contains(kw) ||
                b.OwnerPhone.Contains(kw) ||
                b.ServiceName.ToLower().Contains(kw));
        }

        var bookings = await query
            .OrderByDescending(b => b.CreatedAt)
            .ToListAsync(cancellationToken);

        return Ok(ApiResponse<List<BookingDto>>.Ok(
            bookings.Select(b => b.ToDto()).ToList(),
            "Lấy danh sách lịch hẹn thành công"));
    }

    [HttpGet("{id}")]
    public async Task<ActionResult<ApiResponse<BookingDto?>>> GetById(
        string id,
        CancellationToken cancellationToken)
    {
        var booking = await _db.Bookings
            .AsNoTracking()
            .FirstOrDefaultAsync(b => b.Id == id || b.BookingCode == id, cancellationToken);

        if (booking is null)
        {
            return NotFound(ApiResponse<BookingDto?>.Fail("Không tìm thấy lịch hẹn"));
        }

        return Ok(ApiResponse<BookingDto?>.Ok(booking.ToDto(), "Thành công"));
    }

    /// <summary>
    /// Đặt lịch Spa / Khách sạn mới, tự sinh mã PP-SPA-xxxx / PP-HTL-xxxx và tự động đồng bộ Hồ sơ Thú cưng (Pet CRM).
    /// </summary>
    [HttpPost]
    public async Task<ActionResult<ApiResponse<BookingDto>>> Create(
        [FromBody] CreateBookingDto payload,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(payload.PetName) ||
            string.IsNullOrWhiteSpace(payload.OwnerName) ||
            string.IsNullOrWhiteSpace(payload.OwnerPhone))
        {
            return BadRequest(ApiResponse<BookingDto>.Fail(
                "Vui lòng nhập đầy đủ tên thú cưng, họ tên và số điện thoại chủ nuôi."));
        }

        await using var tx = await _db.Database.BeginTransactionAsync(cancellationToken);

        var prefix = payload.Type == BookingType.Spa ? "PP-SPA" : "PP-HTL";
        var bookingCode = await GenerateUniqueBookingCodeAsync(prefix, cancellationToken);

        var booking = new Booking
        {
            Id = $"bk-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Random.Shared.Next(10, 99)}",
            BookingCode = bookingCode,
            Type = payload.Type,
            PetName = payload.PetName.Trim(),
            PetSpecies = payload.PetSpecies,
            PetBreed = string.IsNullOrWhiteSpace(payload.PetBreed) ? "Chưa rõ giống" : payload.PetBreed.Trim(),
            PetWeightKg = Math.Max(0.1m, payload.PetWeightKg),
            HealthNotes = string.IsNullOrWhiteSpace(payload.HealthNotes) ? null : payload.HealthNotes.Trim(),
            ServiceId = payload.ServiceId.Trim(),
            ServiceName = payload.ServiceName.Trim(),
            AppointmentDate = payload.AppointmentDate,
            AppointmentTime = string.IsNullOrWhiteSpace(payload.AppointmentTime) ? null : payload.AppointmentTime.Trim(),
            CheckOutDate = payload.CheckOutDate,
            Nights = payload.Nights,
            EstimatedPrice = Math.Max(0, payload.EstimatedPrice),
            OwnerName = payload.OwnerName.Trim(),
            OwnerPhone = SlugHelper.NormalizePhone(payload.OwnerPhone),
            OwnerEmail = string.IsNullOrWhiteSpace(payload.OwnerEmail) ? null : payload.OwnerEmail.Trim(),
            Status = BookingStatus.Pending,
            CreatedAt = DateTime.UtcNow
        };

        _db.Bookings.Add(booking);
        await _db.SaveChangesAsync(cancellationToken);

        // Tự động đồng bộ vào PetProfiles & PetVisitLogs
        await _petCrmSync.SyncFromBookingAsync(booking, cancellationToken: cancellationToken);

        await tx.CommitAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetById),
            new { id = booking.Id },
            ApiResponse<BookingDto>.Ok(booking.ToDto(), "Đặt lịch hẹn thành công"));
    }

    /// <summary>
    /// Cập nhật trạng thái lịch hẹn và tự động đồng bộ Pet CRM khi duyệt hoặc hoàn thành.
    /// </summary>
    [Authorize(Policy = "AdminWrite")]
    [HttpPatch("{id}/status")]
    public async Task<ActionResult<ApiResponse<BookingDto?>>> UpdateStatus(
        string id,
        [FromBody] UpdateBookingStatusDto payload,
        CancellationToken cancellationToken)
    {
        var booking = await _db.Bookings
            .FirstOrDefaultAsync(b => b.Id == id, cancellationToken);

        if (booking is null)
        {
            return NotFound(ApiResponse<BookingDto?>.Fail("Không tìm thấy lịch hẹn"));
        }

        await using var tx = await _db.Database.BeginTransactionAsync(cancellationToken);

        booking.Status = payload.Status;
        await _db.SaveChangesAsync(cancellationToken);

        if (payload.Status is BookingStatus.Confirmed or BookingStatus.InProgress or BookingStatus.Completed)
        {
            var note = payload.Status == BookingStatus.Completed
                ? $"Đã hoàn thành dịch vụ {booking.ServiceName}. Bé khỏe mạnh và vui vẻ."
                : null;

            await _petCrmSync.SyncFromBookingAsync(booking, note, cancellationToken);
        }

        await tx.CommitAsync(cancellationToken);

        return Ok(ApiResponse<BookingDto?>.Ok(booking.ToDto(), "Cập nhật trạng thái lịch hẹn thành công"));
    }

    [Authorize(Policy = "AdminWrite")]
    [HttpDelete("{id}")]
    public async Task<ActionResult<ApiResponse<bool>>> Delete(
        string id,
        CancellationToken cancellationToken)
    {
        var booking = await _db.Bookings
            .FirstOrDefaultAsync(b => b.Id == id, cancellationToken);

        if (booking is null)
        {
            return NotFound(ApiResponse<bool>.Fail("Không tìm thấy lịch hẹn"));
        }

        _db.Bookings.Remove(booking);
        await _db.SaveChangesAsync(cancellationToken);

        return Ok(ApiResponse<bool>.Ok(true, "Đã xóa lịch hẹn"));
    }

    private async Task<string> GenerateUniqueBookingCodeAsync(
        string prefix,
        CancellationToken cancellationToken)
    {
        while (true)
        {
            var code = $"{prefix}-{Random.Shared.Next(1000, 9999)}";
            var exists = await _db.Bookings.AnyAsync(b => b.BookingCode == code, cancellationToken);
            if (!exists)
            {
                return code;
            }
        }
    }
}
