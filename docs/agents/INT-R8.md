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
| R8-03 | session_01K5kL4XSbhnb7QmUSkRdGS6 | claude/r8-03-stack5 (from claude/r8-02-podreach dc547b5) | stack part 5 (wave B) | started 23:24Z (+ battleCast counter weight from R8-01 known issue); Partial 23:58Z ba06f51 (CI green; battleCast weight and Return the Favor ability copy not done), merged 00:01Z; gaps sent 00:05Z (Remote: Stroke of Genius, Deep Analysis, Spellstutter, Hope-Ender; Coatl line still 'neutral') |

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
