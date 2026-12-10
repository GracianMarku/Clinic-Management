namespace Clinic_Management.AI;

public sealed class AIProviderUnavailableException : Exception
{
    public AIProviderUnavailableException() : base("The appointment assistant is temporarily unavailable.") { }

    internal AIProviderUnavailableException(string safeMessage, string code) : base(safeMessage) => Code = code;

    internal string? Code { get; }
}
