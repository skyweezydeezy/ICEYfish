# INT-R5: round-5 integration (compile and test)

Role: TASK session, integration for round 5. Reports to MAIN 8 (session_01K5kL4WGf8d8A1DrwairbeA).
Session model: Opus medium (CLAUDE.md, owner 2026-12-03 11:25Z).
Branch: `claude/merge-r5`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 8c0bc26f (Version 320).
Method, batch tests and lessons copied from docs/agents/INT-R4.md (on claude/merge-r4).

## Job
Merge the round-5 branches (`claude/r5-NN-<area>`, from 8c0bc26f; tests `tests/engine/r5-NN.test.js`; notes `docs/agents/r5-NN.md`)
in dependency order (4a combat before 6 damage; 1 before 2; 4a before 4b), test each batch, push only at batch boundaries,
check GitHub "Tests" with gh api. No PR, no merge into the default branch: MAIN does that.
Per batch, one command: each merged branch's own test file(s); `node tests/run.js fastest-duel`;
`node tools/every-default-sweep.js` (bad 0); `node tools/autopilot-fingerprint.js /home/user/iceyfish <out> --olog`.
Baseline fingerprint (v320): a9087874bd3ac628b3da104e96ca17f0. Only 4a is expected to move it.
tests/README.md rows: work sessions put the row text in their report; INT-R5 adds them. sim.js conflicts: keep both sides.
Never regenerate decks/fastest.json in full (only `--only=<deck>`). Never edit version.js or the sw.js VERSION line.
Card rule: every report's matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote); gaps go back.

## Roster
Wave A from MAIN 8, 11:48Z; restarted 12:16-12:18Z with new ids (the first nine never started: short hash rejected at clone) (all Sonnet medium, from 8c0bc26f; report to INT-R5 only).
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R5-01 | session_01K5kL4VstQrtpQpNFskTSCA | claude/r5-01-perms | Permissions list (shared cast code); parent of R5-02 | Complete 12:32Z, merged; MAIN told (R5-02 from ff43d81) |
| R5-03 | session_01K5kL4WXbYczFePXjdZzd6D | claude/r5-03-cycle | cycle/discard events | Complete 12:23Z, merged; seated sheet + Remote gap closed 12:27Z (e76d591), merged |
| R5-04a | session_01K5kL4VzLMwa34RvrQ73thp | claude/r5-04a-podcombat | Pod combat engine+autopilot; MOVES the fingerprint; parent of R5-04b | Complete 12:31Z, merged; MAIN told 12:32Z (R5-04b from 471bb07) |
| R5-05 | session_01K5kL4XB91jFjHag5pgehLJ | claude/r5-05-stack | stack leftovers | Complete 12:32Z, merged |
| R5-06 | session_01K5kL4Yc1m3ZxjfDzn3p7D8 | claude/r5-06-prevent | prevent/replace non-combat damage (merge after 04a) | Partial 12:26Z, merged after 04a |
| R5-07 | session_01K5kL4VupW4creHm7R8X2Eh | claude/r5-07-flicker | bounce/phase/flicker | Complete 12:24Z, merged |
| R5-08 | session_01K5kL4ZU456cdWAxTNcYE58 | claude/r5-08-dice | dice and library | Complete 12:26Z, merged |
| R5-09 | session_01K5kL4WPuTBmGbXzCGyzo9B | claude/r5-09-modal | modal/Spree/Escalate/pawprint | Partial 12:26Z, merged |
| R5-10 | session_01K5kL4XZNjiu2AyfQXhYw21 | claude/r5-10-tokens | token creation gaps | Partial 12:23Z, merged |
| R5-04b | session_01K5kL4VfFtqd8siFUDz3PSe | claude/r5-04b-seatedatk (from 471bb07a) | seated attack assignment (g.podAssign) | Complete 12:41Z; r4-01 fix 12:47Z (64ced07); merged |
| R5-02 | session_01K5kL4XryePuEKRZQ2ygRA5 | claude/r5-02-adventure (from ff43d81a) | Adventure / cast from exile; also versus.js graveyard-land menu (G.playYardLand) | Complete 13:35Z, merged; rules-batch53 fix 13:37Z (1a77980), merged |
| R5-11 | session_01K5kL4VQoFFGKYuidGmCp1k | claude/r5-11-gaps (from c9fc93f9) | matrix gaps (owner request via MAIN): Galestrike Pod+Remote, Seasons Pod+Remote, Plundering Barbarian seated+Pod, countered Adventure | Complete 14:31Z, merged |
Wave B: when R5-01 reports, send MAIN one line (branch + commit) -> R5-02 (Adventure / cast from exile) from it; same for R5-04a -> R5-04b (seated attack assignment). R5-01 Partial -> its rest is a wave-B session too.
Probe check of the round-4 recommendation card lists (Serra Paragon ... Gorion, 27 names): none passes on live yet, so no session was told to drop a card.

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/blissful-clarke-dyp415 (MAIN bundle items) | 3607b07d, 5e124a05, 976be952 | n/a | CLAUDE.md (MAIN 8 id, compile session on Opus; automated MAIN hand-over rule); pages.yml cron 43 -> 47 (workflow only) |

