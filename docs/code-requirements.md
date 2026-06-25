# Code Requirements

## Comments
Do not use big verbose comment sections. Use comments only when necessary to describe the logic of the code with simple human words. The comments should be short and describe the most important information/logic.

## Naming
No single-letter or non-descriptive variable names. A name must be human-readable and answer "what entity is this" — e.g. `styles`, `skyColors`, `container`, not `s`, `c`, `el`. This applies to all bindings: imports, locals, loop variables, callback params.

## Follow the source, don't guess
Every claim about what a task requires must be backed by a `file:line` reference to the source (task file, `docs/ui-migration.md`, or the time-tracker original). No citation → it is not a fact. If the source is silent, say so and ask — do not fill the gap with a plausible-sounding inference. When you do reason beyond the source, label it explicitly as your assumption, kept separate from what the spec states.
