using Clinic_Management.DTOs.Documents;
using Clinic_Management.Services.Interfaces;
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
        public async Task<IActionResult> GetAll(CancellationToken ct)
        {
            var documents = await _documentService.GetAllAsync(ct);
            return Ok(documents);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var document = await _documentService.GetByIdAsync(id, ct);
            return Ok(document);
        }

        [HttpPost]
        [Consumes("multipart/form-data")]
        [RequestSizeLimit(12 * 1024 * 1024)]
        public async Task<IActionResult> Create([FromForm] CreateDocumentDto dto, CancellationToken ct)
        {
            var created = await _documentService.CreateAsync(dto, ct);

            return CreatedAtAction(nameof(GetById), new { id = created.DocumentId }, created);
        }

        [HttpPut("{id:int}")]
        public async Task<IActionResult> Update(int id, [FromBody] UpdateDocumentDto dto, CancellationToken ct)
        {
            var updated = await _documentService.UpdateAsync(id, dto, ct);
            return Ok(updated);
        }

        [HttpDelete("{id:int}")]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _documentService.DeleteAsync(id, ct);

            return NoContent();
        }

        [HttpGet("{id:int}/download")]
        public async Task<IActionResult> Download(int id, CancellationToken ct)
        {
            var document = await _documentService.GetFileAsync(id, ct);

            return File(document.FileStream, document.ContentType, document.FileName);
        }

        [HttpGet("{id:int}/preview")]
        public async Task<IActionResult> Preview(int id, CancellationToken ct)
        {
            var document = await _documentService.GetFileAsync(id, ct);

            Response.Headers["X-Content-Type-Options"] = "nosniff";
            Response.Headers["Content-Disposition"] = "inline";

            return File(document.FileStream, document.ContentType, enableRangeProcessing: true);
        }
    }
}
