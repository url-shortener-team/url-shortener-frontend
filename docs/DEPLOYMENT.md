# Деплой frontend

Frontend поставляется как Docker-образ с Nginx. В образ не входят адреса backend-сервисов: они передаются при запуске контейнера.

## Сборка образа

```bash
docker build -t url-shortener-frontend:local .
```

## Запуск

Frontend должен находиться в одной Docker-сети с Auth и Link:

```bash
docker run -d \
  --name frontend \
  --network url-shortener \
  -p 8080:80 \
  -e AUTH_UPSTREAM=http://auth:8000 \
  -e LINK_UPSTREAM=http://link:8000 \
  url-shortener-frontend:local
```

Nginx внутри контейнера:

- отдаёт SPA и делает fallback на `index.html`;
- проксирует `/api/v1/auth` в Auth;
- проксирует `/api/v1/api-keys` в Auth;
- проксирует `/api/v1/links` в Link.

Для локальной демонстрации браузер открывает:

```text
http://localhost:8080
```

## Backend-сервисы

Для полного локального стека нужны:

- Auth Service;
- Link Service;
- Redirect Service;
- PostgreSQL;
- Redis;
- RabbitMQ.

Сервисы должны быть доступны по именам в общей Docker-сети. Redirect Service публикует короткие ссылки отдельно, например:

```text
http://localhost:8081/<short_code>
```

Адрес Redirect передаётся Link Service в `LINK_PUBLIC_BASE_URL`.

## Переменные Auth для локальной демонстрации

При открытии frontend на `http://localhost:8080` Auth должен разрешать этот origin. Для одновременной работы с Vite на `http://localhost:5173` добавьте оба origin:

```env
AUTH_ALLOWED_ORIGINS=["http://localhost:8080", "http://localhost:5173"]
AUTH_COOKIE_SECURE=false
AUTH_COOKIE_SAMESITE=lax
```

В рабочем окружении оставляйте только реально используемые origins.

Для GitHub OAuth callback URL должен указывать на публичный адрес Auth. Для frontend-контейнера на `8080`:

```env
GITHUB_REDIRECT_URI=http://localhost:8080/api/v1/auth/github/callback
GITHUB_FRONTEND_REDIRECT_URI=http://localhost:8080/auth/callback
GITHUB_COOKIE_SECURE=false
```

Для Vite dev-сервера на `5173` callback Auth идёт напрямую в контейнер, а возврат — на dev-сервер:

```env
GITHUB_REDIRECT_URI=http://localhost:8000/api/v1/auth/github/callback
GITHUB_FRONTEND_REDIRECT_URI=http://localhost:5173/auth/callback
GITHUB_COOKIE_SECURE=false
```

Callback URL в GitHub OAuth App должен совпадать с `GITHUB_REDIRECT_URI`. Конкретные значения зависят от выбранного домена и способа запуска.

## GHCR

Образы хранятся в приватном GitHub Container Registry. Для загрузки нужен токен с доступом к пакетам:

```bash
docker login ghcr.io
docker pull ghcr.io/url-shortener-team/url-shortener-frontend:<version>
```

Для запуска образа на сервере нужен доступ к пакету и авторизация в GHCR. Публичного доступа к образам нет.

## Релизы

После merge PR в `main` release workflow:

1. выбирает версию по метке PR;
2. создаёт тег;
3. создаёт GitHub Release;
4. собирает multi-arch образ;
5. публикует образ в GHCR с тегами `latest`, версия и короткий SHA.

Метки:

- `major`;
- `minor`;
- `patch`;
- `no-release`.

Без метки применяется `patch`.

## Локальная разработка

Для разработки frontend запускается через Vite:

```bash
bun install
bun dev
```

Vite доступен на `http://localhost:5173` и проксирует API в Auth и Link. В этом режиме frontend-образ не используется. Для входа через браузер Auth должен разрешать `http://localhost:5173` в `AUTH_ALLOWED_ORIGINS`.
