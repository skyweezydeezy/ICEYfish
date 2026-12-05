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
| R16-01 | session_01K5kL4V9ZiXuozcpRWGheKv | claude/r16-01-teach | A1 Teach pipeline part 2 (tool) | Integrated 06888a2 |
| R16-05 | session_01K5kL4Y3HH2MeegLQP98TKq | claude/r16-05-locks | A5 resolution-time picks | Active |
| R16-06 | session_01K5kL4VAodZj7tNJN4Dch5j | claude/r16-06-scaffold | A6 scaffold coverage (tool) | Integrated c71aa337 |
| R16-08 | session_01K5kL4Y34NpNZhDYH9Unf6m | claude/r16-08-leftovers | A8 round-15 card leftovers | Active |
| R16-TRK | session_01K5kL4ZSMN7gzixCXvUTCYu | claude/r16-trk | Star Trek data import | Active |

## Test status
- 09:53Z all five started (Sonnet medium) from claude/merge-r16 @ 6d548ea4 (= v374 fa7072e8 + briefs). Baseline sweep + fingerprint running in a worktree at fa7072e8.
- 09:59Z v374 baseline (worktree fa7072e8): fingerprint 8ea75ef0a10c84c5d4386054308a7600 (= v368); sweep bad 0, 3213 turns, 10735 questions: counter 2081, resolve 2072, pay 1797, priority 1619, may 590, target 564, color 389, search 329, discard 290, protect 182, arrange 169, explore 124, x 98, mode 97, instant 86, shock 68, tax 44, sacrifice 43, ringbearer 39, imprint 28, land 12, tribe 9, player 3, combo 2.
- 09:55Z MAIN 11: Nauctis preview data is committed after all (PR #435, nau.json 7 cards + index entry, r15-06 fix) -> Version 375, which also carries the v374 What's new line. R16-TRK told to merge live first and keep the nau entry.
- 10:03Z R16-01 Complete 06888a2 (engine green): teach-probe path tested with mock events (#405/#411/#422/#423, unknown, gap, null body, non-Teach, edit); teach-comment.js hardened (paged comments, edits only the bot's own marker comment, clip < 65536, repo '..' refused); NEW tools/engine/teach-group.js (issues -> mechanic groups -> one suggested session each, --skeleton DIR); comment ends with the new-card-test.js start command; skeletonFor() uses new-card-test.js CLI only (no new export). r16-01 34. Merged out of order (tool only, no new-card-test.js edit): r16-01 34/34, r15-03 31/31; re-run r16-01 after R16-06. Proposed CLAUDE.md Teach-triage line: in the report to MAIN.
- 10:05Z live Version 375 (0f2058f0: nau.json preview data, r15-06 isolation, What's new v374) merged into merge-r16 (83bf7bf5); r15-06, sets 665 pass. v375 re-baseline running (worktree 0f2058f0). PR #436 (nac/mdd/mdc/pw27 preview sets) -> v376 soon; R16-TRK told to merge live and keep every preview:true entry.
- 10:07Z R16-06 Complete c71aa337 (engine green): new-card-test.js multi-step ('[Duel seated] sequence', 'Cancel step K', '[Remote sN step K kind]') and hidden-info ('[Remote hidden sN]', remote() r.shown[device]) skeletons, mkRemote hand-copy fix (new files only); matrix-check SEAT1 / WEAKP warnings (exit code only with --strict). r16-06 27 (Charming Prince, Demonic Tutor; 0 gaps 0 warnings). Flags on r13-r15 files: SEAT1 11 cards, WEAKP 10 cards (docs/agents/R16-06.md; next round). Merged: r16-06 27, r16-01 34 (after A6: skeleton path still passes), r15-04 20, r15-03 31.
