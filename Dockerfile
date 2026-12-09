FROM oven/bun:1.3.11-alpine AS build

WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

COPY . .
RUN bun run build


FROM nginx:alpine AS runtime

ENV AUTH_UPSTREAM=http://auth:8000 \
    LINK_UPSTREAM=http://link:8000

COPY --from=build /app/dist /usr/share/nginx/html
COPY docker/nginx/default.conf.template /etc/nginx/templates/default.conf.template

EXPOSE 80
