# URL Shortener — Frontend

Фронтенд учебного сервиса сокращения ссылок. Приложение работает с API через относительные
запросы `/api/v1/...`, поэтому не зависит от CORS и может обслуживаться за Nginx вместе с
backend-сервисами.

## Стек

- Vue 3 + TypeScript
- Vite
- Bun
- Nuxt UI
- Tailwind CSS
- Vue Router
- Pinia
- TanStack Query
- MSW — будет подключён для локальной разработки в отдельной задаче

## Требования

- Bun `>= 1.3`
- Node.js `^22.18.0 || >=24.12.0` — нужен для работы части инструментов

## Быстрый старт

```bash
bun install
```

Создайте локальный файл окружения:

```powershell
Copy-Item .env.example .env
```

```bash
# macOS / Linux
cp .env.example .env
```

Запустите dev-сервер:

```bash
bun dev
```

Приложение будет доступно по адресу `http://localhost:5173`.

## Переменные окружения

| Переменная               | Назначение                                                                         |
| ------------------------ | ---------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL`      | Необязательный относительный префикс API. Обычно пустой. Абсолютные URL запрещены. |
| `VITE_REDIRECT_BASE_URL` | Публичный адрес редирект-сервиса, например `https://s.example.com`.                |
| `VITE_USE_MOCKS`         | Включает MSW в development. Сейчас зарезервировано до подключения моков.           |
| `AUTH_PROXY_TARGET`      | Адрес Auth-сервиса для Vite dev proxy. Не попадает в клиентский бандл.             |
| `LINK_PROXY_TARGET`      | Адрес Link-сервиса для Vite dev proxy. Не попадает в клиентский бандл.             |

Порты backend-сервисов пока не зафиксированы. Значения по умолчанию в `vite.config.ts` —
`http://localhost:8000` для Auth и `http://localhost:8001` для Link; их нужно уточнить у
команд Auth и Link.

## Скрипты

| Команда                | Что делает                                                 |
| ---------------------- | ---------------------------------------------------------- |
| `bun dev`              | Запускает Vite dev-сервер.                                 |
| `bun run build`        | Собирает production-бандл, затем запускает проверку типов. |
| `bun run preview`      | Предпросмотр production-сборки.                            |
| `bun run type-check`   | Проверка типов через `vue-tsc`.                            |
| `bun run typecheck`    | Алиас для `type-check`.                                    |
| `bun run lint`         | Запускает ESLint с автоисправлениями.                      |
| `bun run format`       | Форматирует проект Prettier.                               |
| `bun run format:check` | Проверяет форматирование без изменений.                    |

`bun run build` сначала запускает Vite, потому что Nuxt UI генерирует `auto-imports.d.ts` и
`components.d.ts`. Только после этого имеет смысл запускать `vue-tsc`.

## Структура проекта

```text
src/
  app/           # настройка QueryClient и общие app-компоненты
  assets/        # глобальные стили Tailwind CSS и Nuxt UI
  components/    # переиспользуемые компоненты
  pages/         # страницы приложения
  router/        # маршруты Vue Router
  shared/
    api/         # fetch-клиент, ошибки, работа с токеном
    auth/        # хранение access token
    config/      # чтение переменных окружения
  stores/        # Pinia-сторы
  App.vue
  main.ts
```

## API и proxy

Клиент обращается к относительным путям:

| Путь                  | Сервис |
| --------------------- | ------ |
| `/api/v1/auth/...`    | Auth   |
| `/api/v1/api-keys...` | Auth   |
| `/api/v1/links...`    | Link   |

Redirect-сервис не проксируется через frontend. Nginx и Docker будут настроены в отдельной
задаче.

В development те же пути проксируются через Vite на адреса из `AUTH_PROXY_TARGET` и
`LINK_PROXY_TARGET`.

## Соглашения

- UI только на русском языке.
- Ветки: `<type>/<short-description>`, например `feat/init-frontend`.
- Коммиты: Conventional Commits.
- Прямые пуши в `main` не делаются: изменения идут через PR.
- Husky проверяет имя ветки, форматирование, сообщение коммита и запускает полный typecheck.
- Секреты и локальные значения хранятся в `.env`, который не коммитится.

## Текущий объём

В этой задаче настроен каркас приложения: Vue 3, Vite, Nuxt UI, Tailwind CSS, роутер,
Pinia, TanStack Query, API-клиент, базовый layout и страницы-заглушки.

Следующие задачи: MSW-моки, авторизация и GitHub OAuth, список и создание ссылок,
аналитика, API Keys, CI/Docker/Nginx и документация репозитория. Тесты пока не настроены.

## Лицензия

MIT. См. [LICENSE](./LICENSE).
