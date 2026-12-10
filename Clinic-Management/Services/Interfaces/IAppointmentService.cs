using Clinic_Management.DTOs.Appointment;

namespace Clinic_Management.Services.Interfaces
{
    public interface IAppointmentService
    {
        Task<IEnumerable<ReadAppointmentDto>> GetAllAsync(CancellationToken ct = default);
        Task<ReadAppointmentDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<IReadOnlyList<AppointmentAvailabilitySlotDto>> GetAvailabilityAsync(
            AppointmentAvailabilityRequestDto request, CancellationToken ct = default);
        Task<string?> GetBookingSlotIssueAsync(CreateAppointmentDto request, CancellationToken ct = default);
        Task<ReadAppointmentDto> CreateAsync(CreateAppointmentDto dto, CancellationToken ct = default);
        Task<ReadAppointmentDto> UpdateAsync(int id, UpdateAppointmentDto dto, CancellationToken ct = default);
        Task<ReadAppointmentDto> CancelAsync(int id, CancellationToken ct);
        Task<ReadAppointmentDto> CheckInAsync(int id, CancellationToken ct);
        Task<ReadAppointmentDto> MarkNoShowAsync(int id, CancellationToken ct);
        Task DeleteAsync(int id, CancellationToken ct = default);

    }
}
