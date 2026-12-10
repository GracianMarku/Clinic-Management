using System.ClientModel.Primitives;
using System.Globalization;
using System.Net;
using System.Text;
using System.Text.Json;
using Clinic_Management.AI;
using Clinic_Management.AI.Implementations;
using Clinic_Management.Auth;
using Clinic_Management.Configurations;
using Clinic_Management.Data;
using Clinic_Management.DTOs.AI;
using Clinic_Management.Services.Implementations;
using Microsoft.Extensions.Options;
#pragma warning disable OPENAI001

internal static class AIAppointmentLanguageChecks
{
    private static readonly DateOnly Today = new(2026, 12, 10);
    private static readonly DateOnly December15 = new(2026, 12, 15);
    private static readonly DateOnly December11 = new(2026, 12, 11);
    private const string Doctor = "Arben Krasniqi";
    private const string Patient = "Nikoll Toma";

    private sealed record Scenario(string Message, AppointmentCommandIntentDto Intent, DateOnly Date, int? Duration);

    private static Scenario[] Scenarios() =>
    [
        new("Më bëhej një termën për pacienten Nikoll Toma te Doktori Arben Krasniqi me datën pesëmbëdhjetë djetor, nga ora katërmbëdhjetë deri në orën pesëmbëdhjetë.",
            Booking("12-15", 14, 15), December15, 60),
        new("Ma bëj një termin për Nikoll Toma te doktori Arben Krasniqi më pesëmbëdhjetë dhjetor nga ora dy deri në tre pasdite.",
            Booking("12-15", 14, 15), December15, 60),
        new("Ma rezervo një termin për Nikoll Toma te doktori Arben Krasniqi nesër në orën nëntë paradite për dyzet e pesë minuta.",
            Booking(null, 9, duration: 45, relative: AppointmentDateReference.Tomorrow), December11, 45),
        new("Më trego terminet e lira për doktorin Arben Krasniqi të premten pasdite.",
            new() { Action = AppointmentCommandAction.SearchAvailability, DoctorName = Doctor, RelativeDate = AppointmentDateReference.UpcomingWeekday,
                Weekday = DayOfWeek.Friday, DayPeriod = AppointmentDayPeriod.Afternoon }, December11, null),
        new("Ma bëj një termin për Nikoll Toma te doktori Arben Krasniqi nesër në orën dy.",
            Booking(null, 14, relative: AppointmentDateReference.Tomorrow), December11, null),
        new("Ma rezervo një termin për Nikoll Toma te doktori Arben Krasniqi më 15.12.2026 nga ora 14:00 deri në 15:00.",
            Booking(null, 14, 15, date: December15), December15, 60),
        new("Book an appointment for John Doe with doctor Arben Krasniqi on the fifteenth of December from two in the afternoon until three.",
            Booking("12-15", 14, 15, patient: "John Doe"), December15, 60),
        new("Ma ban ni termin per Nikoll Toma te Arben Krasniqi me pesembedhjete djetor prej 14:00 deri ne tri masdite.",
            Booking("12-15", 14, 15), December15, 60)
    ];

