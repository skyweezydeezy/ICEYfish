# BLINK-A (TASK): blink core and blink cards in every mode
Branch `claude/blink-a` from 5e3fdb7a (Version 324). Test: `tests/engine/blink-a.test.js` (237 checks, ~4 s).

## The blink model (sim.js, near `removePerm`)
- `blinkExile(g, q, ev, yours)` = leavePerm to exile (leave triggers, `linkLeave` releases what an Oblivion Ring/Fiend Hunter holds, revolt, Ennis' exile count, Auras fall off, Equipment unattaches) with `q.blinkKeep` so a commander stays a blink (leavePerm0 skips the command zone). Returns `{inst, home, ctl}` or null (token gone). `yours` = "under your control" (Restoration Angel, Cloudshift, Thassa, Closet, Ghostly Flicker, Aminatou, Deadeye): a stolen creature stays with the blinker; else it returns under its owner.
- `blinkBack(bo, ev, o)` enters the new object. `blinkLeave` = leavePerm with the keep flag. Used by flickerOne/Own/Two/All/Mass, anotherRound, phelia, flickerwisp, laezel, Oath, Flickerform, Brago, Confluence, Emiel, Mind Stone, Deadeye, Worldgorger.
- `flickerOne` options: `perm` (any permanent: Felidar, Kitten, Aminatou), `kinds` (artifact|creature: Touch channel), `theirs` (any player's: Eldrazi Displacer menu, Touch), `tapped`, `ownOnly`, `yours`.
## Bugs found and fixed
leave events never fired on a blink (Oblivion Ring blinked kept its exile forever); stolen creature lost in its owner's exile (Ephemerate); Eldrazi Displacer menu line was a PERMANENT exile of the opponent's creature and returned untapped; Felidar/Kitten/Aminatou offered creatures only; Eerie Interlude returned at once (Oracle: next end step); Oath of Teferi held the card outside exile; Ephemerate's rebound was marked ok but missing; Conjurer's Closet neutral, Yorion ignored, Soulherder partial (now a real "creature exiled" trigger); Touch the Spirit Realm channel neutral/opp (menu + autopilot added); Flickerform had no menu for a person and no event log; Brago had no sheet; Deadeye had no menu and its pair broke after a blink; commanders went to the command zone on Worldgorger/Ephemerate/Lae'zel/Flickerwisp.
## Partial / not done
- Worldgorger + Animate Dead infinite loop is not modelled (the engine stops in one legal end state); Worldgorger Dragon itself is ok.
- Touch the Spirit Realm's ETB line ("exile until this leaves") is BLINK-B's family: still neutral/opp.
- Lae'zel's Acrobatics: runs in whole-game smoke only (random d20), no rules check.
- Old tests changed: unrun-rules (Eerie Interlude now at the end step), wk-os/t143-c/loyalty-program (`g.flickering` is now `g.endFlicker` + the exile zone).
