using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Clinic_Management.Repositories.Implementations;

public class AppointmentRequestRepository(ClinicDbContext db) : IAppointmentRequestRepository
{
    public async Task<(IReadOnlyList<AppointmentRequest> Items, int Total)> GetPageAsync(
        int page, int pageSize, AppointmentRequestStatus? status, CancellationToken ct = default)
    {
        var query = db.AppointmentRequests.AsNoTracking();
        if (status.HasValue)
            query = query.Where(request => request.Status == status.Value);

        var total = await query.CountAsync(ct);
        var offset = (page - 1L) * pageSize;
        if (offset >= total)
            return ([], total);

        var items = await query.OrderByDescending(request => request.CreatedAt)
            .ThenByDescending(request => request.Id)
            .Skip((int)offset)
            .Take(pageSize)
            .ToListAsync(ct);
        return (items, total);
    }

    public Task<AppointmentRequest?> GetByIdAsync(int id, CancellationToken ct = default) =>
        db.AppointmentRequests.FirstOrDefaultAsync(request => request.Id == id, ct);

    public async Task CreateAsync(AppointmentRequest request, CancellationToken ct = default)
    {
        await db.AppointmentRequests.AddAsync(request, ct);
    }
}
