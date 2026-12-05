# TASK TEACH-411a: issue #411 part A (Glava, Domesticated Hydra, Citanul Flute, Chimeric Staff)

Branch `claude/teach-411a`, from Version 358 (`claude/visual-goldfish-calculator-1ztks5`). Reports to MAIN 10. TEACH-411b has the other half (Waker of the Wilds, Silklash Spider, Snake Basket, Mask of the Jadecrafter).

## What it teaches (all four read 'ok' in the coverage check)
| Card | Parse (sim.js, one block after the Fiend Artisan line) | Engine |
|---|---|---|
| Domesticated Hydra | `{X}{G}{G}{G}: Monstrosity X` = an `a.activated` entry (cost.x 1, `gate:'notMonstrous'`, `autoGate:'monstrousWorth'`, fx `monstrosityX`); `a.monstrousKw = ['trample']` | fx case `monstrosityX` (counters, `p.monstrous`, 'monstrous' triggers); `hasKw` line: trample while monstrous. X chosen at ACTIVATION, counters at resolution, no target |
| Citanul Flute | `{X},{T}` = `a.activated` (cost.x, tap, `xZero`, `late`, `autoGate:'fluteWorth'`, `xAuto:'flute'`, fx `tutorX`) | fx case `tutorX` = `tutor()` with maxMv = X (a person gets the existing 'search' sheet with only creature cards of mana value X or less). X at activation, search at resolution, no target |
| Chimeric Staff | `{X}` = `a.activated` (cost.x, `autoGate:'staffWorth'`, fx `animateX`) | fx case `animateX`: `p.animated = {p:X,t:X,sub:['Construct'],eotX:true}` plus an `eotCard` type-line swap (restored at cleanup, the same way a manland is). X at activation, the animation at resolution, no target |
| Glava | `a.glava = true` + a `cast` trigger (`filter:'permanent'`, `xSpell:true`, fx `glavaX`) | spell half: fx case `glavaX` (g.lastCast.extraX = 4, X = 5). Ability half: `glavaAbX` in the two {X} activation paths. `glavaAsk`: the autopilot says yes when 5 beats the X it paid; a seated person gets a `may` sheet (default = the autopilot's), Cancel = no; `g.glavaSeq === turnSeq(g)` = once each turn (declining does not use it); nothing asked when X is already 5 |

## The shared {X} activation path (hot spot, owned here)
Functions changed in `goldfish/static/sim.js`:
- the person's `(a.activated || []).concat(thranGrants(g, p)).forEach(ab => ...)` menu block of `abilityMenu` (inside the permanent's menu builder): (1) Cancel on the X sheet now backs out before anything is paid (it used to activate with X = 0, for free); (2) `g.xValue` for the effect is `glavaAbX(...)`.
- the autopilot's `useAbilities0` generic activated loop: `xs` is `xs0` capped by `xAutoCap` (only for an ability with `xAuto`), `ab.xZero` abilities may pay X = 0, and Glava may change the value of X after the cost is paid.
- new helpers `glavaAsk`, `glavaAbX`, `xAutoCap` (next to `xClamp`); new gates in `abilityGate` (`notMonstrous`, `monstrousWorth`, `fluteWorth`, `staffWorth`), above 'artisan'.
- the other-players cleanup line (`p.card.a.animate || p.animated.eotX`) so a Staff animated on a foe's turn ends with that turn.
Not covered by Glava's ability half (own X code, not the generic path): the bespoke X abilities (Treasure X, tameshi, xc abilities, `a.monstrosity` numeric/XX variants). Only the generic `a.activated` + `cost.x` abilities see Glava; a spell cast sees it always.

## Autopilot rules (all before combat unless noted, only on its own turn)
Staff: only when nothing in hand is castable with the mana, the Staff is not summoning-sick, and no untapped foe creature is as big as the Construct would be. Hydra: before combat, X at least 2 over the {G}{G}{G}, nothing castable in hand. Flute: after combat (`late`), hand under 7, pays only the mana value of the best creature it can fetch (at least 2). The autopilot never activates the Staff on a foe's turn (no blocking use): stated n/a.

## Data
`docs/teach/teach-411a.txt` (run with tools/teach-cards.js). New set file `mbc.json` (Glava, Mystery Booster Commander), `10e`/`cn2`/`usg` cards; the unrelated set files, `fuzzy-index.json` and the SETS.md counts the tool rewrites were reverted; `index.json` and `SETS.md` got only the MBC entry.

## Test
`tests/engine/teach-411a.test.js` (~2 s): every card x Practice / Goldfish (+25 G.simulate games) / Duel auto (both seats) / Duel seated (defaults == autopilot; X sheet legal options; X=2 honoured; Cancel) / Pod (seat 0, 3, seated) / Remote (seat 0 and 1; x, search, may questions with two or more legal choices). `VERBOSE=1 node tools/matrix-check.js tests/engine/teach-411a.test.js`: 0 gaps.
