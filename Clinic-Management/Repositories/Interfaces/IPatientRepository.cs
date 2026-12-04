using Clinic_Management.Entities;

using Clinic_Management.DTOs.Auth;

namespace Clinic_Management.Repositories.Interfaces
{
    public interface IPatientRepository
    {
        Task<List<Patient>> GetAllAsync(CancellationToken ct = default);
        Task<bool> HasLinkedAccountAsync(int patientId, CancellationToken ct);
        Task<AppUser?> GetPatientAccountAsync(int patientId, CancellationToken ct = default);
        Task<Patient?> GetByIdAsync(int id, CancellationToken ct = default);
        Task CreateAsync(Patient patient, CancellationToken ct = default);
        void Update(Patient patient);
        void Delete(Patient patient);
        
        //Task<bool> HasVisitsAsync(int id, CancellationToken ct = default);
    }
}
