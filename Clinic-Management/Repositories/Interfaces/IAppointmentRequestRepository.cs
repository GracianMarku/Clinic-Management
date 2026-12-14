using Clinic_Management.Entities;
using Clinic_Management.Enums;

namespace Clinic_Management.Repositories.Interfaces;

public interface IAppointmentRequestRepository
{
    Task<(IReadOnlyList<AppointmentRequest> Items, int Total)> GetPageAsync(
        int page, int pageSize, AppointmentRequestStatus? status, CancellationToken ct = default);
    Task<AppointmentRequest?> GetByIdAsync(int id, CancellationToken ct = default);
    Task CreateAsync(AppointmentRequest request, CancellationToken ct = default);
}
