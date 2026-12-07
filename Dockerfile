# Build the existing production bundle using the same Node major as CI.
FROM node:22-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev
COPY . .
RUN npm run build

# Serve only the compiled static files. No Node dev server or database in production.
FROM caddy:2-alpine
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/dist/ /srv/
RUN test -s /srv/index.html && caddy validate --config /etc/caddy/Caddyfile --adapter caddyfile
EXPOSE 8080
