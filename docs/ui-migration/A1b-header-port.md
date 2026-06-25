# A1b — Перенос хедера из time-tracker (правка A1)

**Фаза:** A · **Зависит от:** A1 · **Риск:** низкий-средний

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) — лаконичные комментарии и человекопонятные имена переменных (без односимвольных).

## Почему таска заведена
A1 снял инлайн-стили с `Header` и перевёл его на SCSS-модуль, но **не перенёс
вид из time-tracker** — воспроизвёл вид демо/`design-doc.md` (logo `DND Time`,
world-pill «This is …», date-pill «Today is …», фикс-бар 64px). По
[`../ui-migration.md` §Приоритет источников](../ui-migration.md) главный источник
вида первого экрана — **time-tracker**; `design-doc.md` вторичен. Значит DoD #1
A1 («вид совпадает с time-tracker») для хедера не выполнен — это исправляет A1b.

## Цель
Переодеть `Header` строго под `header/` time-tracker: его DOM, SCSS и композицию.
`design-doc.md` используем только как источник токенов (цвета/радиусы/тени/шрифты)
там, где он не расходится с эталоном.

## Жёсткое ограничение
ТОЛЬКО UI. Пропсы и проводку `Header` не трогаем (`worldName, dateText, night,
soundOn, onOpenWorlds, onOpenDatePicker, onToggleSound, onOpenSettings`) — меняется
только DOM/SCSS/ассеты. Если эталон не показывает имя мира (`<h2>` закомментирован),
проп `worldName` остаётся в сигнатуре, но в разметке может не использоваться —
проводку из `App.tsx` не меняем.

## Источник (time-tracker)
- `src/components/header/index.tsx` + `header.scss` — структура и стили.
- `src/components/header/placeTimeController*` — дата/время в шапке.
- `src/scss/mixins` (брейкпоинты), `src/layout.scss` (`--layout-header`).
- `src/components/ui/button/*` — вид кнопок sound/settings (вариация hollow,
  color white); переносим только вид, без shadcn/radix.

## Что разошлось с эталоном (привести к левой колонке)

| | time-tracker (эталон) | сейчас в dnd-time |
|---|---|---|
| Контейнер | flex-wrap, `padding 1rem` (1.5rem 3rem ≥tablet), без фикс-высоты и фона (`header.scss:3-17`) | фикс 64px, сплошной translucent-бар + border-bottom |
| Имя мира | `<h2>` закомментирован (`index.tsx:29`) — мира в шапке нет | world-pill «This is …» |
| Дата/время | `PlaceTimeController`, текст DynaPuff `white-o-70` (`header.scss:19-31`) | date-pill «Today is …» на белой плашке |
| Логотип | нет | logo «DND Time» |
| Кнопки | sound+settings в обёртке-тулбаре с рамкой (`header.scss:33-49`) | отдельные круглые иконки без обёртки |

## Цель-файлы (этот проект)
- `src/components/Header.tsx` — переписать DOM под эталон, сохранив пропсы.
  Заодно исправить `import s` → `import styles` (код-требования: без односимвольных).
- `src/components/Header.module.scss` — переписать под `header.scss` (структура
  контейнера, date-time-обёртка, actions-тулбар, кнопки), day/night через токены.

## Сигналы/пропсы (НЕ трогаем)
Все пропсы `Header` и его композиция в `App.tsx`.

## Шаги
1. Прочитать `header/index.tsx`, `header.scss`, `placeTimeController*`,
   `ui/button/*`, `scss/mixins`, `layout.scss`.
2. Перенести структуру контейнера и actions-тулбар; date-time как текст, не пилюли.
3. Свести цвета/радиусы/тени к токенам `tokens.scss`/`tokens.ts`.
4. Сверить с эталоном по протоколу (`compare-source`), перезаписать golden.

## Done when
- Хедер визуально совпадает с time-tracker (сверка `compare-source`, DoD #1).
- Пропсы и проводка не изменены — поведение прежнее.
- Инлайн-стилей нет; `import s` исправлен на `import styles`.

## Снимок (см. ../ui-migration.md §Протокол визуальной проверки)
- `data-testid="app-header"`; **перезаписать** golden `header.png` (клип по элементу) —
  прежний baseline отражал вид демо, а не эталона.
- `yarn test:visual:update` → закоммитить новый `header.png` с кодом таски.

## Verify
Поднять эталон (`cd ../time-tracker && npx vite --port 5174`),
`SOURCE_URL=http://localhost:5174 yarn test:visual compare-source`, сверить
`test-results/compare/{target-solid,source-react}.png`. `yarn typecheck` и
`yarn build` зелёные.
