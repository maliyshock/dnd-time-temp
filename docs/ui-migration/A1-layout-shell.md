# A1 — Каркас layout + Header

**Фаза:** A · **Зависит от:** A0 · **Блокирует:** B/C/D/E · **Риск:** низкий

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) — лаконичные комментарии и человекопонятные имена переменных (без односимвольных).

> ⚠️ **Хедер-часть переоткрыта в [A1b](./A1b-header-port.md).** Каркас (layout) и
> снятие инлайнов сделаны; но `Header` был сведён к виду демо/design-doc, а не к
> эталону time-tracker — это исправляет A1b. DoD #1 ниже в части хедера считается
> закрытым через A1b.

## Цель
Перенести сетку первого экрана (header / sky-band / timeline-footer / контент) и
шапку из time-tracker. Поведение и состав компонентов не меняем — только рама и
её стили, снимаем инлайн-стили с корня `App` и с `Header`.

> Это **первый реальный образец конвенции стилей** (A0 её только задокументировал,
> ничего не переодевая). `App.module.scss` / `Header.module.scss` + динамика через
> `style={{ "--x": v }}` → `var(--x)` здесь становятся референсом для B/C/D/E.

## Жёсткое ограничение
ТОЛЬКО UI. Не трогаем создание стора/тикера и всю обвязку в `App.tsx`
(`createAppStore`, хоткеи, диалоги, проводку пропсов в Sky/Timeline/Header).

## Источник (time-tracker)
- `src/layout.scss` — сетка `.layout`, `.layout__header/__body/__clocks-container/
  __world-container/__footer`, `.main-wrapper`, `.content-wrapper`.
- `src/App.tsx` — порядок секций первого экрана.
- `src/components/header/index.tsx` + `header.scss` — шапка.

## Цель-файлы (этот проект)
- `src/App.tsx` — корневой `<div style={{...gradient}}>` (App.tsx:153-162) и
  обёртку sky-band (App.tsx:178-186) перевести на классы из нового
  `App.module.scss`. Градиент оставить через `style={{ "--sky-gradient": gradient() }}`
  и читать `var(--sky-gradient)` в SCSS.
- Новый `src/App.module.scss`.
- `src/components/Header.tsx` + новый `Header.module.scss` — снять инлайн-стили,
  переодеть в вид time-tracker, сохранив пропсы (`worldName, dateText, night,
  soundOn, onOpenWorlds, onOpenDatePicker, onToggleSound, onOpenSettings`).

## Сигналы/пропсы (НЕ трогаем)
`gradient()`, `night`, и все пропсы `Header` / композиция `Sky`+`Timeline` в `App`.

## Шаги
1. Прочитать `time-tracker/src/layout.scss` и `header/*`.
2. Создать `App.module.scss`, перенести сетку, заменить инлайн-стили корня.
3. Переодеть `Header` в модуль.
4. Проверить, что диалоги/StepsPanel/таймлайн на местах.

## Done when
- Раскладка совпадает с time-tracker (header сверху, sky по центру, timeline снизу).
- Градиент дня по-прежнему живой (меняется со временем).
- Инлайн-стилей в корне `App` и в `Header` нет (кроме динамических CSS-vars).

## Снимок (см. ui-migration.md §Протокол визуальной проверки)
- Шапка: `data-testid="app-header"` на корне `Header`; golden `header.png` (клип
  по элементу).
- Каркас целиком — это будущий полноэкранный `first-screen.png`; сейчас его **не**
  фиксируем (вокруг ещё старый UI), стабилизируем на F1.
- `yarn test:visual:update` → закоммитить `header.png` с кодом таски.

## Verify
`yarn dev` → сверить раскладку и шапку; промотать время (date picker) — градиент
и дата в шапке обновляются. `yarn build` зелёный.
