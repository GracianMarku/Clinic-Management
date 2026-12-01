using Microsoft.AspNetCore.Http.Features;

namespace Clinic_Management.Entities
{
    public class Prescription
    {
        public int PrescriptionId { get; set; }
        public Visit Visit { get; set; }
        public int VisitId { get; set; }
        public DateTime Date { get; set; }
        public string? Notes { get; set; }
        public DateTime? ReleasedAt { get; set; }
        public string? ReleasedByUserId { get; set; }

        public void RevokeRelease()
        {
            ReleasedAt = null;
            ReleasedByUserId = null;
        }

        public ICollection<PrescriptionItem> PrescriptionItem { get; set; } = new List<PrescriptionItem>();
    }
}
