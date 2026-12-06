# TEST-FAST (branch claude/test-fast)
Mission (MDMP, short): make the engine suite faster without weakening a check. COA chosen: 8 shards + split by slice where a file is a list of independent cases, worker processes where it is one indivisible search (other COA, "cut games", rejected: statistical checks already sit at their minimum n).

| file | alone before | alone after | how the union is unchanged |
|---|---|---|---|
| fuzzy-rules | 68 s | 4 files, 20-22 s | 10460 cards partitioned by index % 4; every card is analysed 3x as before; guessed 32+20+21+20 = 93, far 359+366+410+400 = 1535 (old file: same totals); old thresholds >=10 / >=100 became >=3 / >=25 per part; 20 checks (part 0) + 10 x 3 |
| table-facts | 60 s | 3 files, 18-25 s | 85 decks = 29+28+28 games, 8 matches = 3+3+2, pod in part 0, same seeds; each part builds only its decks (setup was 16 s x 3 processes) |
| seat-parity | 40 s | 2 files, 9-12 s | the 6 cases split 3+3; only their decks built (loadDecks(only)); same 6 PASS lines |
| compare-parallel | 33 s | 10 s + 15 s | one check each (diagnose / A-B); the single A-B run plays in a second process at the same time, its JSON compared |
| tune | 52 s | 22-25 s | worker processes; output byte-identical to the old run (diff of the PASS lines, incl. medians and z) |
| tune-kill | 38 s | 16-18 s | same, identical |
| tune-next-bracket | 36 s | 18 s | same, identical |
| tune-next-limits-c | 30 s | 14 s | the three tunes run side by side on workers |
| impact, compare-b, lab-scenarios | 25 / 26 / 23 s | unchanged | already under 30 s alone (loaded 41-49 s in CI) |
Runner: 4 shards ~1326 s runner time, 7 min wall (run 47660411618) -> 8 shards 1420 s, 3.5 min wall (run 47661374445). Billed minutes go up a little (8 jobs x about 3 min each), wall time halves.
Not done: deck-tools (35 s alone, TOOL-DECKS' new file; its tool runs are sequential); timings.json refreshed from the 8-shard run.
