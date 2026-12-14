namespace Clinic_Management.DTOs.AI;

public sealed record MedicalDocumentAnalysisDto(
    int DocumentId,
    int TotalPageCount,
    MedicalAnalysisDto Analysis,
    IReadOnlyList<MedicalAnalysisPageWarningDto> ProcessingWarnings);

public sealed record MedicalAnalysisPageWarningDto(int PageNumber, string Message);

public sealed class MedicalAnalysisDto
{
    public required string DocumentType { get; init; }
    public required string Summary { get; init; }
    public required IReadOnlyList<MedicalFindingDto> Findings { get; init; }
    public required IReadOnlyList<string> Observations { get; init; }
    public required IReadOnlyList<string> SuggestionsForDoctor { get; init; }
    public required IReadOnlyList<string> Limitations { get; init; }
}

public sealed class MedicalFindingDto
{
    public required string TestName { get; init; }
    public required string Value { get; init; }
    public required string? Unit { get; init; }
    public required string? ReferenceRange { get; init; }
    public required string? ReportedFlag { get; init; }
    public required string Status { get; init; }
    public required string Explanation { get; init; }
    public required int SourcePage { get; init; }
}
