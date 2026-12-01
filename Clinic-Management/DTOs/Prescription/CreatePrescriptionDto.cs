using Clinic_Management.DTOs.PrescriptionItem;

namespace Clinic_Management.DTOs.Prescription
{
    public class CreatePrescriptionDto
    {
        public int VisitId { get; set; }
        public DateTime Date { get; set; }
        public string? Notes { get; set; }
        public List<PrescriptionMedicationDto>? Items { get; set; }
    }
}
