# TEACH-411b (issue #411, part B): Waker of the Wilds, Silklash Spider, Snake Basket, Mask of the Jadecrafter

Branch `claude/teach-411b`, started from v358 (`7925c72a`). Test: `tests/engine/teach-411b.test.js` (about 2 s, 57 labelled checks; `VERBOSE=1 node tools/matrix-check.js tests/engine/teach-411b.test.js` shows 0 gaps).
None of the four cards was in the card database: filed with `tools/teach-cards.js docs/teach/teach-411b.txt` (sets xln, ons, vis, bro; pointers in znc, cma, 6ed; `cma.json` is new). Only those seven set files and their `index.json` / `docs/SETS.md` rows are committed.

## What was taught (all four read 'ok')
All four are {X} activated abilities and use the generic activated-ability path as it is (menu: X sheet 'x', then targets; autopilot: all the spare mana as X). **X is chosen at activation** for all four; **Waker's land is the only target and is chosen at activation** (locked with the ability, re-checked at resolution). No change to the shared {X} cost path (TEACH-411a's hot spot).
- **Waker of the Wilds**: fx `wakerLand` (own case before `collectEvidence`): X counters on the chosen land, `animated = { p: 0, t: 0, perm: true, kw: ['haste'], sub: ['Elemental'] }`. `lockableW` (own predicate, OR-ed into `lockable`). decide.js `TARGET_WORDS.wakerLand`. The menu needs X >= 1.
- **Silklash Spider**: `sweepDamage { n: 'X', onlyFly: true, noExile: true }` (the Arashi channel fx): every player's fliers, including the activator's own.
- **Snake Basket**: `token` n 'X' 1/1 green Snakes, `sacSelf`, `only: [{ k: 'sorcery' }]`. **Mask of the Jadecrafter**: one X/X colorless Golem artifact creature (`count: { zone: 'xvalue' }`), `tap` + `sacSelf` + sorcery.
- Parse lines: one block right after the Arashi channel line (`// TEACH-411b`). Autopilot gates in one function `t411Gate` (before `abilityGate`, one dispatch line at its top): Basket/Mask only after combat with no castable spell and X >= 3; Waker only in a goldfish (no opponent), before combat, X >= 3 (a land creature is a risk in a match); Spider only when the opponents' fliers it kills are worth 4+ and more than my own plus 2.

## Gotchas
- A person's single-target question needs its `what` in decide.js `TARGET_WORDS`, else the sheet has no text; Remote also skips a question whose options are identical (six untapped Forests): the Remote Waker scene uses Forests plus Islands.
- The seated menu does not offer a Cancel for an activated ability (nothing is cast); an ability that cannot be paid is listed with the reason.
