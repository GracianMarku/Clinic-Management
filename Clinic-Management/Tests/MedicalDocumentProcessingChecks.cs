using System.Text.Json;
using Clinic_Management.Auth;
using Clinic_Management.Configurations;
using Clinic_Management.DTOs.Documents;
using Clinic_Management.Middlewares;
using Clinic_Management.Services;
using Clinic_Management.Services.Implementations;
using Clinic_Management.Services.Interfaces;
using Microsoft.Extensions.Options;
using PDFtoImage;
using SkiaSharp;
using UglyToad.PdfPig;
using UglyToad.PdfPig.Core;
using UglyToad.PdfPig.Writer;

internal static class MedicalDocumentProcessingChecks
{
    private const string DigitalLine = "Hemoglobin 13.7 g/dL (12.0 - 16.0)";
    private const string SecondLine = "Potassium 4,2 mmol/L (3,5 - 5,1)";
    // A synthetic, one-page Standard Security PDF with the user password "synthetic".
    private const string ProtectedPdf = """
        JVBERi0xLjQKMSAwIG9iago8PCAvVHlwZSAvQ2F0YWxvZyAvUGFnZXMgMiAwIFIgPj4KZW5kb2JqCjIgMCBvYmoKPDwgL1R5cGUg
        L1BhZ2VzIC9Db3VudCAxIC9LaWRzIFszIDAgUl0gPj4KZW5kb2JqCjMgMCBvYmoKPDwgL1R5cGUgL1BhZ2UgL1BhcmVudCAyIDAg
        UiAvTWVkaWFCb3ggWzAgMCAxMDAgMTAwXSAvUmVzb3VyY2VzIDw8ID4+ID4+CmVuZG9iago0IDAgb2JqCjw8IC9GaWx0ZXIgL1N0
        YW5kYXJkIC9WIDEgL1IgMiAvTyA8YWQxOGY4YzFiMjU4NDExOTMwMmNjOGNiMjA1ZjJiNTc1NTcwZGFmYTkzZTg5ZDNhYTM0ZjAy
        MGY3NGQzNDQ4OD4gL1UgPGU4MDQwNDNlOTViN2ZiOTFkMTAwYmI5Y2MxMjJmOGJlNDFmMmE2NGFjZWM0NjYxNTMwYmExNTVhMTFj
        NjlhMGM+IC9QIC00ID4+CmVuZG9iagp4cmVmCjAgNQowMDAwMDAwMDAwIDY1NTM1IGYgCjAwMDAwMDAwMDkgMDAwMDAgbiAKMDAw
        MDAwMDA1OCAwMDAwMCBuIAowMDAwMDAwMTE1IDAwMDAwIG4gCjAwMDAwMDAyMDMgMDAwMDAgbiAKdHJhaWxlcgo8PCAvU2l6ZSA1
        IC9Sb290IDEgMCBSIC9FbmNyeXB0IDQgMCBSIC9JRCBbPDAxMjM0NTY3ODlhYmNkZWYwMTIzNDU2Nzg5YWJjZGVmPiA8MDEyMzQ1
        Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY+XSA+PgpzdGFydHhyZWYKMzk4CiUlRU9GCg==
        """;

