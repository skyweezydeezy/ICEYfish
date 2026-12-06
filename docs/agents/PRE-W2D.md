# PRE-W2D: precon wave 2, animated-army + squirreled-away (12 cards)

Branch `claude/pre-w2d` from live `claude/visual-goldfish-calculator-1ztks5` (v411, `c4ca56d8`). TASK session, Sonnet/medium. Reports to MAIN and PRE-W2-INT.
Test: `tests/engine/pre-w2d.test.js` (120 checks, about 3 s alone; `ONLY="Bello" node tests/engine/pre-w2d.test.js` runs one card).

## What was built (all in `goldfish/static/sim.js`, own block `PRE-W2D (own block)` before the R22-08 block; call line `pre2dLine` before the R12-08 Classes leftovers)

| Card | Lines made real | How |
|---|---|---|
| Teapot Slinger | expend 4: 2 damage to each opponent | `a.expend` with the generic `damage` fx (every opponent in a pod) |
| Pyreswipe Hawk | expend 6: gain control of up to one target artifact for as long as you control it | `a.expend` + `fxc_pre2dSteal` (every opponent's artifacts, `stealArt` sheet for a person, `a.stealWhile` + `treacheryBy` give it back) |
| Moonstone Eulogist | whenever you sacrifice an artifact: +1/+1 counter and 1 life | `anySac` trigger with `sacFilter: 'artifact'`; a Food crack / Food cost is now a sacrifice (`sacEvent` added in the Food menu entry and `sacrificeFoods`) |
| Bello | the granted "draw when it deals combat damage to a player" | line read whole (`statics.bello`, the layers already made the 4/4); `pre2dHit` draws once per animated creature that connected |
| Bootleggers' Stash | lands have "{T}: Create a Treasure token" | `pre2dMenu` entry on every land; the autopilot taps its spare lands at its end step (`pre2dEnd`) |
| Gourmand's Talent | artifacts are Foods on your turn (+ "{2},{T}, sacrifice: gain 3 life"); levels 2 and 3 "first life gain each turn" | `foodsOf` adds the artifacts for a SEATED person on its turn (`pre2dFoods`); `fxc_pre2dFirst` gates "first time each turn" per source and trigger; `lifeThreshold` 1 for the autopilot |
| The Odd Acorn Gang | Squirrels have "{T}: target Squirrel +2/+2 and trample, sorcery" | `pre2dMenu` entry on each Squirrel (sorcery speed, summoning sickness, any Squirrel is a target, `pre2dAcorn` sheet); autopilot in `pre2dAuto` |
| Sword of the Squeak | +1/+1 per creature with base power or toughness 1; attach to an entering Hamster/Mouse/Rat/Squirrel | `attachBonus.per = 'pre2dSqueak'`; `permEtb` trigger + `fxc_pre2dAttach` ('protect' yes/no question, default = the autopilot's choice) |
| Cache Grab | mill four, a permanent to hand, a Food for a Squirrel | `fxc_pre2dCache` (`pre2dCache` sheet) |
| Insatiable Frugivore | ETB Food, exile three from the yard and repeat; {3}{B}, sacrifice X Foods | `fxc_pre2dFrug` (`pre2dExile3` multi-pick), menu entry with an 'x' question; the autopilot only pumps for lethal |
| Evercoat Ursine | hideaway 3 twice; play one free on combat damage | `fxc_pre2dHide` (`perm.pre2dHid`, `pre2dHide` sheet), `fxc_pre2dPlayHid` (`vaultPlay` sheet) |
| Grothama | leaves: each player draws for the damage their sources dealt it this turn | `markDmg(g, to, from, n, sg)` records `perm.pre2dDmg.by[pid]`; `fxc_pre2dGroth` |

## Shared lines touched (one line each, announced in the report)
`foodsOf` (the `pre2dFoods` call), `sacrificeFoods` and the Food crack in `abilityList` (`sacEvent` first), `markDmg` (new args `n, sg`) and its two call sites, `anthemsFor` (`per === 'pre2dSqueak'`), the combat loop (one `pre2dHit` line after the Great Train Heist line), `abilityList` (one `pre2dMenu` call before the Food entry), `deckAbilities` (`pre2dAuto`), `endTurn0` (`pre2dEnd`), the `lifeWatch` line of analyze (Talent), the FXH table (one line after `exploreSelf`), and four `TARGET_WORDS` entries in `decide.js` after `vaultPlay`.

## Known limits (honest)
- Gourmand's Talent: the artifacts are Foods for a seated person only; the autopilot keeps to real Foods (it would sacrifice a Sol Ring for life). A Food made by the Talent does not count for other Food-matters cards of a seatless game.
- Bello's draw is once per creature per combat (double strike hits twice in the rules; the engine counts the creature once).
- Pyreswipe Hawk takes artifacts of opponents only (a "target artifact" you control is never worth taking).
