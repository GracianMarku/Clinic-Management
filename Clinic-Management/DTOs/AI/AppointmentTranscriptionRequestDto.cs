namespace Clinic_Management.DTOs.AI;

public class AppointmentTranscriptionRequestDto
{
    public IFormFile? Audio { get; set; }
    public string? Language { get; set; }
}
