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

- `src/main.tsx` монтирует `App.tsx`. В нём находятся компоновка, мобильная панель и независимые состояния загрузки и ошибок.
- `src/api.ts` содержит типы, HTTP-запросы и проверку ответов. Компоненты получают данные через `src/useHistory.ts`. При смене фильтра или страницы хук отменяет предыдущий запрос.
- `src/Sidebar.tsx` показывает диалоги в порядке API. `src/History.tsx` выводит сообщения, локальное время и пагинацию. Стили находятся в `src/styles.css`, значки в `src/Icon.tsx`.
- `src/App.test.tsx` проверяет работу экрана с ответами по [контракту API бэкенда](https://github.com/aaxsti/it-incubator-02-homework-tg-bot/blob/week4/docs/api/admin-api.md). При соседних репозиториях доступна [локальная копия](../it-incubator-02-homework-tg-bot/docs/api/admin-api.md).
- [Требования и критерии приёмки](docs/specs/admin-chat-history.md). В URL сохраняется только фильтр `?chat_id=123`. Номер страницы хранится в памяти. Обновление заново запрашивает обе панели с первой страницы текущего фильтра.

## Render Static Site

Подключите репозиторий фронтенда, выберите ветку `week4`. Задайте команду сборки `pnpm build` и каталог публикации `dist`.
Перед сборкой задайте в Render публичную переменную `VITE_API_BASE_URL` со значением `https://<project-ref>.supabase.co/functions/v1`. В репозитории есть пустой шаблон `.env.example`. После смены адреса пересоберите сайт. Значения VITE_ видны в браузере.

Откройте адрес сайта, проверьте ответы `get-dialogs` и `get-messages` в Network, отсутствие ошибок в консоли и перезагрузку ссылки с `chat_id`.
