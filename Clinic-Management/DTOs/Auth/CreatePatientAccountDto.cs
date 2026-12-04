namespace Clinic_Management.DTOs.Auth;

public sealed record CreatePatientAccountDto(int PatientId, string Email, string Password);

public sealed record PatientAccountDto(string UserId, int PatientId, string Email);

public sealed record PatientAccountStatusDto(bool Exists, string? Email);
