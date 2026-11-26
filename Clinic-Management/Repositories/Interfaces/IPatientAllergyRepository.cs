using Clinic_Management.Entities;

namespace Clinic_Management.Repositories.Interfaces
{
    public interface IPatientAllergyRepository
    {
        Task<List<PatientAllergy>> GetAllAsync(CancellationToken ct = default);
        Task<PatientAllergy?> GetByIdAsync(int id, CancellationToken ct = default);
        Task CreateAsync(PatientAllergy patientAllergy, CancellationToken ct = default);
        void Update(PatientAllergy patientAllergy);
        void Delete(PatientAllergy patientAllergy);

        Task<bool> ExistsByPatientAndAllergenAsync(int patientId, string allergen, CancellationToken ct = default);

        Task<bool> ExistsByPatientAndAllergenUpdateAsync(int patientId, int excludeAllergenId, string allergen, CancellationToken ct = default);

        Task<List<PatientAllergy>> GetByPatientIdAsync(int patientId, CancellationToken ct = default);
    }
}
