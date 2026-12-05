# TEST-SLIM: slimmer engine tests (tests-only)

TASK session TEST-SLIM (Sonnet medium). Branch `claude/test-slim`, from live Version 396 (merged live again before reporting). Touches only `tests/` (engine files, README rows, timings.json). No sim.js, r22-*, workflow or tool change, so the every-default-sweep and fingerprint are unchanged (round-13 rule, not re-run).

## Result (CI "Tests" runs on the branch, per-file seconds from `timings-shard-*`)
| | before | after run 1 (677a5951) | after run 2 (b03c7068, same files, rebalanced shards) |
|---|---|---|---|
| engine files | 718 | 711 | 711 |
| total file time (s) | 5801 | 4573 | 5296 |
| test step per shard (s) | about 312 | 218 / 234 / 339 / 352 | 269 / 335 / 354 / 368 |
| billable minutes per Tests run (4 shards + plan + engine + windows) | about 23 | about 19 | about 21 |

Runner speed varies about 15% between runs (run 2 ran the same files 16% slower in total), so the honest saving is **about 9-21% of file time, central ~15%, about 2-4 billable minutes per run**. "Before" = tests/timings.json at live v396 (CI numbers). timings.json now holds run 1's numbers (removed files dropped); the shards in run 2 were rebalanced from them. "engine" green on both pushed heads.

## What changed (one commit per kind)
1. **Smoke counts** (Frodo-deck "no errors" loops): confidant-shehulk, sorin, graveyard, boromir, grist-lands-jennifer, scry, spare-foods 600->150; liliana 400->100; life, food 500->125; tutors 600->150; tokens 400->100; fetchlands 200->80 (+MC 300->60); second-breakfast-a MC 500->150, -c 200/120->60/40 (mirror 120 kept); loyalty-c MC 400->100, pairings 20->6; spellslinger-8 vs-Frodo 200->40 (mirror 100 kept). Labels that quote a count quote the new one.
2. **Equivalence/shape**: table-facts one seeded game per deck (was 2); parallel-parts N halved; compare-parallel A/B 60->40 (still h2h n 20, diagnose 5 cards: non-empty); impact 200->150 (100 fails "outliers described"); policy-b 120->40.
3. **builtin-decks-* (8 files)**: goldfish 12->5 per deck, matches 4->2, pod games 3->2. Every deck still plays each mode.
4. **Chunk merges, duplicates removed** (each was one "N goldfish games run without errors" check, other seeds): spellslinger-games-2..6 -> covered by spellslinger-games-1 "60 goldfish games with the Veyran deck run without errors (seeds 100-159)"; second-breakfast-games-b -> second-breakfast-games-a "100 goldfish games with this deck run without errors (seeds 700-799)"; loyalty-program-games-b -> loyalty-program-games-a "100 goldfish games with the Loyalty Program deck run without errors (seeds 300-399)". Also ring-games-a 600->100 (no assertion, histogram only), ring-games-b 500->125, spellslinger-7 400->100 (kill by T10 ~96% vs 60%), loyalty-d pairings 20->6, mirror 200->100 (A52/B48, 40-60% band kept), suggest 400->150.
5. **interaction** mirror 150->80 (A44/B36, 38-62% band kept).
6. timings.json refreshed from CI.

Not touched (statistical or full-database, cutting would weaken them): tune, tune-kill, tune-next-bracket, tune-next-limits, compare, compare-b (their N sets the z), fuzzy-rules (analyses every card twice; both passes are the check), oracle-probe-decks/-2, decisions, remote. Not done: moving probes to a nightly job (nothing moved; every check still runs before every merge), merging the 350 small card files (178 s of first-buildDeck warm-up; conflicts with r22), `loadDecks(['a','b'])` option for teach-ct20b/fix-deckabilities-copy (touches tools/lib), the 45 vacuous checks.

## Per-file seconds (files that changed by 3 s or more, largest saving first; 45 shown, rest in the CI timings)
| file | before s | after s |
|---|---|---|
| loyalty-program-games-b | 54.2 | removed |
| sorin | 53.5 | 12.4 |
| life | 50.2 | 11.1 |
| fetchlands | 51.5 | 14.9 |
| spellslinger-games-6 | 36.6 | removed |
| parallel-parts | 67.3 | 31.5 |
| food | 49.5 | 14.2 |
| second-breakfast-games-b | 35.1 | removed |
| confidant-shehulk | 54.8 | 19.7 |
| loyalty-program-games-c | 48.8 | 15 |
| spellslinger-games-5 | 33.6 | removed |
| tune-next-bracket | 91.9 | 59 |
| scry | 44.1 | 11.8 |
| loyalty-program-games-a | 56.3 | 26.9 |
| tokens | 43.3 | 14 |
| builtin-decks | 60.2 | 31.1 |
| graveyard | 50.7 | 22.8 |
| suggest | 39.1 | 11.3 |
| spellslinger-games-3 | 27.7 | removed |
| tutors | 37.3 | 10.6 |
| tune | 96.3 | 70.4 |
| spellslinger-games-2 | 25.7 | removed |
| policy-b | 37.7 | 12.5 |
| ring-games-b | 35.7 | 10.6 |
| ring-games-a | 35.3 | 11.7 |
| spellslinger-games-7 | 30.9 | 7.4 |
| loyalty-program-games-d | 33 | 10.4 |
| grist-lands-jennifer | 32.5 | 11.6 |
| second-breakfast-games-a | 53.6 | 33.3 |
| spare-foods | 39.6 | 20.3 |
| boromir | 36.8 | 19.2 |
| spellslinger-games-8 | 45.3 | 28.5 |
| tune-parallel-c | 46.2 | 29.8 |
| fam-1 | 40.6 | 24.5 |
| oracle-probe-decks | 65.4 | 49.4 |
| compare-parallel | 89.9 | 73.9 |
| r8-06 | 35.3 | 19.4 |
| oracle-probe-decks2 | 74 | 58.4 |
| liliana | 28.5 | 12.9 |
| spellslinger-games-4 | 15 | removed |
| mirror | 41.9 | 27.9 |
| policy-c | 54.6 | 40.8 |
| builtin-decks-play-b | 36.5 | 24 |
| seat-parity | 47.3 | 35 |
| builtin-decks-goldfish-c | 23.9 | 12 |

Next: shards stayed unbalanced in run 2 (269-368 s) because file times move with runner load; the biggest single files (fuzzy-rules 108, tune 96, tune-next-bracket 96, tune-kill 70) bound a shard, so a further cut needs a careful statistics session on the tune family.
