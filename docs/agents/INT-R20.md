# INT-R20: round-20 integration (compile and test)

Role: TASK session, integration for round 20 (INT-R20), Opus medium. Session session_01K5kL4Z3g73dxTVrvo6Hsdx. Reports to MAIN 12 (session_01K5kL4XULdVJMmvGMB2sFD5).
Branch: `claude/merge-r20`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 669b97cb (Version 383).
Plan: INT-R19's recommendations, full size (the owner: spend limits never stop work): wave A R20-01, 02, 03, 04, 05, 09; wave B R20-06. Briefs: docs/agents/R20-BRIEFS.md.

## MDMP (abbreviated)
- Mission: INT-R20 runs round 20 from v383 and delivers one green branch, claude/merge-r20, to MAIN 12, closing round 19's named leftovers (modal part 3, adventure / omen halves, question-blind Remote n/a, autopilot scavenge + thresholds) and the next Star Trek groups (tokens + mana / cost, R19-01 stretch, the "other" group).
- COAs: A six disjoint owned areas in parallel + R20-06 after R20-03 / R20-05 (INT-R19's plan); B three sessions with two areas each (fewer start-ups, slower, bigger diffs to review); C Star Trek only (leaves modal / adventure / tools another round). Chosen A: disjoint hot-spot owners cost zero conflicts in rounds 18 and 19, and spend is not a constraint.
- Wargame: three Star Trek blocks (01, 02, 04) near the same ETB / dies matchers (own blocks, unowned matchers named); R20-03 edits CAST_LOCK / lockAbilityFx that 02 pushes into; R20-05 changes advFace, which the sweep / fingerprint will show for any built-in deck with an Adventure card; R20-01 may touch effectiveCost (unowned: named lines checked by hand); PRE-W1 precon blocks owned by no one. Regression files: r19-01..05, r18-01/02/06, r17-03/05, r16-05, r15-08.
- Merge order: report order for own-block-only branches (01, 02, 04, 09); 03 and 05 checked by hand; R20-06 from merge-r20 after 03 and 05.

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R20-01 | session_01K5kL4W6AbvfDe2K5pcdhSt | claude/r20-01-trk-tokens | Star Trek tokens + mana / cost | Verified dbdda463, archived |
| R20-02 | session_01K5kL4XVJASwFcEb4faZK2h | claude/r20-02-trk-stretch | Star Trek R19-01 stretch | Verified 1eef215b + 898c4678, archived |
| R20-03 | session_01K5kL4ZeuBUJzHFpwxM9qB8 | claude/r20-03-modal3 | modal part 3 | Verified 7d949af, archived |
| R20-04 | session_01K5kL4XZtzUDVpuXEwH1gnY | claude/r20-04-trk-other | Star Trek other group | Partial (size): verified 010d9357, archived |
| R20-05 | session_01K5kL4XNDGfyVXJfS3Hru5p | claude/r20-05-adventure | adventure / omen halves | Verified d99ba02b + c49c691a, archived |
| R20-09 | session_01K5kL4WV5W5qu7kSyGEe9Fc | claude/r20-09-matrix-qa | matrix-check question-aware | Verified 0010fb16, archived |
| R20-10 | session_01K5kL4VA6xNC4S1wM7YWTV5 | claude/r20-10-remote-qna | five QNA Remote cells (tests only) | Verified d606bf2e + 0c96725c, archived |
| R20-06 | session_01K5kL4ZWvhz9zWHhfd22VPG | claude/r20-06-auto | autopilot scavenge + thresholds (wave B) | Verified 300555f, archived |

## Test status
- 16:57Z v383 baseline (worktree 669b97cb): sweep, fingerprint and probe 'before' (--all-cards, 4 shards) started.
- 16:59Z six wave-A sessions started (Sonnet medium) from claude/merge-r20 @ 1c939490.
- 17:01Z v383 baseline: fingerprint d26ea4c2 (= v381/v379); sweep bad 0, 3213 turns, 10736 questions, every kind = v381. Sent to all six. Probe 'before' running.
- 17:02Z probe "before" (worktree 669b97cb, --all-cards, 4 shards): 10445 cards, 7901 open lines on 5890 cards (IGNORED 1740, PARTIAL 764, NOOP 210, SILENT 333, WAIT 3863; v381+R19: 7922 / 5907, precon wave 1 between).
- 17:13Z R20-01 Complete dbdda463 (engine green): The Duras Sisters, Spot, Worf (fx r2001Worf), Locutus of Borg, Antagonist Incorporator (granted combat-damage trigger, payThen 'protect'), Cloak and Phaser, Red Alert!, Own the Day (a.r2001Less read in effectiveCost0: generic only, never below 0). Unowned line named: effectiveCost0 one line after a.dynReduce. No export, no decide kind, no list push (no targets). No docs/agents/R20-01.md (report carries it). Merged as b2a39719, clean; r20-01 88, r19-01/02/04, r18-02 pass; matrix-check --strict 8 cards 0 gaps 0 warnings.
- 17:18Z batch 1 (worktree b2a39719): sweep bad 0, 3213 / 10736 every kind = baseline; fingerprint d26ea4c2 byte-identical (= R20-01's report: 0 lines).
- 17:21Z GitHub engine green on b2a39719 (v383 + R20-01, all 4 shards). R20-01 archived.
- 17:17Z R20-04 Partial (size) 010d9357 (engine green): Rules of Acquisition (mode, permanent, opponent at cast; 608.2b), Seven of Nine Unassimilated, Captain Jonathan Archer, Picard Leading by Example (targets at activation), Glory to the Empire!, Rok-Tahk, Moopsy. Shared one-line touches named: fxValue, CAST_LOCK push, applyEffects 'R2004OPPS', p.r2004Base in baseSets / setDeltaLegacy / setActive, bfInfo creatureGG, manaUnits (1 block), actOnlyWhy, abilityGate; decide.js 3 TARGET_WORDS + 2 fxLabel. Merged as a clean auto-merge; 14 files (r20-01/04, r19-01..05, r18-01/02/06, r17-03/05, r16-05, r15-08) pass; matrix-check --strict r20-01 8 / r20-04 7 cards 0 gaps 0 warnings.
- 17:24Z batch 2 (worktree = v383 + R20-01 + R20-04): sweep bad 0, 3213 / 10736 every kind = baseline; fingerprint d26ea4c2 byte-identical (= union of reported lines: 0).
- 17:19Z R20-09 Complete 0010fb16 (engine green; tools only): matrix-check --strict warns QNA when a card's Remote cells are all n/a while another of its checks shows a seated question kind (pay / resolve / counter / tax / ok / done / protect / priority not counted). Merged out of order (tools only), clean; r20-09 9, r17-04 pass. Re-run over r15..r20 card files: 5 real gaps, as R20-09 reported: r18-02 U.S.S. Stargazer (target), r18-03 Tezzeret's Gambit (target), r18-06 Sequence Engine (target), r19-04 Heart-Piercer Manticore (sacrifice), Faithless Looting (discard). r17-04's 2 warnings are its own synthetic fixtures (it tests matrix-check).
- 17:24Z R20-10 started (Sonnet medium, tests only) for the five cells (their owners are archived; tests-only, disjoint from every area).
- 17:25Z MAIN 12 relayed the owner's process change ("Cut the extra layer", PR #448): INT-R20 adds the round's What's new entry (whatsnew.json, v = live + 1 then) in its last batch, opens the round's draft PR (claude/merge-r20 -> claude/visual-goldfish-calculator-1ztks5) itself and reports its number; if live moves after the last green run, merge live and wait for "engine" again. Docs-only pushes (PROJECT_STATE.md, MAIN_HANDOFF.md, docs/agents/**) skip the shards once #448 is on this branch.
- 17:31Z GitHub engine green on b6883b14 (v383 + R20-01 + R20-04, all 4 shards). R20-04 archived.
- 17:28Z R20-05 Complete d99ba02b (engine green): advFace reads Omen halves (shuffled into the owner's library on resolution, graveyard when countered); land-card Adventures get a.advHalf (the land waits in exile, played by landStep); Midgar keeps its CT49 a.adventure path; own block r2005Line (Jidoor // Overture millTarget half; Zanarkand // Lasting Fayth makes ONE Hero with counters = lands, was ten tokens); fx r2005Hero; advBest casts an Omen half only when the creature cannot be paid yet. Cards: Flush Out, Coil and Catch, Claim Territory, Dynamic Soar, Overture, Faith & Grief, Mage Siege, Lasting Fayth. Hela // Dark Tutor left. Merged (auto-merge in sim.js); 19 files (r20-01/04/05/09, t143-f, r5-02, r6-04, r7-04, r19-01..05, r18-01/06, r17-03/05, r16-05, r15-08) pass. matrix-check --strict: 8 cards 0 gaps, 1 QNA warning (Overture, 'player': R20-05 ran before R20-09 merged): tests-only follow-up sent to R20-05.
- 17:33Z batch 3 (worktree = v383 + R20-01/04/09/05): sweep bad 0, 3213 / 10736 every kind = baseline; fingerprint d26ea4c2 byte-identical (= union of reported lines: 0).
- 17:31Z R20-03 Complete 7d949af (engine green): Captain James T. Kirk (modal trigger, pickIf noHand = one or more with an empty hand, chosen as it goes on the stack; fx r2003Loot), Collective Effort (escalate tap cost: modes capped by untapped creatures, Cancel taps nothing; mode 3 r2003Each target player via SELF_LOCK), Cryptic Command / Archmage's Charm counter modes in the modal list (r608Dead drops them with no spell on the stack; Archmage steal mv<=1), Flourishing Strike flier:true, "up to one/two target ... from your graveyard" triggers lockCast (Scholar of the Ages, Spawnbed Protector; Witch of the Moors, Grave Venerations, Cormela flagged without tests); gyTarget no longer picks one card twice. Unowned lines named: normText, fxValue (2), r608NoTarget (2), stealOk, gyTarget / gyReturn fallback, parseEffects burnCreature (flier). decide.js r2003Tap + player-sheet text. rules-batch74 line 30 now ok. Sweep target 562 -> 565 (+3, reported). Merged first of the pair (hot-spot owner): adjacent-line conflicts only (decide.js TARGET_WORDS vs R20-04; sim.js fx cases vs R20-05's r2005Hero), both kept.
- 17:29Z R20-02 Complete 1eef215b (engine green): Test of Courage / Test of Loyalty mode 1 (any graveyard, locked at cast), Tea, Earl Grey, Hot (modal sacrifice ability), Dahar Master (reflexive 603.12), Temporal Tribulation, Ghost of Illyria (flickerOne atEnd), Dr. McCoy's replacement (regenerates() hook). Bashir and Sins of the Father III are not in the card data. Unowned lines named: regenerates() +1, r608Dead +1, fxValue +3, autopilot cast gate +1, ABIL_CANCEL +'player'. Merged after R20-03: adjacent-line conflicts only (R20-01 block / call line), both kept. 25 files (r20-01..05/09, rules-batch74, abilities-menu, abilities-read, cancel-cast, ability-targets, t143-f, r5-02, r19-01..05, r18-01/02/06, r17-03/05, r16-05, r15-08) pass. matrix-check --strict: r20-01/03/04 0 warnings; r20-02 1 QNA (Tea: mode question on a 1v1 remote) and r20-05 1 QNA (Overture): tests-only follow-ups sent.
- 17:38Z batch 4 (worktree = v383 + R20-01/04/09/05/03/02): sweep bad 0, 3213 turns, 10739 questions: target 562 -> 565, every other kind = baseline (= R20-03's reported +3); fingerprint d26ea4c2 byte-identical (= union of reported lines: 0).
- 17:40Z GitHub engine green on d3dcc164 (v383 + R20-01/04/09/05, all 4 shards). R20-09 archived; R20-05 kept for its QNA follow-up.
- 17:41Z R20-06 (wave B) started (Sonnet medium) from 03e18cf9 (R20-03 and R20-05 merged), with the batch-4 baseline.
- 17:36Z R20-05 follow-up c49c691a (engine green; tests only): Overture asks 'player' only in a Pod, so its Remote rows are Pod s0 / s1 checks (three legal opponents). Merged; matrix-check --strict r20-05 8 cards 0 warnings.
- 17:38Z R20-10 Complete d606bf2e (engine green; tests only): seat 0 / seat 1 Remote checks for U.S.S. Stargazer, Tezzeret's Gambit, Sequence Engine, Heart-Piercer Manticore, Faithless Looting. Merged; r18-02/03/06, r19-04 pass, matrix-check --strict 0 warnings each. Engine bug found and gated (R20_STRICT, labels 'Sequence Engine [Remote s0/s1] R20_STRICT oracle ...'): the parsed ability exiles a creature on the battlefield, makes no Fractal and puts X counters on the Engine (Oracle: creature CARD with MV X from a graveyard, Fractal with X counters). Reproduced by INT-R20 (R20_STRICT=1 r18-06: 2 failed). The parse is unowned (R18-06 archived): fix assigned to R20-10 as a new report; the gate must be gone before the round's PR.
- 17:50Z GitHub engine green on 03e18cf9 (v383 + R20-01/04/09/05/03/02, all 4 shards). R20-03 archived (R20-02 kept for its Tea follow-up). Pushing batch 5 (R20-05 follow-up + R20-10, tests only: sweep / fingerprint keep batch 4's).
- 17:42Z R20-02 follow-up 898c4678 (engine green; tests only): Tea, Earl Grey, Hot Remote s0 / s1 ('0:mode' / '1:mode'). Merged; r20-02 98 pass, matrix-check --strict 7 cards 0 warnings. R20-10's 83c8ee05 is only a merge of merge-r20 into its branch (no new test change): not merged separately; R20-10 is now on the Sequence Engine fix.
- 17:58Z GitHub engine green on 6ee5935e (batch 5: + R20-05 follow-up + R20-10 tests, all 4 shards). R20-05 archived. Pushing batch 6 (R20-02 Tea follow-up, tests only).
- 18:05Z GitHub engine green on cab36019 (batch 6: + R20-02 Tea follow-up, all 4 shards). R20-02 archived.
- 17:59Z R20-10 part 2 Complete 0c96725c (engine green): Sequence Engine per Oracle: own block r2010Line + fx r2010Seq ({X},{T}, sorcery; target creature CARD with MV exactly X in any graveyard, picked as the ability goes on the stack, Cancel backs out; 608.2b re-check; the Fractal gets X counters). CAST_LOCK push line in its own block; unowned lines named: xAutoCap (xAuto 'seq' + helper seqBest), abilityGate (r2010Seq). The r18-06 R20_STRICT gate is gone (no R20_STRICT left in tests/). Merged clean; 13 files (r20-01..05/10, r18-02/03/06, r19-04, abilities-menu, ability-targets, cancel-cast) pass; matrix-check --strict r20-10 1 card, r18-06 8 cards, 0 warnings. Known issue: a seated person may pick an X with no card of that MV (the ability then does nothing; by 601.2c the activation should be illegal and rewind).
- 18:06Z batch 7 (worktree = batch 6 + R20-10 part 2): sweep = batch 4 (bad 0, 3213 / 10739, target 565); fingerprint d26ea4c2 byte-identical (= R20-10's report: 0 lines; no fixture deck holds Sequence Engine).
- 18:13Z GitHub engine green on 435a21f2 (batch 7: + R20-10 Sequence Engine, all 4 shards). R20-10 archived.
- 18:00Z R20-06 Complete 300555f (engine green; base 03e18cf9): autopilot scavenges (702.97a: sorcery speed, spare mana only, power >= 2, own creature, attacker first); scavenge power read in the graveyard incl. CDAs (r2006YardPower: Boneyard Mycodrax, Dodgy Jalopy via a new cda line + countKind/countWhat 'creMv'); R19-05 thresholds measured on tests/fixtures/r20-06-trek-deck.json (400 paired seeds): Gaseous hand 3 -> 5, Subspace 8 kept, Picard unchanged, Scott mv floor 4 -> 1 (R1905_DEF / R1905_T, g.opts.r1905 for tests). Unowned lines named: countKind / countWhat. Merged (auto-merge in sim.js); 24 files pass; matrix-check --strict r20-01..06 and r20-10: 0 gaps 0 warnings.
- 18:15Z final engine (worktree = all areas, before the live merge): sweep = batch 4 (bad 0, 3213 turns, 10739 questions; target 562 -> 565 = R20-03's +3, every other kind = v383); fingerprint d26ea4c2 byte-identical to v383 (union of reported lines: 0; no fixture deck holds a scavenge or Star Trek card).
- 18:15Z live moved to Version 386 (policy lab UI, battle.js, the workflow change #448, CLAUDE.md; no sim.js / decide.js): merged into claude/merge-r20 clean; sweep / fingerprint unaffected (neither reads app.js / battle.js).
- 18:25Z probe like with like (oracle-probe.js unchanged; before worktree 669b97cb, after worktree = all areas; --all-cards 4 shards): 10445 cards both; open lines 7901 -> 7884, open cards 5890 -> 5880; IGNORED 1740 -> 1723, PARTIAL 764 -> 752, NOOP 210 -> 213, SILENT 333 -> 331, WAIT 3863 -> 3872. 15 cards better: Antagonist Incorporator, Locutus of Borg, Spot, The Duras Sisters, Worf (R20-01); Dahar Master, Tea, Earl Grey, Hot, Temporal Tribulation (R20-02); Captain James T. Kirk (R20-03); Captain Jonathan Archer, Glory to the Empire!, Picard Leading by Example, Rok-Tahk, Rules of Acquisition (R20-04); Dodgy Jalopy (R20-06). 1 worse: Sequence Engine ('NOOP(blind): the probe snapshot cannot see counters' on the new r2010Seq; before it was a false 'ok' on the wrong parse): a probe item, not a card gap (INT-R8 rule), its tests prove it.
- 18:26Z tests/README.md rows r20-01..06/09/10; What's new v387 (live 386 + 1); UI tutorial + whatsnew-cards pass. tests/timings.json refreshed from run 47551440825 (batch 7): shards 1606 / 1611 / 1607 / 1609 s (177-181 files each).

## Merged
| Branch | Commit(s) | Own tests | Notes |
|---|---|---|---|
| claude/r20-01-trk-tokens | dbdda463 | r20-01 88 | own block; effectiveCost0 one line |
| claude/r20-04-trk-other | 010d9357 | r20-04 99 | own block; one-line touches named (fxValue, CAST_LOCK push, baseSets / setDeltaLegacy / setActive, manaUnits, actOnlyWhy, abilityGate); decide.js 3 + 2 |
| claude/r20-09-matrix-qa | 0010fb16 | r20-09 9 | tools only (QNA), merged out of order |
| claude/r20-05-adventure | d99ba02b, c49c691a | r20-05 95 | advFace / castAdventure0 / advBest; follow-up tests only |
| claude/r20-03-modal3 | 7d949af | r20-03 127 | hot-spot owner; adjacent-line conflicts only (both kept) |
| claude/r20-02-trk-stretch | 1eef215b, 898c4678 | r20-02 98 | own block; adjacent-line conflicts with R20-01 only; ABIL_CANCEL +'player'; follow-up tests only |
| claude/r20-10-remote-qna | d606bf2e, 0c96725c | r20-10 16 + r18-02/03/06, r19-04 | five QNA Remote cells; Sequence Engine per Oracle (own block) |
| claude/r20-06-auto | 300555f | r20-06 98 (~13 s) | autopilot scavenge; thresholds measured; r19-05 one line |
No R20_STRICT gate reached the branch (the one gate, Sequence Engine, was fixed and dropped in R20-10 part 2).

## Card matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote); every ok cell names a check (VERBOSE=1); matrix-check --strict (with QNA) 0 gaps 0 warnings on r20-01..06, r20-10, r18-02/03/06, r19-04, re-run by INT-R20 on the merge
- R20-01 The Duras Sisters, Spot, Worf, Locutus of Borg, Red Alert!, Own the Day: ok in five, Remote n/a (no question; state-only check on both devices). Cloak and Phaser ('discard'), Antagonist Incorporator ('protect'): ok in all six.
- R20-02 Test of Courage, Test of Loyalty, Tea, Earl Grey, Hot, Dahar Master, Temporal Tribulation, Ghost of Illyria, Dr. McCoy (replacement): ok in all six (Cancel n/a on triggers, with reason).
- R20-03 Captain James T. Kirk, Collective Effort, Cryptic Command, Archmage's Charm, Flourishing Strike, Scholar of the Ages, Spawnbed Protector: ok in all six.
- R20-04 Rules of Acquisition, Seven of Nine, Captain Jonathan Archer, Picard Leading by Example: ok in all six. Glory to the Empire!, Rok-Tahk, Moopsy: ok in five, Remote n/a (no question).
- R20-05 Flush Out, Coil and Catch, Claim Territory, Dynamic Soar, Overture (Pod s0 / s1 'player'), Faith & Grief, Mage Siege, Lasting Fayth: ok in all six.
- R20-06 Bannerhide Krushok, Boneyard Mycodrax, Dodgy Jalopy: ok in all six. Gaseous / Subspace Anomaly, Picard, Scott: ok in all six (Remote = equal state on the autopilot path).
- R20-10 Sequence Engine: ok in all six; U.S.S. Stargazer, Tezzeret's Gambit, Heart-Piercer Manticore, Faithless Looting: Remote now ok (s0 / s1).

## Usage (get_session; Sonnet medium)
| Session | Output tokens | Cost USD |
|---|---|---|
| R20-01 | 51,978 | 2.82 |
| R20-02 (2 reports) | 114,561 | 5.46 |
| R20-03 | 103,060 | 5.71 |
| R20-04 | 96,241 | 4.34 |
| R20-05 (2 reports) | 65,076 | 3.07 |
| R20-06 | 46,042 | 2.15 |
| R20-09 | 16,858 | 0.95 |
| R20-10 (2 reports) | 60,661 | 3.04 |
| Work total (8 sessions) | 554,477 | 27.54 |
| INT-R20 (Opus medium, at 18:20Z) | ~56,000 | ~6.6 |
Round 19: work $26.20 (5 sessions, ~2 h lost to a limit stop). Round 20: work $27.54 (8 sessions, avg $3.44), wall time 16:57Z -> about 18:40Z, no limit stop.

## RECOMMENDATIONS FOR THE NEXT ROUND (round 21): the round-20 after-action review
### Planned vs happened
- Planned: six wave-A areas (R20-01 tokens + cost, R20-02 R19-01 stretch, R20-03 modal part 3, R20-04 Star Trek other, R20-05 adventure / omen halves, R20-09 matrix-check QNA) and R20-06 in wave B. Happened: all seven merged, plus R20-10 (unplanned, tests only, then the Sequence Engine fix). 6 Complete, R20-04 Partial (size). 47 cards taught, re-timed or re-proven; 8 Remote cells corrected. Sweep changed only by R20-03's reported +3 target questions; fingerprint byte-identical throughout; probe 15 better / 1 probe-blind.
- What worked: R20-09 (tools) merged first out of order, so every later branch was judged with QNA: it caught 7 wrong Remote n/a cells (5 old, Tea, Overture) and, through R20-10's new checks, a real engine bug (Sequence Engine) that the probe called 'ok'. Starting R20-06 the moment R20-03 + R20-05 merged overlapped wave B with the follow-ups. Merging in report order with only adjacent-line conflicts (three Star Trek blocks inserted at the same anchor) cost a few minutes. Keeping note lines local during "engine" runs never cancelled a code run.
- What went wrong: (1) Three Star Trek blocks (R20-01/02/04) were all inserted at the same anchor (before the FAM-3 comment / after fam3Line's call): two conflict resolutions. (2) Two work sessions ran matrix-check before R20-09 merged and reported 0 warnings that QNA then failed: follow-ups cost two extra reports. (3) R20-02 and R20-04 briefs listed cards that are not in the card data (Julian Bashir, Sins of the Father III). (4) Live moved three versions mid-round (policy lab), so the last batch carries a live merge.

### Plain count left (known issues after round 20)
- Star Trek: tokens / mana leftovers (Gwyndala, Photosynthetic Physician, Ambulatory Reactor, Astute Terraformer, Culber and Stamets, Guidance Failure, Hugh, Kai Winn, Scotty, Starfleet Academy, Starfleet Spanner Jockey); "other" leftovers (Georgiou 0-life, Kobayashi Maru Scenario, Fleet Captain Pike, Lwaxana Troi, Boarding Action, Transporter Malfunction, Pattern Buffer Preservation); Seven of Nine's dilemma; Bashir / Sins of the Father III not in the data; Spot's sacrifice-Food ability and Locutus's lifelink unexercised.
- Modal: Cryptic Command as a held-back counter (tryCounter0) plays only the counter mode; Witch of the Moors / Grave Venerations / Cormela flagged lockCast without card tests; "at random" modes; one more "choose one or more" spell.
- X costs: a seated person may pick an X with no legal target (Sequence Engine; the X sheet is shared): 601.2c says the activation is illegal and rewinds.
- Adventure: Hela // Dark Tutor (Vengeance half, graveyard only) unread; Midgar on its older path.
- Autopilot: Moopsy's reach never used (no block-time ability hook); Scott fired 0 times in 400 fixture games (floor rests on directed scenes).
- Probe: NOOP(blind) on counters (Sequence Engine) and timing work stays mostly invisible (area 8).

| # | Area | Cards / subsystem | Files and regions | Why next | Wave |
|---|---|---|---|---|---|
| 1 | Star Trek: tokens + mana leftovers | ~7 of the 11 named above | own block `// R21-01` | named leftovers of R20-01 | A |
| 2 | Star Trek: "other" leftovers | Georgiou, Kobayashi Maru, Pike, Lwaxana, Boarding Action, Transporter Malfunction, Pattern Buffer Preservation | own block `// R21-02` | named leftovers of R20-04 | A |
| 3 | X-cost legality | an X with no legal target is not offered / rewinds (601.2c) for abilities and spells with "mana value X" targets; Sequence Engine, Mirror March-style X targets | the shared 'x' sheet, xAutoCap (owner) | a rules error a person can make today | A |
| 4 | Modal part 4 | Cryptic Command's second mode on the held-back counter path (tryCounter0), card tests for Witch of the Moors / Grave Venerations / Cormela, one "choose one or more" spell | tryCounter0, the 'modal' case (owner) | R20-03's named leftovers | A |
| 5 | Adventure part 2 | Hela // Dark Tutor (graveyard-only half), Midgar on the advHalf path | adventure parse block (owner) | R20-05's named leftovers | A |
| 6 | Block-time abilities | autopilot activates a block-relevant ability (Moopsy's reach) before blocks; one hook in the declare-blockers step | autopilot block pass (owner) | person-only today | A (small) |
| 7 | Dilemma mechanic | "whenever you face a dilemma" (~6 cards, Seven of Nine) | new block | Star Trek mechanic with no engine support | on the owner's word (check the set rules first) |
| 8 | Probe part 10 | "when asked" snap + counter visibility so timing / counter work shows | oracle-probe.js | Sequence Engine shows NOOP(blind); R20-03's timing work invisible | optional, owner's word |
| 9 | Data: missing Star Trek cards | import Julian Bashir, Sins of the Father III (check the set: Scryfall lists them?) | data/sets (tools/preview-set.js / fetch-sets.js) | briefed cards were not in the data | A (tools/data only) |
| 10 | Test infra (MAIN) | tests/timings.json refreshed with this merge (1606-1611 s); check after round 21 | tests/timings.json | shard balance | MAIN, with the merge |
Hot-spot owners for round 21: area 3 owns the 'x' sheet and xAutoCap; area 4 owns lockTargets / CAST_LOCK / lockAbilityFx and the 'modal' case and tryCounter0; area 5 owns the adventure parse block and advWhy; area 6 owns the autopilot block pass; areas 1 and 2 own only their blocks and must use DIFFERENT anchors (see (a) below).

### Session plan for round 21
- 6 Sonnet medium sessions in wave A (areas 1, 2, 3, 4, 5, 6) and area 9 as a small tools/data session (Sonnet medium, or Haiku low if it is only the import script); one Opus medium compile session. Expect about $25-30 at round-20 rates (~$3.50 per area). Areas 1 and 2 are both Star Trek blocks: different anchors, no edits to each other's blocks. Area 3 merges before area 4 if both touch the X / target sheets (check by hand).

### Process changes learned while merging (round 20)
(a) Briefs name a distinct insertion anchor for each own block and its call line (e.g. "after r2004Line's call" for one, "after r2010Line's call" for another), so parallel Star Trek areas do not all insert at the same line.
(b) A tools change that tightens a check (like QNA) is merged and announced to every running session at once with "merge it before you report"; a session that reported 0 warnings before it merged reruns matrix-check on the merge (the compile session does this at merge and sends the gaps back).
(c) Briefs list only cards that tools/engine/card-verdicts.js finds in the data; a card not found goes to a data area (area 9), not a card area.
(d) A tests-only session that finds an engine bug in an unowned area can take the fix as a new report on the same branch (R20-10), instead of a new session: it already has the failing check.
(e) The compile session opens the round's draft PR itself and adds the What's new entry (MAIN 12 / owner, 2026-12-05 "Cut the extra layer"); live may move during the round: merge it into the last batch and wait for "engine" again before reporting.

## Final state
- claude/merge-r20: Version 383 (669b97cb) + R20-01 dbdda463, R20-04 010d9357, R20-09 0010fb16, R20-05 d99ba02b / c49c691a, R20-03 7d949af, R20-02 1eef215b / 898c4678, R20-10 d606bf2e / 0c96725c, R20-06 300555f + live Version 386 + tests/README.md rows r20-01..06/09/10 + What's new v387 + tests/timings.json refresh + docs/agents/R20-BRIEFS.md + this note.
- Every work session archived once its combined run was green (unpushed_work false); R20-06 is archived once "engine" is green on the final head. The round's draft PR is opened by INT-R20 (MAIN 12's process change); no merge into the default branch.
- 18:45Z GitHub engine green on cc5c4dc8 (final: all areas + live v386 + README / What's new / timings, all 4 shards). Live still Version 386. R20-06 archived. Draft PR #453 (claude/merge-r20 -> claude/visual-goldfish-calculator-1ztks5) opened by INT-R20; TASK report sent to MAIN 12.
