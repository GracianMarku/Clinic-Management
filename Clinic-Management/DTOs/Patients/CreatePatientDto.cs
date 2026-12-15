using Clinic_Management.Enums;

namespace Clinic_Management.DTOs.Patients
{
    public class CreatePatientDto
    {
        public string FirstName { get; set; }
        public string LastName { get; set; }
        public DateTime? DateOfBirth { get; set; }
        public Gender? Gender { get; set; }

        public string Phone { get; set; } = string.Empty;
        public string? Address { get; set; } = string.Empty;
        public string? Notes { get; set; } = string.Empty;
    }
}
