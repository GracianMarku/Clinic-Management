using Clinic_Management.Auth;
using Clinic_Management.DTOs.AppointmentRequests;
using Clinic_Management.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;

namespace Clinic_Management.Controllers;

[ApiController]
[Route("api/appointment-requests")]
[Authorize(Policy = AuthorizationPolicies.FrontDesk)]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
public class AppointmentRequestController(IAppointmentRequestService service) : ControllerBase
{
    internal const string SubmissionRateLimit = "AppointmentRequestSubmission";

    [HttpPost]
    [AllowAnonymous]
    [EnableRateLimiting(SubmissionRateLimit)]
    [RequestSizeLimit(4096)]
    public async Task<ActionResult<AppointmentRequestReceiptDto>> Create([FromBody] CreateAppointmentRequestDto dto, CancellationToken ct)
    {
        return StatusCode(StatusCodes.Status201Created, await service.CreateAsync(dto, ct));
    }

    [HttpGet]
    public async Task<ActionResult<AppointmentRequestPageDto>> GetAll([FromQuery] AppointmentRequestQueryDto query, CancellationToken ct)
    {
        return Ok(await service.GetPageAsync(query, ct));
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ReadAppointmentRequestDto>> GetById(int id, CancellationToken ct)
    {
        return Ok(await service.GetByIdAsync(id, ct));
    }

    [HttpGet("{id:int}/availability")]
    public async Task<ActionResult<AppointmentRequestAvailabilityDto>> GetAvailability(
        int id, [FromQuery] DateTime? requestedDateTime, CancellationToken ct)
    {
        return Ok(await service.GetAvailabilityAsync(id, requestedDateTime, ct));
    }

    [HttpPost("{id:int}/confirm")]
    public async Task<ActionResult<ConfirmedAppointmentRequestDto>> Confirm(
        int id, [FromBody] ConfirmAppointmentRequestDto dto, CancellationToken ct)
    {
        return Ok(await service.ConfirmAsync(id, dto, ct));
    }

    [HttpPost("{id:int}/reject")]
    public async Task<ActionResult<ReadAppointmentRequestDto>> Reject(int id, CancellationToken ct)
    {
        return Ok(await service.RejectAsync(id, ct));
    }
}
