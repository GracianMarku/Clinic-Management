using System.Net;
using System.Text.Json;

using Clinic_Management.AI;
using Clinic_Management.Auth;
using Clinic_Management.Services;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;

namespace Clinic_Management.Middlewares
{
    public class ExceptionMiddleware
    {
        private readonly RequestDelegate _next;

        public ExceptionMiddleware(RequestDelegate next)
        {
            _next = next;
        }

        public async Task Invoke(HttpContext context)
        {
            try
            {
                await _next(context);
            }

            catch (Exception ex) when (!context.Response.HasStarted && !context.RequestAborted.IsCancellationRequested)
            {
                await HandleExceptionAsync(context, ex);
            }
        }

        private static async Task HandleExceptionAsync(HttpContext context, Exception ex)
        {
            context.Response.ContentType = "application/json";

            // EF's SQL Server execution strategy can wrap a deadlock in an InvalidOperationException.
            var sqlConflict = ex.GetBaseException() is SqlException { Number: 1205 or 2601 or 2627 };
            var statusCode = ex switch
            { 
                KeyNotFoundException => StatusCodes.Status404NotFound,
                RequestValidationException => StatusCodes.Status400BadRequest,
                BadHttpRequestException { StatusCode: StatusCodes.Status413PayloadTooLarge } => StatusCodes.Status413PayloadTooLarge,
                BadHttpRequestException { StatusCode: StatusCodes.Status415UnsupportedMediaType } => StatusCodes.Status415UnsupportedMediaType,
                AudioTranscriptionEmptyException => StatusCodes.Status422UnprocessableEntity,
                DbUpdateConcurrencyException => StatusCodes.Status409Conflict,
                RequestConflictException => StatusCodes.Status409Conflict,
                ForbiddenOperationException => StatusCodes.Status403Forbidden,
                UnauthorizedAccessException => StatusCodes.Status401Unauthorized,
                AIProviderUnavailableException => StatusCodes.Status503ServiceUnavailable,
                OllamaException { Failure: OllamaFailure.Timeout } => StatusCodes.Status504GatewayTimeout,
                MedicalDocumentProcessingTimeoutException => StatusCodes.Status504GatewayTimeout,
                OllamaException { Failure: OllamaFailure.InvalidResponse or OllamaFailure.EmptyResponse or OllamaFailure.TruncatedResponse } =>
                    StatusCodes.Status502BadGateway,
                OllamaException => StatusCodes.Status503ServiceUnavailable,
                _ => sqlConflict ? StatusCodes.Status409Conflict : StatusCodes.Status500InternalServerError
            };

            context.Response.StatusCode = statusCode;

            var response = new
            { 
                statusCode = statusCode,
                message = statusCode switch
                {
                    StatusCodes.Status500InternalServerError => "An unexpected error occurred.",
                    StatusCodes.Status409Conflict when sqlConflict || ex is DbUpdateConcurrencyException => "The request conflicts with another change. Reload and try again.",
                    StatusCodes.Status403Forbidden => "You do not have permission to perform this operation.",
                    StatusCodes.Status413PayloadTooLarge => "The audio upload exceeds the allowed size.",
                    StatusCodes.Status422UnprocessableEntity => "No speech could be transcribed from the audio.",
                    _ => ex.Message
                }
            };

            var json = ex is AIProviderUnavailableException { Code: { } code }
                ? JsonSerializer.Serialize(new { response.statusCode, response.message, code })
                : JsonSerializer.Serialize(response);

            await context.Response.WriteAsync(json);

        }

    }
}
