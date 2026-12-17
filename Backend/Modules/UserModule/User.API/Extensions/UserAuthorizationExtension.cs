using Microsoft.AspNetCore.Authorization;
using Microsoft.Extensions.DependencyInjection;
using User.Core.Constants;

namespace User.API.Extensions;

public static class UserAuthorizationExtension
{
    public const string AnyEmailPolicy = "any-email";

    public static IServiceCollection AddUserAuthorization(this IServiceCollection services)
    {
        services.AddAuthorizationBuilder()
            .SetDefaultPolicy(new AuthorizationPolicyBuilder()
                .RequireAuthenticatedUser()
                .RequireClaim(UserClaims.EmailConfirmed)
                .Build())
            .AddPolicy(AnyEmailPolicy, policy => policy.RequireAuthenticatedUser())
            .AddPolicy(SubscriptionTypes.Pro, policy =>
                policy.RequireAuthenticatedUser()
                    .RequireClaim(
                        UserClaims.Subscription,
                        SubscriptionTypes.Pro,
                        SubscriptionTypes.Business))
            .AddPolicy(SubscriptionTypes.Business, policy =>
                policy.RequireAuthenticatedUser()
                    .RequireClaim(
                        UserClaims.Subscription,
                        SubscriptionTypes.Business))
            .AddPolicy(SubscriptionTypes.Admin, policy =>
                policy.RequireAuthenticatedUser()
                    .RequireRole(UserRoles.Admin));

        return services;
    }
}
