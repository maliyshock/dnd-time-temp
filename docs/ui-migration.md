# DND Time — миграция UI первого экрана

Перенос **визуального слоя** первого экрана из `time-tracker` (React + Tailwind +
zustand) в этот проект (SolidJS). Каждый таск лежит отдельным файлом в
`docs/ui-migration/` и самодостаточен — его можно выполнять холодным контекстом
(в т.ч. отдельным агентом).

## Жёсткое ограничение: ТОЛЬКО UI

Логика этого проекта **не меняется**. Не трогаем:
`src/state/*` (store, timeEngine, ticker, persistence, types), `src/lib/*`
(skymath, calendar, names, rng), `src/audio/*`, `src/analytics.ts`,
`src/workers/*`. Каждый таск = переодеть существующий Solid-компонент в
DOM/SCSS/ассеты из time-tracker, **сохранив его проводку сигналов/пропсов**.

Из time-tracker **не переносим**: React, хуки, zustand-сторы, Tailwind,
interactjs, shadcn/radix. Берём только: структуру DOM, SCSS, ассеты, анимации.

## Источники

- Визуал-источник (главный): `/Users/denis/Projects/time-tracker`
  (`src/components/*`, `src/scss/*`, `src/layout.scss`, `src/index.css`,
  `src/assets/*`).
- Спека целевого проекта: [`docs/design-doc.md`](./design-doc.md) и
  `docs/DND Time — Final Design (print).pdf` — источник **дизайн-токенов**
  (цвета, радиусы, тени, шрифты).

### Приоритет источников

Цель переноса — перенести **UI первого экрана из time-tracker** в этот проект.
Поэтому для **внешнего вида и композиции первого экрана** (включая хедер, часы,
планету, таймлайн) главный и единственный источник истины — **time-tracker**:
структура DOM, SCSS, ассеты, анимации и сам вид компонентов.

`design-doc.md` — **вторичный** источник: он даёт переиспользуемые токены
(цвета/радиусы/тени/шрифты), но **не переопределяет** внешний вид первого экрана
там, где расходится с эталоном time-tracker. При расхождении побеждает
time-tracker. (Раньше формулировка «формы/кнопки/цвета — оставляем их» давала
обратное прочтение — это снято.)

Если возникают какие-то конфликты/сомнения, поднимай вопрос.

### Граница переноса: формы и модалки остаются в стиле dnd.time.demo

Из time-tracker переносим **только UI самого первого экрана** — то, что видно на
нём: хедер, sky-band (фон/звёзды/солнце/планета/облака), часы, таймлайн.

**Всплывающие формы и модальные окна из переноса исключены** — они сохраняют
текущий визуальный стиль этого проекта (`dnd.time.demo`); time-tracker для них
**не источник**:

- `components/dialogs/EventDialog` — создание/редактирование событий;
- `components/dialogs/DateTimeDialog` — выбор даты/времени (календарь);
- `components/dialogs/WorldsDialog`, `WorldEditDialog` — список и создание/правка миров;
- `components/dialogs/TrackDialog` — создание/правка трека;
- `components/dialogs/SettingsDrawer` — настройки;
- `components/dialogs/CookieBanner`.

Хедер — **не** форма: он часть первого экрана и переносится из time-tracker (A1b).
Триггеры модалок (кнопки в хедере/таймлайне) — часть первого экрана; сами
открывающиеся окна — нет. Для форм/модалок источник стиля — текущий код
`dnd.time.demo` (за ним стоит `design-doc.md`), эталон time-tracker к ним не применяется.

## Решения (2026-06-24)

- **Стили: SCSS Modules** (`*.module.scss`) + тонкий глобальный SCSS-слой.
  Compile-time, ноль рантайма. Уходим от инлайн-`style={{}}` и от Tailwind (и от BEM).
- **Динамика от сигналов** идёт через инлайн CSS-переменные
  `style={{ "--x": value }}`, а SCSS читает `var(--x)`. Тот же паттерн, что в
  time-tracker (`--start-angle`, `--animation-play-state`). Так горячий
  реактивный путь остаётся крошечным, а декларативный стайлинг — вне JS.
- **Токены**: DOM-значения → CSS-переменные в `styles/tokens.scss`. Цвета,
  которые рисуются императивно на canvas (пиксели планеты), остаются в
  `styles/tokens.ts`.
- Работаем в этом репозитории; подъём в монорепо `dnd-lab` как
  `packages/timeline` — отдельный эпик позже, в этот перенос не вмешиваем.
- Ассеты time-tracker переиспользуем как есть (webp/png).

### Шрифты (решение 2026-06-25)

Источник истины расходится: эталон (time-tracker) использует **две** семьи —
`--font-dyna: DynaPuff` для display/заголовков (`h1–h6`, `.clocks__display`) и
`--defaultFont: Inter` для body. Целевой `design-doc.md` фиксирует **одну**
семью — Fredoka.

