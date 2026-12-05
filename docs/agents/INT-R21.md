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

## Test status
- 18:27Z v387 baseline (worktree d6b5f61d): sweep, fingerprint and probe 'before' (--all-cards, 4 shards) started.
