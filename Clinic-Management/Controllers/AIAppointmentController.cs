using Clinic_Management.Auth;
using Clinic_Management.DTOs.AI;
using Clinic_Management.Filters;
using Clinic_Management.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clinic_Management.Controllers;

[ApiController]
[Route("api/ai/appointments")]
[Authorize(Policy = AuthorizationPolicies.FrontDesk)]
public class AIAppointmentController(IAIAppointmentService appointmentAssistant) : ControllerBase
{
    [HttpPost("command")]
    public async Task<ActionResult<AIAppointmentCommandResponseDto>> Execute(
        [FromBody] AIAppointmentCommandRequestDto request, CancellationToken ct)
    {
        return Ok(await appointmentAssistant.ExecuteAsync(request.Message, ct));
    }

    [HttpPost("transcribe")]
    [Consumes("multipart/form-data")]
    [TypeFilter(typeof(AppointmentAudioUploadLimitsFilter))]
    public async Task<ActionResult<AppointmentTranscriptionResponseDto>> Transcribe(
        [FromForm] AppointmentTranscriptionRequestDto request, CancellationToken ct)
    {
        return Ok(await appointmentAssistant.TranscribeAsync(request, ct));
    }
}
