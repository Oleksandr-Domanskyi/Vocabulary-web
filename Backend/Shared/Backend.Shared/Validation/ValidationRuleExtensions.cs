using FluentValidation;

namespace Backend.Shared.Validation;

public static class ValidationRuleExtensions
{
    public static IRuleBuilderOptions<T, string?> HttpUrl<T>(this IRuleBuilder<T, string?> rule) =>
        rule.Must(value => string.IsNullOrEmpty(value) || IsHttpUrl(value))
            .WithMessage("'{PropertyName}' must be an absolute http or https URL.");

    public static bool IsHttpUrl(string value) =>
        Uri.TryCreate(value, UriKind.Absolute, out var uri) &&
        (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);

    public static IRuleBuilderOptions<T, TProperty> WithoutPropertyPrefix<T, TProperty>(this IRuleBuilderOptions<T, TProperty> rule) =>
        rule.OverridePropertyName(string.Empty);
}
