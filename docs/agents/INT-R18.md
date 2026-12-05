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
| R18-01 | session_01K5kL4X4jJsQzfbcrXGLCF4 | claude/r18-01-modal-lock | modal / gyReturn targets at cast | Verified 36db97b, archived ($2.70, 50k out) |
| R18-03 | session_01K5kL4XwtZtbqbRFGKbPPmQ | claude/r18-03-charge | charge counters through one helper | Verified eb8cdad, archived ($1.61, 24k out) |
| R18-06 | session_01K5kL4YH8xWPRgFdNoafcuG | claude/r18-06-menus | sorcery-speed gates + person menus | Verified 7f87eaf, archived ($2.63, 51k out) |
| R18-02 | session_01K5kL4X3yuwh2YBLdzieMNb | claude/r18-02-planet | Planet + Station stretch (wave B) | Active |

## Test status
- 12:23Z v379 baseline (worktree 477c1c11): sweep, fingerprint and probe 'before' (--all-cards, 4 shards) running.
- 12:24Z three wave-A sessions started (Sonnet medium) from claude/merge-r18 @ b762ad03.
- 12:26Z v379 baseline (worktree 477c1c11): fingerprint d26ea4c2122232d87c9a3956679d199e (= INT-R17 / v379 expected); sweep bad 0, 3213 turns, 10736 questions (target 562, mode 97, protect 183, sacrifice 43, ...; = R17 + X0). Sent to all three. Probe 'before' (--all-cards, 4 shards, ~2 min): 7888 cards, 16300 lines, 1923 problem cards (SILENT 159, NOOP 157, IGNORED 598, PARTIAL 331).
- 12:34Z R18-03 Complete eb8cdad (engine green): staged-station branch of addCounters now runs countersPutAfter; Enterprise-D (r17ChargeAfter) fires from any charge source with the real amount; Geordi (x2) / Optimization Annex (+1) in counterAmount (plus first, then doublers); proliferate reaches a Spacecraft's charge. r18-03 69. Named lines outside its hot spots: r17StationTap and r17SpacecraftEnter drop their r17ChargeAfter calls; proliferate fx (2 lines). Sweep = baseline (10736, every kind), fingerprint d26ea4c2 (0 lines).
- 12:35Z merged (8045dd7d), clean. r18-03, r17-01/02/03/05, r16-05 pass; matrix-check --strict r18-03: 7 cards 0 gaps 0 warnings. Fingerprint re-run at eb8cdad (worktree): byte-identical to v379 (0 lines). R18-02 (stretch) waits for R18-06.
- 12:41Z GitHub engine green on 29e53193 (v379 + R18-03). R18-03 archived (unpushed_work false; $1.61, 23.8k output tokens).
- 12:42Z R18-01 Complete 36db97b (engine green; merged 29e53193 before reporting): modal spells choose modes (601.2b) then targets (601.2c) at cast (mode sheet, target sheets, Cancel); gyReturn 'target ... card from your graveyard' picks at cast (f.lockCast, distinct for 'one or two'); 608.2b re-check at resolution. Make It So, Stray from History, Kolaghan's Command, Abzan Charm, Boros Charm, Regrowth, Prismari Command. r18-01 100. Three CAST_LOCK lines in its block; one decide.js fxLabel line (no new kind). Abilities, 'at random', entwine, escalate modals still choose at resolution. Sweep / fingerprint = baseline.
- 12:45Z merged (2b807f18), clean. 74 modal / gyReturn regression files pass; matrix-check --strict r18-01 7 cards 0 gaps 0 warnings. Batch 1 (worktree 2b807f18 = v379 + R18-03 + R18-01): sweep bad 0 / 10736 every kind = baseline; fingerprint byte-identical (0 lines).
- 12:45Z R18-06 Complete 7f87eaf (engine green; base b762ad03, its later merge commit a29c5536 not taken: merged at the REPORTED commit): sorceryWhy(g) (active main phase, not in combat, empty stack, not a response) gates Station, the 3 Equip entries, Level up and 'activate only as a sorcery'; responseAbilities sets d._respMenu (reset in finally); Crew stays instant speed. Anypony (Nightmare Moon) via new exports anyoneMenu / useAnyone (a seated opponent pays the whole cost; autopilots never use it). Shared change reported after the fact: three new sim.js exports (additive). r18-06 95; r8-09 wording updated. Sweep / fingerprint = baseline.
- 12:48Z merged (e1c97f4b), clean. 170 ability-menu / equip / level / station regression files pass (with r18-01/03/06); matrix-check --strict r18-06 8 cards 0 gaps 0 warnings. Pushed e1c97f4b. Full-batch sweep, fingerprint and probe 'after' (worktree e1c97f4b) running.
- 12:50Z wave B: R18-02 started (Sonnet medium) from e1c97f4b: usage held up (R18-03 $1.61), both its parents merged.
- 12:53Z full wave A (worktree e1c97f4b = v379 + R18-03/01/06): sweep bad 0, 3213 / 10736, every kind = baseline; fingerprint d26ea4c2 byte-identical (= union of reported lines: 0). Probe like with like (oracle-probe.js unchanged; before = worktree 477c1c11, after = worktree e1c97f4b; --all-cards, 4 shards, ~2 min): 7888 cards both; 2 cards better (Geordi La Forge 1 -> 0, Optimization Annex 1 -> 0 open lines), 0 worse, no other verdict changed. R18-01 / R18-06 are timing / menu work the probe cannot see (expected).
- 12:52Z R18-06 sent a new head a29c553 = 7f87eaf + merge of 29e53193 (no new R18-06 code; merge-r18 already contains both).
- 12:57Z GitHub engine green on e1c97f4b (all 4 shards, plan, windows). R18-01 and R18-06 archived (unpushed_work false).
