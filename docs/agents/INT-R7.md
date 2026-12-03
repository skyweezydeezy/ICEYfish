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
| R7-03 | session_01K5kL4XJbUta3qmo8C6J68t | claude/r7-03-stack4 (from claude/r7-02-podreach 58bafdda) | stack interaction part 4 (wave B from R7-02) | started 20:32Z; Complete 20:59Z aab10bb (CI green); merged 21:08Z; gap sent back 21:08Z (Tidebinder Pod; Hymn/Mind Twist Remote; double protect Pod + Remote); closed 21:15Z 4b773dd (test-only, CI green, 161 checks), merged 21:20Z |
| R7-09 | session_01K5kL4YjLoAtbWJqVvKgpNT | claude/r7-09-energy (from claude/r7-08-counters b4efcf85) | energy and ETB counters (wave B from R7-08) | started 20:17Z; Complete 20:38Z 676dc7c (CI green); merged 20:43Z; gap sent back 20:39Z (Voltstorm combat modes Remote); closed 20:45Z d82f0bfe (test-only, CI green, 352 checks), merged 20:52Z; combined green on 671e935; archived 21:00Z |

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| live v329 | 9bc4f568 (SPLIT-B test split) | decisions + decisions-autopilot-1..3 | clean; no engine change |
| claude/r7-10-probe | dbb169a | r7-10 | clean; tool + docs/coverage only; WAIT 2288 -> 1977 cards; fingerprint unchanged |
| claude/r7-06-copyphase | cbaeec61 | r7-06 64 | clean; fingerprint unchanged |
| claude/r7-08-counters | b4efcf85 | r7-08 272 | clean; fingerprint 189021f8 -> fcba96d4 (gf zimone) |
| claude/r7-02-podreach (Partial) | 58bafdda | r7-02 129 | merged first of wave A; edits decisions.test.js (one assertion); fingerprint pod 0/2/4/6, log 0/2/3/4/5 |
| live v330 | 1d3c5cf (TUNE-FAST tests split) | n/a | clean; no engine change |
| claude/r7-01-battles | 04cab1c7, then 3a5e894b | r7-01 120 | part 2: ONE conflict in beginTurn0 (Beastbinder vs R7-06), kept both; fingerprint unchanged |
| claude/r7-07-damage | 6549c6a | r7-07 190 | clean; fingerprint unchanged |
| claude/r7-04-permits3 | c78f52c, then 526661e | r7-04 76 | clean; re-points 7 older tests; fingerprint pod 6, gf zul-ashur |
| claude/r7-05-costs (Partial) | 333ff4df, then 62c01af | r7-05 156 | ONE conflict in podSplit/podSeat (encore vs R7-01 battles/chaos), kept both; edits fam-4, decide.js; new export G.encoreRun; fingerprint unchanged |
| claude/r7-09-energy | 676dc7c, then d82f0bfe | r7-09 352 | clean; fingerprint unchanged |
| live v331 | f4bcfc23 (ART-SAVE) | ui art-save | clean |
| claude/r7-03-stack4 | aab10bb, then 4b773dd | r7-03 161 | clean; new exports acting, r703Target; fingerprint match 2 |
| live v332 | 7f4d9137 (TEACH-370) | teach-370 | clean; counterMatches edited by both v332 and R7-03, checked by hand |

