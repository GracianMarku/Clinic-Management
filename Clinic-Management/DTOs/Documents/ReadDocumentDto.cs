namespace Clinic_Management.DTOs.Documents
{
    public class ReadDocumentDto
    {
        public int DocumentId { get; set; }
        public int VisitId { get; set; }
        public DateTime UploadedAt { get; set; }
        public string Type { get; set; }
        public string? Description { get; set; }

        public string FileName { get; set; }
        public string StoredFileName { get; set; }
        public string ContentType { get; set; }
        public int SizeBytes { get; set; }
    }
}
