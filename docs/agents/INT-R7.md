# INT-R7: round-7 integration (compile and test)

Role: TASK session, integration for round 7 (INT-R7, session_01K5kL4XtkZUPaniPWS6uFFf). Reports to MAIN 8 (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium. Branch: `claude/merge-r7`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ a150f0ee (Version 328).
Plan: docs/agents/INT-R6.md "Recommendations for round 7" (areas 1-10, session plan, process changes a-g).
Owner: "start round 7 when v328 is live": the round runs end to end without waiting on MAIN for routine steps.

## Job
Merge the round-7 branches (`claude/r7-NN-<area>`, from v328; tests `tests/engine/r7-NN.test.js`; notes `docs/agents/r7-NN.md`) in dependency order
(R7-02 first and re-baseline; R7-03 from R7-02; R7-09 from R7-08). Per batch: each merged branch's test file + neighbours; `node tests/run.js fastest-duel`;
`node tools/every-default-sweep.js` (bad 0); `node tools/autopilot-fingerprint.js /home/user/iceyfish <out> --olog` diffed per line vs the union of reported lines;
GitHub "engine" on the pushed head (no push while a run for the branch is still running). Reds go back to their owner. INT-R7 writes the tests/README.md rows.
Merge live in before delivery; one branch to MAIN. A work session is archived only after the combined run on its branch is green.
Not in this round (MAIN merges them; merge live in if they go live): GUIDE-0 (claude/guide-plans), SPLIT-B (claude/split-tests-b), TUNE-FAST (claude/tune-fast), ICONS-FA (claude/icons-fa).

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R7-10 | | claude/r7-10-probe | probe accuracy part 2 (tool only, Sonnet low), wave 0 | |
| R7-01 | | claude/r7-01-battles | Battles + per-player attack limits (alone in combat0) | |
| R7-02 | | claude/r7-02-podreach | Pod reach for removal/answers; parent of R7-03; merge FIRST | |
| R7-04 | | claude/r7-04-permits3 | permissions part 3 | |
| R7-05 | | claude/r7-05-costs | X-sacrifice/exile costs + targeting taxes | |
| R7-06 | | claude/r7-06-copyphase | copy and phasing part 2 + Deck rider (owns leavePerm/phase) | |
| R7-07 | | claude/r7-07-damage | damage replacement order + prevention audit | |
| R7-08 | | claude/r7-08-counters | counters and copy-token shapes; parent of R7-09 | |
| R7-03 | | claude/r7-03-stack4 | stack interaction part 4 (wave B from R7-02) | |
| R7-09 | | claude/r7-09-energy | energy and ETB counters (wave B from R7-08) | |

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|

## Test status
Log:
