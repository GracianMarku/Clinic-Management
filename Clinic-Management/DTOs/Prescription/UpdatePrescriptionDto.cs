namespace Clinic_Management.DTOs.Prescription
{
    public class UpdatePrescriptionDto
    {

        public int VisitId { get; set; }
        public DateTime Date { get; set; }
        public string? Notes { get; set; }
    }
}
