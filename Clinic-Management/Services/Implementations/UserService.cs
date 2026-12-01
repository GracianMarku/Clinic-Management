using Clinic_Management.Data;
using Clinic_Management.DTOs.Appointment;
using Clinic_Management.DTOs.User;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Services.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

using Clinic_Management.Auth;

namespace Clinic_Management.Services.Implementations
{
    public class UserService : IUserService
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly IUnitOfWork _uow;

        public UserService(UserManager<AppUser> userManager, RoleManager<IdentityRole> roleManager, IUnitOfWork uow)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _uow = uow;
        }

        public async Task<List<ReadDoctorDto>> GetDoctorsAsync()
        {
            var doctors = await _userManager.GetUsersInRoleAsync(UserRole.Doctor.ToString());

            return doctors.Select(d => new ReadDoctorDto
            {
                Id = d.Id,
                FullName = string.IsNullOrWhiteSpace(d.FullName) ? d.Id : d.FullName
            })
                .OrderBy(d => d.FullName)
                .ToList();
        }

        public async Task<List<ReadUserDto>> GetAllUsers(CancellationToken ct)
        {
            var users = await _userManager.Users
                .AsNoTracking()
                .OrderBy(u => u.FullName)
                .ToListAsync(ct);

            var result = new List<ReadUserDto>();

            foreach (var user in users)
            {
                var roles = await _userManager.GetRolesAsync(user);

                result.Add(new ReadUserDto
                {
                    Id = user.Id,
                    FullName = user.FullName ?? string.Empty,
                    Email = user.Email ?? string.Empty,
                    Roles = roles.ToList()
                });
            }

            return result;
        }

        public async Task UpdateUserAsync(string id, UpdateUserDto dto, CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var user = await _userManager.FindByIdAsync(id);

            if (user == null)
            {
                throw new KeyNotFoundException("User not found");
            }

            if (string.IsNullOrWhiteSpace(dto.FullName))
            {
                throw new RequestValidationException("Full name is required");
            }

            if (string.IsNullOrWhiteSpace(dto.Email))
            {
                throw new RequestValidationException("Email is required");
            }

            if (string.IsNullOrWhiteSpace(dto.Role))
            {
                throw new RequestValidationException("Role is required");
            }

            var email = dto.Email.Trim().ToLower();
            var role = dto.Role.Trim();

            var existingUser = await _userManager.FindByEmailAsync(email);

            if (existingUser != null && existingUser.Id != id)
            {
                throw new RequestConflictException("A user with this email already exists");
            }

            var existingRole = await _roleManager.FindByNameAsync(role);

            if (existingRole == null)
            {
                throw new KeyNotFoundException("Role does not exist");
            }

            role = existingRole.Name!;
            if (!Enum.GetNames<UserRole>().Contains(role) || user.PatientId.HasValue != (role == nameof(UserRole.Patient)))
                throw new ForbiddenOperationException();

            var currentRoles = await _userManager.GetRolesAsync(user);

            if (role != nameof(UserRole.Doctor) && currentRoles.Contains(nameof(UserRole.Doctor)))
                await RequireNoActiveDoctorAssignmentsAsync(id, ct);

            if (currentRoles.Contains(UserRole.Admin.ToString()) &&
                role != UserRole.Admin.ToString())
            {
                var admins = await _userManager
                    .GetUsersInRoleAsync(UserRole.Admin.ToString());

                if (admins.Count <= 1)
                {
                    throw new RequestConflictException("Cannot change the role of the last administrator");
                }
            }

            user.FullName = dto.FullName.Trim();
            user.Email = email;
            user.UserName = email;

            var updateResult = await _userManager.UpdateAsync(user);

            EnsureIdentitySuccess(updateResult);

            if (currentRoles.Count != 1 || !currentRoles.Contains(role))
            {
                var removeResult = await _userManager
                    .RemoveFromRolesAsync(user, currentRoles);

                EnsureIdentitySuccess(removeResult);

                var addResult = await _userManager
                    .AddToRoleAsync(user, role);

                EnsureIdentitySuccess(addResult);
                EnsureIdentitySuccess(await _userManager.UpdateSecurityStampAsync(user));
            }

            await transaction.CommitAsync(ct);
        }

        public async Task DeleteUserAsync(
    string id,
    bool confirm = false,
    CancellationToken ct = default)
        {
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var user = await _userManager.FindByIdAsync(id);

            if (user == null)
            {
                throw new KeyNotFoundException("User not found");
            }

            if (await _userManager.IsInRoleAsync(
                user, UserRole.Admin.ToString()))
            {
                var admins = await _userManager
                    .GetUsersInRoleAsync(UserRole.Admin.ToString());

                if (admins.Count <= 1)
                {
                    throw new RequestConflictException(
                        "Cannot delete the last administrator");
                }
            }

            await RequireNoActiveDoctorAssignmentsAsync(id, ct);

            var result = await _userManager.DeleteAsync(user);
            EnsureIdentitySuccess(result);
            await transaction.CommitAsync(ct);
        }

        private async Task RequireNoActiveDoctorAssignmentsAsync(string doctorId, CancellationToken ct)
        {
            if (await _uow.Appointments.HasActiveAppointmentsForDoctorAsync(doctorId, ct) ||
                await _uow.Visits.HasDraftsForDoctorAsync(doctorId, ct))
                throw new RequestConflictException("Resolve this doctor's active appointments and draft visits first.");
        }

        public async Task<List<UpcomingAppointmentDto>> GetUpcomingAppointmentsAsync(
    string id,
    CancellationToken ct = default)
        {
            var user = await _userManager.FindByIdAsync(id);

            if (user == null)
            {
                throw new KeyNotFoundException("User not found");
            }

            var appointments = await _uow.Appointments
                .GetUpcomingAppointmentsByDoctorIdAsync(id, ct);

            return appointments.Select(a => new UpcomingAppointmentDto
            {
                AppointmentId = a.AppointmentId,
                StartTime = a.StartTime,
                EndTime = a.EndTime
            }).ToList();
        }

        private void EnsureIdentitySuccess(IdentityResult result)
        {
            if (!result.Succeeded)
            {
                var errors = string.Join(" | ",
                    result.Errors.Select(e => e.Description));

                throw new RequestValidationException(errors);
            }
        }
    }
}
