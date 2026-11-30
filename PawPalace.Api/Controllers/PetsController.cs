using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using PawPalace.Api.Data;
using PawPalace.Api.DTOs.Common;
using PawPalace.Api.DTOs.Pets;
using PawPalace.Api.Entities;
using PawPalace.Api.Entities.Shop;
using PawPalace.Api.Services;

namespace PawPalace.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public sealed class PetsController : ControllerBase
{
    private const string DefaultDogAvatar =
        "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=400&q=80";
    private const string DefaultCatAvatar =
        "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=400&q=80";

    private readonly ShopDbContext _db;
    private readonly IPetCrmSyncService _petCrmSync;

    public PetsController(
        ShopDbContext db,
        IPetCrmSyncService petCrmSync)
    {
        _db = db;
        _petCrmSync = petCrmSync;
    }

    /// <summary>
    /// Lấy danh sách hồ sơ thú cưng kèm lịch sử ghé thăm. Hỗ trợ tìm theo tên bé/chủ/SĐT, lọc theo species và vipOnly (visitCount >= 3).
    /// </summary>
    [HttpGet]
    public async Task<ActionResult<ApiResponse<List<PetProfileDto>>>> GetAll(
        [FromQuery] string? search,
        [FromQuery] string? species,
        [FromQuery] bool? vipOnly,
        CancellationToken cancellationToken)
    {
        var query = _db.PetProfiles
            .AsNoTracking()
            .Include(p => p.VisitHistory)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(species) &&
            !string.Equals(species, "all", StringComparison.OrdinalIgnoreCase) &&
            Enum.TryParse<PetSpecies>(species.Trim(), true, out var parsedSpecies))
        {
            query = query.Where(p => p.Species == parsedSpecies);
        }

        if (vipOnly == true)
        {
            query = query.Where(p => p.VisitCount >= 3);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var kw = search.Trim().ToLower();
            query = query.Where(p =>
                p.Name.ToLower().Contains(kw) ||
                p.Breed.ToLower().Contains(kw) ||
                p.OwnerName.ToLower().Contains(kw) ||
                p.OwnerPhone.Contains(kw) ||
                p.PetCode.ToLower().Contains(kw));
        }

        var pets = await query
            .OrderByDescending(p => p.UpdatedAt)
            .ToListAsync(cancellationToken);

