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
Wave 0 and wave A started by MAIN 8 (roster received 19:54Z, all from v328); wave B started by INT-R7.
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R7-10 | session_01K5kL4WwE7Y7JkXNEzom6Fy | claude/r7-10-probe | probe accuracy part 2 (tool only, Sonnet low), wave 0 | Complete 20:04Z dbb169a; merged; probe slices sent to the 7 wave-A sessions 20:05Z; archived 20:16Z |
| R7-01 | session_01K5kL4XWNv46QeLcw3VQevr | claude/r7-01-battles | Battles + per-player attack limits (alone in combat0) | Partial 20:18Z 04cab1c7 (CI green); merged 20:35Z; part 2 3a5e894b reported 20:35Z (Complete for listed cards), merged 20:42Z (one sim.js conflict in beginTurn0, resolved); combined green on 23e853c; archived 20:53Z |
| R7-02 | session_01K5kL4Ve6T5wogXNiNTRLGS | claude/r7-02-podreach | Pod reach for removal/answers; parent of R7-03; merge FIRST | Partial 20:32Z 58bafdda (CI green); merged first 20:35Z; combined green on a79059a; archived 20:46Z |
| R7-04 | session_01K5kL4WB8VmpHeNURoYXNrK | claude/r7-04-permits3 | permissions part 3 | Complete 20:30Z c78f52c (CI green); merged 20:35Z; gap sent back 20:34Z (Remote: Tinybones, Court/Brainstealer); closed 20:39Z 526661e (test-only, CI green, 76 checks), merged 20:52Z; combined green on 671e935; archived 21:00Z |
| R7-05 | session_01K5kL4VwyyA6CPi6tzgY2rv | claude/r7-05-costs | X-sacrifice/exile costs + targeting taxes | Partial 20:30Z 333ff4df (CI green); merged 20:36Z (one sim.js conflict, resolved); gap sent back 20:34Z (Remote: Technomancer, Gorex, Calamity); closed 20:39Z 62c01af (test-only, CI green, 156 checks), merged 20:52Z; combined green on 671e935; archived 21:00Z |
| R7-06 | session_01K5kL4VPufyJKihVGKvXHj2 | claude/r7-06-copyphase | copy and phasing part 2 + Deck rider (owns leavePerm/phase) | Complete 20:15Z cbaeec61 (CI green); merged 20:16Z; combined green (b9c3bf0+); archived 20:25Z |
| R7-07 | session_01K5kL4Wg43oCVFvsa2Juyp9 | claude/r7-07-damage | damage replacement order + prevention audit | Complete 20:20Z 6549c6a (CI green); merged 20:35Z; combined green on a79059a; archived 20:46Z |
| R7-08 | session_01K5kL4WR3uLGpjHGsB6Qu5N | claude/r7-08-counters | counters and copy-token shapes; parent of R7-09 | Complete 20:17Z b4efcf85 (CI green); merged 20:20Z; combined green on 926a05b; archived 20:32Z |
| R7-03 | session_01K5kL4XJbUta3qmo8C6J68t | claude/r7-03-stack4 (from claude/r7-02-podreach 58bafdda) | stack interaction part 4 (wave B from R7-02) | started 20:32Z; Complete 20:59Z aab10bb (CI green); merged 21:08Z; gap sent back 21:08Z (Tidebinder Pod; Hymn/Mind Twist Remote; double protect Pod + Remote) |
| R7-09 | session_01K5kL4YjLoAtbWJqVvKgpNT | claude/r7-09-energy (from claude/r7-08-counters b4efcf85) | energy and ETB counters (wave B from R7-08) | started 20:17Z; Complete 20:38Z 676dc7c (CI green); merged 20:43Z; gap sent back 20:39Z (Voltstorm combat modes Remote); closed 20:45Z d82f0bfe (test-only, CI green, 352 checks), merged 20:52Z; combined green on 671e935; archived 21:00Z |

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| live v329 | 9bc4f568 (SPLIT-B test split) | decisions + decisions-autopilot-1..3 | clean; no engine change |
| claude/r7-10-probe | dbb169a | r7-10 | clean; tool + docs/coverage only; WAIT 2288 -> 1977 cards; fingerprint unchanged |

## Test status
Base v328 (a150f0ee): every-default-sweep bad 0 (3228 turns, 10841 questions); fingerprint 189021f8891fd5a8821dee61ae3c9662 (--olog in scratch fp/base).

