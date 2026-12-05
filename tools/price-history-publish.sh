#!/usr/bin/env bash
# The deploy's price-history step (docs/agents/PRICE-HIST.md): bring in the data branch, add today's prices, push it back, and copy the
# history files into the published copy. Never touches the default branch and never makes a version number.
#   tools/price-history-publish.sh <manapool-names.json or "-" for none> <out-dir>
# env: PH_REMOTE   git URL of the repository (the deploy passes one with the workflow token; a push with that token starts no new run)
#      PH_BRANCH   data branch, default price-history        PH_DATE  YYYY-MM-DD, default today (UTC)
set -u
names="${1:--}"; out="${2:?usage: price-history-publish.sh <names.json|-> <out-dir>}"
remote="${PH_REMOTE:?PH_REMOTE is not set}"; branch="${PH_BRANCH:-price-history}"
here="$(cd "$(dirname "$0")" && pwd)"
work="$(mktemp -d)"; trap 'rm -rf "$work"' EXIT
git_() { git -C "$work" -c user.name="github-actions[bot]" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" "$@"; }
date_args=(); [ -n "${PH_DATE:-}" ] && date_args=(--date "$PH_DATE")

fetch_branch() {          # an existing data branch, or an empty one on the first run
  rm -rf "$work" && mkdir -p "$work" && git_ init -q && git_ remote add origin "$remote" || return 1
  if git_ fetch -q --depth 1 origin "$branch" 2>/dev/null; then git_ checkout -q -B "$branch" FETCH_HEAD; else git_ checkout -q --orphan "$branch"; fi
}
fetch_branch || { echo "could not set up the price history copy" >&2; exit 1; }

if [ "$names" != "-" ] && [ -f "$names" ]; then
  pushed=""
  for attempt in 1 2 3; do
    node "$here/price-history.js" "$names" "$work" ${date_args[@]+"${date_args[@]}"} || { echo "price history not updated" >&2; break; }
    git_ add -A && { git_ diff --cached --quiet || git_ commit -q -m "Price history ${PH_DATE:-$(date -u +%F)}"; }
    if git_ push -q origin "HEAD:refs/heads/$branch" 2>/dev/null; then pushed=1; break; fi
    sleep 3; fetch_branch || break          # someone else wrote the branch: start again from it
  done
  [ -n "$pushed" ] && echo "Price history pushed to $branch" || echo "Price history was not pushed; the site gets the history it already had" >&2
fi

mkdir -p "$out" && cp "$work"/history-*.json "$out"/ 2>/dev/null && echo "Price history copied into the published copy ($(ls "$out" | grep -c '^history-') files)" || echo "No price history yet"
exit 0
