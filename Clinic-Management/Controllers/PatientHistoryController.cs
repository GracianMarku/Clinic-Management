using Clinic_Management.DTOs.AI;
using Clinic_Management.Services.Interfaces;
using Clinic_Management.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clinic_Management.Controllers
{
    [ApiController]
    [Authorize(Policy = AuthorizationPolicies.ClinicalStaff)]
    [Route("api/patients/{patientId:int}/ai-summary")]
    public class PatientHistoryController : ControllerBase
    {
        private readonly IPatientHistoryService _patientHistoryService;

        public PatientHistoryController(
            IPatientHistoryService patientHistoryService)
        {
            _patientHistoryService = patientHistoryService;
        }

        [HttpPost]
        public async Task<ActionResult<PatientHistorySummaryResponseDto>> GenerateSummary(
            int patientId,
            [FromBody] PatientHistorySummaryRequestDto request,
            CancellationToken ct = default)
        {
            var result = await _patientHistoryService.GenerateSummaryAsync(patientId, request, ct);

            return Ok(result);
        }
    }
}
