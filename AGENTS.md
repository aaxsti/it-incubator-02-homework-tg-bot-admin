# Админка истории Telegram-бота

React 19, Vite 7, TypeScript со строгой проверкой типов, Tailwind CSS 4 и daisyUI 5.
Используйте pnpm из поля `packageManager` и Node.js 22.12+.

## Запуск и проверка

- `pnpm install --frozen-lockfile` устанавливает зависимости.
- Перед первым запуском скопируйте `.env.example` в `.env.local` и задайте `VITE_API_BASE_URL`. Для локального Supabase возьмите адрес Functions из вывода `supabase status` в соседнем проекте. Git игнорирует `.env.local`.
- `pnpm dev` запускает Vite. Обе Edge Functions должны быть запущены в соседнем проекте. После изменения `.env.local` перезапустите Vite.
- `pnpm test` запускает Vitest и Testing Library в jsdom.
- `pnpm build` проверяет типы приложения и тестов, затем собирает сайт в `dist`.
- `pnpm preview` показывает последнюю сборку. Чтобы проверить её локально, перед сборкой укажите локальный адрес API в `.env.local`.

## Код

Используйте `kebab-case` для имён файлов, например `use-history.ts` и `app.tsx`.

- `src/main.tsx` монтирует `app.tsx`. В нём находятся компоновка, мобильная панель и независимые состояния загрузки и ошибок.
- `src/api.ts` содержит типы, HTTP-запросы и проверку ответов. Компоненты получают данные через `src/use-history.ts`. При смене фильтра или страницы хук отменяет предыдущий запрос.
- `src/sidebar.tsx` показывает диалоги в порядке API. `src/history.tsx` выводит сообщения, локальное время и пагинацию. Стили находятся в `src/styles.css`, значки в `src/icon.tsx`.
- `src/app.test.tsx` проверяет работу экрана с ответами по [контракту API бэкенда](https://github.com/aaxsti/it-incubator-02-homework-tg-bot/blob/week4/docs/api/admin-api.md). При соседних репозиториях доступна [локальная копия](../it-incubator-02-homework-tg-bot/docs/api/admin-api.md).
- [Требования и критерии приёмки](docs/specs/admin-chat-history.md). В URL сохраняется только фильтр `?chat_id=123`. Номер страницы хранится в памяти. Обновление заново запрашивает обе панели с первой страницы текущего фильтра.

## Render Static Site

Конфигурация сайта хранится в [render.yaml](render.yaml). После подключения Blueprint push в `week4` запускает сборку, если изменились исходники в `src`, файлы в `public`, `index.html`, зависимости или настройки сборки из `buildFilter.paths`. Изменения только в документации или тестах пропускаются. Если вместе с ними меняется код приложения, Render собирает сайт и публикует `dist` после успешной сборки.

Изменения самого `render.yaml` Render обрабатывает независимо от фильтров при синхронизации Blueprint.

1. Отправьте `render.yaml` в ветку `week4`. В Render Dashboard выберите **New → Blueprint**, подключите репозиторий фронтенда и выберите `week4`. Оставьте путь `render.yaml` и включите Auto Sync.
2. В списке изменений выберите существующий Static Site `telegram-history-admin`. Если Render предлагает создать копию с суффиксом, проверьте рабочее пространство и привязку существующего сайта перед применением.
3. Проверьте значение `VITE_API_BASE_URL` в Render. Если Render запросит адрес, укажите `https://<project-ref>.supabase.co/functions/v1`. Нажмите **Deploy Blueprint**.

Адрес API хранится в Render (`sync: false`). После его смены пересоберите сайт. Значения `VITE_` видны в браузере.

Откройте [админку на Render](https://telegram-history-admin.onrender.com/), проверьте ответы `get-dialogs` и `get-messages` в Network, отсутствие ошибок в консоли и перезагрузку ссылки с `chat_id`.
