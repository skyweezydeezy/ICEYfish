# Deck baseline (DECK-BASELINE)

Re-checks the built-in decks on GitHub's runners and proposes the result as a **draft pull request**. Added 2026-12-06 (TOOL-DECKS), after
DECK-IMPORT-6 checked 27 decks by hand with 15 helper sessions.

## Checking one deck on your own machine (no `index.json` edit)

`tools/verify-brackets.js`, `tools/fastest-kill.js` and `tools/rate-decks.js` take a deck file that is **not** in `goldfish/static/decks/index.json`
(an entry is built from the file itself: name = first comment line, commanders = the lines marked as such, `// Bracket N`; no policy). The old
options work as before.

| Option | Meaning |
|---|---|
| `--deck=<path or stem>[,...]` | exactly these decks: a path to a `.txt` (as given, or under `goldfish/static/decks/`) or a stem such as `death-tax`. A path whose file name is a built-in deck uses that deck's index entry (its learned policy) with the file you point at (an edited copy). A token that is no deck file is an error. |
| `--only=<text>` | as before (every deck whose file name contains the text); when nothing matches and `decks/<text>.txt` exists, that file is used |
| `--out=<file>` | verify-brackets, fastest-kill, rate-decks: write the results there, not into the stored file (a scratch run, or a part of a sharded run) |
| `--pairs=<file>` | rate-decks: the stored pairings to read and write |
| `--stale` / `--stale-list` | fastest-kill: search only the decks with no entry or whose stored win no longer replays (`--stale-list` prints their stems and stops) |

```
node tools/verify-brackets.js --goldfish-only --deck=/tmp/foo.txt --out=/tmp/foo-brackets.json      # 20,000 games, speed rule 2
node tools/verify-brackets.js --apply --deck=/tmp/foo.txt --out=/tmp/foo-brackets.json             # the Bracket and "Checked by ICEYfish" lines into that file
node tools/fastest-kill.js --deck=/tmp/foo.txt --out=/tmp/foo-fastest.json
node tools/rate-decks.js --deck=/tmp/foo.txt --pairs=/tmp/pairs.json --out=/tmp/ratings.json       # plays the new deck against the field
```
The bracket logic is unchanged: the same deck and seed give the same numbers as before (checked: `death-tax`, 20,000 games, identical goldfish block
to the stored one). `tests/engine/deck-tools.test.js` covers the options.

## The workflow: `.github/workflows/deck-baseline.yml`

**Manual only** (`workflow_dispatch`; it never runs on a push or a pull request, hosted minutes cost money). Start it from the Actions tab, or:

```
gh workflow run deck-baseline.yml --ref <branch with the workflow> -f decks=all -f shards=16 -f fastest=false -f ratings=false
```

| Input | Default | Meaning |
|---|---|---|
| `ref` | `claude/visual-goldfish-calculator-1ztks5` | the branch whose decks, engine and tools are checked (the PR still goes into the live branch) |
| `decks` | `all` | `all` (every `goldfish/static/decks/*.txt`, indexed or not) or stems separated by commas or spaces |
| `shards` | `16` | parallel jobs; the decks are dealt round-robin |
| `fastest` | `false` | `true`: the fastest-win search for every selected deck. `false`: only decks with no entry in `fastest.json` or whose stored win no longer replays (CLAUDE.md: `fastest.json` is never re-run in full unless the owner says so) |
| `ratings` | `false` | `true`: the full `rate-decks` round robin in the merge job (slow) |

Jobs:
1. **plan**: picks the decks, builds the shard matrix.
2. **shard** (matrix, `fail-fast: false`): `verify-brackets --goldfish-only --deck=<slice> --out=parts/brackets-<n>.json` (20,000 games per deck, speed rule 2),
   then `fastest-kill --deck=<slice> --out=parts/fastest-<n>.json` (`--stale` unless `fastest`); uploads `deck-parts-<n>`.
3. **merge**: downloads the parts; `tools/merge-deck-parts.js` merges them **by deck file name** (never by key: `deck-brackets.json` "decks" is an array,
   so a shard's position means nothing; `fastest.json` by file); `verify-brackets --apply` (only the selected decks) and `--report`;
   `tools/build-deck-index.js` (calls Scryfall); `rate-decks` when asked; the deck tests (`brackets`, `deck-brackets`, `deck-ranking`, `fastest-duel`,
   `winseeds`, `deck-ratings`, `builtin-decks*`, `decks`, `precon-decks`, `deck-tools`); pushes `claude/deck-baseline-<run id>`, dispatches `tests.yml` on it
   (a push with the workflow's token starts no run), and opens a **draft PR** into the live branch with the table: deck, old bracket, new bracket, median,
   % by T5, fastest, rating, changed? (the changed column says which of bracket, median, by5, fastest, or "new"). Nothing is pushed when no deck changed
   (the table is in the run summary). A failed deck test does not stop the PR: it says so in the PR text, and the log is in the `deck-baseline-result` artifact.

`tools/merge-deck-parts.js` also runs locally on downloaded parts: `node tools/merge-deck-parts.js --parts=<dir> [--prune] [--snapshot=<dir>] [--table=t.md]`
and `--table-from=<dir>` for the table after the ratings exist. `--prune` (used for `decks=all`) drops stored decks that left the index.

**GitHub quirk:** a `workflow_dispatch` workflow that is not yet on the default branch (here the live branch) cannot be dispatched until it has been
registered once. The validation run registered it with a throwaway branch (`claude/tool-decks-register`, a push trigger that skipped every job); after the
workflow is merged into the live branch, no such trick is needed.

## Time and runner minutes

See the numbers measured on a real run in the TOOL-DECKS report (`docs/agents/TOOL-DECKS.md`). Per deck, `verify-brackets --goldfish-only` at 20,000 games
costs the same CPU on any machine: measured 263 s wall on 4 threads for 2 decks locally (about 8 CPU-minutes per deck). A GitHub private-repository runner
has 2 vCPU, so expect about 4-5 minutes per deck per shard plus about 1-2 minutes of setup per shard. 100 decks in 16 shards: 6-7 decks per shard, about
30-40 minutes of wall time, about 450-550 runner minutes in all (plus the merge job, about 10 minutes without ratings; the full ratings round robin adds
roughly 30-60 minutes on one runner).
