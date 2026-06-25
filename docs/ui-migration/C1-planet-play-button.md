# C1 — Планета + кнопка play

**Фаза:** C (самый крупный) · **Зависит от:** A1 · **Риск:** средний

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md) — лаконичные комментарии и человекопонятные имена переменных (без односимвольных).

## Цель
Заменить процедурную/canvas-планету demo на вид `world/` из time-tracker:
атмосфера + вращающийся слой `ground`, круглая кнопка play/stop по центру,
растровые ассеты. Это «лицо» экрана — главный визуал, который не устраивал.

## Жёсткое ограничение
ТОЛЬКО UI. Клик по планете по-прежнему зовёт `onTogglePlay` (→ `store.toggleRunning`
+ звук), вращение/пауза — от `running`. Ничего в `state/*` не меняем.

## Источник (time-tracker)
- `src/components/world/index.tsx` + `world.scss` (атмосфера, `.world__block.spin`,
  `.world__button`, иконка play/stop, keyframes `spin`/`world-atmosphere-appear`).
- Ассеты: `src/assets/small_world/{ground.webp,ground_mob.webp,atmo.webp,
  atmo_mob.webp}` (+ `src/assets/face.png` если используется планетой).
- Иконки play/stop: `src/components/ui/icons/{Play,Stop}.tsx`.

## Цель-файлы (этот проект)
- Скопировать ассеты в `src/assets/` этого проекта.
- `src/components/sky/Planet.tsx` — переписать рендер на picture/img + кнопку;
  пропсы `size, gameSec, running, onToggle, auraColor` сохранить (auraColor нужен
  C2). Состояние паузы анимации — через `style={{ "--anim-state": running() ? "running" : "paused" }}`.
- Новый `src/components/sky/Planet.module.scss` (перенести `.world*` правила).
- Иконки play/stop как маленькие Solid-компоненты в `components/ui/icons.tsx`.

## Сигналы/пропсы (НЕ трогаем)
`Planet` props и вызов `onToggle` из `Sky.tsx`; центрирование/измерение планеты в
`Sky.tsx` (`planetWrapRef`, `planetSize`).

## Шаги
1. Скопировать ассеты, добавить `<source media>` для desktop/mobile как в оригинале.
2. Перенести разметку и `world.scss` → `Planet.module.scss`.
3. Завести `--anim-state` от `running()`; hover/active эффекты кнопки.
4. Проверить клик = play/pause, вращение и заморозку на паузе.

## Done when
- Планета выглядит как в time-tracker (атмосфера + текстура + кнопка).
- Клик ставит/снимает паузу; на паузе вращение замирает.
- `size`/центрирование из `Sky.tsx` работают (солнце/облака в C2/D1 встанут на центр).

## Снимок (см. ui-migration.md §Протокол визуальной проверки)
- `data-testid="planet"` на корне планеты; golden `planet.png` (клип по элементу).
  Демо-сид стоит на паузе → вращение заморожено, кадр детерминирован.
- `yarn test:visual:update` → закоммитить `planet.png` (и ассеты) с кодом таски.

## Verify
`yarn dev` → клик по планете переключает play/stop (иконка меняется), текстура
крутится, на паузе стоит. `yarn build` зелёный (ассеты подхватились).
