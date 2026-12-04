# INT-R9: round-9 integration (compile and test)

Role: TASK session, integration for round 9 (INT-R9). Reports to MAIN 8 (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium. Branch: `claude/merge-r9`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ c18f8819 (Version 336).
Plan: docs/agents/INT-R8.md "Recommendations for round 9" (areas 1-6, lean six-session plan, process changes a-h).
Owner: "Go now on round 9". Weekly usage limit near: lean round, no part 2s, no new scope; leftovers go to round 10.

## Job
Merge the round-9 branches (`claude/r9-NN-<area>`, from v336; tests `tests/engine/r9-NN.test.js`; notes `docs/agents/r9-NN.md`) at their REPORTED commits
in dependency order (R9-01 before R9-03: both near tryCounter/instantWindow). Per batch: each merged branch's test file + neighbours;
`node tests/run.js fastest-duel`; `node tools/every-default-sweep.js` (bad 0); `node tools/autopilot-fingerprint.js /home/user/iceyfish <out> --olog`
diffed per line vs the union of reported lines; GitHub "engine" on the pushed head (no push while a run for the branch is still running).
Every ok matrix cell names its test; gaps go back (test-only). Reds go back to their owner. INT-R9 writes the tests/README.md rows.
Merge live in whenever a new Version goes live. A work session is archived only after the combined run on its branch is green.
At the end: `node tools/engine/probe-slices.js` on the final branch for round 10's briefs. One branch to MAIN; no PR, no merge into the default branch.

## Roster
All six started by MAIN 8 from v336. No wave B.
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R9-02 | session_01K5kL4X39o9mauUa35VqTdF | claude/r9-02-probe | probe part 4 (tool only, Sonnet low) | Complete 01:27Z 05cc64c (CI green); merged 01:30Z; archived after f50c623 green |
| R9-01 | session_01K5kL4ZUphLknTWcAT35fCH | claude/r9-01-stack6 | stack part 6 (+ responseCards possible regression); merge before R9-03 | Complete 01:26Z b645f1e8 (CI green); merged 01:28Z; archived after f50c623 green |
| R9-03 | session_01K5kL4XfEDi3SocTuCeVbxY | claude/r9-03-podreach3 | Pod reach part 3 | Complete 01:26Z 9a1bc65d (CI green); merged 01:30Z; archived after f50c623 green |
| R9-04 | session_01K5kL4ZJtfAZCaa2hjn2XAV | claude/r9-04-permits5 | permissions part 5 + g._casting failed-cast bug | Complete 01:36Z 1a1a5cbd (CI green); merged 01:40Z; archived after 0d756b4 green |
| R9-05 | session_01K5kL4ZD79ZaC9PeKeQmMRg | claude/r9-05-counters3 | counters part 3 (_paDiedT divergence first) | Complete 01:42Z feccac07 (CI green); merged 01:44Z; gap sent 01:43Z (Arcbound Whelp Remote) |
| R9-06 | session_01K5kL4VoT1qWhWoyKXbFC5X | claude/r9-06-damage4 | damage part 4 (prevention) | Complete 01:29Z 8ddf953d (CI green); gaps sent 01:31Z; gap fix 3a2cc8de 01:35Z; both merged 01:38Z (one conflict in fxValue fight line, kept both); archived after 0d756b4 green |

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|

## Test status
Log:
- 01:02Z started. Base v336 (c18f8819): every-default-sweep bad 0 (3228 turns, 10846 questions); fingerprint e4f67b320d7817384197be0b0152766a (= merge-r8 final). 01:02Z roster from MAIN 8 (six sessions, all from v336, briefed with hot-spot owners and their PROBE-R8-SLICES slice).
- 01:16Z R9-05 heads-up: the R8-07 '_paDiedT' divergence is really tryCounter0's Commandeer pitch2 way (offered to a person for any spell with auto=true); fix is one line in tryCounter0 (`if (!big) auto = false`), R9-01's hot spot. Passed to R9-01 01:17Z; tryCounter0 to check by hand. R9-05 also widens X=0 in enterWithTriggers (first x0 rule) and tweaks t145-a / builtin-rules fixtures.
- 01:26Z R9-01 Complete b645f1e8 (CI green; 57 checks). Regression verdict: R8-03 regression (responseCards skipped every a.counter card), fixed with r901Plain. tryCounter0 wmv uses the front face mv for a battleCast. Fingerprint 0 lines. Merged 01:28Z (a589827), clean. Matrix read: Goldfish cells for the battle, Avarice and RtF cite the shared seeded-games check ('Goldfish / Duel auto / Pod: seeded games', deck of these cards: no crash) plus each card's own 'B/C/D Practice / Goldfish' check: accepted.
- Batch 1 (+R9-01): r9-01 57, r8-01, r8-02, r8-03, stack, stack-view/-group-b/-group-c/-model/-cards, trigger-stack, full-support-counters, fastest-duel 10/10 pass.
- 01:26-01:27Z reports: R9-03 9a1bc65d (CI green; 86 checks; fingerprint 0 lines), R9-02 05cc64c (CI green; tool only; Mystic Snake, Spellstutter Sprite, Three Steps Ahead counter mode NOOP -> EXECUTED(scene); Hydroelectric Specimen NOOP and Wyll's Reversal SILENT stay = autopilot judgment; engine gap: tryCounter0 olDone regex misses spree "+ {cost} — Counter" lines). R9-01 confirmed its tryCounter0 edits: wmv line before big, castMv -> wmv in big/worth.
- 01:30Z merged R9-02 05cc64c, R9-03 9a1bc65d: clean. Hand-checked instantWindow (R9-03 5th arg 'only', bystanderWindows from autoRespondAttack) vs R9-01 r703Window/priorityRound: separate lines. Batch-1 sweep/fingerprint stopped (files changed under them); re-run on batch 2.
- Batch 2 (+R9-02, R9-03): 29 files pass (r9-01/02/03, r8-01/02/03, r7-02/03/10, r6-08, r5-01, pod, pod-target, pod-rehearsal, decisions(+autopilot-1..3), priority-seats, fix-351, stack, stack-group-c, trigger-stack, builtin-rules, fastest-duel 10/10).
- 01:29Z R9-06 Complete 8ddf953d (CI green; 99 checks; fingerprint 0 lines; full local suite 615 files). canBlock now enforces fear for every fear creature (game-wide, rules-correct). Matrix gaps sent 01:31Z (test-only): Remote n/a with a question asked (Courageous Resolve, The Last Agni Kai, Monstrous Onslaught, Heart-Piercer Manticore, Profane Command fear mode); Blessed Respite Practice needs its own check.
- GitHub on a589827 (batch 1: R9-01): engine + 4 shards, plan, windows success 01:34Z.
- Batch 2 sweep: bad 0 (3228 turns, 10846 questions); fingerprint e4f67b32 unchanged = union of reported lines (R9-01, R9-02, R9-03: 0 lines). Batch-2 fingerprint run in worktree at ca8b142 (the first attempt left no output).
- 01:35Z R9-06 gap fix 3a2cc8de (test-only, CI green, 109 checks): own two-device Remote checks for Courageous Resolve (no question reaches a seat: state equality), The Last Agni Kai, Monstrous Onslaught, Heart-Piercer Manticore, Profane Command fear; 'Blessed Respite: Practice (no opponent)'.
- 01:38Z merged R9-06 8ddf953d + 3a2cc8de. ONE conflict in fxValue's fight line: R9-03 `threat(pr.o || g.opp, ...)` (far-seat fight value) vs R9-06's new selfFight (Voracious Hydra) branch + `else if` fight + r906Fear line: kept R9-06's lines with R9-03's pr.o. Note: R9-06's selfFight value scans g.opp only (Pod far seats not valued; round 10).
- Batch 3 (+R9-06): 20 files pass (r9-06 109, r9-03, r9-01, r8-08, r8-02, r7-08, r6-06, combat*, fight*, pod, pod-target, decisions(+autopilot-1..3), builtin-rules, fastest-duel 10/10). Sweep/fingerprint from worktrees.
- Batch 3 sweep (worktree a78f654): bad 0 (3228 turns, 10846 questions); fingerprint e4f67b32 unchanged = R9-06's 0 lines.
- 01:36Z R9-04 Complete 1a1a5cbd (CI green; 111 checks; first head 6c989fef had a wk-dg red, fixed). Silas Renn / Gale on permitGrant (once); cost reducers and cast-trigger readers off yardCastTurn; seated sheets for Baral's / Rishkar's Expertise, Torrential Gearhulk, Mizzix's Mastery; g._casting: castCard0 is now a wrapper over castCard00 that restores g._casting on a failed (null) cast. Fingerprint 0 lines. Matrix: 8 cells per card, each '<card> [mode]'; Goldfish = '8 goldfish games finish' + the card's Practice scene (accepted, as R9-01).
- 01:40Z merged R9-04 1a1a5cbd, clean. castCard0 hand-checked: no other round-9 branch edits castCard0 (R9-06's fear/fog lines are in canBlock/shield paths).
- Batch 4 (+R9-04): 54 files pass (r9-01/03/04/06, rules-batch2/4/22/82, wk-dg/os/tw/hn, teach-370, teach-cmdr-2, r5-01/02/07, r6-04, r7-04, r8-04/05, spellslinger, decisions(+autopilot-1..3), fastest-duel 10/10).
- GitHub on f50c623 (batch 2: R9-01..03): engine + 4 shards, plan, windows success 01:41Z.
- 01:41Z R9-01, R9-02, R9-03 archived (combined run f50c623 green). Usage at archive: R9-02 (Sonnet low) $1.16, 21,854 out, 5.97M cache read, 155k context; R9-01 $2.33, 46,662 out, 12.07M, 231k; R9-03 $2.77, 57,465 out, 12.97M, 246k. All three showed seven_day allowed_warning. Pushed 0d756b4 (batches 3-4).
- Batch 4 sweep (worktree 378369d): bad 0 (3228 turns, 10846 questions); fingerprint e4f67b32 unchanged = R9-04's 0 lines.
- 01:42Z R9-05 Complete feccac07 (CI green; 355 checks; 7219997d was red on wk-hn, fixed). The R8-07 '_paDiedT' divergence: tryCounter0 pitch2 (Commandeer) gated `if (!big) auto = false`; with it X=0 now applies on every non-cast entry (enterWithTriggers: unless g.lastCast.iid === inst.iid or o.x0). Fixes: The Reaper King No More, Jhoira, Crucible of the Spirit Dragon, Silkguard, Experiment Kraj, Black Sun's Zenith; verified Vinecrasher, Titans' Vanguard, Scrapyard Recombiner, Arcbound Whelp. Fixtures set g.lastCast in t145-a, builtin-rules, wk-hn. Fingerprint e4f67b32 -> e399106b: `match 8` (life 11.850 -> 11.925) and `gf death-tax`. Gap sent 01:43Z: Arcbound Whelp Remote (flagged by R9-05 itself).
- 01:44Z merged R9-05 feccac07, clean. tryCounter0 hand-checked: R9-01's wmv feeds `big`; R9-05's pitch2 line reads `big`: consistent (a battle back face now weighs as big by its front mv for both).
- Batch 5 (+R9-05): 38 files pass (r9-01/03/04/05/06, fix-phylife, r8-07, r7-08, choose-x*, finale-of-devastation, full-support-counters, t145-a, builtin-rules, wk-hn, wk-dg, stack*, decisions(+autopilot-1..3), fastest-duel 10/10).
- Batch 5 sweep (worktree 4c9989f): bad 0 (3228 turns, 10846 questions). Fingerprint e399106b1daad6a7f27933f1ea8c1141; diff vs batch 4 line by line: exactly `match 8` (life 11.850 -> 11.925) and `gf death-tax` (one game's numbers) = the union of reported lines (R9-05 only; all others 0).
- 01:52Z probe on merged engine (worktree 4c9989f; R9-05's open fix is test-only): 7386 cards, 0 hung, ~80 s per shard. Before (v336 engine, R9-02 tool) -> after: open lines 5551 -> 5533, NOOP 553 -> 547, SILENT 249 -> 236, EXECUTED 2314 -> 2332. Slices for round 10: docs/coverage/PROBE-R9-SLICES.md. Many remaining heads are cards fixed and test-proven this round (Baral's / Rishkar's Expertise, Mizzix, Gearhulk, Agni Kai, Manticore, Monstrous Onslaught, Vinecrasher, Recombiner, Whelp, Titans' Vanguard): probe items, not card gaps (rule g).
- GitHub on 0d756b4 (batches 3-4: R9-06, R9-04): engine + 4 shards, plan, windows success 01:48Z.
- 01:48Z R9-04, R9-06 archived (combined run 0d756b4 green). Usage: R9-04 $2.97, 66,237 out, 14.05M cache read, 253k context; R9-06 (+ gap fix) $4.10, 84,806 out, 23.04M, 306k. Pushed fc6071e (batch 5: R9-05).
