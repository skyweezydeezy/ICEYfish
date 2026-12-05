# INT-R15: round-15 integration (compile and test)

Role: TASK session, integration for round 15 (INT-R15), Opus medium. Reports to MAIN 11 (session_01K5kL4VhLQxmDmpTcJzyqm6).
Branch: `claude/merge-r15`, from the live branch `claude/visual-goldfish-calculator-1ztks5` @ 96810ab6 (Version 366).
Plan: the owner's round-15 scope (PROJECT_STATE.md 2026-12-04 10:41Z / 10:47Z entries) + docs/agents/INT-R14.md recommendations. Briefs: docs/agents/R15-BRIEFS.md (commander's intent, mission, COA).

## MDMP (abbreviated)
- Mission: eight Sonnet work sessions from v366 close the built-in decks' open probe lines (66 NOOP, 1 SILENT, 8 Pony PARTIAL) and build the Teach / preview / scaffold tools, plus ~10 top-3000 cards; one branch to MAIN 11.
- COAs: A cards only (decks + Pony + top-3000); B tools only; C both, in two waves. Wargame: A leaves "testing process for new cards" undone; B leaves the decks' gaps open; C risks merge conflicts in sim.js, but only 02 / 05 / 07 / 08 touch it, and the hot spots are owned. Chosen: C.
- Merge order: 01, 03, 04 any time (tools); 05 before 02 / 07 / 08 where they touch player-lock / damageOpp (else any order); 06 after 03; 08 after 01.

## Roster
| Id | Session | Branch | Area | Wave | Status |
|---|---|---|---|---|---|
| R15-01 | | claude/r15-01-deckprobe | deck watch list, probe side (tool) | A | Active |
| R15-02 | | claude/r15-02-pony | My Little Pony cards | A | Active |
| R15-03 | | claude/r15-03-teachprobe | Teach-issue probe workflow | A | Active |
| R15-04 | | claude/r15-04-scaffold | six-mode scaffold + test hygiene | A | Active |
| R15-05 | | claude/r15-05-lists | shared-helper lists + cast-time targets | A | Active |
| R15-07 | | claude/r15-07-top3000 | top-3000 unread cards | A | Active |
| R15-06 | | claude/r15-06-preview | pre-teach preview sets | B (from 03) | Planned |
| R15-08 | | claude/r15-08-deckgaps | built-in deck real gaps | B (from 01) | Planned |

## Test status
- 04:09Z started. Base v366 (96810ab6). Baseline in worktree at 96810ab6: fingerprint a36ab3a41d0fdc18d34e27b062e113fc. Sweep running.
- 04:20Z oracle-probe --all-decks on v366: 1611 cards; NOOP 66, PARTIAL 8 (+ Song of the Dryads, Worldgorger Dragon = 10 watch-list PARTIAL lines incl. the 8 Pony), SILENT 1 (Life from the Loam, Dredge 3). preteach.js 3000: 36 cards need teaching.
