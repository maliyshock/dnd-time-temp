# DND Time

A fully client-side web app for tabletop game masters: an in-game clock with a
living day/night world (pixel planet, sun, stars, clouds), an event timeline
with tracks and drag editing, multiple independent worlds, synthesized ambient
sound, and local persistence. No server; nothing leaves the browser.

**Live demo:** https://prepor.github.io/dnd.time.demo/

## Stack

SolidJS + TypeScript + Vite, yarn. Tests with vitest. The Fredoka font is
bundled (`@fontsource/fredoka`) so the app works offline. All sound is
synthesized with the Web Audio API — there are no audio assets.

## Develop

```sh
yarn          # install
yarn dev      # dev server
yarn test     # vitest (pure-logic suites: calendar, sky math, engine, store)
yarn build    # typecheck + production build into dist/
yarn preview  # serve the production build
```

Optional: set `VITE_GA_ID` at build time to enable consent-gated Google
Analytics (without it the analytics module is a no-op).

## Controls

- **Space** or **click the planet** — pause / resume in-game time
- **Hold ⌘ / Ctrl** — reveal time-step controls (±sec / min / hours / days)
- **Wheel over the timeline** — scroll into the past / future; click the
  coral `now` pill to re-center on the present
- **Click a bar** to edit an event; **drag** to move, **drag edges** to
  resize, **drag vertically** to another track; **+ Add event** then click a
  track to place a new one; **+ Add track** under the track labels
- Header pills open the worlds list and the date/time picker; the gear opens
  settings (12/24 h, stars, sun, track labels)

## Architecture notes

- Time is absolute game seconds from `Year 0, 1 January 00:00:00` on a fixed
  fantasy calendar (60/60/24, 30-day months, 12 months). A running world
  stores `{sec, anchorMs}` and derives "now" from the wall clock, so
  background tabs and reload catch-up are exact by construction.
- `src/lib` is pure logic; `src/state` holds the Solid store, the
  anchor-based engine, persistence (localStorage, schema v1) and the
  rAF + Web Worker ticker; `src/components` are prop-driven presentational
  components; `src/audio` synthesizes the theme and SFX in C major
  pentatonic, including the "frozen world" pause effect (slowed + thinned).

## Deploy

Pushes to `main` build and publish to GitHub Pages via
`.github/workflows/deploy.yml`.
