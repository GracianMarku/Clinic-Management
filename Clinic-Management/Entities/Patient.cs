using Clinic_Management.Enums;

namespace Clinic_Management.Entities
{
    public class Patient
    {
        public int PatientId { get; set; }
        public string FirstName { get; set; }
        public string LastName { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public Gender? Gender { get; set; }

        public string Phone {  get; set; }
        public string Address { get; set; }
        public string Notes { get; set; }

        public DateTime? CreatedAt { get; set; }

        public ICollection<PatientAllergy> Allergies { get; set; } = new List<PatientAllergy>();
        public ICollection<Visit> Visits { get; set; } = new List<Visit>();
        public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
        public ICollection<Document> Documents { get; set; } = new List<Document>();
    }
}
