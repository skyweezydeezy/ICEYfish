# INT-R14: round-14 integration (compile and test)

Role: TASK session, integration for round 14 (INT-R14), session_01K5kL4ZRJ7vhiM3FnFVpJvJ. Reports to MAIN 10 (session_01K5kL4VCN8KXc2LnJAJBGY4; took over from MAIN 8 session_01K5kL4WGf8d8A1DrwairbeA at 09:32Z, both sessions told INT-R14).
Session model: Opus medium. Branch: `claude/merge-r14`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 2e2ca61f (Version 348).
Plan: docs/agents/INT-R13.md "RECOMMENDATIONS FOR THE NEXT ROUND (round 14)". New this round: INT-R14 starts every work session (MAIN is handing over). Area 10 dropped (weekly limit). Briefs: docs/agents/R14-BRIEFS.md.
Owner decision (2026-12-04 ~09:30Z): continue card rounds toward database-wide coverage (about 6 more rounds). Return the Favor seated default stays 'pass' (no answer).

## Job
Merge each branch at its REPORTED commit in dependency order: R14-01 any time (tool only); R14-02 before R14-03; R14-04 / 05 / 06 any order; wave B (03, 07, 08, 09) after R14-01.
Per batch, from a git worktree at the batch commit: merged tests + neighbours, fastest-duel; every-default-sweep to completion; fingerprint vs the union of branch lines (each branch re-run at its reported head); GitHub "engine" on the pushed head. Matrix rows read by hand.
End: probe shards 0/4..3/4 on the final branch, probe-slices --tested, triage re-run -> docs/coverage/PROBE-R14-FINAL-SLICES.md, TRIAGE-R14-FINAL.md.

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R14-01 | session_01K5kL4Zn7m9ZFigrE39gquh | claude/r14-01-probe9 | probe part 9 (tool only) | Integrated 4f43b949 |
| R14-02 | session_01K5kL4YuagrT3ykXuZceHcK | claude/r14-02-damage6 | damage part 6 + burn-chain leftovers | Active |
| R14-04 | session_01K5kL4ZrpHox62M8NVW38oV | claude/r14-04-copystack11 | copy + stack part 11 | Active |
| R14-05 | session_01K5kL4ZKkzQ9XwBXHdF9Ydj | claude/r14-05-auras2 | harmful Auras part 2 | Integrated 2fc2c4fd |
| R14-06 | session_01K5kL4ZxeGVJTgWcBESgME2 | claude/r14-06-podreach8 | Pod reach part 8 | Active |
| R14-03 | session_01K5kL4VHBbyJMzDbY9T5LfV | claude/r14-03-damage-silent | damage SILENT (non-burn), wave B | Active |
| R14-07 | session_01K5kL4WYj2FFJ6X2YzuXXez | claude/r14-07-sweep2 | bounce / sweep part 2, wave B | Active |
| R14-08 | session_01K5kL4X5xyRyao95C9pU3Vi | claude/r14-08-reveal2 | reveal / dig part 2, wave B | Active |
| R14-09 | session_01K5kL4WHnMTLxRGR4LGK9us | claude/r14-09-counters5 | counters part 5, wave B | Active |

## Test status
Log:
- 09:32Z started. Base v348 (2e2ca61f); claude/merge-r14 pushed. Briefs in docs/agents/R14-BRIEFS.md (07e9ebc). Baseline sweep + fingerprint running in a worktree at 2e2ca61.
- 09:40Z baseline (worktree 2e2ca61): fingerprint e16a03e49eb2534913faa6b49a94c78b (= INT-R13 final); sweep bad 0, 3213 turns, 10734 questions; counter 2081, resolve 2072, pay 1797, priority 1619, may 592, target 561, color 389, search 329, discard 290, protect 182, arrange 169, explore 124, x 98, mode 97, instant 86, shock 68, tax 44, sacrifice 43, ringbearer 39, imprint 28, land 12, tribe 9, player 3, combo 2.
- 09:34Z wave A started (Sonnet medium, from v348): R14-01, 02, 04, 05, 06.
- 09:42Z MAIN 10: no new round until the weekly reset (04:00Z 2026-12-05). Round 14 goes ahead as planned, wave B included; no extra sessions or part 2s; leftovers go to the round-15 recommendations.
- 09:48Z R14-01 Complete 4f43b949 (CI green; tool + docs only: triage-r13.js data-made groups (--title / --base, exports makeGroups / fxKeys), oracle-probe snap reads computed P/T, 18 keywords and the mana pool (21 of 41 NOOP emit gaps now EXECUTED), autopilot-fingerprint.js exits 2 on a relative root / leading flag / missing out; docs/coverage/TRIAGE-R14.md: real gap 293, emit gap 36, probe-limit 40, 19 data-made groups of 94 cards). Reported sweep = baseline, fingerprint e16a03e4.
- 09:48Z wave B started from claude/r14-01-probe9 @ 4f43b949 (Sonnet medium; briefs in R14-BRIEFS.md with the head filled in): R14-03, R14-07, R14-08, R14-09.
- 09:50Z merged R14-01 4f43b949 (3cddcae), clean. Batch 1 worktree 3cddcae: oracle-probe 8, oracle-probe-decks 2, nl-uw 81, fastest-duel 10/10, r8-10 / r9-02 / r10-06 "no result" (= base). Fingerprint (new CLI, absolute root) e16a03e4 = baseline = R14-01's reported; relative root refused with exit 2 (checked). Sweep = baseline by construction (no goldfish/ or sweep-tool diff). matrix: n/a (tool).
- 09:49Z R14-05 Complete 2fc2c4fd (CI green; 107 checks). New hostileAura kinds (HARMK / HARMB): grasp (Spectral Grasp), frog / skeleton / citizen / toy / one (Frogify, Eaten by Piranhas, Witness Protection, Unable to Scream, Utter Insignificance; hostileCard swap), mutation (Spontaneous Mutation, per:'ygrave'); every Aura picks its host at cast (harmPick, Cancel backs out). Stretch: Control Magic / Treachery / Corrupted Conscience pick at cast (inst.stealPick). addToInfo: an Aura on another player's creature no longer adds to the controller's table. Lines outside its own (named): addToInfo, bfInfo per 'ygrave', canAttack / canBlock / atkBarred / barsOn, hostileCard, treachery enter line, castCard0 (two lines beside harmPick). Parse block "R14-05" before "batch 16". Sweep = baseline, fingerprint e16a03e4 (0 lines). Known: Utter Insignificance exile ability unbuilt; Unable to Scream face-up clause has no model. Remaining: Stunning Strike, Colossification, Shattered Ego tuck, Cage of Hands return.
- 09:52Z merged R14-05 2fc2c4fd (5f78a74), clean. Batch 2 worktree 5f78a74: r14-05 107, r13-04 120, deckverify-3 393, eng-ctrl4 64, full-support-removal 69, modes-c 128, nl-dh 120, red-rum-raiders 54, t143-d 38, t146-c-control 17, teach-387 20, wk-tw 59, fastest-duel 10/10. matrix-check r14-05: 8 cards 0 gaps; read by hand: own [practice] / [goldfish] per card, Control Magic [practice] n/a with reason (no opponent creature); Remote '0:target' / '1:target' per seat with two legal hosts. Sweep bad 0, 3213 / 10734, every kind = baseline. Fingerprint e16a03e4 = baseline; R14-05 re-run at 2fc2c4f by INT-R14: e16a03e4 (0 lines) = union.
