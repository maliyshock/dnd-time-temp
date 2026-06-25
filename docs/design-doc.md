# DND Time — Design Spec (handoff)

Companion to **DND Time — Final Design.html** (visual reference) and **Planet Demo.html**
(live reference for all time-driven visualization behavior). Product behavior is defined in
`uploads/specification.md`; this file covers the visual system only. Section references (§) point to the specification.

Direction: **Playful Toy** — friendly rounded shapes, candy daylight palette, pixel-art planet,
hard offset shadows (no blur), single typeface.

---

## 1. Typography

One family: **Fredoka** (Google Fonts), weights 400/500/600/700.

| Role | Spec |
|---|---|
| Clock (main) | 600 · 66px · tabular-nums · letter-spacing 1.5 · white + shadow `0 3px 0 rgba(20,60,100,0.35)` |
| Cursor time chip | 700 · 11.5px · tabular-nums |
| Dialog title | 600 · 18px |
| Body / list rows | 500 · 14px |
| Event bar text, chips | 600 · 12px |
| Field labels | 700 · 11px · uppercase · letter-spacing 0.7 |
| Hints / meta | 500 · 11.5px |

Minimum text size anywhere: 11px (10px only for tiny uppercase scale labels).

## 2. Color tokens

### UI palette

| Token | Hex | Use |
|---|---|---|
| `ink` | `#2B4A60` | primary text |
| `sub` | `#7FA3BB` | secondary text, labels |
| `sub-soft` | `#9FB9CB` | placeholders, faint meta |
| `primary` | `#3D9BE0` | interactive icons, toggles on |
| `primary-deep` | `#2B6A93` | text on chips, header pill text |
| `accent` | `#FFD66B` | primary buttons, selected day, highlights (ink on it: `#7A5A12`) |
| `coral` | `#FF8A70` | now-cursor, destructive accents (ink: `#B85C44`) |
| `chip` | `#EAF5FC` | secondary button/chip surfaces |
| `chip-coral` | `#FDEEE9` | error fields, minus step chips |
| `panel` | `#FFFFFF` | cards, timeline panel |
| `line` | `rgba(110,165,200,0.28)` | borders, hour gridlines |
| `line-soft` | `rgba(110,165,200,0.16)` | dividers, 5-min gridlines `(…,0.10)` |

### Shadows & radii

- Signature hard shadow (buttons, pills, bars, chips): `0 3px 0 rgba(40,110,160,0.25)` — offset only, **no blur**.
- Floating (dialogs, toasts): `0 14px 40px rgba(30,80,130,0.25), 0 3px 0 rgba(40,110,160,0.2)`.
- Radii: cards **24** · row items **16** · inputs **12** · icon chips **10** · pills/bars/buttons/chips **999**. Planet pixels stay square.

### Sky gradient keypoints (§4.4.2)

Vertical 2-stop gradient, interpolated **per minute** between keypoints, each change eased ~2s.
Gradient angle drifts 172°→200° (sunrise → night).

| Time | Name | Top | Bottom |
|---|---|---|---|
| 00:00 | midnight | `#16224E` | `#3A4E8C` |
| 05:00 | pre-dawn | `#2A3C77` | `#5A6FB0` |
| 05:30 | sunrise | `#7B6BB5` | `#FFAF87` |
| 06:00 | morning | `#4FA8E8` | `#8ED1F7` |
| 07:00 | day | `#6EC3F2` | `#CDEDFB` |
| 18:00 | pre-dusk | `#4E8FD0` | `#9FC6EA` |
| 18:30 | sunset | `#9A6BB8` | `#FF9D8A` |
| 19:00 | nightfall | `#3A3F7E` | `#7A5E9E` |
| 24:00 | = 00:00 | | |

### Event palette — 13 colors (§4.3.2)

| Name | Bar | Text on bar |
|---|---|---|
| sky | `#79D2F2` | `#155E7E` |
| blue | `#5BB1EE` | `#FFFFFF` |
| deep-ocean | `#3D7EC2` | `#FFFFFF` |
| blueberry | `#6B7FE3` | `#FFFFFF` |
| grape | `#A88BE8` | `#FFFFFF` |
| purple | `#8F6FD8` | `#FFFFFF` |
| fuchsia | `#E07BD0` | `#FFFFFF` |
| tomato | `#FF8A70` | `#FFFFFF` |
| cream | `#FFE3B3` | `#8A6420` |
| yellow | `#FFD66B` | `#7A5A12` |
| green | `#8BD276` | `#2F5D23` |
| mint | `#5FD3B2` | `#0F5C44` |
| gray | `#AEBFCB` | `#37495A` |

## 3. Layout — main screen (desktop 1440×900 reference)