    internal static async Task RunAsync()
    {
        await using var app = BuildApp();
        app.Services.GetRequiredService<IStartupValidator>().Validate();
        using var scope = app.Services.CreateScope();
        var processor = scope.ServiceProvider.GetRequiredService<IMedicalDocumentProcessor>();

        var digitalPdf = CreatePdf(AddDigitalPage);
        var digital = await ProcessPdfAsync(processor, digitalPdf);
        var page = digital.Pages.Single();
        Expect(digital.OriginalFormat == "pdf" && digital.TotalPageCount == 1 && page.PageNumber == 1 &&
            page.ImageBase64 is null && page.Warnings.Count == 0, "The digital PDF should produce one text-only page.");
        Expect(page.ExtractedText?.ReplaceLineEndings("\n") == DigitalLine + "\n" + SecondLine,
            "Preserve the line break, decimal separators, numerical values, names, units, and reference ranges.");
        var shortPdf = CreatePdf((pdfPage, font) => pdfPage.AddText("Hb 13 g/dL", 12, new PdfPoint(24, 430), font));
        var shortPage = (await ProcessPdfAsync(processor, shortPdf)).Pages.Single();
        Expect(shortPage is { ExtractedText: "Hb 13 g/dL", ImageBase64: not null },
            "Preserve extractable values when short text needs a visual fallback.");

        var scanJpeg = CreateScan(digitalPdf);
        void ScanPage(PdfPageBuilder scan, PdfDocumentBuilder.AddedFont _) => scan.AddJpeg(scanJpeg, new PdfRectangle(0, 0, 360, 480));
        var scanPdf = CreatePdf(ScanPage);
        var scanned = await ProcessPdfAsync(processor, scanPdf);
        var scanImage = VerifyScan(scanned.Pages.Single());
        Expect(scanImage.Width == 900 && scanImage.Height == 1200 && scanned.TotalPageCount == 1,
            "Render the entire scanned page at the intended aspect ratio and resolution.");

        var mixedPdf = CreatePdf(AddDigitalPage, ScanPage, (pdfPage, font) =>
            pdfPage.AddText("Third page synthetic ferritin 45 ng/mL", 12, new PdfPoint(24, 430), font));
        var mixed = await ProcessPdfAsync(processor, mixedPdf);
        Expect(mixed.TotalPageCount == 3 && mixed.Pages.Select(item => item.PageNumber).SequenceEqual([1, 2, 3]) &&
            mixed.Pages[0].ExtractedText!.Contains(DigitalLine) && mixed.Pages[0].ImageBase64 is null &&
            mixed.Pages[2].ExtractedText!.Contains("Third page synthetic ferritin 45 ng/mL") && mixed.Pages[2].ImageBase64 is null,
            "Analyze all pages independently and preserve their original order.");
        VerifyScan(mixed.Pages[1]);

        var scanWithText = await ProcessPdfAsync(processor, CreatePdf((pdfPage, font) =>
        {
            ScanPage(pdfPage, font);
            pdfPage.AddText("Synthetic report cover note", 12, new PdfPoint(24, 220), font);
        }));
        Expect(scanWithText.Pages[0] is { ExtractedText: not null, ImageBase64: not null } &&
            scanWithText.Pages[0].Warnings.Any(warning => warning.Contains("substantial image")),
            "A text layer must not hide a large raster image with additional content.");

        var tablePdf = CreatePdf(AddTablePage);
        var table = (await ProcessPdfAsync(processor, tablePdf)).Pages.Single();
        Expect(table.ExtractedText!.Contains("138 mmol/L") && table.ExtractedText.Contains("135-145 mmol/L") &&
            table.Warnings.Any(warning => warning.Contains("row and column")) && table.ImageBase64 is not null,
            "Keep extracted values and add a visual fallback for a lab table.");
        VerifyVisibleImage(table.ImageBase64!);
        var compactGrid = CreatePdf((pdfPage, font) =>
        {
            pdfPage.AddText("Na 138 mmol/L", 9, new PdfPoint(24, 430), font);
            pdfPage.AddText("K  4,2 mmol/L", 9, new PdfPoint(24, 414), font);
            foreach (var y in new[] { 403, 410, 440 })
                pdfPage.DrawLine(new PdfPoint(20, y), new PdfPoint(100, y), 1);
            foreach (var x in new[] { 20, 37, 100 })
                pdfPage.DrawLine(new PdfPoint(x, 403), new PdfPoint(x, 440), 1);
        });
        var compactTablePage = (await ProcessPdfAsync(processor, compactGrid)).Pages.Single();
        Expect(compactTablePage.ImageBase64 is not null && compactTablePage.Warnings.Any(warning => warning.Contains("row and column")),
            "A closely spaced ruled table should render even without wide gaps between words.");
        Console.WriteLine("PASS real digital, scanned, mixed, raster-with-text and table PDF processing.");

        var (png, jpeg) = CreateImages();
        foreach (var (data, name, mime, originalFormat) in new[]
        {
            (png, "sample.PNG", "image/png", "png"),
            (jpeg, "sample.jpg", "image/jpeg", "jpeg"),
            (jpeg, "sample.JPEG", "image/jpeg", "jpeg")
        })
        {
            var result = await ProcessAsync(processor, data, name, mime);
            using var image = DecodePng(result.Pages.Single().ImageBase64!);
            Expect(result.OriginalFormat == originalFormat && result.TotalPageCount == 1 && result.Pages[0].PageNumber == 1 &&
                result.Pages[0].ExtractedText is null && image.Width == 48 && image.Height == 24,
                "Image-only results should preserve source dimensions and aspect ratio.");
        }

        var rotated = await ProcessAsync(processor, AddExifRotation(jpeg), "rotated.jpg", "image/jpeg");
        using (var image = DecodePng(rotated.Pages[0].ImageBase64!))
        {
            Expect(image.Width == 24 && image.Height == 48 && image.GetPixel(18, 8).Red > 190 &&
                image.GetPixel(18, 8).Blue < 80 && image.GetPixel(18, 35).Blue > 150,
                "Normalize EXIF orientation without cropping, stretching, or mirroring.");
        }
        Console.WriteLine("PASS real PNG and JPEG decoding, PNG encoding, aspect ratio and EXIF orientation.");

        await ExpectValidationAsync(() => ProcessAsync(processor, png, "report.gif", "image/gif"), "supports PDF, PNG, and JPEG");
        await ExpectValidationAsync(() => ProcessAsync(processor, png, "report.png", "image/jpeg"), "media type");
        await ExpectValidationAsync(() => ProcessAsync(processor, png, "report.pdf", "application/pdf"), "valid PDF");
        await ExpectValidationAsync(() => ProcessAsync(processor, jpeg, "report.png", "image/png"), "corrupted PNG or JPEG");
        await ExpectValidationAsync(() => ProcessAsync(processor, png[..^4], "report.png", "image/png"), "corrupted PNG or JPEG");
        var corruptPng = (byte[])png.Clone();
        corruptPng[40] ^= 0xFF;
        await ExpectValidationAsync(() => ProcessAsync(processor, corruptPng, "report.png", "image/png"), "corrupted PNG or JPEG");
        await ExpectValidationAsync(() => ProcessPdfAsync(processor, []), "empty");
        await ExpectValidationAsync(() => ProcessPdfAsync(processor, "%PDF-1.4\nSYNTHETIC_PRIVATE_TOKEN"u8.ToArray()), "invalid or corrupted");
        var protectedBytes = Convert.FromBase64String(ProtectedPdf);
        using (var pdf = PdfDocument.Open(protectedBytes, new ParsingOptions { Password = "synthetic" }))
            Expect(pdf.IsEncrypted && pdf.NumberOfPages == 1, "The password fixture should be a valid encrypted PDF.");
        await ExpectValidationAsync(() => ProcessPdfAsync(processor, protectedBytes), "password-protected");
        Console.WriteLine("PASS unsupported, mismatched, empty, corrupted and password-protected documents.");

        var smallInput = MakeProcessor(new() { MaxInputBytes = digitalPdf.Length - 1 });
        await ExpectValidationAsync(() => ProcessPdfAsync(smallInput, digitalPdf), "input size limit");
        using (var stream = new NonSeekableStream(digitalPdf))
        {
            await ExpectValidationAsync(() => smallInput.ProcessAsync(PdfFile(stream)), "input size limit");
            Expect(stream.CanRead, "A failed read must not dispose caller-owned streams.");
        }
        await ProcessPdfAsync(MakeProcessor(new() { MaxInputBytes = digitalPdf.Length }), digitalPdf);

        await ExpectValidationAsync(() => ProcessPdfAsync(MakeProcessor(new() { MaxPdfPages = 2 }), mixedPdf), "page limit");
        await ExpectValidationAsync(() => ProcessAsync(MakeProcessor(new() { MaxImageDimension = 40 }), png, "report.png", "image/png"), "dimension limit");
        await ExpectValidationAsync(() => ProcessAsync(MakeProcessor(new() { MaxDecodedImagePixels = 900 }), jpeg, "report.jpg", "image/jpeg"), "decoded pixel limit");
        await ExpectValidationAsync(() => ProcessPdfAsync(MakeProcessor(new() { MaxImageDimension = 200 }), scanPdf), "readable resolution");
        await ExpectValidationAsync(() => ProcessPdfAsync(MakeProcessor(new() { MaxDecodedImagePixels = 10_000 }), scanPdf), "decoded pixel limit");
        await ExpectValidationAsync(() => ProcessPdfAsync(MakeProcessor(new() { MaxExtractedTextCharacters = page.ExtractedText!.Length }), mixedPdf), "extracted text limit");
        var oneImageLimit = scanned.Pages[0].ImageBase64!.Length;
        var imageBudget = MakeProcessor(new() { MaxEncodedImageBytes = oneImageLimit });
        await ProcessPdfAsync(imageBudget, scanPdf);
        await ExpectValidationAsync(() => ProcessPdfAsync(imageBudget, CreatePdf(ScanPage, ScanPage)), "total Base64 image payload limit");
        Console.WriteLine("PASS file, page, dimension, decoded pixel, whole-document text and Base64 limits.");

        using var caller = new CancellationTokenSource();
        using var blocked = new BlockingStream();
        var pending = processor.ProcessAsync(PdfFile(blocked), caller.Token);
        await blocked.ReadStarted.Task.WaitAsync(TimeSpan.FromSeconds(10));
        caller.Cancel();
        try
        {
            await pending.WaitAsync(TimeSpan.FromSeconds(10));
            throw new InvalidOperationException("Expected caller cancellation.");
        }
        catch (OperationCanceledException ex) when (ex.CancellationToken == caller.Token) { }
        Expect(blocked.CanRead, "Cancellation must leave the caller's stream open.");

        using var timeoutStream = new BlockingStream();
        try
        {
            await MakeProcessor(new() { TimeoutSeconds = 1 }).ProcessAsync(PdfFile(timeoutStream)).WaitAsync(TimeSpan.FromSeconds(10));
            throw new InvalidOperationException("Expected a processing timeout.");
        }
        catch (MedicalDocumentProcessingTimeoutException ex)
        {
            await CheckMiddlewareAsync(ex, 504, "Medical document processing timed out.");
        }
        Expect(timeoutStream.CanRead, "Timeout must leave the caller's stream open.");

        using var callerStream = new MemoryStream(scanPdf);
        await processor.ProcessAsync(PdfFile(callerStream));
        Expect(callerStream.CanRead, "Successful processing must leave the caller's stream open.");
        callerStream.Position = 0;
        VerifyScan((await processor.ProcessAsync(PdfFile(callerStream))).Pages.Single());

        await using var invalidApp = BuildApp("--MedicalDocumentProcessing:MaxPdfPages=0");
        try
        {
            invalidApp.Services.GetRequiredService<IStartupValidator>().Validate();
            throw new InvalidOperationException("Invalid processing settings passed validation.");
        }
        catch (OptionsValidationException ex) when (ex.OptionsType == typeof(MedicalDocumentProcessingSettings)) { }
        Console.WriteLine("PASS cancellation, timeout, error sanitization, caller-stream ownership and configuration validation.");
    }

