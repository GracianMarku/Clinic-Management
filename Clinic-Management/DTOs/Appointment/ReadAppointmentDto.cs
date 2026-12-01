using Clinic_Management.Entities;
using Clinic_Management.Enums;

namespace Clinic_Management.DTOs.Appointment
{
    public class ReadAppointmentDto
    {
        public int AppointmentId { get; set; }
        public int? VisitId { get; set; }
        public int PatientId { get; set; } // FK
        public string DoctorId { get; set; }
        public DateTime StartTime { get; set; }
        public DateTime EndTime { get; set; }
        public AppointmentStatus Status { get; set; }
        public string Reason { get; set; }
        public string Notes { get; set; }
    }
}
