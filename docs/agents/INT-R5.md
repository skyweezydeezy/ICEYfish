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
Wave A from MAIN 8, 11:48Z; restarted 12:16-12:18Z with new ids (the first nine never started: short hash rejected at clone) (all Sonnet medium, from 8c0bc26f; report to INT-R5 only).
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R5-01 | session_01K5kL4VstQrtpQpNFskTSCA | claude/r5-01-perms | Permissions list (shared cast code); parent of R5-02 | Complete 12:32Z, merged; MAIN told (R5-02 from ff43d81) |
| R5-03 | session_01K5kL4WXbYczFePXjdZzd6D | claude/r5-03-cycle | cycle/discard events | Complete 12:23Z, merged; seated sheet + Remote gap closed 12:27Z (e76d591), merged |
| R5-04a | session_01K5kL4VzLMwa34RvrQ73thp | claude/r5-04a-podcombat | Pod combat engine+autopilot; MOVES the fingerprint; parent of R5-04b | Complete 12:31Z, merged; MAIN told 12:32Z (R5-04b from 471bb07) |
| R5-05 | session_01K5kL4XB91jFjHag5pgehLJ | claude/r5-05-stack | stack leftovers | Complete 12:32Z, merged |
| R5-06 | session_01K5kL4Yc1m3ZxjfDzn3p7D8 | claude/r5-06-prevent | prevent/replace non-combat damage (merge after 04a) | Partial 12:26Z, merged after 04a |
| R5-07 | session_01K5kL4VupW4creHm7R8X2Eh | claude/r5-07-flicker | bounce/phase/flicker | Complete 12:24Z, merged |
| R5-08 | session_01K5kL4ZU456cdWAxTNcYE58 | claude/r5-08-dice | dice and library | Complete 12:26Z, merged |
| R5-09 | session_01K5kL4WPuTBmGbXzCGyzo9B | claude/r5-09-modal | modal/Spree/Escalate/pawprint | Partial 12:26Z, merged |
| R5-10 | session_01K5kL4XZNjiu2AyfQXhYw21 | claude/r5-10-tokens | token creation gaps | Partial 12:23Z, merged |
| R5-04b | session_01K5kL4VfFtqd8siFUDz3PSe | claude/r5-04b-seatedatk (from 471bb07a) | seated attack assignment (g.podAssign) | Complete 12:41Z; r4-01 fix 12:47Z (64ced07); merged |
| R5-02 | session_01K5kL4XryePuEKRZQ2ygRA5 | claude/r5-02-adventure (from ff43d81a) | Adventure / cast from exile; also versus.js graveyard-land menu (G.playYardLand) | Complete 13:35Z, merged; rules-batch53 fix 13:37Z (1a77980), merged |
Wave B: when R5-01 reports, send MAIN one line (branch + commit) -> R5-02 (Adventure / cast from exile) from it; same for R5-04a -> R5-04b (seated attack assignment). R5-01 Partial -> its rest is a wave-B session too.
Probe check of the round-4 recommendation card lists (Serra Paragon ... Gorion, 27 names): none passes on live yet, so no session was told to drop a card.

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/blissful-clarke-dyp415 (MAIN bundle items) | 3607b07d, 5e124a05, 976be952 | n/a | CLAUDE.md (MAIN 8 id, compile session on Opus; automated MAIN hand-over rule); pages.yml cron 43 -> 47 (workflow only) |

