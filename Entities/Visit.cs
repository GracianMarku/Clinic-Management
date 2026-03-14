using Clinic_Management.Enums;
using System.Net.NetworkInformation;

namespace Clinic_Management.Entities
{
    public class Visit
    {
        public int VisitId { get; set; }
        public Patient Patient { get; set; } // Navigation Property
        public int PatientId { get; set; }  // FK 
        public string DoctorId {  get; set; } 
        public Appointment? Appointment { get; set; } // Navigation Property
        public int? AppointmentId { get; set; } // FK
        public DateTime VisitDate { get; set; }
        public VisitStatus Status { get; set; }

        public string? Complaint { get; set; }
        public string? Anamnesis { get; set; }
        public string? PhysicalExam { get; set; }
        public string? Diagnosis { get; set; }
        public string? TreatmentPlan { get; set; }

        public decimal? Temperature { get; set; }
        public string?  BloodPressure { get; set; }
        public int? HeartRate { get; set; }
        public int? SpO2 { get; set; }

        public ICollection<Prescription> Prescriptions { get; set; } = new List<Prescription>();
        public ICollection<Document> Documents { get; set; } = new List<Document>();
    }
}
