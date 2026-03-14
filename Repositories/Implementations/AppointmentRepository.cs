using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Clinic_Management.Repositories.Implementations
{
    public class AppointmentRepository : IAppointmentRepository
    {
        private readonly ClinicDbContext _db;

        public AppointmentRepository(ClinicDbContext db)
        {
            _db = db;
        }

        public async Task<List<Appointment>> GetAllAsync(CancellationToken ct = default)
        {
            return await _db.Appointments
                .AsNoTracking()
                .ToListAsync(ct);
        }

        public async Task<Appointment?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _db.Appointments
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

    }
}
