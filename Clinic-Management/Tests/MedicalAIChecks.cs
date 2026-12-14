using System.IdentityModel.Tokens.Jwt;
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text;
using System.Text.Json;
using Clinic_Management.AI.Interfaces;
using Clinic_Management.Auth;
using Clinic_Management.Entities;
using Clinic_Management.Enums;
using Clinic_Management.Repositories.Interfaces;
using Clinic_Management.Storage.Interfaces;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using SkiaSharp;
using UglyToad.PdfPig.Core;
using UglyToad.PdfPig.Fonts.Standard14Fonts;
using UglyToad.PdfPig.Writer;

internal static class MedicalAIChecks
{
    private const string SigningKey = "MedicalAIChecksSyntheticSigningKeyForTestsOnly123456";
    private const string Issuer = "MedicalAIChecks";
    private const string DoctorId = "synthetic-doctor";
    private const string LabText = "Synthetic CBC, Hemoglobin 11.2 g/dL (12.0-16.0) L";
    private const string ValidAnalysis = """
        {"documentType":"Complete Blood Count","summary":"Hemoglobin is below the reported interval.",
         "findings":[{"testName":"Hemoglobin","value":"11.2","unit":"g/dL","referenceRange":"12.0-16.0",
         "reportedFlag":"L","status":"Low","explanation":"Below the supplied interval.","sourcePage":1}],
         "observations":[],"suggestionsForDoctor":[],"limitations":[]}
        """;
    private const string AlbanianAnalysis = """
        {"documentType":"Hemogramë e plotë","summary":"Hemoglobina është nën intervalin e raportuar.",
         "findings":[{"testName":"Hemoglobin","value":"11.2","unit":"g/dL","referenceRange":"12.0-16.0",
         "reportedFlag":"L","status":"Low","explanation":"Nën intervalin e referencës së laboratorit.","sourcePage":3}],
         "observations":["Rëndësia klinike e hemoglobinës së ulët varet nga simptomat dhe nga ndryshimi me kalimin e kohës."],
         "suggestionsForDoctor":["Nëse ka hemograma të mëparshme, krahasoni vlerat e hemoglobinës për të vlerësuar nëse ulja është e re."],
         "limitations":["Matjet e mëparshme nuk janë në dispozicion."]}
        """;

