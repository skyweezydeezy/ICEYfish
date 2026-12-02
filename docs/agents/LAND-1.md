# LAND-1: land abilities (TASK session)

Branch: `claude/trusting-dirac-58gp3l`. Owner's request: every land in every built-in deck must do everything its Oracle text says, with the right timing, in every mode. Merge it as one "land update".

## Done
- **War Room (the reported bug).** It had no entry in the person's menu, and `versus.js` `canActivate` excluded lands, so in Duel and Pod a land could only be used through the autopilot. Both are fixed. A person can also respond with a land (`responseAbilities` no longer skips lands).
- **LAND-1 block in `abilityList` (sim.js)**: menu entries for the lands that use dedicated flags (War Room, Academy Ruins, creature lands, Hall of Echoes, Shifting Woodland, Kessig Wolf Run, Thawing Glaciers, Terrain Generator, Plaza of Heroes, and others). `animateSelf` gives creature lands their types for the turn (an eotCard).
- **Fixed while checking**:
  - Buried Ruin: "return target" now returns the card even when the autopilot rates it low.
  - Geier Reach Sanitarium: the discard happens, and every player in a pod draws.
  - Minamo: no longer untaps itself.
  - Myriad Landscape: the two lands must share a land type.
  - Oran-Rief and Ruins of Oran-Rief: the "entered this turn" condition and colors are read.
  - Raging Ravine: it is now a normal creature land (an Elemental).
  - Fabled Passage: untaps the land when you have four or more lands.
  - Otawara (bounce): in a pod it considers every opponent.
  - Three Tree City: counts the chosen type.
  - Thawing Glaciers: returns to hand at cleanup.
- **Seated fetch land**: on entering, the person is asked "search now?". Answering no holds the land for later.

## Gotchas
- `D.question` returns null when only one option is legal. That means no question is asked; it is not a failure.
- The test's `check` must return its result. It used to return nothing, which silently hid every state check.
- Known limitations:
  - Great Hall of the Biblioplex's "+1/+0 when you cast an instant or sorcery" is not modeled.
  - Maze of Ith, Kor Haven and Eiganjo work only through the defender's combat question; their menu entries are greyed with that reason.

## Next
Report sent to MAIN. Nothing in progress.
