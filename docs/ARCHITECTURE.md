# Архитектура frontend

Frontend — одностраничное приложение на Vue 3. Оно работает с Auth Service и Link Service по относительным путям `/api/v1/...`. Redirect Service не вызывается из интерфейса: frontend только отображает и копирует короткие ссылки, которые возвращает Link Service.

## Стек

- Vue 3 и TypeScript;
- Vite;
- Vue Router;
- Pinia;
- TanStack Query;
- Nuxt UI;
- Tailwind CSS.

## Маршруты

| Путь                   | Назначение         |
| ---------------------- | ------------------ |
| `/`                    | Лендинг для гостей |
| `/login`               | Вход               |
| `/register`            | Регистрация        |
| `/auth/callback`       | Вход через GitHub  |
| `/links`               | Главная приложения |
| `/links/:id/analytics` | Аналитика ссылки   |
| `/api-keys`            | API Keys           |
| `*`                    | 404                |

Авторизованный пользователь с `/` перенаправляется на `/links`. Страницы `/login`, `/register` и `/` доступны только гостям. Для защищённых страниц используется общий `AppHeader`.

## Структура

```text
src/
  api/client.ts        # единая обёртка над fetch
  assets/main.css      # Tailwind, Nuxt UI и глобальные стили
  components/          # AppHeader и общие компоненты
  pages/               # страницы приложения
  router/              # маршруты и заголовки
  stores/              # состояние приложения
  App.vue
  main.ts
```

Отдельные слои `features`, `entities` и `widgets` не используются: при текущем объёме приложения они добавляют лишнюю структуру без практической пользы.

## API

Все запросы выполняются через `apiRequest` из `src/api/client.ts`.

- Путь API относительный: `/api/v1/...`.
- `VITE_API_BASE_URL` — необязательный относительный префикс.
- JSON отправляется через поле `json`.
- Ошибки приводятся к `ApiError` со статусом и телом ответа.
- HTTP-ошибки `400`, `401`, `403`, `404`, `409`, `410`, `422`, `429`, `500` и `503` преобразуются в понятные пользователю сообщения на русском.

В dev-режиме Vite проксирует запросы:

| Путь               | Сервис |
| ------------------ | ------ |
| `/api/v1/auth`     | Auth   |
| `/api/v1/api-keys` | Auth   |
| `/api/v1/links`    | Link   |

В production те же пути проксирует Nginx.

## Auth

Auth Service выдаёт Access Token и Refresh Token.

- Access Token хранится только в памяти приложения.
- Refresh Token передаётся в HttpOnly cookie.
- Для изменяющих auth-запросов используются `credentials: 'include'` и заголовок `X-CSRF-Protection: 1`.
- При старте приложения выполняется refresh и запрос `/api/v1/auth/me`.
- При `401` защищённого запроса Access Token обновляется через Refresh Token, после чего исходный запрос повторяется один раз. Параллельные запросы используют один общий refresh; при его ошибке сессия очищается и открывается `/login` с возвратом на исходную страницу. Запросы входа, регистрации и refresh не запускают автообновление.
- GitHub OAuth начинается через `/api/v1/auth/github/login`, после callback приложение возвращается на `/auth/callback` и получает сессию через refresh.

Конкретные URL и параметры cookie задаются конфигурацией Auth Service.

## Состояние

- Pinia хранит состояние пользовательской сессии.
- TanStack Query используется для серверных данных: списка ссылок, аналитики и API Keys.
- Компоненты страниц не должны напрямую работать с `fetch`; сетевой слой находится в `src/api`.

## Docker

Frontend собирается в multi-stage Dockerfile:

- Bun собирает статический бандл;
- Nginx раздаёт `dist`;
- Nginx проксирует `/api/v1/auth`, `/api/v1/api-keys` и `/api/v1/links`;
- upstream-адреса Auth и Link передаются при запуске контейнера.

Адреса backend не попадают в JavaScript-бандл: браузер всегда обращается к текущему origin.

## Связанные сервисы

- **Auth Service** — пользователи, сессии, JWT, GitHub OAuth, API Keys.
- **Link Service** — ссылки, политики доступа, аналитика.
- **Redirect Service** — публичные переходы по коротким ссылкам.

Frontend не проксирует `/internal/` endpoints и не обращается к ним.
