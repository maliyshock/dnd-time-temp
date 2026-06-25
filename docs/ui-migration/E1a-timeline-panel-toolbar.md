# E1a — Таймлайн: панель + тулбар

**Фаза:** E (самый рискованный эпик) · **Зависит от:** A1 · **Риск:** средний

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) — лаконичные комментарии и человекопонятные имена переменных (без односимвольных).

## Цель
Переодеть внешнюю панель таймлайна и тулбар (контролы) под вид time-tracker:
контейнер-панель, переключатель режима лейблов треков (full/icon/hidden),
кнопка добавления трека, тумблер «курсор показывает дату».

## Жёсткое ограничение — читать обязательно
ТОЛЬКО UI. У двух проектов **разные геометрические модели** таймлайна. Сохраняем
модель и логику **этого** проекта. Из time-tracker берём только вид.
**Не переносим** из time-tracker: `store/useTimeLineStore`, interactjs,
shadcn-тогглы, его viewport-математику. Где вид time-tracker подразумевает иную
интеракцию — адаптируем вид под модель demo, не наоборот.

Пропсы/логика, которые сохраняем (из `App.tsx` → `Timeline`):
`nowSec, tracks, events, timeFormat, trackLabelMode, cursorShowsDate,
onToggleCursorDate, addMode, onSetAddMode, onEventClick, onEventChange, onAddAt,
onTrackClick, onAddTrack`. Геометрия demo: `PANEL_H=470`, viewport-relative,
24h-масштаб, wheel-pan (см. шапку `Timeline.tsx`).

## Источник (time-tracker)
- `src/components/timeline/index.tsx` — состав тулбара.
- `src/components/timeline/components/toolbar/` — контролы.
- `src/components/timeline/timeline.scss` — стили панели/тулбара.

## Цель-файлы (этот проект)
- `src/components/timeline/Timeline.tsx` — обёртка-панель + тулбар: заменить
  инлайн-стили на классы из нового `Timeline.module.scss`. Контролы переодеть в
  вид time-tracker, но на существующие колбэки (`onSetAddMode`,
  `onToggleCursorDate`, `onAddTrack`, и переключатель `trackLabelMode`).
- Новый `src/components/timeline/Timeline.module.scss`.
- Для segmented-переключателя можно переиспользовать существующий
  `components/ui/Segmented.tsx` (переодеть его, не плодить новый).

## Шаги
1. Прочитать тулбар time-tracker и `timeline.scss`.
2. Перенести панель-контейнер и тулбар в модуль, сохранив колбэки.
3. Сверить вид контролов.

## Done when
- Панель и тулбар выглядят как в time-tracker.
- Все контролы работают: режим лейблов, add-track, cursor-date toggle, add-mode.

## Снимок (см. ui-migration.md §Протокол визуальной проверки)
- `data-testid="timeline"` на корне панели; golden `timeline.png` (клип по
  элементу). Панель будет дорастать в E1b/E1c — golden пере-записывается на
  каждом таске эпика E.
- `yarn test:visual:update` → закоммитить `timeline.png` с кодом таски.

## Verify
`yarn dev` → переключить label-mode (full/icon/hidden), нажать add-track (откроется
TrackDialog), тумблер cursor-date, включить add-mode.
