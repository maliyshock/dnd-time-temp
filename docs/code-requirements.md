# Code Requirements

## Naming
No single-letter or non-descriptive variable names. A name must be human-readable and answer "what entity is this" — e.g. `styles`, `skyColors`, `container`, not `s`, `c`, `el`. This applies to all bindings: imports, locals, loop variables, callback params.

## Follow the source, don't guess
Every claim about what a task requires must be backed by a `file:line` reference to the source (task file, `docs/ui-migration.md`, or the time-tracker original). No citation → it is not a fact. If the source is silent, say so and ask — do not fill the gap with a plausible-sounding inference. When you do reason beyond the source, label it explicitly as your assumption, kept separate from what the spec states.

## Comments
Default: no comment. Write one only when the code's *why* is genuinely non-obvious and cannot be made obvious by naming or structure. On top of the bans in `CLAUDE.md` (header banners, provenance, restating the code), two failure modes are explicitly forbidden:

- **No references to spec/ticket sections.** Never cite `§4.1.5`, point numbers, or ticket/design-doc section titles in a comment. They are unstable pointers: the source gets renumbered, moved, or deleted, and the reference rots into noise. A code reader cannot follow them and gains nothing from them.
- **A comment describes only the unit it is attached to.** It must not narrate the behaviour of other modules or external dependencies. Documenting a subsystem's semantics on an unrelated function is spam — that knowledge belongs in that subsystem's code, or nowhere.

Concrete anti-example (do NOT write this):
```
/**
 * Re-hydrate a persisted world. Pause is never restored — time always runs on
 * load. A world saved running catches up the elapsed real time (§4.1.5); a world
 * saved paused resumes from its exact saved moment (no jump over the closed gap).
 */
```
Why it is spam: it is a header banner, it cites a service spec point (`§4.1.5`) that may be deleted, and it explains time-engine catch-up/"jump" behaviour that belongs to the time engine, not to this hydration function. The function name already says what it does; delete the whole block.

Litmus test (wrong-belief): keep a comment only if you can name a *specific false belief* a reader would form about this unit's contract from its name + signature + body alone, which the comment corrects. Name the belief out loud. Can't name one → the comment restates the code; remove it. Examples that pass: a getter named `currentSec()` that does **not** re-run as time advances (reader would assume it's reactive); a `deleteTrack` that also deletes the track's events (reader would assume orphans remain). Examples that fail: "add or update a track" on `upsertTrack` (the name says it); "reactive store proxy" on a store field (prevents no misconception).

## File size
If the file size is more than 200 rows it is a potential signal that some thing can be extracted as components or funcitons.

## Types: `type`, not `interface`
Declare object shapes with `type`, never `interface`. One consistent construct across the codebase; compose with `&`, `Pick<>`, `Omit<>`, unions.

## No copy-paste
A shape, constant, or piece of logic must have a single source of truth. Never re-declare what another module already exports — import it and reuse it (`Pick<>`/`Omit<>`/`&` to compose). If two places need the same thing, extract it to one place both import. Duplicated definitions drift out of sync and are a defect, not a style preference.
