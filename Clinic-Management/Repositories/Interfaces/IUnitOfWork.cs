namespace Clinic_Management.Repositories.Interfaces
{
    public interface IUnitOfWork
    {
        IAppointmentRepository Appointments { get; }
        IDocumentRepository Documents { get; }
        IPatientRepository Patients { get; }
        IPatientAllergyRepository Allergies { get; }
        IPrescriptionItemRepository PrescriptionItems { get; }
        IPrescriptionRepository Prescriptions { get; }
        IVisitRepository Visits { get; }

        Task<int> SaveChangesAsync(CancellationToken ct = default);
    }
}
