FROM node:26-alpine AS build
WORKDIR /source/Frontend

COPY Frontend/package.json Frontend/package-lock.json ./
RUN npm ci

COPY Prompts ../Prompts
COPY Frontend ./
RUN npm run build

FROM caddy:2-alpine

COPY Frontend/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /source/Frontend/dist /srv
