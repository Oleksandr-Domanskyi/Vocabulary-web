FROM mcr.microsoft.com/dotnet/sdk:11.0 AS build-backend
WORKDIR /source

COPY Prompts Prompts
COPY Backend Backend
RUN dotnet publish Backend/Backend.API -c Release -o /app -p:UseAppHost=false


FROM node:26-alpine AS build-site
WORKDIR /source/Frontend

COPY Frontend/package.json Frontend/package-lock.json ./
RUN npm ci

COPY Prompts ../Prompts
COPY Frontend ./
RUN npm run build


FROM mcr.microsoft.com/dotnet/aspnet:11.0 AS backend
WORKDIR /app

RUN mkdir -p /data/logs && chown -R $APP_UID /data
ENV Logs__Path=/data/logs
ENV Dictionaries__WiktionaryUrl="https://en.wiktionary.org/w/api.php?action=query&format=json&formatversion=2&prop=categories&cllimit=max&clcategories=Category:English lemmas|Category:English non-lemma forms|Category:English misspellings|Category:English proper nouns|Category:English adjectives&titles="
ENV Dictionaries__FreeDictionaryUrl=https://api.dictionaryapi.dev/api/v2/entries/en/
ENV Google__SignInUrl=https://accounts.google.com/o/oauth2/v2/auth
ENV Google__TokenUrl=https://oauth2.googleapis.com/token
ENV Google__ProfileUrl=https://openidconnect.googleapis.com/v1/userinfo

COPY --from=build-backend /app .

USER $APP_UID
EXPOSE 8080

ENTRYPOINT ["dotnet", "Backend.API.dll"]


FROM caddy:2-alpine AS site

ENV BACKEND=backend:8080 CLIENT_IP={remote_host}

COPY Frontend/Caddyfile /etc/caddy/Caddyfile
COPY --from=build-site /source/Frontend/dist /srv


FROM backend AS render

ENV XDG_CONFIG_HOME=/tmp XDG_DATA_HOME=/tmp

COPY --from=site /usr/bin/caddy /usr/bin/caddy
COPY --from=site /etc/caddy/Caddyfile /etc/caddy/Caddyfile
COPY --from=site /srv /srv
COPY render.sh .

ENTRYPOINT ["bash", "render.sh"]
