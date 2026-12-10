using System.Globalization;
using Clinic_Management.Auth;
using Clinic_Management.Configurations;
using Clinic_Management.DTOs.Documents;
using Clinic_Management.Services.Interfaces;
using Microsoft.Extensions.Options;
using PDFtoImage;
using SkiaSharp;
using UglyToad.PdfPig;
using UglyToad.PdfPig.Content;
using UglyToad.PdfPig.Core;
using UglyToad.PdfPig.DocumentLayoutAnalysis.TextExtractor;
using UglyToad.PdfPig.Exceptions;

namespace Clinic_Management.Services.Implementations;

public sealed class MedicalDocumentProcessor(IOptions<MedicalDocumentProcessingSettings> options) : IMedicalDocumentProcessor
{
    private const int MinimumUsableTextCharacters = 16;
    private const int PreferredRenderDpi = 180;
    private const int MinimumRenderDpi = 144;
    private readonly MedicalDocumentProcessingSettings _settings = options.Value;

    public async Task<ProcessedMedicalDocumentDto> ProcessAsync(DocumentFileDto document, CancellationToken ct = default)
    {
        ct.ThrowIfCancellationRequested();
        var (format, expectedContentType) = Path.GetExtension(document.FileName)?.ToLowerInvariant() switch
        {
            ".pdf" => ("pdf", "application/pdf"),
            ".png" => ("png", "image/png"),
            ".jpg" or ".jpeg" => ("jpeg", "image/jpeg"),
            _ => throw new RequestValidationException("Medical document processing supports PDF, PNG, and JPEG files.")
        };

        if (!string.Equals(document.ContentType, expectedContentType, StringComparison.OrdinalIgnoreCase))
            throw new RequestValidationException("The document's media type does not match its file extension.");

        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(ct);
        deadline.CancelAfter(TimeSpan.FromSeconds(_settings.TimeoutSeconds));
        var token = deadline.Token;
        try
        {
            using var input = new MemoryStream();
            await ReadInputAsync(document.FileStream, input, token);
            var result = format == "pdf" ? ProcessPdf(input, token) : ProcessImage(input, format, token);
            token.ThrowIfCancellationRequested();
            return result;
        }
        catch (OperationCanceledException)
        {
            ct.ThrowIfCancellationRequested();
            if (deadline.IsCancellationRequested)
                throw new MedicalDocumentProcessingTimeoutException();

            throw;
        }
    }

    private async Task ReadInputAsync(Stream source, MemoryStream input, CancellationToken ct)
    {
        try
        {
            if (source.CanSeek && source.Length - source.Position > _settings.MaxInputBytes)
                throw new RequestValidationException("The document exceeds the configured input size limit.");

            var buffer = new byte[64 * 1024];
            while (true)
            {
                var remaining = _settings.MaxInputBytes - input.Length;
                var read = await source.ReadAsync(buffer.AsMemory(0, (int)Math.Min(buffer.Length, remaining + 1)), ct);
                ct.ThrowIfCancellationRequested();
                if (read == 0)
                    break;
                if (read > remaining)
                    throw new RequestValidationException("The document exceeds the configured input size limit.");

                input.Write(buffer, 0, read);
            }
        }
        catch (IOException)
        {
            ct.ThrowIfCancellationRequested();
            throw new RequestValidationException("The document content could not be read.");
        }

        if (input.Length == 0)
            throw new RequestValidationException("The document is empty.");
    }

