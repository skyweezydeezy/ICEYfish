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
| R12-04 | session_01K5kL4XiXf3MVPJwupNHfGj | claude/r12-04-copystack9 | copy + stack part 9 | Active |
| R12-06 | session_01K5kL4VXVaDLJw5UrabTPjy | claude/r12-06-counters4 | counters part 4 | Active |
| R12-08 | session_01K5kL4WqW4xLBaciDjaR1id | claude/r12-08-classes | Classes leftovers + neutral-queue TODO | Active |
| R12-05 | (INT-R12, wave B) | claude/r12-05-podreach6 | Pod reach part 6 | Planned (starts when R12-01 reports) |

## Test status
Log:
- 05:43Z started. Base v344 (03aa03fd); claude/merge-r12 pushed at 03aa03fd. Baseline sweep and fingerprint in a worktree at 03aa03fd.
- 05:47Z baseline sweep (worktree 03aa03f): bad 0 (3225 turns, 10915 questions; target 629, counter 2074, resolve 2110, pay 1866, priority 1532).
- 05:46Z roster from MAIN 8 (six wave-A sessions, Sonnet medium, all from v344).
- 05:50Z baseline fingerprint (worktree 03aa03f, --olog): de3e8f526f14269918abedbf7e159ee0 (28 lines; saved in the INT-R12 scratchpad as fp-base.txt for the per-line diff).
