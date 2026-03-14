using Clinic_Management.Enums;

namespace Clinic_Management.DTOs.Documents
{
    public class UpdateDocumentDto
    {
        public class CreateDocumentDto
        {
            public int VisitId { get; set; }
            public DocumentType Type { get; set; }
            public string? Description { get; set; }
        }
    }
}
