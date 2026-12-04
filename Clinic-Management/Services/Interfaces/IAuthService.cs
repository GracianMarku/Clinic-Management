using Clinic_Management.DTOs.Auth;

namespace Clinic_Management.Services.Interfaces
{
    public interface IAuthService
    {
        Task RegisterAsync(RegisterDto dto);
        Task<PatientAccountDto> ProvisionPatientAsync(CreatePatientAccountDto dto, CancellationToken ct);
        Task<PatientAccountStatusDto> GetPatientAccountStatusAsync(int patientId, CancellationToken ct);
        Task<AuthResponseDto> LoginAsync(LoginDto dto);
    }
}
