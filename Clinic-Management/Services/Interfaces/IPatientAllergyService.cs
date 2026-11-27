using Clinic_Management.DTOs.PatientAllergy;

namespace Clinic_Management.Services.Interfaces
{
    public interface IPatientAllergyService
    {
        Task<IEnumerable<ReadAllergyDto>> GetAllAsync(CancellationToken ct = default);
        Task<ReadAllergyDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<ReadAllergyDto> CreateAsync(CreateAllergyDto dto, CancellationToken ct = default);
        Task<ReadAllergyDto> UpdateAsync(int id, UpdateAllergyDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
        Task<IEnumerable<ReadAllergyDto>> GetByPatientIdAsync(int patientId, CancellationToken ct = default);
    }
}
