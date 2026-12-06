# Deck brackets, checked by ICEYfish (T-035)

The user: "my claim that these decks meet a certain bracket should be verified by ICEYfish itself. Run every deck through the program with
minimum 20,000 test for greater accuracy and confirm their bracket. if it should be different change it and update the deck with logic and
results."

**Result (T-035):** 42 Commander decks checked (Took's Adventure, the 60-card deck, was removed by T-039 and is left out). **39 confirmed, 3 changed:**
Mermaids, The King's Gambit and Tidecaller, **B5 → B4**. No deck moved up.

**Added later (T-053, 2026-11-24, v167 engine):** Overtime at the Treasure Mine (Magda, Brazen Outlaw), from the Drive list
"[B4]". 20,000 goldfish games and 20,034 matches (477 per pair against the 42 other decks, the same 20,000 spread over one more deck),
232 s, no engine errors. Median kill T7, 2.7% by T5, 54.9% by T7; field win 36.5%; no Game Changers. **B4 confirmed:** the card rules
give B4 for Dualcaster Mage + Twinflame (a 5-mana two-card infinite combo), and speed gives B3. Two rules lines were not read yet at the
time: Mobile Garrison's attack untap and Fire-Belly Changeling's twice-a-turn pump (Teach task T-057). Partial runs like this one are
listed under "runs" in `deck-brackets.json`, and the deck's row carries its own version and date.

**Added later (T-062, 2026-11-24, v176 engine):** Short Circuit (Vivi Ornitier, Drive B5) and Dead Ringers (Ratadrabik of Urborg, Drive B4). 20,000 goldfish games each, 455 matches per pair. **Short Circuit B5 → B4:** median kill T9 (2% by T5), card rules B4 (14 Game Changers, a cheap two-card infinite); the autopilot cannot show cEDH speed (see below). **Dead Ringers B4 → B3:** median kill T8, 3 Game Changers and only two-card infinites costing over 6 mana, so the card floor is B3 and speed B2. Re-rated after the Teach task (T-063) taught its loop cards: still B3 (median T8, 36.4% by T7, field win 37.1%).

**Added later (DECK-CT, 2026-12-03, v315 engine):** Cheap Thrills (Kinnan, Bonder Prodigy), Drive B4. 20,000 goldfish games, no engine
errors, no round robin. Median kill T9, 14.2% by T5, 33.9% by T7, fastest T2. **B4 confirmed:** 1 Game Changer (Thassa's Oracle) and
8 cheap two-card infinites (e.g. Dramatic Reversal + Isochron Scepter, Kinnan + Basalt Monolith); speed gives B1.

**Added later (DECK-IMPORT-2, 2026-12-03, v323 engine):** Humble Reflections (Aminatou, the Fateshifter) and Plot Twist (Muldrotha, the Gravetide), both Drive B4. 20,000 goldfish games each, no round robin. Humble Reflections: median kill T>10, 3.1% by T5, 7.2% by T7, fastest T3; 18 Game Changers, 7 extra-turn cards; **B4 confirmed** (speed B1). Plot Twist: median kill T9, 0.1% by T5, 11.9% by T7, fastest T4; 17 Game Changers; **B4 confirmed** (speed B1).

**Added later (DECK-IMPORT-4, 2026-12-05, v363 engine):** Five Golden Rings (Glava, Five-Advents Mage), Drive B3. 20,000 goldfish games, no engine errors, no round robin. Median kill T8, 0.1% by T5, 22% by T7, fastest T5; fastest real Duel win T4 (1 in 10,000 goldfish games). **B3 confirmed:** 1 Game Changer (Seedborn Muse), no combos, no extra turns, no mass land denial; speed gives B2. Four cards were new to the set data (Polukranos, World Eater; Vivien's Arkbow; Roaring Earth; Ugin's Conjurant) and were filed with `fetch-sets.js --import-builtin` (only ddl, ths, war, neo changed). Not fully read (to teach): Wren's Run Hydra (Reinforce X), Yavimaya Hollow (regenerate, partial).

**Added later (BB-7, 2026-12-05, v379 engine):** Blinking Bridge (Esika, God of the Tree // The Prismatic Bridge), Schuyler's own build (uploaded to Drive as B3). 20,000 goldfish games, no engine errors, no round robin. Median kill T9, 0% by T5, 15.5% by T7, fastest T5; fastest real Duel win T5 (1 in 4,000 goldfish games). **B3 confirmed:** 3 Game Changers (Teferi's Protection, Vampiric Tutor, Worldly Tutor), no combos, no extra turns, no mass land denial; speed gives B1. The deck's plan (cast Esika, return her to hand with a bounce, recast her as The Prismatic Bridge) is the engine's BB-6 Bridge plan; Crystal Shard and Peel from Reality were taught for it.

## How to re-run

```
node tools/verify-brackets.js            # about 3 h on 4 threads: 20,000 goldfish games per deck + the round robin
node tools/verify-brackets.js --apply    # "// Bracket N" and one "// Checked by ICEYfish" line in each deck; "verified" in drive-sync.json
node tools/build-deck-index.js           # the index the app reads (needs Scryfall for colour identities)
node tools/verify-brackets.js --report   # the table below
node tests/run.js deck-brackets brackets
```

Options: `--games=N` (default 20,000), `--jobs=N` (threads, default all), `--only=<file part>` (one deck: its goldfish games and its matches).
Every number is in `docs/agents/deck-brackets.json` (the same seeds give the same games on the same engine).

## Method

**Goldfish (speed):** 20,000 games per deck with the Simulate tab's defaults for Commander: 10 turns, keep 7 with 2–5 lands, first mulligan
free, on the draw, commander first, opponent at 40, the deck's learned Policy-lab choices, and the Commander Spellbook combos the goldfish
counts (`Combos.goldfished`, as the app does). "Kill" = the turn the 40-life goldfish dies. Games not won by turn 10 count as later than 10.

**Matches (strength against a fixed field):** a round robin of all 42 Commander decks: 488 matches per pair, seats alternating, up to 25 turns
(the Duel tab's default), each deck with its own learned choices and combos. That is 20,008 matches per deck (488 × 41), 420,168 in all.
The field win rate is reported, not used for the bracket (see "What the engine can't check").

**Run (v151 engine, 2026-11-23):** 840,000 goldfish games + 420,168 matches in 10,805 s (3 h 0 min) on 4 threads. Engine errors: 0 in the
goldfish games; 63 of 420,168 matches (0.015%; listed below), left out of the rates.

**Recheck on the v160 engine** (the live version when the results were applied; `sim.js` changed by about 400 lines since v151): 2,000
fresh goldfish games per deck. Every median kill turn is within one turn of the v151 run, every "% by T5" is within 1.5 points, and all 42
verdicts are the same.

**Rules: the official Commander Brackets** (beta). Sources: Wizards of the Coast, "Introducing Commander Brackets Beta" (2025-02-11),
"Commander Brackets Beta Update" 2025-10-21 and 2026-02-09, at magic.wizards.com/en/news/announcements. The 2026-02-09 post changed no
bracket, only the Game Changers list (Farewell and Biorhythm added). The 2025-10-21 post removed the tutor limits and added the turn counts.

| Bracket | Deck-building rules (Wizards) | Expected game length (Wizards, 2025-10-21) |
|---|---|---|
| B1 Exhibition | no Game Changers; no two-card infinite combos, mass land denial or extra-turn cards | at least nine turns |
| B2 Core | no Game Changers; no two-card infinite combos or mass land denial; extra turns in low quantities, not chained | at least eight turns |
| B3 Upgraded | up to three Game Changers; no mass land denial; no early-game two-card infinite combos; extra turns not chained | at least six turns |
| B4 Optimized | no limits (banned list only) | at least four turns |
| B5 cEDH | no limits; built for the competitive metagame | can end on any turn |

**The thresholds, written once** (the `RULES` block at the top of `tools/verify-brackets.js`, used for every deck):

- **Card floor**, the lowest bracket the card rules allow (the highest that applies):
  - Game Changers: 1–3 → B3, 4 or more → B4. The list is Scryfall's `is:gamechanger` (53 cards, fetched 2026-11-23), kept in the tool so it runs offline.
  - Mass land denial → B4. A named list (Armageddon, Winter Orb, Blood Moon, Back to Basics, Stasis, Sunder, …) plus Oracle text that
    destroys/exiles/returns all lands or keeps lands from untapping. Wizards' definition includes "keep lands tapped", so Vorinclex,
    Voice of Hunger counts.
  - Extra-turn cards: 1–2 → B2, 3 or more → B4. The engine can't see intent, so it counts 3 or more as a chain.
  - Two-card infinite combos (Commander Spellbook snapshot `data/combos.json`): the combo is exactly two cards, needs nothing else, and wins
    or ends the game by itself (infinite mana, damage, life loss, mill, combat or turns, infinite hasty creature tokens (added 2026-11-24 for Dualcaster Mage + Twinflame; no earlier deck's verdict changes), or "wins/loses the game"). Any such combo → B3.
    One whose two cards cost 6 mana or less in all → B4, because Wizards says "can happen cheaply and in about the first six or so turns".
  - Tutors: no limit since 2025-10-21; the efficient ones are Game Changers.
- **Speed bracket**, from the median kill turn: before T4 → B5, before T6 → B4, before T8 → B3, before T9 → B2, otherwise B1. This reads
  "expect to play at least N turns before you win or lose" as: in the median game the deck has not won before turn N.
- **Verified bracket** = the higher of the card floor and the speed bracket. The card rules never go above B4, so only speed can say B5.

## What the engine can't check

- **Intent.** Wizards' wording is about intent: "intentional" combos, a deck "built for the competitive metagame", extra turns "not intended to
  be chained". The tool counts cards; it can't tell a theme from a plan.
- **cEDH-level play.** The autopilot isn't a cEDH pilot: it does not sequence a Thoracle line as tightly as a person would. The goldfish
  speeds are therefore slow for every fast deck. That is why the three B5 lists measure B4 (median kill T7–T9, at most 10% by T5). Under the
  written rules they are B4; if the user knows they are tuned for a cEDH table, that is the one call to overrule. The Drive bracket stays
  recorded as their claim.
- **Speed rarely decides.** The goldfish is slow for most decks (medians T7–T10+), so the speed bracket never raised a deck. Every B3/B4
  verdict below rests on the card rules.
- **Interaction.** The goldfish has no opponent actions, and the matches are one-on-one at 40 life, not four-player pods.
- **Not counted as mass land denial:** single-target land destruction, and land "tax" effects that are not on the list.

## The Drive bracket and the verified bracket

- The app shows the **verified** bracket: the deck file's `// Bracket N` line, and `bracket` in `index.json`.
- `drive-sync.json` keeps the user's claim from the Drive file name (`bracket`) beside ICEYfish's (`verified`, `verifiedAt`). The Drive file
  names are not changed.
- `tools/import-decks.js` keeps a verified bracket while the cards and the Drive bracket stay the same. If either changes, the deck takes the
  Drive bracket again and loses its check line and `verified` field, so it must be checked again.
- `tests/engine/brackets.test.js` expects `verified`, else the Drive bracket. `tests/engine/deck-brackets.test.js` re-runs the card rules on
  the current lists, so a list that changes after a check is noticed.

## Results

GC = Game Changers. % by T4…T10 are the shares of goldfish games won by that turn. Field = the win rate in the 20,008 matches.

<!-- table -->
| Deck | Stated | Verified | Median kill | % by T4 | T5 | T6 | T7 | T8 | T10 | Commander cast (median) | Mana T4 | Field win % | GC | Reason |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 20 Ways to Win (Go-Shintai of Life's Origin) | B2 | **B2 → B4** | T10 | 0 | 0.4 | 1.7 | 6.1 | 18.7 | 69.8 | T5 | 3.88 | – | 1 | speed B2; cards ≥ B4: 1 Game Changer (B1-B2 allow none); 1 cheap two-card infinite combo (e.g. Triskaidekaphile + Drown in Dreams, 5 mana) |
| Black Mage Blackout (Vivi Ornitier) | B4 | B4 | T>10 | 0.6 | 1.4 | 2.9 | 6.9 | 16.9 | 49.2 | T3 | 4.52 | 21.8 | 18 | speed B1; cards ≥ B4: 18 Game Changers (B3 allows 3); mass land denial: Back to Basics, Blood Moon, Decree of Annihilation, Magus of the Moon, Mana Breach, Mana Vortex, Rising Waters, Stasis, Static Orb, Sunder, Tectonic Break, Winter Moon, Winter Orb; 1 cheap two-card infinite combo (e.g. Dramatic Reversal + Isochron Scepter, 4 mana) |
| Captain's Lockdown (Sisay, Weatherlight Captain) | B4 | B4 | T8 | 2.3 | 5.5 | 17.4 | 45.9 | 73.9 | 93.3 | T3 | 5.06 | 59.6 | 27 | speed B2; cards ≥ B4: 27 Game Changers (B3 allows 3); mass land denial: Armageddon, Cataclysm, Hokori, Dust Drinker, Ravages of War, Stasis, Static Orb, Winter Orb; 3 cheap two-card infinite combos (e.g. Demonic Consultation + Thassa's Oracle, 3 mana) |
| Cheap Thrills (Kinnan, Bonder Prodigy) | B4 | B4 | T9 | 4.9 | 14.2 | 23.9 | 33.9 | 46.8 | 76.3 | T3 | 6.95 | – | 1 | speed B1; cards ≥ B4: 1 Game Changer (B1-B2 allow none); 8 cheap two-card infinite combos (e.g. Dramatic Reversal + Isochron Scepter, 4 mana) |
| Compleat Contagion (Atraxa, Praetors' Voice) | B4 | B4 | T7 | 2 | 16.2 | 48.1 | 76.9 | 91.6 | 99.2 | T4 | 4.73 | – | 13 | speed B4; cards ≥ B4: 13 Game Changers (B3 allows 3) |
| Court of Ruin (Kefka, Court Mage) | B4 | B4 | T9 | 6.7 | 10 | 14 | 23.7 | 43.6 | 84 | T5 | 4.35 | 48.5 | 24 | speed B1; cards ≥ B4: 24 Game Changers (B3 allows 3); mass land denial: Smallpox; 2 cheap two-card infinite combos (e.g. Demonic Consultation + Thassa's Oracle, 3 mana) |
| Current Without End (Kinnan, Bonder Prodigy) | B5 | **B5 → B4** | T9 | 0 | 0.3 | 2.9 | 15.3 | 37.3 | 75.6 | T2 | 6.28 | – | 11 | speed B1; cards ≥ B4: 11 Game Changers (B3 allows 3); 1 cheap two-card infinite combo (e.g. Kinnan, Bonder Prodigy + Basalt Monolith, 5 mana) |
| Dead Sea (Thrasios, Triton Hero) | B4 | B4 | T9 | 3.1 | 5.9 | 10.1 | 18.7 | 34.2 | 69.7 | T2 | 4.51 | 32.4 | 15 | speed B1; cards ≥ B4: 15 Game Changers (B3 allows 3); mass land denial: Back to Basics, Mana Breach, Mana Vortex, Rising Waters, Stasis, Static Orb, Sunder, Tsunami, Vorinclex, Voice of Hunger, Winter Moon, Winter Orb; 1 extra-turn card; 7 cheap two-card infinite combos (e.g. Dramatic Reversal + Isochron Scepter, 4 mana) |
| Fae Accompli (Korvold, Fae-Cursed King) | B5 | **B5 → B4** | T7 | 0.4 | 5.7 | 37.1 | 68.3 | 83.6 | 95.2 | T4 | 4.94 | – | 19 | speed B3; cards ≥ B4: 19 Game Changers (B3 allows 3); 3 cheap two-card infinite combos (e.g. Rings of Brighthearth + Basalt Monolith, 6 mana) |
| Fine Print, Fatal Clause (Kraum, Ludevic's Opus + Tymna the Weaver) | B5 | **B5 → B4** | T8 | 5.7 | 10.3 | 17.5 | 36.4 | 61.5 | 91.7 | T3 | 4.32 | – | 18 | speed B2; cards ≥ B4: 18 Game Changers (B3 allows 3); 2 cheap two-card infinite combos (e.g. Demonic Consultation + Thassa's Oracle, 3 mana) |
| Humble Reflections (Aminatou, the Fateshifter) | B4 | B4 | T>10 | 1.1 | 3.1 | 4.9 | 7.2 | 11.6 | 26.8 | T3 | 4.55 | – | 18 | speed B1; cards ≥ B4: 18 Game Changers (B3 allows 3); 7 extra-turn cards (a chain) |
| Ice Age Engine (Urza, Lord High Artificer) | B4 | B4 | T>10 | 0 | 0.1 | 0.4 | 1.9 | 7 | 33.9 | T4 | 5.21 | 43.9 | 15 | speed B1; cards ≥ B4: 15 Game Changers (B3 allows 3); mass land denial: Back to Basics, Rising Waters, Stasis, Static Orb, Sunder, Winter Moon, Winter Orb; 1 cheap two-card infinite combo (e.g. Dramatic Reversal + Isochron Scepter, 4 mana) |
| Ignoble Gases (The Noble Serpent) | B4 | B4 | T8 | 0.3 | 1.7 | 9.4 | 33.7 | 65.8 | 95.4 | T7 | 4.94 | – | 5 | speed B3; cards ≥ B4: 5 Game Changers (B3 allows 3) |
| Landslide Victory (Bumi, Unleashed) | B4 | B4 | T6 | 1.1 | 15.6 | 53.7 | 83.4 | 93.7 | 98.8 | T4 | 5.75 | – | 10 | speed B4; cards ≥ B4: 10 Game Changers (B3 allows 3); 2 cheap two-card infinite combos (e.g. Aggravated Assault + Selvala, Heart of the Wilds, 6 mana) |
| Mermaids (Hakbal of the Surging Soul) | B5 | **B5 → B4** | T7 | 0.3 | 10.3 | 47.9 | 80 | 90.9 | 96.7 | T4 | 4.43 | 65.9 | 11 | speed B3; cards ≥ B4: 11 Game Changers (B3 allows 3) |
| Moving Parts (Urza, Lord High Artificer) | B4 | B4 | T9 | 1.1 | 5 | 13.6 | 27 | 44.5 | 79.8 | T4 | 5.43 | 46.7 | 11 | speed B1; cards ≥ B4: 11 Game Changers (B3 allows 3); 7 cheap two-card infinite combos (e.g. Dramatic Reversal + Isochron Scepter, 4 mana) |
| Night's Curfew (Y'shtola, Night's Blessed) | B4 | B4 | T8 | 3.6 | 7.2 | 17.1 | 36.8 | 64.1 | 91.8 | T4 | 4.52 | 62.1 | 30 | speed B2; cards ≥ B4: 30 Game Changers (B3 allows 3); mass land denial: Stasis, Winter Orb, Rising Waters, Hokori, Dust Drinker, Armageddon, Ravages of War, Sunder, Cataclysm; 1 extra-turn card; 1 cheap two-card infinite combo (e.g. Demonic Consultation + Thassa's Oracle, 3 mana) |
| Odds and Ends (Yennett, Cryptic Sovereign) | B4 | B4 | T10 | 3.6 | 5.7 | 8.2 | 13.1 | 22.6 | 57 | T5 | 4.36 | 50.1 | 15 | speed B1; cards ≥ B4: 15 Game Changers (B3 allows 3); 3 extra-turn cards (a chain); 1 cheap two-card infinite combo (e.g. Demonic Consultation + Thassa's Oracle, 3 mana) |
| Permafrost Prodigy (Kinnan, Bonder Prodigy) | B4 | B4 | T9 | 3.6 | 6.8 | 13.4 | 26.4 | 46.6 | 82.7 | T2 | 6.11 | 53.4 | 17 | speed B1; cards ≥ B4: 17 Game Changers (B3 allows 3); mass land denial: Mana Breach, Stasis, Static Orb, Sunder, Vorinclex, Voice of Hunger, Winter Orb; 1 extra-turn card; 1 cheap two-card infinite combo (e.g. Kinnan, Bonder Prodigy + Basalt Monolith, 5 mana) |
| Plenty of Fish (Salinae, the Ocean Mother) | B4 | B4 | T8 | 0 | 0.4 | 3.9 | 20.9 | 56.4 | 93.8 | T6 | 4.55 | – | 5 | speed B3; cards ≥ B4: 5 Game Changers (B3 allows 3); 1 two-card infinite combo (all over 6 mana) |
| Q & A (Q, Your Illustrious Host) | B4 | B4 | T8 | 5.6 | 8.9 | 13.4 | 27.3 | 56.1 | 89.6 | T5 | 4.71 | – | 14 | speed B2; cards ≥ B4: 14 Game Changers (B3 allows 3); 5 cheap two-card infinite combos (e.g. Demonic Consultation + Thassa's Oracle, 3 mana) |
| Rules Lawyers (Winota, Joiner of Forces) | B4 | B4 | T7 | 0.3 | 8.2 | 40.1 | 78.7 | 95.2 | 99.5 | T4 | 4.24 | – | 6 | speed B3; cards ≥ B4: 6 Game Changers (B3 allows 3); mass land denial: Magus of the Moon; 2 two-card infinite combos (all over 6 mana) |
| Salt Mine (Nekusar, the Mindrazer) | B4 | B4 | T8 | 0.5 | 4.8 | 21.5 | 49.9 | 73.8 | 94.5 | T5 | 4.6 | 46 | 9 | speed B2; cards ≥ B4: 9 Game Changers (B3 allows 3); mass land denial: Blood Moon, Ruination, Jokulhaups, Back to Basics, Winter Orb, Static Orb; 5 two-card infinite combos (all over 6 mana) |
| Samut Haz Samut Ty Mamacusa (Storm, Force of Nature) | B4 | B4 | T9 | 1.6 | 5 | 11.7 | 27.3 | 49.2 | 84.6 | T4 | 4.68 | – | 14 | speed B1; cards ≥ B4: 14 Game Changers (B3 allows 3); 3 cheap two-card infinite combos (e.g. Dramatic Reversal + Isochron Scepter, 4 mana) |
| Scorched Sky (The Ur-Dragon) | B4 | B4 | T7 | 0.3 | 4.8 | 23.9 | 54.7 | 77.7 | 94.5 | T7 | 5.01 | 60.2 | 19 | speed B3; cards ≥ B4: 19 Game Changers (B3 allows 3); mass land denial: Armageddon, Ravages of War, Vorinclex, Voice of Hunger; 2 two-card infinite combos (all over 6 mana) |
| Second Helpings (Farmer Cotton) | B4 | B4 | T8 | 0.1 | 0.7 | 5.7 | 28.2 | 65.1 | 94 | T3 | 4.61 | – | 1 | speed B2; cards ≥ B4: 1 Game Changer (B1-B2 allow none); 3 cheap two-card infinite combos (e.g. Heliod, Sun-Crowned + Walking Ballista, 3 mana) |
| Short Circuit (Vivi Ornitier) | B5 | **B5 → B4** | T9 | 0.7 | 2 | 4.8 | 13.3 | 30.5 | 69.8 | T3 | 4.28 | 30.7 | 14 | speed B1; cards ≥ B4: 14 Game Changers (B3 allows 3); 1 extra-turn card; 1 cheap two-card infinite combo (e.g. Dramatic Reversal + Isochron Scepter, 4 mana) |
| Sodium Seraphim (Gisela, the Broken Blade) | B4 | B4 | T8 | 0 | 0.4 | 7.4 | 24.3 | 57.9 | 95.9 | T4 | 4.49 | 63.4 | 5 | speed B2; cards ≥ B4: 5 Game Changers (B3 allows 3); mass land denial: Armageddon, Ravages of War, Static Orb, Winter Orb |
| Sunk Cost (Tecton, Malignant Ruin) | B4 | B4 | T8 | 0.1 | 0.6 | 4.2 | 19.5 | 51.8 | 94 | T5 | 4.19 | – | 5 | speed B3; cards ≥ B4: 5 Game Changers (B3 allows 3); 1 two-card infinite combo (all over 6 mana) |
| The King's Gambit (Kenrith, the Returned King) | B5 | **B5 → B4** | T8 | 4 | 10.3 | 26.3 | 48.1 | 67.8 | 88 | T4 | 4.21 | 44.1 | 24 | speed B2; cards ≥ B4: 24 Game Changers (B3 allows 3); 9 cheap two-card infinite combos (e.g. Demonic Consultation + Thassa's Oracle, 3 mana) |
| The Shoal Must Go On (Kinnan, Bonder Prodigy) | B5 | **B5 → B4** | T7 | 0.1 | 3.8 | 26.2 | 64.9 | 88.1 | 97.9 | T3 | 9.79 | – | 6 | speed B3; cards ≥ B4: 6 Game Changers (B3 allows 3) |
| Tidal Loop (Hakbal of the Surging Soul) | B5 | **B5 → B4** | T7 | 0.1 | 1 | 15.6 | 51.6 | 80.6 | 94.8 | T4 | 4.8 | – | 12 | speed B3; cards ≥ B4: 12 Game Changers (B3 allows 3); 3 cheap two-card infinite combos (e.g. Dramatic Reversal + Isochron Scepter, 4 mana) |
| Tidecaller (Thrasios, Triton Hero) | B5 | **B5 → B4** | T9 | 2.7 | 5 | 9.1 | 17.4 | 33.3 | 69.8 | T2 | 4.55 | 34.7 | 13 | speed B1; cards ≥ B4: 13 Game Changers (B3 allows 3); mass land denial: Back to Basics; 6 cheap two-card infinite combos (e.g. Dramatic Reversal + Isochron Scepter, 4 mana) |
| Tidewoven (Tymna + Thrasios) | B4 | B4 | T8 | 7.5 | 18 | 32.2 | 47.5 | 65.9 | 93.9 | T3 | 5.12 | 63.8 | 19 | speed B2; cards ≥ B4: 19 Game Changers (B3 allows 3); 5 cheap two-card infinite combos (e.g. Demonic Consultation + Thassa's Oracle, 3 mana) |
| Triple Tap (Ghyrson Starn, Kelermorph) | B4 | B4 | T8 | 0.4 | 3.6 | 18.2 | 47.8 | 73.2 | 95.9 | T3 | 4.5 | – | 11 | speed B2; cards ≥ B4: 11 Game Changers (B3 allows 3); 4 cheap two-card infinite combos (e.g. Dramatic Reversal + Isochron Scepter, 4 mana) |
| Unified Misery (Jodah, the Unifier) | B4 | B4 | T7 | 0.3 | 4.3 | 26.9 | 62.4 | 83.1 | 95.7 | T5 | 5.22 | 69 | 20 | speed B3; cards ≥ B4: 20 Game Changers (B3 allows 3); mass land denial: Vorinclex, Voice of Hunger, Hokori, Dust Drinker, Armageddon, Ravages of War, Cataclysm, Jokulhaups; 1 extra-turn card; 1 cheap two-card infinite combo (e.g. Najeela, the Blade-Blossom + Derevi, Empyrial Tactician, 6 mana) |
| Void Tax (Zhulodok, Void Gorger) | B4 | B4 | T8 | 0.5 | 6.8 | 23.6 | 46.5 | 65.4 | 85.1 | T5 | 5.15 | 46.7 | 8 | speed B2; cards ≥ B4: 8 Game Changers (B3 allows 3); mass land denial: Static Orb, Winter Orb; 1 extra-turn card; 1 cheap two-card infinite combo (e.g. Rings of Brighthearth + Basalt Monolith, 6 mana) |
| Welcome to the Darkside (Mikaeus, the Unhallowed) | B5 | **B5 → B4** | T8 | 2 | 8.5 | 22.4 | 43.2 | 62.6 | 87.5 | T6 | 4 | – | 13 | speed B2; cards ≥ B4: 13 Game Changers (B3 allows 3); 3 two-card infinite combos (all over 6 mana) |
| Winota (Winota, Joiner of Forces) | – | **Bnull → B4** | T7 | 0.3 | 6.3 | 33.3 | 69.8 | 89.1 | 98.1 | T4 | 4.05 | – | 6 | speed B3; cards ≥ B4: 6 Game Changers (B3 allows 3); mass land denial: Magus of the Moon; 1 cheap two-card infinite combo (e.g. Breath of Fury + Loyal Apprentice, 6 mana) |
| Angels: They're Just Like Us but Cooler and with Wings (Gisela, the Broken Blade // Brisela, Voice of Nightmares) | B2 | **B2 → B3** | T8 | 0.2 | 2.5 | 14.3 | 42.1 | 75.6 | 95.9 | T4 | 4.24 | – | 0 | speed B3; cards ≥ B1 |
| Animated Army (Bello, Bard of the Brambles) | B2 | **B2 → B3** | T7 | 0 | 1.5 | 19.9 | 68.3 | 90.7 | 96.4 | T3 | 4.81 | – | 0 | speed B3; cards ≥ B1 |
| Arm for Battle (Wyleth, Soul of Steel) | B2 | **B2 → B3** | T9 | 0 | 0 | 0.9 | 7.3 | 29 | 80.8 | T3 | 3.53 | – | 0 | speed B3; cards ≥ B1 |
| Blinking Bridge (Esika, God of the Tree // The Prismatic Bridge) | B3 | B3 | T9 | 0 | 0 | 0.9 | 15.5 | 48.7 | 84.5 | T4 | 4.53 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Blood Bank (Edgar Markov) | B4 | **B4 → B3** | T7 | 0.7 | 6.2 | 25.3 | 63.7 | 87.8 | 98.5 | T6 | 4.22 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 12 two-card infinite combos (all over 6 mana) |
| Bridge to the Inevitable Abyss (Esika, God of the Tree) | B3 | B3 | T10 | 0 | 0 | 0.4 | 6.1 | 24.4 | 66.3 | T7 | 5.01 | – | 3 | speed B2; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Calling All Angels (Giada, Font of Hope) | B2 | **B2 → B3** | T7 | 0 | 0.3 | 9.4 | 58.6 | 86.6 | 97.5 | T2 | 4.35 | – | 0 | speed B3; cards ≥ B1 |
| Compound Interest (Atraxa, Praetors' Voice) | B3 | B3 | T8 | 0 | 0.4 | 8.1 | 36.9 | 72.4 | 96.8 | T4 | 4.6 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 1 two-card infinite combo (all over 6 mana) |
| Corrupting Influence (Ixhel, Scion of Atraxa) | B2 | **B2 → B3** | T7 | 0.1 | 3.6 | 30.8 | 72.9 | 92.6 | 99.3 | T4 | 4.55 | – | 0 | speed B3; cards ≥ B1 |
| Counter Culture (Rishkar, Peema Renegade) | B3 | B3 | T9 | 0 | 0.7 | 7 | 24.5 | 47.4 | 78.5 | T3 | 5.82 | 33.9 | 2 | speed B1; cards ≥ B3: 2 Game Changers (B1-B2 allow none) |
| Dance of the Elements (Ashling, the Limitless) | B2 | **B2 → B3** | T8 | 0 | 1 | 5.8 | 28.2 | 66.3 | 96.6 | T3 | 4.63 | – | 0 | speed B3; cards ≥ B1 |
| Dead Ringers (Ratadrabik of Urborg) | B4 | **B4 → B3** | T8 | 1.4 | 7.4 | 16.5 | 36.5 | 68.9 | 95 | T4 | 3.73 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 23 two-card infinite combos (all over 6 mana) |
| Death Tax (Teysa Karlov) | B4 | **B4 → B3** | T9 | 0.1 | 0.3 | 1.1 | 6.4 | 29.1 | 83.3 | T4 | 4.21 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Deep Cuts ("Zekes, Acid Rock Fan") | B3 | B3 | T>10 | 0 | 0 | 0 | 0.2 | 3.1 | 47 | T4 | 4.65 | – | 2 | speed B2; cards ≥ B3: 2 Game Changers (B1-B2 allow none) |
| Double Down (Veyran, Voice of Duality) | B4 | **B4 → B3** | T8 | 0 | 0.7 | 7.5 | 33.5 | 70.8 | 96 | T3 | 4.11 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 1 extra-turn card; 1 two-card infinite combo (all over 6 mana) |
| Draconic Dissent (Firkraag, Cunning Instigator) | B2 | **B2 → B3** | T9 | 0 | 0.1 | 1.6 | 11.1 | 38.2 | 83.9 | T5 | 4.33 | – | 0 | speed B3; cards ≥ B1 |
| Eldrazi Unbound (Zhulodok, Void Gorger) | B2 | **B2 → B3** | T8 | 0 | 0.8 | 7.4 | 33.4 | 65.5 | 88 | T5 | 4.44 | – | 0 | speed B3; cards ≥ B2: 1 extra-turn card |
| Enduring Enchantments (Anikthea, Hand of Erebos) | B2 | **B2 → B3** | T8 | 0 | 0 | 1 | 14.9 | 51.6 | 86.7 | T5 | 3.91 | – | 0 | speed B3; cards ≥ B1 |
| Explorers of the Deep (Hakbal of the Surging Soul) | B2 | **B2 → B3** | T7 | 0 | 2 | 26.4 | 69.7 | 86.2 | 93.5 | T4 | 4.06 | – | 0 | speed B3; cards ≥ B1 |
| Exquisite Invention (Saheeli, the Gifted) | B2 | **B2 → B3** | T9 | 0 | 0.1 | 2.4 | 15.3 | 46.5 | 88.5 | T4 | 4.38 | – | 0 | speed B3; cards ≥ B1 |
| Final Heaven (Tifa Lockhart) | B3 | B3 | T7 | 4.3 | 18.9 | 45.3 | 74.4 | 91.3 | 99.4 | T2 | 5.13 | 48.3 | 2 | speed B3; cards ≥ B3: 2 Game Changers (B1-B2 allow none) |
| Finale of the Floodborn (Hakbal of the Surging Soul) | B3 | B3 | T7 | 0 | 3.9 | 41.4 | 76.1 | 86.8 | 93.5 | T4 | 4.17 | 62.3 | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Five Golden Rings (Glava, Five-Advents Mage) | B3 | B3 | T8 | 0 | 0.1 | 3.5 | 22 | 57.7 | 96 | T6 | 5.23 | – | 1 | speed B2; cards ≥ B3: 1 Game Changer (B1-B2 allow none) |
| Friendship Is Magic (Princess Twilight Sparkle) | B3 | B3 | T9 | 0 | 0 | 1.4 | 14.5 | 42.9 | 86 | T3 | 5.22 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Gnome Alone (Anim Pakal) | B3 | B3 | T7 | 1 | 6.8 | 34.9 | 76.5 | 94.8 | 99.6 | T3 | 4.5 | 60.9 | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Gnome Improvement (Jan Jansen, Chaos Crafter) | B4 | **B4 → B3** | T9 | 0 | 0.6 | 5.2 | 20.4 | 49.3 | 96.3 | T3 | 4.7 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 4 two-card infinite combos (all over 6 mana) |
| Hatsune Miku (Trostani, Selesnya's Voice) | B3 | B3 | T8 | 0 | 0.7 | 7.3 | 30.6 | 63.2 | 92.1 | T4 | 4.8 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Heavy Metal Landfall (Toph, the First Metalbender) | B3 | B3 | T8 | 0 | 0.7 | 6.9 | 27.8 | 60.9 | 94.8 | T4 | 5.25 | 37.5 | 3 | speed B2; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Jeskai Striker (Shiko and Narset, Unified) | B2 | **B2 → B3** | T8 | 0 | 0.1 | 1.7 | 19.4 | 61.1 | 95.9 | T4 | 4.28 | – | 0 | speed B3; cards ≥ B1 |
| Keen Engineering (Sai, Master Thopterist) | B2 | **B2 → B3** | T8 | 0 | 0.5 | 5.7 | 32.3 | 72.5 | 98.5 | T3 | 4.8 | – | 0 | speed B3; cards ≥ B1 |
| Land Shark (Goramou the Coral-Taken) | B3 | B3 | T8 | 0 | 0.2 | 4.5 | 27.4 | 67.1 | 97.2 | T3 | 4.72 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Lorehold Legacies (Osgir, the Reconstructor) | B2 | **B2 → B3** | T9 | 0 | 0.2 | 2.3 | 15.5 | 47.1 | 84.6 | T4 | 4.2 | – | 0 | speed B3; cards ≥ B1 |
| Loyalty Program (Atraxa, Praetors' Voice) | B3 | B3 | T9 | 0 | 0.2 | 2.1 | 12.4 | 39.2 | 90.4 | T4 | 4.41 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 1 extra-turn card |
| Mind Flayarrrs (Captain N'ghathrod) | B2 | **B2 → B3** | T9 | 0 | 0.3 | 4.1 | 13.9 | 34.9 | 84.4 | T5 | 4.2 | – | 0 | speed B3; cards ≥ B1 |
| Mob Storm (Krenko, Mob Boss) | B3 | B3 | T7 | 0.9 | 11.4 | 46.1 | 85 | 96.2 | 99.2 | T4 | 4.37 | 63.8 | 2 | speed B3; cards ≥ B3: 2 Game Changers (B1-B2 allow none) |
| Nothing Personal (Ultima, Origin of Oblivion) | B4 | **B4 → B3** | T8 | 0 | 0.6 | 7 | 33.7 | 69.4 | 93.7 | T5 | 5.41 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 1 extra-turn card; 1 two-card infinite combo (all over 6 mana) |
| Nuts to You (Chatterfang, Squirrel General) | B4 | **B4 → B3** | T8 | 0.1 | 1.8 | 10.9 | 29.9 | 56.1 | 95.5 | T3 | 4.75 | – | 3 | speed B2; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| OTK (Bruna, Light of Alabaster) | B3 | B3 | T8 | 0.2 | 2.6 | 14.3 | 37.1 | 63.7 | 91.9 | T5 | 4.75 | 52.3 | 3 | speed B2; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Overtime at the Treasure Mine (Magda, Brazen Outlaw) | B3 | B3 | T7 | 0 | 1.3 | 15.7 | 51.8 | 80.5 | 97.1 | T2 | 5.29 | – | 0 | speed B3; cards ≥ B1 |
| Plot Twist (Muldrotha, the Gravetide) | B3 | B3 | T9 | 0 | 0.1 | 0.8 | 7.7 | 39 | 92.7 | T5 | 4.79 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 1 extra-turn card |
| Primal Genesis (Ghired, Conclave Exile) | B2 | **B2 → B3** | T8 | 0 | 1.5 | 9.1 | 34.2 | 63.7 | 84.1 | T5 | 3.7 | – | 0 | speed B3; cards ≥ B1 |
| Rebellion Rising (Neyali, Suns' Vanguard) | B2 | **B2 → B3** | T7 | 0.8 | 8.5 | 26.6 | 56.9 | 79.7 | 92.8 | T4 | 4.17 | – | 0 | speed B3; cards ≥ B1 |
| Red Rum Raiders (Admiral Beckett Brass) | B3 | B3 | T7 | 0 | 1.3 | 24.4 | 77.1 | 95.6 | 99.7 | T4 | 4.43 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Riders of Rohan (Éowyn, Shieldmaiden) | B2 | **B2 → B3** | T7 | 0.8 | 6.9 | 41.7 | 76.6 | 89.6 | 98 | T5 | 4.28 | – | 0 | speed B3; cards ≥ B1 |
| Scions & Spellcraft (FINAL FANTASY XIV) (Y'shtola, Night's Blessed) | B2 | **B2 → B3** | T9 | 0 | 0 | 1.5 | 14.9 | 48.4 | 87.5 | T4 | 4.33 | – | 0 | speed B3; cards ≥ B1 |
| Second Breakfast (Frodo, Adventurous Hobbit + Sam, Loyal Attendant) | B4 | **B4 → B3** | T8 | 0.1 | 1.8 | 11.8 | 36.9 | 70 | 97.3 | T3 | 4.6 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 6 two-card infinite combos (all over 6 mana) |
| Second Draw (Alandra) | B3 | B3 | T8 | 0.1 | 1.3 | 9.2 | 32.1 | 64 | 95.4 | T4 | 4.55 | 46.7 | 3 | speed B2; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 1 two-card infinite combo (all over 6 mana) |
| Soul Brokers (Teysa Karlov) | B3 | B3 | T9 | 0 | 0 | 0.8 | 8.8 | 37.4 | 88 | T4 | 4.24 | 42.3 | 3 | speed B1; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Spectrum of Extinction (Esika, God of the Tree // The Prismatic Bridge) | B3 | B3 | T8 | 0 | 0.1 | 1.4 | 20.4 | 61 | 91.7 | T5 | 5.11 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 1 extra-turn card; 1 two-card infinite combo (all over 6 mana) |
| Squirreled Away (Hazel of the Rootbloom) | B2 | **B2 → B3** | T8 | 0 | 0.5 | 4 | 21.2 | 53.1 | 91.9 | T4 | 3.98 | – | 0 | speed B3; cards ≥ B1 |
| Tap Water (Kumena, Tyrant of Orazca) | B3 | B3 | T8 | 0 | 0.1 | 3.9 | 31.2 | 71.2 | 97.8 | T3 | 4.61 | – | 3 | speed B2; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Token Triumph (Emmara, Soul of the Accord) | B2 | **B2 → B3** | T7 | 0 | 0.6 | 19.2 | 61.7 | 88.8 | 98.7 | T2 | 4.67 | – | 0 | speed B3; cards ≥ B1 |
| Tookens (Belladonna Took) | B3 | B3 | T7 | 0 | 1.2 | 15.4 | 58.9 | 87.2 | 98.8 | T2 | 4.38 | 56.5 | 2 | speed B3; cards ≥ B3: 2 Game Changers (B1-B2 allow none) |
| Tramplesaurus Rex (Ghalta, Primal Hunger) | B2 | **B2 → B3** | T7 | 0.1 | 5.4 | 33.5 | 71.5 | 91.4 | 99.1 | T5 | 4.98 | – | 0 | speed B3; cards ≥ B1 |
| Ulalek Titanstorm (Ulalek, Fused Atrocity) | B4 | **B4 → B3** | T9 | 0 | 0.3 | 4 | 19.1 | 47.5 | 86.2 | T4 | 4.94 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 1 two-card infinite combo (all over 6 mana) |
| Undead Witches (Zul Ashur) | B3 | B3 | T8 | 0 | 0.6 | 8.4 | 37.8 | 72.3 | 96.1 | T2 | 4.54 | 49.3 | 3 | speed B2; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Value Meal (The Cabbage Merchant) | B4 | **B4 → B3** | T9 | 0 | 0.3 | 1.7 | 10.2 | 34.7 | 88 | T3 | 4.58 | – | 1 | speed B3; cards ≥ B3: 1 Game Changer (B1-B2 allow none); 1 two-card infinite combo (all over 6 mana) |
| Void Where Prohibited (Omnath, Locus of the Void) | B4 | **B4 → B3** | T9 | 0 | 0.3 | 2.7 | 14.2 | 39.6 | 80.1 | T6 | 4.66 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none); 1 extra-turn card; 1 two-card infinite combo (all over 6 mana) |
| Wretched Ranks (Ghoulcaller Gisa) | B2 | **B2 → B3** | T8 | 0 | 0.2 | 4.4 | 25.6 | 62.1 | 95.4 | T5 | 4.47 | – | 0 | speed B3; cards ≥ B1 |
| Zimone, Infinite Analyst (Zimone, Infinite Analyst) | B3 | B3 | T8 | 0 | 0.3 | 6.9 | 43.6 | 81.1 | 96.9 | T3 | 4.06 | – | 3 | speed B3; cards ≥ B3: 3 Game Changers (B1-B2 allow none) |
| Silverquill Statement (Breena, the Demagogue) | B2 | B2 | T10 | 0 | 0 | 0.3 | 4 | 19.9 | 71.3 | T3 | 4.07 | – | 0 | speed B2; cards ≥ B1 |
<!-- /table -->

## Engine errors seen (for the engine session)

Two kinds of crash, only in matches (none in goldfish games), 63 matches in all:

- `TypeError: Cannot read properties of null (reading 'amount')` / `(reading 'generic')`: Double Down, Mermaids, Permafrost Prodigy, Ice Age
  Engine and Counter Culture against Mob Storm, Second Draw or Moving Parts.
- `RangeError: Maximum call stack size exceeded`: Unified Misery vs Death Tax, Soul Brokers vs Sodium Seraphim.

The per-deck counts are in `deck-brackets.json` (`field.errors`, each failed match counted for both decks); the highest is 21 of 20,008, for Second Draw.
