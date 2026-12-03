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
| R6-01 | session_01K5kL4VmCb3nPbBDGu8Gsvy | claude/r6-01-attack-triggers | attack triggers per defender (alone in combat0); parent of R6-06 | Complete 18:38Z f626852; gap fix d338c4e (Smaug/Alibou Duel) 18:51Z; merged; combined GitHub green on b3ef1b6; archived |
| R6-02 | session_01K5kL4Y2kGpiftzZihwvZ7t | claude/r6-02-stack3 | stack interaction part 3 | |
| R6-03 | session_01K5kL4VdJL5nQSrcDWwa75s | claude/r6-03-exile-permits | exile-held play permissions; parent of R6-04 | |
| R6-05 | session_01K5kL4Wzjx86Yh32xH4jDLy | claude/r6-05-amass | amass and Role/copy tokens | Partial 18:50Z 412ddf6, merged (full matrix) |
| R6-07 | session_01K5kL4XWikfdrwpcpCgVxgG | claude/r6-07-dice2 | dice part 2 (no Deck of Many Things lose-the-game rider) | |
| R6-08 | session_01K5kL4YSZ1GQhYCHW98QYag | claude/r6-08-modal2 | modal part 2 | Partial 18:50Z e2faa555, merged; gaps sent back (Breeches Remote, Balor Duel auto + Remote, Shadrix Remote) |
| R6-09 | session_01K5kL4WRL2617RSRtiBACrx | claude/r6-09-phase | phase-out migration, Crystalline Resonance, Hunted Horror protection | Partial 18:44Z dcb844ab, merged; gap sent back (Slip Out/Ripples Pod + Remote) |
| R6-04 | (INT-R6 starts) | claude/r6-04-permits | older permissions onto a.permits, menu reasons, Adventure at instant speed (wave B from R6-03) | |
| R6-06 | session_01K5kL4VPKhXuS9YoYt2eYxT | claude/r6-06-prevent2 | damage prevention part 2, Comeuppance walker half, Banefire (wave B from R6-01) | session_01K5kL4VPKhXuS9YoYt2eYxT started 18:39Z from claude/r6-01-attack-triggers (f626852) |

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r6-10-probe | 123dc72 | r6-10 pass (1 s) | tool + docs/coverage only; sim.js untouched (fingerprint unchanged); problem cards 2324 -> 2301; README row added |
| live v325 | 49d0d5c4 | n/a | clean; fingerprint unchanged 47b7b51c |
| claude/r6-01-attack-triggers | f626852, then d338c4e | r6-01 16/16 | clean; fingerprint unchanged |
| claude/r6-09-phase (Partial) | dcb844ab | r6-09 74/74 | clean; fingerprint 47b7b51c -> c3f1eede (pod 0, pod 2 only, = reported) |
| claude/r6-08-modal2 (Partial: Siege) | e2faa555 | r6-08 60/60 | clean; also edits rules-batch65 (Breeches 3 modes) and decide.js; fingerprint unchanged |
| claude/r6-05-amass (Partial) | 412ddf6 | r6-05 191/191 | clean; fingerprint unchanged |

## Test status
Base v324 (5e3fdb7a): every-default-sweep bad 0 (3230 turns, 10854 questions); fingerprint 47b7b51c19512a984e7e07f45a7eed7c (--olog files in scratch fp/base); fastest-duel pass (15 s). Batch check takes ~4 min.

Log:
- v325 merged (49d0d5c4) 18:36Z: sweep bad 0, fingerprint 47b7b51c (unchanged), fastest-duel + r6-10 pass
- R6-01 Complete 18:38Z f626852 (CI green), merged clean 18:39Z; gap sent back: Smaug/Alibou Duel auto+seated checks. README row: r6-01 | Attack triggers per defender: annihilator, Ravens, Sarkhan Dragon ping, Trouble in Pairs, Smaug, Alibou fire at the attacker's attackTo; block sheet names the defender. 15 checks, ~2 s
- R6-06 started 18:39Z session_01K5kL4VPKhXuS9YoYt2eYxT from claude/r6-01-attack-triggers (f626852)
- Batch 1 (+R6-01) 18:45Z: r6-01, r5-04a, r5-04b, r5-06, r4-01, pod, pod-target, eng-combat2, full-support-combat, decisions 88, fastest-duel: 12 files pass. Sweep bad 0. Fingerprint 47b7b51c (unchanged, = reported).
- R6-09 Partial 18:44Z dcb844ab (CI green), merged clean 18:45Z; fingerprint reported 47b7b51c -> c3f1eede (pod 0, pod 2 only). Gap sent back: Slip Out/Ripples Pod + Remote. Known issues (1)-(5) -> round 7 (esp. pod reach of pickRemovalTarget/removalTargets).
- R6-08 Partial 18:50Z e2faa555 (CI green); gaps sent back: Breeches Remote, Balor Duel auto + Remote, Shadrix Remote. Siege/Battle type -> round 7. README row: r6-08 | Modal part 2: 'choose one that hasn't been chosen' sheets (Teval's Judgment, Silent Hallcreeper, Breeches), each-mode-a-different-player (Balor, Vindictive Lich, Shadrix), mode sheet hides modes with no legal target. 60 checks, ~2 s
- Batch 2 (+R6-09) 18:50Z: r6-09, r6-01, r5-07, nl-st, planeswalker-extras, r5-03, r5-10, r4-08, full-support-removal, fastest-duel: 10 pass. Sweep bad 0. Fingerprint c3f1eede (= R6-09's report; diff vs v325: pod 0, pod 2 lines only, same winners).
- R6-05 Partial 18:50Z 412ddf6 (CI green, full local 537/0); full matrix ok/n/a with reasons. README row: r6-05 | amass types (Lazotep Sliver, Lazotep Chancellor, Mindless Conscription, Summons of Saruman), Wicked Role (Witch's Mark), Pursued Whale Pirates, Amphin Mutineer, Wedding Ring (copy, mirrored draw/life), Ruthless Technomancer, Volo's Journal, Devastating Onslaught; every mode. 191 checks, ~1 s. Remaining -> r7: Saruman flashback X-exile, Technomancer activated, Whale tax, Mutineer encore/target lock.
- R6-01 gap closed 18:51Z d338c4e (test-only, CI green) r6-01 16/16
- Batch 3 (+R6-08) 18:56Z: r6-08, r6-09, r6-01, rules-batch65, r5-09, modes-a/b/c, modes309, decisions 88, fastest-duel: 11 pass. Sweep bad 0. Fingerprint c3f1eede (unchanged, = reported).
- Batch 4 (+R6-01 d338c4e, R6-05) 19:02Z: r6-05, r6-01 16, r6-08, r6-09, r5-10, tokens, named-tokens, token-copies, fastest-duel: 9 pass. Sweep bad 0. Fingerprint c3f1eede (unchanged, = reported). GitHub on b3ef1b6 (v325+R6-10,01,09,08): engine + 4 shards success, windows, plan success.

## Card matrix

## Usage

## Recommendations for round 7
