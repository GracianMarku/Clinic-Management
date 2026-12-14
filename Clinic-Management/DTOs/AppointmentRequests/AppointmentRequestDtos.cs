using System.Text.Json.Serialization;
using Clinic_Management.DTOs.Appointment;
using Clinic_Management.Enums;

namespace Clinic_Management.DTOs.AppointmentRequests;

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class CreateAppointmentRequestDto
{
    public string FirstName { get; init; } = string.Empty;
    public string LastName { get; init; } = string.Empty;
    public string PhoneNumber { get; init; } = string.Empty;
    // Offset-free input is clinic wall time. A UTC timestamp also identifies the preferred instant.
    public DateTime RequestedDateTime { get; init; }
}

public record AppointmentRequestReceiptDto(int Id, AppointmentRequestStatus Status, DateTime CreatedAt);

public class ReadAppointmentRequestDto
{
    public int Id { get; set; }
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public required string PhoneNumber { get; set; }
    public DateTime RequestedDateTime { get; set; }
    public AppointmentRequestStatus Status { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ProcessedAt { get; set; }
    public string? ProcessedByUserId { get; set; }
    public int? AppointmentId { get; set; }
}

public class AppointmentRequestQueryDto
{
    public int Page { get; init; } = 1;
    public int PageSize { get; init; } = 20;
    public AppointmentRequestStatus? Status { get; init; }
}

public record AppointmentRequestPageDto(
    IReadOnlyList<ReadAppointmentRequestDto> Items, int Page, int PageSize, int Total);

[JsonUnmappedMemberHandling(JsonUnmappedMemberHandling.Disallow)]
public class ConfirmAppointmentRequestDto
{
    public int PatientId { get; init; }
    public string DoctorId { get; init; } = string.Empty;
    public DateTime AppointmentDateTime { get; init; }
}

public record AvailableAppointmentDoctorDto(string DoctorId, string DisplayName);

public record AppointmentRequestAvailabilityDto(
    DateTimeOffset StartTime, DateTimeOffset EndTime, IReadOnlyList<AvailableAppointmentDoctorDto> AvailableDoctors);

public record ConfirmedAppointmentRequestDto(ReadAppointmentRequestDto Request, ReadAppointmentDto Appointment);
