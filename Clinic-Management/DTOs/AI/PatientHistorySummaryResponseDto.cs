namespace Clinic_Management.DTOs.AI
{
    public class PatientHistorySummaryResponseDto
    {
        public int PatientId { get; set; }
        public string Summary { get; set; } = string.Empty;
        public DateTime GeneratedAt { get; set; }
    }
}
