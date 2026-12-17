using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace Vocabulary.Infrastructure.External.Cloudflare;

public sealed class CloudflareWriter(
    HttpClient http,
    IOptions<CloudflareOptions> options,
    ILogger<CloudflareWriter> logger) : ICloudflareWriter
{
    private const string CutOff = "length";
    private const int Attempts = 2;

    public bool LimitReached { get; private set; }

    public async Task<string?> AskAsync(
        TextModel model,
        string system,
        string question,
        CancellationToken cancellationToken)
    {
        if (!options.Value.IsConfigured) return null;

        var chat = new ChatRequest(
            [new ChatMessage("system", system), new ChatMessage("user", question)],
            model.MaxTokens,
            model.Temperature,
            new ChatTemplate(EnableThinking: false));

        for (var attempt = 1; attempt <= Attempts; attempt++)
        {
            using var limit = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);

            limit.CancelAfter(model.Timeout);

            try
            {
                return await Send(model, chat, limit.Token);
            }
            catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
            {
                logger.LogWarning("Workers AI {Model} was silent for {Timeout}", model.Name, model.Timeout);
            }
            catch (Exception exception) when (exception is HttpRequestException or JsonException)
            {
                logger.LogWarning("Workers AI {Model} did not answer: {Error}", model.Name, exception.Message);

                return null;
            }
        }

        return null;
    }

    private async Task<string?> Send(TextModel model, ChatRequest chat, CancellationToken cancellationToken)
    {
        using var request = options.Value.CreateRequest(model.Name, chat);
        using var response = await http.SendAsync(request, cancellationToken);

        if (!response.IsSuccessStatusCode)
        {
            var detail = await response.Content.ReadAsStringAsync(cancellationToken);

            LimitReached = CloudflareLimit.IsReached(response.StatusCode, detail);
            logger.LogWarning("Workers AI {Model} did not write ({Status})", model.Name, (int)response.StatusCode);

            return null;
        }

        var answer = await response.Content.ReadFromJsonAsync<RunAnswer>(cancellationToken);
        var choice = answer?.Result?.Choices?.FirstOrDefault();

        if (choice?.FinishReason == CutOff) return null;

        var text = (answer?.Result?.Response ?? choice?.Message?.Content)?.Trim();

        return string.IsNullOrEmpty(text) ? null : text;
    }

    private sealed record ChatRequest(
        ChatMessage[] Messages,
        [property: JsonPropertyName("max_tokens")] int MaxTokens,
        double Temperature,
        [property: JsonPropertyName("chat_template_kwargs")] ChatTemplate Template);

    private sealed record ChatTemplate([property: JsonPropertyName("enable_thinking")] bool EnableThinking);

    private sealed record ChatMessage(string Role, string? Content);

    private sealed record RunAnswer(RunResult? Result);

    private sealed record RunResult(string? Response, ChatChoice[]? Choices);

    private sealed record ChatChoice(
        ChatMessage? Message,
        [property: JsonPropertyName("finish_reason")] string? FinishReason);
}
