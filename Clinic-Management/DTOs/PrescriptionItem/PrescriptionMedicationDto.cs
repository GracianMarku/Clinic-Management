namespace Clinic_Management.DTOs.PrescriptionItem;

public class PrescriptionMedicationDto
{
    public string MedicationName { get; set; } = null!;
    public string Dose { get; set; } = null!;
    public string Frequency { get; set; } = null!;
    public string Duration { get; set; } = null!;
    public string? Instructions { get; set; }
}
