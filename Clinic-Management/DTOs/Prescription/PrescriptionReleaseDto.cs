namespace Clinic_Management.DTOs.Prescription;

public sealed record PrescriptionReleaseDto(int PrescriptionId, DateTime ReleasedAt, string ReleasedByUserId);
