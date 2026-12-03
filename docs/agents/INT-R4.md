# INT-R4: round-4 integration (compile and test)

Role: TASK session, integration for round 4. Reports to MAIN (MAIN 7, session_01K5kL4XKnvi4QZXz2KidhCi).
Branch: `claude/merge-r4`, started from `claude/merge-v318` @ c15e9305.

## Job
Merge the ten round-4 branches (`claude/r4-NN-<name>`, R4-01..R4-10, all from c15e9305) in dependency order,
test each batch, push, wait for GitHub "Tests". No PR to the default branch, no merge into it; MAIN does that.

Per batch: each merged branch's own test file(s); `node tests/run.js fastest-duel`;
`node tools/every-default-sweep.js` (bad must be 0);
`node tools/autopilot-fingerprint.js /home/user/iceyfish <out> --olog` (root must be absolute).
Baseline fingerprint (v318): e6b27423. Every change of hash must be explained by a branch's report.
Never regenerate `decks/fastest.json` in full; only `--only=<deck>` for a win that stops replaying.

## Status (2026-12-03)
- Live branch still at Version 317 when this session started; merge live into this branch once it says 318.
- Roster received from MAIN 09:29Z (below). Suggested order: R4-09 first, then R4-03 and R4-05 (shared paths), then the rest.
- MAIN: no further push of this branch until Version 318 is live and merged in (the note-only push at the start already happened).
- This session cannot schedule reminders (session-depth limit): it only wakes on messages.

## Roster (all from c15e9305; tests `tests/engine/r4-NN.test.js`, notes `docs/agents/r4-NN.md`)
| Id | Session | Branch | Area |
|---|---|---|---|
| R4-01 | session_01K5kL4ZCrWvkLotGY51asxq | claude/r4-01-fam1 | fam-1 round 3 |
| R4-02 | session_01K5kL4ZpBHYQDzx445Dp7hD | claude/r4-02-fam2 | cycled count, land-to-graveyard, permissions |
| R4-03 | session_01K5kL4YCPTrEsVS44PgUdsH | claude/r4-03-disturb | Disturb (shared cast path) |
| R4-04 | session_01K5kL4Yt2goC4BFHHNbXUBp | claude/r4-04-fam3 | fam-3 leftovers |
| R4-05 | session_01K5kL4Vj5Lr9oFpp6LC2oGW | claude/r4-05-pwattack | planeswalker attacks (moves the fingerprint) |
| R4-06 | session_01K5kL4VthY5WSKLvbbqyMiW | claude/r4-06-copyab | copy-your-ability, cast-copy triggers |
| R4-07 | session_01K5kL4Ynt7oEhmpyKVwNL5V | claude/r4-07-redirect | redirect subsystem |
| R4-08 | session_01K5kL4VMr9KLRL4xk8Fcb8T | claude/r4-08-auras-steal | hostile Auras, steal, become-a-copy |
| R4-09 | session_01K5kL4Xa7e74dXTSvw36Z67 | claude/r4-09-bugs | engine bugs |
| R4-10 | session_01K5kL4ZV93UjjcctxFWAunc | claude/r4-10-fam5 | probe family 5 |
Expect `tests/README.md` row conflicts: keep every row.

