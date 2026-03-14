namespace Clinic_Management.Entities
{
    public class PatientAllergy
    {
       public int PatientAllergyId { get; set; }
       public Patient Patient { get; set; } // Navigation Property
       public int PatientId { get; set; } // FK
       public string Allergen {  get; set; }  
       public string Reaction { get; set; }
       public string Severity { get; set; }
       public string Notes { get; set; }

    }
}
