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
| (none yet) | | | |

## Test status
Nothing run yet (branch is identical to c15e9305 plus this note).

## Open failures
None.

## Next action
Wait for v318 to go live and for the first reports; then merge live, then the reported branches.