    private ProcessedMedicalDocumentDto ProcessPdf(MemoryStream input, CancellationToken ct)
    {
        var bytes = input.GetBuffer().AsMemory(0, (int)input.Length);
        if (!bytes.Span.StartsWith("%PDF-"u8))
            throw new RequestValidationException("The document content is not a valid PDF.");

        using var pdf = OpenPdf(bytes, ct);
        ct.ThrowIfCancellationRequested();
        if (pdf.IsEncrypted)
            throw new RequestValidationException("Encrypted or password-protected PDFs are unsupported.");
        if (pdf.NumberOfPages <= 0)
            throw new RequestValidationException("The PDF contains no pages.");
        if (pdf.NumberOfPages > _settings.MaxPdfPages)
            throw new RequestValidationException("The PDF exceeds the configured page limit.");

        var pages = new List<ProcessedMedicalPageDto>(pdf.NumberOfPages);
        var remainingTextCharacters = _settings.MaxExtractedTextCharacters;
        var remainingEncodedBytes = _settings.MaxEncodedImageBytes;
        for (var pageNumber = 1; pageNumber <= pdf.NumberOfPages; pageNumber++)
        {
            ct.ThrowIfCancellationRequested();
            var (text, warning) = ReadPdfPage(pdf, pageNumber, ct);
            var textLength = text?.Length ?? 0;
            if (textLength > remainingTextCharacters)
                throw new RequestValidationException("The document exceeds the configured extracted text limit.");
            remainingTextCharacters -= textLength;

            var image = warning is null ? null : RenderPdfPage(input, pageNumber, remainingEncodedBytes, ct);
            remainingEncodedBytes -= image?.Length ?? 0;
            pages.Add(new ProcessedMedicalPageDto
            {
                PageNumber = pageNumber,
                ExtractedText = text,
                ImageBase64 = image,
                Warnings = warning is null ? [] : [warning]
            });
        }

        return new ProcessedMedicalDocumentDto { OriginalFormat = "pdf", TotalPageCount = pdf.NumberOfPages, Pages = pages };
    }

    private static PdfDocument OpenPdf(ReadOnlyMemory<byte> bytes, CancellationToken ct)
    {
        try
        {
            return PdfDocument.Open(bytes, new ParsingOptions { UseLenientParsing = false });
        }
        catch (PdfDocumentEncryptedException)
        {
            ct.ThrowIfCancellationRequested();
            throw new RequestValidationException("Encrypted or password-protected PDFs are unsupported.");
        }
        catch (Exception ex) when (IsDocumentLibraryFailure(ex))
        {
            ct.ThrowIfCancellationRequested();
            throw new RequestValidationException("The PDF is invalid or corrupted.");
        }
    }

    private (string? Text, string? Warning) ReadPdfPage(PdfDocument pdf, int pageNumber, CancellationToken ct)
    {
        try
        {
            var page = pdf.GetPage(pageNumber);
            ct.ThrowIfCancellationRequested();
            var hasLargeImage = false;
            foreach (var image in page.GetImages())
            {
                ct.ThrowIfCancellationRequested();
                ValidatePixelCount(image.WidthInSamples, image.HeightInSamples);
                hasLargeImage |= image.Bounds.Width * image.Bounds.Height >= 0.25 * page.Width * page.Height;
            }

            var text = ContentOrderTextExtractor.GetText(page);
            ct.ThrowIfCancellationRequested();
            if (text.Any(c => c == '\uFFFD' || char.GetUnicodeCategory(c) == UnicodeCategory.PrivateUse ||
                    (char.IsControl(c) && c is not ('\r' or '\n' or '\t'))))
                return (null, "The page had unreliable extractable text. Use the rendered image.");
            if (text.Count(char.IsLetterOrDigit) < MinimumUsableTextCharacters)
                return (string.IsNullOrWhiteSpace(text) ? null : text, "The page had little or no extractable text. Use the rendered image.");
            if (hasLargeImage)
                return (text, "The page includes a substantial image. Use the rendered page to review content missing from the text.");
            if (HasTableRules(page, ct) || HasColumnGaps(page, ct))
                return (text, "The page may contain a table or multiple columns. Use the rendered image to verify row and column relationships.");

            return (text, null);
        }
        catch (Exception ex) when (IsDocumentLibraryFailure(ex))
        {
            ct.ThrowIfCancellationRequested();
            return (null, "Text extraction failed. Use the rendered image.");
        }
    }

    private static bool HasTableRules(Page page, CancellationToken ct)
    {
        // Detect spreadsheet-style rules even when neighboring text cells have narrow gaps.
        var horizontalRules = 0;
        var verticalRules = 0;
        foreach (var path in page.Paths)
        {
            ct.ThrowIfCancellationRequested();
            if (!path.IsStroked)
                continue;

            foreach (var line in path.SelectMany(subpath => subpath.Commands).OfType<PdfSubpath.Line>())
            {
                var width = Math.Abs(line.To.X - line.From.X);
                var height = Math.Abs(line.To.Y - line.From.Y);
                if (width >= 24 && height <= 0.5)
                    horizontalRules++;
                if (height >= 24 && width <= 0.5)
                    verticalRules++;
                if (horizontalRules >= 3 && verticalRules >= 2)
                    return true;
            }
        }

        return false;
    }

