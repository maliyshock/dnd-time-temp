# F7 — Общая геометрия/константы, магические числа и лишние пересчёты

**Фаза:** F (финал) · **Зависит от:** — · **Риск:** низкий (рефактор без смены пикселей/поведения)

> **Требования к коду обязательны:** [`CLAUDE.md`](../../CLAUDE.md).
> **Сверка с источником обязательна:** [`ticket-review-principle.md`](../ui-migration/ticket-review-principle.md) —
> утверждения ниже сверены с кодом; при реализации перепроверить, что значения не изменились.

## Проблема
После эпика осталась россыпь дублей и «магических» чисел в логике. F1 просил
«нет копипасты» и «нет магических чисел в местах» — здесь добиваем то, что не
попало в его скоуп (F1 сосредоточился на инлайн-стилях `ui/*` + Toasts).

## Доказательства в коде

### Дублируемые константы/формулы
- `MIN_BAR_W = 14` определён **дважды**: [`Timeline.tsx` (~83)](../../src/components/timeline/Timeline.tsx)
  и [`EventBar.tsx` (~21)](../../src/components/timeline/EventBar.tsx). Место — рядом
  с `ROW_H` в [`geometry.ts`](../../src/components/timeline/geometry.ts).
- Формула ширины бара `Math.max((durSec / SEC_PER_HOUR) * pxPerHour, MIN_BAR_W)`
  повторяется в culling [`Timeline.tsx` (~441)](../../src/components/timeline/Timeline.tsx)
  и в самом баре [`EventBar.tsx` (~75)](../../src/components/timeline/EventBar.tsx).
  → хелпер `barWidth(durSec, pxPerHour)` в `geometry.ts`.
- Строка `(gameSec() % 86400) / 3600` (час дня) повторяется в
  [`Sky.tsx` (~15)](../../src/components/WorldContainer/index.tsx),
  [`SunLayer.tsx` (~29)](../../src/components/WorldContainer/SunLayer.tsx) и вариантом в
  [`App.tsx` (~47)](../../src/App.tsx). → хелпер `hourOfDay(sec)` (в
  `lib/calendar.ts` или `skymath.ts`).

### Магические числа
- `86400`/`3600` вместо уже существующих `SEC_PER_DAY`/`SEC_PER_HOUR`
  ([`lib/calendar.ts`](../../src/lib/calendar.ts)): `Sky.tsx`, `SunLayer.tsx`, `App.tsx`
  (см. выше).
- Именованных констант просят пороги:
  - порог ночи `starAlphaAt(...) > 0.5` — [`App.tsx` (~49)](../../src/App.tsx);
  - порог «прыжка» времени `< 60` — [`Timeline.tsx` (~176)](../../src/components/timeline/Timeline.tsx);
  - снап ghost-курсора `300` (5 мин) — [`Timeline.tsx` (~223)](../../src/components/timeline/Timeline.tsx);
  - показ заголовка бара `w() > 64` — [`EventBar.tsx` (~78)](../../src/components/timeline/EventBar.tsx);
  - обрезка sweep солнца `angle <= 20 || angle >= 330` — [`SunLayer.tsx` (~46)](../../src/components/WorldContainer/SunLayer.tsx).

### Лишние пересчёты
- `starAlphaAt(minuteHour())` считается дважды за игровую минуту:
  [`App.tsx` (~49)](../../src/App.tsx) (`night`) и [`App.tsx` (~117)](../../src/App.tsx)
  (`starAlpha`). `night` вывести из мемо: `() => starAlpha() > NIGHT_ALPHA`.
- `skyAt(hourOfDay())` считается в трёх компонентах независимо:
  [`Sky.tsx` (~16)](../../src/components/WorldContainer/index.tsx),
  [`SunLayer.tsx` (~30)](../../src/components/WorldContainer/SunLayer.tsx),
  [`App.tsx` (~57)](../../src/App.tsx). Мемоизировано (пересчёт раз в минуту), но это
  одна и та же работа — по возможности поднять цвет неба в один источник и передать
  вниз пропом.
- `liveSecOf(w)` вызывается дважды на строку (время + дата) —
  [`WorldsDialog.tsx` (~210)](../../src/components/dialogs/WorldsDialog.tsx). Посчитать
  один раз на строку.

## Цель
Общие метрики и формулы таймлайна — в `geometry.ts`; час дня — единый хелпер;
магические числа логики — именованные константы; дублирующиеся/лишние вычисления
устранены. Пиксели и поведение — без изменений.

## Шаги
1. Перенести `MIN_BAR_W` и добавить `barWidth()` в `geometry.ts`; переиспользовать
   в `Timeline`/`EventBar`.
2. Добавить `hourOfDay(sec)` и заменить `86400`/`3600` на `SEC_PER_DAY`/`SEC_PER_HOUR`
   в `Sky`/`SunLayer`/`App`.
3. Завести именованные константы для перечисленных порогов (рядом с местом
   использования, как принято в файле).
4. `night` вывести из `starAlpha`; `liveSecOf` — один вызов на строку; по
   возможности поднять `skyAt` в единый источник.
5. `yarn typecheck` + визуальная регрессия.

## Done when
- Нет дубля `MIN_BAR_W`; ширина бара считается одной функцией.
- В `Sky`/`SunLayer`/`App` нет `86400`/`3600`; час дня — общий хелпер.
- Перечисленные пороги вынесены в именованные константы.
- `night` не вызывает `starAlphaAt` повторно; `liveSecOf` — один вызов на строку.
- `yarn typecheck` / `yarn build` зелёные; golden первого экрана не дрейфует.

## Снимок (см. ui-migration.md §Протокол визуальной проверки)
Чистый рефактор — **пиксели не меняются**. Гонять `yarn test:visual` как gate;
любой дрейф против golden валит тикет.

## Verify
`yarn test` зелёный. `yarn dev` → таймлайн (ширины/culling баров, ghost-курсор,
центрирование), небо/солнце/звёзды по циклу дня, список миров (время+дата в
строках) — визуально и по поведению идентично.
