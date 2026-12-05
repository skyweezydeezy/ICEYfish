# INT-R21: round-21 integration (compile and test)

Role: TASK session, integration for round 21 (INT-R21), Opus medium. Session session_01K5kL4YBpyZsfzRv3N96QGh. Reports to MAIN 12 (session_01K5kL4XULdVJMmvGMB2sFD5).
Branch: `claude/merge-r21`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ d6b5f61d (Version 387).
Plan: INT-R20's recommendations, full size: wave A R21-01..06. Briefs: docs/agents/R21-BRIEFS.md.

## MDMP (abbreviated)
- Mission: INT-R21 runs round 21 from v387 and delivers one green round PR (claude/merge-r21) to MAIN 12, closing round 20's named leftovers and the X-cost legality gap (601.2c).
- Facts found at the start: Julian Bashir, Frontier Doctor and Sins of the Father ARE in the data (trc.json); round 20 searched "Dr. Julian Bashir" / "Sins of the Father III". Area 9 (import) is not needed: both go to R21-02 as stretch. Cormela is "Cormela, Glamour Thief" (snc.json).
- COAs: A six disjoint owned areas in parallel, each with its own anchor (INT-R20's plan); B pair Star Trek areas 1+2 in one session (fewer start-ups, one bigger diff, slower); C skip area 6 (small, person-only today). Chosen A: disjoint owners and distinct anchors cost the least merge work; spend is not a constraint.
- Wargame: R21-03 (X sheet) and R21-04 (lock / target sheet) may both touch how targets are offered: R21-03 merges first, by hand; R21-04 tryCounter0 may move the fingerprint (Cryptic Command in built-in decks); R21-06 changes the autopilot block pass (fingerprint may move); R21-01 may touch effectiveCost0 / manaUnits (unowned, named lines). Regression files: r20-01..06/10, r19-01..05, r18-01/02/06, r17-03/05, r16-05, r15-08.
- Process changes applied this round (INT-R20 (a)-(e)): distinct anchors per block; card lists only from card-verdicts; matrix-check --strict with QNA at merge; a tests-only bug-finder may take the fix; INT-R21 opens the round PR and adds What's new.
- CLAUDE.md (MAIN 12's request): "Round-20 process rules" line added after "Never stop for spend limits"; the last sentence of the Round-18 line ("While weekly usage shows a warning ...") deleted.

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|
| R21-01 | session_01K5kL4Ye3YijzjtkiTMTpwk | claude/r21-01-trk-tokens | Star Trek tokens + mana leftovers | Active |
| R21-02 | session_01K5kL4ZVoVUkVRboXdyZmk7 | claude/r21-02-trk-other | Star Trek "other" leftovers (+ Bashir, Sins of the Father) | Active |
| R21-03 | session_01K5kL4XWEyL4cEVDUgsdbkQ | claude/r21-03-xcost | X-cost legality (601.2c) | Active |
| R21-04 | session_01K5kL4YmCv7APpoehtNrusz | claude/r21-04-modal4 | modal part 4 | Merged c0b3cf1; follow-up (Rain Remote) |
| R21-05 | session_01K5kL4VxBNxVXqV6DDMQGhy | claude/r21-05-adventure2 | adventure part 2 | Merged b96585ca; follow-up (Hela) |
| R21-06 | session_01K5kL4VLxa75Mq5cmrnRu8F | claude/r21-06-blocktime | block-time abilities | Active |
| R21-07 | session_01K5kL4X33c36Z8CZ5paoHNv | claude/r21-07-dilemma | dilemma mechanic (wave B) | Active |

## Test status
- 18:27Z v387 baseline (worktree d6b5f61d): sweep, fingerprint and probe 'before' (--all-cards, 4 shards) started.
- 18:28Z six wave-A sessions started (Sonnet medium) from claude/merge-r21 @ 7ec972ab. Area 9 not started: both cards found in the data (to R21-02 as stretch).
- 18:31Z v387 baseline: fingerprint d26ea4c2 (= v383 / v381); sweep bad 0, 3213 turns, 10739 questions, every kind = round 20's final (target 565); probe 'before' 10445 cards, 7884 open lines on 5880 cards (WAIT 3872, IGNORED 1723, PARTIAL 752, SILENT 331, NOOP 213; = INT-R20's 'after'). Sent to all six.
- 18:36Z MAIN 12: the owner approved area 7 (dilemma). R21-07 brief added (wave B, starts once R21-04 is merged). Card names checked with card-verdicts: Jett Reno, Problem Solver; Elim Garak, Simple Tailor; Gabriel Lorca, Mirror Menace (the short names are not found). R21-06 start: r2106BlockAbs in resolveCombatVs; one unowned line in enterWithTriggers (graft counters, 702.58a) approved.
- 18:37Z R21-03 heads-up (2eab25a, not yet reported): unowned lines touched: castCard X-sheet block, generic bounce parse (mvX), doBounce (mvX filter), castScore block after Entrancing Melody's; own block r2103Line (Dominate) after r2010Line. Check by hand at merge.
- 18:41Z R21-04 Complete c0b3cf1 (engine green): Cryptic Command's second mode on the held-back counter path (r2104Second before tryCounter0; person gets the 'mode' sheet, autopilot best by fxValue); Rain of Thorns mode 3 'destroy target land' (r2003Line one line, removal landAny, locked at cast); Witch of the Moors edict hits every opponent in a Pod (parseEffects edict line ~825, narrowed); card tests Witch, Grave Venerations, Cormela. Fingerprint 1 line (pod 6 20/6/11/3 -> 19/6/12/3, zul-ashur's Witch). Merged clean; r21-04, r20-02/03/04, r19-03, r18-01, r17-05, r16-05, r15-08 pass; matrix-check --strict 5 cards 0 gaps 0 warnings. Known issue: Rain of Thorns land mode via the remote harness gave seat 1 no target sheet (follow-up sent). Cryptic's bounce target is picked as the counter resolves (the held-back counter resolves at once).
- 18:42Z R21-07 (wave B, dilemma) started (Sonnet medium, session_01K5kL4X33c36Z8CZ5paoHNv) from 03d23580. R21-04 follow-up (Rain of Thorns land-mode Remote) sent as a new report.
- 18:47Z R21-05 Complete b96585ca (engine green): Hela // Dark Tutor (Vengeance half: graveyard only, exiled after it resolves; fx r2105Tutor; Zombie trigger kind 'anyLoseLife' via r2105Lost), Midgar moved to the a.advHalf path (old CT49 a.adventure block removed; its menu code is now dead), castAdventure0 counted an Adventure twice in spellsCast (fixed: every Adventure; Aetherflux). Unowned lines named: oppLostLife (1 call), loseLife fx case (1 call), new fx case r2105Tutor; teach-ct49 one check. Sweep = v387, fingerprint d26ea4c2 (0 lines). Merged clean; r21-04/05, r20-05, teach-ct49, review297, t143-f, r5-02, r6-04, r7-04, r19-04, combo-more pass; matrix-check --strict 2 cards 0 gaps 0 warnings. Countered Dark Tutor stays in the graveyard: accepted (like 715.4). Follow-up sent (Oracle gaps): Hela must trigger on ANY player's loss from any cause, ask a seated person the 'may', and treat each player's loss separately in a Pod.
