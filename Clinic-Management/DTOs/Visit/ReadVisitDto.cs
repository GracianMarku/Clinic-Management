using Clinic_Management.Entities;
using Clinic_Management.Enums;

namespace Clinic_Management.DTOs.Visit
{
    public class ReadVisitDto
    {
        public int VisitId { get; set; }
        public int PatientId { get; set; }  // FK 
        public string DoctorId { get; set; }
        public int? AppointmentId { get; set; } // FK
        public DateTime VisitDate { get; set; }
        public VisitStatus Status { get; set; }

        public string? Complaint { get; set; }
        public string? Anamnesis { get; set; }
        public string? PhysicalExam { get; set; }
        public string? Diagnosis { get; set; }
        public string? TreatmentPlan { get; set; }

        public decimal? Temperature { get; set; }
        public string? BloodPressure { get; set; }
        public int? HeartRate { get; set; }
        public int? SpO2 { get; set; }
    }
}
