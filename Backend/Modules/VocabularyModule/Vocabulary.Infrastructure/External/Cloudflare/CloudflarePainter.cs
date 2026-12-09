using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Vocabulary.Core.DTO.Response.Picture;
using Vocabulary.Infrastructure.Common.Errors;
using Vocabulary.Infrastructure.Common.Exeptions;
using Vocabulary.Infrastructure.Pictures;

namespace Vocabulary.Infrastructure.External.Cloudflare;

public sealed class CloudflarePainter(
    HttpClient http,
    IOptions<CloudflareOptions> options,
    ILogger<CloudflarePainter> logger) : ICloudflarePainter
{
    public const string Painter = "cloudflare";

    private const string Model = "@cf/black-forest-labs/flux-1-schnell";
    // The most the model takes: more detail, about 96 Neurons a picture.
    private const int Steps = 8;
    private const int MaxLoggedLength = 300;

    public async Task<PaintingResponse?> PaintAsync(string prompt, CancellationToken cancellationToken)
    {
        var settings = options.Value;

        if (!settings.IsConfigured) return null;

        var url = $"{settings.BaseUrl.TrimEnd('/')}/client/v4/accounts/{Uri.EscapeDataString(settings.AccountId!)}/ai/run/{Model}";

        using var request = new HttpRequestMessage(HttpMethod.Post, url)
        {
            Content = JsonContent.Create(new RunRequest(prompt, Steps))
        };

        request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", settings.ApiToken);

        try
        {
            using var response = await http.SendAsync(request, cancellationToken);

            if (!response.IsSuccessStatusCode)
            {
                // The answer tells why (a used up allocation, a wrong token), never the token.
                var detail = await response.Content.ReadAsStringAsync(cancellationToken);

                logger.LogWarning("Workers AI did not draw ({Status}): {Detail}",
                    (int)response.StatusCode, detail[..Math.Min(detail.Length, MaxLoggedLength)]);

                throw new InfrastructureException(ErrorOf(response.StatusCode));
            }

            var answer = await response.Content.ReadFromJsonAsync<RunAnswer>(cancellationToken);
            var bytes = answer?.Result?.Image is { } image ? Convert.FromBase64String(image) : [];
            var contentType = bytes.Length is > 0 and <= PictureStorage.MaxBytes ? PictureStorage.ContentTypeOf(bytes) : null;

            return contentType is not null
                ? new PaintingResponse(bytes, contentType, Painter)
                : throw new InfrastructureException(InfrastructureErrors.PainterFailed);
        }
        catch (Exception exception) when (exception is HttpRequestException or JsonException or FormatException or TaskCanceledException &&
                                          !cancellationToken.IsCancellationRequested)
        {
            logger.LogWarning("Workers AI did not answer: {Error}", exception.Message);

            throw new InfrastructureException(InfrastructureErrors.PainterBusy);
        }
    }

    // 429: the free allocation of the day is used up (code 4006); a 5xx passes; the rest is
    // a wrong token or prompt, which waiting does not mend.
    private static Backend.Shared.Errors.Error ErrorOf(System.Net.HttpStatusCode status) => (int)status switch
    {
        429 => InfrastructureErrors.PainterDoneForToday,
        >= 500 => InfrastructureErrors.PainterBusy,
        _ => InfrastructureErrors.PainterFailed
    };

    private sealed record RunRequest(string Prompt, int Steps);

    private sealed record RunAnswer(RunResult? Result);

    private sealed record RunResult(string? Image);
}
