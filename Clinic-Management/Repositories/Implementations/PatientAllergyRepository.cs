using Clinic_Management.Data;
using Clinic_Management.Entities;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

using Clinic_Management.Auth;

namespace Clinic_Management.Repositories.Implementations
{
    public class PatientAllergyRepository : IPatientAllergyRepository
    {
        private readonly ClinicDbContext _db;
        private readonly ClinicalAccess _access;

        public PatientAllergyRepository(ClinicDbContext db, ClinicalAccess access)
        {
            _db = db;
            _access = access;
        }

        public async Task<List<PatientAllergy>> GetAllAsync(CancellationToken ct = default)
        {
            return await _access.Allergies()
                .AsNoTracking()
                .ToListAsync(ct);
        }

        public async Task<PatientAllergy?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            return await _access.Allergies().FirstOrDefaultAsync(p => p.PatientAllergyId == id, ct);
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

        public async Task<bool> ExistsByPatientAndAllergenAsync(int patientId, string allergen, CancellationToken ct = default)
        {
            return await _db.PatientAllergies.AnyAsync(p => p.PatientId == patientId && p.Allergen == allergen, ct);
        }

        public async Task<bool> ExistsByPatientAndAllergenUpdateAsync(int patientId, int excludeAllergenId, string allergen, CancellationToken ct = default)
        {
            return await _db.PatientAllergies.AnyAsync(p =>
            p.PatientId == patientId &&
            p.Allergen == allergen &&
            p.PatientAllergyId != excludeAllergenId, ct);
        }

        public async Task<List<PatientAllergy>> GetByPatientIdAsync(
    int patientId,
    CancellationToken ct = default)
        {
            return await _access.Allergies()
                .AsNoTracking()
                .Where(p => p.PatientId == patientId)
                .ToListAsync(ct);
        }
    }
}
