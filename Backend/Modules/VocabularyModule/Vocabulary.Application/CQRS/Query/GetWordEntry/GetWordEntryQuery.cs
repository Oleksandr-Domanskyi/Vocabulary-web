using MediatR;
using Vocabulary.Core.DTO.Request.Text;
using Vocabulary.Core.DTO.Response.Text;

namespace Vocabulary.Application.CQRS.Query.GetWordEntry;

public class GetWordEntryQuery(WordEntryRequest request) : IRequest<WordEntryResponse>
{
    public WordEntryRequest Entry { get; set; } = request;
}
