using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Conventions;

namespace Clinic_Management.Repositories.Implementations
{
    public class PatientRepository : IPatientRepository
    {
        private readonly ClinicDbContext _db;

        public PatientRepository(ClinicDbContext db)
        {
            _db = db;
        }

        public async Task<List<Patient>> GetAllAsync(CancellationToken ct = default)
        {
            return await _db.Patients
                .AsNoTracking()
                .ToListAsync(ct);
        }

        public async Task<Patient?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _db.Patients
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
