using Clinic_Management.Entities;

namespace Clinic_Management.DTOs.PatientAllergy
{
    public class CreateAllergyDto
    {
        public int PatientId { get; set; } // FK
        public string Allergen { get; set; }
        public string? Reaction { get; set; }
        public string? Severity { get; set; }
        public string? Notes { get; set; }
    }
}
