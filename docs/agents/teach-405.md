# TEACH-405: Bladewing the Risen (issue #405)

- Branch `claude/teach-405`, from live Version 355 (`e7dc4b7d`). Sonnet/medium TASK session. Reports go to MAIN 10.
- The ETB (return a Dragon permanent card) already worked. New: `{B}{R}: Dragon creatures get +1/+1 until end of turn`.
  - Parse (own line before Okina's in the activated chain): `a.activated` with `autoGate: 'dragonPump'` and fx `dragonPump` (filter `dragon`, p, t). No `gate`, so a seated person can activate it whenever it is payable.
  - fx case `dragonPump` (next to `tcKwSub`): +p/+t on every Dragon creature of EVERY player (pod: all opponents), via `eotP`/`eotT`, cleared at end of turn.
  - Autopilot gate `dragonPump` (in `abilityGate`): before combat, on its own turn, only when one of its Dragons can attack and its Dragons outnumber all other players' Dragons together; it then spends spare mana repeatedly (like the other pump abilities).
- Test: `tests/engine/teach-405.test.js` (21 checks, about 2 s). Gotchas: Bladewing is a 4/4; the pump clears at `endTurn`, not `beginTurn`; `autoGate` handlers get `{gate}` only, so the gate cannot read `ab.fx`.
- Not modelled: pumping in response to blocks or on the opponent's turn (the autopilot pumps only before combat).