    internal static async Task RunMockedAsync()
    {
        AIAppointmentChecks.CheckStructuredOutput();
        var service = new AIService(Options.Create(new AISettings { Model = "gpt-4.1-mini" }), new TestClientFactory());
        var request = service.BuildAppointmentRequest("Book a synthetic appointment", new(2026, 12, 10, 10, 0, 0, TimeSpan.FromHours(1)));
        using var wireRequest = JsonDocument.Parse(ModelReaderWriter.Write(request, new ModelReaderWriterOptions("W")).ToMemory());
        var payload = wireRequest.RootElement;
        var format = payload.GetProperty("text").GetProperty("format");
        Expect(payload.GetProperty("model").GetString() == "gpt-6-luna" &&
            payload.GetProperty("reasoning").GetProperty("effort").GetString() == "none" &&
            payload.GetProperty("max_output_tokens").GetInt32() == 500 && !payload.GetProperty("store").GetBoolean() &&
            format.GetProperty("type").GetString() == "json_schema" && format.GetProperty("strict").GetBoolean(),
            "The installed Responses SDK must serialize the Luna model and strict request options.");
        var scenarios = Scenarios();
        for (var i = 0; i < scenarios.Length; i++)
        {
            var scenario = scenarios[i];
            var input = Fold(scenario.Message.Replace(Doctor, "").Replace(scenario.Intent.PatientName ?? Patient, ""));
            Expect(AppointmentCommandTime.TryValidateDates(input, scenario.Intent, Today, out var from, out var to, out var rest) &&
                from == scenario.Date && to == scenario.Date, $"Acceptance scenario {i + 1} date.");
            Expect(AppointmentCommandTime.ValidateClockAndDuration(rest, scenario.Intent) == (i != 4), $"Acceptance scenario {i + 1} clock.");
        }

        Date("me daten njezet dhjetor", Booking("12-20", 14), new(2026, 12, 20));
        Date("me pese janar", Booking("01-05", 14), new(2027, 1, 5));
        Date("february twenty-ninth", Booking("02-29", 14), new(2028, 2, 29));
        Date("tenth of december", Booking("12-10", 14), Today);
        Date("the day after tomorrow", Booking(null, 14, relative: AppointmentDateReference.DayAfterTomorrow), new(2026, 12, 12));
        Date("pasnesër", Booking(null, 14, relative: AppointmentDateReference.DayAfterTomorrow), new(2026, 12, 12));
        var monday = new AppointmentCommandIntentDto { RelativeDate = AppointmentDateReference.NextWeekday, Weekday = DayOfWeek.Monday };
        Date("të hënën e javës së ardhshme", monday, new(2026, 12, 14));
        Date("next Monday", monday, new(2026, 12, 14));
        Date("javën e ardhshme", new() { RelativeDate = AppointmentDateReference.NextWeek }, new(2026, 12, 14), new(2026, 12, 20));
        Date("fifteenth of december two thousand twenty-five", Booking(null, 14, date: new(2025, 12, 15)), new(2025, 12, 15));
        Date("december fifteenth in the year 2028", Booking(null, 14, date: new(2028, 12, 15)), new(2028, 12, 15));
        Date("fifteenth of december 2025", Booking("12-15", 14), null);
        Date("tomorrow", Booking("12-20", 14), null);
        Date("last Friday", new() { RelativeDate = AppointmentDateReference.UpcomingWeekday, Weekday = DayOfWeek.Friday }, null);
        Date("december fifteenth 25", Booking("12-15", 14), null);
        Date("december thirty-first", Booking("12-30", 14), null);
        Date("2026-02-29", Booking("02-29", 14), null);
        Date("31.04.2026", Booking("04-30", 14), null);
        Date("05/06/2027", Booking(null, 14, date: new(2027, 6, 5)), null);
        Date("sot ose neser", Booking(null, 14, relative: AppointmentDateReference.Today), null);
        Date("on 15 december or 16 december", Booking("12-15", 14), null);

        Clock("ora dy e gjysme pasdite per gjysme ore", 14, 30, 30);
        Clock("ora dhjete e pesembedhjete paradite per nje ore", 10, 15, 60);
        Clock("ora tre pa nje cerek pasdite per nje ore e gjysme", 14, 45, 90);
        Clock("at half past two in the afternoon for an hour and a half", 14, 30, 90);
        Clock("at quarter past nine am for forty-five minutes", 9, 15, 45);
        Clock("at quarter to three pm", 14, 45, null);
        Clock("ora dy", 14, 0, null, false);
        Clock("morning", 9, 0, null, false);
        Clock("14:00", 14, 0, 45, false);
        Clock("14:00 for forty-five minutes", 14, 0, null, false);
        Clock("14:00 for -45 minutes", 14, 0, 45, false);
        Clock("at 14:00 and at 15:00", 14, 0, null, false);
        Clock("not at 14:00", 14, 0, null, false);
        Clock("2028 at 14:00", 14, 0, null, false);
        Clock("at 14:00 for forty-five minutes or an hour", 14, 0, 45, false);
        Expect(!AppointmentCommandTime.ValidateClockAndDuration("from 14:00 to 15:00", Booking(null, 14)),
            "The assistant must not drop a stated end time.");
        Expect(!AppointmentCommandTime.ValidateClockAndDuration("before 14:00", Booking(null, 14)),
            "A booking deadline cannot be an exact start.");
        Expect(AppointmentCommandTime.ValidateClockAndDuration("before 14:00",
            new() { Action = AppointmentCommandAction.SearchAvailability, EndTime = new(14, 0) }),
            "Availability can use one-sided bounds.");

        await CheckTranscriptionRequestAsync();
        Console.WriteLine("Mocked OpenAI responses, multipart requests and deterministic appointment checks passed.");

        static void Date(string text, AppointmentCommandIntentDto intent, DateOnly? expected, DateOnly? rangeEnd = null)
        {
            var valid = AppointmentCommandTime.TryValidateDates(Fold(text), intent, Today, out var from, out var to, out _);
            Expect(expected == null ? !valid : valid && from == expected && to == (rangeEnd ?? expected), text);
        }

        static void Clock(string text, int hour, int minute, int? duration, bool expected = true) =>
            Expect(AppointmentCommandTime.ValidateClockAndDuration(Fold(text),
                new() { StartTime = new(hour, minute), DurationMinutes = duration }) == expected, text);
    }

