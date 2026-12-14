using System.Net;
using System.Text.Json;
using Clinic_Management.AI;
using Clinic_Management.AI.Interfaces;
using Clinic_Management.Configurations;
using Clinic_Management.Middlewares;
using Microsoft.Extensions.Options;

internal static class OllamaChecks
{
    private const string SystemInstructions = "Reply briefly about this synthetic example.";
    private const string UserMessage = "Read the sample label \"Demo\".";
    private const string SyntheticPng = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAAD0lEQVR4AQEEAPv/AP///wX+Av5JZm4rAAAAAElFTkSuQmCC";
    private const string SuccessBody = """
        {"model":"synthetic:model","done":true,"message":{"role":"assistant","content":"Demo\nLabel","thinking":"synthetic private reasoning"}}
        """;
    private const string SensitiveMarker = "SYNTHETIC_PRIVATE_PROVIDER_DETAILS";

    internal static async Task RunAsync()
    {
        var handler = new MockHandler();
        await using var app = BuildApp(handler,
            "--Ollama:BaseUrl=https://ollama.example.test/private",
            "--Ollama:Model=synthetic:model", "--Ollama:Temperature=0.25",
            "--Ollama:ContextLength=3072", "--Ollama:MaxOutputTokens=512");
        app.Services.GetRequiredService<IStartupValidator>().Validate();
        var service = app.Services.GetRequiredService<IOllamaService>();
        Expect(handler.RequestCount == 0, "Startup validation and service resolution must work without contacting Ollama.");

        await CheckChatAsync(service, handler, null);
        await CheckChatAsync(service, handler, []);
        await CheckChatAsync(service, handler, [SyntheticPng, SyntheticPng]);
        Console.WriteLine("PASS Ollama registration, text and image serialization, generation options, and response deserialization.");

        foreach (var (status, failure, expectedStatus) in new[]
        {
            (HttpStatusCode.ServiceUnavailable, OllamaFailure.Unavailable, 503),
            (HttpStatusCode.NotFound, OllamaFailure.ModelNotFound, 503),
            (HttpStatusCode.BadRequest, OllamaFailure.Unavailable, 503),
            (HttpStatusCode.GatewayTimeout, OllamaFailure.Timeout, 504)
        })
        {
            handler.Respond = (_, _) => Reply($"{{\"error\":\"{SensitiveMarker}\"}}", status);
            await CheckFailureAsync(service, failure, expectedStatus);
        }

        handler.Respond = (_, _) => throw new HttpRequestException(SensitiveMarker);
        await CheckFailureAsync(service, OllamaFailure.Unavailable, 503);

        foreach (var body in new[]
        {
            SensitiveMarker, "", "null", "{}",
            """{"done":true,"message":{"role":"assistant"}}""",
            """{"done":false,"message":{"role":"assistant","content":"partial"}}""",
            """{"done":true,"message":{"role":"user","content":"unexpected"}}"""
        })
        {
            handler.Respond = (_, _) => Reply(body);
            await CheckFailureAsync(service, OllamaFailure.InvalidResponse, 502);
        }

        handler.Respond = (_, _) => Reply("""{"done":true,"message":{"role":"assistant","content":" \n"}}""");
        await CheckFailureAsync(service, OllamaFailure.EmptyResponse, 502);
        Console.WriteLine("PASS Ollama provider failures, invalid and empty responses, and sanitized middleware responses.");

        var timeoutHandler = new MockHandler();
        await using var timeoutApp = BuildApp(timeoutHandler, "--Ollama:TimeoutSeconds=1");
        var timeoutService = timeoutApp.Services.GetRequiredService<IOllamaService>();
        timeoutHandler.Respond = async (_, token) =>
        {
            await Task.Delay(Timeout.InfiniteTimeSpan, token);
            throw new InvalidOperationException("The request should have timed out.");
        };
        await CheckFailureAsync(timeoutService, OllamaFailure.Timeout, 504);

        timeoutHandler.Respond = (_, _) => Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StreamContent(new PendingBody())
        });
        await CheckFailureAsync(timeoutService, OllamaFailure.Timeout, 504);

        using var caller = new CancellationTokenSource();
        var bodyStarted = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        handler.Respond = (_, _) => Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK)
        {
            Content = new StreamContent(new PendingBody(() => bodyStarted.SetResult()))
        });
        var cancelledChat = service.ChatAsync(SystemInstructions, UserMessage, cancellationToken: caller.Token);
        await bodyStarted.Task.WaitAsync(TimeSpan.FromSeconds(5));
        caller.Cancel();
        await ExpectCancellationAsync(cancelledChat, caller.Token);

        var requestCount = handler.RequestCount;
        await ExpectCancellationAsync(service.ChatAsync(SystemInstructions, UserMessage, cancellationToken: caller.Token), caller.Token);
        Expect(handler.RequestCount == requestCount, "A pre-cancelled request must skip transport.");
        Console.WriteLine("PASS Ollama request and response-body timeouts and caller cancellation.");

        await using var invalidApp = BuildApp(handler,
            "--Ollama:BaseUrl=http://ollama.example.test", "--Ollama:Model=invalid model", "--Ollama:TimeoutSeconds=0",
            "--Ollama:Temperature=NaN", "--Ollama:ContextLength=0", "--Ollama:MaxOutputTokens=-1");
        try
        {
            invalidApp.Services.GetRequiredService<IStartupValidator>().Validate();
            throw new InvalidOperationException("Invalid Ollama settings passed validation.");
        }
        catch (OptionsValidationException ex) when (ex.OptionsType == typeof(OllamaSettings))
        {
            Expect(ex.Failures.Count() == 5, "Each invalid setting group must be reported.");
        }

        foreach (var invalidUrl in new[] { "//example.test", "ftp://localhost", "https://user:secret@example.test", "https://example.test/?x=1", "https://example.test/#x" })
            Expect(!new OllamaSettings { BaseUrl = invalidUrl }.HasValidBaseUrl(), "Unsafe base URL passed validation.");
        Expect(new OllamaSettings().HasValidBaseUrl(), "The default loopback URL must be valid.");
        Console.WriteLine("PASS Ollama configuration validation. All Ollama checks used mocked HTTP responses.");
    }

    private static async Task CheckChatAsync(IOllamaService service, MockHandler handler, IReadOnlyList<string>? images)
    {
        handler.Respond = async (request, token) =>
        {
            Expect(request.Method == HttpMethod.Post && request.RequestUri?.AbsoluteUri == "https://ollama.example.test/private/api/chat",
                "Use the configured server base URL and the native chat route.");
            Expect(request.Content?.Headers.ContentType?.MediaType == "application/json", "Send JSON content.");
            using var body = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(token));
            var chat = body.RootElement;
            Expect(chat.GetProperty("model").GetString() == "synthetic:model" &&
                !chat.GetProperty("stream").GetBoolean() && !chat.GetProperty("think").GetBoolean(),
                "Apply the configured model and disable streaming and thinking.");
            var options = chat.GetProperty("options");
            Expect(options.GetProperty("temperature").GetDouble() == 0.25 && options.GetProperty("num_ctx").GetInt32() == 3072 &&
                options.GetProperty("num_predict").GetInt32() == 512, "Generation options must use the native Ollama field names and configured values.");

            var messages = chat.GetProperty("messages");
            Expect(messages.GetArrayLength() == 2 && messages[0].GetProperty("role").GetString() == "system" &&
                messages[0].GetProperty("content").GetString() == SystemInstructions && !messages[0].TryGetProperty("images", out _),
                "Serialize system instructions first, without images.");
            Expect(messages[1].GetProperty("role").GetString() == "user" && messages[1].GetProperty("content").GetString() == UserMessage,
                "Serialize the user message after the system instructions.");
            if (images is { Count: > 0 })
            {
                var actualImages = messages[1].GetProperty("images").EnumerateArray().Select(image => image.GetString());
                Expect(actualImages.SequenceEqual(images), "Attach the Base64 data only to the user message.");
            }
            else
            {
                Expect(!messages[1].TryGetProperty("images", out _), "Omit images for a text-only request.");
            }

            return await Reply(SuccessBody);
        };

        var content = await service.ChatAsync(SystemInstructions, UserMessage, images);
        Expect(content == "Demo\nLabel", "Return only the deserialized assistant content.");
    }

    private static async Task CheckFailureAsync(IOllamaService service, OllamaFailure failure, int status)
    {
        try
        {
            await service.ChatAsync(SystemInstructions, UserMessage).WaitAsync(TimeSpan.FromSeconds(10));
            throw new InvalidOperationException("Expected an Ollama failure.");
        }
        catch (OllamaException ex)
        {
            Expect(ex.Failure == failure && ex.InnerException is null && !ex.ToString().Contains(SensitiveMarker),
                "Classify the provider failure without retaining raw provider details.");
            var context = new DefaultHttpContext();
            using var body = new MemoryStream();
            context.Response.Body = body;
            await new ExceptionMiddleware(_ => throw ex).Invoke(context);
            body.Position = 0;
            using var json = await JsonDocument.ParseAsync(body);
            Expect(context.Response.StatusCode == status && json.RootElement.GetProperty("statusCode").GetInt32() == status &&
                json.RootElement.GetProperty("message").GetString() == ex.Message, "Return the safe message and expected status through middleware.");
        }
    }

    private static async Task ExpectCancellationAsync(Task request, CancellationToken token)
    {
        try
        {
            await request;
            throw new InvalidOperationException("Expected caller cancellation.");
        }
        catch (OperationCanceledException ex) when (ex.CancellationToken == token) { }
    }

    private static WebApplication BuildApp(MockHandler handler, params string[] options) =>
        Clinic_Management.Program.BuildApplication([
            "--contentRoot=" + AppContext.BaseDirectory,
            "--environment=Production",
            "--JwtSettings:Key=OllamaChecksSyntheticSigningKeyOnly",
            .. options
        ], services => services.AddHttpClient(nameof(IOllamaService)).ConfigurePrimaryHttpMessageHandler(() => handler));

    private static Task<HttpResponseMessage> Reply(string body, HttpStatusCode status = HttpStatusCode.OK) =>
        Task.FromResult(new HttpResponseMessage(status) { Content = new StringContent(body, System.Text.Encoding.UTF8, "application/json") });

    private static void Expect(bool condition, string message)
    {
        if (!condition)
            throw new InvalidOperationException(message);
    }

    private sealed class MockHandler : HttpMessageHandler
    {
        public Func<HttpRequestMessage, CancellationToken, Task<HttpResponseMessage>> Respond { get; set; } =
            (_, _) => throw new InvalidOperationException("Unexpected Ollama request.");
        public int RequestCount { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            RequestCount++;
            return Respond(request, cancellationToken);
        }
    }

    private sealed class PendingBody(Action? onRead = null) : MemoryStream
    {
        public override async ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default)
        {
            onRead?.Invoke();
            await Task.Delay(Timeout.InfiniteTimeSpan, cancellationToken);
            return 0;
        }
    }
}
