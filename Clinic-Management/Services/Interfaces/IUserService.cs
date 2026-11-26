using Clinic_Management.DTOs.Appointment;
using Clinic_Management.DTOs.User;

namespace Clinic_Management.Services.Interfaces
{
    public interface IUserService
    {
        Task<List<ReadDoctorDto>> GetDoctorsAsync();
        Task<List<ReadUserDto>> GetAllUsers(CancellationToken ct);

        Task UpdateUserAsync(string id, UpdateUserDto dto, CancellationToken ct);

        Task DeleteUserAsync(
    string id,
    bool confirm = false,
    CancellationToken ct = default);

        Task<List<UpcomingAppointmentDto>> GetUpcomingAppointmentsAsync(
    string id,
    CancellationToken ct = default);
    }
}
