# C2 — Аура + облака

**Фаза:** C · **Зависит от:** C1 · **Риск:** средний

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) — лаконичные комментарии и человекопонятные имена переменных (без односимвольных).

## Цель
Перенести ауру вокруг планеты и облака на орбитах из time-tracker, заменив
текущие `Clouds`/свечение demo.

## Жёсткое ограничение
ТОЛЬКО UI. Орбиты/фазы по-прежнему от `animSec`/`gameSec`; цвет ауры — от
`auraColor` (= цвет низа неба). `state/*` не трогаем.

## Источник (time-tracker)
- `src/components/aura/index.tsx` + `aura.scss`.
- `src/components/world/world.scss` — `.world-orbit`, генерация
  `.world-orbit--start-#{i*10}` через `@for`, keyframes `world-orbit-spin`.
- `src/components/world/components/CloudController.tsx` — раскладка облаков.

## Цель-файлы (этот проект)
- `src/components/sky/Clouds.tsx` — переодеть; пропсы `animSec, gameSec, cx, cy,
  planetSize, zBehind, zFront` сохранить (z-индексы переплетаются с планетой).
- Новый `src/components/sky/Clouds.module.scss` (орбиты через `@for`, угол —
  CSS-переменная `--start-angle`).
- Ауру можно встроить в `Planet`/`Clouds` или отдельным под-компонентом
  `Aura.tsx` + модуль; цвет — `style={{ "--aura-color": auraColor() }}`.

## Сигналы/пропсы (НЕ трогаем)
Пропсы `Clouds`, передача `auraColor` из `Sky.tsx`, `[data-paused]` для заморозки.

## Шаги
1. Перенести орбиты и keyframes в `Clouds.module.scss`.
2. Аура: scale/прозрачность как в оригинале (`scaleUp`, `transparencyStart`),
   цвет через CSS-переменную.
3. Проверить вращение облаков, заморозку на паузе, центрирование на планете.

## Done when
- Облака идут по орбитам вокруг планеты; аура цвета неба.
- На паузе всё замирает; при ресайзе центрируется на планете.

## Снимок (см. ui-migration.md §Протокол визуальной проверки)
- `data-testid="aura-clouds"` на контейнере ауры/облаков (оборачивает планету);
  golden `aura-clouds.png` (клип по элементу). Снимок включает планету — это ок,
  слои переплетены по z.
- `yarn test:visual:update` → закоммитить с кодом таски.

## Verify
`yarn dev` → облака вращаются вокруг планеты (часть спереди, часть сзади), аура
меняет цвет с временем суток, Space замораживает.
