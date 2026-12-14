using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Clinic_Management.AI.Interfaces;
using Clinic_Management.Auth;
using Clinic_Management.Configurations;
using Clinic_Management.DTOs.AI;
using Microsoft.Extensions.Options;

namespace Clinic_Management.AI.Implementations;

public sealed class OllamaService(HttpClient client, IOptions<OllamaSettings> options) : IOllamaService
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private readonly OllamaSettings _settings = options.Value;

    public async Task<string> ChatAsync(
        string systemInstructions,
        string userMessage,
        IReadOnlyList<string>? base64Images = null,
        CancellationToken cancellationToken = default,
        OllamaChatOptions? chatOptions = null)
    {
        cancellationToken.ThrowIfCancellationRequested();
        ArgumentException.ThrowIfNullOrWhiteSpace(systemInstructions);
        ArgumentException.ThrowIfNullOrWhiteSpace(userMessage);

        var chat = new OllamaChatRequestDto
        {
            Model = _settings.Model,
            Messages =
            [
                new() { Role = "system", Content = systemInstructions },
                new() { Role = "user", Content = userMessage, Images = base64Images is { Count: > 0 } ? base64Images : null }
            ],
            Stream = false,
            Think = false,
            Format = chatOptions?.ResponseSchema,
            Truncate = chatOptions is null ? null : false,
            Shift = chatOptions is null ? null : false,
            Options = new OllamaGenerationOptionsDto
            {
                Temperature = _settings.Temperature,
                ContextLength = _settings.ContextLength,
                MaxOutputTokens = _settings.MaxOutputTokens
            }
        };

        using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        timeout.CancelAfter(TimeSpan.FromSeconds(_settings.TimeoutSeconds));
        using var request = new HttpRequestMessage(HttpMethod.Post, "api/chat") { Content = JsonContent.Create(chat) };

        try
        {
            using var response = await client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, timeout.Token);
            timeout.Token.ThrowIfCancellationRequested();
            if (!response.IsSuccessStatusCode)
            {
                if (chatOptions is not null && response.StatusCode == HttpStatusCode.RequestEntityTooLarge)
                    throw new RequestValidationException("The document exceeds the inference server's context or payload limit.");

                throw new OllamaException(response.StatusCode switch
                {
                    HttpStatusCode.NotFound => OllamaFailure.ModelNotFound,
                    HttpStatusCode.GatewayTimeout => OllamaFailure.Timeout,
                    _ => OllamaFailure.Unavailable
                });
            }

            var body = await response.Content.ReadAsStreamAsync(timeout.Token);
            var result = await JsonSerializer.DeserializeAsync<OllamaChatResponseDto>(body, JsonOptions, timeout.Token);
            timeout.Token.ThrowIfCancellationRequested();

            if (result is not { Done: true, Message: { Role: "assistant", Content: { } content } })
                throw new OllamaException(OllamaFailure.InvalidResponse);
            if (chatOptions is not null && result.DoneReason == "length")
                throw new OllamaException(OllamaFailure.TruncatedResponse);
            if (string.IsNullOrWhiteSpace(content))
                throw new OllamaException(OllamaFailure.EmptyResponse);

            return content;
        }
        catch (OperationCanceledException)
        {
            cancellationToken.ThrowIfCancellationRequested();
            throw new OllamaException(OllamaFailure.Timeout);
        }
        catch (Exception ex) when (ex is HttpRequestException or IOException)
        {
            cancellationToken.ThrowIfCancellationRequested();
            throw new OllamaException(timeout.IsCancellationRequested ? OllamaFailure.Timeout : OllamaFailure.Unavailable);
        }
        catch (JsonException)
        {
            cancellationToken.ThrowIfCancellationRequested();
            throw new OllamaException(OllamaFailure.InvalidResponse);
        }
    }
}
