using Clinic_Management.DTOs.User;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Clinic_Management.Services.Interfaces;
using Microsoft.AspNetCore.Identity;

namespace Clinic_Management.Services.Implementations
{
    public class UserService : IUserService
    {
        private readonly UserManager<AppUser> _userManager;

        public UserService(UserManager<AppUser> userManager)
        {
            _userManager = userManager;
        }

        public async Task<List<ReadDoctorDto>> GetDoctorsAsync()
        {
            var doctors = await _userManager.GetUsersInRoleAsync(UserRole.Doctor.ToString());

            return doctors.Select(d => new ReadDoctorDto
            {
                Id = d.Id,
                FullName = string.IsNullOrWhiteSpace(d.FullName) ? d.UserName ?? d.Id : d.FullName
                })
                .OrderBy(d => d.FullName)
                .ToList();
        }
    }
}
