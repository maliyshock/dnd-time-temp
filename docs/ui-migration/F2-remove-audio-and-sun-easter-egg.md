# F2 — Удалить звук и пасхалку солнца

**Фаза:** F (чистка) · **Зависит от:** D1 (солнце) · **Риск:** низкий

> **Требования к коду обязательны:** [`../code-requirements.md`](../code-requirements.md).

## Цель
Полностью убрать звуковую подсистему из приложения и убрать у солнца пасхалку
(лицо + счётчик кликов). Солнце остаётся чисто декоративным (диск, свечение,
корона, аура), без клика и без звука.

## Контекст (важно перед началом)
Звук в приложении **сейчас и так не играет**: единственный вызов
`setSoundEnabled(true)` находится в закомментированном блоке
[`src/App.tsx:126-139`](../../src/App.tsx) (`toggleSound`). Значит
`AudioContext` никогда не создаётся, `isSoundEnabled()` всегда `false`, а все
функции `sfx.ts` — no-op. Поэтому удаление — это чистка мёртвого кода плюс снятие
нефункциональной кнопки звука и клика по солнцу; на текущее поведение это почти не
влияет (меняется только UI: уходит кнопка звука в шапке, солнце перестаёт быть
кликабельным).

## Объём 1 — удалить звук целиком

### Удалить директорию аудио
- `src/audio/engine.ts`
- `src/audio/sfx.ts`
- `src/audio/music.ts`

### Вычистить вызовы (call sites)
- `src/App.tsx`
  - импорты `setPausedEffect` (`audio/engine`) и `playPauseDrop, uiClick`
    (`audio/sfx`) — строки 14-15.
  - `playPauseDrop()` в `togglePlay` — строка 105.
  - `createEffect(() => setPausedEffect(!store.running()))` — строка 109
    (эффект «замороженного мира» был только для звука).
  - `uiClick()` в `onOpenSettings` — строка 193.
  - закомментированный блок `toggleSound` — строки 126-139.
  - сигнал `const [soundOn] = createSignal(false)` — строка 92; пропсы
    `soundOn={soundOn}` (188) и `onToggleSound={() => {}}` (191) при передаче в
    `Header`.
- `src/components/StepsPanel.tsx` — импорт `timeBeep` (стр. 10) и вызов
  `timeBeep()` в `step` (стр. 51).
- `src/components/sky/Clouds.tsx` — импорт `cloudClick` (стр. 4) и
  `onMouseDown={() => cloudClick()}` у `<img>` (стр. 75): убрать обработчик
  (сам `onMouseDown` целиком).
- `src/components/sky/SunLayer.tsx` — импорт `scream, sunFire` (см. Объём 2).

### Шапка (кнопка звука)
- `src/components/Header.tsx` — удалить `<button aria-label="turn sound …">` с
  `<Sound />` (строки ~45-52), пропсы `soundOn` (стр. 12) и `onToggleSound`
  (стр. 15), импорт `Sound` (строка 3, оставив `Gear`). В тулбаре остаётся только
  шестерёнка настроек.
- `src/components/ui/header-icons.tsx` — удалить экспорт `Sound`, если он больше
  нигде не используется (проверить `grep`).

> В `SettingsDrawer` отдельной настройки звука нет — там трогать нечего.

## Объём 2 — убрать пасхалку солнца
В `src/components/sky/SunLayer.tsx` (добавлено в D1) удалить:
- импорт `scream, sunFire`;
- константы `FACE_CLICKS`, `FACE_DURATION_MS`, `COUNTER_RESET_MS`;
- сигнал `showFace`, переменные `clickCount`/`faceTimer`/`resetTimer`,
  `onCleanup` для таймеров, функцию `handleClick`;
- `onMouseDown={handleClick}` у `.body`;
- класс `.face` у желтка (`classList`), оставив просто `class={styles.yolk}`.

В `src/components/sky/SunLayer.module.scss`:
- из `.yolk` убрать `cursor: pointer`, `pointer-events: all`,
  `background-image: url(face.png)`, `background-size/repeat/position`, и
  `transition: background-position …` (оставить нужную часть transition);
- удалить правило `.face`.

Удалить ассет `src/assets/face.png` (после снятия ссылок).

> Корона (`SunSpikeIcon`/`SunCrownIcon`), диск, свечение и `<Aura>` — **оставить**,
> это вид солнца, а не пасхалка.

## Done when
- Директории `src/audio/` нет; в `src` не осталось импортов из `audio/*`
  (`grep -rn "audio/" src` пусто).
- В шапке нет кнопки звука — только настройки.
- Солнце рендерится (диск/корона/свечение/аура), но не кликается и не издаёт звук;
  `face.png` удалён.
- Нигде в приложении не воспроизводится звук (его и не было активного).

## Снимок / goldens
- Лицо в желтке было спозиционировано за кадром (`background-position: 300px center`),
  поэтому обычный вид диска не менялся — `sun.png` golden, скорее всего, не
  изменится. Прогнать `yarn test:visual` и обновить `sun.png` только если есть
  реальный дифф.
- `header.png` изменится (ушла кнопка звука), но он и так в пре-существующем
  стейле B1 — обновлять в рамках этой задачи по усмотрению, не смешивая с
  палитрой B1.

## Verify
- `yarn typecheck` и `yarn build` — чисто (нет висящих импортов).
- `yarn dev` → клик по солнцу/облакам/шагам времени ничего не проигрывает и не
  ломается; в шапке только шестерёнка.
- `yarn test` — число падений не выросло (3 стейл-юнита skymath из B1 — не в счёт).
