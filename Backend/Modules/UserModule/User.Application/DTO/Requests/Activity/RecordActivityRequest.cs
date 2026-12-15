namespace User.Application.DTO.Requests.Activity;

public sealed record RecordActivityRequest(string Action, DateOnly? Date = null);
