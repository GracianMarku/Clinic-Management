namespace Clinic_Management.AI;

internal enum OllamaFailure
{
    Unavailable,
    ModelNotFound,
    InvalidResponse,
    EmptyResponse,
    TruncatedResponse,
    Timeout
}

internal sealed class OllamaException(OllamaFailure failure) : Exception(failure switch
{
    OllamaFailure.ModelNotFound => "The configured Ollama model or chat endpoint was not found.",
    OllamaFailure.InvalidResponse => "Ollama returned an invalid chat response.",
    OllamaFailure.EmptyResponse => "Ollama returned no generated text.",
    OllamaFailure.TruncatedResponse => "Ollama reached the output limit before completing the analysis.",
    OllamaFailure.Timeout => "The Ollama chat request timed out.",
    _ => "The Ollama provider is temporarily unavailable."
})
{
    public OllamaFailure Failure { get; } = failure;
}