| claude/r5-03-cycle | c483ee7c | r5-03 54/54 | clean; README row added; fingerprint unchanged (as reported). Crystalline Resonance not built (next round) |
| claude/r5-10-tokens (Partial: amass etc. next round) | bb2eb24e | r5-10 37/37 | clean |
| claude/r5-07-flicker | fd370d24 | r5-07 28/28 | clean; new decide.js `what` texts phaseMany/bounceMany |
| claude/r5-08-dice | 8a2a977c | r5-08 60/60 | clean |
| claude/r5-09-modal (Partial: Siege, not-chosen-before, each-mode-different-player) | b0390c54 | r5-09 27/27 | clean; decide.js 'mode' sheet paw branch |
| claude/r5-03-cycle (gap fix: seated pay sheet, Remote) | e76d5917 | r5-03 94/94 | test file only |
| claude/r5-04a-podcombat | 471bb07a | r5-04a 14/14 | clean; moves the fingerprint to 2ff6e48a (= reported: pod lines only) |
| claude/r5-06-prevent (Partial: Comeuppance planeswalker half; list in report) | df636643 | r5-06 65/65 | clean after 04a; exports hurtCreature in api |
| claude/r5-01-perms | ff43d81a | r5-01 89/89 (reported) | clean; renames yardCastable/topCastSrc to *0 + wrappers; one app.js line |
| claude/r5-05-stack | 153c76af | r5-05 47/47 (reported) | clean; tryCounter wraps tryCounter1; decide.js facePlayer option |
| claude/r5-04b-seatedatk (incl. r4-01 Siegebreaker test update) | 64ced07c | r5-04b 10/10, r5-04a 14/14 | clean; fingerprint 2ff6e48a -> 6af4a35a (= reported: declare-event log wording only); fixes decisions.test.js red from 04a |
| claude/r5-02-adventure | c0c21c5b, then 1a77980b | r5-02 59/59, ui r5-02 9/9 | clean; versus.js; fastest.json --only=friendship-is-magic (seed 13744, turn 6); fingerprint -> e7c16173 (R5-02's pod 4/6, match 6/7, gf veyran lines on top of 04b); 1a77980 = topCastable wrapper (topCastable0) for library permits + rules-batch53 check on a.permits |

## Test status
Base (8c0bc26f + bundle item): fastest-duel 1 file pass, every-default-sweep bad 0, fingerprint a9087874bd3ac628b3da104e96ca17f0 (= expected).
Step 0, all-cards probe re-run on live (a37ea769): 7,377 cards, 15,330 lines; problem cards 2,511 -> 2,324 (31.5%); cards fully EXECUTED 676 -> 728; SILENT cards 312 -> 254, IGNORED 680 -> 527, PARTIAL 320 -> 283; 0 hangs, 0 crashes. 6,327 csv rows.

Batch 1 (+R5-03), 12:25Z: r5-03 pass, fastest-duel 10/10, sweep bad 0, fingerprint a9087874 (unchanged).
Batch 2 (+R5-10, 07, 08, 09), 12:30Z: r5-03 54, r5-07 28, r5-08 60, r5-09 27, r5-10 37, fastest-duel 10; neighbours modes-a 75, modes-b 156, modes-c 128, modes309 29, stack-model 16, named-tokens 10, token-copies 5, loaded-dice 26, tokens 43: all pass. Sweep bad 0. Fingerprint a9087874 (unchanged, as all four reported).
Matrix gaps kept for MAIN (multi-mode proven, not sent back): Galestrike Pod/Remote not tested; Seasons Remote partial (seat only), Pod partial; Plundering Barbarian seated/Pod not tested (it was already working on live).
Batch 3 (+R5-03 fix, R5-04a, R5-06), 12:36Z: r5-03 94, r5-04a 14, r5-06 65, r5-07 28, r5-08 60, r5-09 27, r5-10 37, r4-04 149, r4-05 21, r4-07 60, fastest-duel 10, attach-double-combat 4, eng-combat2 42, full-support-combat 43, loyalty-cost 5, loyalty-menu 16, loyalty-program 66, planeswalker-extras 39, pod-rehearsal 11, pod-target 43, pod 23, t144-loyalty 6, timing-combat-phases 2: 23 files, 0 failed. Sweep bad 0. Fingerprint 2ff6e48a3c7e0dc6188b742ee3054334 = R5-04a's reported hash (R5-06 leaves it unchanged, as reported).
Batch 4 (+R5-01, R5-05; all wave A in), 12:38-12:55Z, FULL local engine suite: 528 ok, 3 FAIL: decisions.test.js 87/88 (R5-04a alone; fixed by R5-04b), r4-01.test.js 190/191 (Siegebreaker pod check out of date after R5-04a; R5-04b updated it), rules-batch53.test.js 30/32 (R5-01: Fortune Teller's Talent moved to a.permits; G.topCastable ignores library permits, real caller at the sacrifice-for-mana fallback; sent to R5-02, R5-01 archived). Sweep bad 0, fingerprint 2ff6e48a (R5-01, R5-05 unchanged, as reported). Bisected with worktrees at each merge point and branch tip.
Batch 5 (+R5-04b), 12:57Z: r5-04a 14, r5-04b 10, r4-01 191, r4-05 21, decisions 88, pod 23, pod-target 43, pod-rehearsal 11, eng-combat2 42, full-support-combat 43, planeswalker-extras 39, fastest-duel 10: all pass. Sweep bad 0. Fingerprint 6af4a35ad6c9ef263978e0ab69998500 (= R5-04b's reported).

Batch 6 (+R5-02 c0c21c5), 13:36-13:55Z, FULL local engine suite: 536 ok, 1 FAIL rules-batch53 30/32 (known, R5-01). UI: r5-02 9, priority 39, cardview 16, land-abilities 6. Sweep bad 0. Fingerprint e7c161736cc897cca7925700de3c9cb5: vs 6af4a35a only pod 4, pod 6, match 6, match 7, gf veyran changed = exactly R5-02's reported lines.
Batch 7 (+R5-02 fix 1a77980, ALL ELEVEN IN), 13:58Z: rules-batch53 32, r5-01 89, r5-02 59, review297 12, fastest-duel 10. Sweep bad 0. Fingerprint e7c161736cc897cca7925700de3c9cb5 (unchanged by the fix).

## Open failures
None locally. GitHub Tests on the head: pending.

## Next action
GitHub Tests (engine + windows) green on the head, then the final report to MAIN.
