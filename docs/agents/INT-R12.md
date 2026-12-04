# INT-R12: round-12 integration (compile and test)

Role: TASK session, integration for round 12 (INT-R12, session_01K5kL4VEzPrGJq7qwD1kihn). Reports to MAIN (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium. Branch: `claude/merge-r12`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 03aa03fd (Version 344).
Plan: docs/agents/INT-R11.md "RECOMMENDATIONS FOR THE NEXT ROUND" (areas 1-6, 8; area 7 only if the weekly limit allows).
Owner: "continue until this project is done". Weekly usage near its limit (resets about 2026-12-05 04:00 UTC): lean round.

## Job
Merge the round-12 branches at their REPORTED commits in dependency order (R12-01 first, R12-03 before R12-02, R12-05 after R12-01).
Per batch, from a git worktree at the batch commit: merged test files + neighbours; `node tests/run.js fastest-duel`;
`node tools/every-default-sweep.js` to completion (bad 0; per-kind counts vs the union of reported changes);
`node tools/autopilot-fingerprint.js <worktree> <out> --olog` vs the union of reported lines; GitHub "engine" on the pushed head.
Matrices: every ok cell names its check (tools/matrix-check.js, VERBOSE=1); questions have a Remote check asserting '<seat>:<kind>'.
Wave B: R12-05 (Pod reach part 6) started by INT-R12 the minute R12-01 reports, from R12-01's head.
At the end: oracle-probe shards 0/4..3/4 on the final branch (7386 cards) -> docs/coverage/PROBE-R12-FINAL-SLICES.md.

## Roster
Hot spots: R12-01 oracle-probe.js/matrix-check.js + oracle-event emit lines (lists the fx cases); R12-02 permit*/apMarked/yardCastable0 (NOT yardCastable);
R12-03 castCard0/castCard00/effectiveCost/altWays/payAlt/burnPick; R12-04 copySpell/copyToken/tryCounter0/copyRespond/r703Worth/r901Favor;
R12-06 counters fx/manaUnits; R12-08 Class parse/kwWalk; R12-05 fxValue fight line/fightSeats/oppChoose. New since v341: TEACH-379 divideAny/tapAny
(lockableBase, spree lock filter), TEACH-381 beam/devour/land-creature tokens. sagaChapter1, beginTurn0 named.
Parallel Teach fast path: TEACH-387 Song of the Dryads (claude/teach-387), TEACH-388 Terror of the Peaks (claude/teach-388): merge live in when a Version goes live.
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R12-01 | session_01K5kL4XuyVKoh4faCTpLszb | claude/r12-01-probe | probe part 7 + matrix-check part 3 + fixture fixes | Partial 06:09Z c3019a8 (CI green); merged 06:11Z; archived after 1c820620 green |
| R12-02 | session_01K5kL4VxZCj4VqTyR9NLrvw | claude/r12-02-permits7 | permissions part 7; after R12-03 | Complete 06:10Z 2d41fe69 (CI green); held for R12-03 |
| R12-03 | session_01K5kL4Vg6kHneNYhUNdqMHo | claude/r12-03-costs5 | costs part 5 | Active |
| R12-04 | session_01K5kL4XiXf3MVPJwupNHfGj | claude/r12-04-copystack9 | copy + stack part 9 | Partial 06:03Z 5cabd07d (CI green); merged 06:11Z after R12-01; archived after 1c820620 green |
| R12-06 | session_01K5kL4VXVaDLJw5UrabTPjy | claude/r12-06-counters4 | counters part 4 | Partial 06:03Z 0dfbaa84 (CI green); gap sent 06:07Z; gap fix 6529d8f0 06:14Z, merged 06:16Z |
| R12-08 | session_01K5kL4WqW4xLBaciDjaR1id | claude/r12-08-classes | Classes leftovers + neutral-queue TODO | Active |
| R12-05 | session_01K5kL4YTRaygC6ituSqfR5f (INT-R12, wave B) | claude/r12-05-podreach6 | Pod reach part 6 | Active, started 06:09Z from c3019a8 |

## Test status
Log:
- 05:43Z started. Base v344 (03aa03fd); claude/merge-r12 pushed at 03aa03fd. Baseline sweep and fingerprint in a worktree at 03aa03fd.
- 05:47Z baseline sweep (worktree 03aa03f): bad 0 (3225 turns, 10915 questions; target 629, counter 2074, resolve 2110, pay 1866, priority 1532).
- 05:46Z roster from MAIN 8 (six wave-A sessions, Sonnet medium, all from v344).
- 05:50Z baseline fingerprint (worktree 03aa03f, --olog): de3e8f526f14269918abedbf7e159ee0 (28 lines; saved in the INT-R12 scratchpad as fp-base.txt for the per-line diff).
- 06:03Z R12-04 Partial 5cabd07d (CI green; 87 checks; sweep bad 0, counts = baseline; fingerprint 0 lines). Return the Favor copies token-copy abilities (r1204Tok / r1204Fx, r901Low replaces the r901Favor gate expression; r901Copyable / r901Run read r1204Fx); castCard Cooperate line asks a person on 'priority'; Anikthea 'target:graveyard' chooser. Test-only: Wyll's 15+, Blue Sun's X=5, Psionic Ritual replicate. Known: person's default at a copyable foe ability is pass (owner decision; r10-01 / r9-01 assert it); closure abilities (Kiki-Jiki, Splinter Twin, Feldon) not copyable. Remaining: stretch list (Storm King's Thunder, Increasing Vengeance, Isochron Scepter, Clone Legion, Garth One-Eye, Mimic Vat).
- R12-04 matrix read by hand from VERBOSE=1 (old matrix-check splits rows at the mode word): Orthion/Return the Favor, Wyll's 15+, Cooperate (own spell), Anikthea, Blue Sun's X=5, Psionic Ritual: each has its own Practice, Goldfish, Duel auto seat 0/1, Duel seated (+ every-default), Pod seats 1-3 / 0-3, Pod seated, and Remote asserting 1:priority / 1:counter / 0:priority / 0:target / 0:target / 0:x. Weak: Wyll's and Blue Sun's Practice/Goldfish are no-crash scenes (no opponent). Accepted.
- 06:03Z R12-06 Partial 0dfbaa84 (CI green; 211 checks; sweep bad 0, counts = baseline; fingerprint 0 lines). Experiment Kraj gets Selvala's extra-cost {G},{T} mana ability (manaUnits, one block after Selvala). Proven, no change: Crucible mana for a Dragon ability, Guardian of Faith, Honored Dreyleader, Snakeskin Veil, Thalia's Lieutenant, Ruins of Oran-Rief, Centaur Vinecrasher (probe items). Remaining: stretch slice (Quandrix Command ... Banefire).
- R12-06 matrix (VERBOSE=1 labels): all 8 have [practice] [goldfish] [auto0] [auto1] [seat] [pod] + Remote seat 0/1; Kraj 0:target, Snakeskin / Guardian '<seat>:target'; Dreyleader, Lieutenant, Vinecrasher, Crucible ask nothing (state identical). Gap sent 06:07Z (test-only): Ruins of Oran-Rief Remote has one legal target, log empty.
- 06:09Z R12-01 Partial c3019a8 (CI green). Probe: every opponent seat holds Llanowar Elves, Shock, Mountain in hand, Command Tower + a tapped Llanowar Elves, Shock in the yard (Duress, Thoughtseize, Wasteland execute). sim.js olShut + new olEvText / olNames (OLOG-gated): textless pump / counters / token events are said in the oracle line result (no fx case edited). matrix-check keys a row by the name before the mode word. ticket-endpoint.ui.js: own made-up sample cards, ticket-config.js mocked in every mode, 8 GUARD checks (two earlier by-hand runs POSTed real tickets -> issue #392, closed by MAIN). Stretch: r10-01 Skyfire Phoenix Goldfish, r10-04 labels (0 gaps). Probe (7393 cards: Teach 379/381 added 7) v344 tool -> R12-01: open lines 5374 -> 5228, NOOP 418 -> 266, SILENT 215 -> 213, EXECUTED 2360 -> 2460, EXECUTED(scene) 720 -> 768, WAIT 3050 -> 3063. Sweep = baseline; fingerprint 0 lines (with and without --olog). Remaining: r9-05 Remote; weak cells in r11-01/03/05, r10-01 (Three Steps Ahead, Hope-Ender Coatl, Return the Favor), teach-381, r11-02 Cooperate.
- 06:09Z R12-05 started (Sonnet medium, session_01K5kL4YTRaygC6ituSqfR5f) from claude/r12-01-probe @ c3019a8, brief = INT-R11 area 5 + round-12 hot spots.
- 06:11Z merged R12-01 c3019a8 (d511f9c4) then R12-04 5cabd07d (1c820620), both clean (sim.js auto-merged; R12-01 touches only olShut / olEvText / olNames). Hand-check: castCard Cooperate line = R12-04 only (R10-03 / R11-02 text kept, a person is asked first); r901Favor gate now r901Low (R12-04 owns r901Favor); copySpell / copyToken / tryCounter0 / copyRespond / r703Worth bodies untouched.
- Batch 1 (+R12-01, R12-04), worktree 1c82062: 16 files pass (r12-04 87, r10-01 87, r10-04 95, r10-03, r11-01/02/03/05, r9-01, oracle-probe, oracle-probe-decks, decisions*, fastest-duel 10/10) + --ui ticket-endpoint 52. matrix-check (R12-01 tool): r12-04 6 cards full rows (one false row: 'Anikthea, Hand of Erebos' Remote label vs 'Anikthea'), r10-04 0 gaps, r12-06 0 gaps (4 Remote cells without seat:kind: cards that ask nothing + Ruins, gap sent), r10-01 pre-existing gaps (R12-01 known issue). Sweep bad 0 (3225 turns, 10915 questions, every kind = baseline); fingerprint de3e8f526f14269918abedbf7e159ee0 = baseline = union of reported lines (0, 0).
- 06:10Z R12-02 Complete 2d41fe69 (CI green; 69 checks; sweep counts = baseline; fingerprint 3 lines: pod 4, pod 6, match 8, veyran's 4 x Mizzix's Mastery now exiles itself; de3e8f52 -> 741b52c2). Avatar's Wrath fx wrathLock (castBlocked wrathBy line after the prelate line; airbendAll loops every opponent), Mizzix's Mastery a.selfExile (parse line). Verified: Doc Aurlock (no "Exile ~" line), Gale's Redirection, Isochron Scepter; Greatest Show n/a (no sideboard; uncastable, checked every mode). Edits tests r9-04, keyword-mechanics, rules-batch13 (expectations encoded the bugs). Held for R12-03 (merge order).
- 06:11Z MAIN: live is Version 346 (e2faf419: TEACH-387 Song of the Dryads v345, TEACH-388 Terror of the Peaks v346). Watch: burnPick 5th argument pwToo + pwDamage (TEACH-388) vs R12-03; castCard0 cast-time target pick before lockTargets (TEACH-387) vs R12-03; CT51_UNBUILT lost Song and Terror. Verify R12-01's endpoint guard: tests/ui/ticket-endpoint.ui.js passes 52 in the batch-1 worktree, GUARD checks present (ticket-config.js mocked in every mode, catch-all abort route for script.google*).
- 06:14Z R12-06 gap fix 6529d8f0 (test-only, CI green; r12-06 211): Ruins of Oran-Rief Remote has Memnite + Wurmcoil Engine, asserts '<seat>:target' on the controller's device for seat 0 and 1.
- 06:16Z merged live v346 e2faf419 (a31a4274) then R12-06 6529d8f0 (1db72550), both clean. Live v346 baseline (worktree e2faf41): sweep bad 0, counts = v344; fingerprint de3e8f52 = v344 (Teach merges changed no fixture game).
- GitHub on 1c820620 (batch 1: R12-01, R12-04): engine + 4 shards success. R12-01, R12-04 archived.
- Batch 2 (+v346, R12-06), worktree 1db7255: 13 files pass (teach-387 20, teach-388 34, r12-06 211, r12-04, selvala, mana-sources, r9-05, teach-ct53e, r10-02, r10-04, r11-01, r11-03, fastest-duel 10/10). matrix-check r12-06: 8 cards, 0 gaps (2 Remote cells without seat:kind = cards that ask nothing). Sweep bad 0, counts = baseline; fingerprint de3e8f52 = baseline = union of reported lines (R12-06 0).