        return Ok(ApiResponse<List<PetProfileDto>>.Ok(
            pets.Select(p => p.ToDto()).ToList(),
            "Lấy danh sách hồ sơ thú cưng thành công"));
    }

    /// <summary>
    /// Tra cứu hồ sơ thú cưng theo SĐT chủ nuôi và tên bé (khớp petService.findByOwnerAndName).
    /// </summary>
    [HttpGet("lookup")]
    public async Task<ActionResult<ApiResponse<PetProfileDto?>>> Lookup(
        [FromQuery] string phone,
        [FromQuery] string name,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(phone) || string.IsNullOrWhiteSpace(name))
        {
            return Ok(ApiResponse<PetProfileDto?>.Fail("Khách hàng mới"));
        }

        var normalizedPhone = SlugHelper.NormalizePhone(phone);
        var normalizedName = name.Trim().ToLowerInvariant();

        var candidates = await _db.PetProfiles
            .AsNoTracking()
            .Include(p => p.VisitHistory)
            .Where(p => p.Name.ToLower() == normalizedName)
            .ToListAsync(cancellationToken);

        var matched = candidates.FirstOrDefault(
            p => SlugHelper.NormalizePhone(p.OwnerPhone) == normalizedPhone);

        if (matched is null)
        {
            return Ok(new ApiResponse<PetProfileDto?>
            {
                Success = false,
                Data = null,
                Message = "Khách hàng mới",
                Timestamp = DateTime.UtcNow
            });
        }

        return Ok(ApiResponse<PetProfileDto?>.Ok(matched.ToDto(), "Tìm thấy hồ sơ"));
    }

    /// <summary>
    /// Lấy chi tiết hồ sơ thú cưng và lịch sử ghé thăm.
    /// </summary>
    [HttpGet("{id}")]
    public async Task<ActionResult<ApiResponse<PetProfileDto?>>> GetById(
        string id,
        CancellationToken cancellationToken)
    {
        var pet = await _db.PetProfiles
            .AsNoTracking()
            .Include(p => p.VisitHistory)
            .FirstOrDefaultAsync(p => p.Id == id || p.PetCode == id, cancellationToken);

        if (pet is null)
        {
            return NotFound(ApiResponse<PetProfileDto?>.Fail("Không tìm thấy hồ sơ thú cưng"));
        }

        return Ok(ApiResponse<PetProfileDto?>.Ok(pet.ToDto(), "Tìm thấy hồ sơ thú cưng"));
    }

    /// <summary>
    /// Tạo mới hồ sơ thú cưng.
    /// </summary>
    [Authorize(Policy = "AdminWrite")]
    [HttpPost]
    public async Task<ActionResult<ApiResponse<PetProfileDto>>> Create(
        [FromBody] CreatePetProfileDto payload,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(payload.Name) ||
            string.IsNullOrWhiteSpace(payload.OwnerName) ||
            string.IsNullOrWhiteSpace(payload.OwnerPhone))
        {
            return BadRequest(ApiResponse<PetProfileDto>.Fail(
                "Vui lòng nhập đầy đủ tên thú cưng, họ tên và số điện thoại chủ nuôi."));
        }

        var now = DateTime.UtcNow;
        var count = await _db.PetProfiles.CountAsync(cancellationToken);
        var petCode = await GenerateUniquePetCodeAsync(count + 1, cancellationToken);

        var defaultAvatar = payload.Species == PetSpecies.Cat ? DefaultCatAvatar : DefaultDogAvatar;
        var pet = new PetProfile
        {
            Id = $"pet-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Random.Shared.Next(10, 99)}",
            PetCode = petCode,
            Name = payload.Name.Trim(),
            Species = payload.Species,
            Breed = string.IsNullOrWhiteSpace(payload.Breed) ? "Chưa rõ giống" : payload.Breed.Trim(),
            Gender = payload.Gender,
            BirthDate = payload.BirthDate,
            AgeText = string.IsNullOrWhiteSpace(payload.AgeText) ? "Chưa rõ tuổi" : payload.AgeText.Trim(),
            WeightKg = Math.Max(0.1m, payload.WeightKg),
            AvatarUrl = string.IsNullOrWhiteSpace(payload.AvatarUrl) ? defaultAvatar : payload.AvatarUrl.Trim(),
            OwnerName = payload.OwnerName.Trim(),
            OwnerPhone = SlugHelper.NormalizePhone(payload.OwnerPhone),
            OwnerEmail = string.IsNullOrWhiteSpace(payload.OwnerEmail) ? null : payload.OwnerEmail.Trim(),
            Allergies = string.IsNullOrWhiteSpace(payload.Allergies) ? null : payload.Allergies.Trim(),
            Temperament = string.IsNullOrWhiteSpace(payload.Temperament) ? null : payload.Temperament.Trim(),
            HealthNotes = string.IsNullOrWhiteSpace(payload.HealthNotes) ? null : payload.HealthNotes.Trim(),
            VisitCount = 1,
            LastVisitDate = DateOnly.FromDateTime(now),
            CreatedAt = now,
            UpdatedAt = now
        };

        _db.PetProfiles.Add(pet);
        await _db.SaveChangesAsync(cancellationToken);

        return CreatedAtAction(
            nameof(GetById),
            new { id = pet.Id },
            ApiResponse<PetProfileDto>.Ok(pet.ToDto(), "Tạo hồ sơ thú cưng mới thành công"));
    }

    /// <summary>
    /// Cập nhật thông tin hồ sơ thú cưng (cân nặng, dị ứng, tính cách, ghi chú sức khỏe...).
    /// </summary>
    [Authorize(Policy = "AdminWrite")]
    [HttpPut("{id}")]
    public async Task<ActionResult<ApiResponse<PetProfileDto?>>> Update(
        string id,
        [FromBody] UpdatePetProfileDto payload,
        CancellationToken cancellationToken)
    {
        var pet = await _db.PetProfiles
            .Include(p => p.VisitHistory)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

        if (pet is null)
        {
            return NotFound(ApiResponse<PetProfileDto?>.Fail("Không tìm thấy hồ sơ thú cưng"));
        }

        if (!string.IsNullOrWhiteSpace(payload.Name)) pet.Name = payload.Name.Trim();
        if (payload.Species.HasValue) pet.Species = payload.Species.Value;
        if (!string.IsNullOrWhiteSpace(payload.Breed)) pet.Breed = payload.Breed.Trim();
        if (payload.Gender.HasValue) pet.Gender = payload.Gender.Value;
        if (payload.BirthDate.HasValue) pet.BirthDate = payload.BirthDate;
        if (!string.IsNullOrWhiteSpace(payload.AgeText)) pet.AgeText = payload.AgeText.Trim();
        if (payload.WeightKg.HasValue) pet.WeightKg = Math.Max(0.1m, payload.WeightKg.Value);
        if (!string.IsNullOrWhiteSpace(payload.AvatarUrl)) pet.AvatarUrl = payload.AvatarUrl.Trim();
        if (!string.IsNullOrWhiteSpace(payload.OwnerName)) pet.OwnerName = payload.OwnerName.Trim();
        if (!string.IsNullOrWhiteSpace(payload.OwnerPhone)) pet.OwnerPhone = SlugHelper.NormalizePhone(payload.OwnerPhone);

        if (payload.OwnerEmail is not null)
            pet.OwnerEmail = string.IsNullOrWhiteSpace(payload.OwnerEmail) ? null : payload.OwnerEmail.Trim();
        if (payload.Allergies is not null)
            pet.Allergies = string.IsNullOrWhiteSpace(payload.Allergies) ? null : payload.Allergies.Trim();
        if (payload.Temperament is not null)
            pet.Temperament = string.IsNullOrWhiteSpace(payload.Temperament) ? null : payload.Temperament.Trim();
        if (payload.HealthNotes is not null)
            pet.HealthNotes = string.IsNullOrWhiteSpace(payload.HealthNotes) ? null : payload.HealthNotes.Trim();

        pet.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(cancellationToken);

        return Ok(ApiResponse<PetProfileDto?>.Ok(pet.ToDto(), "Cập nhật hồ sơ thú cưng thành công"));
    }

    /// <summary>
    /// Thêm ghi chú chăm sóc của Groomer sau mỗi lần bé đến (hỗ trợ cả /visit-logs và /visits).
    /// </summary>
    [Authorize(Policy = "AdminWrite")]
    [HttpPost("{id}/visit-logs")]
    [HttpPost("{id}/visits")]
    public async Task<ActionResult<ApiResponse<PetProfileDto?>>> AddVisitLog(
        string id,
        [FromBody] CreatePetVisitLogDto payload,
        CancellationToken cancellationToken)
    {
        var pet = await _db.PetProfiles
            .Include(p => p.VisitHistory)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

        if (pet is null)
        {
            return NotFound(ApiResponse<PetProfileDto?>.Fail("Không tìm thấy hồ sơ thú cưng"));
        }

        if (string.IsNullOrWhiteSpace(payload.ServiceName))
        {
            return BadRequest(ApiResponse<PetProfileDto?>.Fail("Tên dịch vụ không được để trống."));
        }

        var visitDate = payload.Date == default ? DateOnly.FromDateTime(DateTime.UtcNow) : payload.Date;
        var weightAtVisit = payload.WeightKgAtVisit > 0 ? payload.WeightKgAtVisit : pet.WeightKg;

        var log = new PetVisitLog
        {
            Id = $"vl-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Random.Shared.Next(100, 999)}",
            PetProfileId = pet.Id,
            BookingCode = string.IsNullOrWhiteSpace(payload.BookingCode) ? null : payload.BookingCode.Trim(),
            Date = visitDate,
            ServiceType = payload.ServiceType,
            ServiceName = payload.ServiceName.Trim(),
            WeightKgAtVisit = weightAtVisit,
            StaffNote = string.IsNullOrWhiteSpace(payload.StaffNote)
                ? "Đã hoàn tất chăm sóc, tình trạng sức khỏe ổn định."
                : payload.StaffNote.Trim(),
            Status = payload.Status ?? BookingStatus.Completed
        };

        _db.PetVisitLogs.Add(log);
        pet.WeightKg = weightAtVisit;
        pet.VisitCount += 1;
        if (visitDate > pet.LastVisitDate)
        {
            pet.LastVisitDate = visitDate;
        }
        pet.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync(cancellationToken);

        return Ok(ApiResponse<PetProfileDto?>.Ok(pet.ToDto(), "Đã thêm lịch sử chăm sóc cho bé"));
    }

    /// <summary>
    /// Đồng bộ trực tiếp hồ sơ thú cưng từ một lịch hẹn BookingDto.
    /// </summary>
    [HttpPost("sync-from-booking")]
    public async Task<ActionResult<ApiResponse<PetProfileDto>>> SyncFromBooking(
        [FromBody] SyncFromBookingDto payload,
        CancellationToken cancellationToken)
    {
        if (payload.Booking is null)
        {
            return BadRequest(ApiResponse<PetProfileDto>.Fail("Thiếu thông tin lịch hẹn để đồng bộ."));
        }

        var bk = new Booking
        {
            Id = payload.Booking.Id,
            BookingCode = payload.Booking.BookingCode,
            Type = payload.Booking.Type,
            PetName = payload.Booking.PetName,
            PetSpecies = payload.Booking.PetSpecies,
            PetBreed = payload.Booking.PetBreed,
            PetWeightKg = payload.Booking.PetWeightKg,
            HealthNotes = payload.Booking.HealthNotes,
            ServiceId = payload.Booking.ServiceId,
            ServiceName = payload.Booking.ServiceName,
            AppointmentDate = payload.Booking.AppointmentDate,
            AppointmentTime = payload.Booking.AppointmentTime,
            CheckOutDate = payload.Booking.CheckOutDate,
            Nights = payload.Booking.Nights,
            EstimatedPrice = payload.Booking.EstimatedPrice,
            OwnerName = payload.Booking.OwnerName,
            OwnerPhone = payload.Booking.OwnerPhone,
            OwnerEmail = payload.Booking.OwnerEmail,
            Status = payload.Booking.Status,
            CreatedAt = payload.Booking.CreatedAt
        };

        var synced = await _petCrmSync.SyncFromBookingAsync(bk, payload.StaffNote, cancellationToken);
        return Ok(ApiResponse<PetProfileDto>.Ok(synced.ToDto(), "Đã đồng bộ lịch sử chăm sóc cho thú cưng"));
    }

    [Authorize(Policy = "AdminWrite")]
    [HttpDelete("{id}")]
    public async Task<ActionResult<ApiResponse<bool>>> Delete(
        string id,
        CancellationToken cancellationToken)
    {
        var pet = await _db.PetProfiles
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

        if (pet is null)
        {
            return NotFound(ApiResponse<bool>.Fail("Không tìm thấy hồ sơ thú cưng"));
        }

        _db.PetProfiles.Remove(pet);
        await _db.SaveChangesAsync(cancellationToken);

        return Ok(ApiResponse<bool>.Ok(true, "Đã xóa hồ sơ thú cưng"));
    }

    private async Task<string> GenerateUniquePetCodeAsync(int startSeq, CancellationToken cancellationToken)
    {
        var seq = startSeq;
        while (true)
        {
            var code = $"PP-PET-{seq:D3}";
            if (!await _db.PetProfiles.AnyAsync(p => p.PetCode == code, cancellationToken))
            {
                return code;
            }
            seq++;
        }
    }
}
