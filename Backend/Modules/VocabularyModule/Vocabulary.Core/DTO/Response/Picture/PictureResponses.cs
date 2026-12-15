namespace Vocabulary.Core.DTO.Response.Picture;

public sealed record PictureResponse(string Url);

public sealed record SceneResponse(string Scene);

public sealed record PaintingResponse(byte[] Bytes, string ContentType, string Painter);
