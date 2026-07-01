# E1b1 — Таймлайн: полный паритет с time-tracker (размеры + тулбар)

**Фаза:** E · **Зависит от:** E1a, E1b · **Риск:** высокий

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) —
> лаконичные комментарии, человекопонятные имена (без односимвольных).

## Контекст

E1b («линейка + сетка + строки») закоммичен (`92a540b`). После него в рабочем
дереве (НЕ закоммичено) уже сделан пасс визуальной подгонки:

- линейка часов — **сверху**, date-rail перенесён **под неё** внутрь скролл-области
  (порядок как в time-tracker: `TimeRuler → CursorHolder → tracks`);
- лейблы треков **сплющены**: убрано `border-radius`, добавлена правая тень
  `box-shadow: 5px 0 4px rgba(0,0,0,.1)`;
- убрана плотная `repeating-linear-gradient`-сетка; вместо неё — вертикали только
  на **границах суток** (`.dayDivider`);
- дата в **sentence-case** (снят `text-transform: uppercase` / `letter-spacing`);
- golden `timeline.png` перезаписан.

Заказчик проверил и указал, что **всё ещё не похоже на time-tracker**. По его
явному решению — **«ВСЕ КАК В TIME TRACKER»** — эта таска **переопределяет**
«Жёсткое ограничение» E1b (не менять `ROW_H`/`LABEL_W`/геометрию) и решение E1a
(текстовый `Segmented` вместо иконок). Это санкционировано заказчиком; после
реализации обнови памятки решений E1a/E1b.

## Замеренные расхождения (DOM обоих приложений, viewport 1280×900)

| Элемент | time-tracker | демка сейчас | источник TT |
|---|---|---|---|
| Высота трека | **40px** | 70px (`ROW_H`) | `src/constants.ts:233` `TRACK_HEIGHT = 40` |
| Ширина лейблов `full` | **256px** | 184px (`LABEL_W.full`) | `TrackName.tsx` `full: "max-w-64"` (16rem) |
| Ширина лейблов `icon` | **56px** | 64px (`LABEL_W.icon`) | `icon: "max-w-14"` (3.5rem) |
| Ширина лейблов `hidden`/`none` | **0px** | 24px (`LABEL_W.hidden`) | `none: "max-w-0 px-0"` |
| Шрифт часов линейки | **16px** | 12px (`.rulerValue`) | наследует `--fontSizeBase`, TT рендерит 16px |
| Шрифт даты | **16px** | 13px (`.railLabel`) | `.cursor-holder__date-traveler` 16px |
| Тулбар | 3 иконки-тумблера + `+` + указатель | текстовый `Segmented` + `+` | `timeline/index.tsx` header |

Лейблы (радиус=0, тень, паддинг `0 16px`, шрифт 16px, вес 400) — **уже совпали**.

Плотность линейки НЕ трогаем: демка держит фикс. 24ч во вьюпорте (~44px/час против
240px/час в TT) — это viewport-математика (`viewStartSec`/`pxPerHour`/`xOf()`),
которую E1b запрещает менять и здесь она остаётся. Следствие: 16px-числа часов на
плотной линейке могут встать тесно — проверить, что не наезжают на тики; при
конфликте приоритет за «как в TT» (16px), тесноту принять.

## Источник (time-tracker)

- `src/constants.ts` — `TRACK_HEIGHT = 40`.
- `src/components/timeline/components/tracks/TrackName.tsx` — `trackLabelModeVariants`
  (`full: max-w-64`, `icon: max-w-14`, `none: max-w-0 px-0`), шрифт/паддинги лейбла.
- `src/components/timeline/index.tsx` (header) — тулбар: `ToggleGroup` из трёх
  `ToggleGroupItem` (lucide `EyeClosed`→none, `EllipsisVertical`→icon, `List`→full),
  затем `Toggle` `Plus`→add и `SHDButton` `Signpost`→«центрировать на now».
  Блок `Work in progress` — заглушка TT, **не переносить**.
- `src/index.css` — `--fontSizeBase`, `--font-dyna`.

## Цель-файлы (этот проект)

- `src/components/timeline/Timeline.tsx` — константы `ROW_H` (70→40) и `LABEL_W`
  (`{ full: 256, icon: 56, hidden: 0 }`); перерисовать тулбар с `Segmented` на три
  иконки-тумблера + `+` (+ опц. кнопка «центрировать» через `centerOnNow`).
  Учесть, что смещения add-режима/edge — `RULER_H + RAIL_H` (уже так).
- `src/components/timeline/Timeline.module.scss` — `.rulerValue` font-size 12→16,
  `.railLabel` font-size 13→16; при необходимости стили новых иконок-тумблеров
  (переиспользовать `.toolBtn` / `.toolBtnActive`).
- `src/components/ui/icons.tsx` — добавить недостающие kind'ы: `eye-off`,
  `ellipsis-v`, `list` (пути из lucide `EyeClosed`/`EllipsisVertical`/`List`);
  опц. `signpost` для центрирования.
- `Segmented.tsx` — компонент остаётся (используется в других местах), из тулбара
  таймлайна убирается.

## Открытые риски (решить при реализации)

1. **Высота панели.** `PANEL_H = 470` жёстко задаёт высоту корня панели
   (`Timeline.tsx:66`, применяется как `style height`). При `ROW_H=40` и 4 треках
   график = 160px против 280px — в фиксированной панели образуется пустота под
   «Add new track». В TT высота панели **растёт по контенту**. Решение: либо снять
   фикс `PANEL_H` (пусть панель тянется по контенту, как в TT), либо уменьшить его.
   Свериться с раскладкой первого экрана (`App.module.scss`, памятка
   `first-screen-5050-layout`) — таймлайн ниже сгиба, не должен ломать 50/50.
2. **`hidden`→0.** Колонка лейблов исчезает в режиме hidden (как в TT). Проверить,
   что `chartW()` и клики по трекам корректны при нулевой колонке.
3. **Тесные 16px-числа** на 44px/час — см. выше.

## Done when

- Высота трека, ширины колонки лейблов (все 3 режима), шрифты линейки и даты,
  тулбар — визуально совпадают с time-tracker.
- Wheel-pan, sticky day-label, три режима лейблов, add-режим (подсветка строки),
  off-screen «now»-пилюля — работают как прежде.
- Нет пустот/сломанной раскладки панели после укорочения строк.

## Снимок

- Тот же `data-testid="timeline"`; пере-записать golden `timeline.png`:
  `yarn test:visual:update:one -g "timeline — panel shell"`, закоммитить с кодом.

## Verify

- Эталон: в `../time-tracker` запустить `npx vite --port 5174 --strictPort`,
  снять таймлайн, сверить размеры/тулбар 1:1 (замер через `getBoundingClientRect`,
  не на глаз).
- Демка `:5173`: колесом панорамировать, проверить подписи дней/часов, все три
  режима лейблов, add-режим, границы суток.
- `npx tsc -b` — чисто. Юнит-тесты: падают только 3 skymath (стейл-голдены палитры
  B1, к таймлайну не относятся — памятка `stale-b1-palette-goldens`).

## После реализации

- Обнови памятки: `e1a-timeline-shell-decisions` (тулбар: иконки, не `Segmented`) и
  `e1b-...` (сняты локи `ROW_H`/`LABEL_W` по решению заказчика).
