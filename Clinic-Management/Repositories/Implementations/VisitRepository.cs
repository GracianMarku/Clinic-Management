using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

using Clinic_Management.Auth;
using Clinic_Management.DTOs.Patients;

namespace Clinic_Management.Repositories.Implementations
{
    public class VisitRepository : IVisitRepository
    {
        private readonly ClinicDbContext _db;
        private readonly ClinicalAccess _access;

        public VisitRepository(ClinicDbContext db, ClinicalAccess access)
        {
            _db = db;
            _access = access;
        }

        public Task<List<PortalVisitDto>> GetPortalVisitsAsync(int? id, CancellationToken ct)
        {
            return _access.PatientPortalVisits().AsNoTracking()
                .Where(record => id == null || record.VisitId == id)
                .OrderByDescending(v => v.VisitDate).ThenByDescending(v => v.VisitId)
                .Select(v => new PortalVisitDto(v.VisitId, v.VisitDate))
                .ToListAsync(ct);
        }

        public async Task<List<Visit>> GetAllAsync(CancellationToken ct = default)
        {
            return await _access.Visits()
                .AsNoTracking()
                .ToListAsync(ct);
        }

        public async Task<Visit?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _access.Visits()
                .FirstOrDefaultAsync(v => v.VisitId == id, ct);
        }

        public async Task CreateAsync(Visit visit, CancellationToken ct = default)
        {
            await _db.Visits.AddAsync(visit, ct);
        }

        public void Update(Visit visit)
        {
             _db.Visits.Update(visit);
        }

        public void Delete(Visit visit)
        {
            _db.Visits.Remove(visit);
        }

        public async Task<bool> HasVisitsAsync(int patientId, CancellationToken ct = default)
        {
            return await _db.Visits.AnyAsync(p => p.PatientId == patientId, ct);
        }

       public async Task<bool> HasVisitForAppointmentAsync(int appointmentId, CancellationToken ct = default)
        {
            return await _db.Visits.AnyAsync(v => v.AppointmentId == appointmentId, ct);    
        }

        public async Task<bool> HasVisitForAppointmentUpdateAsync(int appointmentId, int excludeVisitId,  CancellationToken ct = default)
        {
            return await _db.Visits.AnyAsync(v =>
            v.AppointmentId == appointmentId &&
            v.VisitId != excludeVisitId, ct
            );
        }

        public async Task<List<Visit>> GetByPatientIdAsync(
    int patientId,
    DateTime? fromDate,
    DateTime? toDate,
    CancellationToken ct = default)
        {
            var query = _access.Visits(completedHistory: true)
                .AsNoTracking()
                .Where(v => v.PatientId == patientId);

            if (fromDate.HasValue)
            {
                query = query.Where(v => v.VisitDate >= fromDate.Value.Date);
            }

            if (toDate.HasValue)
            {
                var endDate = toDate.Value.Date.AddDays(1);
                query = query.Where(v => v.VisitDate < endDate);
            }

            return await query
                .OrderByDescending(v => v.VisitDate)
                .ToListAsync(ct);
        }

    }
}
