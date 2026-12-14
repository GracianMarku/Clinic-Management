using Clinic_Management.Enums;

namespace Clinic_Management.Entities;

public class AppointmentRequest
{
    internal const int MaxNameLength = 100;
    internal const int MaxPhoneLength = 32;

    public int Id { get; set; }
    public required string FirstName { get; set; }
    public required string LastName { get; set; }
    public required string PhoneNumber { get; set; }
    public DateTime RequestedDateTime { get; set; }
    public AppointmentRequestStatus Status { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime? ProcessedAt { get; set; }
    public string? ProcessedByUserId { get; set; }
    public AppUser? ProcessedByUser { get; set; }
    public int? AppointmentId { get; set; }
    public Appointment? Appointment { get; set; }
}
