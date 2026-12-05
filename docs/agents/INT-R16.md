# INT-R16: round-16 integration (compile and test)

Role: TASK session, integration for round 16 (INT-R16), Opus medium. Reports to MAIN 11 (session_01K5kL4VhLQxmDmpTcJzyqm6).
Branch: `claude/merge-r16`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ fa7072e8 (Version 374).
Plan: MAIN 11's round-16 mission (small, demand-driven) + docs/agents/INT-R15.md recommendations (trimmed to areas 1, 5, 6, 8 + Star Trek data). Briefs: docs/agents/R16-BRIEFS.md.

## MDMP (abbreviated)
- Mission: five Sonnet work sessions from v374 make Teach requests faster to scope, ask card choices at the right time and load the Star Trek cards; one branch claude/merge-r16 to MAIN 11.
- COAs: A tools only (A1, A6); B cards only (A5, A8, TRK); C all five in one wave with owned files. Wargame: A leaves known card issues open; B leaves Teach scoping manual; C risks sim.js overlap between A5 and A8 only (separate blocks, A5 owns CAST_LOCK) and new-card-test.js between A6 and A1 (A1 only calls it). Chosen: C.
- Merge order: A6 -> A1; A5 -> A8; TRK any time.

## Roster
| Id | Session | Branch | Area | Status |
|---|---|---|---|---|

## Test status
