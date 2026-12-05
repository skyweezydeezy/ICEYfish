# INT-R17: round-17 integration (compile and test)

Role: TASK session, integration for round 17 (INT-R17), Opus medium. Session session_01K5kL4VUaiAZasKsjQDGE1P. Reports to MAIN 11 (session_01K5kL4VhLQxmDmpTcJzyqm6).
Branch: `claude/merge-r17`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ b33eecf (Version 377).
Plan: MAIN 11's round-17 mission + docs/agents/INT-R16.md recommendations (areas 1, 2, 4, 5 wave A; 3 wave B). Briefs: docs/agents/R17-BRIEFS.md.

## MDMP (abbreviated)
- Mission: five Sonnet medium work sessions from v377 make the loadable Star Trek cards play by the rules (A1 Station, A2 counters, A3 triggers / draw), make every past 'ok' test cell real (A4) and promise every gift at cast (A5); one branch claude/merge-r17 to MAIN 11.
- COAs: A Star Trek only (A1, A2, A3: leaves weak cells and gift timing open); B hardening + leftovers only (A4, A5, A6: leaves the newly loadable set mostly unplayable); C four owned areas in wave A + A3 after A2. Wargame C: sim.js overlap A1/A2 at addCounters (A2 owns, A1 calls; merge A2 first), A5 alone at CAST_LOCK; A4 tests only, may expose engine bugs (routed, never weakened). Chosen: C.
- Merge order: A4 any time; A2 -> A1; A5 any time; A3 from merge-r17 after A2.

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R17-01 | session_01K5kL4X9hx2qBzvgZCwLVx7 | claude/r17-01-station | A1 Station / Spacecraft / Planet + Warp | Active |
| R17-02 | session_01K5kL4ZcZnMbfN5DNHnQQkG | claude/r17-02-counters | A2 counters + replacement | Verified 2bd098c, archived |
| R17-04 | session_01K5kL4Yfb4tyRWpstKMte7D | claude/r17-04-harden | A4 test hardening (tests only) | Active |
| R17-05 | session_01K5kL4ZuVX2RsPoAG7RVejE | claude/r17-05-gift | A5 gift at cast + Comet Storm + Apex | Active |
| R17-03 | session_01K5kL4WrxP7tqggVXszAmpE | claude/r17-03-triggers | A3 Star Trek triggers + draw / discard (wave B) | Active from 62b3d413 |

## Test status
- 11:03Z four wave-A sessions started (Sonnet medium) from claude/merge-r17 @ 05b5d65 (= v377 b33eecf + briefs). v377 baseline sweep + fingerprint running in a worktree at b33eecf.
- 11:12Z v377 baseline (worktree b33eecf): fingerprint 8ea75ef0a10c84c5d4386054308a7600 (= v374); sweep bad 0, 3213 turns, 10735 questions, every kind = v374. The briefs' baseline stands.
- 11:22Z R17-02 Complete 2bd098c (engine green): M'Benga (every kind doubled on your creatures + hexproof static), Troi, Chekov and McCoy, O'Brien (fx r1702Double, trigger-time target), Dominion Supervisor, McCoy, Phlox, Data, Harry Kim. r17-02 109. One CAST_LOCK line; unowned lines named: kwWalk, combatDamage t.hasCounter, tc5CounterList / tc5RemoveCounters, abilityGate. Sweep / fingerprint = baseline (0 lines). Merged (98f7963): matrix-check --strict r17-02 9 cards 0 gaps 0 warnings; r17-02, fix-350b, rules-batch15, r16-05, r16-08 pass. Fingerprint re-run at 2bd098c (worktree) running.
- 11:22Z wave B: R17-03 started from 62b3d413 (v377 + R17-02). R17-01 told to merge merge-r17 before reporting (charge-counter hook: cmx in counterAmount).
- 11:29Z fingerprint at 2bd098c (worktree): 8ea75ef0 byte-identical (= union: 0 lines). GitHub engine green on 62b3d413 (v377 + R17-02). R17-02 archived (unpushed_work false; $3.50, 63k output tokens).
- 11:21Z R17-04 Complete af41612 (engine green; tests only): SEAT1 -> seat-1 Remote checks (Cunning Sparkmage, Skysovereign, Intellect Devourer, Clone Legion, Garth, Mimic Vat, Storm King's Thunder, Increasing Vengeance, Sakura-Tribe Scout, Lux Cannon); WEAKP -> Practice asserts state (Arms of Hadar, Consign to Dust, Windswift Slice, Soul's Fire, Bite Down, Dizzy Spell, Spectacular Showdown, Clever Concealment, Dispatch, Comet Storm; two never cast the spell before). r15-08 'in response' drives the real resolve sheet; Grey Host relabelled; r14-03 had no such check. r13-02 pickOpt returned an object (decide take() ignores it): now an index. matrix-check VACRESP warning. Found ENGINE BUG: Comet Storm lost its X after any spell cast in response (gated by R17_STRICT).
- 11:26Z R17-05 Complete b664671 (engine green): gift promised at cast for Starfall, Parting Gust, Dawn's Truce, Into the Flood Maw, Peerless Recycling (Pod opponent sheet giftSeat, Cancel); seated default = autopilot's choice. Comet Storm: X sheet, then one 'Kick {1}' question per kick, one extra target per kick, each takes whole X. Apex Altisaur Enrage loop (dealtDamageHooks, depth 12). r17-05 158; r14-02/03, r15-08, r16-05 updated. Sweep bad 0, 10734 questions (target 562 / 564, protect 183 / 182); fingerprint d26ea4c2 (3 lines: pod 4 life/avgRound, match 6 lifeA, match 7 lifeA; win counts equal).
- 11:30Z R17-01 Complete 9a453b4 (engine green; R17-02 merged in): Station for a person and the autopilot (r17StationTap via addCounters; TARGET_WORDS 'station' in decide.js, existing kind 'target'), Sulu, Zefram, Enterprise-D, Kirk, Federation Resupply, Stray from History (2 modes), Guidance Failure (owner top/bottom, attacking discount), Kes. r17-01 94. Unowned lines named: effectiveCost, castCard0 (_atkOnly), removalTargets, removalOf, TU_KIND, enterWithTriggers, abilityList, handPick, crew sums. Sweep / fingerprint = baseline.
- 11:40Z merged in order A4 af41612 -> A5 b664671 -> A1 9a453b4. One conflict: the CAST_LOCK list, R17-02's and R17-05's push lines side by side (both kept, each in its own block). Checked by hand: g._atkOnly (A1) in castCard0's lockTargets line vs A5's castCard changes: separate lines, both present. 28 files pass (r17-01/02/04/05, every hardened r13-r15 file, r14-02/03, r15-02/07, r16-05/08, t100-group-b, t145-gj-3/pz-9, nl-or, rules-batch13, fastest-duel, fix-350a/b, fam-1). A4's KNOWN Comet Storm bug passes strict on the merge (R17-05's rewrite fixed it): gate dropped at merge, the check is always strict. matrix-check --strict: every r13-r17 card file 0 gaps 0 warnings (r16-trk: backlog scan, 15 gaps as before; r17-04: its own VACRESP fixtures, 0 cards).