    internal static async Task RunIntegrationAsync(RecordingAi ai, ClinicDbContext db, string doctorId, string token,
        Func<string, int, string?, string, object?, Task<string>> send)
    {
        var snapshot = await AIAppointmentChecks.AppointmentSnapshot(db);
        var scenarios = Scenarios();
        for (var i = 0; i < scenarios.Length; i++)
        {
            var scenario = scenarios[i];
            ai.AppointmentIntent = () => scenario.Intent;
            var result = await send("/api/ai/appointments/command", 200, token, "POST", new { message = scenario.Message });
            using var json = JsonDocument.Parse(result);
            var root = json.RootElement;
            var status = i == 3 ? "Availability" : i == 4 ? "ClarificationRequired" : "BookingPreview";
            Expect(root.GetProperty("status").GetString() == status, $"Scenario {i + 1} expected {status}, got {result}.");
            if (scenario.Duration is { } duration)
            {
                var preview = root.GetProperty("bookingPreview");
                var expectedStart = new DateTimeOffset(scenario.Date.ToDateTime(scenario.Intent.StartTime!.Value), TimeSpan.FromHours(1));
                Expect(preview.GetProperty("durationMinutes").GetInt32() == duration &&
                    preview.GetProperty("startTime").GetDateTimeOffset().EqualsExact(expectedStart) &&
                    preview.GetProperty("endTime").GetDateTimeOffset().EqualsExact(expectedStart.AddMinutes(duration)), "Incorrect booking preview.");
            }
            if (i == 3)
            {
                var slots = await send($"/api/Appointment/availability?doctorId={doctorId}&fromDate=2026-12-11&toDate=2026-12-11&startTime=12:00&durationMinutes=30",
                    200, token, "GET", null);
                Expect(root.GetProperty("slots").GetArrayLength() > 0 && root.GetProperty("slots").GetRawText() == slots,
                    "Afternoon slots must match the availability endpoint.");
            }
            Expect(ai.AppointmentCommands[^1].ClinicNow.Date == Today.ToDateTime(TimeOnly.MinValue), "Acceptance clock must use the fixed clinic-local date.");
        }
        Expect(await AIAppointmentChecks.AppointmentSnapshot(db) == snapshot, "Acceptance commands must not write appointments.");
    }

