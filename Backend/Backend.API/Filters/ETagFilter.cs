using System.Security.Cryptography;
using System.Text.Json;
using Microsoft.AspNetCore.Http.Json;
using Microsoft.Extensions.Options;
using Microsoft.Net.Http.Headers;

namespace Backend.API.Filters;

public sealed class ETagFilter(IOptions<JsonOptions> jsonOptions) : IEndpointFilter
{
    private const string Revalidate = "private, no-cache";
    private const string JsonContentType = "application/json; charset=utf-8";

    private readonly JsonSerializerOptions _json = jsonOptions.Value.SerializerOptions;

    public async ValueTask<object?> InvokeAsync(EndpointFilterInvocationContext context, EndpointFilterDelegate next)
    {
        var result = await next(context);
        var request = context.HttpContext.Request;

        if (!HttpMethods.IsGet(request.Method) ||
            result is not IStatusCodeHttpResult { StatusCode: StatusCodes.Status200OK } ||
            result is not IValueHttpResult { Value: { } value })
            return result;

        var body = JsonSerializer.SerializeToUtf8Bytes(value, value.GetType(), _json);
        var tag = new EntityTagHeaderValue($"\"{Convert.ToHexString(SHA256.HashData(body))}\"");
        var headers = context.HttpContext.Response.GetTypedHeaders();

        headers.ETag = tag;
        context.HttpContext.Response.Headers.CacheControl = Revalidate;

        var unchanged = request.GetTypedHeaders().IfNoneMatch.Any(known => known.Compare(tag, useStrongComparison: false));

        return unchanged
            ? Results.StatusCode(StatusCodes.Status304NotModified)
            : Results.Bytes(body, JsonContentType);
    }
}
