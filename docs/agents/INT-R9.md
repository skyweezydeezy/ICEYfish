# INT-R9: round-9 integration (compile and test)

Role: TASK session, integration for round 9 (INT-R9). Reports to MAIN 8 (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium. Branch: `claude/merge-r9`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ c18f8819 (Version 336).
Plan: docs/agents/INT-R8.md "Recommendations for round 9" (areas 1-6, lean six-session plan, process changes a-h).
Owner: "Go now on round 9". Weekly usage limit near: lean round, no part 2s, no new scope; leftovers go to round 10.

## Job
Merge the round-9 branches (`claude/r9-NN-<area>`, from v336; tests `tests/engine/r9-NN.test.js`; notes `docs/agents/r9-NN.md`) at their REPORTED commits
in dependency order (R9-01 before R9-03: both near tryCounter/instantWindow). Per batch: each merged branch's test file + neighbours;
`node tests/run.js fastest-duel`; `node tools/every-default-sweep.js` (bad 0); `node tools/autopilot-fingerprint.js /home/user/iceyfish <out> --olog`
diffed per line vs the union of reported lines; GitHub "engine" on the pushed head (no push while a run for the branch is still running).
Every ok matrix cell names its test; gaps go back (test-only). Reds go back to their owner. INT-R9 writes the tests/README.md rows.
Merge live in whenever a new Version goes live. A work session is archived only after the combined run on its branch is green.
At the end: `node tools/engine/probe-slices.js` on the final branch for round 10's briefs. One branch to MAIN; no PR, no merge into the default branch.

## Roster
All six started by MAIN 8 from v336. No wave B.
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R9-02 | session_01K5kL4X39o9mauUa35VqTdF | claude/r9-02-probe | probe part 4 (tool only, Sonnet low) | Complete 01:27Z 05cc64c (CI green); merged 01:30Z; archived after f50c623 green |
| R9-01 | session_01K5kL4ZUphLknTWcAT35fCH | claude/r9-01-stack6 | stack part 6 (+ responseCards possible regression); merge before R9-03 | Complete 01:26Z b645f1e8 (CI green); merged 01:28Z; archived after f50c623 green |
| R9-03 | session_01K5kL4XfEDi3SocTuCeVbxY | claude/r9-03-podreach3 | Pod reach part 3 | Complete 01:26Z 9a1bc65d (CI green); merged 01:30Z; archived after f50c623 green |
| R9-04 | session_01K5kL4ZJtfAZCaa2hjn2XAV | claude/r9-04-permits5 | permissions part 5 + g._casting failed-cast bug | Complete 01:36Z 1a1a5cbd (CI green); merged 01:40Z; archived after 0d756b4 green |
| R9-05 | session_01K5kL4ZD79ZaC9PeKeQmMRg | claude/r9-05-counters3 | counters part 3 (_paDiedT divergence first) | Complete 01:42Z feccac07 (CI green); merged 01:44Z; gap sent 01:43Z (Arcbound Whelp Remote); gap fix f41cf911 01:49Z (test-only, CI green), merged 01:56Z; archived after 02e994b green |
| R9-06 | session_01K5kL4VoT1qWhWoyKXbFC5X | claude/r9-06-damage4 | damage part 4 (prevention) | Complete 01:29Z 8ddf953d (CI green); gaps sent 01:31Z; gap fix 3a2cc8de 01:35Z; both merged 01:38Z (one conflict in fxValue fight line, kept both); archived after 0d756b4 green |

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r9-01-stack6 | b645f1e8 | r9-01 57 | merged first; clean; responseCards r901Plain (R8-03 regression fixed), tryCounter0 wmv (battle back face), Avarice parse, lockableBase, copyRespond, r703Window r901Favor; edits r8-01 (one check); fingerprint unchanged |
| claude/r9-02-probe | 05cc64c | r9-02 9, r7-10 | clean; tool + docs/coverage only; fingerprint not affected |
| claude/r9-03-podreach3 | 9a1bc65d | r9-03 86 | clean; instantWindow 5th arg 'only' + bystanderWindows (hand-checked vs R9-01's r703Window/priorityRound); fightSeats, praetorGrasp, keepOneEach caster; edits r8-02 (one check); fingerprint unchanged |
| claude/r9-06-damage4 | 8ddf953d | r9-06 99 | ONE conflict in fxValue's fight line (R9-03 pr.o vs R9-06 selfFight branch + r906Fear), kept both; canBlock fear for every fear creature; decide.js fxLabel r906Fear; fingerprint unchanged |
| claude/r9-06-damage4 (gap fix) | 3a2cc8de | r9-06 109 | clean; test-only |
| claude/r9-04-permits5 | 1a1a5cbd | r9-04 111 | clean; castCard0 now a wrapper over castCard00 (g._casting restored on a failed cast; no other branch edits castCard0); permitGrant once for Silas / Gale; edits rules-batch2, wk-dg; fingerprint unchanged |
| claude/r9-05-counters3 | feccac07 | r9-05 355 | clean; tryCounter0 pitch2 line hand-checked vs R9-01's wmv/big (consistent); enterWithTriggers X=0 on every non-cast entry; leavePerm/flushLeaves reaper queue; edits t145-a, builtin-rules, wk-hn fixtures (g.lastCast); fingerprint match 8, gf death-tax |
| claude/r9-05-counters3 (gap fix) | f41cf911 | r9-05 359 | clean; test-only |

## Test status
Log:
- 01:02Z started. Base v336 (c18f8819): every-default-sweep bad 0 (3228 turns, 10846 questions); fingerprint e4f67b320d7817384197be0b0152766a (= merge-r8 final). 01:02Z roster from MAIN 8 (six sessions, all from v336, briefed with hot-spot owners and their PROBE-R8-SLICES slice).
- 01:16Z R9-05 heads-up: the R8-07 '_paDiedT' divergence is really tryCounter0's Commandeer pitch2 way (offered to a person for any spell with auto=true); fix is one line in tryCounter0 (`if (!big) auto = false`), R9-01's hot spot. Passed to R9-01 01:17Z; tryCounter0 to check by hand. R9-05 also widens X=0 in enterWithTriggers (first x0 rule) and tweaks t145-a / builtin-rules fixtures.
- 01:26Z R9-01 Complete b645f1e8 (CI green; 57 checks). Regression verdict: R8-03 regression (responseCards skipped every a.counter card), fixed with r901Plain. tryCounter0 wmv uses the front face mv for a battleCast. Fingerprint 0 lines. Merged 01:28Z (a589827), clean. Matrix read: Goldfish cells for the battle, Avarice and RtF cite the shared seeded-games check ('Goldfish / Duel auto / Pod: seeded games', deck of these cards: no crash) plus each card's own 'B/C/D Practice / Goldfish' check: accepted.
- Batch 1 (+R9-01): r9-01 57, r8-01, r8-02, r8-03, stack, stack-view/-group-b/-group-c/-model/-cards, trigger-stack, full-support-counters, fastest-duel 10/10 pass.
- 01:26-01:27Z reports: R9-03 9a1bc65d (CI green; 86 checks; fingerprint 0 lines), R9-02 05cc64c (CI green; tool only; Mystic Snake, Spellstutter Sprite, Three Steps Ahead counter mode NOOP -> EXECUTED(scene); Hydroelectric Specimen NOOP and Wyll's Reversal SILENT stay = autopilot judgment; engine gap: tryCounter0 olDone regex misses spree "+ {cost} — Counter" lines). R9-01 confirmed its tryCounter0 edits: wmv line before big, castMv -> wmv in big/worth.
- 01:30Z merged R9-02 05cc64c, R9-03 9a1bc65d: clean. Hand-checked instantWindow (R9-03 5th arg 'only', bystanderWindows from autoRespondAttack) vs R9-01 r703Window/priorityRound: separate lines. Batch-1 sweep/fingerprint stopped (files changed under them); re-run on batch 2.
- Batch 2 (+R9-02, R9-03): 29 files pass (r9-01/02/03, r8-01/02/03, r7-02/03/10, r6-08, r5-01, pod, pod-target, pod-rehearsal, decisions(+autopilot-1..3), priority-seats, fix-351, stack, stack-group-c, trigger-stack, builtin-rules, fastest-duel 10/10).
- 01:29Z R9-06 Complete 8ddf953d (CI green; 99 checks; fingerprint 0 lines; full local suite 615 files). canBlock now enforces fear for every fear creature (game-wide, rules-correct). Matrix gaps sent 01:31Z (test-only): Remote n/a with a question asked (Courageous Resolve, The Last Agni Kai, Monstrous Onslaught, Heart-Piercer Manticore, Profane Command fear mode); Blessed Respite Practice needs its own check.
- GitHub on a589827 (batch 1: R9-01): engine + 4 shards, plan, windows success 01:34Z.
- Batch 2 sweep: bad 0 (3228 turns, 10846 questions); fingerprint e4f67b32 unchanged = union of reported lines (R9-01, R9-02, R9-03: 0 lines). Batch-2 fingerprint run in worktree at ca8b142 (the first attempt left no output).
- 01:35Z R9-06 gap fix 3a2cc8de (test-only, CI green, 109 checks): own two-device Remote checks for Courageous Resolve (no question reaches a seat: state equality), The Last Agni Kai, Monstrous Onslaught, Heart-Piercer Manticore, Profane Command fear; 'Blessed Respite: Practice (no opponent)'.
- 01:38Z merged R9-06 8ddf953d + 3a2cc8de. ONE conflict in fxValue's fight line: R9-03 `threat(pr.o || g.opp, ...)` (far-seat fight value) vs R9-06's new selfFight (Voracious Hydra) branch + `else if` fight + r906Fear line: kept R9-06's lines with R9-03's pr.o. Note: R9-06's selfFight value scans g.opp only (Pod far seats not valued; round 10).
- Batch 3 (+R9-06): 20 files pass (r9-06 109, r9-03, r9-01, r8-08, r8-02, r7-08, r6-06, combat*, fight*, pod, pod-target, decisions(+autopilot-1..3), builtin-rules, fastest-duel 10/10). Sweep/fingerprint from worktrees.
- Batch 3 sweep (worktree a78f654): bad 0 (3228 turns, 10846 questions); fingerprint e4f67b32 unchanged = R9-06's 0 lines.
- 01:36Z R9-04 Complete 1a1a5cbd (CI green; 111 checks; first head 6c989fef had a wk-dg red, fixed). Silas Renn / Gale on permitGrant (once); cost reducers and cast-trigger readers off yardCastTurn; seated sheets for Baral's / Rishkar's Expertise, Torrential Gearhulk, Mizzix's Mastery; g._casting: castCard0 is now a wrapper over castCard00 that restores g._casting on a failed (null) cast. Fingerprint 0 lines. Matrix: 8 cells per card, each '<card> [mode]'; Goldfish = '8 goldfish games finish' + the card's Practice scene (accepted, as R9-01).
- 01:40Z merged R9-04 1a1a5cbd, clean. castCard0 hand-checked: no other round-9 branch edits castCard0 (R9-06's fear/fog lines are in canBlock/shield paths).
- Batch 4 (+R9-04): 54 files pass (r9-01/03/04/06, rules-batch2/4/22/82, wk-dg/os/tw/hn, teach-370, teach-cmdr-2, r5-01/02/07, r6-04, r7-04, r8-04/05, spellslinger, decisions(+autopilot-1..3), fastest-duel 10/10).
- GitHub on f50c623 (batch 2: R9-01..03): engine + 4 shards, plan, windows success 01:41Z.
- 01:41Z R9-01, R9-02, R9-03 archived (combined run f50c623 green). Usage at archive: R9-02 (Sonnet low) $1.16, 21,854 out, 5.97M cache read, 155k context; R9-01 $2.33, 46,662 out, 12.07M, 231k; R9-03 $2.77, 57,465 out, 12.97M, 246k. All three showed seven_day allowed_warning. Pushed 0d756b4 (batches 3-4).
- Batch 4 sweep (worktree 378369d): bad 0 (3228 turns, 10846 questions); fingerprint e4f67b32 unchanged = R9-04's 0 lines.
- 01:42Z R9-05 Complete feccac07 (CI green; 355 checks; 7219997d was red on wk-hn, fixed). The R8-07 '_paDiedT' divergence: tryCounter0 pitch2 (Commandeer) gated `if (!big) auto = false`; with it X=0 now applies on every non-cast entry (enterWithTriggers: unless g.lastCast.iid === inst.iid or o.x0). Fixes: The Reaper King No More, Jhoira, Crucible of the Spirit Dragon, Silkguard, Experiment Kraj, Black Sun's Zenith; verified Vinecrasher, Titans' Vanguard, Scrapyard Recombiner, Arcbound Whelp. Fixtures set g.lastCast in t145-a, builtin-rules, wk-hn. Fingerprint e4f67b32 -> e399106b: `match 8` (life 11.850 -> 11.925) and `gf death-tax`. Gap sent 01:43Z: Arcbound Whelp Remote (flagged by R9-05 itself).
- 01:44Z merged R9-05 feccac07, clean. tryCounter0 hand-checked: R9-01's wmv feeds `big`; R9-05's pitch2 line reads `big`: consistent (a battle back face now weighs as big by its front mv for both).
- Batch 5 (+R9-05): 38 files pass (r9-01/03/04/05/06, fix-phylife, r8-07, r7-08, choose-x*, finale-of-devastation, full-support-counters, t145-a, builtin-rules, wk-hn, wk-dg, stack*, decisions(+autopilot-1..3), fastest-duel 10/10).
- Batch 5 sweep (worktree 4c9989f): bad 0 (3228 turns, 10846 questions). Fingerprint e399106b1daad6a7f27933f1ea8c1141; diff vs batch 4 line by line: exactly `match 8` (life 11.850 -> 11.925) and `gf death-tax` (one game's numbers) = the union of reported lines (R9-05 only; all others 0).
- 01:52Z probe on merged engine (worktree 4c9989f; R9-05's open fix is test-only): 7386 cards, 0 hung, ~80 s per shard. Before (v336 engine, R9-02 tool) -> after: open lines 5551 -> 5533, NOOP 553 -> 547, SILENT 249 -> 236, EXECUTED 2314 -> 2332. Slices for round 10: docs/coverage/PROBE-R9-SLICES.md. Many remaining heads are cards fixed and test-proven this round (Baral's / Rishkar's Expertise, Mizzix, Gearhulk, Agni Kai, Manticore, Monstrous Onslaught, Vinecrasher, Recombiner, Whelp, Titans' Vanguard): probe items, not card gaps (rule g).
- GitHub on 0d756b4 (batches 3-4: R9-06, R9-04): engine + 4 shards, plan, windows success 01:48Z.
- 01:48Z R9-04, R9-06 archived (combined run 0d756b4 green). Usage: R9-04 $2.97, 66,237 out, 14.05M cache read, 253k context; R9-06 (+ gap fix) $4.10, 84,806 out, 23.04M, 306k. Pushed fc6071e (batch 5: R9-05).

- 01:49Z R9-05 gap fix f41cf911 (test-only, one check 'Arcbound Whelp Remote modular 2 (target sheet)'; CI green; r9-05 359). Merged 01:56Z, clean; r9-05 359 pass.
## Card matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote), from the reports after gap fixes; every ok cell names a check in tests/engine/r9-NN.test.js
- R9-01 Ertai Resurrected, Overcharged Amalgam, Sublime Epiphany, Three Steps Ahead (plain responses again): Practice n/a (no opponent: no response window; 'A Practice / Goldfish' proves no sheet, no error) | ok ('A Practice / Goldfish' G.simulate) | ok ('A Duel auto') | ok ('A Duel seated' x2) | ok ('A Pod') | ok ('<card> (the caster's resolve sheet) Remote'). Battle back face (Invasion of Zendikar / Ikoria): ok in all six ('B Practice', 'Goldfish / Duel auto / Pod: seeded games', 'B Duel auto', 'B Duel seated', 'B Pod', 'Invasion of Zendikar back face Remote'). Insatiable Avarice: ok in all six ('C ...', 'Insatiable Avarice Remote'). Return the Favor foe-ability copy: Practice/Goldfish n/a (needs a foe ability; 'D Practice' no-crash) | ok 'D Duel auto' | ok 'D Duel seated' + decline | ok 'D Pod' | ok 'Return the Favor ... Remote'.
- R9-02: n/a (tool only).
- R9-03 Tragic Arrogance, Praetor's Grasp, Infectious Bite, Eyeblight Assassin, Tinybones, Kroxa, Intellect Devourer, Kitesail Freebooter: ok in all six plus Pod seated (Practice/Goldfish = '<card> (no opponent): no crash'; Remote = two-device remote() run, nine rows). The Wandering Emperor (bystander): Practice/Goldfish ok (no crash in hand) | Duel auto ok (defender regression) | Duel seated n/a (no bystander in a Duel) | Pod ok (seats 2 and 3) | Pod seated ok | Remote ok (bystander seat 2 seated).
- R9-04 Silas Renn, Gale, Doc Aurlock, Bilbo, River Kelpie, Baral's Expertise, Rishkar's Expertise, Torrential Gearhulk, Mizzix's Mastery (single + overload), Invoke Calamity, Isochron Scepter: ok in all eight cells ('<card> [practice|goldfish|auto0|auto1|seat|pod|podseat]', '<card> Remote: both devices identical'). Wash Away: Practice/Goldfish n/a (needs an opponent's spell) | ok in Duel auto x2, seated, Pod, Pod seated, Remote ('Wash Away Remote: the defender's device is asked the counter question'). g._casting: practice, goldfish, auto x2, seated, pod, pod seated, nested failed cast.
- R9-05 The Reaper King No More: ok in all six (incl. 'The Reaper (Pod)' far seat; Remote target sheet + may). Jhoira, Crucible of the Spirit Dragon, Silkguard, Experiment Kraj, Black Sun's Zenith, Titans' Vanguard, Centaur Vinecrasher, Scrapyard Recombiner: ok in all six ('<card> [practice|goldfish|auto0|auto1|seat|pod]', '<card> Remote (seat 0/1 controls)'). Arcbound Whelp: ok in all six (Remote 'Arcbound Whelp Remote modular 2 (target sheet)', f41cf911). Commandeer seated default: 'every-default: Commandeer' (fails without the pitch2 line).
- R9-06 Blessed Respite, Voracious Hydra, Wretched Confluence draw mode, The Last Agni Kai, Monstrous Onslaught, Heart-Piercer Manticore, Profane Command fear mode: ok in all six plus Pod seated (Remote: '<card>: Remote (two devices)'; last four by 3a2cc8de; 'Blessed Respite: Practice (no opponent)' by 3a2cc8de). Jaheira's Respite, Surge of Salvation, Volcanic Torrent, Courageous Resolve: ok in five plus Pod seated; Remote n/a (no question reaches a seat; Courageous Resolve also has a state-equality two-device check).

## Usage (get_session at archive; Sonnet medium unless noted)
| Session | Output tokens | Cache read | Cost USD | Context |
|---|---|---|---|---|
| R9-02 (Sonnet low, tool only) | 21,854 | 5,971,179 | 1.16 | 155k |
| R9-01 | 46,662 | 12,065,905 | 2.33 | 231k |
| R9-03 | 57,465 | 12,965,114 | 2.77 | 246k |
| R9-04 | 66,237 | 14,048,970 | 2.97 | 253k |
| R9-06 (+ gap fix) | 84,806 | 23,035,469 | 4.10 | 306k |
| R9-05 (+ gap fix) | 88,565 | 25,810,451 | 4.65 | 323k |
| Work total (6 sessions) | 365,589 | 93,897,088 | 17.98 | |
| INT-R9 (claude-opus-5-5 medium, get_session at 01:58Z, before the final CI wait) | 42,976 | 20,540,956 | 6.34 | 239k |
Round 8: work $45.41 (10 sessions, avg $4.54, four part 2s). Round 9: work $17.98 (6 sessions, avg $3.00, no part 2s). Every session showed rate limit seven_day "allowed_warning".

## Recommendations for round 10
Sources: the round-9 reports' KNOWN ISSUES / REMAINING WORK, the deferred round-9 areas (INT-R8 areas 7-9) and the fresh probe slices (docs/coverage/PROBE-R9-SLICES.md, merged engine). Many slice heads are cards fixed and test-proven in round 9 (Baral's / Rishkar's Expertise, Mizzix's Mastery, Torrential Gearhulk, Invoke Calamity, Isochron Scepter, The Last Agni Kai, Monstrous Onslaught, Heart-Piercer Manticore, Centaur Vinecrasher, Experiment Kraj, Scrapyard Recombiner, Arcbound Whelp, Titans' Vanguard, Hydroelectric Specimen): probe items, not card gaps; briefs should strike them.
| # | Area | Cards / subsystem | Files and sim.js regions | Why next | Round 10? |
|---|---|---|---|---|---|
| 1 | Stack part 7 | Return the Favor copies a TARGETED ability (new-target sheet); tryCounter0 olDone regex accepts the spree "+ {cost} — Counter" prefix (Three Steps Ahead logs no oracle event); slice: Hope-Ender Coatl, Hydroid Krasis / Genesis Hydra / Petrifying Meddler cast triggers, Kozilek the Broken Reality, Skyfire Phoenix, Sowing Mycospawn | tryCounter0 (owner), r703Window, copyRespond, castTrigger lines | R9-01 + R9-02 leftovers | yes |
| 2 | Pod reach part 4 | Sandstone Oracle, Knollspine Dragon, Jeska's Will, Theoretical Duplication, Split the Spoils / Boneyard Parley (pile split by an opponent), Tempt with Mayhem, Kefka, Barroom Brawl ("the opponent to your left"); Voracious Hydra selfFight value at far seats; bystander Emperor when the defender is seated (priorityRound path); Praetor's Grasp card hidden from other seats' logs | fightSeats/fightPair, fxValue fight line (owner), oppChoose, bystanderWindows | R9-03 / R9-06 leftovers; largest slice (759 lines) | yes |
| 3 | Copy part 3 | Copy-a-spell family the probe still calls NOOP: Dualcaster Mage, Reverberate, Fury Storm, Reiterate, Narset's Reversal, Flare of Duplication, Increasing Vengeance, Wild Ricochet, Storm King's Thunder, Refuse // Cooperate (check each: engine gap or probe scene); Echocasting Symposium Paradigm, Season of Weaving modes, Elminster's "up to one" for a person | copySpell, copyToken, Paradigm | deferred twice; biggest NOOP cluster in stack + copy slices | yes |
| 4 | Costs part 3 | March of Swirling Mist (exile blue cards, X; also phase out), My Precious (Equip with life), Plumb the Forbidden, Blood Aspirant "can't block", autopilot use of Lim-Dûl's Vault life / Bespoke Battlewagon; g._casting after a SUCCESSFUL cast (R9-04 known issue) | r705Costs, castCard0 wrapper (owner), abilityList | deferred from round 9 | yes |
| 5 | Damage part 5 | Courageous Resolve "your opponents can't win"; Hobgoblin Bandit Lord, Enter the Avatar State, Overprotect, Bruse Tarl, Selective Adaptation (slice heads) | shieldPlayer0, r906* helpers, cantLose | R9-06 leftover + slice | yes |
| 6 | Probe part 5 + matrix tool (tool only) | Scenes for the autopilot-judgment cards (Hydroelectric Specimen, Wyll's Reversal, Stifle, Deflecting Swat); seated-hand casts so Expertise / Gearhulk / Mastery stop reading NOOP; probe-slices.js title and column names as arguments (it still prints "round 8"); tools/matrix-check.js: per card in a test file, which of the six mode labels have a check (INT-R8 change c, still undone) | tools/engine/oracle-probe.js, probe-slices.js, tools/matrix-check.js | every round loses time to probe NOOPs on fixed cards and to matrix gaps | yes (Sonnet low) |
| 7 | Permissions part 6 | yardCastTurn out of permitMark's autopilot loop (castPhaseInner candidates, castCard0 flashback guard, yardCastable0) so the autopilot carries a permit too; Author of Shadows, Diluvian Primordial, Villainous Wealth; Mizzix's Mastery "Exile ~" | permit*, permitMark, yardCastable0 | R9-04 remaining work | defer |
| 8 | Counters part 4 | Experiment Kraj granted mana abilities with an extra cost; Crucible mana for a Dragon's ability (wired, untested); slice: Guardian of Faith, Honored Dreyleader, Snakeskin Veil | counters fx, manaUnits | R9-05 known issues | defer |
| 9 | Classes leftovers | Bandit's Talent seated Pod choice, Gossip's Talent L3 seated combat blink, Fighter Class L3 lure sheet, Sorcerer Class creature mana; slice: Artist's Talent / Cool but Rude Level 3 SILENT, Hunter's Talent NOOP | Class parse, kwWalk, manaUnits | R8-09 partial cells, deferred | defer |
| 10 | Battles | 8 open lines, nothing actionable | | done | drop |
Not in parallel / hot-spot owners: 1 owns tryCounter0 and copyRespond; 3 owns copySpell/copyToken and must not edit tryCounter0 (1 and 3 both touch spell copies: 3 takes spell copies, 1 takes ability copies). 2 owns the fxValue fight line and fightPair/fightSeats (round 9's only conflict was that line, R9-03 vs R9-06); 5 does not edit fights. 4 owns castCard0 (the R9-04 wrapper). sagaChapter1 stays a named hot spot.

### Session plan for round 10 (lean: six sessions while the weekly limit is tight)
- Wave A, all from the live version at minute 0: areas 1, 2, 3, 4, 5 (Sonnet medium, about ten cards each, no part 2s) + area 6 (Sonnet low, tool only).
- Compile: one Opus medium session. MAIN pastes each area's slice from docs/coverage/PROBE-R9-SLICES.md into its brief (already generated on the merged engine; no wave-0 wait).
- Expected cost at round-9 rates ($2.3-4.1 per work session, $1.2 tool): about $17-20 for work.

### Process changes learned while merging (round 9)
(a) Run every-default-sweep and the fingerprint from a git worktree at the batch commit (`git worktree add --detach <dir> <commit>`; the sweep reads files next to itself, the fingerprint takes a directory). In the main checkout a merge during the run changed the files under it: the batch-1 run had to be thrown away and one fingerprint attempt left no output.
(b) The all-cards probe takes about 80 s per shard; before (v336 + new tool) and after (merged engine), 8 shards at once, finished in about 3 minutes. The compile session can produce the next round's slices before it reports, as done here; MAIN can also re-run it on the live version right before writing briefs.
(c) Matrix gaps fell to 2 of 6 reports (R9-06: Remote "existing sheet" on five cards; R9-05: Arcbound Whelp Remote, flagged by itself), each a 5-minute test-only commit. Rule to write down: a Goldfish cell may cite a shared seeded-games run of a deck holding the cards (no crash) only when the card also has its own Practice/Goldfish scene check (R9-01, R9-04 did this; accepted).
(d) Early heads-ups work: R9-05 named its tryCounter0 line at 01:16Z, INT-R9 passed it to R9-01, R9-01 named its four lines; the hand check at merge took a minute. Keep: a session that edits another area's hot spot tells the compile session first, and the compile session forwards it to the owner.
(e) The only conflict was the fxValue fight line (R9-03 far-seat value vs R9-06 Hydra selfFight branch): name fxValue's per-effect lines as a hot spot whenever two areas touch the same effect type.
(f) probe-slices.js hard-codes "Probe round 8 (R8-10)" and the column names; INT-R9 rewrote the header by hand (area 6 fixes it).
(g) R8-07's "_paDiedT divergence" was the first key of a state dump, not the cause; R9-05 found the real cause (tryCounter0's Commandeer pitch way) in minutes by bisecting the dump. Known-issue notes should name the failing check, not a dump key.
(h) Timing: roster 01:02Z; reports 01:26-01:42Z (all six first reports within 40 minutes, no part 2s); all merged by 01:44Z.
- GitHub on fc6071e (batch 5: R9-05): engine + 4 shards, plan, windows success 01:55Z.

## Final state (02:02Z)
- claude/merge-r9 @ 02e994b (+ this section): live v336 (c18f8819) + all six round-9 branches at their reported heads and gap fixes (R9-01 b645f1e8; R9-02 05cc64c; R9-03 9a1bc65d; R9-06 8ddf953d + 3a2cc8de; R9-04 1a1a5cbd; R9-05 feccac07 + f41cf911) + tests/README.md rows r9-01..r9-06 + docs/coverage/PROBE-R9-SLICES.md + this note. GitHub on 02e994b: engine + shards 1-4, plan, windows success. Live did not move during the round (still v336).
- Local on the same engine: every-default-sweep bad 0 (3228 turns, 10846 questions); fingerprint e399106b1daad6a7f27933f1ea8c1141 (vs v336 e4f67b32: match 8, gf death-tax = R9-05's reported lines; every other branch 0). fastest.json untouched by everyone (fastest-duel 10/10 every batch).
- One conflict (fxValue fight line, R9-03 / R9-06), independent lines, kept both. Hand-checked: tryCounter0 (R9-01 wmv/big/worth, R9-05 pitch2), instantWindow (R9-03) vs r703Window (R9-01), castCard0 (R9-04 only).
- Partial areas: none reported Partial. Known leftovers per area are in the round-10 table (Return the Favor targeted copy; R9-03's seven slice cards; yardCastTurn in permitMark; Kraj extra-cost mana; Courageous Resolve "can't win").
- All six work sessions archived. No PR, no merge into the default branch.
