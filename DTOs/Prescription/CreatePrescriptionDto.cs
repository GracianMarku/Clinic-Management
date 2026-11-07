namespace Clinic_Management.DTOs.Prescription
{
    public class CreatePrescriptionDto
    {
        public int VisitId { get; set; }
        public DateTime Date { get; set; }
        public string? Notes { get; set; }
    }
}
