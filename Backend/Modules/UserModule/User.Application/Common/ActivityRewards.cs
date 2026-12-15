namespace User.Application.Common;

public static class ActivityRewards
{
    public const int ExperiencePerLevel = 1000;
    public const int DailyExperienceLimit = 500;

    public static readonly IReadOnlyDictionary<string, int> Experience =
        new Dictionary<string, int>(StringComparer.OrdinalIgnoreCase)
        {
            ["Learning"] = 5,
            ["Known"] = 10,
            ["Remembered"] = 10,
            ["Forgotten"] = 5,
            ["Quiz"] = 5,
            ["Spelling"] = 10,
            ["Listening"] = 10
        };
}
