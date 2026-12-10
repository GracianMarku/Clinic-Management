using Clinic_Management.Auth;
using Clinic_Management.Configurations;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Options;

namespace Clinic_Management.Filters;

internal sealed class AppointmentAudioUploadLimitsFilter(IOptions<AISettings> options) : IAsyncResourceFilter
{
    private const int MultipartOverheadBytes = 64 * 1024;

    public async Task OnResourceExecutionAsync(ResourceExecutingContext context, ResourceExecutionDelegate next)
    {
        var bodyLimit = options.Value.MaxTranscriptionUploadBytes + MultipartOverheadBytes;
        var request = context.HttpContext.Request;
        if (request.ContentLength > bodyLimit)
            throw new BadHttpRequestException("The audio upload exceeds the allowed size.", StatusCodes.Status413PayloadTooLarge);

        var features = context.HttpContext.Features;
        var requestLimit = features.Get<IHttpMaxRequestBodySizeFeature>();
        if (requestLimit is { IsReadOnly: false } &&
            (requestLimit.MaxRequestBodySize == null || requestLimit.MaxRequestBodySize > bodyLimit))
            requestLimit.MaxRequestBodySize = bodyLimit;

        features.Set<IFormFeature>(new FormFeature(request, new FormOptions
        {
            MultipartBodyLengthLimit = bodyLimit,
            MemoryBufferThreshold = bodyLimit,
            ValueCountLimit = 2
        }));
        try
        {
            // The form feature caches the parsed form for MVC model binding.
            var form = await request.ReadFormAsync(context.HttpContext.RequestAborted);
            if (form.Files.Count > 1)
                throw new RequestValidationException("Upload only one audio file.");
        }
        catch (InvalidDataException)
        {
            throw new RequestValidationException("The multipart audio upload is invalid.");
        }
        catch (BadHttpRequestException ex) when (ex.StatusCode == StatusCodes.Status400BadRequest)
        {
            throw new RequestValidationException("The multipart audio upload is invalid.");
        }

        await next();
    }
}
