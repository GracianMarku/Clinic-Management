using Clinic_Management.DTOs.AI;

namespace Clinic_Management.AI.Interfaces;

public interface IMedicalAIService
{
    Task<MedicalDocumentAnalysisDto> AnalyzeAsync(int documentId, string? language = null, CancellationToken ct = default);
}
