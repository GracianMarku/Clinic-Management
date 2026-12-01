using Clinic_Management.Data;
using Clinic_Management.Repositories.Interfaces;

using System.Data;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;

namespace Clinic_Management.Repositories.Implementations
{
    public class UnitOfWork : IUnitOfWork
    {
        private readonly ClinicDbContext _db;

        public IAppointmentRepository Appointments { get; }
        public IDocumentRepository Documents { get; }
        public IPatientRepository Patients { get; }
        public IPatientAllergyRepository Allergies { get; }
        public IPrescriptionItemRepository PrescriptionItems { get; }
        public IPrescriptionRepository Prescriptions { get; }
        public IVisitRepository Visits { get; }

        public UnitOfWork(ClinicDbContext db, 
            IAppointmentRepository appointments,
            IDocumentRepository documents,
            IPatientRepository patients,
            IPatientAllergyRepository allergies,
            IPrescriptionItemRepository prescriptionItems,
            IPrescriptionRepository prescriptions,
            IVisitRepository visits
            )
        {
            _db = db;
            Appointments = appointments;
            Documents = documents;
            Patients = patients;
            Allergies = allergies;
            PrescriptionItems = prescriptionItems;
            Prescriptions = prescriptions;
            Visits = visits;
        }

        public Task<IDbContextTransaction> BeginSerializableAsync(CancellationToken ct) =>
            _db.Database.BeginTransactionAsync(IsolationLevel.Serializable, ct);

        public async Task<int> SaveChangesAsync(CancellationToken ct = default)
        {
            return await _db.SaveChangesAsync( ct );
        }
    }
}
