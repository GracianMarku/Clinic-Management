namespace Clinic_Management.Entities
{
    public class PrescriptionItem
    {
        public int PrescriptionItemId { get; set; }
        public Prescription Prescription { get; set; }
        public int PrescriptionId { get; set; }
        public string MedicationName { get; set; }
        public string Dose { get; set; }
        public string Frequency { get; set; }
        public string Duration { get; set; }
        public string? Instructions { get; set; }

        public static string NormalizeMedicationName(string name) => name.Trim().ToLowerInvariant();
    }
}
