# Tools for MAIN

Small command-line tools that make the merge and brief steps quick. Both are tested offline (no network, no card probe in the test of the merge tool).

## tools/ship.sh: take one pull request live

`tools/ship.sh <PR number> [--whatsnew "line" ...] [--dry-run] [--method merge|squash|rebase]`

What it does, in order (REST only, `gh api`; `gh pr` and GraphQL are not used):

1. **Read** the PR. Refuses (exit 2) when it is not open, comes from a fork, does not target the live (default) branch, or when the live branch is **not an ancestor** of the head; in that case it prints the merge command to run, and changes nothing.
2. **What's new** (only with `--whatsnew`): adds `{"v":N,"lines":[...]}` at the top of `goldfish/static/whatsnew.json`, with N = the live `goldfish/static/version.js` number + 1, commits "What's new: Version N" in a temporary worktree and pushes to the PR's head branch. Several `--whatsnew` options are several lines of the same entry. Refuses (exit 2) if an entry with that `v` already exists.
3. **Wait for "engine"**: the check named exactly `engine` must exist, be completed and succeed on the (new) head SHA. A cancelled or skipped run is not green: a newer run is awaited for `SHIP_GRACE` seconds (180), then FAILED. A failed run is FAILED at once.
4. **Merge**: marks a draft PR ready (`ccr/ready_for_review`), checks the head did not move, then `PUT .../merge` with `sha=<head>`.
5. **Deploy**: waits for the "Deploy to GitHub Pages" run of the merge commit, then prints `Version N` from the "Version N" commit that follows it on the live branch, or `FAILED: ... <run URL>`.

