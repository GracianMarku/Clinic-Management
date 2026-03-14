using Clinic_Management.Enums;

namespace Clinic_Management.DTOs.Appointment
{
    public class UpdateAppointmentDto
    {
        public int PatientId { get; set; } 
        public string DoctorId { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public AppointmentStatus Status { get; set; }
        public string Reason { get; set; }
        public string Notes { get; set; }
    }
}
