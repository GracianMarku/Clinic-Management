using Clinic_Management.DTOs.AI;

namespace Clinic_Management.Services.Interfaces;

public interface IAIAppointmentService
{
    Task<AIAppointmentCommandResponseDto> ExecuteAsync(string message, CancellationToken ct = default);
    Task<AppointmentTranscriptionResponseDto> TranscribeAsync(AppointmentTranscriptionRequestDto request, CancellationToken ct = default);
}
