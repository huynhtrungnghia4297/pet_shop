using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;

namespace PawPalace.Api.Services;

public static partial class SlugHelper
{
    public static string SlugifyVi(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return string.Empty;
        }

        var normalized = input
            .Trim()
            .ToLowerInvariant()
            .Replace('đ', 'd')
            .Replace('Đ', 'd')
            .Normalize(NormalizationForm.FormD);

        var sb = new StringBuilder(normalized.Length);
        foreach (var c in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(c) != UnicodeCategory.NonSpacingMark)
            {
                sb.Append(c);
            }
        }

        var ascii = sb.ToString().Normalize(NormalizationForm.FormC);
        ascii = InvalidSlugCharsRegex().Replace(ascii, string.Empty).Trim();
        ascii = WhitespaceRegex().Replace(ascii, "-");
        ascii = MultiDashRegex().Replace(ascii, "-").Trim('-');
        return ascii;
    }

    public static string NormalizePhone(string? phone) =>
        string.IsNullOrWhiteSpace(phone)
            ? string.Empty
            : WhitespaceRegex().Replace(phone.Trim(), string.Empty);

    [GeneratedRegex(@"[^a-z0-9\s-]")]
    private static partial Regex InvalidSlugCharsRegex();

    [GeneratedRegex(@"\s+")]
    private static partial Regex WhitespaceRegex();

    [GeneratedRegex(@"-+")]
    private static partial Regex MultiDashRegex();
}
