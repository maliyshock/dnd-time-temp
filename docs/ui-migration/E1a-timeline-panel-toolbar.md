# E1a — Таймлайн: панель + тело (shell) + тулбар + footer

**Фаза:** E (самый рискованный эпик) · **Зависит от:** A1 · **Риск:** средний

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) — лаконичные комментарии и человекопонятные имена переменных (без односимвольных).

## Цель
Переодеть внешнюю панель таймлайна, «тело» редактора (editor-shell) и тулбар под
вид time-tracker. Сюда входит:
- **панель-контейнер** + фростед-подложка (`timeline__backdrop-overlay`), дающая
  «стеклянный» вид, и общий каркас `editor` → `editor-body` → `editor-wrapper` →
  `edit-area` (в demo — с сохранением его wheel-pan-модели, без нативного скролла);
- **тулбар** с таб-хромом (скруглённые поды + угловые `RoundCorner`) и контролами:
  переключатель режима лейблов треков (full/icon/hidden) и тумблер add-mode;
- **footer** — кнопка «+ Add new track» во всю ширину под редактором.

### Переносы контролов (ticket ↔ demo — сверено)
Этих контролов в тулбаре demo сейчас **нет**, они живут в других местах — их надо
перенести, а старые точки входа убрать:
- **режим лейблов**: сейчас — `Segmented` в
  [`SettingsDrawer.tsx`](../../src/components/dialogs/SettingsDrawer.tsx). Переносим
  в тулбар, из настроек **убираем** (чтобы не было двух источников одной настройки).
  Требует нового колбэка `onSetTrackLabelMode` в `TimelineProps` + проводки в
  `App.tsx` (`store.setSetting("trackLabelMode", …)`).
- **add-mode**: сейчас — пилюля «Add event» в date-rail (`Timeline.tsx`). Тумблер
  переносим в тулбар (на существующий `onSetAddMode`), пилюлю из date-rail
  **убираем** (в эталоне её там нет).

### НЕ переносим (ticket ↔ source — сверено)
- **тумблер «курсор показывает дату»** — это **не контрол тулбара**. В обоих
  проектах это клик по чипу самого курсора (эталон `Cursor.tsx` `onClick →
  setisCursorDateVisible`; demo `Timeline.tsx` чип `onToggleCursorDate`). Живёт в
  **E1c**, здесь его нет.
- **кнопка Signpost «к курсору»** из эталонного тулбара — не переносим. В demo
  роль «вернуться к now» лучше играет edge-пилюля (появляется, только когда «now»
  за экраном, и центрирует кликом). См. E1c.
- заглушка **«Work in progress»** — не переносим.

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

**Новое** (одобренное добавление к проводке): колбэк `onSetTrackLabelMode` — т.к.
переключатель лейблов переезжает в тулбар, а сейчас `trackLabelMode` приходит
read-only. Геометрия: тулбар (header) и footer — сиблинги редактора; проверить, что
они укладываются в `PANEL_H=470` (при необходимости — уточнить константы высот, не
ломая chart-математику E1b).

## Источник (time-tracker)
- `src/components/timeline/index.tsx` — «тело»: `header` (состав тулбара),
  `editor`/`editor-body`/`editor-wrapper`/`edit-area`, `backdrop-overlay`, `footer`
  с «+ Add new track».
- `src/components/timeline/components/toolbar/index.tsx` + `index.scss` — таб-хром
  (`RoundCorner`, скруглённые поды, backdrop-blur).
- `src/components/timeline/timeline.scss` — стили панели/подложки/каркаса
  (`editor*`, `backdrop-overlay` с `backdrop-filter: blur`).

## Цель-файлы (этот проект)
- `src/components/timeline/Timeline.tsx` — обёртка-панель + editor-shell + тулбар +
  footer: заменить инлайн-стили на классы из нового `Timeline.module.scss`. Тулбар и
  footer собрать заново (в demo их нет). Колбэки: `onSetAddMode`, `onAddTrack`
  (сейчас — мелкая кнопка в колонке лейблов; в footer делаем во всю ширину как в
  эталоне) и **новый** `onSetTrackLabelMode`.
- `src/App.tsx` — прокинуть `onSetTrackLabelMode`
  (`store.setSetting("trackLabelMode", …)`).
- `src/components/dialogs/SettingsDrawer.tsx` — **убрать** `Segmented` режима лейблов
  (переезжает в тулбар).
- Новый `src/components/timeline/Timeline.module.scss` — панель, `backdrop-overlay`
  (фростед), тулбар/поды, footer.
- Для segmented-переключателя можно переиспользовать существующий
  `components/ui/Segmented.tsx` (переодеть его, не плодить новый).

## Шаги
1. Прочитать `index.tsx` (тело), тулбар + `timeline.scss`.
2. Перенести панель-контейнер, backdrop-overlay, editor-каркас и footer в модуль,
   сохранив wheel-pan-модель demo (без нативного скролла).
3. Собрать тулбар (лейбл-режим + add-mode), убрать старые точки входа
   (SettingsDrawer-Segmented, date-rail пилюлю). Сверить вид контролов и подов.

## Done when
- Панель, фростед-подложка, тулбар (с таб-хромом) и footer выглядят как в
  time-tracker.
- Контролы работают: режим лейблов (из тулбара, в настройках его больше нет),
  add-mode (из тулбара, пилюли в date-rail больше нет), add-track (footer).
- cursor-date и Signpost здесь НЕ появляются (см. НЕ переносим).

## Снимок (см. ui-migration.md §Протокол визуальной проверки)
- `data-testid="timeline"` на корне панели; golden `timeline.png` (клип по
  элементу). Панель будет дорастать в E1b/E1c — golden пере-записывается на
  каждом таске эпика E.
- `yarn test:visual:update` → закоммитить `timeline.png` с кодом таски.

## Verify
`yarn dev` → переключить label-mode из тулбара (full/icon/hidden), нажать add-track
в footer (откроется TrackDialog), включить add-mode из тулбара. Проверить, что в
настройках больше нет переключателя лейблов, а в date-rail — пилюли «Add event».
