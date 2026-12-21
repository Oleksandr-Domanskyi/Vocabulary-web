namespace Vocabulary.API.Routes;

public static class VocabularyRoutes
{
    public const string BaseRoute = "/vocabulary";
    public const string GetAllRoute = "/";
    public const string GetPageRoute = "/page";
    public const string GetByIdRoute = "/{id}";
    public const string CreateRoute = "/";
    public const string UpdateRoute = "/{id}";
    public const string DeleteRoute = "/{id}";

    public const string AdminRoute = "/admin/vocabulary";
}
public static class RouteNames
{
    public const string Base = "Vocabulary";
    public const string GetAllVocabulary = "GetAllVocabulary";
    public const string GetVocabularyPage = "GetVocabularyPage";
    public const string GetVocabularyById = "GetVocabularyById";
    public const string CreateVocabulary = "CreateVocabulary";
    public const string UpdateVocabulary = "UpdateVocabulary";
    public const string DeleteVocabulary = "DeleteVocabulary";

    public const string AdminVocabulary = "Admin Vocabulary";
    public const string GetUserWords = nameof(GetUserWords);

    public const string Progress = "Progress";
    public const string GetProgress = "GetProgress";
    public const string SaveProgress = "SaveProgress";
    public const string Pictures = "Pictures";
    public const string UploadPicture = "UploadPicture";
    public const string DescribeScene = "DescribeScene";
    public const string GetPainting = "GetPainting";

    public const string Texts = "Texts";
    public const string GetDetailedDefinition = "GetDetailedDefinition";
    public const string TranslateText = "TranslateText";
    public const string CheckWord = nameof(CheckWord);
    public const string GetWordEntry = nameof(GetWordEntry);
}
