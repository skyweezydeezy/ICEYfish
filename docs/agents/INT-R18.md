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
| R18-01 | session_01K5kL4X4jJsQzfbcrXGLCF4 | claude/r18-01-modal-lock | modal / gyReturn targets at cast | Active |
| R18-03 | session_01K5kL4XwtZtbqbRFGKbPPmQ | claude/r18-03-charge | charge counters through one helper | Verified eb8cdad, archived ($1.61, 24k out) |
| R18-06 | session_01K5kL4YH8xWPRgFdNoafcuG | claude/r18-06-menus | sorcery-speed gates + person menus | Active |

## Test status
- 12:23Z v379 baseline (worktree 477c1c11): sweep, fingerprint and probe 'before' (--all-cards, 4 shards) running.
- 12:24Z three wave-A sessions started (Sonnet medium) from claude/merge-r18 @ b762ad03.
- 12:26Z v379 baseline (worktree 477c1c11): fingerprint d26ea4c2122232d87c9a3956679d199e (= INT-R17 / v379 expected); sweep bad 0, 3213 turns, 10736 questions (target 562, mode 97, protect 183, sacrifice 43, ...; = R17 + X0). Sent to all three. Probe 'before' (--all-cards, 4 shards, ~2 min): 7888 cards, 16300 lines, 1923 problem cards (SILENT 159, NOOP 157, IGNORED 598, PARTIAL 331).
- 12:34Z R18-03 Complete eb8cdad (engine green): staged-station branch of addCounters now runs countersPutAfter; Enterprise-D (r17ChargeAfter) fires from any charge source with the real amount; Geordi (x2) / Optimization Annex (+1) in counterAmount (plus first, then doublers); proliferate reaches a Spacecraft's charge. r18-03 69. Named lines outside its hot spots: r17StationTap and r17SpacecraftEnter drop their r17ChargeAfter calls; proliferate fx (2 lines). Sweep = baseline (10736, every kind), fingerprint d26ea4c2 (0 lines).
- 12:35Z merged (8045dd7d), clean. r18-03, r17-01/02/03/05, r16-05 pass; matrix-check --strict r18-03: 7 cards 0 gaps 0 warnings. Fingerprint re-run at eb8cdad (worktree): byte-identical to v379 (0 lines). R18-02 (stretch) waits for R18-06.
- 12:41Z GitHub engine green on 29e53193 (v379 + R18-03). R18-03 archived (unpushed_work false; $1.61, 23.8k output tokens).
