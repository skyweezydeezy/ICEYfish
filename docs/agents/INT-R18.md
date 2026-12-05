# INT-R18: round-18 integration (compile and test)

Role: TASK session, integration for round 18 (INT-R18), Opus medium. Session session_01K5kL4XY8aSNLXQCATKYZLm. Reports to MAIN 12 (session_01K5kL4XULdVJMmvGMB2sFD5).
Branch: `claude/merge-r18`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 477c1c11 (Version 379).
Plan: MAIN 12's reduced round (COA B) from docs/agents/INT-R17.md recommendations: wave A R18-01, R18-03, R18-06; wave B stretch R18-02. Briefs: docs/agents/R18-BRIEFS.md.

## MDMP (abbreviated)
- Mission: INT-R18 runs round 18 from v379 and delivers one green branch, claude/merge-r18, to MAIN 12, closing the engine's known rules-timing gaps (modal / gyReturn targets at cast, one charge-counter path, sorcery-speed gates + person menus) while weekly usage is at "allowed_warning".
- COAs: A three owned areas in parallel, R18-02 after R18-03 + R18-06 (MAIN's choice); B serial (slower, same cost); C fold R18-02 into R18-03 (one session over two hot spots: conflicts inside a session, too large). Chosen A.
- Wargame: R18-03 and R18-02 both near charge counters (merge 3 first); R18-06's Station gate sits in the menu path R18-02 builds on (merge 6 before 2 starts); R18-01 alone at CAST_LOCK / lockTargets, regression = r17-05, r16-05, r15-08.
- Merge order: R18-03 -> R18-06 -> R18-01 (any time); R18-02 from merge-r18 after 3 and 6.

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|

## Test status
- 12:23Z v379 baseline (worktree 477c1c11): sweep, fingerprint and probe 'before' (--all-cards, 4 shards) running.
