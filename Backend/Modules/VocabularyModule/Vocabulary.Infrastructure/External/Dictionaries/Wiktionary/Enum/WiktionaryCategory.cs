using System.Text.Json.Serialization;

namespace Vocabulary.Infrastructure.External.Dictionaries.Wiktionary.Enum;

[JsonConverter(typeof(JsonStringEnumConverter<WiktionaryCategory>))]
public enum WiktionaryCategory
{
    [JsonStringEnumMemberName("Category:English lemmas")]
    Lemma,

    [JsonStringEnumMemberName("Category:English non-lemma forms")]
    WordForm,

    [JsonStringEnumMemberName("Category:English misspellings")]
    Misspelling,

    [JsonStringEnumMemberName("Category:English proper nouns")]
    ProperNoun,

    [JsonStringEnumMemberName("Category:English adjectives")]
    Adjective
}
