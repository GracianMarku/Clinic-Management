namespace Clinic_Management.DTOs.Patients;

public sealed record PortalVisitDto(int VisitId, DateTime VisitDate);

public sealed record PortalPrescriptionItemDto(
    int PrescriptionItemId, string MedicationName, string Dose, string Frequency, string Duration, string? Instructions);

public sealed record PortalPrescriptionDto(
    int PrescriptionId, int VisitId, DateTime Date, DateTime ReleasedAt, List<PortalPrescriptionItemDto> Items);
