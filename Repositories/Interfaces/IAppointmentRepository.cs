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
    }
}
