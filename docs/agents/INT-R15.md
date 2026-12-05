# INT-R15: round-15 integration (compile and test)

Role: TASK session, integration for round 15 (INT-R15), session_01K5kL4YP3R5JyMTGvEE7GXE, Opus medium. Reports to MAIN 11 (session_01K5kL4VhLQxmDmpTcJzyqm6).
Branch: `claude/merge-r15`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 96810ab6 (Version 366).
Plan: the owner's round-15 scope (PROJECT_STATE.md 2026-12-04 10:41Z / 10:47Z entries) + docs/agents/INT-R14.md recommendations. Briefs: docs/agents/R15-BRIEFS.md (commander's intent, mission, COA).

## MDMP (abbreviated)
- Mission: eight Sonnet work sessions from v366 close the built-in decks' open probe lines (66 NOOP, 1 SILENT, 8 Pony PARTIAL) and build the Teach / preview / scaffold tools, plus ~10 top-3000 cards; one branch to MAIN 11.
- COAs: A cards only (decks + Pony + top-3000); B tools only; C both, in two waves. Wargame: A leaves "testing process for new cards" undone; B leaves the decks' gaps open; C risks merge conflicts in sim.js, but only 02 / 05 / 07 / 08 touch it, and the hot spots are owned. Chosen: C.
- Merge order: 01, 03, 04 any time (tools); 05 before 02 / 07 / 08 where they touch player-lock / damageOpp (else any order); 06 after 03; 08 after 01.

## Roster
| Id | Session | Branch | Area | Wave | Status |
|---|---|---|---|---|---|
| R15-01 | session_01K5kL4XZccs8pQFtUj3kgtd | claude/r15-01-deckprobe | deck watch list, probe side (tool) | A | Verified, archived |
| R15-02 | session_01K5kL4XAngPodiqEtfVNkkf | claude/r15-02-pony | My Little Pony cards | A | Verified, archived |
| R15-03 | session_01K5kL4Zm1HhDP8nUkttU51W | claude/r15-03-teachprobe | Teach-issue probe workflow | A | Verified 0685a993, archived |
| R15-04 | session_01K5kL4ZXgrGTcU9p3jvvYQX | claude/r15-04-scaffold | six-mode scaffold + test hygiene | A | Verified 661341dd, archived |
| R15-05 | session_01K5kL4WKnuGtfWDm6HVmehy | claude/r15-05-lists | shared-helper lists + cast-time targets | A | Verified, archived |
| R15-07 | session_01K5kL4Va8KfHZnngYF1ooQL | claude/r15-07-top3000 | top-3000 unread cards | A | Verified, archived |
| R15-06 | session_01K5kL4WgLAU2N6ThG27UygG | claude/r15-06-preview | pre-teach preview sets | B (from 03) | Verified, archived |
| R15-08 | session_01K5kL4XwRYmGCBxxjZ5vQpi | claude/r15-08-deckgaps | built-in deck real gaps | B (from batch 3) | Verified 68e3b362 (Partial), archived |