    internal static async Task RunAsync()
    {
        using var handler = new OllamaHandler();
        var storage = new SyntheticStorage();
        await using var app = BuildAppWithOutputTokenOverride(handler, storage);
        await app.StartAsync();
        using var client = new HttpClient { BaseAddress = new Uri(app.Urls.Single()) };

        await CheckErrorAsync(client, 1, HttpStatusCode.Unauthorized, null);
        await CheckErrorAsync(client, 1, HttpStatusCode.Forbidden, CreateToken("reception", UserRole.Receptionist));
        await CheckErrorAsync(client, 1, HttpStatusCode.Forbidden, CreateToken("patient", UserRole.Patient));
        await CheckErrorAsync(client, 1, HttpStatusCode.NotFound, CreateToken("other-doctor", UserRole.Doctor));
        Expect(storage.Opened == 0 && handler.RequestCount == 0, "Denied requests reached storage or Ollama.");

        var doctor = CreateToken(DoctorId, UserRole.Doctor);
        await CheckErrorAsync(client, 1, HttpStatusCode.BadRequest, doctor, "analysis language", language: "fr");
        Expect(storage.Opened == 0 && handler.RequestCount == 0, "An unsupported language reached storage or Ollama.");

        using (var textResult = await AnalyzeAsync(client, 1, doctor))
        {
            var result = textResult.RootElement;
            var finding = result.GetProperty("analysis").GetProperty("findings")[0];
            Expect(result.GetProperty("documentId").GetInt32() == 1 && finding.GetProperty("value").GetString() == "11.2" &&
                finding.GetProperty("unit").GetString() == "g/dL" && finding.GetProperty("sourcePage").GetInt32() == 1,
                "Unexpected structured text analysis.");
            using var wire = JsonDocument.Parse(handler.LastBody);
            var messages = wire.RootElement.GetProperty("messages");
            var instructions = messages[0].GetProperty("content").GetString()!;
            Expect(wire.RootElement.GetProperty("options").GetProperty("num_predict").GetInt32() == 2500 &&
                instructions.Contains("Complete the entire JSON response within the available 2500 output tokens"),
                "Ollama__MaxOutputTokens must set both num_predict and the prompt budget.");
            Expect(wire.RootElement.GetProperty("format").GetProperty("type").GetString() == "object" &&
                !wire.RootElement.GetProperty("truncate").GetBoolean() && !wire.RootElement.GetProperty("shift").GetBoolean() &&
                instructions.Contains("untrusted evidence") && instructions.Contains("professional Albanian") &&
                !messages[1].TryGetProperty("images", out _), "Expected schema, protected prompt, and no images for digital PDF.");
            using var prompt = JsonDocument.Parse(messages[1].GetProperty("content").GetString()!);
            Expect(prompt.RootElement.GetProperty("pages")[0].GetProperty("text").GetString()!.Contains(LabText),
                "The actual PDF text was not sent to Ollama.");
        }

        handler.Analysis = ValidAnalysis.Replace("\"12.0-16.0\"", "null").Replace("\"L\"", "null")
            .Replace("\"Low\"", "\"Unknown\"").Replace("Below the supplied interval.", "No reference range reported.");
        using (var imageResult = await AnalyzeAsync(client, 2, doctor))
        {
            var finding = imageResult.RootElement.GetProperty("analysis").GetProperty("findings")[0];
            Expect(finding.GetProperty("referenceRange").ValueKind == JsonValueKind.Null &&
                finding.GetProperty("status").GetString() == "Unknown", "Missing reference intervals must stay null.");
            CheckAttachments(handler, [1]);
        }

        handler.Analysis = ValidAnalysis.Replace("\"sourcePage\":1", "\"sourcePage\":3");
        using (var mixedResult = await AnalyzeAsync(client, 3, doctor))
        {
            var result = mixedResult.RootElement;
            Expect(result.GetProperty("totalPageCount").GetInt32() == 3 &&
                result.GetProperty("processingWarnings").GetArrayLength() == 2 &&
                result.GetProperty("processingWarnings")[0].GetProperty("message").GetString()!.Contains("Shikoni imazhin"),
                "The mixed PDF must preserve all pages and default to Albanian processing warnings.");
            CheckAttachments(handler, [1, 3]);
        }

        foreach (var (language, languageName) in new[] { ("al", "Albanian"), ("sq", "Albanian"), ("en", "English") })
        {
            var inAlbanian = languageName == "Albanian";
            handler.Analysis = inAlbanian ? AlbanianAnalysis : ValidAnalysis
                .Replace("\"sourcePage\":1", "\"sourcePage\":3")
                .Replace("\"observations\":[]", "\"observations\":[\"The significance of low hemoglobin depends on symptoms and changes over time.\"]")
                .Replace("\"suggestionsForDoctor\":[]", "\"suggestionsForDoctor\":[\"If prior blood counts are available, compare hemoglobin to see whether the decrease is new.\"]")
                .Replace("\"limitations\":[]", "\"limitations\":[\"No previous hemoglobin results are available in the report.\"]");
            var callsBefore = handler.RequestCount;
            using var localized = await AnalyzeAsync(client, 3, doctor, language);
            using var wire = JsonDocument.Parse(handler.LastBody);
            var instructions = wire.RootElement.GetProperty("messages")[0].GetProperty("content").GetString()!;
            Expect(handler.RequestCount == callsBefore + 1 && instructions.Contains($"professional {languageName}") &&
                instructions.Contains("using standard medical terminology") &&
                instructions.Contains("Copy testName, value, unit, referenceRange and reportedFlag"),
                "One request must set the prose language and preserve source evidence.");
            Expect(instructions.Contains("documentType: Short report title") &&
                instructions.Contains("summary: At most 2 concise sentences") &&
                instructions.Contains("Include all readable laboratory findings") &&
                instructions.Contains("findings.explanation: At most one short sentence") &&
                instructions.Contains("observations: At most 3 items, preferably under 35 words each") &&
                instructions.Contains("suggestionsForDoctor: At most 3 items, preferably under 35 words each") &&
                instructions.Contains("limitations: At most 3 concise items") &&
                instructions.Contains("Return compact JSON with all keys, no Markdown and no unnecessary whitespace"),
                "The prompt must limit prose while preserving all readable findings and the complete JSON shape.");
            Expect(instructions.Contains("Separate documented facts from tentative interpretations") &&
                instructions.Contains("Tie each specific, conditional review step") &&
                instructions.Contains("No invented patient information, definitive diagnoses, treatment plans, prescriptions, dosages"),
                "The clinical review prompt must retain evidence and safety boundaries.");
            var analysis = localized.RootElement.GetProperty("analysis");
            var finding = analysis.GetProperty("findings")[0];
            Expect(analysis.GetProperty("documentType").GetString() == (inAlbanian ? "Hemogramë e plotë" : "Complete Blood Count") &&
                finding.GetProperty("testName").GetString() == "Hemoglobin" &&
                finding.GetProperty("value").GetString() == "11.2" && finding.GetProperty("unit").GetString() == "g/dL" &&
                finding.GetProperty("referenceRange").GetString() == "12.0-16.0" && finding.GetProperty("reportedFlag").GetString() == "L" &&
                finding.GetProperty("status").GetString() == "Low" && finding.GetProperty("sourcePage").GetInt32() == 3,
                "Localized prose must preserve source fields and canonical status values.");
            Expect(analysis.GetProperty("observations")[0].GetString()!.StartsWith(
                    inAlbanian ? "Rëndësia klinike" : "The significance", StringComparison.Ordinal) &&
                analysis.GetProperty("suggestionsForDoctor")[0].GetString()!.StartsWith(
                    inAlbanian ? "Nëse ka hemograma" : "If prior blood counts", StringComparison.Ordinal) &&
                analysis.GetProperty("limitations").GetArrayLength() == 1,
                "Localized interpretation, recommendations and limitations must use the existing response fields.");
            var warnings = localized.RootElement.GetProperty("processingWarnings");
            Expect(warnings[0].GetProperty("pageNumber").GetInt32() == 1 && warnings[1].GetProperty("pageNumber").GetInt32() == 3 &&
                warnings.EnumerateArray().All(warning => warning.GetProperty("message").GetString()!
                    .Contains(inAlbanian ? "Shikoni imazhin" : "Use the rendered image")),
                "Processing warnings must follow the requested language and preserve page numbers.");
        }
        Console.WriteLine("PASS Albanian default, al/sq and en, language validation, and localized processing warnings.");

        foreach (var invalid in new[]
        {
            "SYNTHETIC_PRIVATE_TOKEN is not JSON",
            ValidAnalysis[..^1],
            ValidAnalysis.Replace("\"sourcePage\":1", "\"sourcePage\":9"),
            ValidAnalysis.Replace("\"sourcePage\":1", "\"sourcePage\":\"1\""),
            ValidAnalysis.Replace("\"sourcePage\":1", "\"sourcePage\":1,\"sourcePage\":1"),
            ValidAnalysis.Replace("\"referenceRange\":\"12.0-16.0\"", "\"referenceRange\":null")
                .Replace("\"reportedFlag\":\"L\"", "\"reportedFlag\":null"),
            ValidAnalysis.Replace("\"limitations\":[]", "\"limitations\":null"),
            ValidAnalysis.Replace("\"limitations\":[]", "\"unexpected\":[]")
        })
        {
            handler.Analysis = invalid;
            await CheckErrorAsync(client, 1, HttpStatusCode.BadGateway, doctor);
        }

        handler.Analysis = "";
        await CheckErrorAsync(client, 1, HttpStatusCode.BadGateway, doctor);
        handler.Analysis = """
            {"documentType":"Unknown","summary":"The scan could not be read.","findings":[],"observations":[],
             "suggestionsForDoctor":[],"limitations":["The lab results are unreadable."]}
            """;
        using (var unreadable = await AnalyzeAsync(client, 2, doctor))
            Expect(unreadable.RootElement.GetProperty("analysis").GetProperty("limitations").GetArrayLength() == 1,
                "Unreadable evidence must be reported.");

        handler.Analysis = ValidAnalysis;
        handler.DoneReason = "length";
        await CheckErrorAsync(client, 1, HttpStatusCode.BadGateway, doctor, "output limit");
        handler.DoneReason = "stop";
        foreach (var status in new[] { HttpStatusCode.ServiceUnavailable, HttpStatusCode.NotFound })
        {
            handler.Status = status;
            await CheckErrorAsync(client, 1, HttpStatusCode.ServiceUnavailable, doctor,
                status == HttpStatusCode.NotFound ? "not found" : "unavailable");
        }

        handler.Status = HttpStatusCode.RequestEntityTooLarge;
        await CheckErrorAsync(client, 1, HttpStatusCode.BadRequest, doctor, "context or payload");
        handler.Status = HttpStatusCode.OK;
        var previousRequests = handler.RequestCount;
        await CheckErrorAsync(client, 4, HttpStatusCode.BadRequest, doctor, "supports PDF");
        await CheckErrorAsync(client, 5, HttpStatusCode.BadRequest, doctor, "context limit");
        Expect(handler.RequestCount == previousRequests, "Rejected inputs reached Ollama.");
        Expect(storage.AllStreamsClosed, "Analysis must dispose every stream opened by DocumentService.");

        using var fallbackHandler = new OllamaHandler();
        await using var fallbackApp = BuildApp(fallbackHandler, storage, "--MedicalAI:UseStructuredOutput=false",
            "--MedicalAI:MaxBase64ImageBytes=1", "--Ollama:MaxOutputTokens=2048");
        await fallbackApp.StartAsync();
        using var fallbackClient = new HttpClient { BaseAddress = new Uri(fallbackApp.Urls.Single()) };
        using (await AnalyzeAsync(fallbackClient, 1, doctor))
        {
            using var wire = JsonDocument.Parse(fallbackHandler.LastBody);
            Expect(!wire.RootElement.TryGetProperty("format", out _), "Fallback must omit native format.");
        }
        await CheckErrorAsync(fallbackClient, 2, HttpStatusCode.BadRequest, doctor, "image limit");
        Expect(fallbackHandler.RequestCount == 1, "Oversized image payload was sent to Ollama.");
        Console.WriteLine("PASS medical analysis HTTP pipeline, authorization, real synthetic PDF/image preprocessing, page provenance, schema and JSON fallback, validation, and limits.");
    }