| Region | Height | Notes |
|---|---|---|
| Header | 64 | translucent over sky: `rgba(255,255,255,0.25)` day / `rgba(10,18,50,0.35)` night |
| Sky / world | fills (≈366) | planet centered, clock block to its right (gap 56) |
| Timeline panel | 470 | white `#FFFFFF`, top border `4px solid #FFD66B` |

Header contents (left→right): logo `DND Time` · world pill ("This is …", globe icon) ·
date pill ("Today is …", calendar icon) · spacer · sound icon button · settings icon button.
Pills: white bg, `primary-deep` text, 13.5px/500, hard shadow.

Clock block: clock + date (16px) + status pill (`time flows · space to pause` / `paused …`,
1px white-alpha border, dot `#FFD66B` — round when running, square when paused).

## 4. Timeline (§4.3)

- Geometry: left label column **184px**; chart = remaining width; initial scale **24h visible**;
  hour gridline every 1h (`line`), minor every 5 min (`line-soft`, lighter step in mock uses ¼h).
- Date rail above ruler: uppercase 12px/600 current date left, next-day hint right (60% opacity).
- Hour ruler: labels every 2h, 11px tabular.
- Track rows: **70px** tall, divider `rgba(110,165,200,0.22)`; label = 28px icon chip
  (`chip` bg, radius 10, `primary` icon) + 13px/600 name. Label modes: full / icon-only / hidden.
- Event bars: height **36**, radius 999, padding 0 10, title 12px/600 shown when width > 64px;
  min rendered width **14px**; shadow `0 2px 0 rgba(40,110,160,0.18)`.
- **Past events**: opacity 0.45 + `saturate(0.5)`, no shadow. Past region of chart gets a
  `rgba(140,180,205,0.08)` wash up to the cursor.
- **Now-cursor**: 2px `coral` line spanning ruler+chart; chip right of line: coral pill,
  white 11.5px/700 tabular time (date toggles on click, §4.3.5).
- **Off-screen cursor indicator**: coral pill `‹ now · 11:42` floating at the chart edge +
  18%-alpha coral gradient fading inward (mirrored on the right edge).
- **Add-event**: "+ Add event" yellow pill in the date-rail row, top-right. Active mode:
  vertical **2px dashed `#E8A93C`** ghost cursor following the mouse with yellow
  `click to place · HH:MM` chip; hovered track row washed `rgba(255,214,107,0.14)` with
  1.5px inner stroke `rgba(255,193,40,0.55)`; "add mode on — esc to cancel" caption replaces
  the rail hint.
- **Tooltip** (hover, short delay, never while dragging): `ink` bg card radius 14,
  white title 12.5/600, description 11.5 at 85%, time range 10.5 at 65%, 10px diamond tail.

## 5. World visualization (§4.4) — live reference: Planet Demo.html

- **Planet**: pixel-art, 16×16 circle mask from a 64×16 wrap-around texture;
  colors water `#3D9BE0`/`#2E7DBD`, land `#6FCB6A`/`#4FA251` (dither ~25%, darker rim).
  **One revolution per in-game day** (texture shifts 1 column / 22.5 game-min).
  Click toggles play/pause; hover scale 1.05; center badge (white circle, hard shadow):
  ▶ when paused (always visible), ⏹ while running (hover only).
- **Aura**: radial glow behind planet tinted with the *lighter* current sky color, ~65% opacity.
- **Sun**: 58px `#FFD66B` disc, glow `0 0 52px 20px rgba(255,214,107,0.5)`; orbit radius
  ≈ 0.42·min(vw,vh) around planet center. Day phase 05:30–19:00 sweeps 270° (zenith ≈ 12:15),
  night sweeps the bottom 90°, sun hidden (fade ±0.2h at the edges). Toggleable in settings.
- **Stars**: count = diagonal-based, clamp **120–250** (denser < 480px width). Types/weights:
  white 50% `#FFFFFF`, blue 15% `#9FD9FF`, green 10% `#A9F2C5`, orange 10% `#FFBE8C`,
  yellow 10% `#FFE9A0`, broken 5% `#D9B8FF` (two offset squares, glitch blink).
  Size 4–24px (quadratic bias small); > 13px get cross spikes + glowing core.
  Twinkle 2.5–4s, random delay, alternate. Visibility: full at night, fades 05:00→06:00
  and in 18:30→19:30. Toggleable in settings.
- **Clouds**: ~5 alive; spawn fade-in 2s → live 20–90s orbiting (90–200s/rev, either direction,
  ±6px bob) → fade-out 2s; respawn after 5–15s. 4+ blob shapes from stacked rounded rects,
  white (day) / `#9FB3E8` at low opacity (night); random depth in front of / behind planet.
