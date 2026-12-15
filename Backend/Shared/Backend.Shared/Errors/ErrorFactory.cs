namespace Backend.Shared.Errors;

public static class ErrorFactory
{
    public static Error Create(string source, string code, string message, ErrorType type)
        => new($"{source}.{code}", message, type);
}
