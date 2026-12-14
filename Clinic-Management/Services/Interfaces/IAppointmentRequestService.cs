using Clinic_Management.DTOs.AppointmentRequests;

namespace Clinic_Management.Services.Interfaces;

public interface IAppointmentRequestService
{
    Task<AppointmentRequestReceiptDto> CreateAsync(CreateAppointmentRequestDto dto, CancellationToken ct = default);
    Task<AppointmentRequestPageDto> GetPageAsync(AppointmentRequestQueryDto query, CancellationToken ct = default);
    Task<ReadAppointmentRequestDto> GetByIdAsync(int id, CancellationToken ct = default);
    Task<AppointmentRequestAvailabilityDto> GetAvailabilityAsync(int id, DateTime? requestedDateTime, CancellationToken ct = default);
    Task<ConfirmedAppointmentRequestDto> ConfirmAsync(int id, ConfirmAppointmentRequestDto dto, CancellationToken ct = default);
    Task<ReadAppointmentRequestDto> RejectAsync(int id, CancellationToken ct = default);
}
