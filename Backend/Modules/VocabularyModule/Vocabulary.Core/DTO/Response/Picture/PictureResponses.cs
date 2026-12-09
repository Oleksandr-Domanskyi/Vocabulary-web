namespace Vocabulary.Core.DTO.Response.Picture;

public sealed record PictureResponse(string Url);

public sealed record SceneResponse(string Scene);

/// <summary>Painter: who drew it; only a picture of Pollinations has a logo strip for the site to cut.</summary>
public sealed record PaintingResponse(byte[] Bytes, string ContentType, string Painter);
