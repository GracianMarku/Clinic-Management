namespace Clinic_Management.Configurations;

public sealed class MedicalDocumentProcessingSettings
{
    public const string SectionName = "MedicalDocumentProcessing";

    public int MaxInputBytes { get; set; } = 10 * 1024 * 1024;
    public int MaxPdfPages { get; set; } = 5;
    public int MaxImageDimension { get; set; } = 2048;
    public int MaxDecodedImagePixels { get; set; } = 20_000_000;
    public int MaxExtractedTextCharacters { get; set; } = 12_000;
    public int MaxEncodedImageBytes { get; set; } = 20 * 1024 * 1024;
    public int TimeoutSeconds { get; set; } = 30;
}
