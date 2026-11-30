# Teach commanders, slice 3 (lines 101-150 of `docs/teach/commanders-2026-11-30.txt`)

TASK session (Sonnet, medium). Branch `claude/teach-cmdr-3`, started from live Version 282 (`1adbe7e`). Test: `tests/engine/teach-cmdr-3.test.js`. Table: `ABS_TC3` (+ `partTC3`) next to `ABS_AO` in `sim.js`; every new analyze line sits under the comment `// ---- Teach commanders slice 3` (just after the Six line).

## Library
19 of the 50 cards were not in the card database (Koll, Kroxa, Lady Octopus, Leonardo, both Loots, Magus Lucea Kane, Maralen, Marneus Calgar, Minsc Beloved Ranger, Momir Vig, Monk Gyatso, Narset Enlightened Exile, Nick Fury, Noctis, Omnath Locus of All, Orvar, Oskar, Othelm). They were filed with `tools/fetch-sets.js --query '!"Name" or ...'` (Scryfall was reachable), then `--report`, `build-fuzzy-index.js`, `t145-known.js`. All 50 are in the data and in the fuzzy index.

## Fully understood now (every line ok or neutral)
49 of 50 cards. Taught in this slice (each has a check in the test file that fails on Version 282):
Lord of the Nazgul (`wraithMass`, per-permanent `baseTurn`), Mizzix of the Izmagnus (`mvOverXp` cast filter), Omnath Locus of All (`a.ozaiMana = 'B'`), Oskar (`castFromYardNow`, `g._discarded`), Narset Enlightened Master (`narsetExile`), Loot the Key to Everything (`lootExile`), Noctis (`a.noctis`, `inst.noctisCast`, `finalityOnEnter`), Lady Octopus (`drawMax`, `octopusCast`, ingenuity counters), Othelm (`othelmReturn`), Old Stickfingers (`stickReveal`), Minsc Beloved Ranger (Boo, `giantX`, `eotTypes`), Koll (`kollQueue`, tokens +1/+1 in `condAnthem`), Mm'menon (`info.mmenon`, `restrictOk` 'notHand'), Light-Paws (exact: `ifCast`, `newAuraName`, `auraOnCreature`), Ojer Axonil (exact: replacement and Temple tally moved into `damageOpp` / `hurtCreature`), Nick Fury (power-up: `powerUp` cost cut, `exhaust` enforced for a person, `powerUpLook`), Maralen (`maralenExile`, `inst.mSrc`, `castBlocked` cap and once a turn).

## Left honestly partial
- **Monk Gyatso**: "Whenever another creature you control becomes the target of a spell or ability, you may airbend that creature." The engine has no "becomes the target" event: each effect handler picks its own target. Built: a spell or ability an OPPONENT aims at your creature (`answered()`): a person is asked, the autopilot airbends a creature worth 3 or more, the effect does nothing. Not built: your own spells and abilities targeting your creatures, and the cast-time lock covers only some fx types. Exact fix: a single `targeted(g, perm, source, ev)` call in `lockTargets`/`lockAbilityFx` and every direct target pick; out of proportion for this slice. Reported to MAIN.

## Gotchas
- `castCard(g, inst, true)`: the third argument means FORCE (a failed payment is ignored). Tests that check payment must call `castCard(g, inst)`.
- `grantPlay` puts the card into `g.hand` with `temp`; a card of another player's library (Maralen) is `foreign` and returns to its owner's graveyard when cast.
- `permTypeLine` is cached by a version number: any new until-end-of-turn type must be in its `ver` (done for `eotTypes`).
- `fetch-sets.js --report` rewrites `docs/SETS.md` and about 80 set files with fresh coverage text: expected, take live's version on a conflict and run it again.
- The ability menu (`abilityMenu`/`useAbility`) is how to test a seated person's ability.

## Exact next action
None for this slice except Monk Gyatso's own-targeting half (above). MAIN merges the branch after green checks.
