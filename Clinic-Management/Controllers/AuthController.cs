using Clinic_Management.DTOs.Auth;
using Clinic_Management.Services.Interfaces;
using Clinic_Management.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clinic_Management.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        [HttpPost("register")]
        [Authorize(Policy = AuthorizationPolicies.AdminOnly)]
        public async Task<IActionResult> Register(RegisterDto dto)
        {
            await _authService.RegisterAsync(dto);
            return Ok(new { message = "User registered successfully" });
        }

        [HttpPost("patient-accounts")]
        [Authorize(Policy = AuthorizationPolicies.FrontDesk)]
        public async Task<ActionResult<PatientAccountDto>> ProvisionPatient(CreatePatientAccountDto dto, CancellationToken ct)
        {
            var account = await _authService.ProvisionPatientAsync(dto, ct);
            return StatusCode(StatusCodes.Status201Created, account);
        }

        [HttpGet("patient-accounts/{patientId:int}")]
        [Authorize(Policy = AuthorizationPolicies.FrontDesk)]
        [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
        public Task<PatientAccountStatusDto> GetPatientAccountStatus(int patientId, CancellationToken ct) =>
        _authService.GetPatientAccountStatusAsync(patientId, ct);

        [HttpPost("login")]
        [AllowAnonymous]
        public async Task<IActionResult> Login(LoginDto dto)
        {
            var result = await _authService.LoginAsync(dto);
            return Ok(result);
        }
    }
}
