namespace Clinic_Management.DTOs.Documents;

public sealed class ProcessedMedicalPageDto
{
    public required int PageNumber { get; init; }
    public string? ExtractedText { get; init; }
    public string? ImageBase64 { get; init; }
    public IReadOnlyList<string> Warnings { get; init; } = [];
}
