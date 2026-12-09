namespace Clinic_Management.DTOs.Appointment
{
    public class AppointmentAvailabilityRequestDto
    {
        public string DoctorId { get; set; } = string.Empty;
        public int? PatientId { get; set; }
        public DateOnly FromDate { get; set; }
        public DateOnly ToDate { get; set; }
        public TimeOnly? StartTime { get; set; }
        public TimeOnly? EndTime { get; set; }
        public int? DurationMinutes { get; set; }
    }
}
