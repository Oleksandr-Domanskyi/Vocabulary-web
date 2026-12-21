using Backend.Shared.Errors;

namespace Vocabulary.Application.Common.Errors;

public sealed class VocabularyApplicationErrors
{
    private const string BaseCode = "Vocabulary.Application";

    private const string AlreadyExistsCode = "AlreadyExists";
    private const string InvalidWordCode = "InvalidWord";
    private const string TextModelUnavailableCode = "TextModelUnavailable";
    private const string UnknownWordCode = "UnknownWord";
    private const string WordIsNameCode = "WordIsName";
    private const string DictionaryUnavailableCode = "DictionaryUnavailable";
    private const string NotAPictureCode = "NotAPicture";
    private const string PictureTooLargeCode = "PictureTooLarge";

    public static Error TextModelUnavailable =>
        ErrorFactory.Create(BaseCode, TextModelUnavailableCode, "The free text model is not available now.", ErrorType.Unavailable);

    public static Error UnknownWord =>
        ErrorFactory.Create(BaseCode, UnknownWordCode, "There is no such English word.", ErrorType.Validation);

    public static Error WordIsName =>
        ErrorFactory.Create(BaseCode, WordIsNameCode, "Names of people, places and brands cannot be added.", ErrorType.Validation);

    public static Error DictionaryUnavailable =>
        ErrorFactory.Create(BaseCode, DictionaryUnavailableCode, "The word could not be checked in the dictionary now.", ErrorType.Unavailable);

    public static Error NotAPicture =>
        ErrorFactory.Create(BaseCode, NotAPictureCode, "Only WebP, JPEG and PNG pictures are accepted.", ErrorType.Validation);

    public static Error PictureTooLarge(int maxBytes) =>
        ErrorFactory.Create(BaseCode, PictureTooLargeCode, $"A picture can be up to {maxBytes / 1024 / 1024} MB.", ErrorType.TooLarge);

    public static Error AlreadyExists(string word) =>
        ErrorFactory.Create(BaseCode, AlreadyExistsCode, $"Vocabulary word '{word}' already exists.", ErrorType.Conflict);

    public static Error InvalidWord =>
        ErrorFactory.Create(BaseCode, InvalidWordCode, "The vocabulary word is invalid.", ErrorType.Validation);
}