## Card matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote), from the reports after gap fixes
- R7-01 Invasion of Zendikar, Invasion of Ikoria: ok in all six (Remote: in-process seat routing). Chaos Dragon: ok | ok | ok | n/a (no question in a Duel: the roll is automatic) | ok | ok (no question, devices equal). Azure Beastbinder, Pramikon: ok in all six. Combat Calligrapher: ok | ok | ok | n/a (no question) | ok | n/a (no question). Cunning Rhetoric: ok | ok | ok | n/a (nothing to choose) | ok | n/a (no question). Ever-Watching Threshold, Frontier Warmonger, Mage Slayer, Thantis: n/a (no opponent to attack) | ok | ok | n/a (no question) | ok | n/a (no question).
- R7-02 Doom Blade, Go for the Throat, Swords to Plowshares, Cast Down, Counterspell, Mana Leak, Gale's Redirection, Sudden Edict: ok in all six. Oubliette: ok | ok | ok | n/a (no sheet change; phaseBest path) | ok | ok. Steelbane Hydra: ok | ok | ok | n/a (a person uses the unchanged ability menu) | ok | n/a (only autopilot code changed).
- R7-03 Stifle, Disallow, Voidslime, Tale's End, Consign to Memory, Spider-Sense, Green Slime, Nimble Obstructionist, Emerald Dragon: ok in all six. Tishana's Tidebinder: ok in all six (Pod by 4b773dd). Hymn to Tourach / Mind Twist lock: ok in all six (Remote by 4b773dd). Double protect question: Duel seated, Pod seated and Remote ok (4b773dd); Practice/Goldfish n/a (needs an opposing spell).
- R7-04 Grolnok, Evelyn, Haldan (via Pako), Zul Ashur, Gravecrawler, Exploration Broodship: ok in all six. Tinybones Bauble Burglar, Court of Locthwain, Brainstealer Dragon: n/a Practice (needs an opponent's discard / library) | ok | ok | ok | ok | ok (526661e). Brazen Borrower: n/a Practice (needs an opponent's turn) | ok | ok | ok | ok | ok.
- R7-05 Pursued Whale, Amphin Mutineer, Ruthless Technomancer, Summons of Saruman, Skaab Goliath, Gorex, Titan's Presence, Calamity of the Titans, New Blood: ok in all six (Remote for Technomancer, Gorex, Calamity by 62c01af).
- R7-06 Crystalline Resonance (land; planeswalker + phased revert), foreign attachments (Teferi -3, Talon Gates, Oubliette), Slip Out the Back: ok in all six (Resonance planeswalker Remote: same copy question checked in the land row). Deck of Many Things row 20: ok | n/a (needs an opponent's graveyard) | ok | n/a (no question) | ok | n/a (no question).
- R7-07 Gisela, Crystal Fragments, Tragic Slip, Tragic Fall, Overkill, Defile, Nowhere to Run, Eyeblight Assassin, Shambling Ghast, Briarblade Adept: ok in all six. Isengard audit: n/a Practice (needs an opponent), rest ok.
- R7-08 Walking Ballista, Endless One, Arcbound Ravager, Echo Storm, Replication Technique, Fury Storm, Increasing Vengeance, Dualcaster Mage, Cleric Class, Sharktocrab: ok in all six.
- R7-09 Hexgold Slith, Voltstorm Angel (Remote combat modes by d82f0bfe), Electrozoa, Thriving Skyclaw, Rishkar (mana line Remote by d82f0bfe), Alharu, Squad Captain, Honored Dreyleader: ok in all six. Solstice Zealot: n/a Practice/Goldfish (no opponent: only the energy cost is checked) | ok | ok | ok | ok. Zack Fair, Mossborn Hydra, Chthonian Nightmare (ETB energy): ok in five, Remote n/a (no question).
- R7-10: n/a (tool only).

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

- R7-03 gap fix 4b773dd (test-only) merged 21:20Z: r7-03 161/161. No sim.js change: fingerprint 91ebed6c stands.
- GitHub on beb1190 (batch 7: all ten round-7 branches + v332): engine + 4 shards, plan, windows success 21:20Z.

## Usage (get_session at archive; Sonnet medium unless noted)
| Session | Output tokens | Cache read | Cost USD | Context |
|---|---|---|---|---|
| R7-10 (Sonnet low) | 21,127 | 4,963,448 | 1.06 | 157k |
| R7-01 | 104,836 | 36,402,694 | 6.02 | 358k |
| R7-02 | 45,931 | 11,067,253 | 2.15 | 214k |
| R7-04 | 79,252 | 25,736,733 | 4.32 | 305k |
| R7-05 | 93,291 | 31,081,622 | 5.12 | 336k |
| R7-06 | 33,209 | 6,477,895 | 1.52 | 203k |
| R7-07 | 107,406 | 32,831,854 | 5.59 | 334k |
| R7-08 | 62,352 | 18,552,020 | 3.44 | 268k |
| R7-09 (wave B, started by INT-R7) | 47,577 | 15,098,696 | 2.60 | 221k |
| R7-03 (wave B, started by INT-R7) | 104,676 | 24,552,279 | 4.49 | 316k |
| Work total (10 sessions) | 699,657 | 206,764,494 | 36.31 | |
| INT-R7 (claude-opus-5-5 medium, at 21:20Z, before the final turns) | 42,644 | 17,878,293 | 5.80 | 240k |
Round 6 for comparison: work $30.16 (10 sessions, avg $3.02), compile about $9. Round 7: work $36.31 (10 sessions, avg $3.63), compile about $7.

## Recommendations for round 8
Sources: the round-7 reports' KNOWN ISSUES / REMAINING WORK and R7-10's refreshed probe. The probe's snap() does not see counters, energy or phasing, and it has no stack-response scene: R7-08 and R7-09 spent their first half proving probe NOOPs were probe-blind. Fix the probe first (area 10, wave 0).
| # | Area | Cards / subsystem | Files and sim.js regions | Why next |
|---|---|---|---|---|
| 1 | Battles part 2 (alone in combat0) | A defeated Siege's back face is cast for real (cast triggers, can be countered); Awakened Skyclave "land in addition"; protector change of control; autopilot attacks battles protected by a non-faced Pod opponent; Cunning Rhetoric into a real exile zone | battleDefeated, btAssign, podSplit/podSeat (now hold R7-05's encoreAim + R7-01's chaos/battle lines), castCard0 (back face) | R7-01 leftovers; the Battle type exists now. |
| 2 | Pod reach part 2 | removalTargets callers other than pickRemovalTarget (kickSwap value, modeAdj hint); Wandering Emperor activation sheet; far-seat Mana Leak "unless you pay" sheet to the right player; Liliana of the Veil -2 / Vindictive Lich own Pod tests; Deflecting Swat / Misdirection Pod scenarios | removalTargets, tryCounter0 pay sheet, edict branch | R7-02 leftovers. MOVES pod fingerprint lines: merge first. |
| 3 | Stack part 5 | Player targets for draw / lose life / mill as redirect locks (Sign in Blood...: the effects have no player target yet); Ertai Resurrected, Overcharged Amalgam, Sublime Epiphany ability counters via abilCounter; a stack-item target sheet in decide.js (instead of source permanents); autopilot Stifle worth threshold | r703*, lockableBase, decide.js target sheet | R7-03 leftovers + recommendations. Wave B from 2 (both touch tryCounter/priority). |
| 4 | Permissions part 4 | The remaining yardCastTurn families onto a.permits: Past in Flames, Yawgmoth's Will, Emet-Selch, Lier, Gisa/Geralf/Kess, Noctis, Squee, Quilled Greatwurm, The Indomitable, Kethis, Mission Briefing | permitList/Fits/Match/Mark, castCard0 graveyard branch | R7-04 leftovers; finishes the one-permission-system move. |
| 5 | Costs part 2 | Champions of the Perfect (behold + exile an Elf), Greatest Show in the Multiverse (cards from outside the game), New Blood type change, Gorex autopilot exiling more than the shortfall; the other 'As an additional cost' IGNORED probe lines | r705Costs/r705Pay, castCard0 | R7-05 leftovers; the cost reader exists now. |
| 6 | Copy shapes part 2 | "copy of target non-Aura permanent / nonlegendary enchantment you control" (Terra, Caretaker's Talent, Hazel, Octomancer, Esika's Chariot); copy-an-ability cards (Tawnos, Gogo, Abstruse Archaic, Kitsa, Twinning Staff: PROBE-LIMIT); a Resonance phased out by Oubliette reverting | copyToken (anyTgt/copyPermOk), copySpell, phaseLinked | R7-08 + R7-06 leftovers. |
| 7 | Counters part 2 | "each other creature enters with additional counters" (Metallic Mimic, Master Biomancer, Tromell); X=0 for reanimated / blinked X creatures (Ballista enters X=1 today); modular to any artifact creature; counters fx "target creature you control" caster-only path; Solstice Zealot autopilot; reuse tapUnlessEnergy for other energy taxes | counters fx, enterWithTriggers X default, permEtb | R7-08 / R7-09 / R7-06 leftovers. Moves gf lines if a built-in deck holds Mimic/Biomancer. |
| 8 | Damage part 3 | Gisela ordered against other replacement/prevention (Temple Altisaur, Comeuppance); Pariah redirect under can't-be-prevented; -N/-N shape remainder: Breya -4/-4 mode, Umezawa's Jitte, Life of Toshiro Umezawa, Profane Command, Armix, Hezrou // Demonic Stench; Wretched Confluence mode scenario | r707Gis, shrinkOne, shieldPlayer0 | R7-07 leftovers; shrinkOne exists now. |
| 9 | Classes and level abilities | Every other Class card's level 2/3 abilities played (R7-08 fixed only the sheet and Cleric Class), level up (Level up {N}) creatures | abilityList lvWhy, Class parse | R7-08 remaining work; one mechanism, about ten cards. |
| 10 | Probe accuracy part 3 (tool only) | snap() sees counters (+1/+1, loyalty, defense), energy, phasing; a stack-response scene (opponent casts a spell and activates an ability with priority for the probed card: counterspells, Stifle, Deflecting Swat); a Pod seat scene; re-run all cards | tools/engine/oracle-probe.js, docs/coverage | R7-10 known issue; would have saved R7-08, R7-09 and R7-03 much of their proving time. |
Not in parallel: 1 alone in combat0 and podSplit/podSeat (5 must not touch encore lines there). 2 and 3 both touch tryCounter / priority: 3 in wave B from 2. 6 and 7 share copyToken / counters fx: split by region in the briefs (6: copy fx, phaseLinked; 7: counters fx, permEtb, enterWithTriggers). 10 runs first (wave 0).

### Session plan for round 8
- Wave 0 (first, ~10 min): area 10, Sonnet low, tool only; its refreshed probe sliced per area into each wave-A brief at once (worked again: slices out 1 minute after the report).
- Wave A, in parallel from the live version: areas 1, 2, 4, 5, 6, 7, 8, 9: eight Sonnet medium sessions.
- Wave B from a parent's branch when it reports green: 3 from 2. One Sonnet medium session.
- Compile: one Opus medium session.
- Cost this round (get_session at archive): work sessions $1.06-6.02, average $3.63 (round 6 $3.02); the biggest were the two-part / audit areas (R7-01 $6.02, R7-07 $5.59). Keep about ten cards per session; a session that finishes early should report, not start a part 2 on its own (see process change b).

### Process changes learned while merging (round 7)
(a) Matrix gaps still came in four of ten reports (R7-04, R7-05, R7-09, R7-03), all in the Remote column ("same seated path", "proven via other cards", "not tested"), despite the brief sentence. Each fix was a 5-10 minute test-only commit. Next round: the report form lists the TEST NAME (or check label) for every ok cell, so a cell with no check is visible before reporting.
(b) A session pushed an unreported part 2 on top of its reported head (R7-01, 3a5e894 while 04cab1c7 was reported). The compile session merges the REPORTED HASH, never the branch tip, and asks for a report of anything newer. Briefs: "report each pushed head you want merged; extra scope is a new report".
(c) Two conflicts this round, both in hot spots shared across areas: podSplit/podSeat (R7-01 battles/chaos vs R7-05 encore) and beginTurn0 (R7-01 Beastbinder vs R7-06 phase-in/Resonance). Both independent additions, kept both. The briefs should name these shared functions and who owns them.
(d) Waiting for the "engine" check: right after a push the check-run may not exist yet, so a loop on "status != in_progress" exits at once and the next push cancels the new run (happened once, on a doc-only head). Loop on status == "completed" of the named "engine" check, after a short delay.
(e) Fingerprint by union worked again: the combined diff vs v328 was exactly pod 0/2/4/6, match 2, log 0/2/3/4/5, gf zimone, gf zul-ashur = union of R7-02, R7-03, R7-04, R7-08.
(f) Live merged in four times during the round (v329-v332), all clean; v332 (TEACH-370) and R7-03 both edited counterMatches without a textual conflict: check a function by hand when two branches report edits to it.
(g) Timing: roster 19:54Z; R7-10 reported 20:04Z; wave A reports 20:15-20:32Z; wave B R7-09 20:17-20:38Z, R7-03 20:32-20:59Z; all ten merged by 21:08Z.

## Final state (21:27Z)
- claude/merge-r7 @ ef44a9f (+ this note): live v332 (7f4d9137) + all ten round-7 branches at their reported heads and gap fixes (R7-10 dbb169a, R7-06 cbaeec61, R7-08 b4efcf85, R7-02 58bafdda, R7-01 04cab1c7 + 3a5e894b, R7-07 6549c6a, R7-04 c78f52c + 526661e, R7-05 333ff4df + 62c01af, R7-09 676dc7c + d82f0bfe, R7-03 aab10bb + 4b773dd) + tests/README.md rows r7-01..r7-10 + this note. GitHub on ef44a9f: engine + shards 1-4, plan, windows success (21:27Z).
- Local on the same code (batch 7 + gap fixes): 42 engine files pass, r7-03 161, every-default-sweep bad 0 (3229 turns, 10854 questions), fingerprint 91ebed6cf9110df8a31245f7ba5d52f2 (vs v328 189021f8: pod 0/2/4/6, match 2, log 0/2/3/4/5, gf zimone, gf zul-ashur = round-7 union). v329-v332 changed no fingerprint line.
- Two conflicts, both resolved by keeping both sides (podSplit/podSeat; beginTurn0). fastest.json not touched by anyone (fastest-duel 10/10 every batch).
- All ten work sessions archived (R7-10 Sonnet low; nine Sonnet medium). No PR, no merge into the default branch.
