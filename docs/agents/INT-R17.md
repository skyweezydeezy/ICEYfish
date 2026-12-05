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
| R17-01 | session_01K5kL4X9hx2qBzvgZCwLVx7 | claude/r17-01-station | A1 Station / Spacecraft / Planet + Warp | Verified 9a453b4, archived |
| R17-02 | session_01K5kL4ZcZnMbfN5DNHnQQkG | claude/r17-02-counters | A2 counters + replacement | Verified 2bd098c, archived |
| R17-04 | session_01K5kL4Yfb4tyRWpstKMte7D | claude/r17-04-harden | A4 test hardening (tests only) | Verified af41612, archived |
| R17-05 | session_01K5kL4ZuVX2RsPoAG7RVejE | claude/r17-05-gift | A5 gift at cast + Comet Storm + Apex | Verified b664671, archived |
| R17-03 | session_01K5kL4WrxP7tqggVXszAmpE | claude/r17-03-triggers | A3 Star Trek triggers + draw / discard (wave B) | Verified b240041, archived |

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
- 11:42Z at 0c1ad57-batch (worktree wt-b1 = v377 + R17-02/04/05/01): sweep bad 0, 3213 / 10734 (target 562, protect 183; every other kind = baseline) = R17-05's reported counts; fingerprint d26ea4c2122232d87c9a3956679d199e: diff with v377 = exactly R17-05's 3 lines (pod 4 life 12.025/4.050 -> 11.725/4.075, avgRound 11.3500 -> 11.3250; match 6 lifeA 17.300 -> 17.100, one game turn 11 -> 15; match 7 lifeA 13.275 -> 13.250); every win count equal = union of reported lines (R17-01/02/04: 0).
- 11:50Z GitHub engine green on ed1f86c (v377 + R17-02/04/05/01). R17-01 ($5.38, 94k out), R17-04 ($3.35, 63k), R17-05 ($4.42, 101k) archived (unpushed_work false). R17-03 told the new head and baseline (d26ea4c2, 10734). Probe 'before' (worktree b33eecf, --all-cards 4 shards) running.
- 11:52Z R17-03 Complete b240041 (engine green; merged ed1f86c before reporting): Janeway (explore), Picard Luminary (historic ETB draw; seek out r1703Seek: +1/+1 and two charge counters via addCounters, trigger-time targets), Data (discover 4 on the second draw), Gorkon (two exile targets at trigger time), Chapel / Species 8472 / Deep Space Scan (n 'DIFFLANDS'), Live Long and Prosper, Make It So mode 1. r17-03 89. One CAST_LOCK line in its own block. Unowned: n resolver (DIFFLANDS line). Sweep / fingerprint = ed1f86c (0 lines). Merged: tree = b240041 for goldfish/tests/tools; matrix-check --strict 9 cards 0 gaps 0 warnings; r17-01..05, r15-08, r16-05/08, rules-batch13, fastest-duel pass.
- 11:56Z final engine (worktree wt-b2 = v377 + all five): sweep bad 0, 3213 / 10734 (target 562, protect 183) = ed1f86c; fingerprint d26ea4c2 = ed1f86c = union of reported lines (R17-05's 3; others 0).
- 11:58Z probe, like with like (oracle-probe.js unchanged this round; before = worktree b33eecf = v377; after = worktree wt-b2; --all-cards, 4 shards each, ~1 min / shard): 7888 cards both. 26 cards better (all Star Trek: every card the round taught except Federation Resupply 2 -> 1 open), 0 cards worse. Open lines 1456 -> 1428, open cards 1271 -> 1246; IGNORED 725 -> 700, PARTIAL 381 -> 378; SILENT 187 and NOOP 163 unchanged. R17-04 / R17-05 (tests, timing) are not visible to the probe, as expected.

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r17-02-counters | 2bd098c | r17-02 109 | counters + M'Benga replacement; clean |
| claude/r17-04-harden | af41612 | r17-04 17 (+ 9 hardened r13-r15 files) | tests only; clean; R17_STRICT gate dropped at merge (R17-05 fixed the bug it found) |
| claude/r17-05-gift | b664671 | r17-05 158 (+ r14-02/03, r15-08, r16-05 updated) | CAST_LOCK conflict with R17-02's line: both kept |
| claude/r17-01-station | 9a453b4 | r17-01 94 | Station subsystem; clean (decide.js TARGET_WORDS 'station', existing kind) |
| claude/r17-03-triggers | b240041 | r17-03 89 | Star Trek triggers + draw; clean |
Live did not move during the round (Version 377 throughout).

## Card matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote); every ok cell names a check (VERBOSE=1); matrix-check --strict 0 gaps 0 warnings on r17-01/02/03/05, re-run by INT-R17 on the merge
- R17-01 Kirk, Zefram, Kes: ok in five, Remote n/a (no question). Federation Resupply, Guidance Failure, Stray from History, Sulu, Enterprise-D: ok in all six (seat 0 / 1). Known: Stray from History's card targets picked at resolution (mode at cast).
- R17-02 M'Benga, Troi, Dominion Supervisor, McCoy, Phlox: ok in five, Remote n/a (no question). Chekov and McCoy, O'Brien, Data, Harry Kim: ok in all six.
- R17-03 Janeway, Picard, Gorkon, Make It So: ok in all six. Data, Chapel, Species 8472, Deep Space Scan, Live Long and Prosper: ok in five, Remote n/a (no question). Known: Make It So's targets picked at resolution (modal spells have no cast-time lock).
- R17-05 Starfall, Parting Gust, Dawn's Truce, Into the Flood Maw, Peerless Recycling, Comet Storm, Apex Altisaur: ok in all six (seat 0 / 1).
- R17-04: n/a (tests). Every r13-r16 card file now 0 SEAT1 / WEAKP / VACRESP warnings.

## Usage (get_session; Sonnet medium)
| Session | Output tokens | Cost USD | Context |
|---|---|---|---|
| R17-02 | 63,438 | 3.50 | 292k |
| R17-04 | 62,500 | 3.35 | 256k |
| R17-05 | 100,608 | 4.42 | 322k |
| R17-01 | 94,436 | 5.38 | 337k |
| R17-03 | 83,520 | 4.58 | 312k |
| Work total (5 sessions) | 404,502 | 21.23 | |
| INT-R17 (Opus medium, at 11:58Z) | 32,580 | 4.23 | 229k |
Round 16: work $13.02 (5 sessions). Round 17: work $21.23 (5 sessions, avg $4.25: four card areas with full six-mode checks). Wall time 11:01Z -> about 12:10Z.

## RECOMMENDATIONS FOR THE NEXT ROUND (round 18): the round-17 after-action review
### Planned vs happened
- Planned: four wave-A areas (A1 Station, A2 counters, A4 test hardening, A5 gift at cast + Comet Storm + Apex) and A3 in wave B after A2. Happened: all five Complete within ~50 minutes, 34 cards taught or re-timed, one trivial conflict (two CAST_LOCK push lines side by side), sweep and fingerprint = union of reported lines, probe 26 cards better / 0 worse.
- What worked: A2 merged first and A3 started from it at once (wave B ran while wave A was still finishing); A1 merged A2 itself before reporting (merge-before-report message). A4's hardened checks found a REAL engine bug (Comet Storm lost X after a response), and A5's rewrite fixed it in the same round: hardening and the owning area in one round paid off.
- What went wrong: the first baseline fingerprint started before its worktree existed (a race in one shell line; re-run; 3 minutes). CI took ~15 minutes on one run (shard 1 slow); the wait-before-push rule held, nothing was cancelled.

### Plain count left
- Star Trek gap cards: 200 at round 16 -> about 174 open (26 fixed this round). Biggest groups left: "other" 27, triggers of other permanents ~25, removal 18, recursion 17, draw / discard ~15, Station stretch (Gaseous / Subspace Anomaly New Planet, Stargazer, Picard, Scott, Võx), tokens 12, mana / cost 12, mill 11, copy 9, replacement 7 (incl. Geordi La Forge, Optimization Annex), "face a dilemma" cards (no dilemma mechanic: about 6 cards).
- Engine known issues: modal spells have no cast-time target lock (Make It So, Stray from History: targets at resolution); gyReturn targets at resolution; Station / Equip / Crew menu has no main-phase gate; charge counters put by a third source skip Enterprise-D's trigger (staged-station branch returns before countersPutAfter); Comet Storm extra targets creatures / planeswalkers only (no players); Picard Luminary token mana value 0.
- Carried: A6 (Anypony "may activate", Spider-Man / Selfless Spirit sacrifice in a person's menu), A7 probe "when asked" snap, A9 top-3000 part 2 (owner's word).

| # | Area | Cards / subsystem | Files and regions | Why next | Wave |
|---|---|---|---|---|---|
| 1 | Modal-spell target lock | cast-time targets for modal spells and gyReturn (Make It So, Stray from History, every "choose one" with a target) | lockTargets / CAST_LOCK (owner), modal fx | rules timing (601.2c) across many cards, two Star Trek known issues | A |
| 2 | Star Trek: Planet + Station stretch | Gaseous / Subspace Anomaly (New Planet token), Stargazer, Picard, Scott, Võx | R17-01's block (owner), stationMana | finishes the Station subsystem | A |
| 3 | Charge counters through one helper | Geordi La Forge, Optimization Annex, Enterprise-D third-source trigger | addCounters / counterAmount cmx (owner) | one path for every charge counter | A (before 2 if both touch addCounters: merge 3 first) |
| 4 | Star Trek: removal + recursion | ~8 most-played of 18 + 17 | own block | next-largest groups | A |
| 5 | Star Trek: remaining draw / discard + triggers | Uhura, Test of Identity, Captain Kirk modes, Raffi Musiker, Curzon Dax, Lt. Arex, Salt Vampire, Rules of Acquisition, Seven of Nine Unassimilated | own block | R17-03's leftovers | B (after 1: Make It So-like modal cards) |
| 6 | Another player activates / person menus | Anypony "may activate", Spider-Man / Selfless Spirit sacrifice in a person's own menu; main-phase gate for Station / Equip / Crew | abilityList, activated-ability loop (owner) | known issues of rounds 15-17 | A |
| 7 | Dilemma mechanic | "whenever you face a dilemma" (Jett Reno, Melkotian Adjudicator, Elim Garak, Seven of Nine, Obsidian Order Operative) | new block | a Star Trek mechanic with no engine support | optional (check the CR / set rules first) |
| 8 | Probe part 10 | "when asked" snap so timing work shows | oracle-probe.js | rounds 16-17 timing work invisible to the probe | optional |
| 9 | Teach pipeline live check (MAIN) | first real teach-probe comment | none | still only mock-tested | MAIN |
| 10 | Test infra (MAIN) | tests/timings.json refresh (5 new r17 files) | tests/timings.json | shard balance; one shard ran ~15 min this round | MAIN, with the merge |
Hot-spot owners for round 18: area 1 owns lockTargets / CAST_LOCK / lockAbilityFx; area 2 owns R17-01's Station block and stationMana; area 3 owns addCounters / counterAmount; area 6 owns abilityList and the activated-ability loop.

### Session plan for round 18
- 5-6 Sonnet medium sessions: wave A areas 1, 2, 3, 4, 6; wave B area 5 after area 1. Area 3 merges before area 2 (both near charge counters). Areas 7 and 8 only on the owner's word. One Opus medium compile session. Expect about $20-25 at round-17 rates ($4.25 average for a six-mode card area; a tool or test area about $3.35).

### Process changes learned while merging (round 17)
(a) Merge-before-report message: when a branch another area builds on merges, the compile session messages the dependents at once with the new head and the new baseline numbers (sweep per kind, fingerprint). R17-01 and R17-03 reported against the right baseline with no re-run at merge.
(b) Hardening and its owning area in the same round: when a tests-only area finds an engine bug, gate the strict check (R17_STRICT) and route it to the area that owns the code; the compile session drops the gate at merge once the strict run passes. Rule: a known-bug gate never reaches the live branch if the strict run passes on the merge.
(c) Briefs point at existing hooks: R17-01 noted that a.permits, handPick, TU_KIND already existed; a brief that names the hooks to grep first saves a card session its first half hour.
(d) Start each baseline in its own shell line after the worktree exists (never `git worktree add ... &` and a second command in the same line).
(e) The probe is cheap now (~1-1.5 min a shard on 4 shards): run before / after every round, not only on timing rounds.

## Final state
- claude/merge-r17 @ 3159951: Version 377 (b33eecf) + R17-02 2bd098c, R17-04 af41612, R17-05 b664671, R17-01 9a453b4, R17-03 b240041 + r15-08 gate drop + tests/README.md rows r17-01..05 + docs/agents/R17-BRIEFS.md + this note.
- 12:04Z "engine" green on 3159951 (all 4 shards, plan, windows). Every work session archived (unpushed_work false). TASK report sent to MAIN 11. No PR, no merge into the default branch.
- 12:14Z live Version 378 (8c7c496, X0: X = 0 on every X choice; chooseX, the activated-{X} block, flashback exileX, Arashi; app.js) merged in: clean, 5 preview:true entries kept. x-zero + r17-01..05, r15-08, r14-02/03, r16-05/08, rules-batch13, fastest-duel, fix-350a pass. Re-baseline (worktrees): v378 alone sweep 10737 (priority 1621) fingerprint 8ea75ef0; merge-r17 + v378 sweep bad 0, 3213 / 10736 (priority 1621, target 562, protect 183) fingerprint d26ea4c2 = v378 + exactly R17-05's 3 lines. Additive: no interaction between X0 and round 17.
