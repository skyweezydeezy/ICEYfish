# TEST-AUDIT: where the test time goes, what is redundant, and the plan

TASK session TEST-AUDIT (TESTS workstream). Analysis only: no test or engine code changed. Base: `claude/visual-goldfish-calculator-1ztks5`
@ `955b4f87` (Version 308). Delivery branch `claude/test-audit`, draft PR #327. Data in `docs/test-audit/`:

| File | What |
|---|---|
| `timings.csv` | every engine file: local seconds (run 1, run 2), assertions, GitHub seconds (v307 merge), profile split (buildDeck / games / other engine calls), top calls |
| `github-file-times.csv` | every engine file over 229 GitHub runs (2026-11-30 .. 12-02): min / median / p90 / max seconds, failed runs, timeouts |
| `coverage-per-file.csv` | V8 coverage per file over `goldfish/static/*.js`: covered chars, chars no other file covers, the smallest single file that contains it |
| `vacuous-checks.csv` | 45 `check()` calls whose condition is literally `true` or ends in `\|\| true` |
| `ui-timings.csv` | every UI file: seconds, result, Scryfall requests (see section 5) |
| `scripts/` | the measuring scripts (profile preload, per-file coverage runner, coverage merge, mutation runner) so execution sessions can re-measure |

**Headline.** The engine suite (480 files, 13,884 checks, all green) takes 656 s locally and a median of 902 s on GitHub (p90 1,209, max 1,371).
It is throughput-bound: wall = CPU / 4. 69 % of the CPU is full games, mostly repeated sample sizes in about 30 files; 15 % is the first deck
build in each process; module and data loading is under 2 %. Whole-file redundancy is small (a coverage cover still needs 399 of 479 files),
but 13 Frodo-deck files replay the same smoke games (life, food and ring make the identical 500-game call), and the equivalence tests use 3-5x
the N they need. Plan: shard the GitHub job 4 ways (P1) and cut N with non-emptiness guards (P2-P7): *estimate* 150-180 s per shard, about 420 s
locally. Flaky: 3 engine timeouts at 300 s in 229 runs and one wall-clock check; in the UI, 4 files fail every time (stale expectations
after T-149, the v286 step labels and the ticket config) and 6 are flaky (timing, fullscreen, layout settle, one possible remote desync).

Every number below was measured in this session unless marked *estimate*. "Local" = this cloud container, 4 cores, Node 22.23.
GitHub = `ubuntu-latest` (4 cores, Node 22): per file it is 1.4-1.6x slower than local.

## 1. Baseline

| | Value |
|---|---|
| Engine test files | 479 `*.test.js` + `ct51-lib.js` (a helper that `run.js` also runs as a "test": it matches every `*.js`) = 480 runs |
| UI test files | 125 `*.ui.js` + `viewer-pick.helper.js` (same runner quirk) |
| Engine assertions | 13,884 passed, 0 failed (two full local runs, both green) |
| Local full engine run | **656 s** wall (run 2 with profiler: 667 s); per-file sum 2,464 s; 4 at a time |
| GitHub `engine` job | v307 merge (latest green default-branch run with logs): 933 s for the test step. Over 190 runs: min 484, **median 902**, p90 1,209, max 1,371 s |
| GitHub `windows` job | 47-54 s (checkout 10, launch tests 11, zip + start.bat 21). Not on the critical path |
| Files at least 30 s locally | 18 files = 1,242 s = 50 % of all test time |
| Files at most 2 s locally | 343 files = 345 s = 14 % |

**Critical path.** The run is throughput-bound, not dominated by one file: per-file sum / 4 = 616 s vs 656 s wall locally; on GitHub the sum of
medians is 3,675 s / 4 = 919 s vs 902 s median wall. The largest file (tune-pool-failure, 158 s local, 192 s median / 278 s max on GitHub) is a fifth
of the wall. The 40 s tail comes from alphabetical order putting all six `tune*` files last. So: **wall = total CPU / 4**; cut CPU, or add machines.

**Startup cost is small.** Bare `node`: 25 ms. `require(sim.js)` (22,462 lines): 50-70 ms. Reading + parsing all 326 set JSON files (347 files do it):
about 100 ms. The real per-process cost is the **first `buildDeck`** of a process: 550-630 ms for the Frodo deck, 11 ms when repeated (the engine
memoises card analysis per process). Profile over the whole suite (sum of 2,390 s of test-file time):

