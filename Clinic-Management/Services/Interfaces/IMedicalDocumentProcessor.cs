using Clinic_Management.DTOs.Documents;

namespace Clinic_Management.Services.Interfaces;

public interface IMedicalDocumentProcessor
{
    // The caller authorizes access, opens the document via IDocumentService, and owns the stream.
    // The stream must be positioned at the document start. Any returned images are PNG data.
    Task<ProcessedMedicalDocumentDto> ProcessAsync(DocumentFileDto document, CancellationToken ct = default);
}