Компромисс для **первого экрана** (он обязан совпасть с эталоном):

- **Display-текст первого экрана** (большие часы; в дальнейшем — заголовочные
  элементы, что в эталоне на `--font-dyna`) → **DynaPuff**. Так хиро-сцена
  совпадает с эталоном пиксельно, включая шрифт.
- **Body/UI-текст** (дата под часами, статус-пилл, подписи, кнопки) остаётся
  **Fredoka** — глобальное решение `design-doc.md` сохраняем. Inter из эталона
  **не** переносим.
- **Остальное приложение** (диалоги, настройки, тулбары вне первого экрана) —
  Fredoka без изменений.

Инфраструктура (готова в A0):
- DynaPuff 400/500/600/700 (woff2, OFL) лежит в `src/assets/fonts/dyna-puff/`,
  `@font-face` — в `styles/global.css`.
- Токен `FP.fontDisplay = "'DynaPuff','Fredoka',sans-serif"` (`styles/tokens.ts`)
  с фолбэком на Fredoka до загрузки. Body-текст использует `FP.font`.
- Применение: компонент первого экрана берёт `FP.fontDisplay` для своего
  display-текста по мере выполнения своего таска. Уже сделано: `ClockBlock`
  (большие часы). Точное соответствие «какой элемент → какой шрифт» сверяется с
  разметкой эталона в рамках таска компонента.

## Требования к коду

Действуют во всех тасках: [`docs/code-requirements.md`](./code-requirements.md).
Главное — комментарии короткие и по делу, без больших многословных блоков-шапок;
комментируем логику, а не очевидное.

## Конвенция стилей (закрепляется в A0)

- Компонентные стили: `Component.module.scss`, импорт
  `import styles from "./Component.module.scss"`, классы `class={styles.root}`.
- Глобальное: `styles/global.scss` (reset, `@font-face`, keyframes),
  `styles/tokens.scss` (CSS-переменные). Подключаются один раз в `index.tsx`.
- Реактивные числовые значения — только через `style={{ "--name": v }}`.
- Семейства динамических классов (углы орбит и т.п.) генерим `@for`/`@each`.

## Карта «визуал time-tracker → компонент этого проекта»

| Источник (time-tracker) | Цель (этот проект) | Сигналы/пропсы (НЕ трогаем) |
|---|---|---|
| `background/` + `index.css` градиент | `App.tsx` root, `components/sky/Sky.tsx` | `gradient()` ← `skyAt(hourOfDay())` |
| `stars/` | `components/sky/StarField.tsx` | `night`, `settings.showStars` |
| `sun/` | `components/sky/SunLayer.tsx` | `gameSec` |
| `world/` + `aura/` | `components/sky/Planet.tsx`, `components/sky/Clouds.tsx` | `running`, `onTogglePlay`, `gameSec`, `animSec` |
| `clocks/` | `components/ClockBlock.tsx` | `formatClock`, `stepTime`, `setTime` |
| `timeline/` | `components/timeline/{Timeline,EventBar,Tooltip}.tsx` | все пропсы из `App.tsx` (см. E1a) |
| `layout.scss` + `header/` | `App.tsx` каркас, `components/Header.tsx` | — |

## Порядок и зависимости

```
A0 styling-infra ──► A1 layout-shell ──► A1b header-port (правка хедера)
                                    └──► B1 sky-bg ──► B2 stars
                                    └──► C1 planet ──► C2 aura-clouds
                                    └──► D1 sun
                                    └──► D2 clocks
                                    └──► E1a panel ──► E1b ruler-rows ──► E1c events-cursor
                                                                                   └──► F1 cleanup
```

A0 блокирует всё. A1 даёт каркас. B/C/D/E независимы между собой (после A1).
F1 — последний.

## Индекс тасков

- [A0 — Инфраструктура стилей](./ui-migration/A0-styling-infra.md)
- [A1 — Каркас layout + Header](./ui-migration/A1-layout-shell.md)
- [A1b — Перенос хедера из time-tracker (правка A1)](./ui-migration/A1b-header-port.md)
- [B1 — Фон / день-цикл](./ui-migration/B1-sky-background.md)
- [B2 — Звёзды](./ui-migration/B2-stars.md)
- [C1 — Планета + кнопка play](./ui-migration/C1-planet-play-button.md)
- [C2 — Аура + облака](./ui-migration/C2-aura-clouds.md)
- [D1 — Солнце](./ui-migration/D1-sun.md)
- [D2 — Часы](./ui-migration/D2-clocks.md)
- [E1a — Таймлайн: панель + тулбар](./ui-migration/E1a-timeline-panel-toolbar.md)
- [E1b — Таймлайн: линейка + сетка + строки](./ui-migration/E1b-timeline-ruler-rows.md)
- [E1c — Таймлайн: события + курсор + тултип](./ui-migration/E1c-timeline-events-cursor.md)
- [F1 — Зачистка инлайн-стилей и Tailwind](./ui-migration/F1-deinline-cleanup.md)