| claude/r5-03-cycle | c483ee7c | r5-03 54/54 | clean; README row added; fingerprint unchanged (as reported). Crystalline Resonance not built (next round) |
| claude/r5-10-tokens (Partial: amass etc. next round) | bb2eb24e | r5-10 37/37 | clean |
| claude/r5-07-flicker | fd370d24 | r5-07 28/28 | clean; new decide.js `what` texts phaseMany/bounceMany |
| claude/r5-08-dice | 8a2a977c | r5-08 60/60 | clean |
| claude/r5-09-modal (Partial: Siege, not-chosen-before, each-mode-different-player) | b0390c54 | r5-09 27/27 | clean; decide.js 'mode' sheet paw branch |
| claude/r5-03-cycle (gap fix: seated pay sheet, Remote) | e76d5917 | r5-03 94/94 | test file only |
| claude/r5-04a-podcombat | 471bb07a | r5-04a 14/14 | clean; moves the fingerprint to 2ff6e48a (= reported: pod lines only) |
| claude/r5-06-prevent (Partial: Comeuppance planeswalker half; list in report) | df636643 | r5-06 65/65 | clean after 04a; exports hurtCreature in api |
| claude/r5-01-perms | ff43d81a | r5-01 89/89 (reported) | clean; renames yardCastable/topCastSrc to *0 + wrappers; one app.js line |
| claude/r5-05-stack | 153c76af | r5-05 47/47 (reported) | clean; tryCounter wraps tryCounter1; decide.js facePlayer option |
| claude/r5-04b-seatedatk (incl. r4-01 Siegebreaker test update) | 64ced07c | r5-04b 10/10, r5-04a 14/14 | clean; fingerprint 2ff6e48a -> 6af4a35a (= reported: declare-event log wording only); fixes decisions.test.js red from 04a |
| claude/r5-02-adventure | c0c21c5b, then 1a77980b | r5-02 59/59, ui r5-02 9/9 | clean; versus.js; fastest.json --only=friendship-is-magic (seed 13744, turn 6); fingerprint -> e7c16173 (R5-02's pod 4/6, match 6/7, gf veyran lines on top of 04b); 1a77980 = topCastable wrapper (topCastable0) for library permits + rules-batch53 check on a.permits |
| claude/r5-11-gaps | 8e54cb4b | r5-02 82, r5-07 36, r5-09 47, r5-10 51 | fast-forward; one sim.js line (a modal mode whose only effect is "destroy target X" is not offered with no X on any battlefield); fingerprint unchanged |

## Test status
Base (8c0bc26f + bundle item): fastest-duel 1 file pass, every-default-sweep bad 0, fingerprint a9087874bd3ac628b3da104e96ca17f0 (= expected).
Step 0, all-cards probe re-run on live (a37ea769): 7,377 cards, 15,330 lines; problem cards 2,511 -> 2,324 (31.5%); cards fully EXECUTED 676 -> 728; SILENT cards 312 -> 254, IGNORED 680 -> 527, PARTIAL 320 -> 283; 0 hangs, 0 crashes. 6,327 csv rows.

Batch 1 (+R5-03), 12:25Z: r5-03 pass, fastest-duel 10/10, sweep bad 0, fingerprint a9087874 (unchanged).
Batch 2 (+R5-10, 07, 08, 09), 12:30Z: r5-03 54, r5-07 28, r5-08 60, r5-09 27, r5-10 37, fastest-duel 10; neighbours modes-a 75, modes-b 156, modes-c 128, modes309 29, stack-model 16, named-tokens 10, token-copies 5, loaded-dice 26, tokens 43: all pass. Sweep bad 0. Fingerprint a9087874 (unchanged, as all four reported).
Matrix gaps kept for MAIN (multi-mode proven, not sent back): Galestrike Pod/Remote not tested; Seasons Remote partial (seat only), Pod partial; Plundering Barbarian seated/Pod not tested (it was already working on live).
Batch 3 (+R5-03 fix, R5-04a, R5-06), 12:36Z: r5-03 94, r5-04a 14, r5-06 65, r5-07 28, r5-08 60, r5-09 27, r5-10 37, r4-04 149, r4-05 21, r4-07 60, fastest-duel 10, attach-double-combat 4, eng-combat2 42, full-support-combat 43, loyalty-cost 5, loyalty-menu 16, loyalty-program 66, planeswalker-extras 39, pod-rehearsal 11, pod-target 43, pod 23, t144-loyalty 6, timing-combat-phases 2: 23 files, 0 failed. Sweep bad 0. Fingerprint 2ff6e48a3c7e0dc6188b742ee3054334 = R5-04a's reported hash (R5-06 leaves it unchanged, as reported).
Batch 4 (+R5-01, R5-05; all wave A in), 12:38-12:55Z, FULL local engine suite: 528 ok, 3 FAIL: decisions.test.js 87/88 (R5-04a alone; fixed by R5-04b), r4-01.test.js 190/191 (Siegebreaker pod check out of date after R5-04a; R5-04b updated it), rules-batch53.test.js 30/32 (R5-01: Fortune Teller's Talent moved to a.permits; G.topCastable ignores library permits, real caller at the sacrifice-for-mana fallback; sent to R5-02, R5-01 archived). Sweep bad 0, fingerprint 2ff6e48a (R5-01, R5-05 unchanged, as reported). Bisected with worktrees at each merge point and branch tip.
Batch 5 (+R5-04b), 12:57Z: r5-04a 14, r5-04b 10, r4-01 191, r4-05 21, decisions 88, pod 23, pod-target 43, pod-rehearsal 11, eng-combat2 42, full-support-combat 43, planeswalker-extras 39, fastest-duel 10: all pass. Sweep bad 0. Fingerprint 6af4a35ad6c9ef263978e0ab69998500 (= R5-04b's reported).

Batch 6 (+R5-02 c0c21c5), 13:36-13:55Z, FULL local engine suite: 536 ok, 1 FAIL rules-batch53 30/32 (known, R5-01). UI: r5-02 9, priority 39, cardview 16, land-abilities 6. Sweep bad 0. Fingerprint e7c161736cc897cca7925700de3c9cb5: vs 6af4a35a only pod 4, pod 6, match 6, match 7, gf veyran changed = exactly R5-02's reported lines.
Batch 7 (+R5-02 fix 1a77980, ALL ELEVEN IN), 13:58Z: rules-batch53 32, r5-01 89, r5-02 59, review297 12, fastest-duel 10. Sweep bad 0. Fingerprint e7c161736cc897cca7925700de3c9cb5 (unchanged by the fix).

GitHub on c9fc93f9 (all eleven + bundle item): Tests (engine) run 47123215412 success; Launch check (windows) 47123215541 success.
Batch 8 (+R5-11), 14:35Z: r5-01 89, r5-02 82, r5-03 94, r5-04a 14, r5-04b 10, r5-05 47, r5-06 65, r5-07 36, r5-08 60, r5-09 47, r5-10 51, modes-a 75, modes-b 156, modes-c 128, modes309 29, decisions 88, fam-1 609, fam-2 408, fam-3 65, fam-4 316, rules-batch53 32, fastest-duel 10: 22 files, 0 failed. Sweep bad 0. Fingerprint e7c161736cc897cca7925700de3c9cb5 (unchanged).

## Open failures
None locally. GitHub on the final head: see Final state.

## Next action
See Final state.

## Final report (round 5)
Base 8c0bc26f (Version 320) + MAIN bundle items (CLAUDE.md 3607b07d, 5e124a05; pages.yml cron 976be952, merged before MAIN's "skip it" arrived: same commit, no conflict).
Twelve work branches merged (9 wave A, 2 wave B, R5-11 gap fill). No sim.js conflict in the whole round (every branch added new lines); tests/README.md rows written by INT-R5 only, no conflict.
Fingerprint: a9087874 -> 2ff6e48a (R5-04a: pod lines only) -> 6af4a35a (R5-04b: declare-event log wording) -> e7c161736cc897cca7925700de3c9cb5 (R5-02: pod 4, pod 6, match 6, match 7, gf veyran: Veyran's Brazen Borrower now casts Petty Theft). Every change matched the owner's report line for line (--olog files diffed).
fastest.json: only `--only=friendship-is-magic` (R5-02, seed 13744, still turn 6; its vs second-draw win stopped replaying because second-draw holds Brazen Borrower).
Three reds were found only by the compile session's full local run, each in a test file outside the owning branch's own check: decisions.test.js (R5-04a; fixed by R5-04b's podSeat), r4-01.test.js Siegebreaker pod (R5-04a; old assertion, R5-04b updated it), rules-batch53.test.js (R5-01: topCastable ignored library permits, real caller in the sacrifice-for-mana fallback; R5-02 added the topCastable wrapper). Owners found by bisecting with worktrees at each merge point and branch tip.

### Card matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote), after R5-11
- R5-01 Serra Paragon, Kagha, Nalia de'Arnise, Assemble the Players, Fortune Teller's Talent, One with the Multiverse, Walk-In Closet, Urabrask III, Invoke Calamity, Conspiracy Theorist: ok | ok | ok | ok | ok (auto+seated) | n/a (no question reaches another device). Intellect Devourer: n/a | n/a | ok | ok | ok | not tested. Melek: unchanged, checked in Practice and Duel auto.
- R5-02 Bonecrusher Giant, Lovestruck Beast: ok in all five, Remote n/a (no new question kind); Murderous Rider, Brazen Borrower: Practice n/a (needs an opponent permanent), rest ok; Rimrock Knight: timing only, NOT ok; Gorion, Lozhan, Rishkar's/Baral's Expertise, Light Up the Stage: ok where they apply. Countered Adventure: Duel auto/seated ok, Pod ok, Remote not tested.
- R5-03 Drake Haven, Faith of the Devoted, Lightning Rift: ok | n/a (no cycling opponent at the goldfish table) | ok | ok (pay sheet) | ok | ok (two devices). Sefris wheel: ok | n/a | ok | ok | ok | not tested. Crystalline Resonance: not built.
- R5-04a/04b Pod split mechanism, non-faced planeswalker, Mardu Siegebreaker; seated attack assignment: ok in every mode that applies (Practice n/a: no opponent; Remote: the seat's own decide(), not over a real network).
- R5-05 Emissary of Grudges, Wyll's Reversal, Radiant Performer (vs abilities, player targets), countered disturb: Practice no-crash only, rest ok incl. Remote. Commandeer: Duel/seated/Pod ok, Remote not tested.
- R5-06 Selfless Squire, Comeuppance (planeswalker half PARTIAL), Obscuring Haze, Deflecting Palm, Mutational Advantage: ok in all six; Phyrexian Vindicator, Guardian Naga, The Mindskinner: Practice n/a, rest ok.
- R5-07 Guardian of Faith: ok in all six; Baral's Expertise bounce: Practice n/a, rest ok; Galestrike: Practice n/a, Goldfish/Duel/seated ok, Pod ok and Remote ok (R5-11).
- R5-08 Contact Other Plane, Recruitment Drive, Cone of Cold (row-20 rider partial), Myrkul's Edict, Thunderwave, The Deck of Many Things (row-20 rider partial), Loyal Warhound: ok | ok | ok | ok | ok | n/a (no question); Nothic, Iron Mastiff: Practice n/a, rest ok.
- R5-09 Seasons (Burrow, Weaving, Loss, Gathering): ok | ok | ok | ok | ok (all four, R5-11) | ok for Burrow and Loss, Weaving/Gathering same sheet path not run separately.
- R5-10 Slaughter Specialist, Hunted Lammasu, Gluttonous Troll: ok in five, Remote n/a; Hunted Horror: tokens ok, protection from black missing (partial); Plundering Barbarian: ok in five (seated and Pod by R5-11), Remote n/a.

### Usage (get_session 14:35Z; work sessions claude-sonnet-5-5 medium, all archived except R5-11 idle)
| Session | Output tokens | Cache read | Cost USD | Context |
|---|---|---|---|---|
| R5-01 | 104,711 | 22,290,537 | 4.26 | 308k |
| R5-02 | 99,308 | 39,467,965 | 6.03 | 336k |
| R5-03 | 24,921 | 5,754,916 | 1.22 | 162k |
| R5-04a | 39,872 | 6,554,403 | 1.77 | 194k |
| R5-04b | 26,354 | 6,235,441 | 1.52 | 174k |
| R5-05 | 73,350 | 18,115,121 | 3.36 | 269k |
| R5-06 | 48,945 | 9,421,447 | 2.23 | 216k |
| R5-07 | 26,607 | 5,989,478 | 1.28 | 167k |
| R5-08 | 36,705 | 4,722,928 | 1.52 | 186k |
| R5-09 | 45,962 | 9,998,759 | 2.00 | 198k |
| R5-10 | 13,631 | 2,676,602 | 0.70 | 138k |
| R5-11 | 35,014 | 11,100,812 | 1.99 | 195k |
| Work total | 575,380 | 142,328,409 | 27.88 | |
| INT-R5 (claude-opus-5-5 medium, at 14:35Z, before the final turns; final figure in the report to MAIN) | 43,230 | 21,026,762 | 6.50 | 241k |
Round 4 for comparison: work sessions $42.72 (10 sessions, avg $4.27), compile $11.15 (Fable, ~45 wake-ups). Round 5: work $27.88 (12 sessions, avg $2.32), compile about $7.

## Recommendations for round 6
Sources: the round-5 reports' remaining-work lists, the refreshed probe (docs/coverage/PROBE-ALL.md, a37ea769; re-run it on the round-5 live version before assigning: three sessions found probe verdicts stale or false).
| # | Area | Cards / subsystem | Files and sim.js functions | Why next |
|---|---|---|---|---|
| 1 | Attack triggers per defender | annihilator, "whenever ~ attacks you/a player", Sarkhan's Dragon ping, Ravens, Smaug, Alibou: fire against the attacker's `attackTo`, not g.opp; block sheet shows attackTo | combat0 (attack-trigger section), recordAttack, podGroups, decide.js block text | R5-04a/04b leftover; Pod attacks now split, triggers do not follow. Moves the fingerprint (pod lines). |
| 2 | Stack interaction part 3 | Siren Stormtamer, Spellskite, Bolt Bend, Deflecting Swat, Misdirection on abilities; Hope-Ender Coatl / Spellstutter cast-trigger counters | r505Window, r407Retarget/r407Pick, tryCounter/tryCounter1 | R5-05 leftover; window now exists, cards are SILENT in the probe |
| 3 | Exile-held play permissions (family 11) | Hedonist's Trove, Valgavoth, Theater of Horrors, Kefka, Tinybones, Grolnok, Brainstealer Dragon, Court of Locthwain, Warehouse Thief; Dire Fleet Daredevil any opponent in a Pod | permitMatch ('exile' zone), castCard0, heldBy (Intellect Devourer pattern), grantPlay | R5-02's recommendation: one mechanism for "cast from exile with a permission" |
| 4 | Older permissions onto a.permits + menu reasons | Crucible of Worlds, Muldrotha, Lurrus (landsFromYard / muldrotha / lurrus flags), greyed-with-reason for library permits, Adventure at instant speed for a person (RESPOND) | permitMatch, yardCastable/topCastSrc wrappers, versus.js addViewerActions, decide.js | R5-01/R5-02 leftovers; removes a second permission system |
| 5 | Amass and Role/copy tokens | Lazotep Sliver, Lazotep Chancellor, Mindless Conscription (amass triggers); Witch's Mark, Summons of Saruman, Ruthless Technomancer, Pursued Whale, Amphin Mutineer, Wedding Ring, Devastating Onslaught, Volo's Journal | case 'amass', token fx, trigger kinds | R5-10 leftover (it stopped at the size cap) |
| 6 | Damage prevention part 2 | Comeuppance's planeswalker half, Banefire (X>=5 can't be prevented), Gisela, Temple Altisaur, Loyal Unicorn, Multiclass Baldric, Crystal Fragments, Isengard Unleashed, Sokrates | r506Player/r506Creature, damageOpp, hurtCreature, planeswalker damage path | R5-06 leftover; the hook exists |
| 7 | Dice part 2 and riders | Journey to the Lost City, Gale's Redirection (15+ exile-and-cast), Wand of Wonder, Chaos Dragon, Delina; Cone of Cold row-20 enter-tapped, Deck of Many Things row-20 lose-the-game | d20x rows, rollRows2, leavePerm (rider) | R5-08 leftover; reader is general now |
| 8 | Modal part 2 | Siege cards, "choose one that hasn't been chosen" (Silent Hallcreeper, Teval's Judgment, Breeches), each-mode-a-different-player (Balor, Vindictive Lich, Shadrix); modal sheet hides every mode with no legal target (R5-11 did destroy-X only) | parseEffects mode lines, modal choice, pawprint helpers, decide.js 'mode' | R5-09 / R5-11 leftovers |
| 9 | Phase-out migration + copy effects | move Teferi Master of Time, Talon Gates, Oubliette, Teferi's Protection onto phaseOutPerm (attachments go with the host); Crystalline Resonance (become a copy, keeps its own ability); Hunted Horror's protection on tokens | phaseOutPerm, removePerm sites with g.phased, become-a-copy code (R4-08) | R5-07 / R5-03 / R5-10 leftovers; one owner for the long shared phase lines |
| 10 | Probe accuracy (tool only) | oracle-probe: case-insensitive event match (Plundering Barbarian "Create" false SILENT), re-probe families 7, 10, 11, 16 (stale NOOP/WAIT: Rishkar's, Baral's, impulse draw, Confluences, Spree, Escalate already ok), then re-run all cards | tools/engine/oracle-probe.js only, docs/coverage | three round-5 sessions spent time on cards already working |
Not in parallel: 1 alone in combat0 (nothing else in combat0 that round). 6's planeswalker half touches walker damage (R5-04a's loyalty-from-damage): run 6 after 1, or 6 without the walker half in wave A. 3 and 4 both change permitMatch and the cast path: 4 in wave B from 3's branch (as R5-02 followed R5-01). 2 alone on r407*/tryCounter. 7's lose-the-game rider touches leavePerm and 9 touches the phase/leave sites: 7 without that rider in wave A, rider in wave B or next round. 10 runs alone first (tool only, ~$1).

### Session plan for round 6
- Wave 0 (first, ~20 min): area 10, Sonnet low, tool only; its refreshed probe goes into every brief.
- Wave A, in parallel from the live version: areas 1, 2, 3, 5, 7 (no leavePerm rider), 8, 9: seven Sonnet medium sessions.
- Wave B from a parent's branch when it reports: 4 from 3; 6 from 1. Two Sonnet medium sessions.
- Compile: one Opus medium session (this round: about $7, 12 branches, under 25 wake-ups).
- Size cap held this round: one subsystem or about ten cards. Sessions cost $0.70-6.03 (avg $2.32 vs $4.27 in round 4); the two dearest were R5-02 (wave B + fix + UI test) and R5-01 (13 cards + a shared mechanism). Keep 5 to ten cards; split if the list is longer.

### Process changes learned while merging
(a) Every work session's combined check must include the FULL engine suite (`node tests/run.js`, ~17 min locally with 4 jobs), or at least every test file that names a function it touched: all three reds of the round were in other files (decisions, r4-01, rules-batch53) that the owners' own checks never ran, and each owner reported green.
(b) MAIN should not archive a session until the compile session's full run on its branch is green: R5-01 and R5-04a were archived within minutes, so their fixes went to their wave-B children (worked, but only because children existed).
(c) Ask for the full matrix before the report (n/a needs a reason): the gaps cost one extra session (R5-11, $1.99) and an hour of the bundle.
(d) Diff the fingerprint per line (`--olog` output files, pod / match / gf / log): every hash change this round was checked line by line in one step; put the changed-line list in each report (R5-04a, R5-04b and R5-02 did).
(e) Bisect a red with git worktrees at each merge point and branch tip (parallel, ~2 min) instead of reading diffs.
(f) The Stop hook ("unpushed commits" / "uncommitted changes") forces a push at the end of every turn, which fights "push only at batch boundaries" (it caused 4 extra pushes and cancelled runs this round). Either let the compile session's branch be exempt, or the compile session keeps every note edit for the batch commit (I did so after the first two).
(g) tune-pool-failure.test.js passes in 173 s locally but timed out at 300 s once on GitHub (R5-02's PR run): raise its cap or split it (the test audit's job).
(h) session source_revision must be a pushed branch name, not a short hash: the first nine sessions never started.

## Final state
- Teach #356 (The Wandering Emperor, PR #358 head 4542c013, incl. MAIN's CLAUDE.md + pages.yml items) merged 15:33Z at MAIN's request; then live Version 321 (bf3af910: version.js only) merged 16:05Z. Head pushed after this note.
- Full local engine suite on bdf7dfcd (all twelve + Teach #356): 534 files ok, 0 failed (teach-356 39). Sweep bad 0. Fingerprint e7c161736cc897cca7925700de3c9cb5 (unchanged by Teach #356).
- GitHub: d29fa3ec (all twelve) Tests 47128828855 success, Launch check 47128828954 success. bdf7dfcd Launch check 47139935938 success; Tests 47139935940 failed ONLY on tune-pool-failure.test.js "timed out (300s)" (533 of 534 files ok; the same file passes locally in about 170 s; the flake R5-02 also saw). Not re-run: superseded by the Version 321 merge push.
