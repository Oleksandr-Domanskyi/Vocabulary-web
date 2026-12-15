using Microsoft.Extensions.Caching.Memory;

namespace Vocabulary.Application.Common.Caching;

public sealed class TextAnswerCache : IDisposable
{
    private const long MaxCharacters = 10_000_000;

    private static readonly TimeSpan Lifetime = TimeSpan.FromDays(1);

    private readonly MemoryCache _answers = new(new MemoryCacheOptions { SizeLimit = MaxCharacters });

    public async Task<string?> GetOrAskAsync(string system, string question, Func<Task<string?>> ask)
    {
        var key = (system, question);

        if (_answers.TryGetValue(key, out string? known)) return known;

        var answer = await ask();

        if (answer is not null)
        {
            _answers.Set(key, answer, new MemoryCacheEntryOptions
            {
                AbsoluteExpirationRelativeToNow = Lifetime,
                Size = system.Length + question.Length + answer.Length
            });
        }

        return answer;
    }

    public void Dispose() => _answers.Dispose();
}
