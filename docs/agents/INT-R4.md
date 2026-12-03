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
- Session ids of R4-01..R4-10: not yet received from MAIN.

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
