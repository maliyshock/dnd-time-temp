#!/usr/bin/env bash
set -euo pipefail

input=$(cat)

git rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0

diff=$(git diff HEAD --unified=0 -- '*.ts' '*.tsx' '*.js' '*.jsx' '*.mjs' '*.cjs' '*.scss' '*.css' 2>/dev/null || true)
[ -z "$diff" ] && exit 0

flagged=$(printf '%s\n' "$diff" \
  | grep -E '^\+' | grep -Ev '^\+\+\+' \
  | sed -E 's/^\+[[:space:]]*//' \
  | grep -E '^(//|/\*|\*/|\*[^/])' || true)
[ -z "$flagged" ] && exit 0

session_id=$(printf '%s' "$input" | python3 -c 'import json,sys
try: print(json.load(sys.stdin).get("session_id","nosess"))
except Exception: print("nosess")')
hashfile="${TMPDIR:-/tmp}/claude-comment-check-${session_id}"
newhash=$(printf '%s' "$flagged" | cksum | tr -d ' ')
if [ -f "$hashfile" ] && [ "$(cat "$hashfile")" = "$newhash" ]; then
  exit 0
fi
printf '%s' "$newhash" >"$hashfile"

reason="You added these comment lines this turn. Per CLAUDE.md comments are written only when critically necessary — for non-obvious \"why\", never verbose; file/function header banners and provenance (\"ported from…\") are forbidden. Review each below and remove any that are not strictly necessary:

${flagged}"

printf '%s' "$reason" | python3 -c 'import json,sys; print(json.dumps({"decision":"block","reason":sys.stdin.read()}))'
exit 0
