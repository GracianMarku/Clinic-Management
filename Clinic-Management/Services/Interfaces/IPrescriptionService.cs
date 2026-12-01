using Clinic_Management.DTOs.Appointment;
using Clinic_Management.DTOs.Prescription;

namespace Clinic_Management.Services.Interfaces
{
    public interface IPrescriptionService
    {
        Task<IEnumerable<ReadPrescriptionDto>> GetAllAsync(CancellationToken ct = default);
        Task<ReadPrescriptionDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<ReadPrescriptionDto> CreateAsync(CreatePrescriptionDto dto, CancellationToken ct = default);
        Task<ReadPrescriptionDto> UpdateAsync(int id, UpdatePrescriptionDto dto, CancellationToken ct = default);
        Task<PrescriptionReleaseDto> ReleaseAsync(int id, CancellationToken ct);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }
}
