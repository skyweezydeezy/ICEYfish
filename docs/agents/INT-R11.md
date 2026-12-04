# INT-R11: round-11 integration (compile and test)

Role: TASK session, integration for round 11 (INT-R11). Reports to MAIN (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium. Branch: `claude/merge-r11`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 63b39bcd (Version 338).
Plan: docs/agents/INT-R10.md "Recommendations for round 11" (areas 1-6, lean six-session plan, process changes a-f).
Owner: "continue until this project is done". Weekly usage near its limit (resets about 2026-12-05 04:00 UTC): lean round.

## Job
Merge the round-11 branches at their REPORTED commits in dependency order (R11-06 first, R11-05 before R11-02, R11-03 before R11-04).
Per batch, from a git worktree at the batch commit: merged test files + neighbours; `node tests/run.js fastest-duel`;
`node tools/every-default-sweep.js` (bad 0); `node tools/autopilot-fingerprint.js <worktree> <out> --olog` diffed per line vs the union of
reported lines; GitHub "engine" on the pushed head. Every ok matrix cell names its check (tools/matrix-check.js with VERBOSE=1 once R11-06
is merged); a card that asks a question has a Remote check asserting '<seat>:<kind>'. INT-R11 writes the tests/README.md rows.
At the end: `node tools/engine/probe-slices.js` on the final branch -> docs/coverage/PROBE-R11-FINAL-SLICES.md.

## Roster
Hot spots: fxValue fight line, fightPair/fightSeats, oppChoose = R11-01; copySpell/copyToken = R11-02; castCard0/effectiveCost/altWays = R11-03
(hand-check any castCard0 flashback guard R11-04 names); permit*/yardCastable0 = R11-04; tryCounter0/copyRespond/r703Worth = R11-05; sagaChapter1, beginTurn0 named.
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R11-01 | session_01K5kL4WP65vUUvX9LBiNnJC | claude/r11-01-podreach5 | Pod reach part 5 | |
| R11-02 | session_01K5kL4Yw7EAGT6UsaoQn1Bm | claude/r11-02-copy4 | copy part 4; after R11-05 | Complete 04:18Z dbe0fc87 (CI green) |
| R11-03 | session_01K5kL4XoypjifJWHXcFakFs | claude/r11-03-costs4 | costs part 4; before R11-04 | |
| R11-04 | session_01K5kL4Ynrt4DU4UJdyUuDym | claude/r11-04-permits6 | permissions part 6 | Partial 04:15Z 416972e0 (CI green); waits for R11-06, R11-03 |
| R11-05 | session_01K5kL4YcEeuG1FveFW8WxUp | claude/r11-05-stack8 | stack part 8 | Partial 04:16Z 105cd1b (CI green) |
| R11-06 | session_01K5kL4WHvH8Vi5jazzgdgvv | claude/r11-06-probe | probe part 6 + matrix-check part 2 (tool) | |

## Test status
Log:
- 03:58Z started. Base v338 (63b39bcd); baseline sweep and fingerprint running in a worktree.
- 03:59Z roster from MAIN 8 (six sessions, all from v338 at 03:59Z).
- 04:01Z baseline (worktree 63b39bc): every-default-sweep bad 0 (3228 turns, 10847 questions); fingerprint 131569539d6b908c7a36cec63dfe0984 (= merge-r10 final).
- 04:15Z R11-04 Partial 416972e0 (CI green; 57 checks; fingerprint 0 lines). yardCastTurn removed: permitMark writes g._apMarks, read via apMarked() (castPhaseInner, breaching/warpYardNow/fbCast, yardCastable0, Muldrotha). New fx r1104 (own parse block after Torrential Gearhulk): Diluvian Primordial, Sorcerous Squall, Villainous Wealth, Siphon Insight, Author of Shadows. castCard0 fbCast guard one token (inst.yardCastTurn !== g.turn -> !apMarked(g, inst)): held until R11-03 merges. Edits issue-67, teach-370, r4-06 tests (G.permitGrant). Remaining: Avatar's Wrath, Gale's Redirection, Mizzix's Mastery / Doc Aurlock, Greatest Show.
- 04:16Z R11-05 Partial 105cd1b (CI green; 50 checks; fingerprint 0 lines; sweep not run to completion by the owner: INT-R11 runs it). Wumpus Aberration (cond noColorless, fx wumpusCheat, decide.js 'discard' putBf branch); r703Window: a Pod bystander with Return the Favor copies an ability aimed at another seat; divideDamage in R10_TGT + r901Favor (Fury); seated-response scenes for Stifle, Deflecting Swat, Wyll's Reversal, Hydroelectric Specimen. Remaining: copyToken-type ability copies, Wyll's 15+ roll branch.
- 04:19Z gap sent to R11-05 (test-only): Return the Favor Pod bystander path has no Remote check asserting the bystander seat's '<seat>:<kind>'; Deflecting Swat / Wyll's / Hydroelectric Remote kind asserts if missing.
- 04:18Z R11-02 Complete dbe0fc87 (CI green; 304 checks; sweep bad 0; fingerprint 0 lines). 12 probe-scene cards test-only (Irenicus, Replication Technique, Electroduplicate, Twinflame, Cackling Counterpart, Quantum Misalignment, Applied Geometry, For the Common Good, Devastating Onslaught, Double Major, Mimic Vat, Astral Dragon). Engine: Rootcast Apprenticeship (was parsed as Fiery Confluence; fx rootcastConf), Mnemonic Deluge / Psionic Ritual (fx yardCopy via copySpell), person casts an aftermath half (castCard wrapper top line -> castAftermathPerson, yardCastable wrapper aftermathOk, responseCards, stackResponses Cooperate line). Hand-check those lines at merge.
- 04:21Z gap sent to R11-02 (test-only): Mimic Vat Remote does not assert the imprint question; Twinflame strive entry asserted?
- 04:21Z R11-05 sweep on its head (worktree 105cd1b): bad 0 (3228 turns, 10847 questions).
- 04:23Z merged R11-05 105cd1b (6ca7dde3) then R11-02 dbe0fc87 (73263f5e), both clean (sim.js auto-merged; no overlapping hunks). R11-06 (tool only) still working: merged these first rather than idle, since R11-06 touches no engine file. Hand-check: tryCounter0 / copyRespond untouched by R11-02; stackResponses: R11-02's Cooperate line sits after R10-03's respondCopy branch, R11-05 did not edit stackResponses; r703Window / R10_TGT / r901Favor edited by R11-05 only.
- Batch 1 (+R11-05, R11-02): 29 files pass (r11-05 50, r11-02 304, r10-01/02/03, r8-03, r7-03, r9-01, t146-c-copy, graveyard*, interaction, decisions*, pod*, stack*, autopilot-1, fastest-duel 10/10).
- 04:19Z R11-06 Complete 8f00a7c (CI green; tool only). oracle-probe 'board' scene (caster holds Serra Angel, a Soldier token, Mind Stone, Sol Ring); matrix-check runs the file with VERBOSE=1 and reads printed labels, flags NOLOG Remote cells; oracle-probe.test.js split (oracle-probe-decks.test.js). Known: the 13 area-2 heads keep their verdict (copy lines print no applied 'oracle' event: an engine-log item).
- 04:26Z merged R11-06 8f00a7c (544e7639), clean. matrix-check (--soft) on r11-05 / r11-02 / r11-04: r11-04 5 cards 0 gaps; r11-05 / r11-02 show gaps that are grouping only (the tool keys a card by the text before the first ':', so '<card> Remote (seat 0 ...)' and '<card>: ...' are two rows). Read by hand from the VERBOSE=1 output: every card has its Remote labels (r11-02 seat 0 and seat 1 per card; Rootcast asserts its three 0:mode entries; r11-05 Fury asserts 1:target, Stifle 1:priority).
- 04:21Z R11-01 Complete f7b3c452 (CI green; 136 checks; sweep bad 0; fingerprint 0 lines). Riptide Gearhulk (fx tuckPerOpp), Gifts Ungiven (fx giftsUngiven), Nibelheim Aflame hits every seat (aflameSeats), Field of Ruin every seat searches (lkSearchers, landKill basicBack 'all'), theoDupValue gate; pinned: Season of Loss, Seal Away, Obsidian Charmaw, Burglar Rat, Elderfang Disciple, Beza, Temur Charm. Edits only its own fxValue lines. Known: Obsidian Charmaw cost reduction not done (effectiveCost, R11-03's hot spot) -> next round.
- 04:29Z merged R11-01 f7b3c452 (4a81f054), clean. Matrix read from the VERBOSE=1 labels (matrix-check sees 1 card: grouping): every card has Practice/Goldfish (no opponent) + the seeded runs, Duel auto seat a/b, Duel seated (caster and opponent), Pod, Pod seated, Remote with '<seat>:<kind>' asserted; Beza / Theoretical Duplication Remote n/a (ask nothing; both-devices-identical check). Accepted.
- Batch 2 (+R11-06, R11-01): 19 files pass (r11-01 136, r11-02, r11-05, r11-06 8, r10-06, r10-02, oracle-probe, oracle-probe-decks, eng-sac3, pod*, priority-seats, builtin-rules, decisions*, autopilot-1/2, fastest-duel 10/10).
- Batch 1 sweep (worktree 73263f5): bad 0 (3228 turns, 10847 questions); fingerprint 131569539d6b908c7a36cec63dfe0984 unchanged = union of reported lines (R11-05 0, R11-02 0).
- 04:24Z R11-05 gap fix 7326426 (test-only, CI green; r11-05 52): Return the Favor Pod bystander Remote asserts '1:target' on seat 1's device; Swat / Wyll's / Hydroelectric already assert ^1:(priority|counter). Merged, clean; r11-05 52 pass.
- 04:25Z R11-02 gap fix 9cf8d936 (test-only, CI green; r11-02 308): Twinflame Remote asserts 'N:target/strive' and Mimic Vat Remote 'N:imprint' on the controller's device only (seat 0 and 1). Merged, clean.
- Batch 2 sweep (worktree 4a81f05): bad 0 (3228 turns, 10847 questions); fingerprint 131569539d6b908c7a36cec63dfe0984 unchanged = union of reported lines (R11-01 0, R11-06 tool).
- GitHub on 03c66aae (batch 1: R11-05 105cd1b, R11-02 dbe0fc87): engine + 4 shards, plan, windows success 04:27Z. R11-05 / R11-02 wait for a green run holding their gap fixes before archive.
