using MediatR;
using Vocabulary.Core.DTO.Request.Text;
using Vocabulary.Core.DTO.Response.Text;

namespace Vocabulary.Application.CQRS.Query.TranslateText;

public class TranslateTextQuery(TranslationTextRequest request) : IRequest<TranslationTextResponse>
{
    public TranslationTextRequest Text { get; set; } = request;
}