| Where | Seconds | Share |
|---|---|---|
| full games: `simulate`, `monteCarlo`, `matchMonteCarlo`, `podMonteCarlo`, `playMatch`, `comparePolicies`, `tune.*`, `compare.*`, `suggest.*` | 1,658 | 69 % |
| `buildDeck` (mostly first-build warm-up per process) | 368 | 15 % |
| other engine calls (`decide.resolveSync`, `analyze`, castCard...) | 164 | 7 % |
| module load + JSON parse | 40 | 1.7 % |
| rest (test code; tune-pool-failure's worker in a vm context: 141 s) | ~160 | 7 % |

In the 355 files under 3 s, 178 of their 305 s is the first-`buildDeck` warm-up, so merging small files into fewer processes would save at most about 180 s
of local CPU (about 65 s of GitHub wall). That is worth less than the sample-size cuts below and is riskier (shared engine state), so it is ranked low.

## 2. Where the time goes: the 30 slowest files

Local seconds (GitHub median). **Kind**: EQ = proves two computations equal (any fixed seed and small N proves it); SMOKE = "N games without an
error"; SHAPE = checks the form of a result (rows, ranges, determinism); STAT = needs its N (a significance or rate threshold).

| # | File | Local (GH) | Why it is slow | Kind | Cut without weakening it | Est. local after |
|---|---|---|---|---|---|---|
| 1 | tune-pool-failure | 158 (192, max 278) | 1 Tune search + 5 more in a vm-hosted `worker.js` pool, `n: 100` each | EQ | `n: 100 -> 20` (measured: 5/5 pass, 68 s); assert the search keeps ≥ 1 change so equality is not trivial | 68 |
| 2 | tune-parallel | 109 (170) | three searches twice (single + split), `n: 120/120/60`, pool of 400 top cards | EQ | `n: 30/30` for lands/kill (measured: pass); keep next-bracket at 60 (at 20 both sides are `none`); pool 400 -> 150; non-triviality guard | 65 |
| 3 | builtin-decks | 108 (145, 2 timeouts at 300 s) | 63 decks: 12 goldfish + 4 matches each + pods; grows with every new deck | SMOKE (+ card-reading checks, cheap) | 12 -> 4 goldfish, 4 -> 2 matches (as admiring-fermat); split into `builtin-decks-read` (cards, rules lines, t145 list: 11 s) and `builtin-decks-play` | 45 |
| 4 | compare | 103 (165) | `diagnose` 240 games x 3 opponents, `abTest` 60 (same deck) and 300 (worse deck) | SHAPE + 1 STAT | diagnose 240 -> 120 (53 rows; 80 gives only 25 against a "> 20" check) and abTest same 60 -> 10 (measured: passes). Keep the "worse" test's power but cut N by making the effect bigger (cut all but 4 basics: larger z at N 100) | 40 |
| 5 | tune | 81 (123, 1 timeout) | lands goal, `n: 300, rounds: 3`, z 3.9 | STAT | keep N; move to its own shard | 81 |
| 6 | tune-next-limits | 80 (128) | out-of-reach B5 `n: 150, minFinal: 400`; legality check runs 4 searches `n: 40` | STAT + SHAPE | the 4 legality searches only read `poolSize`: `n: 40 -> 4`. Keep the B5 run | 60 |
| 7 | spellslinger | 80 (135) | 300 `simulate` smoke, monteCarlo 400 (kill by T10: 96 % vs threshold 60 %), Veyran vs Frodo 200, mirror 100 | SMOKE + STAT (wide margin) | smoke 300 -> 60, monteCarlo 400 -> 100, vs-Frodo 200 -> 40; keep the mirror 100 (0.3-0.7 band) | 30 |
| 8 | loyalty-program | 77 (126) | 300 `simulate`, monteCarlo 400, 16 pairings x 20 matches | SMOKE | 300 -> 60, 16 x 20 -> 16 x 6 | 25 |
| 9 | policy | 68 (103) | `comparePolicies` 120 x 4 policies (twice, for determinism), 80, 60; 450 `simulate` + 100 `playMatch` smoke | SHAPE + SMOKE | 120 -> 30, 80 -> 20, 60 -> 20; smoke 450 -> 90, 100 -> 20 | 15 |
| 10 | second-breakfast | 56 (85) | 300 `simulate`, monteCarlo 500 (92 %), matches 200/120/120 (mirror 64-56) | SMOKE + STAT (wide) | 300 -> 60, 500 -> 150, 200 -> 60; keep the mirror | 25 |
| 11 | tune-kill | 52 (80) | `n: 240`, z 5.5 | STAT | keep, or `n: 160` after a 20-seed margin check (*Opus package*) | 52 |
| 12 | tune-next-bracket | 47 (68) | `n: 250, rounds: 5, minFinal: 500` | STAT | keep | 47 |
| 13 | table-facts | 44 (53) | builds all 63 decks 3 times (itself + 2 child processes), 126 goldfish games, 8 matches, a pod | EQ (skip on/off gives the same games) | one goldfish game per deck instead of two; the children reuse nothing, so keep them | 30 |
| 14 | fuzzy-rules | 38 (38) | `analyze` of every card in the database (all sets) twice, plus `build-fuzzy-index --check` | SHAPE | analyse the cards of the top-cards list (or every 5th card) for the on/off identity check | 12 |
| 15 | compare-parallel | 38 (59) | diagnose 60 and abTest 60, each single + split | EQ | diagnose to the smallest N that still gives ≥ 10 rows (20 gives 0: vacuous); A/B keeps 60 (at 20 there is no head-to-head and the check fails); add a non-empty guard | 25 |
| 16 | oracle-probe | 36 (43) | builds a one-card deck for database cards until one has a partial line (1,721 `buildDeck` calls, 18 s) | SHAPE | name the card (a fixture), keep a guard that it is still partial | 18 |
| 17 | ring | 35 (54) | 600 `simulate` only to print a histogram (no assertion) + monteCarlo 500 seed 9 | SMOKE | see the Frodo-smoke package: both loops go | 3 |
| 18 | parallel-parts | 32 (51) | goldfish 36, match 24 + impact second pass, pod 12, lab 30 x 3 modes, each single + parts | EQ | halve each N | 16 |
| 19 | impact | 27 (45) | matchMonteCarlo 200 + matchImpact 200 (equality and shape) | EQ + SHAPE | 200 -> 40 | 6 |
| 20 | decisions | 25 (39) | played games vs autopilot games, turn for turn (`resolveSync`) | EQ (essential) | keep | 25 |
| 21 | remote | 23 (37) | two copies of a game fed the same moves (`resolveSync`) | EQ (essential) | keep | 23 |
| 22 | confidant-shehulk | 23 (38) | 600 `simulate` smoke | SMOKE | Frodo-smoke package | 2 |
| 23 | lab-scenarios | 21 (30) | `comparePolicies` 12 games in 'field' mode per scenario | SHAPE | 12 -> 6 | 12 |
| 24 | boromir | 21 (35) | 600 `simulate` smoke | SMOKE | Frodo-smoke | 2 |
| 25 | life | 20 (29) | monteCarlo(frodo, OPTS, **500, seed 9**) | SMOKE | Frodo-smoke: food, life and ring make the *identical* call (same fixture, options, N, seed): the same 500 games three times | 2 |
| 26 | grist-lands-jennifer | 20 (30) | 600 `simulate` smoke | SMOKE | Frodo-smoke | 2 |
| 27 | graveyard | 20 (31) | 600 `simulate` smoke | SMOKE | Frodo-smoke | 2 |
| 28 | fetchlands | 20 (32) | 300 `simulate` (second-breakfast deck), monteCarlo 300 | SMOKE | 300 -> 60 each | 5 |
| 29 | tutors | 19 (32) | monteCarlo(frodo, 600, seed 9) | SMOKE | Frodo-smoke | 2 |
| 30 | spare-foods / scry / sorin | 19 each (28-31) | 600 `simulate` smoke each | SMOKE | Frodo-smoke | 2 each |

Also in the 30-60 range: food 18, liliana 17, tokens (monteCarlo 400 seed 9: the first 400 of the same games), mirror 23 (zero unique coverage),
sets 17 (zero unique coverage). And eight files build **all 63 built-in decks** (about 9-10 s of `buildDeck` each, 93 s in total): deck-brackets,
fastest-duel, builtin-decks, fix-deckabilities-copy, puzzles, teach-ct20b, table-facts, winseeds. Two of them (teach-ct20b:136,
fix-deckabilities-copy:30) call `tools/lib/fastest.js loadDecks()` to play **one** duel between two decks: a `loadDecks(['a.txt','b.txt'])` option saves
about 16 s.

**Statistical tests that keep their N** (the plan does not touch them): tune (z 3.9 at n 300), tune-next-bracket (B2 -> B3 reached, z > 2),
tune-next-limits' B5 run (minFinal 400), compare's "worse" verdict (z -3.2 at N 300: half the N would put it at about -2.3, too close to the line, unless the
effect is made bigger), the mirror-evenness checks in spellslinger (100) and second-breakfast (120). tune-kill (z 5.5) is the one candidate, for a
careful session only.

### 2.1 Reduced-N trials (measured, in a scratch worktree; nothing committed)

| File | Change | Result | Local s (was) |
|---|---|---|---|
| tune-pool-failure | n 100 -> 20 | 5/5 pass, each pool scenario 9-12 s (fixed cost: every vm sub-worker re-parses sim.js) | 68 (158) |
| tune-parallel | n 120/120/60 -> 30/30/20 | 3/3 pass, **but** the next-bracket case returns `none`: equal because both are empty. Keep its n at 60 or add the guard | 58 (109) |
| compare-parallel | 60 -> 20 | diagnose: equal with **0 rows** (vacuous); A/B: **fails** (no head-to-head at N 20) | 15 (38) |
| compare | diagnose 240 -> 60, same-deck A/B 60 -> 10 | same-deck A/B passes at 10; diagnose **fails** "every card row has a verdict" (8 rows; needs > 20). Rows by N: 40 -> 4, 80 -> 25, 120 -> 53, 160 -> 73 | 72 (103) |
| spellslinger | smoke 300 -> 60, MC 400 -> 100, vs-Frodo 200 -> 40 | 61/61 pass, kill by T10 97 % (threshold 60 %) | 26 (80) |
| impact | 200 -> 40 | pass (same-matches equality and row checks) | - (27) |

Lessons for every package: **an equivalence test at small N must assert that what it compares is not empty** (rows > 0, a kept change, a
head-to-head), or it proves nothing. And a SHAPE check with a count threshold sets a floor on N (compare's diagnose: 120, not 60).

**Review of `claude/admiring-fermat-muyrl1` (334b2cd)**: do not merge as it is. Its compare-parallel diagnose 60 -> 20 makes that equality
vacuous (0 rows); its compare diagnose 240 -> 80 passes with 25 rows against a "> 20" check (no margin); its README line says "about 11 minutes"
for a run that is 656 s (11 min) today *before* the trims. The other trims (builtin-decks 12 -> 6 and 4 -> 2, loyalty 20 -> 8 matches,
spellslinger 200 -> 80, tune-pool-failure 100 -> 30, tune-parallel 120 -> 40) are in line with this plan; P2/P4/P5 redo them with guards.

## 3. Redundancy (measured)

Method: each engine file ran alone with `NODE_V8_COVERAGE`; the V8 block ranges were turned into covered characters of every `goldfish/static/*.js`
(byte level, because sim.js packs a lot per line: 2,523 of its lines are over 300 characters), merged into one partition, and compared per file
(scripts in `docs/test-audit/scripts/`). The suite covers 95.8 % of sim.js's non-blank characters (2,600,800 of 2,715,957), decide.js 94 %, tune.js
94 %, compare.js 96 %. Not covered by engine tests: versus.js, choices.js, app.js (browser only), remember.js 29 %, insights.js 42 %.

### 3a. Files that add no coverage of their own (97 files)

97 of 479 files cover nothing that no other file covers. Only 11 of them have a *single* file that contains all their coverage
(`coverage-per-file.csv`, column `smallest_superset_file`). Coverage subset is not redundancy: almost all 97 are card-scenario files whose checks
read a *different outcome* of shared code (a counter, a target, a life total). Reading them, the only ones that are redundant in what they prove are
the game loops:

| What | Files | Proof |
|---|---|---|
| Frodo-deck smoke loops: 400-1,100 goldfish games each, asserting only "no errors" (the counts they compute are `console.log` only) | spare-foods, scry, sorin, liliana, confidant-shehulk, grist-lands-jennifer, boromir, graveyard, life, food, tutors, tokens, ring | as a group these 13 files have **0** characters of unique coverage; 264 s local, 418 s GitHub (sum of medians). life, food and ring make the identical `monteCarlo(frodo, OPTS, 500, 9)` call; tutors (600, seed 9) and tokens (400, seed 9) replay the same seeds; sorin's coverage is inside ring's, confidant-shehulk's inside graveyard's |
| timing-* group (5 files) | timing-cleanup, timing-combat-phases, timing-extra-turns, timing-first-strike-step, timing-next-end-step | 0 unique as a group, but each asserts a distinct step order: keep (they cost 0.6 s each) |
| mirror, sets | mirror (23 s), sets (17 s) | 0 unique each: read them for a smaller N (both smoke-heavy), not for deletion |
| version / visit / remote-ice | 0.1 s each, mutually contained | tiny; leave |

A greedy set cover needs **399 of 479 files** to keep every covered character, so whole-file deletion is not where the time is: the fat is inside
files (repeated games), and the plan cuts sample sizes rather than files.

### 3b. Generations of the same mechanism

| Group | Files | Shared mechanism | Union cov. (chars) | Lost if the whole group went |
|---|---|---|---|---|
| rules-batch1..85 | 83 | engine rule batches, one card set per batch, each on a bare board | 1,576,811 | 184,357 |
| t145-* (a-j, af-1..11, gj, go, ko, pz, s, tz) | 51 | Teach batches: each card's lines read ok + a board check | 1,226,291 | 84,913 |
| teach-ct20b..ct55 (+ ct51-lib) | 38 | card-teaching batches; 43 files share `ct51-lib.js` | 1,471,711 | 32,174 |
| teach-cmdr-1..5 | 5 | commander slices | 1,080,963 | 53,160 |
| t139-* | 10 | activated abilities and planeswalkers read in full | 993,666 | 25,529 |
| nl-* | 6 | neutral-queue lines in a linked 1v1 | 1,190,938 | 14,296 |
| t143-a..g, t144-h..m, t144-loyalty | 14 | ability targets locked on the stack (CR 602.2b/603.3d/608.2b), cost paid at activation | 1,021,019 | 5,138 |
| full-support-* | 12 | built-in deck lines in a match (combat, counters, removal...) | 1,263,770 | 8,134 |
| eng-* | 5 | ENG-COMBAT2/CTRL4/LOCK5/RESP1/SAC3 | 1,145,189 | 6,016 |
| review289..325 | 13 | Codex review repros, one per finding | 1,124,174 | 4,130 |
| t100-* | 8 | opponent/solo neutral lines | 1,036,303 | 3,225 |
| wk-* | 5 | oracle-probe watch list | 1,119,422 | 2,216 |
| priority-stage1..5 | 5 | T-127 stack and priority stages | 864,890 | 79 |
| timing-* | 5 | step order | 843,287 | 0 |
| tune*, compare* | 6 + 2 | search and A/B | 1,059,290 / 1,142,764 | 17,169 / 7,577 |

Each generation adds cards, not re-tests of the same card: the per-group unique numbers are mostly card-specific branches. Not worth merging for
speed (each file is under 2 s); worth it only for readability, and merging touches files other sessions append to. Recommendation: **leave the
card groups alone**; fix their hygiene (3d).

### 3c. Duplicated helper boilerplate

| Pattern | Files |
|---|---|
| own `const check = (n, ok, d) => ...` | 433 |
| read and parse all 326 set files (`index.json` loop) | 347 |
| own `find = n => ...` (database lookup) | 244 |
| own `bare()` board | 220 |
| use `ct51-lib.js` (check, bare, putOn, duel, seated, cast...) | 43 |
| use `tools/engine/lib.js` (`L.db()`) | 13 |

Costs almost no time (the set reading is about 0.1 s per file); it costs reading and copy-paste errors (three t139 files carry t139-deck-cards'
header word for word but test other cards). Proposal: promote `ct51-lib.js` to `tests/lib/scene.js` (and fix `run.js` to run only `*.test.js`),
use it for new files, and migrate old files only when they are edited anyway. A mass migration would touch 400 files that every engine session
appends to: not worth the merge conflicts.

### 3d. Tests that assert nothing, and other hygiene

- **45 vacuous checks** (`vacuous-checks.csv`): 30 pass a literal `true` (`check('smoke', true, ...)` in eng-sac3:75, 156; dungeon:118 "the Undercity
  completion counts", eng-lock5:71...), 15 end in `|| true` (graveyard:42, stack-group-b:45, stack-model:40, t100-opp2:49, t103-earthbend:89 (`&& false) || true`),
  teach-cmdr-5:233, teach-ct48:275, teach-ct49:178, teach-ct53a:45, teach-ct54c:87, teach-ct55:182, winota-teach:105, rules-batch28:59, dungeon:87; nl-ac:58
  is a false positive of the scan). Each either becomes a real condition or is deleted with its name. Making one real may expose an engine bug:
  that goes to the engine owner, not into a weaker test.
- **A wall-clock assertion**: combo-odds.test.js:91 "...in under 3 seconds". It failed in this session's coverage run (3,668 ms) and is at the
  mercy of runner load. Replace with a work-count bound or a generous budget scaled to a calibration loop.
- **Golden data**: fastest-duel failed in 14 of 229 GitHub runs, always for a real reason (a new deck without a `fastest.json` line, or an engine
  change that moves a stored game). Not flaky; the message already names the regeneration command. Keep.
- Contradicting expectations: none found by name scan beyond the vacuous ones; graveyard:42 ("never sacrifices for an ordinary spell ... || true") and
  t103-earthbend:89 look like checks that were neutralised when a rule changed instead of being updated: read those first.

### 3e. Proving that nothing was lost

1. **Coverage diff**: run `docs/test-audit/scripts/cov-run.js` + `cov-analyze.js` before and after a package; the union of covered characters per
   script must not drop, and no file's unique characters may vanish unless the package moved them to a named file.
2. **Assertion inventory**: every `check(` name that disappears must be listed in the package's report with where its proof went.
3. **Mutation spot check** (`scripts/mut-run.js`): the sim.js hunks of the Review 318 / 325 fix commits (d435f65e, 5674d3fc, 55a94df5: 40 hunks, 37
   still revert cleanly on Version 308) are reverted one at a time in a scratch worktree; the files whose coverage touches the reverted lines are run;
   the slimmed suite must still fail for every mutant the full suite failed for. Results of this session's trial in section 7. Extend it with the fix
   commits of the pre-review findings in `docs/prereview-nl-findings.md` (origin/claude/main-coordination).

## 4. Flakiness and known failures

### Engine (GitHub, 229 runs)

| File | Failed runs | Mechanism | Test or product | Fix cost |
|---|---|---|---|---|
| builtin-decks | 8 (2 timeouts at 300 s, max 300) | grows with every deck (63 now); 145 s median, 300 s under load | test size | package P5: small |
| tune | 1 timeout (max 300) | 123 s median, heavy | test size; keep N, give it its own shard | P1 |
| tune-pool-failure | 0, but max 278 s of 300 | equivalence with n 100 in a vm pool | test size | P2: small |
| combo-odds:91 | 0 on GitHub; failed here under coverage | wall-clock bound | test bug | trivial |
| fastest-duel | 14 | golden data out of date on that branch | process, not flaky | none |
| decisions, interaction, t118, rules-batch17, dungeon, stack, explore... | 1-5 each, on single work branches | real regressions on that branch, fixed before merge | product (caught) | none |

All 24 runs on the default branch in the window passed; every failure was on a work branch (a regression fixed before merge, or a timeout).
Two full local runs: 480/480 green both times.

### UI (4 runs of each failing file: the full cold-cache run + 3 repeats with a warm cache, `--jobs 3`)

| File | Failed | Failing checks | Mechanism | Test or product | Fix cost |
|---|---|---|---|---|---|
| compact.ui.js | 4/4, 78 checks | "X: Practice / duel / pod hides the bar ..." at every size (75) | measures `.topbar` *height* = 0; since T-149 the bar slides away (stays laid out, height 51-124 px) | **test stale** (expectation contradicts T-149) | small: measure "bar bottom ≤ 0" or the T-149 class |
| compact.ui.js | 4/4, 3 checks | "duo spanned: Practice/duel/pod keeps everything off the hinge" | the speed bar (10-1014 px) and the loop button sit across the 540-574 hinge | **probably product** (layout on a dual screen) | medium, layout session |
| decisions.ui.js | 4/4, 3 checks | step bar "on: Main" (app says "Main 1"); walk without `untap`; "opponent's main step is lit" | step labels renamed in the v286 bundle (2026-11-30); the untap line is no longer logged | **test stale** for the label; the missing untap line needs a decision (product or test) | small |
| ticket-endpoint.ui.js | 4/4, 12 checks | "unconfigured: GitHub link as before", "Request sent: 3 cards" | `ticket-config.js` now ships a real endpoint, so "unconfigured" (served the real file) is configured; the Teach list lost one unread card (taught since) so 2 cards, not 3 | **test stale** (data) | small: route an empty config; derive the card count |
| watch-replay.ui.js | 4/4, 1 check | "Build: the line is one line high, its explanation is folded behind the i" | layout of the Build line changed (audit steps 7-11, 2026-12-01) | test stale or product: read | small |
| topbar-consistent.ui.js | 3/4 | "bar opened with ☰: the full-screen button goes in and back out [false -> false -> false]" | the Fullscreen API in headless Chromium refuses without a fresh user gesture; timing-dependent | **test (environment)** | small: stub `requestFullscreen` / check the class toggle |
| desktop-viewer.ui.js | 2/4 | "the rabbit end plays the autopilot much faster [2368 vs 1193 ms]", "a lower slider position is slower [4700 vs 2972]" | wall-clock ratios of autopilot speed under 3 parallel browsers | **test (timing)** | small: assert the pace value / scheduled delay, not elapsed time |
| combo-spotlight.ui.js | 2/4 | no result: `TimeoutError` at 60 s | a 60 s wait for the spotlight run under load | test (timeout) | small |
| versus-end.ui.js | 2/4 | "6.9" sideways 956x440: every button ... at least 40px, on the screen and not covered [Accept, Decline]" (the known one) | measured while the end panel is still animating in | test (no settle) - confirm with a trace | small |
| versus-fit.ui.js | 1/4 | "iPhone Pod: every card in play ... inside the screen [card widths 14px, 28px...]" (the known one) | measured before the pod layout settles | test (no settle) | small |
| combat-remote.ui.js | 1/4 | "...and the two games are still the same game" | two linked copies diverged once | **could be product (a remote desync)**: needs a seed and a trace before calling it a test bug | medium, remote owner |

The PROJECT_STATE list was right about versus-fit, versus-end, compact (78) and decisions.ui (3); add ticket-endpoint (12), watch-replay (1),
topbar-consistent, desktop-viewer, combo-spotlight and combat-remote. Also: **UI tests write into tracked files** (`docs/mockups/insights/*.jpg`,
`docs/mockups/replay-snapshots/*.jpg`, `docs/mockups/combo-spotlight/*.jpg`; 10 files reference `docs/mockups`): every UI run leaves a dirty tree.
Write screenshots only when an env variable names a folder (as crisp-strip already does with `CRISP_SHOTS`).

## 5. UI tests

`docs/test-audit/ui-timings.csv` (one cold-cache run, `--jobs 3`): 126 files + `viewer-pick.helper.js` (run as a test by the `*.js` filter),
**6,437 s summed, about 36 min wall** at 3 at a time; median file 20 s. A run longer than 30 min also needs a longer limit in any harness.

| | |
|---|---|
| Slowest | replay-snapshots 518 s (plays whole Duels to the end in the browser, `waitForFunction(game.over)` up to 180 s), table-fullscreen 483 (630 checks), crisp-strip 477 (7 devices, a fresh context and app boot each), step-strip 412, tutorial 239 (27.8 s of literal `waitForTimeout`), remote-rejoin 228, compact 224, tutorial-game 187, table-fit 174, card-effects-suite 167. The first four are within 25 % of the 600 s per-file cap |
| Scryfall | 101 of 126 files reach Scryfall (1,747 API requests, 19,416 image requests in the cold run; all go through Node's `fetch` via `ctx.route`, so the existing `tests/ui-fetch-cache.js` sees every one). The cache filled to 186 MB: 84 MB JSON (432 answers), 94 MB images. 26 files need no network (list: `ui-timings.csv`, columns 5-6 = 0) |
| Fixture | Committing the raw cache is too big. Two options: (a) `actions/cache` of `ISF_SCRY_CACHE` in a GitHub UI job (no commit; a weekly key), (b) a committed slim fixture: only the JSON fields the app reads, gzip, and one stub image for every image request (estimate under 10 MB). (a) first |
| Sharing | Each file already uses one browser (`chromium.launch` once). The device loops (crisp-strip, compact, table-fit, step-strip) open a new context per device because device emulation (DPR, isMobile) needs it; within one device class a resize of the same page is enough |
| Fixed waits | `waitForTimeout` literals sum to 28 s in tutorial, 20 s in compact, 18.5 s in table-fit, 12.9 s in card-effects-suite, 10 s in tap-swipe: replace with waits on state |

## 6. The plan: work packages

Estimates in seconds of the GitHub `engine` job wall time today (902 s median), using GitHub = 1.45 x local and wall = CPU / 4. "Owns" = the only
files the package edits; no two packages in the same wave own the same file.

| # | Package | Owns (files) | Saves (GitHub wall / local wall) | Risk | Proof nothing was lost | Model |
|---|---|---|---|---|---|---|
| P1 | **Runner: shards + longest first.** `run.js --shard k/n` balanced by a checked-in `tests/timings.json` (greedy longest-first); within a run start the longest files first; run only `*.test.js` / `*.ui.js`. `tests.yml`: a 4-way matrix (public repo: free runners, 20 concurrent jobs), `fail-fast: false`, and no second run of the same commit (31 of the last 100 commits ran twice: `push` on `claude/**` and `pull_request`; e.g. keep `push` for the default branch and branches without a PR, or a concurrency group keyed on the SHA) | tests/run.js, .github/workflows/tests.yml, tests/timings.json (new), tests/README.md (runner lines only) | ~900 -> ~260 s (4 shards); local tail -40 s | low (workflow change: tell MAIN, it is a shared file) | same file list and pass counts per shard sum to the unsharded run | Sonnet, medium |
| P2 | **Equivalence tests at small N**: tune-pool-failure (n 20), tune-parallel (n 30/30, next-bracket 60, pool 150), compare-parallel (diagnose ≥ 10 rows, A/B 60), parallel-parts (half), impact (40); each gets a guard that the compared result is non-empty (≥ 1 kept change / ≥ 10 rows / a head-to-head), see 2.1 | those 5 files | ~ -95 s / -65 s | low | equal-result checks still pass; mutation trial on tune.js (revert a joinParts line) still fails | Sonnet, medium |
| P3 | **One Frodo smoke file**: delete the game loops of the 13 Frodo files (keep every scenario check), add `frodo-smoke.test.js` with one 600-game `simulate` sweep + one monteCarlo 500 (seed 9) and the logs that were printed | the 13 files + the new file | ~ -85 s / -57 s | low | coverage union unchanged (measured: the 13 loops add 0 unique chars); the new file fails on an injected throw in `simulate` | Sonnet, low |
| P4 | **Deck-fixture smoke and shape N**: spellslinger, loyalty-program, second-breakfast, policy, fetchlands, lab-scenarios (numbers in section 2); keep the STAT checks' N where the margin is not wide | those 6 files | ~ -75 s / -50 s | low-medium | every STAT check prints its margin; none within 25 % of its threshold after the cut | Sonnet, medium |
| P5 | **Built-in decks**: builtin-decks split into read/play files and 12 -> 4 / 4 -> 2 games; `fastest.loadDecks(files)` option used by teach-ct20b, fix-deckabilities-copy (and winseeds if it needs a subset); table-facts one game per deck | builtin-decks (+ new builtin-decks-play), teach-ct20b, fix-deckabilities-copy, winseeds, table-facts, tools/lib/fastest.js (tell MAIN: tools) | ~ -35 s / -25 s, and no more 300 s timeouts | low | per-deck error check still covers every deck; the T-145 known-partial list check is unchanged | Sonnet, medium |
| P6 | **compare and the slow SHAPE files**: compare (diagnose 120, same-deck 10, a bigger "worse" effect at N 100 with z printed), fuzzy-rules (a sample for the identity check), oracle-probe (named partial card) | compare, fuzzy-rules, oracle-probe | ~ -40 s / -27 s | medium (one STAT check redesigned) | the redesigned "worse" check keeps |z| > 3 over 10 seeds | **Opus**, medium |
| P7 | **Statistical tune tests**: tune-next-limits' legality searches n 4; tune-kill n 240 -> 160 only if 20 seeds all keep z > 3; leave tune and tune-next-bracket | tune-next-limits, tune-kill | ~ -15 s / -10 s | medium | seed sweep recorded in the report | **Opus**, high |
| P8 | **Hygiene**: the 45 vacuous checks made real or deleted; combo-odds wall-clock bound; t139 copied headers; `ct51-lib.js` -> `tests/lib/scene.js` (keep a re-export at the old path); README rows | the files in vacuous-checks.csv **minus** graveyard, grist-lands-jennifer, spellslinger (P3/P4 own them and fix those lines), combo-odds, tests/lib/ | 0 s (reliability) | medium: a real check may fail and reveal an engine bug -> report to the engine owner | each changed check named in the report with old/new condition | Sonnet, medium |
| P9 | **UI**: offline Scryfall fixture (record the JSON answers; images stubbed), fix the known failing UI checks (section 5), share one browser per file where a file opens several | tests/ui-fetch-cache.js, tests/fixtures/scryfall/ (new), the failing *.ui.js files | UI run time (section 5); makes a GitHub UI job possible | medium | every UI file green 3 runs in a row with `--jobs 3` | **Opus** for the layout failures, Sonnet for the fixture |
| P10 | (optional, later) **Batch host for small files**: run the ~350 files under 3 s in a few long-lived processes to skip the 0.55 s first-`buildDeck` each | tests/run.js (after P1 lands) | ~ -45 s / -45 s | medium-high (engine module state shared between files) | full run twice, files in two different orders, same results | Opus, high |

**Expected result** (*estimate*): P2-P7 cut about 345 s of GitHub CPU-wall (902 -> about 560 s unsharded); P1 divides what is left by four:
**about 150-180 s per shard**, the floor being the longest single file (tune.test, 123 s median on GitHub). Local full run: 656 -> about 420 s.

**Order and parallel slicing** (8 sessions at once; no two own the same file):

- Wave 1, in parallel on separate branches: P1, P2, P3, P4, P5, P6, P8, P9 (8 sessions). P7 waits for P6 (shared knowledge of the tune margins,
  and both need a careful model).
- MAIN merges in this order: P1 first (runner only), then P3 (biggest, simplest), P2, P4, P5, P6, P8, P7, P9. Each merge: full engine run on GitHub,
  `coverage diff` (3e step 1) for packages that delete code paths' tests (P3, P5, P6), and the mutation spot check after P3 and after the last package.
- P10 only after P1-P7 are verified, and only if the shard time still matters.

**Decisions needed from MAIN / the owner**

1. P1 changes `.github/workflows/tests.yml` (a 4-shard matrix): this is a shared file. Approve 4 shards (public repo: no minutes cost)?
2. P5 adds an option to `tools/lib/fastest.js`: OK for a TEST session to touch it?
3. Statistical tests (tune, tune-next-bracket, compare's "worse"): keep their N as recommended, or allow a separate nightly job for them?
4. P9: is a committed Scryfall fixture (JSON, images stubbed) acceptable in the repository?

## 7. Mutation spot check (measured)

`scripts/mut-run.js` on 17 of the 37 revertible hunks of the Review 318 / 325 fix commits: each hunk reverted alone in a scratch worktree of
Version 308; every engine file under 10 s whose coverage touches the reverted lines was run (files of 10 s or more were left out for time).

| Mutant (commit-hunk) | Files touching it | Run | Failing files |
|---|---|---|---|
| 55a94df5-00, -01, -07; 5674d3fc-01, -08, -09, -13, -15 | 5-202 | 3-181 | **review325 only** |
| 55a94df5-05, 5674d3fc-00 | 59 / 468 | 43 / 421 | review325, wk-ac |
| d435f65e-02, -05, -07 | 8-225 | 4-180 | **review318 only** |
| d435f65e-00 | 470 | 423 | 279 files (the hunk breaks a shared call) |
| 55a94df5-03 (fuse modes from hand only, a seated person) | 22 | 12 | **none** |
| d435f65e-09 (`mustAttackNow` in one attacker path) | 5 | 3 | **none** |
| d435f65e-12 (Time Stop via `stopTheTurn` in the cast path) | 62 | 43 | **none** |

What it shows: (1) 12 of the 14 caught bugs are caught by **one file** (the review test written for them), although that file has almost no unique
coverage (the review group: 4,130 unique characters). Coverage subset is not redundancy: the review files must not be merged away or trimmed.
(2) Three reverted fixes are caught by no file under 10 s: candidate test gaps (or the slow files catch them; run them to know) for P8.
(3) The protocol for every execution package: run the mutants of 3e step 3 before and after; the set of caught mutants must not shrink.
Raw: 17 mutants, about 12 minutes of 4-core time.

## 8. Hand-over

- Done: everything above; branch `claude/test-audit` (docs only), draft PR #327 (checks green on earlier heads).
- Not done: mutants with files of 10 s or more; the other 20 revertible hunks; the pre-review-findings commits; a coverage diff of an actual
  slimmed branch (that is the execution sessions' proof step); a trace for combat-remote's one divergence.
- Gotchas: a full UI run takes about 36 min and leaves `docs/mockups/*.jpg` modified (restore with `git checkout -- docs/mockups`); a cold
  Scryfall cache is 186 MB (`ISF_SCRY_CACHE`); the coverage run is 1.3x slower per file and its reduction step is single-threaded; the
  combo-odds 3 s check fails under coverage.
- Exact next action (MAIN): decide the four questions in section 6, then assign wave 1 (P1-P6, P8, P9) from the table, each from the live version.
