namespace Clinic_Management.Configurations;

public sealed class MedicalAISettings
{
    public const string SectionName = "MedicalAI";

    public bool UseStructuredOutput { get; set; } = true;
    public int MaxImages { get; set; } = 5;
    public int MaxBase64ImageBytes { get; set; } = 8 * 1024 * 1024;
}
