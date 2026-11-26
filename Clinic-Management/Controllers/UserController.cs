using Clinic_Management.DTOs.Appointment;
using Clinic_Management.DTOs.User;
using Clinic_Management.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;

namespace Clinic_Management.Controllers
{
    [ApiController]
    [Route("api/users")]
    public class UserController : ControllerBase
    {
        private readonly IUserService _userService;

        public UserController(IUserService userService)
        {
            _userService = userService;
        }


        [HttpGet("doctors")]
        public async Task<ActionResult<List<ReadDoctorDto>>> GetDoctors()
        {
            var doctors = await _userService.GetDoctorsAsync();

            return Ok(doctors);
        }

        [HttpGet]
        public async Task<ActionResult<List<ReadUserDto>>> GetAll(CancellationToken ct = default)
        {
            var users = await _userService.GetAllUsers(ct);

            return Ok(users);
        }

        [HttpPut("{id}")]
        public async Task<IActionResult> Update(string id, UpdateUserDto dto, CancellationToken ct = default)
        {
            await _userService.UpdateUserAsync(id, dto, ct);

            return Ok();
        }

        [HttpDelete("{id}")]
        public async Task<IActionResult> Delete(
    string id,
    [FromQuery] bool confirm = false,
    CancellationToken ct = default)
        {
            await _userService.DeleteUserAsync(id, confirm, ct);

            return NoContent();
        }

        [HttpGet("{id}/upcoming-appointments")]
        public async Task<ActionResult<List<UpcomingAppointmentDto>>> GetUpcomingAppointments(
    string id,
    CancellationToken ct = default)
        {
            var appointments = await _userService
                .GetUpcomingAppointmentsAsync(id, ct);

            return Ok(appointments);
        }
    }
}
