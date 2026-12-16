FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build
WORKDIR /source

COPY Prompts Prompts
COPY Backend Backend

RUN --mount=type=cache,target=/root/.nuget/packages \
    dotnet publish Backend/Backend.API -c Release -o /app -p:UseAppHost=false

FROM mcr.microsoft.com/dotnet/aspnet:11.0
WORKDIR /app

RUN mkdir -p /data/pictures /data/logs && chown -R $APP_UID /data

ENV Pictures__Path=/data/pictures \
    Logs__Path=/data/logs

COPY --from=build /app .

USER $APP_UID
EXPOSE 8080

ENTRYPOINT ["dotnet", "Backend.API.dll"]
