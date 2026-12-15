# URL Shortener — Frontend

Одностраничное приложение сервиса сокращения ссылок: создание и редактирование коротких ссылок, настройка доступа и просмотр статистики переходов.

Документация проекта: [оглавление](docs/README.md), [архитектура](docs/ARCHITECTURE.md), [деплой](docs/DEPLOYMENT.md), [правила участия](CONTRIBUTING.md), [доска задач](https://github.com/orgs/url-shortener-team/projects/1/views/1).

## Стек

- Vue 3
- TypeScript
- Vite
- Bun
- Vue Router
- Pinia
- TanStack Query
- Nuxt UI
- Tailwind CSS

## Запуск

Для работы нужен Bun `>= 1.3.0`. Проект использует только Bun; npm, yarn и pnpm не применяются.

```bash
bun install
cp .env.example .env
bun dev
```

Приложение запустится на `http://localhost:5173`.

## Переменные окружения

В `.env`:

```env
VITE_API_BASE_URL=
AUTH_PROXY_TARGET=http://localhost:8000
LINK_PROXY_TARGET=http://localhost:8001
```

`VITE_API_BASE_URL` — необязательный относительный префикс для API. Оставьте пустым, чтобы запросы шли на `/api/v1/...` через текущий origin.

`AUTH_PROXY_TARGET` и `LINK_PROXY_TARGET` используются только dev-сервером Vite для проксирования запросов к Auth и Link. В клиентский бандл они не попадают.

Файл `.env` не хранится в репозитории, пример лежит в `.env.example`.

## Скрипты

| Команда                | Что делает                           |
| ---------------------- | ------------------------------------ |
| `bun dev`              | Запускает dev-сервер Vite            |
| `bun run build`        | Собирает проект и проверяет типы     |
| `bun run preview`      | Открывает production-сборку          |
| `bun run lint`         | Запускает ESLint с автоисправлением  |
| `bun run lint:check`   | Проверяет ESLint без изменений       |
| `bun run format`       | Форматирует проект Prettier          |
| `bun run format:check` | Проверяет форматирование             |
| `bun run type-check`   | Проверяет TypeScript через `vue-tsc` |
| `bun run test`         | Запускает unit-тесты Vitest          |
| `bun run test:watch`   | Запускает тесты в watch-режиме       |

## Структура

```text
src/
  api/
    client.ts          # запросы к бэкенду
  assets/
    main.css           # глобальные стили
  components/
    AppHeader.vue
    LinkShortenDemo.vue
  pages/
    HomePage.vue
    LinksPage.vue
    AnalyticsPage.vue
    ApiKeysPage.vue
    AuthCallbackPage.vue
    LoginPage.vue
    RegisterPage.vue
    NotFoundPage.vue
  router/
    index.ts           # маршруты и заголовки страниц
  stores/
    auth.ts            # сессия пользователя
  utils/
    analytics.ts       # форматирование, график и CSV аналитики
    apiKeys.ts         # валидация формы API-ключа
    authForms.ts       # валидация входа/регистрации и redirect
    chart.ts           # расчёты графика и скроллбара
    createLink.ts      # валидация и payload формы создания ссылки
    editLink.ts        # валидация и payload формы редактирования ссылки
    format.ts          # форматирование дат
    links.ts           # отображение переходов ссылки
  App.vue
  main.ts
```

Тесты лежат рядом с кодом в `__tests__` и запускаются через `bun run test`.

## Маршруты

| Адрес                  | Страница           |
| ---------------------- | ------------------ |
| `/`                    | Лендинг для гостей |
| `/login`               | Вход               |
| `/register`            | Регистрация        |
| `/auth/callback`       | Вход через GitHub  |
| `/links`               | Главная приложения |
| `/links/:id/analytics` | Аналитика ссылки   |
| `/api-keys`            | API Keys           |
| `*`                    | 404                |

## Работа с API

Запросы выполняются через `apiRequest` из `src/api/client.ts` по относительным путям `/api/v1/...`.

Клиент:

- использует `VITE_API_BASE_URL` как необязательный относительный префикс;
- отправляет и принимает JSON;
- обрабатывает ответы без тела;
- приводит ошибки к `ApiError` со статусом и данными ответа;
- при `401` защищённого запроса обновляет Access Token через Refresh Token и один раз повторяет запрос;
- показывает понятные русские сообщения для HTTP-статусов `400`, `401`, `403`, `404`, `409`, `410`, `422`, `429`, `500` и `503`.

В dev-режиме Vite проксирует запросы:

| Путь               | Сервис |
| ------------------ | ------ |
| `/api/v1/auth`     | Auth   |
| `/api/v1/api-keys` | Auth   |
| `/api/v1/links`    | Link   |

В production те же пути проксирует Nginx.

## Соглашения

Проект использует Conventional Commits и отдельные ветки для изменений. Перед коммитом Husky запускает Prettier, ESLint и проверку типов, а имя ветки проверяется перед пушем. Подробные правила — в [CONTRIBUTING.md](CONTRIBUTING.md).

## Docker

Frontend собирается в Docker-образ с Nginx. Сборка, параметры запуска, приватный GHCR и локальная демонстрация описаны в [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).

Лицензия — MIT.
