# Handoff: Teach commanders, slice 4 (lines 151-200 of docs/teach/commanders-2026-11-30.txt)

**Status (2026-11-30):** TASK session, branch `claude/teach-cmdr-4` (everything pushed), reports go to MAIN `session_01K5kL4VxEMgnhPrTqLSkxqH`. Test: `tests/engine/teach-cmdr-4.test.js` (88 checks; 31 of them fail on the engine before this work). My code in `goldfish/static/sim.js` is tagged `TC4`.

## Done
- **Library:** 18 slice cards were missing from the card database and were added with `NODE_USE_ENV_PROXY=1 node tools/fetch-sets.js --query '!"Name" or !"Name2" ...'` (Scryfall is reachable from this environment); fuzzy index and t145-known regenerated. Only the set files that hold slice cards were kept (the rest of `--report`'s re-check churn was reverted).
- **Fully understood (every line ok/neutral, failing-before test):** Plagon, Shabraz, Super-Skrull, Prossh, Saheeli the Sun's Brilliance, Rielle, River Song, Smaug the Impenetrable, Tameshi, Rowan Scion of War, Slimefoot and Squee, Stella Lee, Scion of the Ur-Dragon, Raph & Mikey, Shadow the Hedgehog (draw trigger + Chaos Control), Satoru Umezawa, Ral Monsoon Mage / Leyline Prodigy (flip, entry loyalty, +1, -8).
- All other cards of the slice were already ok/neutral (Prismari, Prosper, Queza, Raffine, Rakdos, Rashmi, Rionya, Rocco, Rograkh, Rona, Sakashima, Sami, Sauron, Selvala, Sidar Kondo, Sidisi, Silas Renn, Sisay, Slicer, Smaug Wicked Worm, Sophina, Storm, Sythis, Talion, Tana, Tannuk, Tasigur, Tatyova ...): checked with a coverage script over the 50 lines.

## Left, with the exact reason
- **Sefris of the Hidden Ways** (AFC 3): both lines stay `ignored`. "Venture into the dungeon" needs the real dungeons (Lost Mine of Phandelver, Dungeon of the Mad Mage, Tomb of Annihilation, 20 rooms with branches), a person's choice of dungeon and room (a new decide kind or the 'protect' option list), "until your next turn" effects on a target creature (Fungi Cavern -4/-0, Twisted Caverns can't attack), and a `dungeonDone` trigger kind that also fires from the simplified Undercity `venture()` (sim.js, `g.dungeonsDone`). The engine only has the initiative's simplified Undercity path. Out of proportion for this slice's budget: needs its own task.

## Gotchas
1. `fetch-sets.js --report` rewrites about 60 set files with other sessions' cov changes: revert all but the set files that hold your cards. `--query` files each card under the set of its FIRST printing.
2. Triggers and flags that the engine looks up through `tableHas(g, 'x')` must be a truthy field on `a` (or `a.statics`), not only a trigger kind (Tameshi's `a.bounceNC`, River Song's `a.statics.drawBottom`).
3. `fireCastTriggers`: the instants/sorceries counter `g.isN` is now incremented BEFORE the cast triggers (Ral's loyalty counts the spell that triggered him; the old order differed between an immediate and a queued trigger).
4. `burnHit` used to return at "survives the damage" before any damage hook: it now runs `dealtDamageHooks` for an indestructible target (Smaug).
5. Rowan's X (life lost this turn) is read each time the spell's cost is computed (not locked at resolution): rulings not checked.
6. Chaos Control only sees mana paid straight from an artifact (`g._artPaid` in `pay1`); mana already floating from an artifact does not count.
7. Autopilot policy: Prossh (sacrifice for +1/+0), Tameshi (return land), Stella Lee (copy) and Satoru (ninjutsu) are conservative: Prossh `autoGate: 'never'`; the others have worth gates. A seated person is asked for Stella Lee's copy (`askUse`) and picks targets for Plagon, Shabraz, Prossh's sacrifice, Scion's Dragon.
8. In a test, a floating-mana pool is emptied by `G.combat`; pay with real lands there.

## Exact next action
MAIN merges `claude/teach-cmdr-4` (tests green, fingerprint identical to live, sweep `bad 1` = the known loyalty-program v zimone only). Sefris needs a new task (the dungeon system) if the owner wants it.
