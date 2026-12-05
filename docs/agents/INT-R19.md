# INT-R19: round-19 integration (compile and test)

Role: TASK session, integration for round 19 (INT-R19), Opus medium. Session session_01K5kL4ZGkvGfP7eWDutKtzN. Reports to MAIN 12 (session_01K5kL4XULdVJMmvGMB2sFD5).
Branch: `claude/merge-r19`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ a30f4d3a (Version 381).
Plan: INT-R18's recommendations, reduced size (usage at "allowed_warning"): wave A R19-01, R19-02, R19-03, R19-04; wave B stretch R19-05. Briefs: docs/agents/R19-BRIEFS.md.

## MDMP (abbreviated)
- Mission: INT-R19 runs round 19 from v381 and delivers one green branch, claude/merge-r19, to MAIN 12, closing round 18's named leftovers (modal abilities / entwine / escalate at cast, sorcery-speed yard-casts, the Anypony app menu) and the largest Star Trek gap groups, while weekly usage is at "allowed_warning".
- COAs: A four disjoint owned areas in parallel, R19-05 after (INT-R18's plan); B two sessions with two areas each (fewer start-up costs, but bigger areas and slower); C Star Trek only (cheapest, but leaves the timing leftovers another round). Chosen A: disjoint hot spots cost no conflicts in round 18.
- Wargame: R19-03 edits CAST_LOCK / lockAbilityFx that R19-01 / R19-02 push lines into (merge 3 first; their push lines are in their own blocks); R19-04 touches app.js (UI test, mocked endpoints) and yardCastable; R19-01 and R19-02 both near Star Trek ETB / dies triggers (own blocks). Regression files: r18-01, r18-06, r17-05, r16-05, r15-08.
- Merge order: R19-03 -> R19-04 -> R19-01 / R19-02 (report order); R19-05 from merge-r19 after wave A.

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R19-01 | session_01K5kL4VJUV1geBBQVTvyHR5 | claude/r19-01-trk-removal | Star Trek removal + recursion | Verified f121fb0b, archived ($5.06, 70k out) |
| R19-02 | session_01K5kL4WuCZmG1ph4rELaQP1 | claude/r19-02-trk-triggers | Star Trek R17-03 leftovers | Partial: verified 3b746aa2 + follow-ups 0376edf3, 7b536d1d (tests); archived after the final run ($9.23, 109k out) |
| R19-03 | session_01K5kL4YpWqXfon6ptdkmSts | claude/r19-03-modal2 | modal abilities / entwine / escalate | Verified fdb67f97, archived ($6.43, 97k out) |
| R19-04 | session_01K5kL4WM9WNVkfvKgtV8z6u | claude/r19-04-sorcery2 | sorcery-speed yard-casts + Anypony UI | Verified 55d2cf29, archived ($4.17, 65k out) |
| R19-05 | session_01K5kL4YRsaGvGf96eA26Asy | claude/r19-05-trk-auto | Star Trek autopilot policies (wave B) | Verified e6fd675a, archived ($1.31, 22k out; a stray merge commit 9dc4604b on its branch is not merged) |

## Test status
- 13:36Z v381 baseline (worktree a30f4d3a): sweep, fingerprint and probe 'before' (--all-cards, 4 shards) running.
- 13:37Z four wave-A sessions started (Sonnet medium) from claude/merge-r19 @ f286e1ab.
- 13:39Z v381 baseline: fingerprint d26ea4c2122232d87c9a3956679d199e (= v379); sweep bad 0, 3213 turns, 10736 questions, every kind = v379. Sent to all four. Probe "before" running.
- 15:44Z probe 'before' (worktree a30f4d3a, --all-cards, 4 shards; the first run at 13:39Z lost its output folder and was re-run): 10445 cards (7888 at v379: the database grew with v380/381's sets), 7940 open lines on 5917 cards. 15:43Z MAIN 12 relayed the owner: never stop for spend limits; the four sessions (stopped 13:47Z on the monthly limit) were resumed; R19-05 stretch is on.
- 15:51Z R19-01 Complete f121fb0b (engine green): Set Phasers, Shuttle Crew, Saavik, Common Goal, Crystalline Entity, Plasma Cascade, McCoy mode 1; targets at cast via one CAST_LOCK line. Unowned lines: r608NoTarget, fxValue, the cast-score block (one line each). Sweep / fingerprint = baseline. Merged out of the briefed order (disjoint from R19-03's hot spots: own block + push line) as 1b87b38d, clean; r19-01, r18-01/02/06, r17-03/05, r16-05, r15-08 pass; matrix-check --strict 7 cards 0 gaps 0 warnings. Known issue routed to R19-03: McCoy's graveyard pick is at resolution until modal abilities lock.
- 15:52Z fingerprint at 1b87b38d (worktree): d26ea4c2, byte-identical to v381 (0 lines = R19-01's report).
- 15:58Z R19-04 Complete 55d2cf29 (engine green): sorceryWhy gates disturb (back face's own type), sorcery Adventure halves, yard casts of non-instants (yardCastable), encore; new graveyard menu entries Unearth / Embalm / Eternalize / Scavenge (new parse), autopilot unearth / eternalize / equip guarded; Anypony in versus.js (the Duel / Pod table, not app.js: opponent permanents live there): an opponent's permanent with an anyone-ability glows, a tap opens a sheet of G.anyoneMenu entries with Cancel. Also fixed a v381 crash: useAbilities0 called abilityGate without fx ('yardWant' threw for Lion Sash). Unowned lines named: useAbilities0 (2), batch4Abilities (2), abilityList graveyard block (1). Merged in report order as f8b49bbb (auto-merge in sim.js, no conflict); 18 engine files (r19-01/04, r18-01/06, r4-03 .. r11-02, r8-09, abilities-menu) and UI r19-04-anyone, versus*, versus-step12 pass; matrix-check --strict r19-04 10 cards 0 gaps 0 warnings. The UI test forwards read-only Scryfall like 122 other UI tests and aborts every other host.
- 16:01Z batch 2 (worktree f8b49bbb = v381 + R19-01 + R19-04): sweep bad 0, 3213 / 10736, every kind = baseline; fingerprint d26ea4c2 byte-identical (= union of reported lines: 0).
- 16:06Z GitHub engine green on 401058e2 (v381 + R19-01 + R19-04, all 4 shards). R19-01 and R19-04 archived (unpushed_work false).
- 16:06Z R19-02 Partial 3b746aa2 (engine green; had merged R19-01 + R19-04): Uhura, Test of Identity, Raffi Musiker, Curzon Dax, Lt. Arex, Salt Vampire (Kirk, Rules of Acquisition, Seven of Nine left). Shared matcher lines named: permEtb t.notType, dies t.subtypeAny (new optional fields); decide.js 3 TARGET_WORDS + 3 fxLabel lines; 3 fxValue lines. A tdm.json card with 'Discard a card. If you do, draw two cards.' now uses r1902Rummage. Sweep / fingerprint = baseline. Merged as eb8da7e8, clean; r19-01/02/04, r17-03/05, r18-01/02/06, r16-05, r15-08 pass; matrix-check --strict 6 cards 0 gaps 0 warnings. Engine bug routed to R19-03: a modal spell whose locked target left re-locks at resolution (608.2b); r19-02's check is gated R19_STRICT until R19-03's fix. Sent back to R19-02 (new report): Curzon Dax and Salt Vampire Remote cells were n/a although both ask a seated person (lookBf / player sheet), plus a check for the tdm card.
- 16:06Z wave B: R19-05 started (Sonnet medium) from 909309c8 (depends on no wave-A area; owner's word via MAIN 12: R19-05 is on).
- 16:09Z batch 3 (worktree eb8da7e8 = v381 + R19-01/04/02): sweep bad 0, 3213 / 10736 every kind = baseline; fingerprint d26ea4c2 byte-identical (= union of reported lines: 0).
- 16:14Z GitHub engine green on 909309c8 (v381 + R19-01/04/02, all 4 shards). R19-02 follow-up Complete 0376edf3 (engine green; tests only, sim.js unchanged so sweep / fingerprint keep batch 3's): Curzon Dax and Salt Vampire Remote rows (s0 / s1 ':target'); Stormshriek Feral // Flush Out rows (correction: its Flush Out half is NOT read, so r1902Rummage does not reach it; behaviour unchanged). Merged, r19-02 96 pass, matrix-check --strict 7 cards 0 gaps 0 warnings.
- 16:16Z R19-03 Complete fdb67f97 (engine green; had merged 909309c8): the 'modal' case locks for abilities / triggers (mode + targets on the stack), entwine (all modes, targets at cast; person's optional sheet with Cancel), escalate (modes + {G} per extra at cast), Mystic Confluence (three modes + bounce targets at cast), ETB gyReturn without 'up to' locks (Archaeomancer); Pod fix: tapOpp 'all' taps every opponent's creatures (Cryptic Command). Cards: Cryptic Command, Archmage's Charm, Mystic Confluence, Knight of Autumn, Goblin Cratermaker, Flourishing Strike, Collective Resistance, Archaeomancer. bounceBest gained an optional skip param; module var lockSpell (not exported). McCoy (r1901Yard) and Raffi (r1902Yard) now lock at trigger time. Merged as 6a09c9c5, clean; 20 files (r19-01..04, r18-01/02/03/06, r17-01/02/03/05, r16-05, r15-08, nl-in, nl-st, review325, r8-09, abilities-menu) pass; matrix-check --strict r19-03 8 cards 0 gaps 0 warnings. R19-02's gated 608.2b check: R19-03 says test artifact (VACRESP under resolveSync replay). Verified by INT-R19 on 6a09c9c5 with a plain one-pass g.ask: pay>mode>target>resolve, Targ Wrangler removed at 'resolve', nothing boosted, spell in graveyard = 608.2b holds. Rewrite + gate removal sent to R19-02 (owner of the test).
- 16:19Z R19-05 Complete e6fd675a (engine green; base 909309c8): the four R18-02 autoGate 'never' lines are late policies (Gaseous Anomaly hand<=3 + library>2, Subspace Anomaly <8 creatures, Picard 7 untapped Officers + a Spacecraft in library, Scott creature / Spacecraft mv>=4 + a land); gates r1905Anomaly / r1905Picard / r1905Scott in abilityGate (one block above ct48); Võx main-phase trigger has its own checks. No fixture or built-in deck holds these cards, so fingerprint d26ea4c2 and sweep unchanged (reported, cmp byte-identical). Merged as a3ec9930 (auto-merge in sim.js, no conflict); r19-01..05, r18-02/03/06, r17-01 pass; matrix-check --strict r19-05 5 cards 0 gaps 0 warnings. Thresholds are unmeasured heuristics (known issue).
- 16:20Z batch 4 (worktree 6a09c9c5 = v381 + R19-01/04/02/03): sweep bad 0, 3213 / 10736 every kind = baseline; fingerprint d26ea4c2 byte-identical (= union of reported lines: 0).
- 16:22Z GitHub engine green on 4a82b723 (v381 + R19-01/04/02 + R19-02 follow-up, all 4 shards). tests/README.md rows r19-01..05 added. Pushing the R19-03 + R19-05 batch.
- 16:24Z R19-02 follow-up 2 Complete 7b536d1d (engine green; tests only): the Test of Identity 608.2b check is a one-pass g.ask scene and always runs (R19_STRICT gate gone; no R19_STRICT left in tests/). Merged; r19-02 97 pass, matrix-check --strict 7 cards 0 gaps 0 warnings.
- 16:24Z final engine (worktree a3ec9930 = v381 + all five areas; R19-02's later commits are tests only): sweep bad 0, 3213 / 10736 every kind = baseline; fingerprint d26ea4c2 byte-identical (= union of reported lines: 0; R19-05's policies change no fixture deck). Probe like with like (oracle-probe.js unchanged; before worktree a30f4d3a, after worktree a3ec9930; --all-cards 4 shards): 10445 cards both; 18 cards better, 0 worse: Common Goal, Set Phasers, Shuttle Crew, Plasma Cascade, Crystalline Entity, McCoy (R19-01); Curzon Dax, Salt Vampire, Raffi Musiker, Test of Identity, Lt. Arex (R19-02); Collective Resistance (R19-03); Bannerhide Krushok, Dodgy Jalopy, Boneyard Mycodrax, Dawn to Dusk, Fissure Vent, Cryogenic Stasis (R19-04's scavenge / sorcery-speed lines). Open lines 7940 -> 7922, open cards 5917 -> 5907; IGNORED 1777 -> 1764, PARTIAL 777 -> 773, NOOP 210 -> 209, SILENT 338 -> 337, WAIT 3853 -> 3854 (a line moved category on an improved card).
- 16:30Z GitHub engine green on 6ad2a53e (v381 + all five areas, all 4 shards; Tests run 47541644701). tests/timings.json refreshed from that run (five r19 files added); shards balanced at 1281 / 1283 / 1283 / 1285 s (176-177 files each).

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/r19-01-trk-removal | f121fb0b | r19-01 98 | own block + one CAST_LOCK line; r608NoTarget, fxValue, cast-score block one line each; merged out of the briefed order (disjoint) |
| claude/r19-04-sorcery2 | 55d2cf29 | r19-04 86 + UI r19-04-anyone 8 | yardCastable / disturbWhy / advWhy / sorceryWhy; useAbilities0 (2), batch4Abilities (2), abilityList graveyard block; versus.js hook; Lion Sash crash fix |
| claude/r19-02-trk-triggers | 3b746aa2, 0376edf3, 7b536d1d | r19-02 97 | own block + one CAST_LOCK line; permEtb t.notType, dies t.subtypeAny; decide.js 3 TARGET_WORDS + 3 fxLabel; follow-ups tests only |
| claude/r19-03-modal2 | fdb67f97 | r19-03 123 | modal case (ability lock), lockTargets / lockSpell, entwine / escalate, mysticConf, bounceBest skip param, tapOpp 'all' Pod branch |
| claude/r19-05-trk-auto | e6fd675a | r19-05 59 | R18-02 block autoGate lines + one gate block in abilityGate |
Live did not move during the round (Version 381 throughout). No conflicts (two auto-merges in sim.js). No R19_STRICT gate reached the branch: the one gate (R19-02) was a test artifact, verified by INT-R19 with a one-pass callback and rewritten by its owner.

## Card matrix (Practice | Goldfish | Duel auto | Duel seated | Pod | Remote); every ok cell names a check (VERBOSE=1); matrix-check --strict 0 gaps 0 warnings on r19-01..05, re-run by INT-R19 on the merge
- R19-01 Set Phasers to . . ., Shuttle Crew, Saavik, Common Goal, Plasma Cascade, Dr. McCoy (mode 1): ok in all six (s0 / s1 ':target'). Crystalline Entity: ok in five, Remote n/a (no question). McCoy's pick moved to trigger time with R19-03.
- R19-02 Uhura, Test of Identity, Raffi Musiker, Curzon Dax, Lt. Arex, Salt Vampire: ok in all six (Curzon Dax and Salt Vampire Remote added in the follow-up). Stormshriek Feral: Practice + Goldfish ok; the rest n/a (its Flush Out half is not read: unchanged).
- R19-03 Cryptic Command, Archmage's Charm, Mystic Confluence, Knight of Autumn, Goblin Cratermaker, Flourishing Strike, Collective Resistance, Archaeomancer: ok in all six; modes and targets at cast / on the stack, 608.2b re-check.
- R19-04 Bannerhide Krushok (scavenge), Lion Sash (Reconfigure / Equip): ok in all six. Lunarch Veteran, Skorpekh Lord, Timeless Witness, Heart-Piercer Manticore, Realm-Cloaked Giant, Think Twice / Faithless Looting, Nightmare Moon: ok in five, Remote n/a (no question); Nightmare Moon's app sheet + Cancel in tests/ui/r19-04-anyone.ui.js.
- R19-05 Picard, Scott, Gaseous / Subspace Anomaly, Võx main-phase trigger: ok in all six (Remote = equal state, no question on the autopilot path; the person's search sheet stays proven in r18-02).

## Usage (get_session; Sonnet medium)
| Session | Output tokens | Cost USD |
|---|---|---|
| R19-01 | 69,859 | 5.06 |
| R19-02 (3 reports) | 108,581 | 9.23 |
| R19-03 | 96,771 | 6.43 |
| R19-04 | 65,158 | 4.17 |
| R19-05 | 21,666 | 1.31 |
| Work total (5 sessions) | 362,035 | 26.20 |
| INT-R19 (Opus medium, at 16:25Z) | 54,081 | 8.22 |
Round 18: work $9.10 (4 sessions). Round 19: work $26.20 (5 sessions, avg $5.24). Larger than INT-R18's $10-14 estimate: the 13:47Z monthly-limit stop and resume re-read context (cache reads 6-45M per session), R19-02 needed two follow-ups, R19-03's area was the largest (8 cards over three mechanisms). Wall time 13:35Z -> about 16:40Z, of which ~2 h was the limit stop.

## RECOMMENDATIONS FOR THE NEXT ROUND (round 20): the round-19 after-action review
### Planned vs happened
- Planned: four wave-A areas (R19-01 Star Trek removal + recursion, R19-02 R17-03 leftovers, R19-03 modal part 2, R19-04 sorcery-speed part 2 + Anypony UI) and R19-05 Star Trek autopilot as a stretch. Happened: all five merged; 4 Complete, R19-02 Partial (Kirk, Rules of Acquisition, Seven of Nine left). 36 cards taught or re-timed. No conflicts; sweep and fingerprint byte-identical to v381 at every batch; probe 18 better / 0 worse.
- What worked: disjoint hot-spot owners again (zero conflicts). Merging in REPORT order when a branch touches only its own block and a push line (R19-01 and R19-04 merged before R19-03, the briefed first) cost nothing and kept the queue moving. Starting R19-05 before wave A finished (it depended on no wave-A area) overlapped it with R19-03. Verifying a reported "engine bug" myself before routing it (the 608.2b gate) avoided a fix in the wrong place.
- What went wrong: (1) the 13:47Z "monthly spend limit" stopped all four sessions for ~2 h until MAIN relayed the owner's word (never stop for spend limits). (2) My first probe run lost its output because the folder was created after the background job started. (3) Two Remote cells were marked n/a on cards that DO ask a seated person (Curzon Dax, Salt Vampire); matrix-check --strict accepts an 'n/a' label, so it did not catch this. (4) R19-02 gated a test artifact as an engine bug: a VACRESP-style removal inside an answer callback under D.resolveSync replays the cast. (5) Pushing note-only commits between code merges kept cancelling or delaying "engine" runs; holding them added ~10 minutes of waits.

### Plain count left (engine known issues after round 19)
- Modal: Captain Kirk ("choose one; no cards in hand: choose one or more": pickIf handEmpty + multi pick), "up to one target" gyReturn triggers still pick at resolution, Collective Effort escalate (tap a creature) not parsed, Cryptic / Archmage counter and steal modes not in their modal lists, Flourishing Strike "creature with flying" not parsed; "at random" modes stay at resolution (correct: no choice).
- Star Trek: R19-01 stretch (Julian Bashir, Test of Courage / Loyalty, Tea Earl Grey Hot, Dahar Master, Sins of the Father III, Temporal Tribulation / Ghost of Illyria, McCoy mode 2); Rules of Acquisition, Seven of Nine; tokens 12 + mana / cost 12 (area 6, not started); dilemma (~6, needs the owner's word).
- Sorcery-speed / graveyard: the autopilot never scavenges; Dodgy Jalopy scavenge with a CDA power untested; the card viewer has no action list for an opponent's permanent (the table tap sheet is the hook).
- Autopilot thresholds for Picard / Scott / the Anomalies are unmeasured (no deck holds them).
- Stormshriek Feral // Flush Out: the Flush Out half is not read (adventure / omen half).

| # | Area | Cards / subsystem | Files and regions | Why next | Wave |
|---|---|---|---|---|---|
| 1 | Star Trek: tokens + mana / cost | ~7 of tokens 12 + mana / cost 12 | own block | the next largest groups; deferred twice | A |
| 2 | Star Trek: R19-01 stretch | Julian Bashir, Test of Courage / Loyalty, Tea Earl Grey Hot, Dahar Master, Sins of the Father III, Temporal Tribulation / Ghost of Illyria, McCoy mode 2 | own block | named leftovers; the lock paths now exist | A |
| 3 | Modal part 3 | Captain Kirk (pickIf handEmpty + multi), "up to one target" gyReturn triggers at trigger time, Collective Effort, Cryptic / Archmage missing modes, Flourishing Strike flying | modal case, lockTargets / CAST_LOCK (owner) | R19-03's named leftovers | A |
| 4 | Star Trek: Rules of Acquisition, Seven of Nine + "other" group | ~7 of the "other" ~27 | own block | the largest Star Trek group left | A |
| 5 | Adventure / omen halves | Stormshriek Feral // Flush Out and other unread second halves (grep a.advHalf null) | the adventure parse block (owner) | a whole half of some cards does nothing | A |
| 6 | Autopilot: scavenge + Star Trek thresholds | scavenge policy; measure Picard / Scott / Anomaly thresholds with a seeded deck | the autopilot's graveyard pass, R18-02 block | person-only today / unmeasured | B (small) |
| 7 | Dilemma mechanic | "whenever you face a dilemma" (~6 cards) | new block | Star Trek mechanic with no engine support | on the owner's word (check the set rules first) |
| 8 | Probe part 10 | "when asked" snap so timing work shows | oracle-probe.js | R19-03 / R19-04 timing work mostly invisible to the probe (1 of 8 R19-03 cards moved) | optional |
| 9 | matrix-check: question-aware n/a | flag a Remote n/a on a card whose scenes log any '<seat>:<kind>' entry | tools/matrix-check.js | (3) above: two wrong n/a cells passed --strict | A (tools-only, may merge out of order) |
| 10 | Test infra (MAIN) | tests/timings.json (refreshed by INT-R19 with this merge; check after round 20) | tests/timings.json | shard balance (1281-1285 s now) | MAIN, with the merge |
Hot-spot owners for round 20: area 3 owns lockTargets / CAST_LOCK / lockAbilityFx and the 'modal' case; area 5 owns the adventure parse block and advWhy; area 6 owns R18-02's block and the autopilot's graveyard pass; area 9 owns tools/matrix-check.js; areas 1, 2, 4 each own their own block (CAST_LOCK push lines only).

### Session plan for round 20
- With the owner's word that spend limits do not stop work: 6 Sonnet medium sessions in wave A (areas 1, 2, 3, 4, 5, 9; area 9 is tools-only and small) and area 6 in wave B; one Opus medium compile session. Expect about $25-35 at round-19 rates (~$5 per area). Areas 1, 2 and 4 are all Star Trek blocks: they must not edit each other's blocks.

### Process changes learned while merging (round 19)
(a) Merge in report order when a branch touches only its own block and list push lines; keep the briefed order only for branches that edit a shared hot spot.
(b) A reported "engine bug" is reproduced by the compile session with a plain one-pass callback before it is routed: an answer callback that changes state under D.resolveSync replays the cast (VACRESP), so the replay can look like a re-lock.
(c) A Remote 'n/a (no question)' cell must be checked against the card's seated scenes: if any seated check answers a question, Remote needs seat 0 / 1 checks (area 9 automates this).
(d) The compile session keeps note lines local while an "engine" run on code is in progress and pushes them with the next code batch (or after the run); a hook asking for a push does not override the "never push during an engine run" rule.
(e) Create every background output folder before starting the job (mkdir in the same command line, before the &).
(f) A work session that hits a spend or rate limit is re-prompted to resume (owner, 2026-12-05 via MAIN 12: "never stop work because of that"); a limit stop is not a Partial report.

## Final state
- claude/merge-r19: Version 381 (a30f4d3a) + R19-01 f121fb0b, R19-04 55d2cf29, R19-02 3b746aa2 / 0376edf3 / 7b536d1d, R19-03 fdb67f97, R19-05 e6fd675a + tests/README.md rows r19-01..05 + tests/timings.json refresh + docs/agents/R19-BRIEFS.md + this note.
- Every work session archived once its combined run was green (unpushed_work false). No PR, no merge into the default branch. TASK report sent to MAIN 12 once "engine" is green on the head that carries this note.
