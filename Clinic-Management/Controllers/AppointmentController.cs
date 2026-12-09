using Clinic_Management.DTOs.Appointment;
using Clinic_Management.Services.Interfaces;
using Clinic_Management.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clinic_Management.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AppointmentController : ControllerBase
    {
        private readonly IAppointmentService _appointmentService;

        public AppointmentController(IAppointmentService appointmentService)
        {
            _appointmentService = appointmentService;
        }

        [HttpGet]
        [Authorize(Policy = AuthorizationPolicies.Staff)]
        public async Task<IActionResult> GetAll(CancellationToken ct)
        {
            var appointments = await _appointmentService.GetAllAsync(ct);
            return Ok(appointments);
        }

        [HttpGet("availability")]
        [Authorize(Policy = AuthorizationPolicies.FrontDesk)]
        public async Task<ActionResult<IReadOnlyList<AppointmentAvailabilitySlotDto>>> GetAvailability(
            [FromQuery] AppointmentAvailabilityRequestDto request, CancellationToken ct)
        {
            return Ok(await _appointmentService.GetAvailabilityAsync(request, ct));
        }

        [HttpGet("{id:int}")]
        [Authorize(Policy = AuthorizationPolicies.Staff)]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var appointment = await _appointmentService.GetByIdAsync(id, ct);
            return Ok(appointment);
        }

        [HttpPost]
        [Authorize(Policy = AuthorizationPolicies.FrontDesk)]
        public async Task<IActionResult> Create([FromBody] CreateAppointmentDto dto, CancellationToken ct)
        {
            var created = await _appointmentService.CreateAsync(dto, ct);
            return CreatedAtAction(nameof(GetById), new { id = created.AppointmentId }, created);
        }

        [HttpPut("{id:int}")]
        [Authorize(Policy = AuthorizationPolicies.FrontDesk)]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateAppointmentDto dto, CancellationToken ct)
        {
            var updated = await _appointmentService.UpdateAsync(id, dto, ct);
            return Ok(updated);
        }

        [HttpPost("{id:int}/cancel")]
        [Authorize(Policy = AuthorizationPolicies.FrontDesk)]
        public async Task<ActionResult<ReadAppointmentDto>> Cancel(int id, CancellationToken ct)
        {
            return Ok(await _appointmentService.CancelAsync(id, ct));
        }

        [HttpPost("{id:int}/check-in")]
        [Authorize(Policy = AuthorizationPolicies.FrontDesk)]
        public async Task<ActionResult<ReadAppointmentDto>> CheckIn(int id, CancellationToken ct)
        {
            return Ok(await _appointmentService.CheckInAsync(id, ct));
        }

        [HttpPost("{id:int}/no-show")]
        [Authorize(Policy = AuthorizationPolicies.FrontDesk)]
        public async Task<ActionResult<ReadAppointmentDto>> MarkNoShow(int id, CancellationToken ct)
        {
            return Ok(await _appointmentService.MarkNoShowAsync(id, ct));
        }

        [HttpDelete]
        [Authorize(Policy = AuthorizationPolicies.AdminOnly)]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _appointmentService.DeleteAsync(id, ct);
            return NoContent();
        }

    }
}