    private static void AddDigitalPage(PdfPageBuilder page, PdfDocumentBuilder.AddedFont font)
    {
        page.AddText(DigitalLine, 12, new PdfPoint(24, 430), font);
        page.AddText(SecondLine, 12, new PdfPoint(24, 410), font);
    }

    private static void AddTablePage(PdfPageBuilder page, PdfDocumentBuilder.AddedFont font)
    {
        page.AddText("Test", 12, new PdfPoint(24, 420), font);
        page.AddText("Result", 12, new PdfPoint(135, 420), font);
        page.AddText("Reference range", 12, new PdfPoint(246, 420), font);
        page.AddText("Sodium", 12, new PdfPoint(24, 398), font);
        page.AddText("138 mmol/L", 12, new PdfPoint(135, 398), font);
        page.AddText("135-145 mmol/L", 12, new PdfPoint(246, 398), font);
        page.DrawLine(new PdfPoint(20, 413), new PdfPoint(340, 413), 1);
        page.DrawLine(new PdfPoint(115, 390), new PdfPoint(115, 437), 1);
        page.DrawLine(new PdfPoint(227, 390), new PdfPoint(227, 437), 1);
    }

    private static byte[] CreatePdf(params Action<PdfPageBuilder, PdfDocumentBuilder.AddedFont>[] pages)
    {
        var builder = new PdfDocumentBuilder();
        var font = builder.AddStandard14Font(UglyToad.PdfPig.Fonts.Standard14Fonts.Standard14Font.Helvetica);
        foreach (var page in pages)
            page(builder.AddPage(360, 480), font);
        return builder.Build();
    }

