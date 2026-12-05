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
| R19-01 | session_01K5kL4VJUV1geBBQVTvyHR5 | claude/r19-01-trk-removal | Star Trek removal + recursion | Merged f121fb0b, combined green, archived ($5.06, 70k out) |
| R19-02 | session_01K5kL4WuCZmG1ph4rELaQP1 | claude/r19-02-trk-triggers | Star Trek R17-03 leftovers | Partial 3b746aa2 + follow-up 0376edf3 merged |
| R19-03 | session_01K5kL4YpWqXfon6ptdkmSts | claude/r19-03-modal2 | modal abilities / entwine / escalate | Active |
| R19-04 | session_01K5kL4WM9WNVkfvKgtV8z6u | claude/r19-04-sorcery2 | sorcery-speed yard-casts + Anypony UI | Merged 55d2cf29, combined green, archived ($4.17, 65k out) |
| R19-05 | session_01K5kL4YRsaGvGf96eA26Asy | claude/r19-05-trk-auto | Star Trek autopilot policies (wave B) | Active (from 909309c8) |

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
