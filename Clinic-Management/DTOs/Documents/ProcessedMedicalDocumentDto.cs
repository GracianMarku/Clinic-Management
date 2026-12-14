namespace Clinic_Management.DTOs.Documents;

public sealed class ProcessedMedicalDocumentDto
{
    public required string OriginalFormat { get; init; }
    public required int TotalPageCount { get; init; }
    public required IReadOnlyList<ProcessedMedicalPageDto> Pages { get; init; }
}
