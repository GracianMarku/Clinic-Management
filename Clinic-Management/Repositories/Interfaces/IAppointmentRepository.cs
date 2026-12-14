using Clinic_Management.Entities;

namespace Clinic_Management.Repositories.Interfaces
{
    public interface IAppointmentRepository
    {
        Task<List<Appointment>> GetAllAsync(CancellationToken ct = default);
      
        Task<Appointment?> GetByIdAsync(int id, CancellationToken ct = default);
      
        Task CreateAsync(Appointment appointment, CancellationToken ct = default);
      
        void Update(Appointment appointment);
        void Delete(Appointment appointment);
      
        Task<bool> HasDoctorOverlapAsync(string doctorId, DateTime startTime, DateTime endTime, CancellationToken ct = default);

        Task<bool> HasPatientOverlapAsync(int patientId, DateTime startTime, DateTime endTime, CancellationToken ct = default);

        Task<bool> HasDoctorOverlapForUpdateAsync(string doctorId, DateTime startTime, DateTime endTime, int excludeAppointmentId, CancellationToken ct = default);

        Task<bool> HasPatientOverlapForUpdateAsync(int patientId, DateTime startTime, DateTime endTime, int excludeAppointmentId, CancellationToken ct = default);

        Task<List<AppointmentBusyInterval>> GetBusyIntervalsAsync(
            string doctorId, int? patientId, DateTime startTimeUtc, DateTime endTimeUtc, CancellationToken ct = default);

        Task<List<string>> GetBusyDoctorIdsAsync(DateTime startTimeUtc, DateTime endTimeUtc, CancellationToken ct = default);

        Task<List<Appointment>> GetByPatientIdAsync(int patientId, DateTime? fromDate, DateTime? toDate, CancellationToken ct = default);
       
        Task<List<Appointment>> GetUpcomingAppointmentsByDoctorIdAsync(string doctorId, CancellationToken ct = default);
        Task<bool> HasActiveAppointmentsForDoctorAsync(string doctorId, CancellationToken ct);

    }

    public readonly record struct AppointmentBusyInterval(DateTime StartTime, DateTime EndTime);
}