Exit codes: **0** live (the last line is `Version N`), **1** failed, **2** refused (nothing changed). `--dry-run` does the reading (step 1 and the engine's current state), prints what steps 2 to 5 would do and changes nothing. It never reads stdin and logs to stdout, so it can run under `run_in_background`. Environment: `SHIP_POLL` (20 s between polls), `SHIP_TIMEOUT` (3600 s), `SHIP_GRACE` (180 s), `GITHUB_REPOSITORY`. The version, What's new and check-selection logic is in `tools/lib/ship-logic.js`; `tests/engine/ship.test.js` runs it and the whole script against a fake `gh` (a bare git remote for step 2).

Example:

```
tools/ship.sh 481 --dry-run --whatsnew "Pod tables now name each player by their commander."
tools/ship.sh 481 --whatsnew "Pod tables now name each player by their commander."      # for real; ends with "Version 413"
```

## tools/engine/brief-gaps.js: decks in, round brief out

`node tools/engine/brief-gaps.js DECK... (--groups=N | --per=CARDS) [--prefix=PRE-W3] [--title="..."] [--out=brief.md] [--json=summary.json] [--date=YYYY-MM-DD]`

`DECK` is a path to a deck file or a stem (`docs/teach/precons/<stem>.txt`, then `goldfish/static/decks/<stem>.txt`). It runs `tools/engine/card-verdicts.js` on the union of the decks' cards (basic lands skipped) and keeps the **gap** cards: SILENT, ERROR, PLAY-PERMISSION, IGNORED, UNREAD, PARTIAL, HANG. Then:

- the cards are grouped into areas **by deck**, decks in the order given; no card is in two areas, and a card shared by decks belongs to the first deck that has it. `--groups=N` splits into N areas holding about the same number of cards; `--per=K` fills an area up to about K cards (a deck is never split). Decks with no gap cards are named in the header and get no area.
- **LEGAL-EARLY / LEGAL-NEVER** are engine-timing items, not card gaps: cards with only those are listed in their own section, to brief to whoever owns timing.
- cards missing from the card data are listed as **not found** (a data area).
- the Markdown has the layout of `docs/teach/precon-wave2.md`: a header with the date, live version and counts, then per area `## <prefix>A: decks (N cards)`, a "Files owned" line and each card with its non-ok lines. `--json` writes the same as data (`areas`, `timing`, `notFound`, `counts`).

Example (the fixtures the test uses):

```
node tools/engine/brief-gaps.js tests/fixtures/brief-gaps/small-a.txt tests/fixtures/brief-gaps/small-b.txt --groups=2 --prefix=T- --out=/tmp/brief.md
node tools/engine/brief-gaps.js blood-bank blinking-bridge --per=10 --prefix=PRE-W3 --json=/tmp/brief.json
```

The probe takes about a second per few cards, so a 15-deck brief is a few minutes. The JSON `areas[].cards[].lines` can feed `tools/engine/teach-group.js` or `tools/new-card-test.js`.

# Tools for testing and merging (TOOL-REGRESS, 2026-12-06)

Four tools that make the compile session's checks fast. All are tested offline (`tests/engine/tool-parallel`, `tool-regress`, `tool-merge-batch`, `tool-changed`). **Use these** (compile-session guidance, for MAIN to fold into CLAUDE.md): merge with `tools/merge-batch.js`, check the result with `tools/engine/regress.js` (it replaces hand-run sweep + fingerprint + matrix-check worktrees and is cached on the base), run what a work session touched with `node tests/run.js --changed`, and let the sweep and fingerprint use every core (`--jobs`, the default).

## --jobs: the sweep and the fingerprint on every core

`node tools/every-default-sweep.js [part parts] [--seeds 23,24] [--jobs=N]` and `node tools/autopilot-fingerprint.js <ABSOLUTE root> <output file> [--olog] [--jobs=N]`

`N` defaults to the number of cores (`--jobs=1` runs in the one process, as before). Every ordered pair (sweep) or pod / match / goldfish deck / log (fingerprint) is a unit; child processes take units from a shared queue and the parent joins the results in unit order, so the output is **byte-identical** to the single process: the same `part 0 turns ... questions ... {kinds in first-seen order} bad N` line, the same DIVERGE lines in the same order, the same hash and output file. `part parts` still slices the pairs (a flag may stand before or after the numbers). Fingerprint only: `--units=A-B` runs units A..B (a test aid; the hash is then not the fingerprint).

Measured on live v414 (`1bf03af`), 4 cores: sweep 132 s -> 54 s (bad 0, 3213 turns, 10739 questions, identical line); fingerprint 80 s -> 39 s (hash `06dacb4174aec21a5e6a0f0c71072072`, identical output file).

## tools/engine/regress.js: one report for "did this change the game?"

`node tools/engine/regress.js [--base=<ref>] [--head=<ref>] [--cards="A;B"] [--tests=a.test.js,b.test.js] [--jobs=N] [--steps=sweep,fp,cards,matrix] [--sweep-args="0 4"] [--strict] [--no-cache] [--keep] [--json=FILE]`

Makes git worktrees for base (default: the live branch, from `refs/remotes/origin/HEAD`, else origin's default; `LIVE_REF=` overrides) and head (default `HEAD`, committed work only), puts the head's `tools/` over the base so both sides run the same tools, then runs: the sweep (bad count, turns, questions per kind, base vs head), the fingerprint with `--olog` (both hashes and every changed line), with `--cards` `tools/engine/card-verdicts.js` on both (every Oracle line whose verdict changed: worse / better / changed / new / gone), and `matrix-check --strict` on head for the engine test files the diff adds or changes (or `--tests`). It prints one report and ends with `PASS` or `FAIL` (exit 0 / 1; 2 = could not run) and the seconds of each step. FAIL: sweep bad > 0, a crashed step, a matrix gap or warning, a card line that got worse. Changed question counts, fingerprint lines and better / new card lines are NOTEs (the lines a report must list), and FAIL with `--strict`. Card names are separated by `;` or `|` (names contain commas).

The base side is cached by (base sha, tools tree, sweep arguments, card) in `<tmp>/iceyfish-regress-cache` (`--cache-dir`, `REGRESS_CACHE`), so a second run on the same base only runs the head; the worktrees are removed at the end (`--keep` leaves them).

```
node tools/engine/regress.js --cards="Sol Ring;Rhystic Study"                       # live vs HEAD, everything
node tools/engine/regress.js --base=0e5bfd48 --head=c949923f --steps=sweep,fp      # a batch commit against an old live
```

Measured on live v414 vs this branch (4 cores, sweep + fingerprint + 2 cards): first run 205 s (base 52 + 50 s, head 57 + 40 s while other tests ran), second run (base cached) 96 s.

## tools/merge-batch.js: merge a batch in a scratch worktree

`node tools/merge-batch.js <branch@sha> [<branch@sha> ...] [--base=<ref>] [--dir=DIR] [--clean] [--branch=NAME] [--no-tests] [--jobs=N] [--label="batch 3"] [--out=note.md]`

In a detached worktree from `--base` (default `HEAD`) it merges each `branch@sha` **at that commit, never the branch's later tip** (the note says how far the tip has moved on), in the order given. A conflict stops the batch: it prints the files and the conflict hunks, aborts that merge, leaves the worktree at the last clean merge and exits 1. Before merging it lists the **hot spots**: functions (top-level declarations of `goldfish/static/sim.js` and `decide.js`, read at each branch's commit) that two or more branches changed, base lines changed by both, and other files two branches changed. After merging: `node --check` on every `.js` file the batch changed, then each branch's own new or changed `tests/engine/*.test.js` run in the merged tree. It prints, and writes to `--out`, a **draft batch-note block** (Markdown) for the compile session's note, ending with the `regress.js` command to run on the merged head. `--branch=NAME` leaves the merged head on a local branch; `--clean` removes the worktree. It never pushes.

```
node tools/merge-batch.js claude/r22-04@23e22c1 claude/r22-03@f46b71f --label="batch 4" --branch=batch-4 --out=/tmp/batch4.md
```

## node tests/run.js --changed: run what the diff can affect

`node tests/run.js --changed [--base=<ref>] [--list] [--jobs N] [--shard i/N]`

Takes the diff from the merge-base of `--base` (default: the live branch) and HEAD, plus uncommitted and untracked files, and runs only: (1) the changed `tests/engine/*.test.js` files; (2) test files that mention (quoted) a card name that is on a changed line of `sim.js` / `decide.js` or a changed entry of `goldfish/static/data/sets/*.json` (names are checked against the set database, so `'Land'` does not select half the suite); (3) test files that name a changed tool (`tools/**`, `tests/*.js`), one level through the tools that require it (comment lines do not count); (4) a smoke set (`builtin-rules`, `r21-02`, `r20-03`, `r18-01`, `version`). It prints each selected file with its reason, then runs them as usual; `--list` only prints, and `--shard i/N` works on the selection for any N. It is a quick local check, not a replacement for the dispatched full suite.

```
node tests/run.js --changed --list
node tests/run.js --changed --base=origin/main --jobs 4
```