## Test status
- 04:09Z started. Base v366 (96810ab6). Baseline in worktree at 96810ab6: fingerprint a36ab3a41d0fdc18d34e27b062e113fc. Sweep running.
- 04:20Z oracle-probe --all-decks on v366: 1611 cards; NOOP 66, PARTIAL 8 (+ Song of the Dryads, Worldgorger Dragon = 10 watch-list PARTIAL lines incl. the 8 Pony), SILENT 1 (Life from the Loam, Dredge 3). preteach.js 3000: 36 cards need teaching.
- 04:13Z wave A started (Sonnet medium, from claude/merge-r15 @ d52c4de7 = v366 + briefs): R15-01, 02, 03, 04, 05, 07.
- 04:15Z baseline sweep (worktree 96810ab6): bad 0, 3213 turns, 10733 questions; counter 2081, resolve 2072, pay 1797, priority 1619, may 590, target 562, color 389, search 329, discard 290, protect 182, arrange 169, explore 124, x 98, mode 97, instant 86, shock 68, tax 44, sacrifice 43, ringbearer 39, imprint 28, land 12, tribe 9, player 3, combo 2 (= INT-R14 final). Fingerprint a36ab3a41d0fdc18d34e27b062e113fc (v366; differs from R14 final f2a71c2a by the v349-v366 merges).
- 04:24Z Version 367 (616e5cdf: Teach #423, #425 Bridge commander tax) live; merged into claude/merge-r15. v367 baseline (worktree 616e5cdf): fingerprint a36ab3a4 = v366; sweep = v366 (bad 0, 3213 / 10733, every kind equal); deck probe NOOP 67 (+ Wolfbriar Elemental kicker tokens, sent to R15-01), SILENT 1 (Life from the Loam), PARTIAL 8 Pony + 2. Wave B starts from heads that include v367; work branches merge v367 before reporting.
- 04:27Z MAIN 11: owner rule for this batch: nothing to the default branch until all is finished, then ONE update (MAIN combines merge-r15 + PRICE-HIST + Teach #422). INT-R15 opens no PR (unchanged).
- 04:30Z R15-03 Complete 0685a993 (engine green; base d52c4de + v367). card-verdicts.js (parseTeachIssue / verdictsFor / toMarkdown; statuses ok / gap / unmeasured / not-found), teach-comment.js, NEW .github/workflows/teach-probe.yml (issues opened/edited, title "Teach:", issues: write, GITHUB_TOKEN only, issue read from the event file), r15-03.test.js 31 checks, GitHub API mocked + fetch guard. oracle-probe.js not edited. Merged (batch 1), clean; r15-03 31/31 locally. Sweep / fingerprint = v367 baseline by construction (no goldfish/ diff). matrix n/a (tool).
- 04:31Z wave B: R15-06 started from claude/r15-03-teachprobe @ 0685a993.
- 04:33Z R15-04 Complete 661341dd (engine green; base d52c4de). tools/new-card-test.js (six-mode skeleton, labels matrix-check reads; unfilled TODO fails), r15-04.test.js 20 (Control Magic, Wave Goodbye), docs/NEW-CARD-TESTS.md; desktop-viewer speed test seeded; sheet-viewer expects 2 shop links; oracle-probe-decks split into oracle-probe-decks / -decks2 (checks moved to tools/engine/oracle-probe-decks-part.js unchanged). Merged (batch 2), clean. Worktree batch 2 (v367 inside): r15-03 31, r15-04 20, oracle-probe 8, oracle-probe-decks 2 (27 s), oracle-probe-decks2 2 (28 s); UI desktop-viewer 24/24, sheet-viewer 11/11; matrix-check r15-04: 2 cards 0 gaps. Sweep / fingerprint = baseline by construction (no goldfish/ diff). Known: stale queue line Aven Interrupter (plotted) to delete at queue regeneration; timings.json has no entry for the new half.
- 04:33Z R15-05 Partial e395f63 (engine green; base d52c4de). (i) r703PlayerFx / r803Self = .some() over PLAYER_LOCK / SELF_LOCK; damageOpp hooks = DAMAGE_OPP_PRE (2) / DAMAGE_OPP_POST (6); (ii) CAST_LOCK list read by lockableBase: Dizzy Spell, Windswift Slice, Soul's Fire, Bite Down, Spectacular Showdown, Clever Concealment now pick at cast. 80 checks. Remaining: Comet Storm, Grey Host (moved to R15-08). Known: Soul's Fire at a player in a Pod picks the seat at resolution.
- 04:34Z R15-02 heads-up (9acd334, not a report): shared lines sw.js SHELL (+ art-tags.json), decide.js TARGET_WORDS (+ r1502Stare), sim.js lockable term r1502Lockable and several gates; edits rules-batch13 / teach-ct52f pins and t145-known-partial.txt. Asked to merge merge-r15 and move r1502Lockable onto CAST_LOCK before reporting.
- 04:36Z R15-07 Complete 4722b27d (engine green; base d52c4de; later 75b087b2 = v367 merge only, not taken). 8 cards: Drumbellower, Relentless Assault, Seize the Day, Jumbo Cactuar, Spectacular Spider-Man, Marionette Master, Wear Down, Starfall Invocation (fx untapAttacked, wrathGift; removal.giftOnly line; selfFly gate; artYard trigger line). preteach 3000: 36 -> 28. 111 checks. Skipped (manaUnits): Caged Sun, Chromatic Star, Eternity Elevator, Bootleggers' Stash (moved to R15-08 stretch).
- 04:37Z R15-01 Complete b16d8d78 (engine green; includes v367). tools/engine/deck-watch.js + deck-watch-entries.js (67 scenes), oracle-probe.js watchUpgrade (+ exports base, fillCards); 66 of 67 NOOP lines = probe blindness, now EXECUTED(scene); 1 real gap: Dispatch (tap and metalcraft exile pick separately). docs/coverage/DECK-WATCH-R15.md. r15-01 70 checks.
- 04:39Z merged R15-01 b16d8d78 (c35da1bc), R15-05 e395f63 (b4bd27ca), R15-07 4722b27d (dbfb6e1f): all clean, sim.js auto-merged (R15-07 touches no hot spot). Batch 3 worktree dbfb6e1f: 18 files pass (r15-01/03/04/05/07, r13-09, r14-02..09, oracle-probe, oracle-probe-decks 59 s and -decks2 60 s (SLOW under sweep + fingerprint load), fastest-duel 10/10). matrix-check r15-05: 6 cards 0 gaps; r15-07: 8 cards 0 gaps. Sweep bad 0, 3213 / 10733, every kind = baseline; fingerprint a36ab3a4 = baseline = union (each branch reported 0 lines).
- 04:41Z wave B: R15-08 session_01K5kL4XwRYmGCBxxjZ5vQpi on claude/r15-08-deckgaps created at dbfb6e1f (batch 3). Worklist: Dispatch, Life from the Loam dredge, Palinchron check, Comet Storm, Grey Host; stretch the four manaUnits cards.
- 04:42Z R15-06 Complete 56efd75d (engine green; base 0685a993). tools/preview-set.js (Scryfall fetch with tools/ua.js UA, 110 ms spacing; preview:true / partial:true set data only for cards not yet in the app; index entry; card-verdicts on them; docs/coverage/PREVIEW-<SET>.md), r15-06.test.js 26 (Scryfall mocked, stray requests recorded and asserted 0), PREVIEW-NAU.md (Nauctis 7 of 24 spoiled: 1 ok, 5 gap, 1 unmeasured). Dry run Star Trek (trk): 311 cards, 111 ok / 131 gap / 69 unmeasured (not committed). nau.json not committed. Decisions for MAIN: commit preview data?, import trk?, book the weekly run.
- 04:46Z R15-05 re-delivered 2caa230 = e395f63 + v367 merge only; the merged e395f63 stands (v367 already in merge-r15).
- 04:49Z R15-02 Complete c8198db (engine green; base d52c4de + v367 + merge-r15 @ cdffb76). Pony block (fx r1502Toy / Discord / Luna / Flutter / Prot), art-tags.json (tools/build-art-tags.js, decided by name/type, no art opened), setting "Pony toys you own" (opts.toys, default 3, 0-6), nighttime = g.dayNight === 'night'; exports setArtTags / setCardPool / hasArt / ponyToys; decide.js TARGET_WORDS r1502Stare; sw.js SHELL + data/art-tags.json; pins rules-batch13 / teach-ct52f / t145-known-partial updated. r15-02 108, UI r15-02-pony 6. Known: Fluttershy stare / Rarity toy picked at resolution; Anypony = controller only.
- 04:50Z merged R15-06 56efd75d (3e1b8561), clean; R15-02 c8198db (merge), clean. INT-R15 commit 1d8ff28f: R15-02's `r1502Lockable` term moved onto R15-05's CAST_LOCK list (lockableBase is read only by lockable, so behaviour is identical). Batch 4 worktree 1d8ff28f: 67 files pass (r15-01/02/05/06/07, rules-batch13, teach-ct52f, builtin-decks, sets, all t145*); UI r15-02-pony 6/6, settings-gear 48/48; matrix-check r15-02: 6 cards 0 gaps; oracle-probe on the six Pony cards: 0 SILENT / PARTIAL. Sweep = baseline (bad 0, 3213 / 10733, every kind); fingerprint a36ab3a4 = baseline = union (R15-02 and R15-06 reported 0 lines).
- 05:00Z GitHub engine green on batch 3 (462ca2a9) and batch 4 (90f1d4f1). Archived R15-01 ($2.91), R15-05 ($2.14), R15-07 ($3.39), R15-02 ($6.64), R15-06 ($0.99); earlier R15-03 ($0.86), R15-04 ($1.48). Probe "before" running at c35da1bc (v367 engine + R15-01 probe).
- 05:08Z R15-08 Partial 68e3b362 (engine green; base dbfb6e1f = batch 3). Dispatch (tapOpp records g._tappedThat; metalcraft removal thatTapped exiles that creature; tap target a cast-time sheet target/tapOne, any foe in a Pod), Life from the Loam (Dredge 3 already worked: probe blind; watchUpgrade now also takes SILENT lines + a Dredge scene), Palinchron ok (untap 7, return, Deadeye loop), Comet Storm (CAST_LOCK entry; first target + extras + X locked at cast, lock shape {cs,x,ts}), Grey Host Reinforcements (CAST_LOCK entry read by lockAbilityFx: trigger-time lock). announceLocks .filter(Boolean); new decide question target/tapOne. 86 checks. Fingerprint a36ab3a4 -> 8ea75ef0 (one line: match 6 veyran lifeB 10.075 -> 10.050, from the Comet Storm lock); sweep 10735 questions (target 562 -> 564, Dispatch's sheet). Stretch (4 manaUnits cards) not started.
- 05:10Z merged R15-08 68e3b362 (ea4a0d94): ONE CONFLICT in sim.js CAST_LOCK (R15-02's Rarity line and R15-08's Grey Host / Comet Storm lines appended at the same anchor); all three kept (independent predicates). Batch 5 worktree ea4a0d94: 18 files pass (all eight r15 files, r13-09, r14-02/03/07/09, teach-423, oracle-probe, -decks, -decks2, fastest-duel 10/10); matrix-check r15-08 5 cards 0 gaps, r15-02 6 / r15-05 6 cards 0 gaps. Sweep bad 0, 3213 turns, 10735 questions (target 564; every other kind = baseline) = R15-08's reported counts. Fingerprint 8ea75ef0a10c84c5d4386054308a7600, file byte-identical to R15-08's head run (re-run by INT-R15 at 68e3b362) = union (all other branches 0 lines).
- 05:15Z probe, like with like: before = worktree c35da1bc (v367 engine) with tools/engine/ from the final head (R15-01 + R15-08 probe changes), after = final engine; 7411 cards both. Whole database: open lines 5058 -> 5047, cards with an open line 3743 -> 3734, PARTIAL 334 -> 318, NOOP 148 -> 147, SILENT 151 -> 151, WAIT 3074 -> 3079, EXECUTED 2563 -> 2569, EXECUTED(scene) 871 -> 873. Built-in decks (--all-decks, 1611 cards): v367 with v367's probe NOOP 67 / PARTIAL 8 (+2 non-Pony earlier counted) / SILENT 1 -> final NOOP 1 (Nightmare Moon // Princess Luna {6} transform: a probe-board item, R15-02) / PARTIAL 0 / SILENT 0. oracle-probe-queue.txt: no failing line (stale Aven Interrupter line dropped); weak list: 1 line. docs/coverage/PROBE-R15-FINAL-SLICES.md.
- 05:16Z triage-r13.js on the final slices: real gap 259 -> 249 lines on 241 cards (SILENT / NOOP 59, PARTIAL 190); emit gap 33; probe-limit 18. No real-gap card is in a built-in deck. docs/coverage/TRIAGE-R15-FINAL.md.
- 05:18Z oracle-probe-decks / -decks2 alone in a worktree at the final head: 27 s / 29 s (the 59-65 s seen in batch runs was load from the sweep + fingerprint + probe running beside them).
- 05:19Z final head 6b7366a0 pushed (queues, README rows, probe / triage docs). Batch 5 (ea4a0d94) engine green. R15-08 archived.

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r15-03-teachprobe | 0685a993 | r15-03 31 | Teach-issue probe workflow (new teach-probe.yml); clean |
| claude/r15-04-scaffold | 661341dd | r15-04 20 | new-card-test.js, viewer test fixes, oracle-probe-decks split; clean |
| claude/r15-01-deckprobe | b16d8d78 | r15-01 70 | deck-watch scenes, 66 NOOP lines were probe blindness; clean |
| claude/r15-05-lists | e395f63 | r15-05 80 | PLAYER_LOCK / SELF_LOCK / DAMAGE_OPP_* / CAST_LOCK lists; 6 cards cast-time; Partial; clean |
| claude/r15-07-top3000 | 4722b27d | r15-07 111 | 8 top-3000 cards; clean |
| claude/r15-06-preview | 56efd75d | r15-06 26 | preview-set.js, PREVIEW-NAU.md; clean |
| claude/r15-02-pony | c8198db | r15-02 108 (+ UI 6) | Pony cards, art-tags.json, toys setting; clean; INT-R15 moved r1502Lockable onto CAST_LOCK (1d8ff28f) |
| claude/r15-08-deckgaps | 68e3b362 | r15-08 86 | Dispatch, Loam, Palinchron, Comet Storm, Grey Host; Partial; CONFLICT CAST_LOCK (with R15-02), resolved; fingerprint 1 line, sweep target +2 |
One conflict, on the new CAST_LOCK list (two branches appended at the same anchor): process (a).

## Card matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote); every ok cell names a check in tests/engine/r15-NN.test.js (VERBOSE=1; matrix-check 0 gaps on every card file, rows read by hand)
- R15-02 Applejack, Fluttershy, Rarity: ok in all six (Remote seat 0 and 1: 'S:vote' / 'S:target'); Pinkie Pie, Discord, Nightmare Moon // Princess Luna: ok in five, Remote n/a (ask nothing; own two-device same-state check). Rarity Goldfish: no opponent, the autopilot leaves it (stated). Known: Fluttershy stare and Rarity toy picked at resolution; Anypony = controller only; Luna's six not chosen by a person.
- R15-05 Windswift Slice, Soul's Fire, Bite Down, Dizzy Spell, Spectacular Showdown, Clever Concealment: ok in all six (Remote seat 0 casting and seat 1 casting, second legal option each). Known: Soul's Fire at a player in a Pod picks the seat at resolution.
- R15-07 Seize the Day, Wear Down, Starfall Invocation, Marionette Master: ok in all six (seat 0 / 1); Drumbellower, Relentless Assault, Jumbo Cactuar, Spectacular Spider-Man: ok in five, Remote n/a (ask nothing; same-game check).
- R15-08 Dispatch, Life from the Loam, Palinchron, Comet Storm, Grey Host Reinforcements: ok in all six (seat 0 and 1). Known: Loam's lands picked at resolution; Comet Storm kicks and X share one pool; Palinchron always untaps the maximum.
- R15-01, 03, 04, 06: n/a (tools). R15-04's two example cards (Control Magic, Wave Goodbye) 0 gaps.

## Usage (get_session; Sonnet medium unless noted)
| Session | Output tokens | Cost USD | Context |
|---|---|---|---|
| R15-03 | 19,670 | 0.86 | 152k |
| R15-06 (wave B) | 25,559 | 0.99 | 164k |
| R15-04 | 33,309 | 1.48 | 189k |
| R15-05 | 40,943 | 2.14 | 210k |
| R15-01 | 68,972 | 2.91 | 263k |
| R15-08 (wave B) | 64,589 | 2.95 | 240k |
| R15-07 | 73,919 | 3.39 | 281k |
| R15-02 | 127,636 | 6.64 | 366k |
| Work total (8 sessions) | 454,597 | 21.36 | |
| INT-R15 (claude-opus-5-5 medium, at 05:08Z) | 49,780 | 6.22 | 270k |
Round 14: work $24.79 (9 sessions). Round 15: work $21.36 (8 sessions, avg $2.67). Wall time 04:09Z -> about 05:25Z.

## RECOMMENDATIONS FOR THE NEXT ROUND (round 16): the round-15 after-action review
### Planned vs happened
- Planned (mission): close every open probe line on the built-in decks' cards (66 NOOP + 1 SILENT + 8 Pony PARTIAL), build the Teach / preview / scaffold tools, teach ~10 top-3000 cards. Happened: built-in decks went to 0 SILENT / 0 PARTIAL / 1 NOOP (a probe-board item); 66 of 67 NOOP lines were probe blindness (now seen by deck-watch scenes), and the two real gaps (Dispatch, and the 8 Pony lines) were fixed; Life from the Loam's dredge already worked. Teach-issue probe, preview-set tool and six-mode scaffold all delivered; 8 top-3000 cards (36 -> 28 unread); shared-helper lists landed; 9 resolve-time targets moved to cast / trigger time. Two areas Partial (R15-05's two cards finished by R15-08; R15-08's manaUnits stretch not started).
- Why: most "gaps" on in-use cards were probe blindness, so the cheapest lever was the probe, not the engine. The owner's scope ("wrap up cards in use", "testing process for new cards", "anticipate demand") is now met for the in-use cards: the triage's 249 real gaps sit on cards no built-in deck uses.
- Keep: two waves started by the compile session (no hand-off gap); per-area briefs with owned hot spots; pushing a batch commit to the wave-B branch so CI runs it. Change: process (a)-(f) below.

### Plain count left
- Built-in decks: 0 actionable lines. Whole database: 249 triaged real gaps on 241 cards (SILENT / NOOP 59, PARTIAL 190), none in a built-in deck; top-3000 unread: 28 cards.
- Owner's direction says add other cards "as needed": recommend that round 16 be a SMALL round focused on the demand pipeline, not database-wide coverage, unless the owner says otherwise.

| # | Area | Cards / subsystem | Files and regions | Why next | Wave |
|---|---|---|---|---|---|
| 1 | Teach pipeline part 2 (tool) | first live run of teach-probe.yml (check its comment on the next Teach issue); Teach-issue grouping (one Teach session per mechanic across open issues); generate the test skeleton (new-card-test.js) straight from the teach-probe verdicts; MAIN's skip / scope rule into CLAUDE.md | tools/engine/card-verdicts.js, teach-comment.js, tools/new-card-test.js | Teach is the owner's top priority; the tools exist but are not yet wired together | A |
| 2 | Preview season (Haiku low, recurring) | weekly preview-set run for Nauctis (release 5 Feb 2027) until full spoiler; decide (owner / MAIN) whether preview set data is committed | tools/preview-set.js | anticipates demand from new sets; R15-06 suggested one Haiku low session per run | recurring, not a round area |
| 3 | Top-3000 part 2 | Caged Sun, Chromatic Star, The Eternity Elevator, Bootleggers' Stash (manaUnits), Illusionist's Bracers, Grenzo, Havoc Raiser, The Aetherspark, Combat Research, Perch Protection | manaUnits (owner), per-card block | most-played unread cards; manaUnits now has a clear owner | A |
| 4 | Top-3000 part 3 (new subsystems) | Inspiring Statuary (improvise), Vivi Ornitier (false-ok), Gifts Ungiven (opponent splits piles: cross-device), Laelia, Resourceful Defense, Staff of Compleation, Scourge of the Throne, Savage Beating (cast timing) | per-card; a new improvise cost path (effectiveCost: name lines) | the rest of the top 3000 | B (after 3: both touch mana / costs) |
| 5 | Resolution-time picks left | Fluttershy stare, Rarity toy, Life from the Loam's lands, Soul's Fire Pod seat, Starfall's returned card, Comet Storm separate kick / X pools, Kogla / Apex default abilityTargets | CAST_LOCK / lockAbilityFx (owner), per-card | Card-work rule 3 (Cancel backs out); known issues of rounds 14-15 | A |
| 6 | Scaffold coverage | new-card-test.js for multi-step and hidden-information questions (it only checks Cancel on the first question kind); matrix-check flags a Remote cell proven on seat 0 only and a Practice cell that only proves "no crash" (INT-R14 area 1 (ii), still undone) | tools/new-card-test.js, tools/matrix-check.js | makes Teach sessions' matrices trustworthy | A |
| 7 | Probe part 10 | deck-watch scene builder generalised to the 147 database NOOP lines (R15-01's scenes found 66/67 deck NOOPs were blindness: expect the same ratio); emit-gap 33; two-turn scene probe spike for WAIT lines | tools/engine/oracle-probe.js, deck-watch*.js, triage-r13.js | makes the next slices honest before any more card rounds | A |
| 8 | Round-15 card leftovers | Wear Down (gift chooses an opponent in a Pod; the second-target sheet after the gift choice), Marionette Master (dies with its artifacts in one sweep), Spider-Man autopilot, Luna's six chosen by a person, Anypony pays in a Pod, Discord's pool in the page | per-card blocks of R15-02 / R15-07 | known issues from the round-15 reports | B |
| 9 | Pod reach part 9 (optional) | the SILENT Pod-reach list in PROBE-R15-FINAL-SLICES.md: Druid of Purification, Stalking Leonin, Rootweaver Druid, Crabomination, Animal Magnetism, Crafty Cutpurse, Lobelia, Bringer of the Last Gift | oppChoose / fightSeats (owner) | only if the owner wants database coverage to continue | optional |
| 10 | Test infra | tests/timings.json refresh (8 new files + the split oracle-probe-decks2); keep the probe-test halves near 30 s | tests/timings.json (MAIN) | shard balance after a large round | MAIN, with the merge |
Hot-spot owners for round 16: area 5 owns CAST_LOCK / lockAbilityFx / lockTargets; area 3 owns manaUnits; area 4 owns any improvise path (effectiveCost lines named); area 7 owns the probe tools; area 1 owns card-verdicts / teach-comment; area 6 owns new-card-test / matrix-check.

### Session plan for round 16
- 6 Sonnet medium sessions: wave A areas 1, 3, 5, 6, 7; wave B area 4 (after 3) and area 8 (any time); area 9 only on the owner's word. Area 2 is a recurring Haiku low task, not a round session. One Opus medium compile session. Expect about $15-18 of work sessions at round-15 rates ($2.67 average).

### Process changes learned while merging (round 15)
(a) Lists still conflict when two branches append at the same anchor (R15-02 and R15-08 both added a CAST_LOCK.push line right after Dizzy Spell's). Rule: append your list line inside your own area block (each block has its own `// R16-NN` comment), never directly after the last existing push line.
(b) Live moved (v366 -> v367) 4 minutes after wave A started. Merging live into the compile branch, re-taking the baseline there and telling every session to merge live before reporting cost nothing and needed no restart. Keep. A session's later "merged live only" commit is not taken: its reported commit merges (the compile branch already has live).
(c) Pushing the batch commit as the wave-B branch itself (git push origin <sha>:refs/heads/claude/r15-08-...) started wave B from batch 3 AND gave CI on exactly that commit, without cancelling the compile branch's own run. Keep.
(d) Two branches changed the probe (R15-01 snap / scenes, R15-08 SILENT scenes). Like with like then means: before = base engine with the FINAL tools/engine/ checked out (git checkout <final> -- tools/engine/), after = final. Rule for the compile session.
(e) SLOW warnings during batch runs came from load (sweep + fingerprint + probe beside the tests: 59-65 s vs 27-29 s alone). Rule: judge the 60 s budget from a run alone, or from CI's timing, not from a batch run with background jobs.
(f) A session that edits a shared line before the owning list exists (R15-02's r1502Lockable before R15-05 merged) is fine: the compile session converts it at merge when the change is behaviour-neutral (lockableBase read only by lockable); say so in the merge commit.
(g) The owner's "one large update" rule for this batch (MAIN 11, 04:27Z): the compile session opened no PR, as always; MAIN combines merge-r15 with PRICE-HIST and Teach #422.

## Final state
- claude/merge-r15: Version 367 (616e5cdf; merged at 04:17Z into the v366 start) + all eight round-15 branches at their reported heads (R15-03 0685a993; R15-04 661341dd; R15-01 b16d8d78; R15-05 e395f63; R15-07 4722b27d; R15-06 56efd75d; R15-02 c8198db; R15-08 68e3b362) + INT-R15 1d8ff28f (Rarity onto CAST_LOCK) + regenerated docs/teach/oracle-probe-queue*.txt + tests/README.md rows (r15-01..08, oracle-probe-decks2) + docs/coverage/PROBE-R15-FINAL-SLICES.md, TRIAGE-R15-FINAL.md + docs/agents/R15-BRIEFS.md + this note.
- GitHub "engine" green on batch 1 (970fe033), 2 (cdffb76e), 3 (462ca2a9), 4 (90f1d4f1), 5 (ea4a0d94; last sim.js change). Final head: see the report to MAIN 11.
- Local on the merged engine: every-default-sweep bad 0 (3213 turns, 10735 questions; target 564 from R15-08; every other kind = v367). Fingerprint 8ea75ef0a10c84c5d4386054308a7600 = v367 + exactly the union of reported lines (R15-08 line 11; the other seven branches 0). decks/fastest.json untouched; fastest-duel 10/10 every code batch.
- No PR, no merge into the default branch. Every work session archived.
