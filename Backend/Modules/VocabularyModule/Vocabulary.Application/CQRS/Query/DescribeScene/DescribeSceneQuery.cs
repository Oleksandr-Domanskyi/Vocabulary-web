using MediatR;
using Vocabulary.Core.DTO.Request.Picture;
using Vocabulary.Core.DTO.Response.Picture;

namespace Vocabulary.Application.CQRS.Query.DescribeScene;

public class DescribeSceneQuery(SceneRequest request) : IRequest<SceneResponse>
{
    public SceneRequest Scene { get; set; } = request;
}