    private static bool HasColumnGaps(Page page, CancellationToken ct)
    {
        // Wide gaps between words on a common baseline suggest separate cells or columns.
        const double baselineTolerance = 3;
        var words = page.GetWords().Select(word => word.BoundingBox).OrderByDescending(box => box.Bottom).ToArray();
        for (var start = 0; start < words.Length;)
        {
            ct.ThrowIfCancellationRequested();
            var end = start + 1;
            while (end < words.Length && words[start].Bottom - words[end].Bottom <= baselineTolerance)
                end++;

            var row = words.AsSpan(start, end - start);
            row.Sort(static (left, right) => left.Left.CompareTo(right.Left));
            for (var i = 1; i < row.Length; i++)
            {
                var gap = row[i].Left - row[i - 1].Right;
                if (gap > Math.Max(18, 2 * Math.Max(row[i].Height, row[i - 1].Height)))
                    return true;
            }

            start = end;
        }

        return false;
    }

    private string RenderPdfPage(MemoryStream input, int pageNumber, int remainingEncodedBytes, CancellationToken ct)
    {
        try
        {
            ct.ThrowIfCancellationRequested();
            input.Position = 0;
            var pageSize = Conversion.GetPageSize(input, pageNumber - 1, leaveOpen: true);
            if (!float.IsFinite(pageSize.Width) || !float.IsFinite(pageSize.Height) || pageSize.Width <= 0 || pageSize.Height <= 0)
                throw new RequestValidationException("The PDF contains a page with invalid dimensions.");

            var scale = Math.Min(PreferredRenderDpi / 72.0, _settings.MaxImageDimension / (double)Math.Max(pageSize.Width, pageSize.Height));
            scale = Math.Min(scale, Math.Sqrt(_settings.MaxDecodedImagePixels / ((double)pageSize.Width * pageSize.Height)));
            if (scale < MinimumRenderDpi / 72.0)
                throw new RequestValidationException("A PDF page cannot be rendered at a readable resolution within the configured image limits.");

            var width = Math.Max(1, (int)Math.Floor(pageSize.Width * scale));
            var height = Math.Max(1, (int)Math.Floor(pageSize.Height * scale));
            ValidatePixelCount(width, height);

            // PDFium rendering is synchronous. Check cancellation before entering native code and after it returns.
            ct.ThrowIfCancellationRequested();
            input.Position = 0;
            using var bitmap = Conversion.ToImage(input, pageNumber - 1, leaveOpen: true,
                options: new RenderOptions(Width: width, Height: height, WithAnnotations: false, WithFormFill: false));
            ct.ThrowIfCancellationRequested();
            return EncodePng(bitmap, remainingEncodedBytes, ct);
        }
        catch (Exception ex) when (IsDocumentLibraryFailure(ex))
        {
            ct.ThrowIfCancellationRequested();
            throw new RequestValidationException($"PDF page {pageNumber} could not be rendered.");
        }
    }

    private ProcessedMedicalDocumentDto ProcessImage(MemoryStream input, string format, CancellationToken ct)
    {
        const string invalidImage = "The document contains an invalid or corrupted PNG or JPEG image.";
        try
        {
            var bytes = input.GetBuffer().AsSpan(0, (int)input.Length);
            var isPng = format == "png";
            ReadOnlySpan<byte> pngEnd = [0, 0, 0, 0, (byte)'I', (byte)'E', (byte)'N', (byte)'D', 0xAE, 0x42, 0x60, 0x82];
            ReadOnlySpan<byte> jpegEnd = [0xFF, 0xD9];
            // Require a complete container even when the native codec can recover partial data.
            if (!bytes.EndsWith(isPng ? pngEnd : jpegEnd))
                throw new RequestValidationException(invalidImage);

            input.Position = 0;
            using var codec = SKCodec.Create(input);
            if (codec is null || codec.EncodedFormat != (isPng ? SKEncodedImageFormat.Png : SKEncodedImageFormat.Jpeg))
                throw new RequestValidationException(invalidImage);
            var width = codec.Info.Width;
            var height = codec.Info.Height;
            ValidatePixelCount(width, height);
            if (Math.Max(width, height) > _settings.MaxImageDimension)
                throw new RequestValidationException("The image exceeds the configured dimension limit.");
            if (codec.FrameCount > 1)
                throw new RequestValidationException("Animated images are unsupported for medical document processing.");

            ct.ThrowIfCancellationRequested();
            var info = new SKImageInfo(width, height, SKColorType.Bgra8888, SKAlphaType.Premul);
            using var bitmap = new SKBitmap(info);
            if (bitmap.GetPixels() == IntPtr.Zero || codec.GetPixels(info, bitmap.GetPixels()) != SKCodecResult.Success)
                throw new RequestValidationException(invalidImage);

            ct.ThrowIfCancellationRequested();
            using var oriented = OrientImage(bitmap, codec.EncodedOrigin);
            var image = EncodePng(oriented ?? bitmap, _settings.MaxEncodedImageBytes, ct);
            return new ProcessedMedicalDocumentDto
            {
                OriginalFormat = format,
                TotalPageCount = 1,
                Pages = [new ProcessedMedicalPageDto { PageNumber = 1, ImageBase64 = image }]
            };
        }
        catch (Exception ex) when (IsDocumentLibraryFailure(ex))
        {
            ct.ThrowIfCancellationRequested();
            throw new RequestValidationException(invalidImage);
        }
    }

