namespace Clinic_Management.Entities
{
    public class Patient
    {
        public int PatientId { get; set; }
        public string FirstName { get; set; }
        public string LastName { get; set; }
        public DateTime DateOfBirth { get; set; }
        public enum Gender;
        public string Phone;
        public string Address { get; set; }
        public string Note { get; set; }

    }
}
