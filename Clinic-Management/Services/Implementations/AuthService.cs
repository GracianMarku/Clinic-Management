using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using Clinic_Management.Configurations;
using Clinic_Management.DTOs.Auth;
using Clinic_Management.Entities;
using Clinic_Management.Services.Interfaces;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

using Clinic_Management.Auth;
using Clinic_Management.Data;
using Clinic_Management.Enums;
using Clinic_Management.Repositories.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Clinic_Management.Services.Implementations
{
    public class AuthService : IAuthService
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly JwtSettings _jwtSettings;
        private readonly ClinicDbContext _db;
        private readonly IUnitOfWork _uow;
        private readonly ClinicalAccess _access;

        public AuthService(UserManager<AppUser> userManager, RoleManager<IdentityRole> roleManager, IOptions<JwtSettings> jwtSettings,
            ClinicDbContext db, IUnitOfWork uow, ClinicalAccess access)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _jwtSettings = jwtSettings.Value;
            _db = db;
            _uow = uow;
            _access = access;
        }

        public async Task RegisterAsync(RegisterDto dto)
        {
            var role = await _roleManager.FindByNameAsync(dto.Role.Trim());
            if (role?.Name == null || !Enum.GetNames<UserRole>().Contains(role.Name))
                throw new KeyNotFoundException("Staff role not found.");
            if (role.Name == nameof(UserRole.Patient))
                throw new ForbiddenOperationException();

            await using var transaction = await _db.Database.BeginTransactionAsync();
            await CreateAccountAsync(dto.FullName, dto.Email, dto.Password, role.Name);
            await transaction.CommitAsync();
        }

        public async Task<PatientAccountDto> ProvisionPatientAsync(CreatePatientAccountDto dto, CancellationToken ct)
        {
            RequireFrontDesk();
            await using var transaction = await _uow.BeginSerializableAsync(ct);
            var patient = await _uow.Patients.GetByIdAsync(dto.PatientId, ct)
                ?? throw new KeyNotFoundException("Patient not found.");
            if (await _uow.Patients.HasLinkedAccountAsync(patient.PatientId, ct))
                throw new RequestConflictException("This patient already has an account.");

            var user = await CreateAccountAsync($"{patient.FirstName} {patient.LastName}", dto.Email, dto.Password,
                nameof(UserRole.Patient), patient.PatientId);
            await transaction.CommitAsync(ct);
            return new PatientAccountDto(user.Id, patient.PatientId, user.Email!);
        }

        public async Task<PatientAccountStatusDto> GetPatientAccountStatusAsync(int patientId, CancellationToken ct = default)
        {
            RequireFrontDesk();

            var patient = await _uow.Patients.GetByIdAsync(patientId, ct);

            if (patient == null)
                throw new KeyNotFoundException("Patient not found.");

            var account = await _uow.Patients
                .GetPatientAccountAsync(patientId, ct);

            return new PatientAccountStatusDto(
                account != null,
                account?.Email);
        }

        private void RequireFrontDesk()
        {
            if (!_access.IsAdmin && !_access.IsReceptionist) throw new ForbiddenOperationException();
        }

        private async Task<AppUser> CreateAccountAsync(string fullName, string email, string password, string role, int? patientId = null)
        {
            email = email.Trim().ToLowerInvariant();
            if (string.IsNullOrWhiteSpace(fullName)) throw new RequestValidationException("Full name is required.");
            if (await _userManager.FindByEmailAsync(email) != null)
                throw new RequestConflictException("A user with this email already exists.");

            var user = new AppUser { FullName = fullName.Trim(), Email = email, UserName = email, PatientId = patientId };
            EnsureIdentitySuccess(await _userManager.CreateAsync(user, password));
            EnsureIdentitySuccess(await _userManager.AddToRoleAsync(user, role));
            return user;
        }

        private static void EnsureIdentitySuccess(IdentityResult result)
        {
            if (!result.Succeeded)
                throw new RequestValidationException(string.Join(" | ", result.Errors.Select(error => error.Description)));
        }

        public async Task<AuthResponseDto> LoginAsync(LoginDto dto)
        {
            var email = dto.Email.Trim().ToLower();

            var user = await _userManager.FindByEmailAsync(email);

            if(user == null)
            {
                throw new UnauthorizedAccessException("Invalid email or password");
            }

            var passwordValid = await _userManager.CheckPasswordAsync(user, dto.Password);

            if(!passwordValid)
            {
                throw new UnauthorizedAccessException("Invalid email or password");
            }

            var roles = await _userManager.GetRolesAsync(user);
            var role = roles.Count == 1 ? roles[0] : null;
            if (role == null || string.IsNullOrEmpty(user.SecurityStamp) || !CurrentAccount.HasValidRole(user, roles, role))
                throw new UnauthorizedAccessException("Invalid account.");

            var token = await GenerateJwtTokenAsync(user, roles);
            var expiresAt = DateTime.UtcNow.AddMinutes(_jwtSettings.DurationInMinutes);

            return new AuthResponseDto
            {
                Token = token,
                Email = user.Email ?? string.Empty,
                Role = role,
                ExpiresAt = expiresAt
            };

        }

        private async Task<string> GenerateJwtTokenAsync(AppUser user, IList<string> roles)
        {
            var userClaims = await _userManager.GetClaimsAsync(user);

            var claims = new List<Claim>
            {
                new Claim(JwtRegisteredClaimNames.Sub, user.Id),
                new Claim(JwtRegisteredClaimNames.Email, user.Email ?? string.Empty),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
                new Claim(ClaimTypes.NameIdentifier, user.Id),
                new Claim(ClaimTypes.Name, user.UserName ?? string.Empty),
                new Claim(CurrentAccount.SecurityStampClaim, CurrentAccount.AccountVersion(user.SecurityStamp!))
            };

            claims.AddRange(userClaims.Where(claim =>
            {
                var type = JwtSecurityTokenHandler.DefaultInboundClaimTypeMap.TryGetValue(claim.Type, out var mapped)
                    ? mapped : claim.Type;
                return type != ClaimTypes.Role && type != ClaimTypes.NameIdentifier &&
                    type != ClaimTypes.Name && type != JwtRegisteredClaimNames.Sub && type != CurrentAccount.SecurityStampClaim;
            }));

            foreach(var role in roles)
            {
                claims.Add(new Claim(ClaimTypes.Role, role));
            }

            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwtSettings.Key));
            var credentials = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var expires = DateTime.UtcNow.AddMinutes(_jwtSettings.DurationInMinutes);

            var token = new JwtSecurityToken(
                issuer: _jwtSettings.Issuer,
                audience: _jwtSettings.Audience,
                claims: claims,
                expires: expires,
                signingCredentials: credentials
                );

            return new JwtSecurityTokenHandler().WriteToken(token);

        }
         
    }
}
