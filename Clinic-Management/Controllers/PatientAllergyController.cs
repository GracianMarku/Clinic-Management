using Clinic_Management.DTOs.PatientAllergy;
using Clinic_Management.Services.Interfaces;
using Clinic_Management.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Identity.Client;

namespace Clinic_Management.Controllers
{
    [ApiController]
    [Authorize(Policy = AuthorizationPolicies.ClinicalStaff)]
    [Route("api/[controller]")]
    public class PatientAllergyController : ControllerBase
    {
        private readonly IPatientAllergyService _patientAllergy;

        public PatientAllergyController(IPatientAllergyService patientAllergy)
        {
            _patientAllergy = patientAllergy;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken ct)
        {
            var allergies = await _patientAllergy.GetAllAsync(ct);
            return Ok(allergies);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var allergy = await _patientAllergy.GetByIdAsync(id, ct);
            return Ok(allergy);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateAllergyDto dto, CancellationToken ct)
        {
            var created = await _patientAllergy.CreateAsync(dto, ct);
            return CreatedAtAction(nameof(GetById), new { id = created.PatientAllergyId }, created);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateAllergyDto dto, CancellationToken ct)
        {
            var updated = await _patientAllergy.UpdateAsync(id, dto, ct);
            return Ok(updated);
        }

        [HttpDelete]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _patientAllergy.DeleteAsync(id, ct);
            return NoContent();
        }

        [HttpGet("patient/{patientId:int}")]
        public async Task<IActionResult> GetByPatientId(int patientId, CancellationToken ct)
        {
            var allergies = await _patientAllergy.GetByPatientIdAsync(patientId, ct);

            return Ok(allergies);
        }
    }
}
