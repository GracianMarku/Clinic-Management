using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

using Clinic_Management.Auth;

namespace Clinic_Management.Repositories.Implementations
{
    public class AppointmentRepository : IAppointmentRepository
    {
        private readonly ClinicDbContext _db;
        private readonly ClinicalAccess _access;

        public AppointmentRepository(ClinicDbContext db, ClinicalAccess access)
        {
            _db = db;
            _access = access;
        }

        public async Task<List<Appointment>> GetAllAsync(CancellationToken ct = default)
        {
            return await _access.Appointments()
                .Include(a => a.Visit)
                .AsNoTracking()
                .ToListAsync(ct);
        }

        public async Task<Appointment?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _access.Appointments()
                .Include(a => a.Visit)
                .FirstOrDefaultAsync(a => a.AppointmentId == id, ct);
        }

        public async Task CreateAsync(Appointment appointment, CancellationToken ct = default)
        {
            await _db.Appointments.AddAsync(appointment, ct);
        }

        public void Update(Appointment appointment)
        {
            _db.Appointments.Update(appointment);
        }

        public void Delete(Appointment appointment)
        {
            _db.Appointments.Remove(appointment);
        }

        public Task<bool> HasDoctorOverlapAsync(string doctorId, DateTime startTime, DateTime endTime, CancellationToken ct = default)
            => BlockingOverlaps(startTime, endTime).AnyAsync(a => a.DoctorId == doctorId, ct);

        public Task<bool> HasPatientOverlapAsync(
            int patientId,
            DateTime startTime,
            DateTime endTime,
            CancellationToken ct = default)
            => BlockingOverlaps(startTime, endTime).AnyAsync(a => a.PatientId == patientId, ct);

        public Task<bool> HasDoctorOverlapForUpdateAsync(
            string doctorId,
            DateTime startTime,
            DateTime endTime,
            int excludeAppointmentId,
            CancellationToken ct = default)
            => BlockingOverlaps(startTime, endTime)
                .AnyAsync(a => a.DoctorId == doctorId && a.AppointmentId != excludeAppointmentId, ct);

        public Task<bool> HasPatientOverlapForUpdateAsync(
           int patientId,
           DateTime startTime,
           DateTime endTime,
           int excludeAppointmentId,
           CancellationToken ct = default)
            => BlockingOverlaps(startTime, endTime)
                .AnyAsync(a => a.PatientId == patientId && a.AppointmentId != excludeAppointmentId, ct);

        public Task<List<AppointmentBusyInterval>> GetBusyIntervalsAsync(
            string doctorId, int? patientId, DateTime startTimeUtc, DateTime endTimeUtc, CancellationToken ct = default)
            => BlockingOverlaps(startTimeUtc, endTimeUtc)
                .Where(a => a.DoctorId == doctorId || a.PatientId == patientId)
                .OrderBy(a => a.StartTime)
                .Select(a => new AppointmentBusyInterval(a.StartTime, a.EndTime))
                .ToListAsync(ct);

        public Task<List<string>> GetBusyDoctorIdsAsync(DateTime startTimeUtc, DateTime endTimeUtc, CancellationToken ct = default)
            => BlockingOverlaps(startTimeUtc, endTimeUtc).Select(a => a.DoctorId).Distinct().ToListAsync(ct);

        private IQueryable<Appointment> BlockingOverlaps(DateTime startTime, DateTime endTime)
            => _db.Appointments.Where(a =>
                a.Status != AppointmentStatus.Cancelled && a.Status != AppointmentStatus.NoShow &&
                startTime < a.EndTime && endTime > a.StartTime);

        public async Task<List<Appointment>> GetByPatientIdAsync(
    int patientId,
    DateTime? fromDate,
    DateTime? toDate,
    CancellationToken ct = default)
        {
            var query = _access.Appointments()
                .AsNoTracking()
                .Where(a => a.PatientId == patientId);

            if (fromDate.HasValue)
            {
                query = query.Where(a => a.StartTime >= fromDate.Value.Date);
            }

            if (toDate.HasValue)
            {
                var endDate = toDate.Value.Date.AddDays(1);
                query = query.Where(a => a.StartTime < endDate);
            }

            return await query
                .OrderByDescending(a => a.StartTime)
                .ToListAsync(ct);
        }

        public Task<bool> HasActiveAppointmentsForDoctorAsync(string doctorId, CancellationToken ct)
        {
            return _db.Appointments.AnyAsync(a => a.DoctorId == doctorId &&
                (a.Status == AppointmentStatus.Scheduled || a.Status == AppointmentStatus.CheckedIn), ct);
        }

        public async Task<List<Appointment>> GetUpcomingAppointmentsByDoctorIdAsync(
    string doctorId,
    CancellationToken ct = default)
{
    var now = DateTime.UtcNow;

    return await _db.Appointments
        .AsNoTracking()
        .Where(a =>
            a.DoctorId == doctorId &&
            a.EndTime > now &&
            (a.Status == AppointmentStatus.Scheduled ||
             a.Status == AppointmentStatus.CheckedIn))
        .OrderBy(a => a.StartTime)
        .ToListAsync(ct);
}

    }
}
