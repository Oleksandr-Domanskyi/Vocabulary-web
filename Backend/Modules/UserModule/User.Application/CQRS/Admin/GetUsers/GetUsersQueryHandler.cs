using MediatR;
using User.Application.Common.Result;
using User.Application.Contracts;
using User.Application.DTO.Responses.Admin;

namespace User.Application.CQRS.Admin.GetUsers;

public sealed class GetUsersQueryHandler(IUserAccountService service) : IRequestHandler<GetUsersQuery, UserResult<PagedUsersResponse>>
{
    public async Task<UserResult<PagedUsersResponse>> Handle(GetUsersQuery request, CancellationToken cancellationToken)
    {
        var (searchTerm, page, pageSize) = request.Data;
        var (users, totalCount) = await service.SearchAsync(searchTerm?.Trim(), page, pageSize, cancellationToken);

        var items = users.Select(user => new AdminUserResponse(
            user.Id,
            user.UserName!,
            user.Email!,
            user.EmailConfirmed,
            user.LockoutEnabled,
            user.LockoutEnd));

        return UserResult<PagedUsersResponse>.Ok(new PagedUsersResponse([.. items], page, pageSize, totalCount));
    }
}
