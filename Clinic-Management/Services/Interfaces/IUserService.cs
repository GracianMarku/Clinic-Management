using Clinic_Management.DTOs.User;

namespace Clinic_Management.Services.Interfaces
{
    public interface IUserService
    {
        Task<List<ReadDoctorDto>> GetDoctorsAsync();
    }
}
