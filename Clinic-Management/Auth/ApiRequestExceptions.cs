namespace Clinic_Management.Auth;

public sealed class ForbiddenOperationException : Exception;

public sealed class RequestConflictException(string message) : Exception(message);

public sealed class RequestValidationException(string message) : Exception(message);
