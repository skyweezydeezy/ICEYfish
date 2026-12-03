# INT-R5: round-5 integration (compile and test)

Role: TASK session, integration for round 5. Reports to MAIN 8 (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium (CLAUDE.md, owner 2026-12-03 11:25Z).
Branch: `claude/merge-r5`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 8c0bc26f (Version 320).
Method, batch tests and lessons copied from docs/agents/INT-R4.md (on claude/merge-r4).

## Job
Merge the round-5 branches (`claude/r5-NN-<area>`, from 8c0bc26f; tests `tests/engine/r5-NN.test.js`; notes `docs/agents/r5-NN.md`)
in dependency order (4a combat before 6 damage; 1 before 2; 4a before 4b), test each batch, push only at batch boundaries,
check GitHub "Tests" with gh api. No PR, no merge into the default branch: MAIN does that.
Per batch, one command: each merged branch's own test file(s); `node tests/run.js fastest-duel`;
`node tools/every-default-sweep.js` (bad 0); `node tools/autopilot-fingerprint.js /home/user/iceyfish <out> --olog`.
Baseline fingerprint (v320): a9087874bd3ac628b3da104e96ca17f0. Only 4a is expected to move it.
tests/README.md rows: work sessions put the row text in their report; INT-R5 adds them. sim.js conflicts: keep both sides.
Never regenerate decks/fastest.json in full (only `--only=<deck>`). Never edit version.js or the sw.js VERSION line.
Card rule: every report's matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote); gaps go back.

## Roster
Waiting for MAIN.
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/blissful-clarke-dyp415 (MAIN's CLAUDE.md bundle item) | 3607b07d | n/a | fast-forward; CLAUDE.md only (MAIN 8 id, compile session on Opus) |

## Test status
Base (8c0bc26f + bundle item): fastest-duel 1 file pass, every-default-sweep bad 0, fingerprint a9087874bd3ac628b3da104e96ca17f0 (= expected).
Step 0, all-cards probe re-run on live (a37ea769): 7,377 cards, 15,330 lines; problem cards 2,511 -> 2,324 (31.5%); cards fully EXECUTED 676 -> 728; SILENT cards 312 -> 254, IGNORED 680 -> 527, PARTIAL 320 -> 283; 0 hangs, 0 crashes. 6,327 csv rows.

## Open failures
None.

## Next action
Wait for MAIN's roster; then check each session's card list against docs/coverage/probe-all-problems.csv.
