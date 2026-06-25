# E1c — Таймлайн: события + курсор + тултип

**Фаза:** E · **Зависит от:** E1b · **Блокирует:** F1 · **Риск:** высокий

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) — лаконичные комментарии и человекопонятные имена переменных (без односимвольных).

## Цель
Переодеть бары событий, now-курсор с edge-pill, ghost режима добавления и тултип
под вид time-tracker, сохранив всю интеракцию этого проекта.

## Жёсткое ограничение
ТОЛЬКО UI. Сохраняем drag/resize и клики баров (`EventBar`), `onEventChange`/
`onEventClick`/`onAddAt`, анимацию центрирования по «now» (`CENTER_MS`),
add-mode ghost с 5-мин снапом, культинг (`CULL_PAD`). Цвета событий — из
`EVENT_PALETTE`/`swatchOf` (`styles/tokens.ts`). Из time-tracker — только вид.
interactjs/zustand time-tracker не тащим (drag у demo уже свой).

## Источник (time-tracker)
- `src/components/timeline/components/Cursor.tsx`, `UserCursor.tsx`,
  `CursorHolder.tsx` — вид курсора и edge-индикатора.
- бары событий в `tracks/` + стили баров в `timeline.scss`/под-компонентах.

## Цель-файлы (этот проект)
- `src/components/timeline/EventBar.tsx` (278 строк) — инлайн-стили → классы из
  `EventBar.module.scss`; цвет/позиция/ширина — через CSS-переменные
  (`--bar-bg, --bar-x, --bar-w`). Drag-логику не трогаем.
- `src/components/timeline/Tooltip.tsx` — переодеть в `Tooltip.module.scss`.
- `src/components/timeline/Timeline.tsx` — now-курсор, edge-pill, add-mode ghost:
  инлайн-стили → классы (`GHOST_DASH`, `GRID_MINOR` и пр. — в переменные/токены).
- Новые `EventBar.module.scss`, `Tooltip.module.scss`; курсор/ghost — в
  `Timeline.module.scss`.

## Шаги
1. Сверить вид курсора/edge-pill/баров/ghost/тултипа time-tracker.
2. Перенести стили баров в `EventBar.module.scss`, динамику — в `--`-переменные.
3. Перенести курсор/edge/ghost/тултип.
4. Проверить drag/resize, клик-редактирование, add-mode, центрирование по now.

## Done when
- Бары, курсор, edge-pill, ghost и тултип выглядят как в time-tracker.
- Drag/resize баров, клик→EventDialog, add-mode→onAddAt, edge-click→центрирование
  работают как прежде; цвета событий корректны.

## Снимок (см. ui-migration.md §Протокол визуальной проверки)
- Тот же `data-testid="timeline"`; финально пере-записать golden `timeline.png` —
  в кадре бары, now-курсор, edge-pill и (по наведению) тултип. Демо-сид даёт
  фиксированный набор событий → кадр детерминирован.
- `yarn test:visual:update` → обновить `timeline.png`, закоммитить с кодом таски.

## Verify
`yarn dev` → перетащить и растянуть бар, кликнуть (откроется EventDialog),
add-mode → клик создаёт событие, увести «now» за экран → появляется edge-pill,
клик по нему центрирует. Навести на бар — тултип.
