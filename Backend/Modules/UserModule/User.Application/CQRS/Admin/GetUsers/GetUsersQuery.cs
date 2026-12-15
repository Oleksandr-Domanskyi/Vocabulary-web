using MediatR;
using User.Application.Common.Result;
using User.Application.DTO.Requests.Admin;
using User.Application.DTO.Responses.Admin;

namespace User.Application.CQRS.Admin.GetUsers;

public sealed record GetUsersQuery(GetUsersRequest Data) : IRequest<UserResult<PagedUsersResponse>>;
