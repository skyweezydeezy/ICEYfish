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
| R15-01 | session_01K5kL4XZccs8pQFtUj3kgtd | claude/r15-01-deckprobe | deck watch list, probe side (tool) | A | Active |
| R15-02 | session_01K5kL4XAngPodiqEtfVNkkf | claude/r15-02-pony | My Little Pony cards | A | Active |
| R15-03 | session_01K5kL4Zm1HhDP8nUkttU51W | claude/r15-03-teachprobe | Teach-issue probe workflow | A | Active |
| R15-04 | session_01K5kL4ZXgrGTcU9p3jvvYQX | claude/r15-04-scaffold | six-mode scaffold + test hygiene | A | Active |
| R15-05 | session_01K5kL4WKnuGtfWDm6HVmehy | claude/r15-05-lists | shared-helper lists + cast-time targets | A | Active |
| R15-07 | session_01K5kL4Va8KfHZnngYF1ooQL | claude/r15-07-top3000 | top-3000 unread cards | A | Active |
| R15-06 | | claude/r15-06-preview | pre-teach preview sets | B (from 03) | Planned |
| R15-08 | | claude/r15-08-deckgaps | built-in deck real gaps | B (from 01) | Planned |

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
