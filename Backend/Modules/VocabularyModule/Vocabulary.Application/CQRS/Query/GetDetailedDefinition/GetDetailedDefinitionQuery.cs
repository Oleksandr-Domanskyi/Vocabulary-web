using MediatR;
using Vocabulary.Core.DTO.Request.Text;
using Vocabulary.Core.DTO.Response.Text;

namespace Vocabulary.Application.CQRS.Query.GetDetailedDefinition;

public class GetDetailedDefinitionQuery(DefinitionRequest request) : IRequest<DefinitionResponse>
{
    public DefinitionRequest Definition { get; set; } = request;
}
