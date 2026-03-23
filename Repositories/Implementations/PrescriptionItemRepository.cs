using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Clinic_Management.Repositories.Implementations
{
    public class PrescriptionItemRepository : IPrescriptionItemRepository
    {
        private readonly ClinicDbContext _db;

        public PrescriptionItemRepository(ClinicDbContext db)
        {
            _db = db;
        }

        public async Task<List<PrescriptionItem>> GetAllAsync(CancellationToken ct = default)
        {
            return await _db.PrescriptionItems
                .AsNoTracking()
                .ToListAsync(ct);
        }

        public async Task<PrescriptionItem?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _db.PrescriptionItems.FirstOrDefaultAsync(p => p.PrescriptionItemId == id, ct);
        }

        public async Task CreateAsync(PrescriptionItem prescriptionItem, CancellationToken ct = default)
        {
            await _db.PrescriptionItems.AddAsync(prescriptionItem, ct);
        }

        public void Update(PrescriptionItem prescriptionItem)
        {
            _db.PrescriptionItems.Update(prescriptionItem);
        }

        public void Delete(PrescriptionItem prescriptionItem)
        {
            _db.PrescriptionItems.Remove(prescriptionItem);
        }

        public async Task<bool> HasItemsAsync(int prescriptionId, CancellationToken ct = default)
        {
            return await _db.PrescriptionItems.AnyAsync(p => p.PrescriptionId == prescriptionId, ct);
        }

        public async Task<bool> ExistsMedicationAsync(int prescriptionId, string medicationName,  CancellationToken ct = default)
        {
            return await _db.PrescriptionItems.AnyAsync(p =>
                    p.PrescriptionId == prescriptionId &&
                    p.MedicationName == medicationName, ct
                );
        }

        public async Task<bool> ExistsMedicationUpdateAsync(int prescriptionId, int excludePrescriptionItemId, string medicationName, CancellationToken ct = default)
        {
            return await _db.PrescriptionItems.AnyAsync(p =>
            p.PrescriptionId == prescriptionId &&
            p.MedicationName == medicationName &&
            p.PrescriptionItemId != excludePrescriptionItemId, ct
            );
        }

    }
}