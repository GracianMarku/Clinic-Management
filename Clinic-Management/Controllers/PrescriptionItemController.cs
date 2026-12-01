using Clinic_Management.DTOs.PrescriptionItem;
using Clinic_Management.Services.Interfaces;
using Clinic_Management.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clinic_Management.Controllers
{
    [ApiController]
    [Authorize(Policy = AuthorizationPolicies.ClinicalStaff)]
    [Route("api/[controller]")]
    public class PrescriptionItemController : ControllerBase
    {
        private readonly IPrescriptionItemService _itemService;

        public PrescriptionItemController(IPrescriptionItemService itemService)
        {
            _itemService = itemService;
        }

        [HttpGet]
        public async Task<IActionResult> GetAll(CancellationToken ct)
        {
            var prescriptionItems = await _itemService.GetAllAsync(ct);
            return Ok(prescriptionItems);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var prescriptionItem = await _itemService.GetByIdAsync(id, ct);
            return Ok(prescriptionItem);
        }

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreatePrescriptionItemDto dto, CancellationToken ct)
        {
            var created = await _itemService.CreateAsync(dto, ct);
            return CreatedAtAction(nameof(GetById), new { id = created.PrescriptionItemId }, created);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdatePrescriptionItemDto dto, CancellationToken ct)
        {
            var updated = await _itemService.UpdateAsync(id, dto, ct);
            return Ok(updated);
        }

        [HttpDelete]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _itemService.DeleteAsync(id, ct);
            return NoContent();
        }


    }
}
