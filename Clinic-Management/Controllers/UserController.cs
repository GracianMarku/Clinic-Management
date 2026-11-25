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
    }
}
