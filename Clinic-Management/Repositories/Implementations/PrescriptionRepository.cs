using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Clinic_Management.Repositories.Implementations
{
    public class PrescriptionRepository : IPrescriptionRepository
    {
        private readonly ClinicDbContext _db;

        public PrescriptionRepository(ClinicDbContext db)
        {
            _db = db;
        }

        public async Task<List<Prescription>> GetAllAsync(CancellationToken ct = default)
        {
            return await _db.Prescriptions
                .AsNoTracking()
                .ToListAsync(ct);
        }

        public async Task<Prescription?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _db.Prescriptions.FirstOrDefaultAsync(p => p.PrescriptionId == id, ct);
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
            var query = _db.Prescriptions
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
