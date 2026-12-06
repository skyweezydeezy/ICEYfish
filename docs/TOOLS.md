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

## tools/engine/precon-queue.js: the precon teach queue, re-probed

`node tools/engine/precon-queue.js [--out=docs/teach/precon-queue.md] [--inprogress=stem,stem|none] [--date=YYYY-MM-DD] [--json=FILE] [--top=N --brief [--per=K] [--prefix=PRE-W3] [--brief-out=FILE.md] [--brief-json=FILE.json]] [--precons=DIR] [--decks=DIR]`

It re-probes every list in `docs/teach/precons/` (186) with `tools/engine/card-verdicts.js` on today's engine and rewrites `docs/teach/precon-queue.md` in the same table layout.

- **Skipped:** a list already built in (`goldfish/static/decks/<stem>.txt` with `// Official precon`). A stem that has a deck file **without** that line is a **name clash** (a different deck holds the name, for example hatsune-miku): listed in its own section, not queued, MAIN decides (rename the precon file or keep the deck). `--inprogress` names the stems of a wave being added right now (default: the 15 of precons wave 2); they are listed as "in progress", never queued, and their gap cards count as being taught.
- **Gap = real card gaps only** (SILENT, ERROR, PLAY-PERMISSION, IGNORED, UNREAD, PARTIAL, HANG). LEGAL-EARLY / LEGAL-NEVER go in a **Timing (LEGAL)** column (see `timing-brief.js`), cards the data lacks in **Not found**; neither is a card to teach.
- **Order:** greedy, the next deck is the one with the fewest NEW cards to teach (a card an earlier deck counted is not counted twice; ties: fewer gap cards in all, then name). **Ready now (0 cards to teach)** is its own section on top: no gap card, no card the in-progress wave still has to teach, nothing missing from the data. Those go to `node tools/verify-brackets.js` and into `goldfish/static/decks`.
- **Header:** probe date, engine version (`goldfish/static/version.js`), counts. Then the per-deck "Cards to teach" list (a deck that waits on the in-progress wave says so).
- **`--top=N --brief`:** the first N queue decks that still have cards to teach go to `tools/engine/brief-gaps.js` (the same probe result, no second probe) and its brief is written to `--brief-out` (stdout without it; `--per` cards per area, default 10; `--prefix` default PRE-W3).

A full run probes about 2,000 unique cards and takes a few minutes. Test: `node tests/run.js precon-queue` (fixtures in `tests/fixtures/precon-queue`, 2 s).

## tools/engine/timing-brief.js: the LEGAL-EARLY / LEGAL-NEVER rows as one engine brief

`node tools/engine/timing-brief.js [--jsonl=FILE[,FILE]] [--out=docs/agents/TIMING-BRIEF.md] [--json=FILE] [--date=YYYY-MM-DD] [--shards=4] ["Card Name" ...]`

Turns the legality scene's rows (R23-05, `docs/agents/R23-05.md`) into a brief for ONE engine session. Source: `--jsonl` (probe output from `oracle-probe.js --all-cards --out`), card names on the command line (probed now), or, with neither, the whole card database in 4 shards at once (about 2 minutes on 4 cores).

Cards are grouped by fix point (first match on the row's kind): **T1** sorcery-speed activations without a `sorceryWhy` gate (Class level-ups, Rona, Kefka ...), **T2** `//` cards with an instant back face (`atInstantSpeed` / `instantSpeedFor`), **T3** combat-only / opponent's-turn casts (`castBlockWhy`), **T4** "only during your turn" (`only:[{k:'turn'}]`), **T5** "only during combat" abilities usable in main, **T6-T8** the LEGAL-NEVER reverse cases, **T9** a kind nobody mapped yet (add it to `GROUPS`). Each class has the fix point, the engine function and file region, the every-mode check, and a table of cards with the states they fail in and the Oracle line; classes that edit the same function are marked "not in parallel". Sorted by card name, so two runs on one engine give the same file. After the fix the class must come out empty. Test: `node tests/run.js timing-brief` (hand-written rows plus four real cards, 2 s).
