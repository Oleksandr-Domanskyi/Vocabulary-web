using Backend.Shared.Errors;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Core.DTO.Request.Example;
using Vocabulary.Core.Entity.Vocabulary;

namespace Vocabulary.Application.Mappers.Vocabulary;

public static partial class VocabularyRelationsMapper
{
    public static List<Example> MapListExamplesRequestToModel(List<ExampleRequest> requests)
        => [.. requests.Select(MapExampleRequestToModel)];

    public static Example MapExampleRequestToModel(ExampleRequest request, int position)
        => new()
        {
            Sentences = request.Sentence,
            Position = position
        };
    public static List<Example> MapUpdateExamples(List<Example> domain, List<ExampleRequest> requests)
    {
        var existing = domain.ToDictionary(x => x.Id);
        var requestedIds = new HashSet<Guid>();

        foreach (var (position, request) in requests.Index())
        {
            if (request.Id is null)
            {
                domain.Add(MapExampleRequestToModel(request, position));
                continue;
            }

            var id = request.Id.Value;

            if (!requestedIds.Add(id))
                throw new VocabularyException(CommonErrors.Duplicated(id));

            if (!existing.TryGetValue(id, out var example))
                throw new VocabularyException(CommonErrors.NotFound("Example", id));

            example.Sentences = request.Sentence;
            example.Position = position;
        }

        domain.RemoveAll(x => existing.ContainsKey(x.Id) && !requestedIds.Contains(x.Id));

        return domain;
    }
}
