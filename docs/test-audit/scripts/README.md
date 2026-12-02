# TEST-AUDIT measuring scripts

Copied from the TEST-AUDIT session's scratch directory; paths inside assume the repository at `/home/user/iceyfish` (edit `REPO`/`SRC`/`WT` at the top).

| Script | Use |
|---|---|
| `prof-preload.js` | `PROF_OUT=prof.jsonl NODE_OPTIONS="--require $PWD/prof-preload.js" node tests/run.js`: per file, time in engine load, JSON parse and the outermost engine calls |
| `prof-sum.js` | `node prof-sum.js prof.jsonl prof.csv`: per-file split (buildDeck / games / other / rest) |
| `cov-run.js` | `node cov-run.js <outdir> 4 [name filters]`: each engine file with `NODE_V8_COVERAGE`, reduced at once to covered byte intervals per `goldfish/static` script |
| `cov-analyze.js` | `node cov-analyze.js <outdir>/cov <out>`: global partition, per-file covered / unique chars, smallest superset (`coverage-per-file.csv`, `bits.json`) |
| `cov-groups.js` | `node cov-groups.js <out> local_base.json`: union and unique-to-group per file family; greedy cover |
| `mut-run.js` | `node mut-run.js <scratch> <maxSecondsPerFile> [patch filters]`: revert one fix hunk at a time in a worktree (`<scratch>/wt`), run the files whose coverage touches it |
| `scry-log.js` | `SCRY_LOG=x.jsonl NODE_OPTIONS="--require $PWD/scry-log.js" node tests/run.js --ui`: Scryfall requests and seconds per UI file |
