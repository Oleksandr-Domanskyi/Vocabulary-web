namespace Backend.Shared.Errors;

public enum ErrorType
{
    Validation,
    NotFound,
    Conflict,
    Forbidden,
    Unauthorized,
    TooLarge,
    Unavailable,
    BadGateway,
    Unexpected
}
