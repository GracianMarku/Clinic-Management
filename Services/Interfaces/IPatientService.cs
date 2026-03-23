using Clinic_Management.DTOs.Patients;

namespace Clinic_Management.Services.Interfaces
{
    public interface IPatientService
    {
        Task<IEnumerable<ReadPatientDto>> GetAllAsync(CancellationToken ct = default);
        Task<ReadPatientDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<ReadPatientDto> CreateAsync(CreatePatientDto dto, CancellationToken ct = default);
        Task<ReadPatientDto> UpdateAsync(int id, UpdatePatientDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }
}