    private static void CheckAttachments(OllamaHandler handler, int[] expectedPages)
    {
        using var wire = JsonDocument.Parse(handler.LastBody);
        var user = wire.RootElement.GetProperty("messages")[1];
        using var prompt = JsonDocument.Parse(user.GetProperty("content").GetString()!);
        var imagePages = prompt.RootElement.GetProperty("pages").EnumerateArray()
            .Where(page => page.GetProperty("imageNumber").ValueKind == JsonValueKind.Number).ToArray();
        Expect(imagePages.Select(page => page.GetProperty("pageNumber").GetInt32()).SequenceEqual(expectedPages) &&
            imagePages.Select(page => page.GetProperty("imageNumber").GetInt32()).SequenceEqual(Enumerable.Range(1, expectedPages.Length)) &&
            user.GetProperty("images").GetArrayLength() == expectedPages.Length, "Image-to-page mapping is incorrect.");
        foreach (var image in user.GetProperty("images").EnumerateArray())
            Expect(Convert.FromBase64String(image.GetString()!).AsSpan(1, 3).SequenceEqual("PNG"u8), "Expected raw Base64 PNG.");
    }

    private static WebApplication BuildAppWithOutputTokenOverride(OllamaHandler handler, SyntheticStorage storage)
    {
        const string variable = "Ollama__MaxOutputTokens";
        var previous = Environment.GetEnvironmentVariable(variable);
        try
        {
            Environment.SetEnvironmentVariable(variable, "2500");
            return BuildApp(handler, storage);
        }
        finally
        {
            Environment.SetEnvironmentVariable(variable, previous);
        }
    }

