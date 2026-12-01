using Microsoft.AspNetCore.Identity;

namespace Clinic_Management.Entities
{
    public class AppUser : IdentityUser
    {
        public string? FullName { get; set; }
        public int? PatientId { get; set; }
        public Patient? Patient { get; set; }
    }
}
