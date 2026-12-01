using Clinic_Management.Entities;

using Clinic_Management.DTOs.Patients;

namespace Clinic_Management.Repositories.Interfaces
{
    public interface IVisitRepository
    {
        Task<List<PortalVisitDto>> GetPortalVisitsAsync(int? id, CancellationToken ct);

        Task<List<Visit>> GetAllAsync(CancellationToken ct = default);
        Task<Visit?> GetByIdAsync(int id, CancellationToken ct = default);
        Task CreateAsync(Visit visit, CancellationToken ct = default);

        void Update(Visit visit);
        void Delete(Visit visit);

        Task<bool> HasVisitsAsync(int patientId, CancellationToken ct = default);

        Task<bool> HasDraftsForDoctorAsync(string doctorId, CancellationToken ct);

        Task<List<Visit>> GetByPatientIdAsync(int patientId, DateTime? fromDate, DateTime? toDate, CancellationToken ct = default);

    }
}