## Definition of done (общий для каждого таска)

1. Визуально совпадает с time-tracker (сверка по [протоколу](#протокол-визуальной-проверки)).
2. Проводка сигналов/пропсов не изменена — поведение прежнее.
3. Нет инлайн-`style` кроме динамических CSS-переменных.
4. Нет Tailwind-классов и `<style>`-инжектов.
5. `yarn typecheck` и `yarn build` зелёные; бандл не вырос без причины.
6. Код соответствует [`docs/code-requirements.md`](./code-requirements.md)
   (в частности — лаконичные комментарии).

## Протокол визуальной проверки

Инфраструктура: [`playwright.config.ts`](../playwright.config.ts) (поднимает Solid
dev-сервер сам, viewport 1280×800, `reducedMotion: reduce`) и
[`tests/visual/`](../tests/visual/) — `first-screen.spec.ts` (golden-регрессия),
`compare-source.spec.ts` (захват эталона time-tracker), `freeze.ts` (заморозка
времени/тикера для детерминированного кадра).

**Проверяем покомпонентно — после каждой таски, не батчем в конце.** Таски
B/C/D/E независимы и трогают разные компоненты: сверка сразу привязывает
расхождение к одному компоненту. Откладывать «на потом» нельзя ещё и потому, что
golden-baseline записывается только для уже перенесённого компонента.

> **Снимок клипится по элементу, а не по всему экрану.** Покомпонентный golden
> снимается через `expect(page.getByTestId("…")).toHaveScreenshot("X.png")` —
> Playwright обрезает кадр по bounding box компонента, поэтому соседние, ещё не
> перенесённые (или просто другие) части экрана **в снимок не попадают** и не
> мешают. Полноэкранный `first-screen.png` — это отдельный кейс, его
> стабилизируем только в конце. Так покомпонентная проверка остаётся честной
> даже посреди миграции, когда вокруг ещё «старый» UI.

Два инструмента работают на разных фазах:

### На каждом таске переноса (B/C/D/E, D2, C1/C2, …)

На этапе порта эталонного baseline ещё нет — ты *создаёшь* внешний вид, поэтому
сверяешь с time-tracker и записываешь golden:

1. Поднять эталон и снять оба экрана рядом (DoD #1, без попиксельного assert —
   шрифты/данные/rng различаются):
   ```
   (cd ../time-tracker && npx vite --port 5174)
   SOURCE_URL=http://localhost:5174 yarn test:visual compare-source
   ```
   Глянуть `test-results/compare/{target-solid,source-react}.png`.
2. Записать golden перенесённого компонента и закоммитить PNG вместе с кодом
   таски:
   ```
   yarn test:visual:update
   ```
   Покомпонентные снимки (`clock-block.png` и т.п.) дают локальную проверку;
   полноэкранный `first-screen.png` стабилизируем ближе к концу, когда все слои
   на месте.

> Каждый таск, добавляющий новый компонент в кадр, прописывает в своём DoD
> `data-testid` для снимка и какой golden он коммитит.

### На F1 (зачистка инлайнов и Tailwind)

F1 — рефакторинг, который **обязан** не менять пиксели. Здесь golden-регрессия
работает как автоматический gate против накопленных baseline:

```
yarn test:visual
```

Любой дрейф валит тест. Это единственная точка, где проверка полностью
автоматическая, а не «на глаз».

### Эскалация на человека (после 3 падений)

Попиксельное равенство к эталону **не обязано** сойтись на 100%: разные движки
шрифтов и сглаживание, отличия данных/rng, и — на промежуточных тасках —
соседние слои в кадре дают остаточный шум. Конфиг это уже допускает
(`maxDiffPixelRatio: 0.01` в [`playwright.config.ts`](../playwright.config.ts)),
а покомпонентный клип убирает соседей. Но если для одной таски снимок всё равно
не сходится — **не подгоняем код вслепую бесконечно**:

1. Если `test:visual` (или запись golden) для **одного компонента падает 3 раза
   подряд** — стоп, переходим к ручной валидации.
2. Человек открывает diff-артефакт Playwright (`test-results/**/<snapshot>-diff.png`,
   либо HTML-репорт `yarn playwright show-report`) и глазами решает:
   - **косметика** (сабпиксель, хинтинг шрифта, сосед в кадре) → принять текущий
     вид как эталон: `yarn test:visual:update`, закоммитить golden и в PR пометить
     «baseline принят вручную, причина: …»;
   - **реальная регрессия** → чинить код, не трогая baseline.
3. Если шум стабильно лезет от соседнего слоя — сузить снимок до `data-testid`
   компонента (клип по элементу), а не поднимать общий допуск.

То есть автоматический gate ловит дрейф, а финальное «совпало/не совпало» в
спорном случае — за человеком. Поднимать `maxDiffPixelRatio` ради зелёного теста
нельзя: это глушит и реальные регрессии.
