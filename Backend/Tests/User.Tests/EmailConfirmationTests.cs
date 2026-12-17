using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.DependencyInjection;
using User.API.Extensions;
using User.Core.Constants;

namespace User.Tests;

public class EmailConfirmationTests
{
    private static readonly ClaimsPrincipal Guest = new(new ClaimsIdentity());
    private static readonly ClaimsPrincipal Unconfirmed = new(new ClaimsIdentity("token"));
    private static readonly ClaimsPrincipal Confirmed =
        new(new ClaimsIdentity([new Claim(UserClaims.EmailConfirmed, "true")], "token"));

    private readonly IServiceProvider _services = new ServiceCollection()
        .AddLogging()
        .AddUserAuthorization()
        .BuildServiceProvider();

    [Fact]
    public async Task The_application_is_open_only_with_a_confirmed_email()
    {
        var policy = await _services.GetRequiredService<IAuthorizationPolicyProvider>().GetDefaultPolicyAsync();

        Assert.True(await IsAllowed(Confirmed, policy));
        Assert.False(await IsAllowed(Unconfirmed, policy));
        Assert.False(await IsAllowed(Guest, policy));
    }

    [Fact]
    public async Task The_confirmation_is_open_to_any_signed_in_user()
    {
        var policy = await _services.GetRequiredService<IAuthorizationPolicyProvider>()
            .GetPolicyAsync(UserAuthorizationExtension.AnyEmailPolicy);

        Assert.True(await IsAllowed(Unconfirmed, policy!));
        Assert.False(await IsAllowed(Guest, policy!));
    }

    private async Task<bool> IsAllowed(ClaimsPrincipal user, AuthorizationPolicy policy) =>
        (await _services.GetRequiredService<IAuthorizationService>().AuthorizeAsync(user, policy)).Succeeded;
}
