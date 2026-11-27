using Clinic_Management.Enums;

namespace Clinic_Management.DTOs.Documents
{
    public class CreateDocumentDto
    {
        public int PatientId { get; set; }
        public int? VisitId { get; set; }
        public DocumentType Type { get; set; }
        public string? Description { get; set; }

        public IFormFile File { get; set; } = null!;
    }
}
