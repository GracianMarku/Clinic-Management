namespace Clinic_Management.AI.Interfaces
{
    public interface IAIService
    {
        Task<string> GenerateResponseAsync(string prompt, CancellationToken cancellationToken = default);
    }
}