    private static byte[] CreateScan(byte[] digitalPdf)
    {
        using var bitmap = Conversion.ToImage(digitalPdf, options: new RenderOptions(Dpi: 180));
        using var jpeg = bitmap.Encode(SKEncodedImageFormat.Jpeg, 95);
        return jpeg.ToArray();
    }

    private static (byte[] Png, byte[] Jpeg) CreateImages()
    {
        using var bitmap = new SKBitmap(48, 24);
        using var canvas = new SKCanvas(bitmap);
        canvas.Clear(SKColors.Blue);
        using var red = new SKPaint { Color = SKColors.Red };
        canvas.DrawRect(0, 0, 24, 24, red);
        using var png = bitmap.Encode(SKEncodedImageFormat.Png, 100);
        using var jpeg = bitmap.Encode(SKEncodedImageFormat.Jpeg, 95);
        return (png.ToArray(), jpeg.ToArray());
    }

    private static byte[] AddExifRotation(byte[] jpeg)
    {
        // Insert an EXIF little-endian IFD with orientation 6 (90 degrees clockwise).
        var app1 = Convert.FromHexString("FFE1002245786966000049492A0008000000010012010300010000000600000000000000");
        return [.. jpeg.AsSpan(0, 2), .. app1, .. jpeg.AsSpan(2)];
    }

