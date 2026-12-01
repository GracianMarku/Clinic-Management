using Clinic_Management.Auth;
using Clinic_Management.DTOs.Patients;
using Clinic_Management.Services.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clinic_Management.Controllers;

[ApiController]
[Authorize(Policy = AuthorizationPolicies.PatientPortal)]
[ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
[Route("api/me")]
public sealed class PatientPortalController(IPatientService patients) : ControllerBase
{
    [HttpGet("visits")]
    public Task<List<PortalVisitDto>> GetVisits(CancellationToken ct) => patients.GetPortalVisitsAsync(ct);

    [HttpGet("visits/{id:int}")]
    public Task<PortalVisitDto> GetVisit(int id, CancellationToken ct) => patients.GetPortalVisitAsync(id, ct);

    [HttpGet("prescriptions")]
    public Task<List<PortalPrescriptionDto>> GetPrescriptions(CancellationToken ct) => patients.GetPortalPrescriptionsAsync(ct);

    [HttpGet("prescriptions/{id:int}")]
    public Task<PortalPrescriptionDto> GetPrescription(int id, CancellationToken ct) => patients.GetPortalPrescriptionAsync(id, ct);
}
