# PRE-W2H: Lorehold Legacies (precons wave 2)

TASK session. Branch `claude/pre-w2h`, from live `claude/visual-goldfish-calculator-1ztks5` v411 (c4ca56d8). Test file `tests/engine/pre-w2h.test.js` (about 3 s alone).
Commander's intent: ICEYfish plays every card interaction by the official rules. Mission: every gap line of the six cards reads ok, each card played in every mode.

## What changed (all in own blocks; hooks listed so the compile session can find them)
- `pre2hLine` (parse block before `// ---- R16-05 (own block)`), one call line `if (pre2hLine(...)) continue;` before `r2102Line`; fx helpers `fxc_pre2h*` with four FXH lines after `["landsToHand", ...]`; one CAST_LOCK line after landsToHand's.
- **Audacious Reshapers**: `{T}, sacrifice an artifact` (CT48 route, autoGate 'never': the autopilot never uses it, a person has the menu entry) + `pre2hReshape` (reveal to the first artifact card, it enters, the rest go to the bottom in a random order, damage to you = cards revealed; no artifact: the whole library is revealed).
- **Osgir**: `{1}, sacrifice an artifact: target creature you control gets +2/+0` (CT48 + `pumpOne`). The `{X}` line is the old R22-04 one.
- **Pia Nalaar**: `{1}{R}: target artifact creature +1/+0` (`pre2hPump`, a new `TU_KIND['artifact creature']`, any player's artifact creature); `{1}, sacrifice an artifact: target creature can't block` (CT48 + the existing `cantBlockOne`).
- **Reconstruct History**: `pre2hRecon`: up to one target card of each of five types, one 'target' sheet per type with candidates (`what: 'pre2hRecon'`, decide.js text entry added), chosen as it is cast (CAST_LOCK; Cancel backs the cast out), each re-checked in the graveyard on resolution. A card that fits two types can be chosen for both and returns once.
- **Laelia**: the old "counter on her own attack trigger" approximation is gone (two old parse lines removed). `pre2hLaelia` compares the zones: a card that was in the library or graveyard at the last look and is in exile now (or is in hand with `permFrom 'exile'`, which is how `grantPlay` keeps "exiled, you may play it") gives each Laelia one counter per look. Looks happen in `sba` and `flushLeaves` (one guarded line each, `tableHas(g, 'pre2hLaelia')`) and as fx around her attack's `impulseOwn`. Known limit: a card that reached the graveyard AFTER the last look and is exiled before the next one is missed (every leaves/sba flush refreshes the look, so this needs two zone moves with no flush in between).
- **Battlemage's Bracers**: no engine change except the parse status (`partial` -> `ok`): the existing `abilityCopy` copies CT48 and plain abilities; the checks prove the autopilot pays for a worthwhile copy (new `fxValue` line for `pre2hReshape`), a person gets the 'may' sheet, the sacrifice is paid once, the copy may be aimed at a new target, a mana ability asks nothing, an unequipped creature's ability is not copied.

## Shared-file touches (tell MAIN / PRE-W2-INT)
`goldfish/static/decide.js`: one text entry (`pre2hRecon`) in the `what` table, no new kind. `sim.js` shared functions: one guarded line each in `sba` and `flushLeaves`, one `fxValue` line (after `karnPlus`), one `TU_KIND[...]` assignment inside my block, the Bracers parse status, two Laelia parse lines removed.

## Open
- The oracle probe lists Bracers and Laelia's trigger lines as WAIT (not exercised by the probe); they are proven by `pre2h` scenes.
- The autopilot never activates Reshapers / Osgir's pump / Pia's abilities by itself (autoGate 'never', like Grinding Station); a person plays them from the menu.
