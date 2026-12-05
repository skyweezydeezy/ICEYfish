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
| R20-02 | session_01K5kL4XVJASwFcEb4faZK2h | claude/r20-02-trk-stretch | Star Trek R19-01 stretch | Active |
| R20-03 | session_01K5kL4ZeuBUJzHFpwxM9qB8 | claude/r20-03-modal3 | modal part 3 | Active |
| R20-04 | session_01K5kL4XZtzUDVpuXEwH1gnY | claude/r20-04-trk-other | Star Trek other group | Partial (size): verified 010d9357, archived |
| R20-05 | session_01K5kL4XNDGfyVXJfS3Hru5p | claude/r20-05-adventure | adventure / omen halves | Integrated d99ba02b; QNA follow-up (Overture Remote) asked |
| R20-09 | session_01K5kL4WV5W5qu7kSyGEe9Fc | claude/r20-09-matrix-qa | matrix-check question-aware | Integrated 0010fb16 |
| R20-10 | session_01K5kL4VA6xNC4S1wM7YWTV5 | claude/r20-10-remote-qna | five QNA Remote cells (tests only) | Active |
| R20-06 | (wave B) | claude/r20-06-auto | autopilot scavenge + thresholds | Planned |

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
