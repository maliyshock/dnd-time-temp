# A1e — Первый экран: дословная сетка time-tracker (правка A1/A1c)

**Фаза:** A · **Зависит от:** A1, A1c · **Блокирует:** C2/D1 (центрирование солнца/облаков) · **Риск:** низкий

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) — лаконичные комментарии и человекопонятные имена переменных (без односимвольных).

## Почему
Прошлые правки ([A1](./A1-layout-shell.md), [A1c](./A1c-row-order.md)) оставили
первый экран в полусобранном виде: ряд «часы | планета» был свёрстан голыми
`<div>` без сетки, а композиция держалась на компромиссе A1c (`ClockBlock`
внутри `Sky`). Юзер потребовал перенести структуру time-tracker **дословно,
включая адаптивность**, и разрешил трогать `App.tsx` (только UI). Обоснование
запрета A1c (вынос `ClockBlock` сломает измерение центра планеты) к этому моменту
**протухло**: `measure`/`cx`/`cy` в [`Sky.tsx`](../../src/components/sky/Sky.tsx)
давно закомментированы, а ⌘-панель якорится на теле первого экрана, не на планете.

## Что сделано

### 1. Структура ряда — настоящий `layout__body` 50/50
- [`App.tsx`](../../src/App.tsx): `ClockBlock` вынесен из `children` у `Sky` в
  отдельный `<section class={clocksContainer}>`; `Sky` — в
  `<section class={worldContainer}>`; обе секции внутри `<div class={body}>`.
  Соответствует [`time-tracker/src/App.tsx`](../../../time-tracker/src/App.tsx)
  (`layout__body` → `clocks-container` затем `world-container`).
- [`App.module.scss`](../../src/App.module.scss): перенесены `.body` (=
  `layout__body`), `.clocksContainer`, `.worldContainer` из
  [`time-tracker/src/layout.scss`](../../../time-tracker/src/layout.scss):
  - мобайл: колонка, часы сверху, планета по центру под ними;
  - ≥900px: `flex-direction: row`, две колонки 50/50 — часы слева
    (`justify-content: flex-end`), планета справа (`justify-content: center`).
- [`Sky.tsx`](../../src/components/sky/Sky.tsx): убраны проп `children` и пустые
  обёртки ряда; `Sky` рендерит только слои (`SunLayer`/`Clouds`) и `Planet`.
- [`Sky.module.scss`](../../src/components/sky/Sky.module.scss): `.sky` стал
  центрирующей обёрткой планеты (был `flex: 1` для старого sky-band).
- [`tokens.scss`](../../src/styles/tokens.scss): добавлен `--layout-main: 10`
  (на него ссылается `.worldContainer`, как в эталоне).

### 2. Скролл-модель — контейнер уважает контент
Старый шелл (`html, body { height:100%; overflow:hidden }`, `.app { height:100%;
overflow:hidden }`) втискивал header+sky+timeline в один экран — планета 500px
не помещалась и **наслаивалась** на таймлайн. Приведено к time-tracker
(`.layout { min-height: 100dvh }`, страница скроллится):
- [`global.scss`](../../src/styles/global.scss): `html, body` → `min-height:
  100%; overflow-x: hidden` (вертикальный скролл разрешён); `#root` → `min-height:
  100%`.
- [`App.module.scss`](../../src/App.module.scss): `.app` → `min-height: 100dvh`
  без `overflow:hidden`; у `.body` снят `min-height: 0` (уважает высоту планеты).

Итог: первый экран — hero (часы+планета), таймлайн ниже сгиба; элементы не
наслаиваются.

## Жёсткое ограничение
ТОЛЬКО UI/раскладка. Не трогали стор/тикер/хоткеи/диалоги/проводку пропсов;
размер планеты (320/500px) и `planetSize`-memo (питает только облака) — как в A1c.

## Done when
- Часы слева, планета справа (≥900px, 50/50); на мобайле часы над планетой. ✔
- Планета не наслаивается на таймлайн ни на одном брейкпоинте; страница
  скроллится, горизонтального скролла нет. ✔
- `yarn typecheck` и `yarn build` зелёные. ✔ (попутно убраны 2 пред-существующие
  ошибки typecheck — неиспользуемые сеттеры `setH`/`setSoundOn`.)

## Verify
`yarn dev` → ≥900px часы слева / планета справа; <900px часы над планетой;
скролл вниз — таймлайн под hero, наслоений нет. Клик по планете и смена времени
работают.

## Снимок
Полноэкранная раскладка первого экрана меняется → при стабилизации голденов (F1)
перезаписать `sky.png` / `sky-night.png`. Покомпонентные `planet.png` /
`clock-block.png` (клип по элементу) не меняются.

## Вне объёма
Центрирование солнца/облаков (`cx/cy` сейчас `() => 0`) — за C2/D1. Размер
шрифта часов на узких экранах (66px, упирается в края) — отдельная правка табло.
