using MediatR;

namespace Vocabulary.Application.CQRS.Query.CheckWord;

public class CheckWordQuery(string word) : IRequest<string>
{
    public string Word { get; set; } = word;
}
