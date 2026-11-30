namespace Clinic_Management.DTOs.AI
{
    public class PatientHistorySummaryRequestDto
    {
        public DateTime? FromDate { get; set; }
        public DateTime? ToDate { get; set; }

        public bool IncludeVisits { get; set; } = true;
        public bool IncludePrescriptions { get; set; } = true;
        public bool IncludeAllergies { get; set; } = true;
        public bool IncludeAppointments { get; set; } = true;

        public string? AdditionalInstructions { get; set; }
    }
}
