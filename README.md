# Netfox — онлайн-кинотеатр

**Демо:** https://shinilornekora.github.io/netfox-front/ (бэкенд эмулируется в браузере, входы: `anna@example.com` / `password123`, `max@example.com` / `password123`, `admin@plenka.local` / `admin12345`)

Онлайн-кинотеатр с двумя ролями: **зритель** и **администратор**. В репозитории всё приложение: SPA (корень) и бэкенд — микросервисы на Go в `backend/` (gateway, identity, catalog, billing, playback; перенесены из [Плёнки](https://github.com/shinilornekora/plenka)). Фронт ходит только в `gateway` по `/api`.

## Запуск одной командой

Нужен только [Docker](https://www.docker.com/products/docker-desktop/) (Docker Desktop на Windows и macOS). Из корня репозитория:

```bash
docker compose up -d --build
```

Через 3–6 минут при первом запуске (потом — секунды) откройте **http://localhost:8080**. Команда собирает и поднимает PostgreSQL, Kafka, пять сервисов бэкенда, фронтенд (nginx) и сама наполняет каталог: 16 фильмов и сериалов немого кино.

На Windows то же самое — двойной клик по **`start.bat`**: он проверит Docker, поднимет всё, дождётся каталога и откроет сайт. На Linux и macOS — `./start.sh`. Остановить: `stop.bat` или `docker compose down`; стереть данные и начать заново: `reset.bat` или `docker compose down -v`.

| Кто           | Вход                                                                                  |
| ------------- | ------------------------------------------------------------------------------------- |
| Администратор | `admin@plenka.local` / `admin12345`                                                   |
| Зритель       | зарегистрируйтесь на сайте (пароль от 10 символов, буквы и цифры)                     |
| Оплата        | `4242 4242 4242 4242` — успешно; остальные тестовые карты есть кнопками в окне оплаты |

Вместо фильмов плеер показывает 60-секундный ролик `deploy/media/sample.mp4`. Сами фильмы (около 12 ГБ, archive.org) скачивает `scripts/download_films.bat` — каждый становится доступен сразу после загрузки.

**Стек:** TypeScript · React 18 · Redux Toolkit (+ react-redux) · React Router (data router) · webpack (основной сборщик) и Vite (второй конфиг) · Vitest · Testing Library · MSW. Стиль — неоморфизм на чистом CSS без UI-библиотек, тёмная тема по системной настройке, боковое меню с адаптивом. Стек, стиль и критерии приёмки взяты из фронтенда турфирмы [TourFlow](https://github.com/shinilornekora/tourflow-front).

## Возможности по ролям

| Роль          | Что доступно                                                                                                                                                                                                                                                                                                                                                            |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Гость         | Каталог с поиском, фильтрами (тип, жанр, доступ) и сортировкой, «Показать ещё» по курсору; карточка фильма или сериала со списком серий; тарифы подписки; вход и регистрация                                                                                                                                                                                            |
| Зритель       | Покупка фильма навсегда и оформление подписки (тестовые карты, ключ идемпотентности, отказ банка, «потерянный ответ» с опросом заказа); плеер с продолжением с места остановки и пингами прогресса; «Продолжить просмотр»; «Смотреть позже»; кабинет: подписка и автопродление, покупки, заказы, история, устройства; профиль с датой рождения (для 18+) и смена пароля |
| Администратор | Каталог тайтлов с фильтром по статусу; создание фильма или сериала, редактирование с контролем ревизии, серии (добавить, удалить), публикация, снятие с показа с причиной, удаление черновика; продажи: выручка, график по дням, заказы с фильтром, возврат с причиной                                                                                                  |

## Разработка фронтенда

```bash
npm install
npm start              # webpack-dev-server на :3000, HMR + React Fast Refresh, /api → gateway (VITE_GATEWAY_URL, по умолчанию :8080)
npm run start:mock     # то же без бэкенда: фейковый gateway на MSW в браузере
npm run build          # продакшен-сборка webpack в dist/
npm run build:analyze  # то же + webpack-bundle-analyzer
npm run dev            # Vite dev-сервер (второй сборщик), dev:mock — без бэкенда
npm run build:vite     # продакшен-сборка Vite
npm run build:pages    # демо-сборка для GitHub Pages
```

Бэкенд для разработки — тот же `docker compose up -d --build`: nginx с `/api` слушает `:8080`, это адрес по умолчанию для прокси dev-сервера. Если gateway запущен отдельно (`HTTP_ADDR=:8090`), укажите `VITE_GATEWAY_URL=http://localhost:8090`.

**Проверки:** `npm run typecheck` (tsc), `npm run lint` (ESLint), `npm run format:check` (Prettier), `npm run check` — всё сразу. Перед коммитом husky запускает lint-staged (eslint --fix + prettier на изменённых файлах) и проверку типов.

**Оптимизация прод-сборки webpack:** `mode: production` (минификация terser и tree shaking), `contenthash` в именах файлов, `splitChunks` с vendor-чанками React и Redux, `runtimeChunk`, ленивые страницы через `React.lazy` с именованными чанками, извлечение и минификация CSS, `hidden-source-map`. Демо-код (MSW) вырезается из обычной сборки через `DefinePlugin`.

## Тесты

```bash
npm test                    # все тесты (72)
npm run test:unit           # юнит: слайсы Redux, baseQuery RTK Query, валидация форм, утилиты, UI-кит
npm run test:integration    # интеграционные: всё приложение против фейкового gateway
npm run coverage
```

- **Юнит-тесты** (`*.test.ts(x)` рядом с кодом) работают на отдельном сторе `makeStore()` для каждого теста: сессия слушает эндпоинты RTK Query (вход, выход, 401, завершение своего сеанса), оплата (201, 402 как результат, 202 с опросом, новый ключ после отказа, повтор с тем же ключом без второго заказа), `baseQuery` (CSRF-заголовок, разбор problem+json в `ApiError`, сеть, query без пустых значений, 401), правила валидации форм (email, пароль, дата рождения не из будущего, номер карты).
- **Интеграционные тесты** (`src/test/integration/*.int.test.tsx`) рендерят приложение целиком (роутер + Redux + UI) и проходят сценарии гостя, зрителя и администратора. Сеть подменяет MSW: `src/test/gateway.ts` — in-memory gateway с теми же контрактами, что у сервисов Плёнки, включая правила валидации (пароль от 10 символов с буквами и цифрами, готовность к публикации, цены) и тексты ошибок.

## Соответствие требованиям курсовой

| Требование                                      | Где                                                                                                                                                                                                                                                                                                                                                       |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Все минимально необходимые страницы             | Регистрация, вход, 404, «нет доступа» и страница ошибки роутера, каталог, карточка, плеер, тарифы, личный кабинет, профиль, «Смотреть позже», админка каталога, редактор, продажи                                                                                                                                                                         |
| Защита маршрутов по ролям                       | `RequireAuth`, `RequireRole`, `GuestOnly` (`app/guards.tsx`), вложенные маршруты в `app/routes.tsx`; меню и кнопки тоже зависят от роли                                                                                                                                                                                                                   |
| strict-режим TS, настроены TS и ESLint          | `tsconfig.json` (`strict`, `noUncheckedIndexedAccess`…), `eslint.config.mjs`; проверка: `npm run typecheck` и `npm run lint` — 0 ошибок                                                                                                                                                                                                                   |
| React 18+                                       | `react@18`, `createRoot`, `StrictMode`                                                                                                                                                                                                                                                                                                                    |
| Только функциональные компоненты и хуки         | Ни одного `class` и `this` в `src/`; ошибка API — простой объект `ApiError` (`shared/api/errors.ts`)                                                                                                                                                                                                                                                      |
| Нет `ts-ignore`, `eslint-disable` и типов `any` | Ни одного в `src/`                                                                                                                                                                                                                                                                                                                                        |
| Сборщик Webpack                                 | `webpack/` (common, dev с HMR и React Fast Refresh, prod), `npm start` и `npm run build`                                                                                                                                                                                                                                                                  |
| Взаимодействие с API — RTK Query                | `shared/api`: `createApi` + `fetchBaseQuery`, эндпоинты по доменам через `injectEndpoints`, теги для перезапроса, `infiniteQuery` для «Показать ещё», оптимистичное «Смотреть позже»                                                                                                                                                                      |
| Архитектура                                     | Feature-Sliced Design: слои app/pages/widgets/features/entities/shared, публичный API слайсов, правила импорта в ESLint                                                                                                                                                                                                                                   |
| Формы — react-hook-form с валидацией            | Вход, регистрация, профиль, смена пароля, оплата, карточка тайтла, серии, возврат, снятие с показа, фильтр админки. Правила в `shared/lib/form`: email с @, пароль от 10 символов с буквами и цифрами, дата рождения не из будущего, номер карты 16–19 цифр, год 1895–ближайшие годы, цена; ошибки полей с сервера ставятся у полей (`applyServerErrors`) |
| Хуки                                            | `useState`, `useEffect` с очисткой, `useContext`, `useCallback`, `useRef`, `useMemo`, `useId`; свои хуки `useDebounce` (автопоиск в каталоге), `useProgressPing` в `shared/lib/hooks`                                                                                                                                                                     |
| Тесты                                           | 41 юнит и 28 интеграционных, CI в `.github/workflows/ci.yml`                                                                                                                                                                                                                                                                                              |

### На экзамене

```bash
npm ci
npm run typecheck   # терминал 1: TypeScript, ошибок нет
npm run lint        # терминал 2: ESLint, ошибок нет
npm run start:mock  # терминал 3: приложение на http://localhost:3000 без бэкенда (MSW)
# или весь стек с настоящим бэкендом: docker compose up -d --build → http://localhost:8080
```

## Структура репозитория

```
docker-compose.yml   всё приложение одной командой
Dockerfile           образ фронтенда: сборка webpack → nginx (nginx.conf проксирует /api в gateway)
start.bat, start.sh  запуск в один клик; stop.bat, reset.bat
src/                 SPA (Feature-Sliced, см. ниже)
backend/             Go: go.work, contracts, kit, services/{gateway,identity,catalog,billing,playback}, tools
backend/Dockerfile   один образ на все сервисы, аргумент SERVICE выбирает какой
deploy/              init.sql (схемы и роли PostgreSQL), media/sample.mp4
scripts/             seed.py (наполнение каталога), e2e.py, chaos.py, download_films.bat
docs/backend/        архитектура, решения и замеры бэкенда (ARCHITECTURE.md, TRADEOFFS.md, evidence)
```

Пути в `docs/backend` написаны для исходного репозитория Плёнки: `services/…`, `kit/…` теперь лежат в `backend/`, а `frontend/` заменён этим SPA.

### Фронтенд (Feature-Sliced Design)

Слои сверху вниз: `app → pages → widgets → features → entities → shared`. Слой импортирует только слои ниже себя, слайсы одного слоя друг друга не видят, а в чужой слайс входят только через его публичный API — `index.ts` (`@/features/checkout`, но не `@/features/checkout/model`). Внутри слайса — сегменты `ui/`, `model.ts`, `lib/`. Правила проверяет ESLint (`@typescript-eslint/no-restricted-imports` в `eslint.config.mjs`), так что нарушение не пройдёт ни pre-commit, ни CI.

```
src/
  app/        маршруты (createBrowserRouter), гарды ролей, layout, стили-неоморфизм;
              store.ts — Redux-стор (слайсы + кэш RTK Query)
  pages/      страницы: index.ts (React.lazy — отдельный чанк) + ui/ (данные — хуками RTK Query)
              catalog, title, watch, plans, login, register, cabinet, profile, watchlist,
              admin-titles, title-edit, admin-sales, not-found
  widgets/    самостоятельные блоки страниц из фич и сущностей:
              sidebar (меню и верхняя полоска), catalog-feed, continue-watching,
              title-hero, episode-list, subscription-panel, purchase-list, order-list,
              watch-history, device-list, revenue-overview, sales-orders
  features/   действия пользователя:
              auth (вход, регистрация, выход), catalog-filters (фильтры и автопоиск),
              checkout (окно оплаты, сага billing), watchlist-toggle («Смотреть позже»),
              subscription-autorenew, device-revoke, profile-edit, password-change,
              title-moderation (опубликовать, снять, удалить), episode-editor, order-refund
  entities/   session (кто вошёл: слушает эндпоинты входа и выхода), title (постер, карточка, actionsFor)
  shared/     api (RTK Query: baseApi, baseQuery, эндпоинты identity/catalog/billing/playback, типы),
              constants (RoutePath, pathTo), lib (свои хуки lib/hooks, валидация форм lib/form), ui-кит
  test/       MSW-gateway, фикстуры, интеграционные тесты
  demo/       демо-режим для GitHub Pages
```

Как слои договариваются, не нарушая правил:

- **Фича не знает, где её используют.** Кнопка «Смотреть позже» вызывает мутацию `setWatch`; карточка тайтла и страница списка видят результат через общий кэш RTK Query (страница может импортировать фичу, наоборот — нет).
- **«После X перечитать Y»** — теги RTK Query: мутация инвалидирует тег, и все открытые запросы с ним перезапрашиваются сами. После оплаты — `Wallet`, `Offer`, `Orders`, `Revenue`; после автопродления — `Wallet`; после завершения сеанса — `Devices`; после изменения серий — `Title`; после возврата — `Orders` и `Revenue`; при входе и выходе — всё, что зависит от пользователя.
- **Страница — композиция.** `pages/*/ui` берут данные хуками `useXxxQuery`, собирают виджеты и фичи и передают им данные.

## Бэкенд: проверки

```bash
# один раз: роль без SUPERUSER (суперпользователь обходит RLS, тесты такую роль не примут)
docker compose exec postgres psql -U plenka -c "CREATE ROLE plenka_test LOGIN PASSWORD 'plenka_test'" \
  -c "CREATE DATABASE netfox_test OWNER plenka_test"
cd backend
export TEST_PG_DSN="postgres://plenka_test:plenka_test@localhost:5433/netfox_test?sslmode=disable"
for m in kit tools services/*; do (cd $m && go test -count=1 -p 1 ./...); done
python3 ../scripts/e2e.py http://localhost:8080      # сквозной сценарий через gateway
```

CI (`.github/workflows/ci.yml`) проверяет фронтенд (типы, линт, формат, тесты, обе сборки), бэкенд (`go vet` и тесты на PostgreSQL) и сборку всех Docker-образов.

## Состояние: Redux Toolkit и RTK Query

Один Redux-стор (`src/app/store.ts`). Данные с сервера живут в кэше **RTK Query** (`baseApi`, редьюсер `api`), а в обычных слайсах — только клиентское состояние:

| Слайс            | Файл                                | Что хранит                                                        |
| ---------------- | ----------------------------------- | ----------------------------------------------------------------- |
| `api`            | `shared/api/baseApi.ts`             | кэш RTK Query: все ответы сервера, статусы загрузки и ошибки      |
| `session`        | `entities/session/model.ts`         | статус входа и профиль (слушает эндпоинты входа, выхода, профиля) |
| `catalogFilters` | `features/catalog-filters/model.ts` | фильтры витрины: черновик в форме и применённые                   |
| `checkout`       | `features/checkout/model.ts`        | окно оплаты: цель, ключ идемпотентности, заказ, шаг               |

Как это устроено:

- **API** — `createApi` с `fetchBaseQuery` (`shared/api/baseQuery.ts`): общий заголовок `X-Plenka-Client`, таймаут, query без пустых значений, ошибки problem+json превращаются в простой сериализуемый `ApiError` (`status`, `code`, `message`, `fields`), а 401 диспатчит `sessionExpired`.
- **Эндпоинты** — по доменам gateway через `injectEndpoints`: `identityApi`, `catalogApi`, `billingApi`, `playbackApi`. Компоненты берут данные хуками `useTitleQuery`, `useWalletQuery`… и меняют их мутациями `useLoginMutation`, `useRefundOrderMutation`…
- **Пагинация** — `build.infiniteQuery`: витрина и админка по `next_cursor`, история по `before`, заказы по `next_before`; «Показать ещё» — `fetchNextPage`.
- **Кэш и перезапрос** — `providesTags` / `invalidatesTags`. Изменения тайтла сбрасывают кэш только при успехе: при 409 форма не перечитает чужую ревизию и не затрёт её.
- **Оптимистичное обновление** — «Смотреть позже»: `onQueryStarted` + `updateQueryData`, при ошибке — `undo()`.
- **Оплата** — thunk `submitted` вызывает эндпоинты через `initiate` (сага с опросом заказа, см. ниже).
- **Тесты** — `makeStore()` создаёт новый стор на каждый тест, как отдельную вкладку браузера.

## Сессия и безопасность

Сессия — HttpOnly-cookie `plenka_sid`, которую ставит identity: JS её не видит, поэтому в приложении нет токена, а состояние входа — ответ `GET /api/auth/session` (гостю он отвечает `{user: null}`, это не ошибка). Каждый запрос несёт заголовок `X-Plenka-Client`: без него gateway отклоняет изменяющие запросы (защита от CSRF). Если обычный запрос получил 401 (сеанс завершили с другого устройства или сменили пароль), `baseQuery` диспатчит `sessionExpired`, слайс сессии сбрасывается, и интерфейс переходит в гостевой режим.

## Оплата

Клиентская сторона оркестрируемой саги billing (`features/checkout/model.ts`, thunk `submitted` и опрос `pollOrder` поверх эндпоинтов `checkout` и `order` RTK Query):

- `Idempotency-Key` создаётся при открытии окна: двойной клик или повтор после обрыва вернут тот же заказ (200), а не второй;
- 201 — оплачено, права выданы; 402 — банк отказал, заказ с причиной приходит в теле, это результат, а не сбой; 409 — понятная ошибка (уже куплен, подписка уже есть, предыдущая оплата в обработке);
- 202 — банк не ответил: заказ «в обработке», окно опрашивает `GET /api/billing/orders/{id}`, пока recovery на сервере не доведёт его до конца;
- после отказа ключ меняется: повтор — это новый заказ.

Тестовые карты платёжного симулятора есть в окне кнопками: `4242 4242 4242 4242` (успешно), `4000 0000 0000 0002` (банк отклонил), `4000 0000 0000 9995` (мало средств), `4000 0000 0000 0259` (ответ потерялся).

## Демо на GitHub Pages

На каждый пуш в `main` workflow `.github/workflows/pages.yml` собирает демо (`VITE_MOCK=1`) и кладёт его в ветку `gh-pages`. В демо работает тот же фейковый gateway, что и в интеграционных тестах; данные лежат в `localStorage` браузера и сбрасываются кнопкой «Сбросить». Вместо фильмов плеер показывает короткий ролик CC0. Глубокие ссылки работают через `404.html` (копия `index.html`).