    private static SKSizeI VerifyScan(ProcessedMedicalPageDto page)
    {
        Expect(page.ExtractedText is null && page.ImageBase64 is not null && page.Warnings.Count > 0,
            "Raster-only pages must include a rendered image and an explanation for the fallback.");
        return VerifyVisibleImage(page.ImageBase64!);
    }

    private static SKSizeI VerifyVisibleImage(string base64)
    {
        using var bitmap = DecodePng(base64);
        for (var y = 0; y < bitmap.Height / 3; y++)
        for (var x = 0; x < bitmap.Width; x++)
        {
            if (bitmap.GetPixel(x, y) is { Red: < 100, Green: < 100, Blue: < 100, Alpha: > 200 })
                return new SKSizeI(bitmap.Width, bitmap.Height);
        }

        throw new InvalidOperationException("The rendered output lost the report's markings.");
    }

    private static SKBitmap DecodePng(string base64)
    {
        var bytes = Convert.FromBase64String(base64);
        Expect(bytes.AsSpan(1, 3).SequenceEqual("PNG"u8), "Return PNG bytes as raw Base64.");
        return SKBitmap.Decode(bytes) ?? throw new InvalidOperationException("The rendered PNG could not be decoded.");
    }

    private static async Task ExpectValidationAsync(Func<Task> process, string messagePart)
    {
        try
        {
            await process();
            throw new InvalidOperationException($"Expected validation for {messagePart}.");
        }
        catch (RequestValidationException ex)
        {
            Expect(ex.Message.Contains(messagePart, StringComparison.OrdinalIgnoreCase), $"Unexpected validation for {messagePart}: {ex.Message}");
            await CheckMiddlewareAsync(ex, 400, ex.Message);
        }
    }

    private static async Task CheckMiddlewareAsync(Exception exception, int status, string message)
    {
        Expect(exception.InnerException is null && !exception.Message.Contains("SYNTHETIC_PRIVATE_TOKEN"),
            "Validation and timeout errors must omit raw content and parser errors.");
        var context = new DefaultHttpContext();
        using var body = new MemoryStream();
        context.Response.Body = body;
        await new ExceptionMiddleware(_ => throw exception).Invoke(context);
        body.Position = 0;
        using var response = await JsonDocument.ParseAsync(body);
        Expect(context.Response.StatusCode == status && response.RootElement.GetProperty("message").GetString() == message,
            "The middleware should return the expected status and safe message.");
    }

    private static Task<ProcessedMedicalDocumentDto> ProcessPdfAsync(IMedicalDocumentProcessor processor, byte[] bytes) =>
        ProcessAsync(processor, bytes, "synthetic.pdf", "application/pdf");

    private static async Task<ProcessedMedicalDocumentDto> ProcessAsync(
        IMedicalDocumentProcessor processor, byte[] bytes, string fileName, string contentType)
    {
        using var stream = new MemoryStream(bytes);
        return await processor.ProcessAsync(new DocumentFileDto { FileStream = stream, FileName = fileName, ContentType = contentType });
    }

    private static DocumentFileDto PdfFile(Stream stream) =>
        new() { FileStream = stream, FileName = "synthetic.pdf", ContentType = "application/pdf" };

    private static MedicalDocumentProcessor MakeProcessor(MedicalDocumentProcessingSettings settings) => new(Options.Create(settings));

    private static WebApplication BuildApp(params string[] options) => Clinic_Management.Program.BuildApplication([
        "--contentRoot=" + AppContext.BaseDirectory,
        "--environment=Production",
        "--JwtSettings:Key=MedicalDocumentChecksSyntheticSigningKeyOnly",
        .. options
    ]);

    private static void Expect(bool condition, string message)
    {
        if (!condition)
            throw new InvalidOperationException(message);
    }

    private sealed class NonSeekableStream(byte[] bytes) : MemoryStream(bytes)
    {
        public override bool CanSeek => false;
    }

    private sealed class BlockingStream : MemoryStream
    {
        public TaskCompletionSource ReadStarted { get; } = new(TaskCreationOptions.RunContinuationsAsynchronously);

        public override async ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default)
        {
            ReadStarted.TrySetResult();
            await Task.Delay(Timeout.InfiniteTimeSpan, cancellationToken);
            return 0;
        }
    }
}
