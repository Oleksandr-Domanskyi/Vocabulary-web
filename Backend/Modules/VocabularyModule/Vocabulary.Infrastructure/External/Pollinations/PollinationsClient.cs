using System.Net.Http.Json;
using System.Text.Json;
using Vocabulary.Core.DTO.Response.Picture;
using Vocabulary.Infrastructure.Common.Errors;
using Vocabulary.Infrastructure.Common.Exeptions;
using Vocabulary.Infrastructure.Pictures;

namespace Vocabulary.Infrastructure.External.Pollinations;

public sealed class PollinationsClient(HttpClient http) : IPollinationsClient
{
    public const string Painter = "pollinations";

    private const string ChatUrl = "https://text.pollinations.ai/openai";
    private const string PaintUrl = "https://image.pollinations.ai/prompt/";
    private const string ChatModel = "openai";
    // A little taller than the 768 x 576 of a card: the site cuts the logo strip.
    private const string PaintOptions = "width=768&height=640&model=flux&nologo=true";
    private const int MaxAnswerLength = 3000;

    // 402: the free limit is used up; 429 and 503: busy.
    private static readonly int[] BusyStatuses = [402, 429, 503];

    public async Task<string?> AskAsync(string system, string question, CancellationToken cancellationToken)
    {
        var chat = new ChatRequest(ChatModel, [new ChatMessage("system", system), new ChatMessage("user", question)]);

        try
        {
            using var response = await http.PostAsJsonAsync(ChatUrl, chat, cancellationToken);

            if (!response.IsSuccessStatusCode) return null;

            var answer = await response.Content.ReadFromJsonAsync<ChatAnswer>(cancellationToken);
            var text = answer?.Choices.FirstOrDefault()?.Message.Content?.Trim().Trim('"');

            return string.IsNullOrEmpty(text) ? null : text[..Math.Min(text.Length, MaxAnswerLength)];
        }
        catch (Exception exception) when (IsFailure(exception, cancellationToken))
        {
            return null;
        }
    }

    public async Task<PaintingResponse> PaintAsync(string prompt, int seed, CancellationToken cancellationToken)
    {
        var url = $"{PaintUrl}{Uri.EscapeDataString(prompt)}?{PaintOptions}&seed={seed}";

        try
        {
            using var response = await http.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, cancellationToken);

            if (BusyStatuses.Contains((int)response.StatusCode))
                throw new InfrastructureException(InfrastructureErrors.PainterBusy);

            var contentType = response.Content.Headers.ContentType?.MediaType;

            if (!response.IsSuccessStatusCode || contentType?.StartsWith("image/") != true)
                throw new InfrastructureException(InfrastructureErrors.PainterFailed);

            var bytes = await (await response.Content.ReadAsStreamAsync(cancellationToken))
                .ReadAtMostAsync(PictureStorage.MaxBytes, cancellationToken);

            return bytes.Length <= PictureStorage.MaxBytes
                ? new PaintingResponse(bytes, contentType, Painter)
                : throw new InfrastructureException(InfrastructureErrors.PainterFailed);
        }
        catch (Exception exception) when (IsFailure(exception, cancellationToken))
        {
            throw new InfrastructureException(InfrastructureErrors.PainterFailed);
        }
    }

    // No answer, a broken one, or a timeout; not the request cancelled by the caller.
    private static bool IsFailure(Exception exception, CancellationToken cancellationToken) =>
        exception is HttpRequestException or JsonException or TaskCanceledException &&
        !cancellationToken.IsCancellationRequested;

    private sealed record ChatRequest(string Model, ChatMessage[] Messages);

    private sealed record ChatMessage(string Role, string? Content);

    private sealed record ChatAnswer(ChatChoice[] Choices);

    private sealed record ChatChoice(ChatMessage Message);
}
