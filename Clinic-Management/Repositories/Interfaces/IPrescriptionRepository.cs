using Clinic_Management.Entities;

using Clinic_Management.DTOs.Patients;

namespace Clinic_Management.Repositories.Interfaces
{
    public interface IPrescriptionRepository
    {
        Task<List<PortalPrescriptionDto>> GetPortalPrescriptionsAsync(int? id, CancellationToken ct);

        Task<List<Prescription>> GetAllAsync(CancellationToken ct = default);
        Task<Prescription?> GetByIdAsync(int id, CancellationToken ct = default);
        Task CreateAsync(Prescription prescription, CancellationToken ct = default);
        void Update(Prescription prescription);
        void Delete(Prescription prescription);

        Task RevokeReleasesForVisitAsync(int visitId, CancellationToken ct);

        Task<bool> HasPrescriptionForVisitAsync(int visitId, CancellationToken ct = default);

        Task<List<Prescription>> GetByPatientIdAsync(int patientId, DateTime? fromDate, DateTime? toDate, CancellationToken ct = default);
    }
}
