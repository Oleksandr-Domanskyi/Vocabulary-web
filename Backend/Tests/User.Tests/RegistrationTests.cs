using User.Application.CQRS.Auth.RegisterUser;
using User.Application.DTO.Requests.Auth;

namespace User.Tests;

public class RegistrationTests
{
    private readonly RegisterUserRequest _user = new("reader", "reader@example.com", "Lantern-42");

    [Fact]
    public void A_correct_user_is_accepted()
    {
        Assert.Empty(Errors(_user));
    }

    [Theory]
    [InlineData("Lan-42")]
    [InlineData("Lantern--")]
    [InlineData("LANTERN-42")]
    [InlineData("lantern-42")]
    [InlineData("Lantern42")]
    public void A_weak_password_is_refused(string password)
    {
        Assert.Contains(nameof(_user.Password), Errors(_user with { Password = password }));
    }

    [Theory]
    [InlineData("")]
    [InlineData("two words")]
    [InlineData("читач")]
    [InlineData("reader\n")]
    public void A_wrong_user_name_is_refused(string userName)
    {
        Assert.Contains(nameof(_user.UserName), Errors(_user with { UserName = userName }));
    }

    [Theory]
    [InlineData("")]
    [InlineData("reader")]
    [InlineData("reader@")]
    public void A_wrong_email_is_refused(string email)
    {
        Assert.Contains(nameof(_user.Email), Errors(_user with { Email = email }));
    }

    private static string[] Errors(RegisterUserRequest user) =>
        [.. new RegisterUserCommandValidator().Validate(new RegisterUserCommand(user)).Errors.Select(x => x.PropertyName)];
}
