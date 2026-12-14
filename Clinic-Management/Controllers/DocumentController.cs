using Clinic_Management.DTOs.Documents;
using Clinic_Management.Services.Interfaces;
using Clinic_Management.AI.Interfaces;
using Clinic_Management.DTOs.AI;
using Clinic_Management.Auth;
using Clinic_Management.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Clinic_Management.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class DocumentController : ControllerBase
    {
        private readonly IDocumentService _documentService;

        public DocumentController(IDocumentService documentService)
        {
            _documentService = documentService;
        }

        [HttpGet]
        [Authorize(Policy = AuthorizationPolicies.ClinicalStaff)]
        public async Task<IActionResult> GetAll(CancellationToken ct)
        {
            var documents = await _documentService.GetAllAsync(ct);
            return Ok(documents);
        }

        [HttpGet("{id:int}")]
        [Authorize(Policy = AuthorizationPolicies.ClinicalStaff)]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var document = await _documentService.GetByIdAsync(id, ct);
            return Ok(document);
        }

        [HttpPost]
        [Authorize(Policy = AuthorizationPolicies.Staff)]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(12 * 1024 * 1024)]
        public async Task<IActionResult> Create([FromForm] CreateDocumentDto dto, CancellationToken ct)
        {
            var created = await _documentService.CreateAsync(dto, ct);

            if (User.IsInRole(nameof(UserRole.Receptionist)))
                return StatusCode(StatusCodes.Status201Created, new DocumentUploadReceiptDto(created.DocumentId, created.UploadedAt));

            return CreatedAtAction(nameof(GetById), new { id = created.DocumentId }, created);
        }

        [HttpPut("{id:int}")]
        [Authorize(Policy = AuthorizationPolicies.AdminOnly)]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateDocumentDto dto, CancellationToken ct)
        {
            var updated = await _documentService.UpdateAsync(id, dto, ct);
            return Ok(updated);
        }

        [HttpDelete("{id:int}")]
        [Authorize(Policy = AuthorizationPolicies.AdminOnly)]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _documentService.DeleteAsync(id, ct);

            return NoContent();
        }

        [HttpGet("{id:int}/download")]
        [Authorize(Policy = AuthorizationPolicies.ClinicalStaff)]
        public async Task<IActionResult> Download(int id, CancellationToken ct)
        {
            var document = await _documentService.GetFileAsync(id, ct);

            return File(document.FileStream, document.ContentType, document.FileName);
        }

        [HttpPost("{id:int}/analyze")]
        [Authorize(Policy = AuthorizationPolicies.ClinicalStaff)]
        [ResponseCache(NoStore = true, Location = ResponseCacheLocation.None)]
        public async Task<ActionResult<MedicalDocumentAnalysisDto>> Analyze(
            int id, [FromQuery] string? language, [FromServices] IMedicalAIService medicalAI, CancellationToken ct)
        {
            return Ok(await medicalAI.AnalyzeAsync(id, language, ct));
        }

        [HttpGet("{id:int}/preview")]
        [Authorize(Policy = AuthorizationPolicies.ClinicalStaff)]
        public async Task<IActionResult> Preview(int id, CancellationToken ct)
        {
            var document = await _documentService.GetFileAsync(id, ct);

            Response.Headers["X-Content-Type-Options"] = "nosniff";
            Response.Headers["Content-Disposition"] = "inline";

            return File(document.FileStream, document.ContentType, enableRangeProcessing: true);
        }
    }
}
