using Clinic_Management.Enums;

namespace Clinic_Management.Entities
{
    public class Appointment
    {
       public int AppointmentId { get; set; }
       public Patient Patient { get; set; } // Navigation property
       public int PatientId { get; set; } // FK
       public string DoctorId { get; set; }
       public DateTime StartTime { get; set; }
       public DateTime EndTime { get; set; }
       public AppointmentStatus Status { get; set; }
       public string Reason { get; set; }
       public string Notes { get; set; }
       public Visit? Visit { get; set; } // Navigation Property
    }
}
