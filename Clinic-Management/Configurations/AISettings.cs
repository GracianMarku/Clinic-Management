namespace Clinic_Management.Configurations
{
    public class AISettings
    {   
        internal const int MaxProviderAudioBytes = 25_000_000;

        public string ApiKey { get; set; } = string.Empty;
        public string Model { get; set; } = string.Empty;
        public string AppointmentModel { get; set; } = "gpt-6-luna";
        public string TranscriptionModel { get; set; } = "gpt-transcribe";
        public int MaxTranscriptionUploadBytes { get; set; } = 5 * 1024 * 1024;
    }
}
