using MediatR;
using Vocabulary.Core.DTO.Response.Picture;

namespace Vocabulary.Application.CQRS.Query.GetPainting;

public class GetPaintingQuery(string prompt, int seed) : IRequest<PaintingResponse>
{
    public string Prompt { get; set; } = prompt;
    public int Seed { get; set; } = seed;
}
