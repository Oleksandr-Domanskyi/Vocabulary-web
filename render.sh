export Jwt__Issuer="$RENDER_EXTERNAL_URL"
export Jwt__Audience="$RENDER_EXTERNAL_URL"
export Cors__AllowedOrigins__0="$RENDER_EXTERNAL_URL"
export ASPNETCORE_FORWARDEDHEADERS_ENABLED=true
export MigrateOnStart=true

dotnet Backend.API.dll &

SITE_URL=":$PORT" BACKEND=127.0.0.1:8080 CLIENT_IP="{header.CF-Connecting-IP}" \
	caddy run --config /etc/caddy/Caddyfile --adapter caddyfile &

trap 'kill $(jobs -p)' TERM INT
wait -n
kill $(jobs -p)
wait
exit 1
