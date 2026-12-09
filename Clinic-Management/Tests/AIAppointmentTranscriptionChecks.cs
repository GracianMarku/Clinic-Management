using System.Net.Http.Headers;
using System.Text.Json;
using Clinic_Management.AI;
using Clinic_Management.Data;

internal static class AIAppointmentTranscriptionChecks
{
    internal const int UploadLimit = 128 * 1024;
    private const string Url = "/api/ai/appointments/transcribe";

    internal static async Task RunAsync(RecordingAi ai, ClinicDbContext db, string admin, string reception,
        string doctor, string patient, Func<string, int, string?, string, object?, Task<string>> send)
    {
        var originalAppointments = await AIAppointmentChecks.AppointmentSnapshot(db);
        var originalCommands = ai.AppointmentCommands.Count;
        var originalPrompts = ai.Prompts.Count;
        const string albanian = "Ma rezervo një termin për Arta Test nesër në orën 10:00.";
        const string english = "Book an appointment for Arta Test tomorrow at ten.";
        var wav = WaveRecording();

        ai.Transcription = () => albanian;
        await send(Url, 401, null, "POST", Upload(wav, "sq"));
        await send(Url, 403, doctor, "POST", Upload(wav, "sq"));
        await send(Url, 403, patient, "POST", Upload(wav, "sq"));
        await send(Url, 400, reception, "POST", Upload(null, "sq"));
        await send(Url, 400, reception, "POST", Upload([], "sq"));
        await send(Url, 400, reception, "POST", Upload("not audio"u8.ToArray(), null));
        await send(Url, 400, reception, "POST", Upload(wav, "fr"));
        await send(Url, 400, reception, "POST", Upload(Mp4("heic"u8), null));
        await send(Url, 400, reception, "POST", Upload([0x1A, 0x45, 0xDF, 0xA3, 0x42, 0x82, 0x88,
            .. "matroska"u8], null));
        await send(Url, 413, reception, "POST", Upload(new byte[UploadLimit + 1], null));
        await send(Url, 413, reception, "POST", Upload(new byte[UploadLimit + 64 * 1024], null));
        await send(Url, 413, reception, "POST", Upload(new byte[UploadLimit + 64 * 1024], null, chunked: true));
        var duplicate = Upload(wav, null);
        duplicate.Add(new ByteArrayContent(wav), "audio", "second.wav");
        await send(Url, 400, reception, "POST", duplicate);
        await send(Url, 415, reception, "POST", new { audio = "not multipart" });
        Expect(ai.TranscriptionCalls.Count == 0, "Unauthorized and invalid uploads must not reach transcription.");

        var albanianResult = await send(Url, 200, reception, "POST", Upload(wav, "sq", "client-name.bin", "application/octet-stream"));
        Expect(ReadText(albanianResult) == albanian, "The Albanian transcript must be returned in its original language.");
        Expect(ai.TranscriptionCalls[^1] == ("recording.wav", "sq", wav.LongLength, 0L, true),
            "Validated audio must reach the stub with a canonical filename, language hint, rewound stream and cancellation.");

        ai.Transcription = () => english;
        byte[] webm = [0x1A, 0x45, 0xDF, 0xA3, 0x87, 0x42, 0x82, 0x84, .. "webm"u8];
        var englishResult = await send(Url, 200, admin, "POST", Upload(webm, " EN ", "voice.webm", "audio/webm"));
        Expect(ReadText(englishResult) == english && ai.TranscriptionCalls[^1].Language == "en" &&
            ai.TranscriptionCalls[^1].FileName == "recording.webm", "An English hint and WebM container must be accepted.");

        var ogg = new byte[36];
        "OggS"u8.CopyTo(ogg);
        ogg[26] = 1;
        ogg[27] = 8;
        "OpusHead"u8.CopyTo(ogg.AsSpan(28));
        foreach (var (media, fileName) in new[]
        {
            (Mp4("isom"u8), "recording.mp4"),
            (Mp4("M4A "u8), "recording.m4a"),
            (ogg, "recording.ogg"),
            (WaveRecording(UploadLimit), "recording.wav")
        })
        {
            var response = await send(Url, 200, reception, "POST", Upload(media, null));
            Expect(ReadText(response) == english &&
                ai.TranscriptionCalls[^1] == (fileName, null, media.LongLength, 0L, true),
                $"{fileName} must be identified from its bytes. An omitted hint must reach the stub as null.");
        }

        ai.Transcription = () => " \r\n ";
        var empty = await send(Url, 422, reception, "POST", Upload(wav, null));
        Expect(empty.Contains("No speech", StringComparison.Ordinal), "An empty transcript must have a safe error.");
        ai.Transcription = () => throw new AIProviderUnavailableException();
        var unavailable = await send(Url, 503, reception, "POST", Upload(wav, "sq"));
        Expect(unavailable.Contains("temporarily unavailable", StringComparison.Ordinal), "A provider failure must have a safe error.");

        Expect(ai.TranscriptionCalls.Count == 8 && ai.AppointmentCommands.Count == originalCommands && ai.Prompts.Count == originalPrompts,
            "Only accepted uploads may reach transcription and it must never invoke command or summary generation.");
        Expect(originalAppointments == await AIAppointmentChecks.AppointmentSnapshot(db),
            "Transcription must leave appointment records untouched.");
    }

    private static MultipartFormDataContent Upload(byte[]? content, string? language, string fileName = "voice.wav",
        string mimeType = "audio/wav", bool chunked = false)
    {
        var form = new MultipartFormDataContent();
        if (content != null)
        {
            var file = chunked ? new ChunkedByteArrayContent(content) : new ByteArrayContent(content);
            file.Headers.ContentType = new MediaTypeHeaderValue(mimeType);
            form.Add(file, "audio", fileName);
        }
        if (language != null)
            form.Add(new StringContent(language), "language");
        return form;
    }

    private static byte[] WaveRecording(int totalBytes = 46)
    {
        using var stream = new MemoryStream();
        using var writer = new BinaryWriter(stream);
        writer.Write("RIFF"u8);
        writer.Write(totalBytes - 8);
        writer.Write("WAVEfmt "u8);
        writer.Write(16);
        writer.Write((short)1);
        writer.Write((short)1);
        writer.Write(16_000);
        writer.Write(32_000);
        writer.Write((short)2);
        writer.Write((short)16);
        writer.Write("data"u8);
        writer.Write(totalBytes - 44);
        writer.Write(new byte[totalBytes - 44]);
        return stream.ToArray();
    }

    private static byte[] Mp4(ReadOnlySpan<byte> brand) => [0, 0, 0, 16, .. "ftyp"u8, .. brand, 0, 0, 0, 0];

    private static string? ReadText(string json)
    {
        using var document = JsonDocument.Parse(json);
        Expect(document.RootElement.EnumerateObject().Count() == 1, "The success response must contain only text.");
        return document.RootElement.GetProperty("text").GetString();
    }

    private sealed class ChunkedByteArrayContent(byte[] content) : ByteArrayContent(content)
    {
        protected override bool TryComputeLength(out long length)
        {
            length = 0;
            return false;
        }
    }

    private static void Expect(bool condition, string message)
    {
        if (!condition) throw new InvalidOperationException(message);
    }
}
