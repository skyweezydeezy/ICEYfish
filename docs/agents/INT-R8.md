# INT-R8: round-8 integration (compile and test)

Role: TASK session, integration for round 8 (INT-R8). Reports to MAIN 8 (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium. Branch: `claude/merge-r8`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 72c03d72 (Version 334).
Plan: docs/agents/INT-R7.md "Recommendations for round 8" (areas 1-10, session plan, process changes a-g).
Owner: "Start round 8 now": the round runs end to end without waiting on MAIN for routine steps.

## Job
Merge the round-8 branches (`claude/r8-NN-<area>`, from v334; tests `tests/engine/r8-NN.test.js`; notes `docs/agents/r8-NN.md`) in dependency order
(R8-02 first; R8-03 wave B from R8-02, started by INT-R8). Merge each branch at its REPORTED commit. Per batch: each merged branch's test file + neighbours;
`node tests/run.js fastest-duel`; `node tools/every-default-sweep.js` (bad 0); `node tools/autopilot-fingerprint.js /home/user/iceyfish <out> --olog`
diffed per line vs the union of reported lines; GitHub "engine" on the pushed head (no push while a run for the branch is still running).
Every ok matrix cell names its test. Reds and gaps go back to their owner. INT-R8 writes the tests/README.md rows.
Merge live in whenever a new Version goes live (Font Awesome icons may land); check by hand any function two branches edit.
A work session is archived only after the combined run on its branch is green. One branch to MAIN; no PR, no merge into the default branch.

## Roster
Wave 0 and wave A started by MAIN 8 (all from v334); wave B (R8-03) started by INT-R8.
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R8-10 | | claude/r8-10-probe | probe accuracy part 3 (tool only, Sonnet low), wave 0 | started by MAIN |
| R8-01 | | claude/r8-01-battles | battles part 2 | started by MAIN |
| R8-02 | | claude/r8-02-podreach | Pod reach part 2; parent of R8-03; merge FIRST | started by MAIN |
| R8-04 | | claude/r8-04-permits4 | permissions part 4 | started by MAIN |
| R8-05 | | claude/r8-05-costs2 | costs part 2 | started by MAIN |
| R8-06 | | claude/r8-06-copy2 | copy shapes part 2 | started by MAIN |
| R8-07 | | claude/r8-07-counters2 | counters part 2 | started by MAIN |
| R8-08 | | claude/r8-08-damage3 | damage part 3 | started by MAIN |
| R8-09 | | claude/r8-09-classes | Classes and level up | started by MAIN |
| R8-03 | | claude/r8-03-stack5 (from claude/r8-02-podreach) | stack part 5 (wave B) | waits for R8-02 |

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|

## Test status
Base v334 (72c03d72): every-default-sweep bad 0 (3229 turns, 10854 questions); fingerprint 91ebed6cf9110df8a31245f7ba5d52f2 (= merge-r7 final; v333-v334 changed no line).

Log:
- 22:57Z started; baseline run 22:57-22:59Z.
