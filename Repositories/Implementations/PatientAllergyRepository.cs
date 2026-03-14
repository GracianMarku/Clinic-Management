using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Clinic_Management.Repositories.Implementations
{
    public class PatientAllergyRepository : IPatientAllergyRepository
    {
        private readonly ClinicDbContext _db;

        public PatientAllergyRepository(ClinicDbContext db)
        {
            _db = db;
        }

        public async Task<List<PatientAllergy>> GetAllAsync(CancellationToken ct = default)
        {
            return await _db.PatientAllergies
                .AsNoTracking()
                .ToListAsync(ct);
        }

        public async Task<PatientAllergy?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _db.PatientAllergies.FirstOrDefaultAsync(p => p.PatientAllergyId == id, ct);
        }

        public async Task CreateAsync(PatientAllergy patientAllergy, CancellationToken ct  = default)
        {
            await _db.PatientAllergies.AddAsync(patientAllergy, ct);
        }

        public void Update(PatientAllergy patientAllergy)
        {
            _db.PatientAllergies.Update(patientAllergy);
        }

        public void Delete(PatientAllergy patientAllergy)
        {
            _db.PatientAllergies.Remove(patientAllergy);
        }
    }
}
