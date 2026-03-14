using Clinic_Management.Enums;

namespace Clinic_Management.DTOs.Patients
{
    public class PatientReadDto
    {
        public int PatientId { get; set; }
        public string FirstName { get; set; }
        public string LastName { get; set; }
        public DateTime DateOfBirth { get; set; }
        public Gender Gender { get; set; }

        public string Phone { get; set; }
        public string? Address { get; set; }
        public string? Notes { get; set; }
    }
}
