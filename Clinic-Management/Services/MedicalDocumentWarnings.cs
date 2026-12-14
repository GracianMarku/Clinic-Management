namespace Clinic_Management.Services;

internal static class MedicalDocumentWarnings
{
    internal const string UnreliableText = "The page had unreliable extractable text. Use the rendered image.";
    internal const string LittleOrNoText = "The page had little or no extractable text. Use the rendered image.";
    internal const string SubstantialImage = "The page includes a substantial image. Use the rendered page to review content missing from the text.";
    internal const string TableOrColumns = "The page may contain a table or multiple columns. Use the rendered image to verify row and column relationships.";
    internal const string TextExtractionFailed = "Text extraction failed. Use the rendered image.";

    internal static string InAlbanian(string warning) => warning switch
    {
        UnreliableText => "Teksti i nxjerrë nga faqja nuk ishte i besueshëm. Shikoni imazhin e faqes.",
        LittleOrNoText => "Nga faqja u nxor pak ose aspak tekst. Shikoni imazhin e faqes.",
        SubstantialImage => "Një imazh zë një pjesë të konsiderueshme të faqes. Shikoni imazhin e faqes për të shqyrtuar përmbajtjen që mungon në tekst.",
        TableOrColumns => "Faqja mund të përmbajë një tabelë ose disa kolona. Shikoni imazhin e faqes për të verifikuar lidhjet mes rreshtave dhe kolonave.",
        TextExtractionFailed => "Teksti nuk mund të nxirrej. Shikoni imazhin e faqes.",
        _ => warning
    };
}
