# INT-R6: round-6 integration (compile and test)

Role: TASK session, integration for round 6 (INT-R6, session_01K5kL4ZgzCGyXV8Cy4kqHT2). Reports to MAIN 8 (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium. Branch: `claude/merge-r6`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 5e3fdb7a (Version 324).
Plan: docs/agents/INT-R5.md "Recommendations for round 6" (areas 1-10, session plan, process changes a-h).
Owner: "lets go through these without pause. next stop is on the other side of round 6 of cards": the round runs end to end without waiting on MAIN for routine steps.

## Job
Merge the round-6 branches (`claude/r6-NN-<area>`, from v324; tests `tests/engine/r6-NN.test.js`; notes `docs/agents/r6-NN.md`) in dependency order
(R6-01 before R6-06; R6-03 before R6-04), new lines only, no rewrites. Per batch: each merged branch's own test file; `node tests/run.js fastest-duel`;
`node tools/every-default-sweep.js` (bad 0); `node tools/autopilot-fingerprint.js /home/user/iceyfish <out> --olog` diffed per line; the full engine suite on GitHub
(push at batch boundaries) or locally with `--shard`. Reds go back to their owner with the failing check. INT-R6 writes the tests/README.md rows.
Merge live in before delivery; one branch to MAIN. A work session is archived only after the combined run on its branch is green.
Not in this round (MAIN merges them): BLINK-A (claude/blink-a, flickerOne/endFlicker), BLINK-B (claude/blink-b), TEACH-364, FIX-325, GUIDE-0 (claude/guide-plans).

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R6-10 | session_01K5kL4Yd6kRkqrJeBiupqu6 | claude/r6-10-probe | probe accuracy (tool only, Sonnet low), wave 0 | Complete 18:32Z (123dc72, CI green), merged; probe summary sent to all 7 wave-A sessions 18:34Z |
| R6-01 | session_01K5kL4VmCb3nPbBDGu8Gsvy | claude/r6-01-attack-triggers | attack triggers per defender (alone in combat0); parent of R6-06 | |
| R6-02 | session_01K5kL4Y2kGpiftzZihwvZ7t | claude/r6-02-stack3 | stack interaction part 3 | |
| R6-03 | session_01K5kL4VdJL5nQSrcDWwa75s | claude/r6-03-exile-permits | exile-held play permissions; parent of R6-04 | |
| R6-05 | session_01K5kL4Wzjx86Yh32xH4jDLy | claude/r6-05-amass | amass and Role/copy tokens | |
| R6-07 | session_01K5kL4XWikfdrwpcpCgVxgG | claude/r6-07-dice2 | dice part 2 (no Deck of Many Things lose-the-game rider) | |
| R6-08 | session_01K5kL4YSZ1GQhYCHW98QYag | claude/r6-08-modal2 | modal part 2 | |
| R6-09 | session_01K5kL4WRL2617RSRtiBACrx | claude/r6-09-phase | phase-out migration, Crystalline Resonance, Hunted Horror protection | |
| R6-04 | (INT-R6 starts) | claude/r6-04-permits | older permissions onto a.permits, menu reasons, Adventure at instant speed (wave B from R6-03) | |
| R6-06 | (INT-R6 starts) | claude/r6-06-prevent2 | damage prevention part 2, Comeuppance walker half, Banefire (wave B from R6-01) | |

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r6-10-probe | 123dc72 | r6-10 pass (1 s) | tool + docs/coverage only; sim.js untouched (fingerprint unchanged); problem cards 2324 -> 2301; README row added |

## Test status
Base v324 (5e3fdb7a): every-default-sweep bad 0 (3230 turns, 10854 questions); fingerprint 47b7b51c19512a984e7e07f45a7eed7c (--olog files in scratch fp/base); fastest-duel pass (15 s). Batch check takes ~4 min.

## Card matrix

## Usage

## Recommendations for round 7
