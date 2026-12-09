using MediatR;
using Vocabulary.Core.DTO.Response.Picture;

namespace Vocabulary.Application.CQRS.Command.UploadPicture;

public class UploadPictureCommand(Guid userId, byte[] bytes) : IRequest<PictureResponse>
{
    public Guid UserId { get; set; } = userId;
    public byte[] Bytes { get; set; } = bytes;
}
