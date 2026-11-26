using Clinic_Management.Enums;

namespace Clinic_Management.Entities
{
    public class Document
    {
        public int DocumentId { get; set; }
     
        public Patient Patient { get; set; }
        public int PatientId { get; set; }
        public Visit? Visit { get; set; }
        public int? VisitId { get; set; }
        public DateTime UploadedAt { get; set; }
        public DocumentType Type { get; set; }
        public string? Description { get; set; }

        public string FileName { get; set; }
        public string StoredFileName { get; set; }
        public string ContentType { get; set; }
        public int SizeBytes { get; set; }
    }
}
