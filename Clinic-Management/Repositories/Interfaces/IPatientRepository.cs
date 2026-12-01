using Clinic_Management.Entities;

namespace Clinic_Management.Repositories.Interfaces
{
    public interface IPatientRepository
    {
        Task<List<Patient>> GetAllAsync(CancellationToken ct = default);
        Task<bool> HasLinkedAccountAsync(int patientId, CancellationToken ct);
        Task<Patient?> GetByIdAsync(int id, CancellationToken ct = default);
        Task CreateAsync(Patient patient, CancellationToken ct = default);
        void Update(Patient patient);
        void Delete(Patient patient);
        
        //Task<bool> HasVisitsAsync(int id, CancellationToken ct = default);
    }
}