## Merged
| Branch | Commit | Own tests | Notes |
|---|---|---|---|
| claude/merge-v318 (Kiki-Jiki fix) | c42f6ca | missing-interactions 21/21 | bundle head, merged before live said 318; merge live again once it does |
| claude/r4-03-disturb | 53b304a | r4-03 98/98 | clean merge; fingerprint unchanged (as reported) |
| claude/r4-02-fam2 (Partial: Permissions list not started) | 683c786 | r4-02 95/95 | tests/README.md row conflict, both rows kept; fingerprint unchanged (as reported) |
| live, Version 318 | 790ec38 | | merged 10:07Z |
| claude/r4-09-bugs | 3aba3f1 | r4-09 29/29 | clean |
| claude/r4-05-pwattack | f3bbb6b | r4-05 21/21 | clean; moves the fingerprint to a9087874 (reported and explained in docs/agents/r4-05.md) |
| claude/r4-10-fam5 | 8e8618b | r4-10 180/180 | clean |
| claude/r4-04-fam3 | 32ed2fa | r4-04 149/149 | sim.js hurtCreature: R4-04's Vessel hook line + R4-05's loyalty loss on the damage line, both kept; README rows |
| claude/r4-08-auras-steal | e0a933f | r4-08 92/92 | README rows only |
| claude/r4-07-redirect | 5d61559 | r4-07 60/60 | README rows only; it edited stack-cards and rules-batch27 tests (both pass) |
| claude/r4-06-copyab (Partial: Gorion needs Adventure casting) | 8ba4e8a | r4-06 181/181 | sim.js, both sides kept: activateLoyalty stackRun (R4-09 r409Tgt wrap + R4-06 `{ loyalty: true }`), mustAttack (R4-08 fealtyAura + R4-06 g.forceAtk); README rows |
| claude/r4-01-fam1 | e48eb03 | r4-01 191/191 | sim.js, both sides kept in 3 places: ability worth list (R4-09 millTarget + R4-01 mapTransform), enterWithTriggers etb line (R4-04 Danny Pink guard + R4-01 sliverGrants), Decree cycling (R4-02 r402Cycled + R4-01 Arashi channel block); it changed one fam-1 line (609/609) |

## Test status
Batch 1 (v318 fix + R4-03), 09:58Z: r4-03 98/98, missing-interactions 21/21, fastest-duel 10/10, every-default-sweep bad 0, fingerprint e6b27423 (unchanged). GitHub Tests: pending.
Batch 2 (+R4-02), 10:06Z: r4-02 95/95, r4-03 98/98, fam-2 408/408, fam-3 65/65, missing-interactions 21/21, fastest-duel 10/10, sweep bad 0, fingerprint e6b27423 (unchanged).
Batch 3 (live 318 + R4-09, 05, 10, 04, 08, 07), 10:12Z: all eight r4 files pass (counts in the table), fam-1 609, fam-2 408, fam-3 65, fam-4 316, missing-interactions 21, stack-cards 17, rules-batch27 40, version 12, fastest-duel 10/10, sweep bad 0. Fingerprint a9087874bd3ac628b3da104e96ca17f0 = exactly R4-05's reported hash, so the other seven branches leave it unchanged. GitHub Tests: pending.
Batch 4 (+R4-06), 10:17Z: r4-02..r4-10 (nine files), missing-interactions, fastest-duel, fam-4, artifact-combo, loyalty*, planeswalker*: 18 files, all pass. Sweep bad 0. Fingerprint a9087874 (unchanged from batch 3, as R4-06 reported). GitHub Tests: pending.
Batch 5 (+R4-01, ALL TEN IN), 10:34Z: r4-01 191, r4-02 95, r4-03 98, r4-04 149, r4-05 21, r4-06 181, r4-07 60, r4-08 92, r4-09 29, r4-10 180, fam-1 609, fam-2 408, fam-3 65, fam-4 316, missing-interactions 21, stack-cards 17, rules-batch27 40, rules-batch81 14, version 12, fastest-duel 10: 20 files, 0 failed. Sweep bad 0. Fingerprint a9087874bd3ac628b3da104e96ca17f0 (only R4-05 moves it). GitHub Tests: pending.
Also on this branch: CLAUDE.md watcher-model line (asked by MAIN), version.test.js 12/12.

## Open failures
None.

## Next action
Wait for GitHub Tests (engine + windows) green on the head, collect token usage, send the full report to MAIN. R4-02..R4-10 sessions are archived: failures in their areas go to MAIN; R4-01 is still active.
The owner (in this session, 2026-12-03): "Full report includes token usage". The final report to MAIN carries a table, one row per session (R4-01..R4-10 and INT-R4), from get_session: model, usage.input_tokens / output_tokens / cache_read_tokens / cache_write_tokens / cost_usd and context_usage.used_tokens. Collect it last so the numbers are final. Also flag: INT-R4 runs on claude-fable-5-2 medium, not Sonnet.
Wait for R4-01 (claude/r4-01-fam1, still working per MAIN). Then final checks, GitHub Tests green, and the report to MAIN.
