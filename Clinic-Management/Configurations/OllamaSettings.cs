namespace Clinic_Management.Configurations;

public sealed class OllamaSettings
{
    public const string SectionName = "Ollama";

    public string BaseUrl { get; set; } = "http://localhost:11434";
    public string Model { get; set; } = "medgemma2:e4b";
    public int TimeoutSeconds { get; set; } = 180;
    public double Temperature { get; set; } = 0.1;
    public int ContextLength { get; set; } = 4096;
    public int MaxOutputTokens { get; set; } = 2048;

    internal bool HasValidBaseUrl() =>
        Uri.TryCreate(BaseUrl, UriKind.Absolute, out var uri) &&
        (uri.Scheme == Uri.UriSchemeHttps || (uri.Scheme == Uri.UriSchemeHttp && uri.IsLoopback)) &&
        uri.Host.Length > 0 && uri.UserInfo.Length == 0 && uri.Query.Length == 0 && uri.Fragment.Length == 0;
}
