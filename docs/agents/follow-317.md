# FOLLOW-317: the 'Open follow-ups after v317' engine list

TASK session (session_01K5kL4Wf6zf3tVixdANFfTx), branch `claude/follow-317`, from live `claude/visual-goldfish-calculator-1ztks5` @ 75039f56 (Version 317). Not merged; MAIN bundles it into v318.

## What changed (goldfish/static/sim.js, local edits only)
1. **"target player" with no targetable opponent** (`fireNow`): when every opponent is hexproof/protected, a hostile "target player" trigger (`trigOpp` = 'player') runs with `g.opp = g` (its controller is the only legal target). Only `oppYard` (Bojuka Bog, Angel of Finality, Nautiloid Ship, Boggart Trawler) and `millTarget` (Hedron Crab) reach this path (checked over the whole card database). `oppYard` logs "Your graveyard is exiled (N cards)" (new wording, only for this case); `millTarget` mills its controller.
2. **Oran-Rief, the Vastwood**: the "entered this turn" counter parse sets `f.everyone` when the text has no "you control"; the `counters` 'each' case also puts counters on other players' matching creatures (`ctrTypeOk(q, f, holder)`). The autopilot's gate for activating it is unchanged (its own creatures).
3. **Opponent question asked twice** (Geralf's Messenger, Lotleth Giant in a pod): `fireNow` asked 'player', then `faceSeat` asked 'player:face'. Now a pod damage/drain trigger to "target opponent" with `f.seat` (not 'opp') skips `fireNow`'s question; `faceSeat` asks once, default = the autopilot's lethal-first pick. An earlier attempt (faceSeat returning the trigger's pick) changed the autopilot (fingerprint pod 0); the final version leaves it unchanged.
4. **Pod pending spell**: `tryCounter` sets `pendingSpell` on every pod seat (not only caster and responder) and restores each afterwards.
5. **Spellstutter Sprite Remote**: test only (two devices, Sprite cast from hand with three Faerie Seers counters Wrath; without Faeries, Wrath resolves).
6. **Return the Favor**: `stackResponses` with `pick` now offers it as the seated default (`pick.favor = 'redirect'`); `ps.favorDef` makes the redirect the mode question's default. `payPick` returns a non-default pick in the person's order (was sorted): visible with Incubation Druid (Forest pays {G} as picked, the Druid's leftover stays G-or-U).

## Tests
tests/engine/follow-317.test.js, 36 checks; 20 failed on live v317 (the Sprite Remote checks are new coverage and pass on both).

| Fix | Practice | Goldfish | Duel auto | Duel seated | Pod | Remote |
|---|---|---|---|---|---|---|
| 1 Bog / Crab | ok (solo: nothing exiled) | ok (simulate/match/pod run) | ok | ok (no question) | ok (auto + seated) | n/a (no question: one legal target) |
| 2 Oran-Rief | ok | ok | ok | ok (no question) | ok (all four seats) | n/a (no choice) |
| 3 face question | n/a (no opponent) | ok | n/a in a duel (no question; checked) | ok | ok (auto unchanged, seated once, default = auto) | ok (pod, two people) |
| 4 third-seat Snake | n/a (needs a pod) | ok | n/a (duel: fix-351) | n/a (duel: fix-351) | ok (seated + auto) | not tested (see limits) |
| 5 Sprite | n/a (fix-351/int-c) | n/a | n/a (int-c) | n/a (teach-ct61) | n/a (int-c) | ok |
| 6 Return the Favor | ok (pay order) | ok | ok | ok (parity, D.dump) | ok (seated parity) | ok |

Also passed: follow-316, fix-351, int-c, teach-ct61, seat-parity, fix-350b, fam-4, pay-choice, priority-seats, pod-target, fastest-duel (10/10); tools/every-default-sweep.js bad 0; fingerprint 68b2349203aec45e5805b3e8bad88d2e (unchanged).

## Limits / gotchas
- Fix 4 is reached in real play only when another seat's Snake enters during an answer; no engine card does that today (Flicker of Fate is parsed as plain exile removal), so the check enters the Snake from the responder's question hook.
- Lotleth Giant deals no damage at all (duel too, live v317 as well): its count of creature cards in the graveyard reads 0. Separate bug, not fixed here.
- Hedron Crab in a pod mills every opponent (`millOpp`), not one target: pre-existing, not changed.
