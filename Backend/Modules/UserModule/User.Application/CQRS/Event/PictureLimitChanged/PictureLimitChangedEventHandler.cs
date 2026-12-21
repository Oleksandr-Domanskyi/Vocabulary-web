using Backend.Shared.Events;
using MediatR;
using User.Application.Contracts;

namespace User.Application.CQRS.Event.PictureLimitChanged;

public sealed class PictureLimitChangedEventHandler(ILiveNotifier notifier) : INotificationHandler<PictureLimitChangedEvent>
{
    public Task Handle(PictureLimitChangedEvent notification, CancellationToken cancellationToken) =>
        notifier.PictureLimitChangedAsync(notification.ReachedAt);
}
