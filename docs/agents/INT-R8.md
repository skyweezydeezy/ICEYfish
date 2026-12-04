# INT-R8: round-8 integration (compile and test)

Role: TASK session, integration for round 8 (INT-R8). Reports to MAIN 8 (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium. Branch: `claude/merge-r8`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 72c03d72 (Version 334).
Plan: docs/agents/INT-R7.md "Recommendations for round 8" (areas 1-10, session plan, process changes a-g).
Owner: "Start round 8 now": the round runs end to end without waiting on MAIN for routine steps.

## Job
Merge the round-8 branches (`claude/r8-NN-<area>`, from v334; tests `tests/engine/r8-NN.test.js`; notes `docs/agents/r8-NN.md`) in dependency order
(R8-02 first; R8-03 wave B from R8-02, started by INT-R8). Merge each branch at its REPORTED commit. Per batch: each merged branch's test file + neighbours;
`node tests/run.js fastest-duel`; `node tools/every-default-sweep.js` (bad 0); `node tools/autopilot-fingerprint.js /home/user/iceyfish <out> --olog`
diffed per line vs the union of reported lines; GitHub "engine" on the pushed head (no push while a run for the branch is still running).
Every ok matrix cell names its test. Reds and gaps go back to their owner. INT-R8 writes the tests/README.md rows.
Merge live in whenever a new Version goes live (Font Awesome icons may land); check by hand any function two branches edit.
A work session is archived only after the combined run on its branch is green. One branch to MAIN; no PR, no merge into the default branch.

## Roster
Wave 0 and wave A started by MAIN 8 (all from v334); wave B (R8-03) started by INT-R8.
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R8-10 | session_01K5kL4YcivueajmJFV9v9c5 | claude/r8-10-probe | probe accuracy part 3 (tool only, Sonnet low), wave 0 | Complete 23:08Z 9391d6d (CI green); merged 23:09Z; slices sent to the 8 wave-A sessions 23:10Z; energy {E} verdict bug sent back 23:10Z; fixed 23:24Z 9280c7f (CI green), merged 23:36Z; archived 23:49Z |
| R8-01 | session_01K5kL4YuU1Cnt1dRwD2sTSk | claude/r8-01-battles | battles part 2 | Complete 23:19Z ab707f2 (CI green); merged 23:24Z; gaps sent back 23:29Z (Skyclave Pod + goldfish land flag, protector Duel seated); closed 23:35Z 318079a (test-only, CI green, 77 checks), merged 23:36Z; archived 23:49Z |
| R8-02 | session_01K5kL4ZjMpSKmXJ2GTWkBa2 | claude/r8-02-podreach | Pod reach part 2; parent of R8-03; merge FIRST | Complete 23:17Z dc547b5 (CI green); merged first 23:24Z; R8-03 started from it 23:24Z; part 2 sent 23:29Z (Lich Duel seated gap + 8 Pod slice cards, no tryCounter/priority edits); part 2 8737964 23:42Z (CI green), merged 23:49Z; gap sent 23:53Z (Demolition Field Remote); closed 23:59Z aa1dbd7 (test-only, 201 checks), merged 00:01Z; archived 00:15Z |
| R8-04 | session_01K5kL4WbUiCVM84vK86XgT2 | claude/r8-04-permits4 | permissions part 4 | Complete 23:29Z a303fd4 (CI green; 13 cards); merged 23:36Z (one conflict in analyze, kept both); archived 23:49Z |
| R8-05 | session_01K5kL4Xd5ycuGBrmTmH9atc | claude/r8-05-costs2 | costs part 2 | Complete 23:16Z 6f4c214 (CI green, 4 cards); merged 23:24Z; part 2 sent 23:29Z (10 slice cost cards); part 2 0667b6f 23:44Z (CI green), merged 23:49Z; gaps sent 23:53Z (Carrion Feeder Remote, Battlewagon Duel seated); closed 23:59Z 459c3f8 (test-only, 159 checks), merged 00:01Z; archived 00:15Z |
| R8-06 | session_01K5kL4WuXAJFcR1rVVZjhBy | claude/r8-06-copy2 | copy shapes part 2 | Complete 23:22Z 2cf9852 (CI green); merged 23:24Z; part 2 sent 23:29Z (10 token-copy slice cards); part 2 feaa35f 23:41Z (CI green), merged 23:49Z; gap sent 23:53Z (5 Remote cells it flagged itself); closed 00:00Z ef2bb54 (test-only, 443 checks), merged 00:01Z; archived 00:15Z |
| R8-07 | session_01K5kL4W7bvLyLnr1HizL5jm | claude/r8-07-counters2 | counters part 2 | Complete 23:36Z 033fec5 (CI green); merged 23:49Z; archived 00:01Z |
| R8-08 | session_01K5kL4Z5Rmz74EQevYHJqfq | claude/r8-08-damage3 | damage part 3 | Complete 23:25Z df523ca (CI green; 10 cards); merged 23:36Z (one conflict in sagaChapter1, kept both); archived 23:49Z |
| R8-09 | session_01K5kL4YrKjUKZybquvPGVUi | claude/r8-09-classes | Classes and level up | Complete 23:16Z d32d4b4 (CI green); merged 23:24Z; part 2 sent 23:29Z (Talents + Cool but Rude); part 2 657bf33 23:55Z (CI green, 11 cards, r8-09b 421), merged 00:01Z; archived 00:15Z |
| R8-03 | session_01K5kL4XSbhnb7QmUSkRdGS6 | claude/r8-03-stack5 (from claude/r8-02-podreach dc547b5) | stack part 5 (wave B) | started 23:24Z (+ battleCast counter weight from R8-01 known issue); Partial 23:58Z ba06f51 (CI green; battleCast weight and Return the Favor ability copy not done), merged 00:01Z; gaps sent 00:05Z (Remote: Stroke of Genius, Deep Analysis, Spellstutter, Hope-Ender; Coatl line still 'neutral'); closed 00:11Z d6d6d4e (4 Remote checks, Coatl line 'ok', CI green, 210 checks), merged 00:16Z; archived 00:27Z |

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r8-10-probe | 9391d6d | r8-10 6, r7-10 | clean; tool + docs/coverage only; also relaxes r7-10 SCENES assertion to a prefix check; fingerprint not affected (no sim.js) |
| claude/r8-02-podreach | dc547b5 | r8-02 108 | merged first; clean; new exports removalTargetsAll, kickValue; instantWindow 4th arg; fingerprint unchanged |
| claude/r8-09-classes | d32d4b4 | r8-09 447 | clean; eqBase returns a fresh object with equipLess; new statics equipLess/taxOppTurn/sorcMana, fx revealUntilArt; fingerprint unchanged |
| claude/r8-05-costs2 | 6f4c214 | r8-05 61 | clean; typesOf/permTypeLine p.typeSwap; castability -1 for Greatest Show/Champions; sagaChapter1 one line; fingerprint unchanged |
| claude/r8-01-battles | ab707f2 | r8-01 69 | clean; podSplit step (3) + guard (encoreAim/chaos lines kept); edits r7-01 (3 Rhetoric checks: hand -> exile); thiefLook 7th arg; fingerprint unchanged |
| claude/r8-06-copy2 | 2cf9852 | r8-06 264 | clean; beginTurn0 resonUntil line + sagaChapter1 manaList rule (beside R8-05's) checked by hand; Kitsa hook in castCard0; fingerprint unchanged |
| claude/r8-10-probe (fix) | 9280c7f | r8-10 7 | clean; tool only |
| claude/r8-08-damage3 | df523ca | r8-08 127 | ONE conflict in sagaChapter1 (R8-05 Greatest Show line vs R8-08 Life of Toshiro -N/-N line, both added at the top), kept both; decide.js fxLabel 'shrinkOne' case; fingerprint unchanged |
| claude/r8-04-permits4 | a303fd4 | r8-04 98 | ONE conflict in analyze (R8-09 Sorcerer Class line next to R8-04's rewritten Indomitable line), kept both; castCard0 line after evArr + castBlocked top checked by hand (R8-05/R8-06 spots differ); re-points rules-batch17/27/56, issue-67, t145-ko-2; fingerprint pod 6, gf zul-ashur |
| claude/r8-01-battles (gap fix) | 318079a | r8-01 77 | clean; test-only |
| claude/r8-07-counters2 | 033fec5 | r8-07 207 | clean; enterWithTriggers o.x0 (reanimate fx, blinkBack), modular leave line, counters fx doubleThen, abilityGate tapBlocker, tapUnlessEnergy sac; fingerprint match 0 0 |
| claude/r8-06-copy2 (part 2) | feaa35f | r8-06 423 | clean; one castCard0 line before the Anhelo casualty line (isCopy block); copyToPlayer, conspireCopy; fingerprint unchanged |
| claude/r8-02-podreach (part 2) | 8737964 | r8-02 199 | clean; removal what 'nonbasicLand', pickRemovalTarget lands, pawValue, landKillUse; no tryCounter/priority edits; fingerprint unchanged |
| claude/r8-05-costs2 (part 2) | 0667b6f | r8-05 152 | clean; abilityList forageWhy + forage payment, sacMatch 'permanent', fx limdulVault/vehicleAnimate; fingerprint unchanged |
| claude/r8-09-classes (part 2) | 657bf33 | r8-09b 421 | clean; beginTurn0 draw-step line (extraDrawEmptyOpp) beside R8-06's resonUntil line, checked by hand; decide.js what attachEq/attachTo; fingerprint unchanged |
| claude/r8-02-podreach (gap fix) | aa1dbd7 | r8-02 201 | clean; test-only |
| claude/r8-03-stack5 (Partial) | ba06f51 | r8-03 202 | clean; tryCounter0 (cost line, ETB_NOW around etbCreature enter) checked by hand vs R8-02; re-points full-support-counters, rules-batch14; decide.js player/target/sacrifice; fingerprint gf zul-ashur, match 8, pod 6 |
| claude/r8-05-costs2 (gap fix) | 459c3f8 | r8-05 159 | clean; test-only |
| claude/r8-06-copy2 (gap fix) | ef2bb54 | r8-06 443 | clean; test-only |
| claude/r8-03-stack5 (gap fix) | d6d6d4e | r8-03 210 | clean; one sim.js status line (Coatl 'ok'); fingerprint unchanged |
| live v335 | ebf91aab (ICONS-FA Font Awesome icons) | ui icons 42 | clean; no sim.js/decide.js change; app.js, versus.js, choices.js, puzzle.js glyph swaps |

## Test status
Base v334 (72c03d72): every-default-sweep bad 0 (3229 turns, 10854 questions); fingerprint 91ebed6cf9110df8a31245f7ba5d52f2 (= merge-r7 final; v333-v334 changed no line).

Log:
- 22:57Z started; baseline run 22:57-22:59Z. 22:59Z roster + common rules from MAIN 8 (hot spots: podSplit/podSeat+combat0 R8-01; tryCounter*/priority/removalTargets R8-02 (R8-03 on top); copy fx + phaseLinked R8-06; counters fx + permEtb + enterWithTriggers R8-07; beginTurn0/counterMatches: tell INT-R8 first; planHold/plan untouched). ICONS-FA may go live mid-round.
- 23:04Z R8-06 heads-up: one line in beginTurn0 (Resonance revert scan also over Oubliette phaseLinked); also castCard staffCopy hook (Kitsa), sagaChapter1, copyToken. Acked; beginTurn0 + castCard to check by hand at merge.
- 23:08Z R8-10 Complete 9391d6d (CI green). Open lines 5782 -> 5600; NOOP 684 -> 576; WAIT 3141 -> 3071; EXECUTED 2186 -> 2294, EXECUTED(scene) 483 -> 557 (7386 cards, 0 hung). Merged 23:09Z (aed4745).
- 23:10Z found: oracle-probe.js line 147 promotes NOOP -> EXECUTED only when the Oracle text matches /energy/, but energy lines read "{E}": Hexgold Slith shows energy 0->2 and NOOP. ~15 false NOOPs in the costs and counters slices. Sent back to R8-10 (new report); wave-A slices carry a caution.
- 23:10Z slices sent to R8-01, 02, 04, 05, 06, 07, 08, 09 (each: its section of PROBE-R8-SLICES.md + the actionable heads in its scope). Stack slice kept for R8-03's brief.
- Batch 1 (+R8-10) 23:10Z: r8-10, r7-10, fastest-duel (10/10) pass. No sim.js change: sweep/fingerprint not re-run (91ebed6c stands).
- 23:11Z v335 live (ebf91aab, ICONS-FA). Merged 23:14Z, clean; no engine change; ui icons 42/42. Work sessions told 23:15Z: icon('name') / data-fa for any new glyph; name versus.js / choices.js functions they edit.
- GitHub on 905e633 (batch 1: R8-10): engine success 23:23Z.
- 23:16-23:22Z reports: R8-09 d32d4b4, R8-05 6f4c214 (4 cards; slice arrived after), R8-02 dc547b5 (slice arrived after), R8-01 ab707f2, R8-06 2cf9852; all CI green, all report fingerprint 0 changed lines.
- 23:24Z R8-03 started (session_01K5kL4XSbhnb7QmUSkRdGS6, Sonnet medium, from claude/r8-02-podreach dc547b5, outcome branch claude/r8-03-stack5).
- 23:24Z merged in order R8-02 dc547b5, R8-09 d32d4b4, R8-05 6f4c214, R8-01 ab707f2, R8-06 2cf9852: all textually clean. Hand-checked: sagaChapter1 (R8-05 Greatest Show + R8-06 manaList: independent lines), beginTurn0 (R8-06 only), castCard0 (R8-05 castability lines vs R8-06 Kitsa hook: different spots).
- Batch 2 (+R8-02, 09, 05, 01, 06) 23:24-23:27Z: 47 files pass (r8-01/02/05/06/09/10, r7-01..06, r7-08, r6-02, r6-09, r4-06, r4-10, fam-4, teach-356, decisions(+autopilot-1..3), full-support-counters/removal, artifact-combo, deckverify-1, builtin-rules, mana-sources, teach-ct42, rules-batch2/13/79, pod, pod-target, battle, fastest-duel 10/10). Sweep bad 0 (3229 turns, 10854 questions). Fingerprint 91ebed6c unchanged = union of reports (all 0 lines).
- Matrix gaps sent 23:29Z: R8-01 (Skyclave Pod + goldfish land flag; protector Duel seated), R8-02 (Vindictive Lich Duel seated cited Liliana's check). Part 2s (new reports on their reported heads) sent 23:29Z to R8-02, R8-05, R8-06, R8-09 (sessions at $2.0-3.4, 206-284k context).
- GitHub on 79ca469 (+v335): engine success 23:30Z. GitHub on ac06a91 (batch 2): engine + 4 shards, plan, windows success 23:35Z. R8-01/02/05/06/09 stay open for their gap fixes / part 2s.
- 23:24-23:35Z reports: R8-10 fix 9280c7f (open lines now 5782 -> 5581, NOOP 684 -> 557), R8-08 df523ca (10 cards; fingerprint 0 lines), R8-09 beginTurn0 heads-up for part 2 (draw-step extraOwnDraw line; acked), R8-04 a303fd4 (13 cards; fingerprint pod 6, gf zul-ashur; hash 4220437f), R8-01 gap fix 318079a.
- 23:36Z merged R8-10 9280c7f, R8-08 df523ca, R8-04 a303fd4, R8-01 318079a. Two conflicts, both independent additions on adjacent lines, kept both: sagaChapter1 (now three branches add lines at its top: R8-05, R8-06 further down, R8-08) and analyze (R8-09 Sorcerer Class / R8-04 Indomitable).
- Batch 3 23:36-23:38Z: 62 files pass (r8-01/02/04/05/06/08/09/10, r7-01/04/05/07/08/09/10, r5-06, r6-06, r5-01, r4-07, sagas, teach-ct45/ct48/cmdr-1/cmdr-3, wk-dg, builtin-rules, rules-batch2/7/11/17/21/27/29/56, issue-67, t145-ko-2, fam-4, decisions(+autopilot-1..3), pod, fastest-duel 10/10). Sweep bad 0 (3228 turns, 10846 questions). Fingerprint 4220437f49b4b412e4b4edf9617de257 = R8-04's reported hash; vs v334 changed lines: pod 6 (21/4/13/2 -> 21/5/12/2), gf zul-ashur (two games) = union of reports (only R8-04 reported lines).
- GitHub on 01dc490 (batch 3): engine + 4 shards, plan, windows success 23:48Z. R8-10, R8-01, R8-04, R8-08 archived 23:49Z. Usage at archive: R8-10 (Sonnet low) $1.01, 19,670 out, 4.86M cache read, 151k context; R8-01 $2.98, 54,796 out, 16.39M, 266k; R8-04 $2.62, 51,107 out, 13.76M, 252k; R8-08 $4.75, 104,714 out, 26.47M, 332k. R8-01 and R8-04 showed rate limit seven_day "allowed_warning" (weekly usage near its limit).
- 23:36-23:44Z reports: R8-07 033fec5 (fingerprint: match 0 0 only), R8-06 part 2 feaa35f, R8-02 part 2 8737964, R8-05 part 2 0667b6f (all CI green; the three part 2s report 0 fingerprint lines).
- 23:49Z merged R8-07 033fec5, R8-06 feaa35f, R8-02 8737964, R8-05 0667b6f: all textually clean.
- Batch 4 23:49-23:52Z: 54 files pass (r8-01/02/04..10, r7-02/05/06/08/09, r6-09, r4-06, ai-ballista-hold, builtin-rules, t145-a, fix-phylife, eng-sac3, fam-1, fam-4, full-support-removal, teach-356, artifact-combo, deckverify-0/1, tokens, token-copies, named-tokens, blink-a/b, decisions(+autopilot-1..3), pod, pod-target, fastest-duel 10/10). Sweep bad 0 (3228 turns, 10846 questions). Fingerprint acd2e1cd32592a74d02cf3fde34d5e78; vs batch 3 the only changed line is match 0 0 (14 26 8.925 33.750 -> 15 25 9.375 33.450) = R8-07's report. vs v334: pod 6, match 0 0, gf zul-ashur = union of reports (R8-04, R8-07).
- Matrix gaps sent 23:53Z, test-only: R8-06 (Remote for Electroduplicate, Devastating Onslaught, Twinflame, For the Common Good, Rootcast: it flagged them itself), R8-02 (Demolition Field Remote), R8-05 (Carrion Feeder Remote "covered by Blood Aspirant"; Bespoke Battlewagon Duel seated: person abilities never played seated). No more new scope this round (weekly-usage warning).
- GitHub on c8837ac (batch 4): engine + 4 shards, plan, windows success 00:00Z. R8-07 archived 00:01Z (usage: $3.28, 58,199 out, 19.56M cache read, 254k context; seven_day allowed_warning).
- 23:49Z MAIN 8: cut the part 2s (weekly usage near the limit); merge any that is already green with a matrix; finish R8-03 and R8-07; deliver; keep round 9 lean. All four part 2s had already reported green with matrices by 23:55Z, so they are merged; no further scope sent.
- 23:55-00:00Z reports: R8-09 part 2 657bf33, R8-03 ba06f51 (Partial; fingerprint vs dc547b5: gf zul-ashur, match 8, pod 6), R8-05 459c3f8, R8-02 aa1dbd7, R8-06 ef2bb54 (three test-only gap fixes).
- 00:01Z merged 657bf33, aa1dbd7, ba06f51, 459c3f8, ef2bb54: all textually clean. Hand-checked beginTurn0 (R8-06 resonUntil scan + R8-09 draw-step line: different lines) and tryCounter0 (R8-03's two edits on R8-02's region; R8-02 part 2 did not touch it).
- Batch 5 00:01-00:04Z: 51 files pass (all eleven r8 files incl. r8-09b, r7-01..10, r5-05, r4-07, r6-02, fix-351, teach-ct61, int-c, follow-317, full-support-counters, rules-batch14, stack, stack-cards, priority-seats, trigger-stack, mermaids, nl-st, fam-4, decisions(+autopilot-1..3), pod, pod-target, builtin-rules, fastest-duel 10/10). Sweep bad 0 (3228 turns, 10846 questions). Fingerprint e4f67b320d7817384197be0b0152766a; vs v334 changed lines: pod 6, match 0 0, match 8, gf zul-ashur = union of R8-03, R8-04, R8-07.
- Probe re-run on R8-03's cards (merged code): Sign in Blood and Ertai now EXECUTED; Mystic Snake, Spellstutter Sprite, Three Steps Ahead, Hydroelectric Specimen still NOOP and Wyll's Reversal SILENT (the stack scene never casts them in response: probe limit, round 9); Hope-Ender Coatl SILENT with line status 'neutral' (sent to R8-03).
- GitHub on 0ae4ac0 (batch 5): engine + 4 shards, plan, windows success 00:14Z. R8-02, R8-05, R8-06, R8-09 archived 00:15Z (usage: R8-02 $3.77, 83,308 out, 20.17M cache read, 298k; R8-05 $4.96, 92,744 out, 30.87M, 303k; R8-06 $7.87, 100,091 out, 29.95M, 409k; R8-09 $8.45, 129,406 out, 46.59M, 421k). The part 2s roughly doubled R8-06 and R8-09 (both were $3.2-3.4 at their first report). Live still v335 at 00:15Z.
- 00:11Z R8-03 close-out d6d6d4e (CI green). Merged 00:16Z, clean. Batch 6: r8-03 210, r8-02, r7-03, full-support-counters, rules-batch14, teach-ct61, fastest-duel pass; sweep bad 0 (3228 turns, 10846 questions); fingerprint e4f67b32 unchanged.

## Card matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote), from the reports after gap fixes; every ok cell names a check in tests/engine/r8-NN.test.js
- R8-01 Invasion of Zendikar / Ikoria back face cast: ok in all six ('3 Practice', '3 ... Goldfish', '1 ... Duel auto', '2 Duel seated', '2 Pod: far seat counter', Remote 'counter sheet to the protector'). Awakened Skyclave: ok | ok ('4 Skyclave Goldfish') | ok | n/a (no question) | ok ('4 Skyclave Pod') | n/a (no question). Protector change: n/a Practice/Goldfish (no opponent) | ok | ok ('5 Duel seated': one legal protector, no sheet) | ok | ok. Pod autopilot at a protected battle: n/a Practice/Goldfish/Duel seated/Remote (needs 3+ players, no new question) | ok Duel auto | ok Pod + Pod seated. Cunning Rhetoric exile: ok in all six.
- R8-02 Bloodchief's Thirst, Kolaghan's Command, The Wandering Emperor, Mana Leak (far-seat tax), Liliana of the Veil -2, Vindictive Lich (Duel seated by part 2), Deflecting Swat, Misdirection, Season of Loss, Seal Away, Obsidian Charmaw, Field of Ruin, Demolition Field (Remote by aa1dbd7), Burglar Rat, Elderfang Disciple, Kitesail Freebooter: ok in all six (Practice/Goldfish = "no opponent: no crash" checks).
- R8-03 Sign in Blood, Blood Pact, Thought Scour, Stroke of Genius, Deep Analysis (Remote by d6d6d4e), Ertai Resurrected, Overcharged Amalgam, Sublime Epiphany: ok in all six. Mystic Snake, Three Steps Ahead, Hydroelectric Specimen, Wyll's Reversal, Return the Favor (redirect + spell copy), Spellstutter Sprite, Hope-Ender Coatl (Remote by d6d6d4e): n/a Practice/Goldfish (need an opponent's spell) | ok | ok | ok | ok.
- R8-04 Past in Flames, Yawgmoth's Will, Emet-Selch, Lier, Gisa and Geralf, Rivaz of the Claw, Kess, Noctis, Squee (exile cast: seated n/a, no menu entry for exile, pre-existing), Quilled Greatwurm, The Indomitable, Kethis, Mission Briefing: ok in all six ('<card> [mode]'; Remote = state equality on both devices, no card here asks a question over the wire).
- R8-05 Champions of the Perfect, Greatest Show, New Blood, Gorex, Camellia, Lim-Dûl's Vault, Blood Aspirant, Goblin Chirurgeon, Carrion Feeder (Remote by 459c3f8): ok in all six. Bespoke Battlewagon: ok | ok | ok | ok ('Bespoke Battlewagon seated', 459c3f8) | ok | n/a (no question). Wall of Blood: ok in five, Remote n/a (no question). Windswept Heath, Drag to the Roots: ok | ok | ok | n/a (no question) | ok | n/a.
- R8-06 Esper Terra, Caretaker's Talent, Hazel, Octomancer, Esika's Chariot, Tawnos, Abstruse Archaic, Gogo, Kitsa, Twinning Staff, Irenicus's Vile Duplication, Elminster's Simulacrum, Echocasting Symposium, Rally the Galadhrim, Mimic Vat, Anikthea, Electroduplicate, Devastating Onslaught, Twinflame, For the Common Good, Rootcast Apprenticeship copy mode (last five Remote by ef2bb54): ok in all six. Crystalline Resonance + Oubliette: n/a Practice/Goldfish (Oubliette needs an opponent) | ok | n/a seated (no person choice) | ok | ok.
- R8-07 Walking Ballista / Endless One (reanimate, blink), Arcbound Ravager modular, Invigorating Surge, Electrozoa, Static Prison: ok in all six. Metallic Mimic, Master Biomancer, Tromell: ok in five, Remote n/a (no question). Solstice Zealot: ok in five, Remote n/a (autopilot-only gate; the person's use is r7-09's Remote check).
- R8-08 Gisela x Temple Altisaur, Gisela x Comeuppance, Pariah under Isengard, Breya -4/-4, Umezawa's Jitte, Life of Toshiro Umezawa, Profane Command -X/-X, Wretched Confluence: ok in all six. Armix, Hezrou: ok in five; Remote runs (mx check) but no question reaches a seat (no choice).
- R8-09 Wizard / Druid / Fighter / Paladin / Barbarian / Sorcerer / Artificer Class, Coralhelm Commander, Joraga Treespeaker, Kazandu Tuskcaller; part 2 Artist's, Bandit's, Blacksmith's, Gossip's, Hunter's, Innkeeper's, Scavenger's, Stormchaser's, Alchemist's, Fortune Teller's Talent, Cool but Rude: ok in all six (opponent-only lines: Practice/Goldfish n/a, "labelled Mirror matches only"). PARTIAL cells left for round 9: Bandit's Talent ETB "unless a nonland" for a seated Pod opponent uses the existing oppDiscard sheet (not re-proven); Gossip's Talent L3 blink seated is the 'may' sheet only, not a real combat under g.ask; Fighter Class L3 lure has no person sheet (line stays neutral).
- R8-10: n/a (tool only).

## Usage (get_session at archive; Sonnet medium unless noted)
| Session | Output tokens | Cache read | Cost USD | Context |
|---|---|---|---|---|
| R8-10 (Sonnet low) | 19,670 | 4,860,628 | 1.01 | 151k |
| R8-01 | 54,796 | 16,388,096 | 2.98 | 266k |
| R8-02 (+ part 2) | 83,308 | 20,169,970 | 3.77 | 298k |
| R8-04 | 51,107 | 13,756,023 | 2.62 | 252k |
| R8-05 (+ part 2) | 92,744 | 30,865,029 | 4.96 | 303k |
| R8-06 (+ part 2) | 100,091 | 29,952,993 | 7.87 | 409k |
| R8-07 | 58,199 | 19,558,237 | 3.28 | 254k |
| R8-08 | 104,714 | 26,473,995 | 4.75 | 332k |
| R8-09 (+ part 2) | 129,406 | 46,593,488 | 8.45 | 421k |
| R8-03 (wave B, started by INT-R8) | 112,461 | 33,680,097 | 5.72 | 370k |
| Work total (10 sessions) | 806,496 | 242,298,556 | 45.41 | |
| INT-R8 (claude-opus-5-5 medium, get_session at 00:17Z) | 8,416 | 2,811,810 | 1.37 (as reported; likely partial) | 144k |
Round 7: work $36.31 (avg $3.63). Round 8: work $45.41 (avg $4.54); without the four part 2s it would have been about $33 (R8-06 and R8-09 were $3.4 and $3.2 at their first reports). Every session from 23:30Z on showed rate limit seven_day "allowed_warning".

## Recommendations for round 9
Sources: the round-8 reports' KNOWN ISSUES / REMAINING WORK, the probe slices (docs/coverage/PROBE-R8-SLICES.md) and MAIN 8's instruction to keep round 9 lean while the weekly limit is tight. Ten areas are listed; the session plan runs SIX of them and defers four.
| # | Area | Cards / subsystem | Files and sim.js regions | Why next | Round 9? |
|---|---|---|---|---|---|
| 1 | Stack part 6 | Counter weight for a battle's cast back face (R8-01: tryCounter0 judges castMv, back face mv 0); a.counter cards (Ertai, Overcharged Amalgam, Sublime Epiphany, Three Steps Ahead) are no longer offered as plain flash plays at non-counter windows since R8-03 (check: regression or intended); Insatiable Avarice draw-3-lose-3 spree mode as a player lock; Return the Favor "copy target activated/triggered ability" | tryCounter0, responseCards, r703*, copySpell (ability copy) | R8-03 + R8-01 leftovers; the responseCards change is a possible regression from this round | yes (session 1) |
| 2 | Probe part 4 (tool only) | Stack scene casts flash creatures and counter spells IN RESPONSE (Mystic Snake, Spellstutter Sprite, Three Steps Ahead, Hydroelectric Specimen, Wyll's Reversal still NOOP/SILENT although R8-03's tests prove them), Stifle / Deflecting Swat measured; regenerate docs/coverage/PROBE-ALL.md (R8-10 left it stale) | tools/engine/oracle-probe.js, docs/coverage | Probe NOOPs on fixed cards cost every stack session time | yes (session 0, Sonnet low) |
| 3 | Pod reach part 3 | Tragic Arrogance, Praetor's Grasp, Infectious Bite, Eyeblight Assassin, Tinybones Pocket Nuisance, Kroxa, Intellect Devourer; Kitesail Freebooter autopilot never aims at a non-faced seat; The Wandering Emperor held by a bystander seat (windows go to the defender only) | removalTargetsAll, pickRemovalTarget, instantWindow (bystander) | R8-02 leftovers; the slice is the largest (764 lines) | yes (session 2) |
| 4 | Permissions part 5 | Silas Renn, Gale (tc2Gale) still mark yardCastTurn; cost reducers docAurlock / offHandLess, River Kelpie and castNotFromHand still read yardCastTurn; slice: Baral's / Rishkar's Expertise, Torrential Gearhulk, Mizzix's Mastery, Invoke Calamity, Isochron Scepter | permit*, castNotFromHand, offHandLess | Finishes the one-permission-system move (R8-04 did 13 cards) | yes (session 3) |
| 5 | Counters part 3 | First the seat-vs-autopilot divergence in _paDiedT that blocks X=0 on other put-onto-battlefield paths (R8-07); then Centaur Vinecrasher, Experiment Kraj, Silkguard, The Reaper King No More, Black Sun's Zenith, Titans' Vanguard, Scrapyard Recombiner / Arcbound Whelp (Modular 2), Crucible of the Spirit Dragon / Jhoira | enterWithTriggers, _paDiedT, counters fx | R8-07 leftovers; _paDiedT is a real divergence bug | yes (session 4) |
| 6 | Damage part 4 (prevention) | Jaheira's Respite, Blessed Respite, Surge of Salvation, Courageous Resolve, Volcanic Torrent, Voracious Hydra, The Last Agni Kai, Monstrous Onslaught, Heart-Piercer Manticore; Profane Command fear mode; Wretched Confluence draw mode always targets the caster | shieldPlayer0, r808Ord, preventAll | R8-08 leftovers (its slice was untouched) | yes (session 5) |
| 7 | Costs part 3 | March of Swirling Mist (exile blue cards, X), My Precious (Equip with life), Plumb the Forbidden, Blood Aspirant "can't block", g._casting left set after a failed cast (pre-existing bug), autopilot use of Lim-Dûl's Vault life / Battlewagon abilities | r705Costs, castCard0 failure path | R8-05 leftovers; g._casting is a real bug | defer (or fold g._casting into session 3) |
| 8 | Copy part 3 | Echocasting Symposium's Paradigm (recast each first main phase), Season of Weaving modes, Elminster's "up to one" decline for a person | copyToken, Paradigm | R8-06 leftovers | defer |
| 9 | Classes leftovers | Bandit's Talent seated Pod "unless a nonland" choice, Gossip's Talent L3 seated blink in a real combat, Fighter Class L3 lure person sheet, Sorcerer Class creature mana tapping would-be attackers | Class parse, kwWalk, manaUnits | R8-09 partial cells | defer |
| 10 | Battles part 3 | Nothing open beyond the counter weight (area 1); battles slice is 8 lines | | Battles are done | drop |
Not in parallel: 1 and 3 both sit near tryCounter/instantWindow: 1 owns tryCounter0/responseCards, 3 owns removal + instantWindow (bystander). 5 owns enterWithTriggers / counters fx. sagaChapter1 became a shared hot spot this round (three branches added lines at its top): any area adding a Saga chapter line names it.

### Session plan for round 9 (lean: six sessions, weekly limit)
- Wave 0: area 2 (probe), Sonnet low, tool only, ~$1.
- Wave A in parallel from the live version: areas 1, 3, 4, 5, 6: five Sonnet medium sessions, about ten cards each, NO part 2s (report early instead).
- Compile: one Opus medium session (or MAIN merges directly if only five branches arrive).
- Expected cost at round-8 first-report rates ($2.6-5.7): about $20-25 for work, against $45 this round.
- Better still: skip the wave-0 session and let the compile session regenerate the probe slices on its final branch (the tool is ready), so every next-round brief carries its slice from the start (see process change a).

### Process changes learned while merging (round 8)
(a) Probe slices arrived AFTER three wave-A sessions had reported (R8-02, R8-05 at 23:16-23:17Z; slices sent 23:10Z but sessions working from minute 0 never re-read). Wave 0 running in parallel with wave A does not work for ~17-minute sessions. Next round: the compile session runs `node tools/engine/probe-slices.js` on its final branch and puts the slices in its recommendations; MAIN pastes each slice into the brief. No wave-0 session needed for slicing.
(b) Part 2s handed out by the compile session doubled the cost of the sessions that took them (R8-06 $3.4 -> $7.9, R8-09 $3.2 -> $8.5) and pushed the round to $45 while the weekly limit was near. Rule: the compile session does not assign new scope; leftovers go to the next round's areas.
(c) Matrix gaps again in five of ten reports (R8-01, R8-02, R8-03, R8-05, R8-06), almost all Remote cells ("same sheet", "covered by another card's case"); two sessions flagged their own. Each fix was a test-only 5-10 minute commit. Suggest a small tool (tests/lib or tools/matrix-check.js) that lists, per card in a test file, which of the six mode labels have a check, so a session sees its gaps before reporting.
(d) Two conflicts, both independent additions on adjacent lines: sagaChapter1 (R8-05 / R8-08, with R8-06 further down) and the analyze line list (R8-09 Sorcerer Class / R8-04 Indomitable). Add sagaChapter1 to the named hot spots.
(e) A wave-B session can start in under a minute from a parent's report (R8-03 started 23:24Z, 7 minutes after R8-02's report only because the compile session was reading five reports at once). Keep the brief pre-written with a placeholder for the parent's head (done this round).
(f) Fingerprint by union worked again: vs v334 the combined lines are exactly pod 6, match 0 0, match 8, gf zul-ashur = R8-03 + R8-04 + R8-07.
(g) A probe verdict can lag a real fix (R8-03's flash counters): when a fix is proven by tests and the probe still says NOOP, record it as a probe item, not a card gap.
(h) Timing: roster 22:59Z; R8-10 23:08Z; wave A reports 23:16-23:36Z; R8-03 23:24Z-00:11Z; all merged by 00:16Z (about 77 minutes).

## Final state (00:27Z)
- claude/merge-r8 @ 8f4f151 (+ this section): live v335 (ebf91aab) + all ten round-8 branches at their reported heads and gap fixes / part 2s (R8-10 9391d6d + 9280c7f; R8-02 dc547b5 + 8737964 + aa1dbd7; R8-09 d32d4b4 + 657bf33; R8-05 6f4c214 + 0667b6f + 459c3f8; R8-01 ab707f2 + 318079a; R8-06 2cf9852 + feaa35f + ef2bb54; R8-08 df523ca; R8-04 a303fd4; R8-07 033fec5; R8-03 ba06f51 + d6d6d4e) + tests/README.md rows r8-01..r8-10 and r8-09b + this note. GitHub on 8f4f151: engine + shards 1-4, plan, windows success (00:26Z).
- Local on the same code: every-default-sweep bad 0 (3228 turns, 10846 questions); fingerprint e4f67b320d7817384197be0b0152766a (vs v334 91ebed6c: pod 6, match 0 0, match 8, gf zul-ashur = union of R8-03, R8-04, R8-07). v335 changed no fingerprint line. fastest.json untouched by everyone (fastest-duel 10/10 every batch).
- Two conflicts (sagaChapter1; analyze), both independent adjacent additions, kept both. Hand-checked: beginTurn0 (R8-06, R8-09), castCard0 (R8-04, R8-05, R8-06), sagaChapter1 (R8-05, R8-06, R8-08), tryCounter0 (R8-02, R8-03).
- Partial areas: R8-03 (battleCast counter weight and Return the Favor ability copy not done); R8-09 three partial cells (Bandit's Pod seated choice, Gossip's L3 seated combat, Fighter L3 lure sheet). All in the round-9 table.
- All ten work sessions archived. No PR, no merge into the default branch.
