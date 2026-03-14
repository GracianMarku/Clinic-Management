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
    }
}