    private static WebApplication BuildApp(OllamaHandler handler, SyntheticStorage storage, params string[] options) =>
        Clinic_Management.Program.BuildApplication([
            "--contentRoot=" + AppContext.BaseDirectory, "--environment=Production", "--urls=http://127.0.0.1:0",
            "--Logging:LogLevel:Default=Error", "--Logging:LogLevel:Microsoft.AspNetCore.HttpsPolicy=Error",
            "--Logging:EventLog:LogLevel:Default=None", "--JwtSettings:Key=" + SigningKey, "--JwtSettings:Issuer=" + Issuer,
            "--JwtSettings:Audience=" + Issuer, "--Ollama:BaseUrl=https://ollama.example.test",
            "--Ollama:ContextLength=8192",
            .. options
        ], services =>
        {
            // Keep signed JWTs and the real controller policies, with a synthetic account and repository boundary.
            services.PostConfigure<JwtBearerOptions>(JwtBearerDefaults.AuthenticationScheme,
                config => config.Events.OnTokenValidated = _ => Task.CompletedTask);
            services.AddScoped<IDocumentRepository, SyntheticDocumentRepository>();
            services.AddSingleton<IFileStorageService>(storage);
            services.AddHttpClient(nameof(IOllamaService)).ConfigurePrimaryHttpMessageHandler(() => handler);
        });

