using MediatR;

namespace Backend.Shared.Events;

public sealed record PictureLimitChangedEvent(DateTimeOffset? ReachedAt) : INotification;
