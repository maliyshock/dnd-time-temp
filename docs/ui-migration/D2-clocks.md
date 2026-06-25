# D2 — Часы

**Фаза:** D · **Зависит от:** A1 · **Риск:** средний

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) — лаконичные комментарии и человекопонятные имена переменных (без односимвольных).

## Цель
Переодеть блок часов (`ClockBlock`) под `clocks/` из time-tracker: вид цифрового
табло часы:минуты:секунды (+ AM/PM), и интеракцию смены времени
прокруткой/перетаскиванием разряда — на проводке demo.

## Жёсткое ограничение
ТОЛЬКО UI. Источник времени — `formatClock(nowSec(), timeFormat)`; изменение
времени идёт **только** через существующие `store.stepTime` / `store.setTime`
(см. как `StepsPanel`/date-picker их зовут). Парсинг/форматирование берём из
`lib/calendar.ts`, не из time-tracker. zustand/хуки time-tracker не тащим.

## Источник (time-tracker)
- `src/components/clocks/index.tsx` + `clocks.scss`.
- `src/components/clocks/components/TimeItem.tsx` — разряд с прокруткой (вид +
  жест). Логику перепривязать на `stepTime`.
- `src/utils/time/getMeridiemLabel.ts` — если нужен AM/PM-лейбл (в demo уже есть
  формат в `calendar.ts` — сверить, дублировать не надо).

## Цель-файлы (этот проект)
- `src/components/ClockBlock.tsx` — переодеть вид; пропсы `clock, date, running,
  night` сохранить. Добавить жест смены разряда → `onStep`/`stepTime`
  (прокинуть колбэк из `App.tsx`, если его ещё нет, по образцу `StepsPanel`).
- Новый `src/components/ClockBlock.module.scss`.

## Сигналы/пропсы (НЕ трогаем)
`formatClock`, `running`, `night`; мутации времени — `store.stepTime`/`setTime`.

## Шаги
1. Сверить вид табло time-tracker (шрифт/размеры/разделители/мигание двоеточия).
2. Перенести в `ClockBlock.module.scss`.
3. Перенести жест прокрутки разряда, привязать на `stepTime(±unit)`.
4. Проверить, что 12/24ч-формат из настроек уважается.

## Done when
- Табло выглядит как в time-tracker; формат 12/24ч из настроек.
- Прокрутка/drag разряда меняет время через `stepTime`/`setTime`.

## Снимок (см. ui-migration.md §Протокол визуальной проверки)
- `data-testid="clock-block"` — **уже** заведён, golden `clock-block.png` уже
  снимается в `tests/visual/first-screen.spec.ts`. После переноса вида просто
  пере-записать baseline.
- `yarn test:visual:update` → обновить `clock-block.png`, закоммитить с кодом таски.

## Verify
`yarn dev` → табло идёт; крутануть часы/минуты — время меняется, таймлайн и небо
реагируют; переключить формат в Settings — табло перестраивается.
