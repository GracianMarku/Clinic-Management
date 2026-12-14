using Microsoft.EntityFrameworkCore.Storage;

namespace Clinic_Management.Repositories.Interfaces
{
    public interface IUnitOfWork
    {
        IAppointmentRepository Appointments { get; }
        IAppointmentRequestRepository AppointmentRequests { get; }
        IDocumentRepository Documents { get; }
        IPatientRepository Patients { get; }
        IPatientAllergyRepository Allergies { get; }
        IPrescriptionItemRepository PrescriptionItems { get; }
        IPrescriptionRepository Prescriptions { get; }
        IVisitRepository Visits { get; }

        Task<IDbContextTransaction> BeginSerializableAsync(CancellationToken ct);

        Task<int> SaveChangesAsync(CancellationToken ct = default);
    }
}