    private static SKBitmap? OrientImage(SKBitmap bitmap, SKEncodedOrigin origin)
    {
        if (origin == SKEncodedOrigin.TopLeft)
            return null;

        var w = bitmap.Width;
        var h = bitmap.Height;
        var transform = origin switch
        {
            SKEncodedOrigin.TopRight => new SKMatrix(-1, 0, w, 0, 1, 0, 0, 0, 1),
            SKEncodedOrigin.BottomRight => new SKMatrix(-1, 0, w, 0, -1, h, 0, 0, 1),
            SKEncodedOrigin.BottomLeft => new SKMatrix(1, 0, 0, 0, -1, h, 0, 0, 1),
            SKEncodedOrigin.LeftTop => new SKMatrix(0, 1, 0, 1, 0, 0, 0, 0, 1),
            SKEncodedOrigin.RightTop => new SKMatrix(0, -1, h, 1, 0, 0, 0, 0, 1),
            SKEncodedOrigin.RightBottom => new SKMatrix(0, -1, h, -1, 0, w, 0, 0, 1),
            SKEncodedOrigin.LeftBottom => new SKMatrix(0, 1, 0, -1, 0, w, 0, 0, 1),
            _ => throw new RequestValidationException("The image orientation is invalid.")
        };
        var swapsAxes = origin is SKEncodedOrigin.LeftTop or SKEncodedOrigin.RightTop or SKEncodedOrigin.RightBottom or SKEncodedOrigin.LeftBottom;
        var oriented = new SKBitmap(new SKImageInfo(swapsAxes ? h : w, swapsAxes ? w : h, SKColorType.Bgra8888, SKAlphaType.Premul));
        try
        {
            using var canvas = new SKCanvas(oriented);
            canvas.Clear(SKColors.Transparent);
            canvas.SetMatrix(transform);
            canvas.DrawBitmap(bitmap, 0, 0);
            return oriented;
        }
        catch
        {
            oriented.Dispose();
            throw;
        }
    }

    private void ValidatePixelCount(int width, int height)
    {
        if (width <= 0 || height <= 0 || (long)width * height > _settings.MaxDecodedImagePixels)
            throw new RequestValidationException("An image exceeds the configured decoded pixel limit or has invalid dimensions.");
    }

    private static string EncodePng(SKBitmap bitmap, int remainingEncodedBytes, CancellationToken ct)
    {
        ct.ThrowIfCancellationRequested();
        using var data = bitmap.Encode(SKEncodedImageFormat.Png, 100);
        ct.ThrowIfCancellationRequested();
        if (data is null || data.Size == 0)
            throw new RequestValidationException("A document image could not be encoded.");
        if (((long)data.Size + 2) / 3 * 4 > remainingEncodedBytes)
            throw new RequestValidationException("The document exceeds the configured total Base64 image payload limit.");

        return Convert.ToBase64String(data.Span);
    }

    private static bool IsDocumentLibraryFailure(Exception exception) => exception is not (
        OperationCanceledException or RequestValidationException or OutOfMemoryException or AccessViolationException or
        TypeInitializationException or DllNotFoundException or EntryPointNotFoundException or BadImageFormatException);
}
