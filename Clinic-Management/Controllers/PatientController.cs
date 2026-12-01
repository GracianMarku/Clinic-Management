using Clinic_Management.DTOs.Patients;
using Clinic_Management.Services.Interfaces;
using Clinic_Management.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clinic_Management.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class PatientController : ControllerBase
    {
        private readonly IPatientService _patientService;

        public PatientController(IPatientService patientService)
        {
            _patientService = patientService;
        }

        [HttpGet]
        [Authorize(Policy = AuthorizationPolicies.Staff)]
        public async Task<IActionResult> GetAll(CancellationToken ct)
        {
            var patients = await _patientService.GetAllAsync(ct);
            return Ok(patients);
        }

        [HttpGet("{id:int}")]
        [Authorize(Policy = AuthorizationPolicies.Staff)]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var patient = await _patientService.GetByIdAsync(id, ct);
            return Ok(patient);
        }

        [HttpPost]
        [Authorize(Policy = AuthorizationPolicies.FrontDesk)]
        public async Task<IActionResult> Create([FromBody] CreatePatientDto dto, CancellationToken ct)
        {
            var created = await _patientService.CreateAsync(dto, ct);
            return Ok(created);
        }

        [HttpPut("{id:int}")]
        [Authorize(Policy = AuthorizationPolicies.FrontDesk)]
        public async Task<IActionResult> Update(int id, [FromBody] UpdatePatientDto dto, CancellationToken ct)
        {
            var updated = await _patientService.UpdateAsync(id, dto, ct);
            return Ok(updated);
        }

        [HttpDelete("{id:int}")]
        [Authorize(Policy = AuthorizationPolicies.AdminOnly)]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _patientService.DeleteAsync(id, ct);
            return NoContent();
        }

     }
}
