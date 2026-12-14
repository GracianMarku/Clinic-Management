using Clinic_Management.DTOs.AI;

namespace Clinic_Management.AI.Interfaces;

public interface IOllamaService
{
    Task<string> ChatAsync(
        string systemInstructions,
        string userMessage,
        IReadOnlyList<string>? base64Images = null,
        CancellationToken cancellationToken = default,
        OllamaChatOptions? chatOptions = null);
}
