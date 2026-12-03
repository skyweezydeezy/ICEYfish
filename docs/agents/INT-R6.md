# INT-R6: round-6 integration (compile and test)

Role: TASK session, integration for round 6 (INT-R6, session_01K5kL4ZgzCGyXV8Cy4kqHT2). Reports to MAIN 8 (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium. Branch: `claude/merge-r6`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 5e3fdb7a (Version 324).
Plan: docs/agents/INT-R5.md "Recommendations for round 6" (areas 1-10, session plan, process changes a-h).
Owner: "lets go through these without pause. next stop is on the other side of round 6 of cards": the round runs end to end without waiting on MAIN for routine steps.

## Job
Merge the round-6 branches (`claude/r6-NN-<area>`, from v324; tests `tests/engine/r6-NN.test.js`; notes `docs/agents/r6-NN.md`) in dependency order
(R6-01 before R6-06; R6-03 before R6-04), new lines only, no rewrites. Per batch: each merged branch's own test file; `node tests/run.js fastest-duel`;
`node tools/every-default-sweep.js` (bad 0); `node tools/autopilot-fingerprint.js /home/user/iceyfish <out> --olog` diffed per line; the full engine suite on GitHub
(push at batch boundaries) or locally with `--shard`. Reds go back to their owner with the failing check. INT-R6 writes the tests/README.md rows.
Merge live in before delivery; one branch to MAIN. A work session is archived only after the combined run on its branch is green.
Not in this round (MAIN merges them): BLINK-A (claude/blink-a, flickerOne/endFlicker), BLINK-B (claude/blink-b), TEACH-364, FIX-325, GUIDE-0 (claude/guide-plans).

## Roster
Wave 0 and wave A from MAIN 8 (18:22-18:24Z, all from v324, Sonnet medium unless noted); wave B started by INT-R6 (Sonnet medium, source_revision = parent's branch name).
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R6-10 | session_01K5kL4Yd6kRkqrJeBiupqu6 | claude/r6-10-probe | probe accuracy (tool only, Sonnet low), wave 0 | Complete 18:32Z 123dc72; merged; probe summary sent to the 7 wave-A sessions; archived |
| R6-01 | session_01K5kL4VmCb3nPbBDGu8Gsvy | claude/r6-01-attack-triggers | attack triggers per defender (alone in combat0); parent of R6-06 | Complete 18:38Z f626852; gap fix d338c4e (Smaug/Alibou Duel); merged; archived |
| R6-02 | session_01K5kL4Y2kGpiftzZihwvZ7t | claude/r6-02-stack3 | stack interaction part 3 | Complete 18:58Z c6865c2; merged; archived |
| R6-03 | session_01K5kL4VdJL5nQSrcDWwa75s | claude/r6-03-exile-permits | exile-held play permissions; parent of R6-04 | Complete 19:00Z 84515935; merged; archived |
| R6-05 | session_01K5kL4Wzjx86Yh32xH4jDLy | claude/r6-05-amass | amass and Role/copy tokens | Partial 18:50Z 412ddf6; merged; archived |
| R6-07 | session_01K5kL4XWikfdrwpcpCgVxgG | claude/r6-07-dice2 | dice part 2 (no Deck of Many Things rider) | Partial 18:53Z 350392b; merged; archived |
| R6-08 | session_01K5kL4YSZ1GQhYCHW98QYag | claude/r6-08-modal2 | modal part 2 | Partial 18:50Z e2faa555 (Siege not built); gap fix 439b20a6; merged; archived |
| R6-09 | session_01K5kL4WRL2617RSRtiBACrx | claude/r6-09-phase | phase-out migration, Crystalline Resonance, Hunted Horror | Partial 18:44Z dcb844ab (Resonance: no land/walker copy); gap fix ec5ecf8e; merged; archived |
| R6-06 | session_01K5kL4VPKhXuS9YoYt2eYxT | claude/r6-06-prevent2 (from f626852) | damage prevention part 2 (wave B from R6-01) | started 18:39Z; Complete 19:03Z e0d9276; merged; archived |
| R6-04 | session_01K5kL4Y37r1fpR85Cz3sMuT | claude/r6-04-permits (from 84515935) | older permissions onto a.permits, menu reasons, Adventure at instant speed (wave B from R6-03) | started 19:05Z; Complete 19:24Z dadedd0; gap fix 3f25385 (Adventure Remote) 19:31Z; merged; archived 19:44Z |

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r6-10-probe | 123dc72 | r6-10 4 checks (1 s) | tool + docs/coverage only; problem cards 2324 -> 2301 |
| live v325 | 49d0d5c4 | n/a | clean; fingerprint unchanged 47b7b51c |
| claude/r6-01-attack-triggers | f626852, then d338c4e | r6-01 16 | clean; fingerprint unchanged |
| claude/r6-09-phase (Partial) | dcb844ab, then ec5ecf8e | r6-09 86 | clean; fingerprint 47b7b51c -> c3f1eede (pod 0, pod 2) |
| claude/r6-08-modal2 (Partial: Siege) | e2faa555, then 439b20a6 | r6-08 88 | clean; edits rules-batch65 (Breeches 3 modes), decide.js; fingerprint unchanged |
| claude/r6-05-amass (Partial) | 412ddf6 | r6-05 191 | clean; fingerprint unchanged |
| claude/r6-07-dice2 (Partial: Chaos Dragon, Deck rider) | 350392b | r6-07 64 | clean; fingerprint unchanged |
| claude/r6-03-exile-permits | 84515935 | r6-03 56 | clean; edits rules-batch12 (Valgavoth ok); fingerprint pod 2, pod 4 |
| claude/r6-02-stack3 | c6865c2 | r6-02 107 | clean; edits nl-dh (Specimen survives 3 damage); fingerprint pod 2/4/6, match 3/4/6/7, log 4 |
| claude/r6-06-prevent2 | e0d9276 | r6-06 119 | clean; edits r5-06 (Comeuppance ok), decide.js TARGET_WORDS, api exports r606Walker/uncounterable; fingerprint unchanged |
| claude/r6-04-permits | dadedd0, then 3f25385 | r6-04 61, ui r6-04 3 | clean (sim.js, versus.js, app.js auto-merged); new export G.permitWhy; fingerprint unchanged |
| live v326 | da59ab0 (Teach #364) | ui teach-364 | clean; app.js/sw.js/whatsnew only |
| live v327 | b880d66a (BLINK-A + BLINK-B) | blink-a, blink-a2, blink-b | ONE conflict: person ability menu in sim.js (R6-02 Spellskite/Stormtamer vs BLINK-A Deadeye/Flickerform), independent additions, kept both |
No conflict in any work-branch merge this round (sim.js and decide.js auto-merged each time). Combined fingerprint after R6-06: e897ea440fefdbf181be84a378dc078c, changed lines vs v325 = exactly the union of the owners' reported lines. Final (with v327): 189021f8891fd5a8821dee61ae3c9662; vs v327 alone (d7fee903) the changed lines are the same round-6 union.

## Test status
Base v324 (5e3fdb7a): every-default-sweep bad 0 (3230 turns, 10854 questions); fingerprint 47b7b51c19512a984e7e07f45a7eed7c (--olog files in scratch fp/base); fastest-duel pass (15 s). Batch check takes ~4 min.

Log:
- v325 merged (49d0d5c4) 18:36Z: sweep bad 0, fingerprint 47b7b51c (unchanged), fastest-duel + r6-10 pass
- R6-01 Complete 18:38Z f626852 (CI green), merged clean 18:39Z; gap sent back: Smaug/Alibou Duel auto+seated checks. README row: r6-01 | Attack triggers per defender: annihilator, Ravens, Sarkhan Dragon ping, Trouble in Pairs, Smaug, Alibou fire at the attacker's attackTo; block sheet names the defender. 15 checks, ~2 s
- R6-06 started 18:39Z session_01K5kL4VPKhXuS9YoYt2eYxT from claude/r6-01-attack-triggers (f626852)
- Batch 1 (+R6-01) 18:45Z: r6-01, r5-04a, r5-04b, r5-06, r4-01, pod, pod-target, eng-combat2, full-support-combat, decisions 88, fastest-duel: 12 files pass. Sweep bad 0. Fingerprint 47b7b51c (unchanged, = reported).
- R6-09 Partial 18:44Z dcb844ab (CI green), merged clean 18:45Z; fingerprint reported 47b7b51c -> c3f1eede (pod 0, pod 2 only). Gap sent back: Slip Out/Ripples Pod + Remote. Known issues (1)-(5) -> round 7 (esp. pod reach of pickRemovalTarget/removalTargets).
- R6-08 Partial 18:50Z e2faa555 (CI green); gaps sent back: Breeches Remote, Balor Duel auto + Remote, Shadrix Remote. Siege/Battle type -> round 7. README row: r6-08 | Modal part 2: 'choose one that hasn't been chosen' sheets (Teval's Judgment, Silent Hallcreeper, Breeches), each-mode-a-different-player (Balor, Vindictive Lich, Shadrix), mode sheet hides modes with no legal target. 60 checks, ~2 s
- Batch 2 (+R6-09) 18:50Z: r6-09, r6-01, r5-07, nl-st, planeswalker-extras, r5-03, r5-10, r4-08, full-support-removal, fastest-duel: 10 pass. Sweep bad 0. Fingerprint c3f1eede (= R6-09's report; diff vs v325: pod 0, pod 2 lines only, same winners).
- R6-05 Partial 18:50Z 412ddf6 (CI green, full local 537/0); full matrix ok/n/a with reasons. README row: r6-05 | amass types (Lazotep Sliver, Lazotep Chancellor, Mindless Conscription, Summons of Saruman), Wicked Role (Witch's Mark), Pursued Whale Pirates, Amphin Mutineer, Wedding Ring (copy, mirrored draw/life), Ruthless Technomancer, Volo's Journal, Devastating Onslaught; every mode. 191 checks, ~1 s. Remaining -> r7: Saruman flashback X-exile, Technomancer activated, Whale tax, Mutineer encore/target lock.
- R6-01 gap closed 18:51Z d338c4e (test-only, CI green) r6-01 16/16
- Batch 3 (+R6-08) 18:56Z: r6-08, r6-09, r6-01, rules-batch65, r5-09, modes-a/b/c, modes309, decisions 88, fastest-duel: 11 pass. Sweep bad 0. Fingerprint c3f1eede (unchanged, = reported).
- Batch 4 (+R6-01 d338c4e, R6-05) 19:02Z: r6-05, r6-01 16, r6-08, r6-09, r5-10, tokens, named-tokens, token-copies, fastest-duel: 9 pass. Sweep bad 0. Fingerprint c3f1eede (unchanged, = reported). GitHub on b3ef1b6 (v325+R6-10,01,09,08): engine + 4 shards success, windows, plan success.
- R6-10 archived 19:04Z (combined GitHub green on b3ef1b6)
- R6-07 Partial 18:53Z 350392b (CI green), merged clean 18:58Z; matrix complete (Gale's Pod limited to faced opponent: existing tryCounter rule). Remaining -> r7: Chaos Dragon (combat0/pod attack assignment), Deck of Many Things row-20 rider (leavePerm), Gale's from non-faced Pod seats. README row: r6-07 | dice 2: Cone of Cold row 20, Gale's Redirection, Wand of Wonder, Journey to the Lost City; Delina re-checked. 64 checks, ~1 s
- R6-09 gap closed 18:55Z ec5ecf8e (test-only, CI green) r6-09 86/86. Finding for r7: generic 'counters' target path offers only caster's own creatures (Slip Out the Back can't target opp creature): counterTarget + decide() 'counters'.
- R6-08 gap closed 18:57Z 439b20a6 (test-only, CI green) r6-08 88/88. Shadrix remote log: 'may' not asserted.
- (Clock note: times before 18:58Z in this log were estimated; machine clock read 18:58Z at batch 5 start.)
- GitHub on dfba228 (+R6-01 d338c4e, R6-05): engine + 4 shards, plan, windows success (19:04Z). R6-01 and R6-05 archived.
- Batch 5 (+R6-09 ec5ecf8e, R6-08 439b20a6, R6-07 350392b) 19:04Z: r6-07, r6-08 88, r6-09 86, r6-05, r6-01, r5-08, r5-05, r5-01, r4-07, loaded-dice, rules-batch22, fastest-duel: 12 pass. Sweep bad 0. Fingerprint c3f1eede (unchanged; R6-07 reported none).
- R6-02 Complete 18:58Z c6865c2 (CI green); fingerprint reported 47b7b51c -> 444f3bd6 (pod 2/4/6, match 3/4/6/7, log 4; Deflecting Swat/Stormtamer in red-rum-raiders, veyran; burnHit marks damage only when target survives); edits nl-dh (Specimen survives). Matrix: Spellstutter Pod third-seat autopilot n/a (existing design), Remote via Hope-Ender's counter question. Remaining -> r7: Green Slime/Nimble Obstructionist/Emerald Dragon, Stifle/Disallow from hand in ability window, non-damage player locks, counterspells from autopilot third seats, double protect question.
- R6-03 Complete 19:00Z 84515935 (CI green, full local 537/0 after rules-batch12 fix); fingerprint pod 2 + pod 4 only (Dire Fleet Daredevil in red-rum-raiders). Remote: in-process seat routing. Remaining -> r7 via R6-04: Grolnok/Evelyn/Haldan/Tinybones stash onto a.permits; homeOwner for opp lands played from exile.
- R6-06 Complete 19:03Z e0d9276 (CI green), from f626852; full matrix ok incl Remote; fingerprint unchanged; edits r5-06 (Comeuppance ok), decide.js TARGET_WORDS, api exports r606Walker/uncounterable. Known: Gisela replacement order, autopilot doesn't pay Crystal Fragments transform, Isengard audit of other prevention sites.
- R6-04 started 19:05Z session_01K5kL4Y37r1fpR85Cz3sMuT from claude/r6-03-exile-permits (84515935).
- Merged R6-03, R6-02, R6-06 19:06Z: all textually clean (sim.js, decide.js auto-merged).
- GitHub on 4dda670 (+R6-07, R6-08/R6-09 gap fixes): engine + 4 shards, plan, windows success 19:12Z. R6-07, R6-08, R6-09 archived.
- Batch 6 (+R6-03, R6-02, R6-06) 19:12Z: 38 files pass (all nine r6 files, r5-01/02/04a/04b/05/06, r4-07, stack, stack-model, eng-resp1, nl-st, nl-dh, issue-67, rules-batch12/28/53, meld-art, builtin-rules, pod-target, fam-1, decisions, review297, red-rum-raiders, fastest-duel). Sweep bad 0 (10885 questions). Fingerprint e897ea440fefdbf181be84a378dc078c; vs v325 changed lines: pod 0, 2, 4, 6; match 3, 4, 6, 7; log 4 = exactly the union of R6-09 (pod 0/2), R6-02 (pod 2/4/6, match 3/4/6/7, log 4), R6-03 (pod 2/4). No unexpected line.
- GitHub on 235911a (+R6-03, R6-02, R6-06): engine + 4 shards, plan, windows success 19:19Z. R6-02, R6-03, R6-06 archived.
- Live v326 (da59ab0: Teach #364, app.js/sw.js/whatsnew only) merged 19:2xZ, clean; ui teach files pass (2). Engine untouched.
- R6-04 Complete 19:24Z dadedd0 (CI green), from 84515935; merged clean (sim.js, versus.js, app.js auto-merged); gap sent back: Adventure instant Remote (+ optional flash-front double in priority sheet). New export G.permitWhy.
- Batch 7 (+R6-04) 19:30Z: 47 engine files pass (all ten r6 + R6-04's neighbour list), ui r6-04, r5-02, teach-364 pass. Sweep bad 0. Fingerprint e897ea44 (0 changed lines vs batch 6, = reported). SLOW: builtin-decks 80 s, builtin-decks-play 82 s (pre-existing; SPLIT-A/B).
- Live v327 (b880d66a: BLINK-A + BLINK-B) merged 19:31Z: one sim.js conflict in the person ability menu (R6-02 Spellskite/Stormtamer lines vs BLINK-A Deadeye/Flickerform lines, independent additions: kept both). 4391c0d.
- Batch 8 (+v327) 19:36Z: 27 files pass (all ten r6, blink-a, blink-a2, blink-b, loyalty-program, t143-c, unrun-rules, wk-os, r5-07, r5-03, r5-10, nl-st, r4-08, rules-batch12, rules-batch22, decisions, fastest-duel). Sweep bad 0 (3228 turns, 10841 questions). Fingerprint 189021f8891fd5a8821dee61ae3c9662. v327 alone = d7fee903ef8aeae11cd3f47d43bdf928. Diff vs v327: pod 0/2/4/6, match 3/4/6/7, log 4 = round-6 union exactly; diff vs batch 6: pod 2, pod 4, gf loyalty-program = v327's reported lines exactly. SLOW: loyalty-program 101 s (pre-existing; SPLIT sessions).
- R6-04 gap closed 19:31Z 3f25385 (test-only, CI green) r6-04 61/61; merged 19:37Z. Flash front 'twice' = two different entries (creature, adventure half), not a bug.

## Card matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote), from the reports after gap fixes
- R6-01 annihilator (Ulamog's Crusher), Revenge of Ravens, Sarkhan the Masterless, Trouble in Pairs: ok | ok | ok | ok | ok | n/a (no question). Smaug, Alibou: ok | ok | ok (d338c4e) | ok (no any-target sheet in a Duel: one target) | ok | n/a. Block sheet text: UI only, seated + Pod ok.
- R6-02 Siren Stormtamer, Spellskite, Deflecting Swat, Bolt Bend, Misdirection, Ricochet Trap, Hope-Ender Coatl: ok in all six. Spellstutter Sprite: ok | ok | ok | ok | seated ok, autopilot third seats n/a (existing design: only the faced opponent's autopilot counters) | n/a (same counter question as Hope-Ender, Remote-checked there).
- R6-03 Hedonist's Trove, Court of Locthwain, Brainstealer Dragon, Valgavoth, Dire Fleet Daredevil, Tinybones: n/a (needs an opponent's cards) | ok | ok | ok | ok | ok (in-process seat routing). Theater of Horrors, Warehouse Thief: ok in all six. Grolnok, Kefka: unchanged, ok in five, Remote n/a.
- R6-04 Crucible of Worlds, Conduit of Worlds, Glacierwood Siege, Titania, Hazezon, Muldrotha, Lurrus: ok in all six modes that apply (Pod seated too), Remote n/a (a land play / graveyard cast is local, no question to another device). Serra Paragon, Assemble the Players menu reasons: Duel seated + Pod seated ok (a person's menu only). Bonecrusher Giant, Brazen Borrower Adventure instant: Practice n/a (no opponent turn), Goldfish ok, Duel auto ok (the autopilot never casts it at instant speed), seated ok, Pod ok, Remote ok (3f25385).
- R6-05 Lazotep Sliver, Lazotep Chancellor, Mindless Conscription, Summons of Saruman, Witch's Mark, Ruthless Technomancer, Volo, Devastating Onslaught: ok in five, Remote n/a (no question reaches another device). Pursued Whale (tax missing), Amphin Mutineer, Wedding Ring: Practice n/a (needs an opponent, no crash), rest ok, Remote n/a.
- R6-06 Comeuppance (walker half), Banefire, Isengard Unleashed, Gisela, Temple Altisaur, Multiclass Baldric, Loyal Unicorn, Crystal Fragments // Summon: Alexander, Sokrates: ok in all six (Crystal Fragments transform: autopilot does not pay it).
- R6-07 Cone of Cold row 20: ok in five, Remote n/a. Gale's Redirection: Practice/Goldfish n/a (needs an opposing spell), Duel/seated ok, Pod ok for the faced opponent only (existing tryCounter rule), Remote ok. Wand of Wonder: ok | n/a (needs an opponent's library) | ok | ok | ok | ok. Journey to the Lost City: ok in all six. Delina: unchanged.
- R6-08 Silent Hallcreeper, Teval's Judgment, Breeches, Shadrix: ok in all six (Remote for Breeches/Shadrix by 439b20a6). Vindictive Lich, Balor: Practice/Goldfish n/a (needs an opponent), Duel auto/seated, Pod, Remote ok. Kolaghan's Command sheet-hiding: seated + Pod ok.
- R6-09 Teferi Master of Time -3, Talon Gates, Crystalline Resonance: ok in all six. Oubliette, Teferi's Protection, Hunted Horror: ok in five, Remote n/a (no question). Slip Out the Back, Ripples: ok in all six (ec5ecf8e).
- R6-10: n/a (tool only).

## Usage (get_session at archive; Sonnet medium unless noted)
| Session | Output tokens | Cache read | Cost USD | Context |
|---|---|---|---|---|
| R6-10 (Sonnet low) | 13,892 | 3,613,806 | 0.81 | 147k |
| R6-01 (at 18:51Z) | 31,540 | 10,286,930 | 1.82 | 186k |
| R6-05 | 62,053 | 18,069,072 | 3.34 | 253k |
| R6-07 | 54,191 | 15,263,049 | 2.82 | 256k |
| R6-08 | 68,545 | 15,283,798 | 3.17 | 265k |
| R6-09 | 49,968 | 12,596,625 | 2.64 | 247k |
| R6-02 | 83,967 | 21,910,725 | 4.01 | 312k |
| R6-03 | 90,500 | 27,453,996 | 4.60 | 305k |
| R6-06 (wave B, started by INT-R6) | 96,428 | 23,872,007 | 4.27 | 298k |
| R6-04 (wave B, started by INT-R6) | 51,952 | 14,402,962 | 2.68 | 249k |
| Work total (10 sessions) | 603,036 | 162,752,970 | 30.16 | |
| INT-R6 (claude-opus-5-5 medium, at 19:36Z, before the final turns) | 57,767 | 26,428,886 | 8.26 | 287k |
Round 5 for comparison: work $27.88 (12 sessions, avg $2.32), compile about $7. Round 6: work $30.16 (10 sessions, avg $3.02), compile about $9.

## Recommendations for round 7
Sources: the round-6 reports' KNOWN ISSUES / REMAINING WORK lists and the refreshed probe (docs/coverage/PROBE-ALL.md, R6-10 on v324). Re-probe on the round-6 live version before assigning (R6-05 found Devastating Onslaught's NOOP stale; R6-02 found Hope-Ender and Spellstutter already working).
| # | Area | Cards / subsystem | Files and sim.js regions | Why next |
|---|---|---|---|---|
| 1 | Battles + per-player attack limits (alone in combat0) | Battle type (Siege: Invasion of Zendikar, Invasion of Ikoria...: protector opponent, defense counters, attack a battle, flip); Chaos Dragon "can't attack those players"; planeswalker-only attack triggers and attack triggers with their own target sheet (R6-01 leftovers) | combat0 attack section, podGroups / g.podAssign, recordAttack, a new card type in analyze, decide.js attack/block sheets | R6-08 could not build Siege without a Battle type; R6-07's Chaos Dragon and R6-01's two leftovers all live in combat0. Moves the fingerprint (pod lines) if any built-in deck holds these. |
| 2 | Pod reach: removal and answers from every seat | pickRemovalTarget / removalTargets use g.opp only (R6-09 known issue 4); counterspells from autopilot third seats (R6-02); Gale's Redirection from a non-faced seat (R6-07); Pod sacrifice sheets for a non-focused seated opponent (R6-08) | pickRemovalTarget, removalTargets, tryCounter (r602PodOthers), phaseBest as the model | One general fix for four round-6 leftovers; today a pod autopilot aims removal and counters only at its faced neighbour. MOVES the fingerprint (pod lines, likely many): run alone or after 1. |
| 3 | Stack interaction part 4 | Green Slime, Nimble Obstructionist, Emerald Dragon (counter an ability by source filter); Stifle / Disallow from a person's hand in the ability window; "target player" (lose life / discard / draw) as a redirect lock; the double protect question (window then protectOne) | r505Window, r407Pick, r505Faces, protectOne, tryCounter1 | R6-02 leftovers; the window and r602 helpers exist now. Not in parallel with 2 (tryCounter). |
| 4 | Permissions part 3 | Grolnok, Evelyn, Haldan and Tinybones' stash (tc2ExilePerm) onto a.permits; yardCastTurn families (Zul Ashur, Gravecrawler, Brood...); homeOwner for an opponent's land played from exile (Court/Brainstealer); Brazen Borrower's flash front shown twice in the priority sheet; Adventure half of a flash card not selectable in the instant window | permitMatch / permitFits / permitSpent, tc2ExilePerm, responseAbilities, instantWindow, castAdventure | R6-03 / R6-04 leftovers; finishes the one-permission-system move. |
| 5 | Costs with X sacrifice / exile, and targeting taxes | Summons of Saruman flashback (exile X cards from your graveyard), Ruthless Technomancer {2}{B} sacrifice X artifacts, Pursued Whale "spells that target it cost {3} more", Amphin Mutineer encore + target locked on the stack; probe shape "As an additional cost to cast ~" (IGNORED: Titan's Presence, New Blood, Calamity...) | additional-cost parse, castCard0 cost path, targeting tax (Kopala-style), encore | R6-05 leftovers plus a probe IGNORED shape that shares the cost reader. |
| 6 | Copy and phasing part 2 (+ the Deck rider) | Crystalline Resonance copying a land or planeswalker; attachments controlled by another player phase with the host; a phased-out Resonance reverts on time; Slip Out the Back can target any creature (generic 'counters' target path offers only the caster's own: counterTarget + decide() 'counters'); The Deck of Many Things row-20 lose-the-game rider (leavePerm, owned here) | phaseOutPerm, 'resonance' case, beginTurn0 revert, counterTarget, leavePerm | R6-09 leftovers + R6-09's finding + R6-07's deferred rider: one owner for the leave/phase sites again. |
| 7 | Damage replacement order + prevention audit | Gisela's two replacements on one event (the affected player chooses the order), Isengard's "can't be prevented" against every prevention site (combat protection branches outside the mark loop), Crystal Fragments // Summon: Alexander autopilot pays the transform; probe SILENT shape "target creature gets -N/-N until end of turn" (Tragic Slip, Overkill, Defile) | r606* block, shieldPlayer0, hurtCreature, resolveCombatVs, autopilot activation list | R6-06 leftovers; the -N/-N SILENT shape is a real-looking bug in the top-25 list (7 lines). |
| 8 | Counters and copy-token shapes (probe top 25) | "~ enters with X +1/+1 counters" (33 NOOP: Walking Ballista, Endless One; check whether X=0 on the probe board first), modular (12), "create a token that's a copy of target" (22: Echo Storm, Replication Technique), copy target instant/sorcery (6: Fury Storm, Increasing Vengeance), adapt / Class levels (PROBE-LIMIT) | enters-with-counters path, modular on death, token-copy fx, copySpell | The biggest problem shapes in the refreshed probe; several may be probe-board limits, so the session proves each with a scenario test before changing the engine. |
| 9 | Energy and ETB counters | "When ~ enters, you get {E}{E}" (16 NOOP lines: Hexgold Slith, Voltstorm Angel...), "put a +1/+1 counter on each of up to two target creatures" (Rishkar), Squad Captain, Honored Dreyleader | energy counter on the player, ETB counter fx | Probe shapes 5, 12, 13, 21: next-largest NOOP families after 8. Not in parallel with 8 if both edit the counters fx. |
| 10 | Probe accuracy part 2 (tool only) | Give the probe an attack scene (WAIT attack triggers: R6-01's cards were all unmeasurable), an opposing-spell scene (Deflecting Swat, Misdirection, Gale's Redirection), an X>0 cast for "enters with X counters", and a graveyard / exile setup for permission cards; then re-run all cards | tools/engine/oracle-probe.js, docs/coverage | 31% of cards are WAIT and 8.5% PROBE-LIMIT: every round-6 session had to write its own scenarios because the probe could not see its cards. |
Not in parallel: 1 alone in combat0. 2 and 3 both touch tryCounter: 3 in wave B from 2's branch (or 2 without the counterspell part). 2 moves many pod fingerprint lines: merge it first and re-baseline. 6 owns leavePerm and the phase sites (nobody else edits them). 8 and 9 share the counters fx: 9 in wave B from 8, or split by file region in the briefs. 10 runs alone first (wave 0).

### Session plan for round 7
- Wave 0 (first, ~10 min): area 10, Sonnet low, tool only; its refreshed probe goes to every wave-A brief (worked well this round: sent per area, with "write a scenario for WAIT cards").
- Wave A, in parallel from the live version: areas 1, 2, 4, 5, 6, 7, 8: seven Sonnet medium sessions.
- Wave B from a parent's branch when it reports green: 3 from 2; 9 from 8. Two Sonnet medium sessions.
- Compile: one Opus medium session.
- Cost this round: work sessions $2.64-4.60 except R6-10 $0.81 and R6-01 $1.82 (avg $3.02, round 5 avg $2.32: round-6 sessions ran the full engine check before reporting, which costs more and found its reds before the merge). Keep about ten cards per session.

### Process changes learned while merging (round 6)
(a) Green-before-report worked: no red reached the compile session this round (round 5 had three). Every owner ran GitHub's engine check first; two (R6-07, R6-03) caught a red there (rules-batch22, rules-batch12) and fixed it before reporting. Keep the rule.
(b) Matrix gaps still came in five of ten reports ("same code path", "shared sheets", "not tested separately"). Each fix was a quick test-only commit (5-10 min), but it should be in the brief explicitly: "same code path / shared sheet counts as not tested; write the check". Put this sentence in every brief.
(c) The compile session should push at batch boundaries only, but every push cancels the previous CI run (concurrency) and the Stop hook forces a push at every turn end: three runs were cancelled this round. Wait for the running "engine" check before pushing again (gh api .../check-runs until completed), as done from batch 4 on; a combined green is then always on a known head.
(d) Fingerprint by union: when several branches move the same pod lines, compare the combined --olog diff against the union of the reported changed lines instead of a hash (batch 6 here: pod 0/2/4/6, match 3/4/6/7, log 4 = exactly the union).
(e) Times in a compile note must come from `date -u`, not estimates (this note's early times before 18:58Z were estimated).
(f) Wave B started immediately from the parent's report (R6-06 1 minute after R6-01, R6-04 within 5 minutes after R6-03); both finished in about 20-25 minutes, so the whole round took about 75 minutes of work-session time.
(g) The probe summary per area saved real work: R6-02 and R6-05 confirmed probe NOOP/SILENT verdicts were stale (Hope-Ender, Spellstutter, Devastating Onslaught) in minutes instead of rebuilding them.

## Final state (19:44Z)
- claude/merge-r6 @ 708727df: live v327 (b880d66a) + all ten round-6 branches (R6-01..R6-10, wave B R6-04 and R6-06 included) + README rows + this note. GitHub run 47186862623 on 708727df: engine + shards 1-4 success, plan success; windows (run 47186862865) success. The commit after it adds only this section.
- Local on the same code: 27 + 47 engine files across batches 7-8 pass, ui r6-04 / r5-02 / teach-364 pass, every-default-sweep bad 0, fingerprint 189021f8891fd5a8821dee61ae3c9662 (vs v327: pod 0/2/4/6, match 3/4/6/7, log 4 only = round-6 union).
- fastest.json not touched by anyone this round (fastest-duel 10/10 on every batch).
- All ten work sessions archived (R6-10 Sonnet low; the other nine Sonnet medium). Delivered to MAIN 8 with the final report; no PR, no merge into the default branch.
