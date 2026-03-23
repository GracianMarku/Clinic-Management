using Clinic_Management.Entities;

namespace Clinic_Management.Repositories.Interfaces
{
    public interface IPrescriptionRepository
    {
        Task<List<Prescription>> GetAllAsync(CancellationToken ct = default);
        Task<Prescription?> GetByIdAsync(int id, CancellationToken ct = default);
        Task CreateAsync(Prescription prescription, CancellationToken ct = default);
        void Update(Prescription prescription);
        void Delete(Prescription prescription);

        Task<bool> HasPrescriptionAsync(int prescriptionId, CancellationToken ct = default);
    }
}
