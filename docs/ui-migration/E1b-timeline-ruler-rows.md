# E1b — Таймлайн: линейка + сетка + строки треков

**Фаза:** E · **Зависит от:** E1a · **Риск:** средний-высокий

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) — лаконичные комментарии и человекопонятные имена переменных (без односимвольных).

## Цель
Переодеть линейку времени (дни/часы), фоновую сетку и строки треков с лейблами
под вид time-tracker, сохранив viewport-математику и wheel-pan этого проекта.

## Жёсткое ограничение
ТОЛЬКО UI. Сохраняем расчёт `viewStartSec`/`pxPerHour`/`xOf()`, прокрутку через
`background-position-x`, ширины колонки лейблов `LABEL_W` (full/icon/hidden) и
весь рендер-цикл `Timeline.tsx`. Из time-tracker — только вид линейки/сетки/строк.
zustand/interactjs не тащим.

## Источник (time-tracker)
- `src/components/timeline/components/time-ruler/` — линейка **часов** (только часы:
  `TimeUnit value = index % DAY_HOURS`; дни здесь НЕ рендерятся).
- `src/components/timeline/components/CursorHolder.tsx` + `cursor-holder.scss` —
  **date-rail: подписи дней/дат** (`date-traveler`, `dateToString`) и sticky-день.
  В demo этому соответствует верхний date-rail-блок `Timeline.tsx` (`pinnedLeft`,
  `dayBoundaries`). Edge-подсветки `CursorHolder` (off-screen градиенты) — не здесь,
  а в **E1c**.
- `src/components/timeline/components/tracks/Tracks.tsx` + `Track.tsx`/`TrackName.tsx`
  — строки/лейблы треков.
- `src/components/timeline/timeline.scss` + стили под-компонентов.

## Цель-файлы (этот проект)
- `src/components/timeline/Timeline.tsx` — блоки ruler/grid/rows: инлайн-стили →
  классы из `Timeline.module.scss`; динамические значения (позиции лейблов,
  `background-position`, высоты строк) — через CSS-переменные. Константы геометрии
  (`RULER_H, ROW_H, RAIL_H, LABEL_W, …`) оставить.
- `Timeline.module.scss` — стили линейки, минорной/мажорной сетки, строк, лейблов
  треков, sticky-лейбла текущего дня.

## Шаги
1. Сверить вид линейки/сетки/строк time-tracker.
2. Перенести стили, динамику — через `--`-переменные, геометрию не менять.
3. Проверить wheel-pan, плотность сетки, sticky day-label, режимы лейблов.

## Done when
- Линейка, сетка и строки выглядят как в time-tracker.
- Wheel-pan, sticky day-label и режимы лейблов треков работают как прежде.

## Снимок (см. ui-migration.md §Протокол визуальной проверки)
- Тот же `data-testid="timeline"`; пере-записать golden `timeline.png` — теперь
  в кадре линейка, сетка и строки треков.
- `yarn test:visual:update` → обновить `timeline.png`, закоммитить с кодом таски.

## Verify
`yarn dev` → колесом панорамировать таймлайн, проверить подписи дней/часов, сетку,
лейблы треков в трёх режимах.
