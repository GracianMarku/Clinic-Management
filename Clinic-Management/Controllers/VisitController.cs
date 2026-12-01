using Clinic_Management.DTOs.Visit;
using Clinic_Management.Services.Interfaces;
using Clinic_Management.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clinic_Management.Controllers
{
    [ApiController]
    [Authorize(Policy = AuthorizationPolicies.ClinicalStaff)]
    [Route("api/[controller]")]
    public class VisitController : ControllerBase
    {
        private readonly IVisitService _visitService;

        public VisitController(IVisitService visitService)
        {
            _visitService = visitService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken ct)
        {
            var visits = await _visitService.GetAllAsync(ct);
            return Ok(visits);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var visit = await _visitService.GetByIdAsync(id, ct);
            return Ok(visit);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateVisitDto dto, CancellationToken ct)
        {
            var created = await _visitService.CreateAsync(dto, ct);
            return CreatedAtAction(nameof(GetById), new { id = created.VisitId }, created);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateVisitDto dto, CancellationToken ct)
        {
            var updated = await _visitService.UpdateAsync(id, dto, ct);
            return Ok(updated);
        }

        [HttpDelete]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _visitService.DeleteAsync(id, ct);
            return NoContent();
        }

    }
}