    internal static async Task<int> RunLiveAsync(string syntheticAudioPath)
    {
        var key = Environment.GetEnvironmentVariable("OPENAI_API_KEY");
        if (string.IsNullOrWhiteSpace(key))
        {
            Console.WriteLine("Live OpenAI smoke tests skipped. OPENAI_API_KEY is missing.");
            return 2;
        }
        var ai = new AIService(Options.Create(new AISettings { ApiKey = key }), new TestClientFactory());
        var scenario = Scenarios()[0];
        var failures = 0;
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(45));
        foreach (var (model, run) in new (string, Func<Task<bool>>)[]
        {
            ("gpt-6-luna", async () =>
            {
                var intent = await ai.ExtractAppointmentIntentAsync(scenario.Message,
                    new DateTimeOffset(2026, 12, 10, 10, 0, 0, TimeSpan.FromHours(1)), timeout.Token);
                return intent is { Action: AppointmentCommandAction.CreateAppointment, FromMonthDay: "12-15", ToMonthDay: "12-15" } &&
                    intent.PatientName == Patient && intent.DoctorName == Doctor &&
                    intent.StartTime == new TimeOnly(14, 0) && intent.EndTime == new TimeOnly(15, 0);
            }),
            ("gpt-transcribe", async () =>
            {
                await using var audio = File.OpenRead(syntheticAudioPath);
                var transcript = await ai.TranscribeAudioAsync(audio, "synthetic.wav", "en", timeout.Token);
                return transcript.Contains("appointment", StringComparison.OrdinalIgnoreCase) &&
                    transcript.Contains("tomorrow", StringComparison.OrdinalIgnoreCase);
            })
        })
        {
            try
            {
                var passed = await run();
                Console.WriteLine($"{model} live smoke test {(passed ? "passed" : "returned unexpected output")}.");
                if (!passed) failures++;
            }
            catch (AIProviderUnavailableException error)
            {
                Console.WriteLine($"{model} live smoke test failed. {error.Message}");
                failures++;
            }
            catch (Exception error)
            {
                Console.WriteLine($"{model} live smoke test failed ({error.GetType().Name}).");
                failures++;
            }
        }
        return failures == 0 ? 0 : 1;
    }

    private static async Task CheckTranscriptionRequestAsync()
    {
        foreach (var hint in new[] { null, "sq", "en" })
        {
            using var handler = new TranscriptionHandler(hint);
            var ai = new AIService(Options.Create(new AISettings { ApiKey = "synthetic-key" }), new TestClientFactory(handler));
            using var audio = new MemoryStream("RIFFsynthetic"u8.ToArray());
            var text = await ai.TranscribeAudioAsync(audio, "recording.wav", hint);
            Expect(text == "Synthetic transcript.", "Transcription must return the provider text unchanged.");
        }
        foreach (var (status, code, param, expected) in new (int, string?, string?, string)[]
        {
            (400, "invalid_audio", "file", "decoded"), (415, null, null, "audio format"),
            (400, null, "language", "language hint"), (404, "model_not_found", "model", "model is unavailable"),
            (422, "unsupported_parameter", "prompt", "request option"), (401, "invalid_api_key", null, "authenticate"),
            (429, "rate_limit_exceeded", null, "provider limit"), (503, null, null, "temporarily unavailable"),
            (400, null, null, "provider rejected")
        })
        {
            var classified = AIService.ProviderError(status, BinaryData.FromString(JsonSerializer.Serialize(
                new { error = new { code, param, message = "Synthetic private upstream details." } })), transcription: true);
            Expect(classified.Message.Contains(expected, StringComparison.Ordinal) &&
                !classified.Message.Contains("private", StringComparison.Ordinal), $"Provider classification for {status}/{code}.");
        }
    }

    private sealed class TranscriptionHandler(string? hint) : HttpMessageHandler
    {
        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Expect(request.RequestUri?.AbsolutePath == "/v1/audio/transcriptions" && request.Method == HttpMethod.Post, "Transcription endpoint.");
            var form = (MultipartFormDataContent)request.Content!;
            var parts = form.ToDictionary(part => part.Headers.ContentDisposition!.Name!.Trim('"'));
            Expect(await parts["model"].ReadAsStringAsync(cancellationToken) == "gpt-transcribe" &&
                await parts["response_format"].ReadAsStringAsync(cancellationToken) == "json" &&
                await parts["file"].ReadAsStringAsync(cancellationToken) == "RIFFsynthetic", "Transcription multipart fields.");
            Expect(!parts.ContainsKey("language") && parts.ContainsKey("languages[]") == (hint == "en"), "Language hint contract.");
            if (hint == "en")
                Expect(await parts["languages[]"].ReadAsStringAsync(cancellationToken) == "en", "Documented English language hint.");
            if (hint == "sq")
                Expect((await parts["prompt"].ReadAsStringAsync(cancellationToken)).Contains("Kosovo Albanian"), "Albanian context.");
            return new(HttpStatusCode.OK) { Content = new StringContent("""{"text":"Synthetic transcript.","languages":[{"code":"en"}]}""") };
        }
    }

    private sealed class TestClientFactory(HttpMessageHandler? handler = null) : IHttpClientFactory
    {
        public HttpClient CreateClient(string name) => handler == null ? new() : new(handler, disposeHandler: false);
    }

    private static AppointmentCommandIntentDto Booking(string? monthDay, int hour, int? end = null, int? duration = null,
        AppointmentDateReference? relative = null, DateOnly? date = null, string patient = Patient) => new()
    {
        Action = AppointmentCommandAction.CreateAppointment, DoctorName = Doctor, PatientName = patient,
        FromMonthDay = monthDay, ToMonthDay = monthDay, FromDate = date, ToDate = date,
        RelativeDate = relative, StartTime = new(hour, 0), EndTime = end is { } h ? new(h, 0) : null, DurationMinutes = duration
    };

    private static string Fold(string text) => string.Concat(text.ToLowerInvariant().Normalize(NormalizationForm.FormD)
        .Where(character => CharUnicodeInfo.GetUnicodeCategory(character) != UnicodeCategory.NonSpacingMark));

    private static void Expect(bool condition, string message)
    {
        if (!condition) throw new InvalidOperationException(message);
    }
}
