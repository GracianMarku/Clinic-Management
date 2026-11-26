namespace Clinic_Management.DTOs.Appointment
{
    public class UpcomingAppointmentDto
    {
        public int AppointmentId { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
    }
}
