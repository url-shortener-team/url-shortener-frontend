# URL Shortener — Frontend

Одностраничное приложение сервиса сокращения ссылок: создание коротких ссылок, настройка доступа и просмотр статистики переходов.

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

Для работы нужен Bun `>= 1.3.0`.

```bash
bun install
cp .env.example .env
bun dev
```

Приложение запустится на `http://localhost:5173`.

## Переменные окружения

В `.env`:

```env
VITE_API_URL=http://localhost:8080
```

`VITE_API_URL` — базовый адрес бэкенда без завершающего слэша. Файл `.env` не хранится в репозитории, пример лежит в `.env.example`.

## Скрипты

| Команда              | Что делает                           |
| -------------------- | ------------------------------------ |
| `bun dev`            | Запускает dev-сервер Vite            |
| `bun run build`      | Собирает проект и проверяет типы     |
| `bun run preview`    | Открывает production-сборку          |
| `bun run lint`       | Запускает ESLint с автоисправлением  |
| `bun run format`     | Форматирует проект Prettier          |
| `bun run type-check` | Проверяет TypeScript через `vue-tsc` |

## Структура

```text
src/
  api/
    client.ts          # запросы к бэкенду
  assets/
    main.css           # глобальные стили
  components/
    LinkShortenDemo.vue
  pages/
    HomePage.vue
    LinksPage.vue
    AnalyticsPage.vue
    ApiKeysPage.vue
    LoginPage.vue
    RegisterPage.vue
    NotFoundPage.vue
  router/
    index.ts           # маршруты и заголовки страниц
  App.vue
  main.ts
```

## Маршруты

| Адрес                  | Страница         |
| ---------------------- | ---------------- |
| `/`                    | Лендинг          |
| `/login`               | Вход             |
| `/register`            | Регистрация      |
| `/links`               | Ссылки           |
| `/links/:id/analytics` | Аналитика ссылки |
| `/api-keys`            | API Keys         |
| `*`                    | 404              |

## Работа с API

Запросы выполняются через `apiRequest` из `src/api/client.ts`.

Клиент:

- подставляет `VITE_API_URL`;
- отправляет и принимает JSON;
- обрабатывает ответы без тела;
- приводит ошибки к `ApiError` со статусом и данными ответа.

## Соглашения

Коммиты оформляются по Conventional Commits. Перед коммитом Husky запускает Prettier, ESLint и проверку типов. Имя ветки проверяется перед пушем.

Лицензия — MIT.
