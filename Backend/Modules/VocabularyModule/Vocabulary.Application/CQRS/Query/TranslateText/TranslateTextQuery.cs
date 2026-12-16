using MediatR;
using Vocabulary.Core.DTO.Request.Text;
using Vocabulary.Core.DTO.Response.Text;

namespace Vocabulary.Application.CQRS.Query.TranslateText;

public class TranslateTextQuery(TranslationRequest request) : IRequest<TranslationTextResponse>
{
    public TranslationRequest Text { get; set; } = request;
}
