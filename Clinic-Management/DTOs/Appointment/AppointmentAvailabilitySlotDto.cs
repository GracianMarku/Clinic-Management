namespace Clinic_Management.DTOs.Appointment
{
    public record AppointmentAvailabilitySlotDto(DateTimeOffset StartTime, DateTimeOffset EndTime);
}
