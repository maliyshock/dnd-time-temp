# A0 — Инфраструктура стилей

**Фаза:** A (фундамент) · **Зависит от:** — · **Блокирует:** всё · **Риск:** низкий

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) — лаконичные комментарии и человекопонятные имена переменных (без односимвольных).

## Цель
Завести SCSS Modules + глобальный SCSS-слой и задокументировать конвенцию стилей,
по которой пойдут все следующие таски. Сам по себе экран визуально **не меняет** и
ни один существующий компонент не переодевает. Первый реальный образец конвенции —
A1 (Header); до него вид кнопок/UI-китов не трогаем (их дизайн ещё не зафиксирован,
зачистка — в F1).

## Жёсткое ограничение
ТОЛЬКО UI. Логику (`state/*`, `lib/*`, `audio/*`) не трогаем. `styles/tokens.ts`
оставляем — он нужен для canvas-цветов планеты; дублируем его DOM-значения в SCSS,
а не удаляем.

## Источник (time-tracker — что переносим как ориентир)
- `src/scss/variables.scss` — токены как CSS-переменные (`--sky`, `--blue`, …) и
  z-index-слои (`--world-layer` и т.п.), плюс приём `@each` для `.bg-*`.
- `src/scss/mixins.scss` — брейкпоинт-миксины (`for-tablet-portrait-up` и пр.).
- `src/scss/common.scss`, `src/index.css` — ресет/база.

## Цель-файлы (этот проект)
- Новый `src/styles/tokens.scss` — CSS-переменные из `src/styles/tokens.ts` (`FP`
  + `EVENT_PALETTE` → `--fp-ink`, `--fp-yellow`, `--ev-tomato-bg`, …) и слои.
- Новый `src/styles/global.scss` — перенести содержимое `src/styles/global.css`
  (reset, `input[type=number]` правки, keyframes `star-twinkle`/`star-glitch`/
  `dialog-pop`/`scrim-fade`/`drawer-slide`/`toast-drop`, `prefers-reduced-motion`).
- Новый `src/styles/_mixins.scss` — брейкпоинты/утилиты (по образцу time-tracker).
- `src/index.tsx` — импорт `./styles/global.scss` и `./styles/tokens.scss`.
- `vite.config.ts` — при необходимости `css.preprocessorOptions.scss`.
- Удалить `src/styles/global.css` после переноса (заменён на `.scss`).
- Компилятор Sass (`sass-embedded`) **уже** в devDependencies — `yarn add` не нужен.

## Конвенция (документируется, не применяется в A0)
Образец, по которому пойдут таски: `Component.module.scss` →
`import styles from "./Component.module.scss"` → `class={styles.root}`, динамика — через
инлайн `style={{ "--x": v }}` + `var(--x)` в SCSS. В A0 **не переодеваем** ни один
существующий компонент: вид кнопок/UI-китов ещё не решён (в time-tracker их две, в
dnd-time свои), это создало бы эталон с непринятым дизайном. Первый живой пример
конвенции — Header в A1; чистка инлайнов UI-китов — в F1.

## Шаги
1. Создать `tokens.scss`, `global.scss`, `_mixins.scss`.
2. Подключить в `index.tsx`, убрать импорт старого `global.css`, удалить его.
3. Smoke-проверка конвейера: `yarn build` компилирует `.scss`/`.module.scss` без
   ошибок, экран идентичен прежнему (никакой компонент не переодевали).
4. `yarn typecheck && yarn build`.

### Шрифты (см. ui-migration.md §Шрифты)
- DynaPuff 400/500/600/700 (woff2, OFL) в `src/assets/fonts/dyna-puff/`,
  `@font-face` в глобальном слое. **[сделано]**
- Токен `FP.fontDisplay` (DynaPuff с фолбэком на Fredoka); body-текст — `FP.font`
  (Fredoka). При переносе в `tokens.scss` завести парную CSS-переменную
  (напр. `--font-display`). **[FP.fontDisplay сделан]**
- Display-текст первого экрана использует display-шрифт; body остаётся Fredoka.

## Done when
- Сборка идёт, экран выглядит **пиксель-в-пиксель** как до таска (ничего не
  переодевали — глобальный слой просто переехал из `.css` в `.scss`).
- В `:root` доступны CSS-переменные токенов; `global.css` удалён.
- Конвейер SCSS Modules собирается (`*.module.scss`-импорт компилируется без
  ошибок); сама конвенция применяется впервые на A1.

## Снимок (см. ui-migration.md §Протокол визуальной проверки)
A0 не добавляет и не переодевает слой первого экрана — собственного golden нет,
baseline не записываем. Автоматический визуальный gate стартует с A1 (Header).

## Verify
`yarn dev` → открыть, сверить, что экран идентичен прежнему (фон/часы/таймлайн на
местах, шрифты не поехали). `yarn typecheck` и `yarn build` зелёные.
