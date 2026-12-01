using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

using Clinic_Management.Auth;
using Clinic_Management.DTOs.Patients;

namespace Clinic_Management.Repositories.Implementations
{
    public class PrescriptionRepository : IPrescriptionRepository
    {
        private readonly ClinicDbContext _db;
        private readonly ClinicalAccess _access;

        public PrescriptionRepository(ClinicDbContext db, ClinicalAccess access)
        {
            _db = db;
            _access = access;
        }

        public Task<List<PortalPrescriptionDto>> GetPortalPrescriptionsAsync(int? id, CancellationToken ct)
        {
            return _access.PatientPortalPrescriptions().AsNoTracking()
                .Where(record => id == null || record.PrescriptionId == id)
                .OrderByDescending(p => p.Date).ThenByDescending(p => p.PrescriptionId)
                .Select(p => new PortalPrescriptionDto(p.PrescriptionId, p.VisitId, p.Date, p.ReleasedAt!.Value,
                    p.PrescriptionItem.OrderBy(i => i.PrescriptionItemId)
                        .Select(i => new PortalPrescriptionItemDto(i.PrescriptionItemId, i.MedicationName,
                            i.Dose, i.Frequency, i.Duration, i.Instructions)).ToList()))
                .ToListAsync(ct);
        }

        public async Task<List<Prescription>> GetAllAsync(CancellationToken ct = default)
        {
            return await _access.Prescriptions()
                .AsNoTracking()
                .ToListAsync(ct);
        }

        public async Task<Prescription?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _access.Prescriptions().Include(p => p.Visit).FirstOrDefaultAsync(p => p.PrescriptionId == id, ct);
        }

        public async Task CreateAsync(Prescription prescription, CancellationToken ct = default)
        {
            await _db.Prescriptions.AddAsync(prescription, ct);
        }

        public void Update(Prescription prescription)
        {
            _db.Prescriptions.Update(prescription);
        }

        public void Delete(Prescription prescription)
        {
            _db.Prescriptions.Remove(prescription);
        }

        public async Task RevokeReleasesForVisitAsync(int visitId, CancellationToken ct)
        {
            var released = await _db.Prescriptions
                .Where(p => p.VisitId == visitId && p.ReleasedAt != null)
                .ToListAsync(ct);
            foreach (var prescription in released) prescription.RevokeRelease();
        }

        public async Task<bool> HasPrescriptionForVisitAsync(int visitId, CancellationToken ct = default)
        {
            return await _db.Prescriptions.AnyAsync(p => p.VisitId == visitId, ct);
        }

        public async Task<List<Prescription>> GetByPatientIdAsync(
    int patientId,
    DateTime? fromDate,
    DateTime? toDate,
    CancellationToken ct = default)
        {
            var query = _access.Prescriptions(completedHistory: true)
                .AsNoTracking()
                .Include(p => p.PrescriptionItem)
                .Where(p => p.Visit.PatientId == patientId);

            if (fromDate.HasValue)
            {
                query = query.Where(p => p.Date >= fromDate.Value.Date);
            }

            if (toDate.HasValue)
            {
                var endDate = toDate.Value.Date.AddDays(1);
                query = query.Where(p => p.Date < endDate);
            }

            return await query
                .OrderByDescending(p => p.Date)
                .ToListAsync(ct);
        }

    }
}
