using MediatR;
using Vocabulary.Application.Common.Errors;
using Vocabulary.Application.Common.Exeptions;
using Vocabulary.Core.DTO.Response.Picture;
using Vocabulary.Infrastructure.Pictures;

namespace Vocabulary.Application.CQRS.Command.UploadPicture;

// The first bytes decide, not the content type: only pictures are kept.
public class UploadPictureCommandHandler(PictureStorage storage) : IRequestHandler<UploadPictureCommand, PictureResponse>
{
    private readonly PictureStorage _storage = storage;

    public async Task<PictureResponse> Handle(UploadPictureCommand request, CancellationToken cancellationToken)
    {
        if (request.Bytes.Length > PictureStorage.MaxBytes)
            throw new VocabularyException(VocabularyApplicationErrors.PictureTooLarge(PictureStorage.MaxBytes));

        var extension = PictureStorage.ExtensionOf(request.Bytes)
                        ?? throw new VocabularyException(VocabularyApplicationErrors.NotAPicture);

        return new PictureResponse(await _storage.SaveAsync(request.UserId, request.Bytes, extension, cancellationToken));
    }
}
