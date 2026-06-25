# Промпт для агента — таска A0

```text
Ты выполняешь ОДНУ таску миграции UI в /Users/denis/Projects/dnd.time.demo
(SolidJS). Задача — A0 «Инфраструктура стилей». Это ФУНДАМЕНТ: экран не меняется
пиксельно, ни один компонент не переодевается.

# Прочитать первым (целиком)
1. docs/ui-migration.md — «Жёсткое ограничение: ТОЛЬКО UI», «Конвенция стилей»,
   «Шрифты», «Протокол визуальной проверки».
2. docs/ui-migration/A0-styling-infra.md — сама таска. Делай строго по ней.

# Жёсткое ограничение
ТОЛЬКО визуальный слой. НЕ трогаешь src/state/*, src/lib/*, src/audio/*,
src/analytics.ts, src/workers/*. styles/tokens.ts НЕ удаляешь — его DOM-значения
дублируешь в SCSS.

# Источник-ориентир
React-проект time-tracker в /Users/denis/Projects/time-tracker: src/scss/
variables.scss, mixins.scss, common.scss, src/index.css. Берёшь только
структуру/SCSS/токены — без React, zustand, Tailwind.

# Уже сделано — не повторяй
- sass-embedded уже в devDependencies (НЕ запускай yarn add).
- DynaPuff уже в src/assets/fonts/dyna-puff/, @font-face в global.css, токен
  FP.fontDisplay в tokens.ts. Сохрани их при переносе в SCSS.

# Объём A0
- Создать src/styles/{tokens.scss, global.scss, _mixins.scss}.
- Подключить global.scss + tokens.scss в src/index.tsx, убрать импорт и УДАЛИТЬ
  src/styles/global.css.
- НЕ переодевать никакой существующий компонент (вид кнопок/UI ещё не решён —
  это F1). Конвенцию только зафиксировать в коде минимальным рабочим примером,
  если нужно доказать сборку *.module.scss.

# Снимок
A0 не добавляет/не переодевает слой — golden НЕ записываешь. Visual-gate с A1.

# Definition of done
- yarn typecheck и yarn build зелёные.
- Экран пиксельно идентичен прежнему; global.css удалён; CSS-переменные токенов
  в :root; конвейер SCSS Modules собирается.

Не выходи за рамки A0. Замеченную работу из других тасок не делай — отметь в отчёте.
```
