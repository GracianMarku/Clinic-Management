using Clinic_Management.DTOs.Patients;

namespace Clinic_Management.Services.Interfaces
{
    public interface IPatientService
    {
        Task<IEnumerable<ReadPatientDto>> GetAllAsync(CancellationToken ct = default);
        Task<ReadPatientDto> GetByIdAsync(int id, CancellationToken ct = default);
        Task<ReadPatientDto> CreateAsync(CreatePatientDto dto, CancellationToken ct = default);
        Task<ReadPatientDto> UpdateAsync(int id, UpdatePatientDto dto, CancellationToken ct = default);
        Task<List<PortalVisitDto>> GetPortalVisitsAsync(CancellationToken ct);
        Task<PortalVisitDto> GetPortalVisitAsync(int id, CancellationToken ct);
        Task<List<PortalPrescriptionDto>> GetPortalPrescriptionsAsync(CancellationToken ct);
        Task<PortalPrescriptionDto> GetPortalPrescriptionAsync(int id, CancellationToken ct);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }
}
