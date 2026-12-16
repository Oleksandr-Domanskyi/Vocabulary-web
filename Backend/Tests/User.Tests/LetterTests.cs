using System.Globalization;
using User.Infrastructure.Email;

namespace User.Tests;

public sealed class LetterTests : IDisposable
{
    private readonly CultureInfo _before = CultureInfo.CurrentUICulture;

    public static TheoryData<string> Languages => ["en", "uk", "ru", "de", "es", "fr", "it", "pl", "pt"];

    [Theory]
    [MemberData(nameof(Languages))]
    public void Every_letter_is_filled_in_every_language(string language)
    {
        CultureInfo.CurrentUICulture = new CultureInfo(language);

        foreach (var kind in Enum.GetValues<LetterKind>())
        {
            var letter = LetterTexts.Of(kind).Fill("Reader", "123456", "new@example.com");

            Assert.NotEmpty(letter.Subject);
            Assert.Contains("Reader", letter.Body);
            Assert.DoesNotContain("{", letter.Subject + letter.Body);
        }
    }

    [Theory]
    [MemberData(nameof(Languages))]
    public void Letters_with_a_code_carry_it(string language)
    {
        CultureInfo.CurrentUICulture = new CultureInfo(language);

        foreach (var kind in new[] { LetterKind.ConfirmEmail, LetterKind.ResetPassword, LetterKind.ChangeEmail })
        {
            Assert.Contains("123456", LetterTexts.Of(kind).Fill("Reader", "123456").Body);
        }
    }

    [Fact]
    public void An_unknown_language_gets_the_English_letter()
    {
        CultureInfo.CurrentUICulture = new CultureInfo("ja");
        var unknown = LetterTexts.Of(LetterKind.ConfirmEmail);

        CultureInfo.CurrentUICulture = new CultureInfo("en");

        Assert.Equal(LetterTexts.Of(LetterKind.ConfirmEmail), unknown);
    }

    public void Dispose() => CultureInfo.CurrentUICulture = _before;
}
