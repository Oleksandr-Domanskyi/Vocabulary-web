using System.Text.RegularExpressions;

namespace Backend.API.Extensions;

public sealed partial class UnversionedApiStartupFilter : IStartupFilter
{
    private const string ApiPath = "/api";
    private const string FirstVersionPath = "/api/v1";

    public Action<IApplicationBuilder> Configure(Action<IApplicationBuilder> next) => app =>
    {
        app.Use((context, continuation) =>
        {
            if (context.Request.Path.StartsWithSegments(ApiPath, out var rest) && !VersionSegment().IsMatch(rest.Value ?? ""))
                context.Request.Path = new PathString(FirstVersionPath).Add(rest);

            return continuation(context);
        });

        next(app);
    };

    [GeneratedRegex(@"^/v\d", RegexOptions.IgnoreCase)]
    private static partial Regex VersionSegment();
}