Log:
- 19:54Z roster from MAIN 8. 20:04Z R7-10 Complete dbb169a (CI green); v329 live (SPLIT-B).
- Batch 1 (+v329, R7-10) 20:08Z: r7-10, fastest-duel, decisions(+autopilot-1..3) pass. Fingerprint 189021f8 (unchanged). No sim.js change, sweep not re-run.
- GitHub on batch 1 head b467dcc: engine + 4 shards, plan, windows success (20:15Z). R7-10 archived (usage: Sonnet low, 21,127 out, 4.96M cache read, $1.06, 157k context).
- R7-06 Complete 20:15Z cbaeec61 (CI green; fingerprint 0 changed lines reported); merged clean 20:16Z (sim.js auto-merged). README row: r7-06 | Copy and phasing 2: Crystalline Resonance copies a land / planeswalker and reverts when phased; another player's Aura/Equipment phases with the host (Teferi -3, Talon Gates, Oubliette); Slip Out the Back any creature; Deck of Many Things row 20 lose rider. 64 checks, ~2 s
- R7-08 Complete 20:17Z b4efcf85 (CI green); fingerprint reported 189021f8 -> fcba96d4, one line: gf zimone (Applied Geometry copy of Benevolent Hydra enters X=0). R7-09 started 20:17Z session_01K5kL4YjLoAtbWJqVvKgpNT from claude/r7-08-counters. README row: r7-08 | Counters and copy shapes: enters-with-X (Walking Ballista, Endless One; token copies enter X=0), modular (Arcbound Ravager), adapt (Sharktocrab), copy target permanent of any player (Echo Storm, Replication Technique), copy spells (Fury Storm, Increasing Vengeance, Dualcaster Mage), Class level sheet + Cleric Class L3; Ballista ping one opponent in a pod. 272 checks, ~6 s
- Batch 2 (+R7-06) 20:20Z: 17 files pass (r7-06, r6-09, r6-07, r6-05, r5-08, blink-a/a2/b, loyalty-program(+games-b/c/d), tokens, named-tokens, fastest-duel). Sweep bad 0 (3228 turns, 10841 questions). Fingerprint 189021f8 (unchanged, = reported).
- Batch 3 (+R7-08) 20:24Z: merged clean (sim.js auto-merged). 9 files pass (r7-08 272, r7-06, ai-ballista-hold, tokens, token-copies, named-tokens, r6-05, rules-batch65, fastest-duel). Sweep bad 0. Fingerprint fcba96d4c13e3d3f016bc486c9873c1e; vs v328 the only changed line is gf zimone = R7-08's report.
- GitHub on 926a05b (+R7-08): engine + 4 shards, plan, windows success. R7-08 archived 20:32Z.
- 20:32Z read 6 reports (R7-01 20:18Z, R7-07 20:20Z, v330 live 20:27Z, R7-04 20:30Z, R7-05 20:30Z, R7-02 20:32Z). R7-03 started 20:32Z session_01K5kL4XJbUta3qmo8C6J68t from claude/r7-02-podreach (58bafdda).
- Fingerprints reported vs v328 189021f8: R7-02 -> ddf72a7d (pod 0/2/4/6, log 0/2/3/4/5); R7-04: pod 6, gf zul-ashur; R7-01, R7-05, R7-07: none; R7-08 (merged): gf zimone. Union to expect: pod 0/2/4/6, log 0/2/3/4/5, gf zul-ashur, gf zimone.
- Merged 20:35-20:36Z in order: R7-02 58bafdda, live v330 (1d3c5cf), R7-01 04cab1c7, R7-07 6549c6a, R7-04 c78f52c, R7-05 333ff4df. ONE conflict: sim.js podSplit/podSeat (R7-01 battle fields + chaos-locked destinations vs R7-05 encore aims), independent additions, kept both (encore tokens skip the seated assignment and battle loop).
- README rows: r7-01 | Battles: Siege type (Invasion of Zendikar, Invasion of Ikoria: protector, defense counters, attack a battle, defeated -> transformed), Chaos Dragon d20 lock, Ever-Watching Threshold, Frontier Warmonger, Mage Slayer at planeswalkers/battles, Thantis; every mode. 76 checks, ~3 s
  r7-02 | Pod reach: autopilot removal picks across every opponent (Doom Blade, Go for the Throat, Swords, Cast Down, Oubliette, Steelbane Hydra), third-seat counters (Counterspell, Mana Leak, Gale's Redirection), Sudden Edict aims at the seat it hurts most. 129 checks, ~2 s
  r7-04 | Permissions 3: Grolnok, Evelyn, Haldan, Tinybones stash, Gravecrawler, Zul Ashur, Exploration Broodship on a.permits; foreign-card owner (Court, Brainstealer); Brazen Borrower Petty Theft in the instant window. 73 checks, ~2 s
  r7-05 | Costs: Pursued Whale target tax, Amphin Mutineer lock + encore, Ruthless Technomancer, Summons of Saruman flashback exile X, Skaab Goliath, Gorex, Titan's Presence, Calamity of the Titans, New Blood. 150 checks, ~2 s
  r7-07 | Damage order: Gisela's two replacements (order sheet), Isengard can't-be-prevented across every prevention site, Crystal Fragments autopilot transform, -N/-N until end of turn (Tragic Slip, Tragic Fall, Overkill, Defile, Eyeblight Assassin, Nowhere to Run, Briarblade Adept, Shambling Ghast). 190 checks, ~3 s
- Batch 4 (+R7-02, v330, R7-01, R7-07, R7-04, R7-05) 20:38Z: 54 engine files pass (all eight merged r7 files, r6-01..09, r5-04a/b, r5-06, r4-05, r4-08, planeswalker-extras, modes-b, decisions(+autopilot-1..3), fam-4, cancel-cast, teach-ct60, teach-cmdr-2, nl-st, rules-batch13, t144-j, full-support-rest/removal/combat, t145-pz-9, pod, pod-target, eng-combat2, stack, eng-resp1, nl-dh, red-rum-raiders, fastest-duel). Sweep bad 0 (3229 turns, 10849 questions). Fingerprint 6307f2450eade504424f9994ff87f035; vs v328 changed lines: pod 0/2/4/6, log 0/2/3/4/5, gf zimone, gf zul-ashur = exactly the union of the reports.
- GitHub on a79059a (batch 4): engine + 4 shards, plan, windows success 20:45Z. R7-02 and R7-07 archived 20:46Z (R7-02 post-turn note: Deflecting Swat / Misdirection have no pod scenario tests -> round 8 / R7-03).
- R7-01 part 2 3a5e894b (CI green, fingerprint unchanged) and R7-09 676dc7c (CI green, fingerprint unchanged vs its base fcba96d4) merged 20:42-20:43Z. ONE conflict: sim.js beginTurn0 (R7-01's Beastbinder restore line vs R7-06's rewritten phase-in + Resonance revert): base text R7-01 kept was R7-06's old lines; kept R7-01's new line + R7-06's version.
- Batch 5 (+R7-01 part 2, R7-09) 20:45Z: 40 engine files pass (all ten r7 files: r7-01 120, r7-09 344; r6-01/06/07/08/09, r5-04a/b, r5-06, r4-05, r4-08, planeswalker-extras, pump, tokens, decisions(+autopilot-1..3), modes-b, fam-4, blink-a/b, pod, pod-target, eng-combat2, full-support-combat/rest, ai-ballista-hold, fastest-duel). Sweep bad 0 (3229 turns, 10849 questions). Fingerprint 6307f245 (unchanged vs batch 4, = reported).
- README rows: r7-01 (replaces the earlier one) | Battles + attack limits: Siege type (Invasion of Zendikar, Invasion of Ikoria), Chaos Dragon, Combat Calligrapher, Pramikon, Azure Beastbinder, Cunning Rhetoric, Ever-Watching Threshold, Frontier Warmonger, Mage Slayer, Thantis; every mode. 120 checks, ~4 s
  r7-09 | Energy and ETB counters: Hexgold Slith, Voltstorm Angel, Solstice Zealot, Electrozoa (tap unless pay energy), Thriving Skyclaw, Chthonian Nightmare, Rishkar, Alharu, Squad Captain, Zack Fair, Mossborn Hydra, Honored Dreyleader; every mode. 344 checks, ~5 s
- GitHub on 23e853c (batch 5): engine + 4 shards, plan, windows success 20:52Z. R7-01 archived 20:53Z.
- Batch 6 (gap fixes, test-only: R7-05 62c01af, R7-04 526661e, R7-09 d82f0bfe) 20:52Z: clean; r7-04 76, r7-05 156, r7-09 352 pass. No sim.js change: sweep/fingerprint not re-run (6307f245 stands).
- Live v331 (f4bcfc23: ART-SAVE app.js/styles.css/ui test + CLAUDE.md rule) merged 20:55Z, clean; ui art-save passes. No engine change.
- GitHub on 671e935 (batch 6): engine + 4 shards, plan, windows success 21:00Z. R7-04, R7-05, R7-09 archived 21:00Z.
- GitHub on d2e471f (+v331): engine + 4 shards, plan, windows success 21:07Z.
- R7-03 Complete 20:59Z aab10bb (CI green); fingerprint reported ddf72a7d -> b7f6a9e3: match 2 only (mermaids' Tishana's Tidebinder answers in the ability window). Live v332 (7f4d9137: TEACH-370 Wash Away, counterMatches(..., inst, g) + castNotFromHand) 21:03Z.
- Merged R7-03 aab10bb and live v332 21:08Z: textually clean; counterMatches checked by hand (Wash Away's notFromHand + R7-03's legendary/colorless/instantsorcery filters both present, signature (flt, card, inst, g)).
- Batch 7 (+R7-03, v332) 21:11Z: 42 engine files pass (all ten r7, teach-370, r6-02, r5-01, r5-02, r4-07, eng-resp1, stack + stack-cards/group-b/group-c/model/view, priority-seats + priority-stage1..5, trigger-stack, decisions(+autopilot-1..3), pod, pod-target, mermaids, nl-st, nl-dh, modes-b, fam-4, fastest-duel). Sweep bad 0 (3229 turns, 10854 questions). Fingerprint 91ebed6cf9110df8a31245f7ba5d52f2; vs batch 5 the only changed line is match 2 (23.000 -> 23.025) = R7-03's report. vs v328: pod 0/2/4/6, match 2, log 0/2/3/4/5, gf zimone, gf zul-ashur = the round-7 union exactly.
