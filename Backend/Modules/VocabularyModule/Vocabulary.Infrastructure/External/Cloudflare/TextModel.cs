namespace Vocabulary.Infrastructure.External.Cloudflare;

public sealed record TextModel(string Name, int MaxTokens, double Temperature, TimeSpan Timeout)
{
    private const string Gemma = "@cf/google/gemma-4-26b-a4b-it";
    private const string Llama = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";

    public static readonly TextModel Scene = new(Llama, 300, 0.6, TimeSpan.FromSeconds(20));
    public static readonly TextModel Translation = new(Gemma, 2048, 0.2, TimeSpan.FromSeconds(20));
    public static readonly TextModel Definition = new(Gemma, 1024, 0.2, TimeSpan.FromSeconds(15));
    public static readonly TextModel Entry = new(Gemma, 2048, 0.2, TimeSpan.FromSeconds(15));
}