- **Pause** freezes every animation (planet, clouds, star twinkle, cursor). Game time and sky
  are driven by in-game time; ambient motion uses a separate clock that only runs while playing.

## 6. Time controls (§4.1.6, §4.6)

Hidden panel revealed **while ⌘/Ctrl is held**, centered under the clock:
white 94% card radius 20, hard shadow, `⌘ held · step time` badge (ink bg) overlapping the top edge.
Four columns separated by 1px `line` dividers: Seconds +/−1·6·30 · Minutes +/−1·5·15·30 ·
Hours +/−1·4·8·12 · Days +/−1·7·15·30. Chips: plus = `chip`/`primary-deep`, minus = `chip-coral`/`#B85C44`,
11.5px/600. Time clamps at 0 (§4.1.1). Space toggles play/pause.

## 7. Dialogs & overlays (visuals in section 03 of the canvas)

All modals: white card radius 24, floating shadow, over `rgba(20,50,80,0.35)` scrim.
Title row 18px/600 + close icon chip. Footer separated by `line-soft`.

- **Event dialog**: title input → starts-at (date + time) → lasts-for (number + unit select) →
  description textarea → 13 color swatches (24px, radius 8, selected = 2.5px `primary-deep`
  outline + check) → track select. Footer: Delete (danger, left) · Cancel · **Save changes** (primary).
  Validation: required title and duration ≥ 1s show coral field + warn message (§4.3.3).
- **Worlds dialog**: rows radius 16 — globe chip, name 14.5/600, `HH:MM · date` meta 12px;
  active row `chip` bg + 1.5px `primary` border + yellow ACTIVE badge; pencil + trash icon chips.
  Footer: full-width **+ Add a world**. Hint: last world can't be deleted.
- **World create/edit**: single name field + dice button (random name). Empty name / duplicate
  name → toasts.
- **Date & time picker**: month stepper (chevron chips) · 6×5 grid of 30 days (36px cells,
  radius 10; today = `chip` + dashed `primary` outline; selected = `accent`) · hour/minute fields +
  AM/PM segmented (hidden in 24h mode) · footer preview `→ 21 of March, Year 1245 · 08:30 AM` +
  **Apply**. Opening pauses time; closing restores it (§4.1.3).
- **Settings drawer**: right-anchored 340px panel, radius 24 left corners only. Rows with
  toggles/segmented: time format 12h/24h (+ live example), show stars, show sun. Close button bottom.
- **Cookie banner**: scroll-icon chip + "A wild cookie appears!" + GA copy; **Accept the pact**
  (primary) / **Banish it** (secondary); "Change later in Cookie settings" footnote.
- **Toasts**: white card radius 16, coral warn chip, 13px/600 message, close icon.
  Used for world-name validation (§4.7.4).

## 8. Controls inventory (section 04 of the canvas)

Buttons primary (yellow) / secondary (chip) / ghost / danger · header pills · icon buttons 34px ·
step chips · toggle 42×24 (`primary` on) · segmented control · inputs (default `#F4FAFE` +
1.5px `line`; error `chip-coral` + 1.5px coral + warn hint) · selects · swatch row.
Icon set: 1.6px stroke geometric minis — globe, calendar, sound, gear, compass, scroll, swords,
cake, pencil, trash, close, check, dice, chevrons, warn.

## 9. Motion

- Sky color/angle: interpolate per game-minute, ease each step ~2s.
- Stars master opacity: 0.5s linear on visibility changes; twinkle per-star.
- Hover/press: 0.15–0.18s ease, scale 1.05 planet / subtle elsewhere.
- Pause: freeze `animation-play-state` + stop ambient clock; audio behavior per §4.5.4.
- Dialogs: scale 0.97→1 + fade ~0.18s; drawer slides from right; toasts drop from top.
- Respect `prefers-reduced-motion`: keep state changes, drop ambient loops.

## 10. Files in this package

| File | Contents |
|---|---|
| `DND Time — Final Design.html` | The full visual reference (4 sections: screens, timeline states, dialogs, tokens) |
| `final-ui.jsx` | Dialog/control components — canonical styling values in code |
| `final-scenes.jsx` | Day/night themes (token objects), timeline-state crops |
| `final-boards.jsx` | Token & inventory boards |
| `mock-shared.jsx` | Header/sky/timeline composition components |
| `Planet Demo.html` + `planet-viz.jsx` + `planet-demo-app.jsx` | **Live** visualization behavior: sky interpolation, sun arc math, star/cloud generation, planet rotation, pause semantics, persistence & catch-up |
| `uploads/specification.md` | Product spec (source of truth for behavior) |
