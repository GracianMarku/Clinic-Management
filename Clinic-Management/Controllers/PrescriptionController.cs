using Clinic_Management.DTOs.Prescription;
using Clinic_Management.Services.Interfaces;
using Clinic_Management.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clinic_Management.Controllers
{
    [ApiController]
    [Authorize(Policy = AuthorizationPolicies.ClinicalStaff)]
    [Route("api/[controller]")]
    public class PrescriptionController : ControllerBase
    {
        private readonly IPrescriptionService _prescription;

        public PrescriptionController(IPrescriptionService prescription)
        {
            _prescription = prescription;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken ct)
        {
            var prescriptions = await _prescription.GetAllAsync(ct);
            return Ok(prescriptions);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id,  CancellationToken ct)
        {
            var presription = await _prescription.GetByIdAsync(id, ct);
            return Ok(presription);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreatePrescriptionDto dto, CancellationToken ct)
        {
            var created = await _prescription.CreateAsync(dto, ct);
            return CreatedAtAction(nameof(GetById), new { id = created.PrescriptionId }, created);
        }

        [HttpPut]
        public async Task<IActionResult> Update(int id, [FromBody] UpdatePrescriptionDto dto, CancellationToken ct)
        {
            var updated = await _prescription.UpdateAsync(id, dto, ct);
            return Ok(updated);
        }

        [HttpPost("{id:int}/release")]
        public async Task<ActionResult<PrescriptionReleaseDto>> Release(int id, CancellationToken ct)
        {
            return Ok(await _prescription.ReleaseAsync(id, ct));
        }

        [HttpDelete]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _prescription.DeleteAsync(id, ct);
            return NoContent();
        }

    }
}
