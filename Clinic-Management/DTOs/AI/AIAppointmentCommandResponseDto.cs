using Clinic_Management.DTOs.Appointment;
using Clinic_Management.DTOs.User;
using System.Text.Json.Serialization;

namespace Clinic_Management.DTOs.AI;

public enum AIAppointmentCommandStatus
{
    Availability,
    ClarificationRequired,
    DoctorNotFound,
    PatientNotFound,
    MultipleDoctors,
    MultiplePatients,
    UnsupportedAction,
    InvalidCommand,
    BookingPreview,
    SlotUnavailable
}

public sealed record AIAppointmentPatientCandidateDto(int PatientId, string FullName)
{
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public DateOnly? DateOfBirth { get; init; }
}

public sealed record AIAppointmentCommandResponseDto(AIAppointmentCommandStatus Status, string? Message = null)
{
    public ReadDoctorDto? Doctor { get; init; }
    public DateOnly? FromDate { get; init; }
    public DateOnly? ToDate { get; init; }
    public int? DurationMinutes { get; init; }
    public IReadOnlyList<AppointmentAvailabilitySlotDto>? Slots { get; init; }
    public IReadOnlyList<ReadDoctorDto>? DoctorCandidates { get; init; }
    public IReadOnlyList<AIAppointmentPatientCandidateDto>? PatientCandidates { get; init; }
    [JsonIgnore(Condition = JsonIgnoreCondition.WhenWritingNull)]
    public AIAppointmentBookingPreviewDto? BookingPreview { get; init; }
}
