using Clinic_Management.Entities;

namespace Clinic_Management.Repositories.Interfaces
{
    public interface IPrescriptionItemRepository
    {
        Task<List<PrescriptionItem>> GetAllAsync(CancellationToken ct = default);
        Task<PrescriptionItem?> GetByIdAsync(int id, CancellationToken ct = default);
        Task CreateAsync (PrescriptionItem prescriptionItem, CancellationToken ct = default);
        void Update(PrescriptionItem prescriptionItem);
        void Delete(PrescriptionItem prescriptionItem);
        Task<bool> HasItemsAsync(int prescriptionId, CancellationToken ct = default);
        Task<bool> ExistsMedicationAsync(int presciptionId, string medicationName, CancellationToken ct = default);
        Task<bool> ExistsMedicationUpdateAsync(int prescriptionId, int excludePrescriptionItemId, string medicationName, CancellationToken ct = default);
    }
}
