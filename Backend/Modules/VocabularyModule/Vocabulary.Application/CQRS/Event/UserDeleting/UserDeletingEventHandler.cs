using Backend.Shared.Events;
using MediatR;
using Vocabulary.Infrastructure.Pictures;
using Vocabulary.Infrastructure.Repository;

namespace Vocabulary.Application.CQRS.Event.UserDeleting;

public sealed class UserDeletingEventHandler(
    IVocabularyRepository repository,
    IWordProgressRepository progress,
    PictureStorage pictures) : INotificationHandler<UserDeletingEvent>
{
    public async Task Handle(UserDeletingEvent notification, CancellationToken cancellationToken)
    {
        await progress.DeleteByUserAsync(notification.UserId, cancellationToken);
        await repository.DeleteByUserAsync(notification.UserId);

        var usedByCatalog = await repository.GetPictureLinksAsync(PictureStorage.LinkPrefix(notification.UserId));

        await pictures.DeleteAllAsync(notification.UserId, usedByCatalog, cancellationToken);
    }
}
