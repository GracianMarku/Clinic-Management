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

namespace Clinic_Management.Services.Implementations
{
    public class AuthService : IAuthService
    {
        private readonly UserManager<AppUser> _userManager;
        private readonly RoleManager<IdentityRole> _roleManager;
        private readonly JwtSettings _jwtSettings;

        public AuthService(UserManager<AppUser> userManager, RoleManager<IdentityRole> roleManager, IOptions<JwtSettings> jwtSettings)
        {
            _userManager = userManager;
            _roleManager = roleManager;
            _jwtSettings = jwtSettings.Value;
        }

        public async Task RegisterAsync(RegisterDto dto)
        {
            var email = dto.Email.Trim().ToLower();
            var role = dto.Role.Trim();

            var existingUser = await _userManager.FindByEmailAsync(email);

            if (string.IsNullOrWhiteSpace(dto.FullName))
            {
                throw new ArgumentException("Full name is required");
            }

            if (existingUser != null)
            {
                throw new InvalidOperationException("A user with this email already exists");
            }

            if (!await _roleManager.RoleExistsAsync(role))
            {
                throw new KeyNotFoundException($"Role '{role}' does not exist");
            }

            var user = new AppUser
            {
                FullName = dto.FullName.Trim(),
                Email = email,
                UserName = email
            };

            var result = await _userManager.CreateAsync(user, dto.Password);

            if(!result.Succeeded)
            {
                var errors = string.Join(" | ", result.Errors.Select(e => e.Description));
                throw new ArgumentException(errors);
            }

            var roleResult = await _userManager.AddToRoleAsync(user, role);

            if(!roleResult.Succeeded)
            {
                var errors = string.Join(" | ", roleResult.Errors.Select(e => e.Description));
                throw new ArgumentException(errors);
            }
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
            var role = roles.FirstOrDefault() ?? string.Empty;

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
                new Claim(ClaimTypes.Name, user.UserName ?? string.Empty)
            };

            claims.AddRange(userClaims);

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
