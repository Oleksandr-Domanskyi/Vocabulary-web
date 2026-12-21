namespace User.Application.Contracts;

public interface ILiveNotifier
{
    DateTimeOffset? PictureLimitReachedAt { get; }

    Task TicketChangedAsync(Guid ticketId, Guid authorId);

    Task PictureLimitChangedAsync(DateTimeOffset? reachedAt);
}
