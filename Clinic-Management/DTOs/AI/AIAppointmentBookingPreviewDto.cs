using Clinic_Management.DTOs.Appointment;

namespace Clinic_Management.DTOs.AI;

public sealed record AIAppointmentBookingPreviewDto(
    AIAppointmentPatientCandidateDto Patient,
    DateOnly Date,
    DateTimeOffset StartTime,
    DateTimeOffset EndTime,
    int DurationMinutes,
    CreateAppointmentDto CreateRequest);
