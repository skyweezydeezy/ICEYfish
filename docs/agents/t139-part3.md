# T-139 part 3 (Card teaching 15): what was done, what is left

**Role:** TASK (card teaching), Sonnet/medium. Branch `claude/t139-part3`. Reports go to MAIN (see CLAUDE.md for the session id).

## Done (all read ok or neutral, tests in `tests/engine/t139-part3-a..e.test.js`)
- A (activated): Loreseeker's Stone, Deepwood Denizen, Kami of Jealous Thirst, Izzet Generatorium, Throne of Eldraine, Lion Sash, General's Enforcer, Nylea Keen-Eyed, Druidic Satchel, Goro-Goro.
- B (activated): Den of the Bugbear, Dalkovan Encampment, Minas Morgul, Tyrite Sanctum, Luck Bobblehead, Stitcher Geralf, Alaundo the Seer, Agatha's Soul Cauldron.
- C: Humble Defector, Ashling (both faces), Tezzeret Cruel Captain -7, Will Kenrith +2/-2/-8, Tamiyo Field Researcher +1, Tamiyo Inquisitive Student (third draw), Tevesh Szat -10, The Eternal Wanderer +1, Estrid -7.
- D: Jeweled Amulet, Hithlain Rope, Pendant of Prosperity.
- Already read ok at the starting version: Oviya, Yes Man, Eden, Aetherspark, Jaya.

## Left partial on purpose (cannot be built faithfully)
- **Xantcha, Sleeper Agent**: it enters under an opponent's control and any player may activate its {3}. The solitaire opponent has no permanents to hold it, and the menu only lists your own permanents.
- **Capricopian**: only the defending player may activate it; no defender seat exists to do so.
Pendant of Prosperity's "enters under an opponent's control" is built (it moves to the opponent in a duel, is gone in solitaire); Xantcha's identical line is not, so its approximate {3} ability keeps working.

## Mechanisms added (sim.js)
- Ability cost mods: `moreHand`, `lessCounters`, `freeIfDrew`, `onlyChosen` (`cost.onlyColor` filter in canPay/pay1); `only` conditions `once`, `energySpent` (+ `payEnergy`), `atkModified`, `yardCard`, `godTarget`, `legendTarget`, `noCharge`.
- `attackStepAbilities` (after 'declare'): abilities flagged `atkStep` and the Dalkovan `g.attackPend` watcher.
- Perm fields: `addTypes` (God, Wraith, Robot), `baseTimed` (Will Kenrith +2: base P/T, no abilities, cleared at its controller's next turn start), `drawWatch` (Tamiyo), `notedMana` (Amulet), `kwCounters` (shadow, indestructible).
- Game fields: `tezEmblem`, `willEmblem`, `willDisc`, `endOwn` (returns at the owner's own end step), `attackPend`.
- `handOver` / `playerToRight`: control passes to an opponent or to the player on your right (kept owner; the goldfish keeps it when there is no opponent).

## Gotchas
1. Never store `units` objects on `g` (every-default-sweep dumps g and diverged); `g._paidCols` holds colour lists and is only recorded while an Amulet ability is paid.
2. `gate:` blocks a person too ("not now"); use `autoGate:` for "the autopilot has no use for it".
3. The engine's post-pass tags lines like "exile target ..." as neutral-opp mirror; that is not unread.
4. Do not edit sim.js while the full suite runs (it reads the file as it goes).
