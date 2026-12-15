# Правила работы с репозиторием

## Задачи

- Любая работа начинается с issue в этом репозитории.
- Задача должна быть на [доске команды](https://github.com/orgs/url-shortener-team/projects/1/views/1).
- В issue описаны цель, объём работ и критерии готовности.
- Одна ветка и один PR — одна задача.

## Ветки

Рабочие ветки создаются от актуального `main`:

```text
<type>/<kebab-case-name>
```

Допустимые типы:

```text
feat
feature
fix
hotfix
chore
refactor
test
docs
ci
```

Примеры:

```text
feat/link-creation
fix/expired-link
docs/deployment
ci/frontend-pipeline
```

Для `main` действует ruleset `protect-main`: изменения только через PR, обязательные проверки `Lint and typecheck`, `Build` и `Linked issue`, без force-push и удаления ветки. Bypass отсутствует. Это серверная настройка GitHub, отдельного файла в репозитории нет.

## Коммиты

Используются Conventional Commits:

```text
type(scope)!: description
```

- `type` обязателен. Основные типы: `feat`, `fix`, `docs`, `ci`, `refactor`, `test`, `chore`, `perf`, `build`, `style`, `revert`.
- `scope` и `!` необязательны.
- Описание — на английском, в повелительном наклонении, с маленькой буквы, без точки.

Примеры:

```text
feat: add link creation form
fix: handle expired link
docs: update deployment guide
ci: publish frontend image
refactor!: replace session storage
```

Сообщение коммита должно описывать изменение в проекте, а не процесс работы над ним.

## Хуки

Husky запускает проверки автоматически:

- `pre-commit` — Prettier и ESLint для staged-файлов, затем typecheck;
- `commit-msg` — commitlint;
- `pre-push` — проверка имени ветки и запуск тестов (`bun run test`).

Не обходите хуки через `--no-verify`. Если проверка упала, исправьте причину.

## Перед PR

Установите зависимости:

```bash
bun install
```

Проверьте проект:

```bash
bun run format:check
bun run lint:check
bun run typecheck
bun run build
```

## Pull request

- Заголовок PR — Conventional Commits на английском, например `feat: add link creation form`.
- Описание PR — на русском, по шаблону репозитория.
- Свяжите PR с задачей через `Closes #N`, `Fixes #N` или `Resolves #N`.
- Синхронизируйте ветку с актуальным `main` перед проверкой.
- Дождитесь успешных job `Lint and typecheck` и `Build`.
- Не мержьте PR с падающими проверками.
- Reviewers назначаются через `CODEOWNERS`.
- Если изменилось поведение, API, конфигурация или деплой, обновите документацию в том же PR.

## Метки

Для PR используются два типа меток.

Type labels:

- `bug` — исправление ошибки;
- `documentation` — изменения документации;
- `enhancement` — новая функциональность или улучшение.

Release labels:

| Метка        | Когда использовать                                    |
| ------------ | ----------------------------------------------------- |
| `major`      | Несовместимое изменение                               |
| `minor`      | Новая функциональность без несовместимых изменений    |
| `patch`      | Исправление или небольшая безопасная правка           |
| `no-release` | Документация, CI, рефакторинг или служебные изменения |

Без release-метки применяется `patch`.

После merge релизный workflow создаёт тег, GitHub Release и приватный образ в GHCR.

## Документация

- Краткое описание и запуск — в [README](README.md).
- Архитектура — в [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
- Деплой — в [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- Оглавление документации — в [docs/README.md](docs/README.md).

Документация должна описывать текущее поведение. Планы и несогласованные контракты помечаются явно.

## Язык

- Код, комментарии, коммиты и заголовки PR — на английском.
- README, документация, описания PR и тексты интерфейса — на русском.

## Секреты

Не добавляйте в репозиторий пароли, токены, приватные ключи и `.env`.
Для локальной конфигурации используйте `.env` на основе `.env.example`.
