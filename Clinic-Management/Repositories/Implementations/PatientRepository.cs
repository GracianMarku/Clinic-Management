using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Conventions;

using Clinic_Management.Auth;
using Clinic_Management.DTOs.Auth;

namespace Clinic_Management.Repositories.Implementations
{
    public class PatientRepository : IPatientRepository
    {
        private readonly ClinicDbContext _db;
        private readonly ClinicalAccess _access;

        public PatientRepository(ClinicDbContext db, ClinicalAccess access)
        {
            _db = db;
            _access = access;
        }

        public async Task<List<Patient>> GetAllAsync(CancellationToken ct = default)
        {
            return await _access.Patients(includeReception: true)
                .AsNoTracking()
                .ToListAsync(ct);
        }

        public Task<bool> HasLinkedAccountAsync(int patientId, CancellationToken ct) =>
            _db.Users.AnyAsync(user => user.PatientId == patientId, ct);

        public async Task<AppUser?> GetPatientAccountAsync(int patientId, CancellationToken ct = default)
        {
            return await _db.Users
                .AsNoTracking()
                .FirstOrDefaultAsync(u => u.PatientId == patientId, ct);
        }

        public async Task<Patient?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _access.Patients(includeReception: true)
                .FirstOrDefaultAsync(p => p.PatientId == id, ct);
        }

        public async Task CreateAsync(Patient patient, CancellationToken ct = default)
        {
             await _db.Patients.AddAsync(patient, ct);    
        }

        public void Update(Patient patient)
        {
             _db.Patients.Update(patient);
        }

        public void Delete(Patient patient)
        {
            _db.Patients.Remove(patient);
        }

    }
}
