# B2 — Звёзды

**Фаза:** B · **Зависит от:** A1 · **Риск:** низкий-средний

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) — лаконичные комментарии и человекопонятные имена переменных (без односимвольных).

## Цель
Переодеть звёздное поле под `stars/` из time-tracker (вид звёзд, твинкл,
плотность/распределение), сохранив проводку видимости и паузы.

## Жёсткое ограничение
ТОЛЬКО UI. Видимость по-прежнему от `settings.showStars` + `night`/`starAlphaAt`;
пауза анимаций — через существующий `[data-paused]` (см. `global.scss`).

## Источник (time-tracker)
- `src/components/stars/index.tsx`, `Star.tsx`, `stars.scss`, `star.scss`.
- `src/utils/getStarsAmount.ts`, `src/utils/getRandomNum.ts`, `shuffle.ts` — если
  нужны для раскладки/количества (можно перенести в `lib/` как чистые функции —
  это UI-хелперы отрисовки, не доменная логика).

## Цель-файлы (этот проект)
- `src/components/sky/StarField.tsx` — переодеть рендер звёзд; пропсы
  `w, h, alpha, running` сохранить.
- Новый `src/components/sky/StarField.module.scss`; keyframes твинкла —
  переиспользовать существующие `star-twinkle`/`star-glitch` из `global.scss`.

## Сигналы/пропсы (НЕ трогаем)
`StarField` props (`w, h, alpha, running`), монтаж под `<Show when={showStars()}>`
в `Sky.tsx`.

## Шаги
1. Сверить вид звёзд time-tracker (размеры/яркость/мерцание/частота глитча).
2. Перенести раскладку и стили в `StarField` + модуль.
3. Проверить появление ночью и заморозку анимации на паузе.

## Done when
- Звёзды выглядят как в time-tracker, появляются ночью, гаснут днём.
- На паузе мерцание стоит (`[data-paused] .star`).

## Снимок (см. ui-migration.md §Протокол визуальной проверки)
- `data-testid="star-field"` на контейнере звёзд; golden `star-field.png` (клип
  по элементу).
- **Важно:** `freeze` по умолчанию фиксирует дневное время (≈11:42) — звёзд не
  видно. Для снимка перевести время на ночь в спеке (`store.setTime` после
  загрузки). Сид звёзд уже детерминирован (`Math.random → 0.42` в `freeze`).
- `yarn test:visual:update` → закоммитить с кодом таски.

## Verify
`yarn dev` → ночь: звёзды видны и мерцают; Space (пауза) → мерцание замирает;
день: звёзд нет.
