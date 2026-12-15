using System.Globalization;
using System.Text.Json;

namespace User.Infrastructure.Email;

public enum LetterKind
{
    ConfirmEmail,
    ResetPassword,
    ChangeEmail,
    EmailChanged,
    PasswordChanged
}

public sealed record Letter(string Subject, string Body)
{
    public Letter Fill(string name, string code = "", string email = "") => new(
        Subject.Replace("{code}", code),
        Body.Replace("{code}", code).Replace("{email}", email).Replace("{name}", name));
}

public static class LetterTexts
{
    public const string DefaultLanguage = "en";

    private const string ResourcePrefix = "Letters.";
    private const string ResourceSuffix = ".json";

    private static readonly Dictionary<string, Dictionary<LetterKind, Letter>> Letters = Load();

    public static IReadOnlyCollection<string> Languages => Letters.Keys;

    public static Letter Of(LetterKind kind)
    {
        var language = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName;

        return (Letters.GetValueOrDefault(language) ?? Letters[DefaultLanguage])[kind];
    }

    private static Dictionary<string, Dictionary<LetterKind, Letter>> Load()
    {
        var assembly = typeof(LetterTexts).Assembly;

        return assembly.GetManifestResourceNames()
            .Where(name => name.StartsWith(ResourcePrefix) && name.EndsWith(ResourceSuffix))
            .ToDictionary(name => name[ResourcePrefix.Length..^ResourceSuffix.Length], name =>
            {
                using var stream = assembly.GetManifestResourceStream(name)!;

                return JsonSerializer.Deserialize<Dictionary<LetterKind, Letter>>(stream, JsonSerializerOptions.Web)!;
            });
    }
}
