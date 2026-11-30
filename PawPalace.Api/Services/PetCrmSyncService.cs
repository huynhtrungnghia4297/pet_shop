using Microsoft.EntityFrameworkCore;
using PawPalace.Api.Data;
using PawPalace.Api.Entities;
using PawPalace.Api.Entities.Shop;

namespace PawPalace.Api.Services;

public interface IPetCrmSyncService
{
    Task<PetProfile> SyncFromBookingAsync(
        Booking booking,
        string? staffNote = null,
        CancellationToken cancellationToken = default);
}

public sealed class PetCrmSyncService : IPetCrmSyncService
{
    private const string DefaultDogAvatar =
        "https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=400&q=80";
    private const string DefaultCatAvatar =
        "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=400&q=80";

    private readonly ShopDbContext _db;

    public PetCrmSyncService(ShopDbContext db)
    {
        _db = db;
    }

    public async Task<PetProfile> SyncFromBookingAsync(
        Booking booking,
        string? staffNote = null,
        CancellationToken cancellationToken = default)
    {
        var now = DateTime.UtcNow;
        var normalizedPhone = SlugHelper.NormalizePhone(booking.OwnerPhone);
        var normalizedName = booking.PetName.Trim().ToLowerInvariant();

        var candidates = await _db.PetProfiles
            .Include(p => p.VisitHistory)
            .Where(p => p.Name.ToLower() == normalizedName)
            .ToListAsync(cancellationToken);

        var existing = candidates.FirstOrDefault(
            p => SlugHelper.NormalizePhone(p.OwnerPhone) == normalizedPhone);

        var resolvedNote = !string.IsNullOrWhiteSpace(staffNote)
            ? staffNote.Trim()
            : booking.Status == BookingStatus.Completed
                ? $"Hoàn thành dịch vụ {booking.ServiceName}. Bé hợp tác tốt."
                : !string.IsNullOrWhiteSpace(booking.HealthNotes)
                    ? $"Ghi chú khi đặt lịch: {booking.HealthNotes.Trim()}"
                    : $"Đặt lịch {booking.ServiceName} qua hệ thống PawPalace.";

        if (existing is not null)
        {
            var existingLog = existing.VisitHistory.FirstOrDefault(
                v => !string.IsNullOrWhiteSpace(v.BookingCode) &&
                     string.Equals(v.BookingCode, booking.BookingCode, StringComparison.OrdinalIgnoreCase));

            if (existingLog is not null)
            {
                existingLog.Status = booking.Status;
                existingLog.WeightKgAtVisit = booking.PetWeightKg;
                if (!string.IsNullOrWhiteSpace(staffNote) || booking.Status == BookingStatus.Completed)
                {
                    existingLog.StaffNote = resolvedNote;
                }
            }
            else
            {
                var newLog = new PetVisitLog
                {
                    Id = $"vl-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Random.Shared.Next(100, 999)}",
                    PetProfileId = existing.Id,
                    BookingCode = booking.BookingCode,
                    Date = booking.AppointmentDate,
                    ServiceType = booking.Type,
                    ServiceName = booking.ServiceName,
                    WeightKgAtVisit = booking.PetWeightKg,
                    StaffNote = resolvedNote,
                    Status = booking.Status
                };
                _db.PetVisitLogs.Add(newLog);
                existing.VisitCount += 1;
            }

            existing.WeightKg = booking.PetWeightKg;
            if (booking.AppointmentDate > existing.LastVisitDate)
            {
                existing.LastVisitDate = booking.AppointmentDate;
            }
            if (!string.IsNullOrWhiteSpace(booking.HealthNotes) && string.IsNullOrWhiteSpace(existing.HealthNotes))
            {
                existing.HealthNotes = booking.HealthNotes.Trim();
            }
            if (!string.IsNullOrWhiteSpace(booking.OwnerEmail) && string.IsNullOrWhiteSpace(existing.OwnerEmail))
            {
                existing.OwnerEmail = booking.OwnerEmail.Trim();
            }

            existing.UpdatedAt = now;
            await _db.SaveChangesAsync(cancellationToken);
            return existing;
        }

        // First-time pet: auto-create PetProfile + initial PetVisitLog
        var totalPets = await _db.PetProfiles.CountAsync(cancellationToken);
        var petCode = await GenerateUniquePetCodeAsync(totalPets + 1, cancellationToken);
        var petId = $"pet-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Random.Shared.Next(10, 99)}";

        var createdPet = new PetProfile
        {
            Id = petId,
            PetCode = petCode,
            Name = booking.PetName.Trim(),
            Species = booking.PetSpecies,
            Breed = string.IsNullOrWhiteSpace(booking.PetBreed) ? "Chưa rõ giống" : booking.PetBreed.Trim(),
            Gender = PetGender.Male,
            AgeText = "Chưa cập nhật tuổi",
            WeightKg = booking.PetWeightKg,
            AvatarUrl = booking.PetSpecies == PetSpecies.Cat ? DefaultCatAvatar : DefaultDogAvatar,
            OwnerName = booking.OwnerName.Trim(),
            OwnerPhone = normalizedPhone,
            OwnerEmail = string.IsNullOrWhiteSpace(booking.OwnerEmail) ? null : booking.OwnerEmail.Trim(),
            HealthNotes = string.IsNullOrWhiteSpace(booking.HealthNotes) ? null : booking.HealthNotes.Trim(),
            VisitCount = 1,
            LastVisitDate = booking.AppointmentDate,
            CreatedAt = now,
            UpdatedAt = now,
            VisitHistory =
            [
                new PetVisitLog
                {
                    Id = $"vl-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()}-{Random.Shared.Next(100, 999)}",
                    PetProfileId = petId,
                    BookingCode = booking.BookingCode,
                    Date = booking.AppointmentDate,
                    ServiceType = booking.Type,
                    ServiceName = booking.ServiceName,
                    WeightKgAtVisit = booking.PetWeightKg,
                    StaffNote = resolvedNote,
                    Status = booking.Status
                }
            ]
        };

        _db.PetProfiles.Add(createdPet);
        await _db.SaveChangesAsync(cancellationToken);
        return createdPet;
    }

    private async Task<string> GenerateUniquePetCodeAsync(int startSeq, CancellationToken cancellationToken)
    {
        var seq = startSeq;
        while (true)
        {
            var code = $"PP-PET-{seq:D3}";
            var exists = await _db.PetProfiles.AnyAsync(p => p.PetCode == code, cancellationToken);
            if (!exists)
            {
                return code;
            }
            seq++;
        }
    }
}
