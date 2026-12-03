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
| R8-10 | session_01K5kL4YcivueajmJFV9v9c5 | claude/r8-10-probe | probe accuracy part 3 (tool only, Sonnet low), wave 0 | Complete 23:08Z 9391d6d (CI green); merged 23:09Z; slices sent to the 8 wave-A sessions 23:10Z; energy {E} verdict bug sent back 23:10Z |
| R8-01 | session_01K5kL4YuU1Cnt1dRwD2sTSk | claude/r8-01-battles | battles part 2 | started 22:59Z |
| R8-02 | session_01K5kL4ZjMpSKmXJ2GTWkBa2 | claude/r8-02-podreach | Pod reach part 2; parent of R8-03; merge FIRST | started 22:59Z |
| R8-04 | session_01K5kL4WbUiCVM84vK86XgT2 | claude/r8-04-permits4 | permissions part 4 | started 22:59Z |
| R8-05 | session_01K5kL4Xd5ycuGBrmTmH9atc | claude/r8-05-costs2 | costs part 2 | started 22:59Z |
| R8-06 | session_01K5kL4WuXAJFcR1rVVZjhBy | claude/r8-06-copy2 | copy shapes part 2 | started 22:59Z |
| R8-07 | session_01K5kL4W7bvLyLnr1HizL5jm | claude/r8-07-counters2 | counters part 2 | started 22:59Z |
| R8-08 | session_01K5kL4Z5Rmz74EQevYHJqfq | claude/r8-08-damage3 | damage part 3 | started 22:59Z |
| R8-09 | session_01K5kL4YrKjUKZybquvPGVUi | claude/r8-09-classes | Classes and level up | started 22:59Z |
| R8-03 | | claude/r8-03-stack5 (from claude/r8-02-podreach) | stack part 5 (wave B) | waits for R8-02 |

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r8-10-probe | 9391d6d | r8-10 6, r7-10 | clean; tool + docs/coverage only; also relaxes r7-10 SCENES assertion to a prefix check; fingerprint not affected (no sim.js) |
| live v335 | ebf91aab (ICONS-FA Font Awesome icons) | ui icons 42 | clean; no sim.js/decide.js change; app.js, versus.js, choices.js, puzzle.js glyph swaps |

## Test status
Base v334 (72c03d72): every-default-sweep bad 0 (3229 turns, 10854 questions); fingerprint 91ebed6cf9110df8a31245f7ba5d52f2 (= merge-r7 final; v333-v334 changed no line).

Log:
- 22:57Z started; baseline run 22:57-22:59Z. 22:59Z roster + common rules from MAIN 8 (hot spots: podSplit/podSeat+combat0 R8-01; tryCounter*/priority/removalTargets R8-02 (R8-03 on top); copy fx + phaseLinked R8-06; counters fx + permEtb + enterWithTriggers R8-07; beginTurn0/counterMatches: tell INT-R8 first; planHold/plan untouched). ICONS-FA may go live mid-round.
- 23:04Z R8-06 heads-up: one line in beginTurn0 (Resonance revert scan also over Oubliette phaseLinked); also castCard staffCopy hook (Kitsa), sagaChapter1, copyToken. Acked; beginTurn0 + castCard to check by hand at merge.
- 23:08Z R8-10 Complete 9391d6d (CI green). Open lines 5782 -> 5600; NOOP 684 -> 576; WAIT 3141 -> 3071; EXECUTED 2186 -> 2294, EXECUTED(scene) 483 -> 557 (7386 cards, 0 hung). Merged 23:09Z (aed4745).
- 23:10Z found: oracle-probe.js line 147 promotes NOOP -> EXECUTED only when the Oracle text matches /energy/, but energy lines read "{E}": Hexgold Slith shows energy 0->2 and NOOP. ~15 false NOOPs in the costs and counters slices. Sent back to R8-10 (new report); wave-A slices carry a caution.
- 23:10Z slices sent to R8-01, 02, 04, 05, 06, 07, 08, 09 (each: its section of PROBE-R8-SLICES.md + the actionable heads in its scope). Stack slice kept for R8-03's brief.
- Batch 1 (+R8-10) 23:10Z: r8-10, r7-10, fastest-duel (10/10) pass. No sim.js change: sweep/fingerprint not re-run (91ebed6c stands).
- 23:11Z v335 live (ebf91aab, ICONS-FA). Merged 23:14Z, clean; no engine change; ui icons 42/42. Work sessions told 23:15Z: icon('name') / data-fa for any new glyph; name versus.js / choices.js functions they edit.
- GitHub on 905e633 (batch 1: R8-10): engine success 23:23Z.
