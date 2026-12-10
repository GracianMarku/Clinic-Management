using Clinic_Management.DTOs.AI;

namespace Clinic_Management.AI.Interfaces
{
    public interface IAIService
    {
        Task<string> GenerateResponseAsync(string prompt, CancellationToken cancellationToken = default);
        Task<AppointmentCommandIntentDto?> ExtractAppointmentIntentAsync(
            string message, DateTimeOffset clinicNow, CancellationToken cancellationToken = default);
        Task<string> TranscribeAudioAsync(
            Stream audio, string fileName, string? language, CancellationToken cancellationToken = default);
    }
}