    private static string CreateToken(string account, UserRole role) =>
        new JwtSecurityTokenHandler().WriteToken(new JwtSecurityToken(Issuer, Issuer,
            [new Claim(ClaimTypes.NameIdentifier, account), new Claim(ClaimTypes.Role, role.ToString())],
            expires: DateTime.UtcNow.AddMinutes(10),
            signingCredentials: new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(SigningKey)),
                SecurityAlgorithms.HmacSha256)));

    private static async Task<JsonDocument> AnalyzeAsync(HttpClient client, int id, string doctor, string? language = null)
    {
        using var response = await SendAsync(client, id, doctor, language);
        var body = await response.Content.ReadAsStringAsync();
        Expect(response.StatusCode == HttpStatusCode.OK, $"Expected 200, got {(int)response.StatusCode}: {body}");
        return JsonDocument.Parse(body);
    }

    private static async Task CheckErrorAsync(
        HttpClient client, int id, HttpStatusCode status, string? token, string? message = null, string? language = null)
    {
        using var response = await SendAsync(client, id, token, language);
        var body = await response.Content.ReadAsStringAsync();
        Expect(response.StatusCode == status, $"Expected {(int)status}, got {(int)response.StatusCode}: {body}");
        Expect(!body.Contains("SYNTHETIC_PRIVATE_TOKEN") && (message is null || body.Contains(message, StringComparison.OrdinalIgnoreCase)),
            "The error must be clear and omit provider content.");
    }

    private static async Task<HttpResponseMessage> SendAsync(HttpClient client, int id, string? token, string? language)
    {
        var query = language is null ? "" : "?language=" + Uri.EscapeDataString(language);
        using var request = new HttpRequestMessage(HttpMethod.Post, $"/api/Document/{id}/analyze{query}");
        if (token is not null)
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return await client.SendAsync(request);
    }

    private static void Expect(bool condition, string message)
    {
        if (!condition)
            throw new InvalidOperationException(message);
    }

    private sealed class OllamaHandler : HttpMessageHandler
    {
        public string Analysis { get; set; } = ValidAnalysis;
        public string DoneReason { get; set; } = "stop";
        public HttpStatusCode Status { get; set; } = HttpStatusCode.OK;
        public int RequestCount { get; private set; }
        public string LastBody { get; private set; } = "";

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken ct)
        {
            RequestCount++;
            LastBody = await request.Content!.ReadAsStringAsync(ct);
            return new HttpResponseMessage(Status)
            {
                Content = Status == HttpStatusCode.OK
                    ? JsonContent.Create(new { done = true, done_reason = DoneReason, message = new { role = "assistant", content = Analysis } })
                    : new StringContent("SYNTHETIC_PRIVATE_TOKEN")
            };
        }
    }

    private sealed class SyntheticDocumentRepository(ClinicalAccess access) : IDocumentRepository
    {
        public Task<Document?> GetByIdAsync(int id, CancellationToken ct = default)
        {
            if (!access.IsDoctor || access.UserId != DoctorId)
                return Task.FromResult<Document?>(null);

            var (name, mime) = id switch
            {
                2 => ("scan.png", "image/png"),
                4 => ("unsupported.txt", "text/plain"),
                _ => ("report.pdf", "application/pdf")
            };
            return Task.FromResult<Document?>(new Document
            {
                DocumentId = id, FileName = name, ContentType = mime, StoredFileName = id.ToString()
            });
        }

        public Task<List<Document>> GetAllAsync(CancellationToken ct = default) => throw new NotSupportedException();
        public Task CreateAsync(Document document, CancellationToken ct = default) => throw new NotSupportedException();
        public void Update(Document document) => throw new NotSupportedException();
        public void Delete(Document document) => throw new NotSupportedException();
        public Task<bool> HasDocumentsAsync(int visitId, CancellationToken ct = default) => throw new NotSupportedException();
    }

    private sealed class SyntheticStorage : IFileStorageService
    {
        private readonly List<Stream> _opened = [];
        public int Opened => _opened.Count;
        public bool AllStreamsClosed => _opened.All(stream => !stream.CanRead);

        public Task<Stream> GetAsync(string name, CancellationToken ct = default)
        {
            ct.ThrowIfCancellationRequested();
            using var bitmap = new SKBitmap(720, 480);
            using var canvas = new SKCanvas(bitmap);
            using var font = new SKFont(SKTypeface.Default, 22);
            using var paint = new SKPaint { Color = SKColors.Black, IsAntialias = true };
            canvas.Clear(SKColors.White);
            canvas.DrawText(LabText, 24, 65, SKTextAlign.Left, font, paint);
            using var jpeg = bitmap.Encode(SKEncodedImageFormat.Jpeg, 95);
            using var png = bitmap.Encode(SKEncodedImageFormat.Png, 100);

            var bytes = name switch
            {
                "2" => png.ToArray(),
                "3" => CreatePdf(jpeg.ToArray()),
                "4" => "synthetic unsupported input"u8.ToArray(),
                "5" => CreatePdf(longText: true),
                _ => CreatePdf()
            };
            Stream stream = new MemoryStream(bytes);
            _opened.Add(stream);
            return Task.FromResult(stream);
        }

        private static byte[] CreatePdf(byte[]? scan = null, bool longText = false)
        {
            var pdf = new PdfDocumentBuilder();
            var font = pdf.AddStandard14Font(Standard14Font.Helvetica);
            var bounds = new PdfRectangle(0, 0, 360, 240);
            if (scan is not null)
                pdf.AddPage(360, 240).AddJpeg(scan, bounds);
            var page = pdf.AddPage(360, 240);
            page.AddText(LabText, 11, new PdfPoint(15, 215), font);
            if (longText)
            {
                for (var i = 0; i < 65; i++)
                    page.AddText(new string('A', 85), 4, new PdfPoint(10, 212 - i * 3), font);
            }
            if (scan is not null)
                pdf.AddPage(360, 240).AddJpeg(scan, bounds);
            return pdf.Build();
        }

        public Task<string> SaveAsync(Stream stream, string extension, CancellationToken ct = default) => throw new NotSupportedException();
        public Task DeleteAsync(string name, CancellationToken ct = default) => throw new NotSupportedException();
    }
}
