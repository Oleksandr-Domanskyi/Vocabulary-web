using Backend.Shared.Errors;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Application.Mappers.Vocabulary.EnumMapper;
using Vocabulary.Core.DTO.Request.Dictionary;
using Vocabulary.Core.Entity.Enum;
using VocabularyDictionary = Vocabulary.Core.Entity.Vocabulary.Dictionary;

namespace Vocabulary.Application.Mappers.Vocabulary;
public static partial class VocabularyRelationsMapper
{
    public static List<VocabularyDictionary> MapListDictionaryRequestToModel(List<DictionaryRequest> requests)
        => requests.ConvertAll(MapDictionaryRequestToModel);

    public static VocabularyDictionary MapDictionaryRequestToModel(DictionaryRequest request) => new()
    {
        Name = request.Name,
        DictionaryUrl = request.DictionaryUrl,
        Language = GenericEnumMapper.DefineType<LanguagesType>(request.Language)
    };

    public static List<VocabularyDictionary> MapUpdateDictionaries(List<VocabularyDictionary> domain, List<DictionaryRequest> requests)
    {
        var existing = domain.ToDictionary(x => x.Id);
        var requestedIds = new HashSet<Guid>();

        foreach (var request in requests)
        {
            if (request.Id is null)
            {
                domain.Add(MapDictionaryRequestToModel(request));
                continue;
            }

            var id = request.Id.Value;

            if (!requestedIds.Add(id))
                throw new VocabularyException(CommonErrors.Duplicated(id));

            if (!existing.TryGetValue(id, out var dictionary))
                throw new VocabularyException(CommonErrors.NotFound("Dictionary", id));

            dictionary.Name = request.Name;
            dictionary.DictionaryUrl = request.DictionaryUrl;
            dictionary.Language = GenericEnumMapper.DefineType<LanguagesType>(request.Language);
        }

        domain.RemoveAll(x => existing.ContainsKey(x.Id) && !requestedIds.Contains(x.Id));

        return domain;
    }
}
