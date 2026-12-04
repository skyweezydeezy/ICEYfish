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
| R12-01 | session_01K5kL4XuyVKoh4faCTpLszb | claude/r12-01-probe | probe part 7 + matrix-check part 3 + fixture fixes | Active |
| R12-02 | session_01K5kL4VxZCj4VqTyR9NLrvw | claude/r12-02-permits7 | permissions part 7; after R12-03 | Active |
| R12-03 | session_01K5kL4Vg6kHneNYhUNdqMHo | claude/r12-03-costs5 | costs part 5 | Active |
| R12-04 | session_01K5kL4XiXf3MVPJwupNHfGj | claude/r12-04-copystack9 | copy + stack part 9 | Partial 06:03Z 5cabd07d (CI green); matrix accepted; held for R12-01 |
| R12-06 | session_01K5kL4VXVaDLJw5UrabTPjy | claude/r12-06-counters4 | counters part 4 | Partial 06:03Z 0dfbaa84 (CI green); gap sent 06:07Z (Ruins Remote kind) |
| R12-08 | session_01K5kL4WqW4xLBaciDjaR1id | claude/r12-08-classes | Classes leftovers + neutral-queue TODO | Active |
| R12-05 | (INT-R12, wave B) | claude/r12-05-podreach6 | Pod reach part 6 | Planned (starts when R12-01 reports) |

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
