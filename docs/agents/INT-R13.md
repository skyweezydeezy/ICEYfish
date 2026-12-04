# INT-R13: round-13 integration (compile and test)

Role: TASK session, integration for round 13 (INT-R13). Reports to MAIN (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium. Branch: `claude/merge-r13`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 51f0e554 (Version 347).
Plan: docs/agents/INT-R12.md "RECOMMENDATIONS FOR THE NEXT ROUND" (areas 1-5 wave A; areas 7-9 wave B from TRIAGE-R13.md, area 10 folded into one of them if it fits). Area 6 (damage part 6) NOT run this round (weekly limit): its leftovers go to the round-14 recommendations; Unholy Heat / Reiterating Bolt go to R13-02.
Owner decision pending: Return the Favor seated default (copy or pass). Until MAIN relays an answer, R13-03 keeps 'pass'.

## Job
Merge the round-13 branches at their REPORTED commits in dependency order (R13-01 any time, tool only; R13-02..05 any order; wave B after R13-01).
Per batch, from a git worktree at the batch commit: merged test files + neighbours; `node tests/run.js fastest-duel`;
`node tools/every-default-sweep.js` to completion (bad 0; per-kind counts vs the union of reported changes);
`node tools/autopilot-fingerprint.js <worktree> <out> --olog` vs the union of the per-branch lines (each branch re-run at its reported head); GitHub "engine" on the pushed head.
Matrices: `VERBOSE=1 node tools/matrix-check.js` and read the rows by hand.
Wave B: three Sonnet medium sessions (areas 7-9, about 7 triaged real gaps each) started the minute R13-01 reports, from R13-01's pushed head.
At the end: oracle-probe shards 0/4..3/4 on the final branch (check the card total) -> docs/coverage/PROBE-R13-FINAL-SLICES.md.

## Roster
Hot spots (from INT-R12): R13-02 owns burnTarget / burnPick / burnProt / pwDamage (whole burn chain, + Unholy Heat, Reiterating Bolt); R13-03 owns copySpell / copyToken / r901Favor / stackRun copy lines; R13-04 owns castCard0's Aura target line and landKillCands; R13-05 owns oppChoose / fightSeats / thiefLook / discardNoticed; R13-01 owns the tools, no sim.js. sagaChapter1, beginTurn0 named; yardCastable / yardCastable0, castCard00, effectiveCost unowned (name any line).
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R13-01 | session_01K5kL4ZUqCZjWFHP67C7W2w | claude/r13-01-triage | probe part 8 + triage (tool only) | Active |
| R13-02 | session_01K5kL4WQKW6wQduy9Ez6BXh | claude/r13-02-burnpw | burn / ping at planeswalkers + Unholy Heat, Reiterating Bolt | Active |
| R13-03 | session_01K5kL4XnVnEvssso5NWhPe5 | claude/r13-03-copystack10 | copy + stack part 10 (Return the Favor default 'pass') | Active |
| R13-04 | session_01K5kL4VYUbt4cpcjHGrQFeo | claude/r13-04-costs6 | costs part 6 + Aura host + small fixes | Active |
| R13-05 | session_01K5kL4ZJrvbvYhbqJjo9oaA | claude/r13-05-podreach7 | Pod reach part 7 | Active |

## Test status
Log:
- 07:13Z started. Base v347 (51f0e554); claude/merge-r13 pushed at 51f0e554. Baseline sweep and fingerprint in a worktree at 51f0e55.
- 07:16Z baseline fingerprint (worktree 51f0e55, --olog): 8c5d013b485aed425bd90026f517fc62 (28 lines) = INT-R12 final (v347 adds What's new / CLAUDE.md only).
- 07:15Z roster from MAIN 8 (five wave-A sessions, Sonnet medium, all from v347) + round-13 rules text (verbatim, for the wave-B briefs).
- 07:15Z baseline sweep (worktree 51f0e55): bad 0, 3215 turns, 10745 questions (= INT-R12 final); counter 2082, resolve 2067, priority 1624, pay 1794, target 565, may 596, color 389, search 329, discard 292, protect 184, arrange 168, explore 124, x 98, mode 97, instant 86, shock 68, tax 45, sacrifice 44, ringbearer 39, imprint 28, land 12, tribe 9, player 3, combo 2.
- 07:28Z R13-05 Complete a7ec021f (CI green; 75 checks; tests only: Skysovereign crewed attack trigger, Tinybones {4}{B}{B} ability menu, Freebooter / Devourer return on leave, Gonti Swamps-only cast). Sweep = baseline counts, fingerprint 8c5d013b (0 lines) as reported. Known: Gonti's card sits in the caster's hand flagged anyMana + foreign (not in exile); Remote harness gotcha: answer a non-multi question with 0, not [0]. Remaining: Pod reach slice (Season of Loss, Grief, Tourach's Canticle, Puppeteer Clique, Inevitable Betrayal, Myrkul's Edict, Zodiark, Druid of Purification).
- 07:28Z merged R13-05 a7ec021f, clean (new files only) + tests/README r13-05 row. Batch 1 worktree: r13-05 75, r12-05 139, fastest-duel 10/10. matrix-check r13-05: 5 cards, 0 gaps; read by hand: each card has its own [goldfish] label; Remote 0:target (Skysovereign), 0:player + 0:imprint (Freebooter), 2:imprint (Devourer), 0:player + 0:search (Gonti); Tinybones Remote is an n/a label with reason (the tool counts it ok). Batch 1 changes no engine or tool file (diff vs 51f0e55: tests/engine/r13-05.test.js, tests/README.md, docs only), so sweep and fingerprint = baseline by construction; R13-05's own reported fingerprint (8c5d013b) and sweep (= baseline) agree.
