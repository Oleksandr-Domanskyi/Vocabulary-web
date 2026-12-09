namespace Vocabulary.Core.Constants;

/// <summary>The longest values of the fields: the database columns and the validation share them.</summary>
public static class FieldLengths
{
    public const int Word = 100;
    public const int TranslatedWord = 500;
    public const int Definition = 2000;
    public const int DetailedDefinition = 3000;
    public const int Transcription = 150;
    public const int Example = 1000;
    public const int DictionaryName = 150;
    public const int Url = 2048;
    public const int WordType = 30;
    public const int EnumCode = 5;
}
