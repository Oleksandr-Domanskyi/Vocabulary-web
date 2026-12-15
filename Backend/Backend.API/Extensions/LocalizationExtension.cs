using Microsoft.AspNetCore.Localization;
using User.Infrastructure.Email;

namespace Backend.API.Extensions;

public static class LocalizationExtension
{
    public static WebApplication UseRequestLanguage(this WebApplication app)
    {
        var options = new RequestLocalizationOptions()
            .AddSupportedUICultures([.. LetterTexts.Languages])
            .SetDefaultCulture(LetterTexts.DefaultLanguage);

        options.RequestCultureProviders = [new AcceptLanguageHeaderRequestCultureProvider()];

        app.UseRequestLocalization(options);

        return app;
    }
}
