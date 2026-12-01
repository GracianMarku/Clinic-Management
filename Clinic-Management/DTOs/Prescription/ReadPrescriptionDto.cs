namespace Clinic_Management.DTOs.Prescription
{
    public class ReadPrescriptionDto
    {
        public int PrescriptionId { get; set; }
        public int VisitId { get; set; }
        public DateTime Date { get; set; }
        public string? Notes { get; set; }
        public DateTime? ReleasedAt { get; set; }
        public string? ReleasedByUserId { get; set; }
    }
}
