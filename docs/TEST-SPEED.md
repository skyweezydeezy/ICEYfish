# Test speed (TEST-SPEED)

`.github/workflows/tests.yml` runs the engine suite as 8 shards at the same time; a final job named `engine` needs all of them.

- **Longest first.** `tests/run.js` starts the slowest file first (seconds per file in `tests/timings.json`; a file with no record counts as the average).
- **Shards.** `node tests/run.js --shard i/N` runs shard i of N (1-based). Files are dealt out longest-first to the lightest shard, so shards carry equal recorded time. `--list` prints what a run would take, with seconds: `node tests/run.js --shard 2/8 --list`.
- **Private-repository triggers (design D2, `docs/agents/PRIV-CI.md`).** The suite runs on pushes to the default branch and to `claude/merge-*` / `claude/teach-ship-*`, on pull requests, and on `workflow_dispatch`; other work-branch pushes run nothing. A dispatch on a branch is one run; its status is the job "engine".
- **No duplicate run.** A pull request from this repository whose branch the push trigger matches (`claude/merge-*`, `claude/teach-ship-*`, the default branch, `main`, `master`) is not tested again: its push run's checks show on the same commit. A fork, or a branch that does not match, is still tested.
- **Slow file warning.** An engine file over 60 s prints `SLOW` (a GitHub annotation in CI, never a failure). Budget for a new test file: under 30 s when run alone; split or cut games that do not change what it proves.
- **Timings.** Every shard uploads `timings-shard-i.json` as an artifact (14 days). CI never commits. To refresh, from a work branch:
  `gh run download <run-id> -p 'timings-shard-*' -D /tmp/t && node tests/run.js --merge-timings /tmp/t` and commit `tests/timings.json`.
  Locally: `node tests/run.js --write-timings` (all files, merged into the file). Timings are only used to order and balance; a stale file costs speed, never correctness.

## TEST-FAST (2026-12-06): 8 shards, and the slowest files cut to about 30 s alone
- **8 shards.** `engine shard i/8` (the aggregate check is still exactly `engine`). Wall time of the whole suite on a dispatch went from about 7 min (4 shards, unevenly loaded: 240-409 s) to 3.5 min (8 shards, 158-197 s each). Hosted runners are small (loaded times are 2-3x the time alone), so "over 60 s" in `timings.json` is not "over 60 s alone".
- **Split by slice** (shared body in `tools/engine/<name>-part.js`, each `tests/engine/<name>*.test.js` is one line `require(...)(k, K)`): `table-facts` (3), `fuzzy-rules` (4), `seat-parity` (2). Each part builds only the decks/cards it plays; seeds never depend on the part, so the parts together play exactly the old games. `compare-parallel` is two files (diagnose / A-B test).
- **Indivisible searches** (`tune`, `tune-kill`, `tune-next-bracket`, `tune-next-limits-c`) play their jobs on worker processes (`tests/lib/workers.js`): the search is the same `tuneAsync` / `nextBracketAsync` driver, whose part results join in game order, so the result is exactly the single run's (compared line by line: identical output). Alone this is about 3x faster; in CI the total CPU is unchanged.
- Still over 30 s alone: `deck-tools` (35 s, spawns the deck tools one after another; owned by TOOL-DECKS).
