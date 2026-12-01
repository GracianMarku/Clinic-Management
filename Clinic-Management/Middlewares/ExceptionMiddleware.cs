using System.Net;
using System.Text.Json;

using Clinic_Management.Auth;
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

            var statusCode = ex switch
            { 
                KeyNotFoundException => StatusCodes.Status404NotFound,
                RequestValidationException => StatusCodes.Status400BadRequest,
                DbUpdateConcurrencyException => StatusCodes.Status409Conflict,
                SqlException { Number: 1205 or 2601 or 2627 } => StatusCodes.Status409Conflict,
                DbUpdateException { InnerException: SqlException { Number: 1205 or 2601 or 2627 } } => StatusCodes.Status409Conflict,
                RequestConflictException => StatusCodes.Status409Conflict,
                ForbiddenOperationException => StatusCodes.Status403Forbidden,
                UnauthorizedAccessException => StatusCodes.Status401Unauthorized,
                _ => StatusCodes.Status500InternalServerError
            };

            context.Response.StatusCode = statusCode;

            var response = new
            { 
                statusCode = statusCode,
                message = statusCode switch
                {
                    StatusCodes.Status500InternalServerError => "An unexpected error occurred.",
                    StatusCodes.Status409Conflict when ex is SqlException or DbUpdateException => "The request conflicts with another change. Reload and try again.",
                    StatusCodes.Status403Forbidden => "You do not have permission to perform this operation.",
                    _ => ex.Message
                }
            };

            var json = JsonSerializer.Serialize(response);

            await context.Response.WriteAsync(json);

        }

    }
}
