# eng-target: the "becomes the target" event

TASK session, branch `claude/eng-target`, started from live Version 282 (`1adbe7e`). Test: `tests/engine/target-event.test.js` (set `SIM=<path to another sim.js>` to run it against an older engine: 37 of its checks fail on Version 282).

## What it is
`targeted(g, source, targets, ev, o)` in `sim.js` (next to `ownTargeted`) is the one place where a permanent becomes the target of a spell or ability.
 * `g` is the player whose spell or ability it is; `source` is the permanent whose ability it is (null for a spell: the engine's own convention); `o.kind` is `destroy`/`exile`/`damage`/`bounce`/`other`; `o.late` means it resolves now (the trigger runs before the effect, via `fireNow`).
 * It fires triggers of kind `becomesTarget` (`trig.tgt = { who, by, what, may, filter }`) and the older `ownTargeted` (Venerated Rotpriest; its `tgt` is derived from its text by `tgtOf`) on every player's permanents (pod: `[g].concat(podAlive(g))`), logs `X becomes the target of Y: Z triggers`, and returns true when the target left or changed hands, so the caller's effect does nothing (CR 608.2b). Nothing is logged or fired unless a watcher is on the table (`a.tgtWatch`, a card fact), so a game without one is byte-identical.
 * Call sites: `lockTargets` / `lockAbilityFx` / `lockAbility` (`announceLocks`: every locked target is announced as the spell or ability goes on the stack; `tgtLock` then remembers it in `g._tgtSkip` so the resolution does not announce it again; `applyEffects` clears the set at each effect), `answered()` (every hostile pick: removal, burn, bounce, goad, fight, exile, shrink, flicker...), and the direct picks through `tgtGo()` / `ownCreatureT()`: pumpOne, counters (target scope), kwTarget, attackerPump, pumpAttacker, earthbend, flickerOne, flickerOwn, fangsOne, royalTreat, legolasReflex, exploreTarget, doublePower, counterMix, insight, fakeDeath, attachSubject/attachSelf (equip), threaten, tapOpp, fight (both creatures), the equip abilities (menu, the autopilot's pass, Skullclamp), the Aura spell (on resolution, before it attaches; a creature taken away puts the Aura into the graveyard) and Berserk (`ownTargeted`).
 * Copies that choose new targets run the same effect handlers again, so they pass through the same picks.
 * Ward stays in `protectOne` (called from `answered()`); it would be a `becomesTarget` trigger with `by: 'opp'` and a counter-unless-pays effect. Not moved: it already works and the fingerprint must not move.

## Cards
Monk Gyatso (both halves, `airbendThat`, `mayAirbend`: the autopilot saves a creature worth 3+ from an opponent's spell or ability, never airbends for its own; a seated person is asked, default yes only against an opponent), Goldspan Dragon, Giggling Skitterspike and Tectonic Giant (the "or becomes the target of a spell" half), Battle Mammoth, Thunderbreak Regent, Bonecrusher Giant (`damageTargeter`: the subject remembers `_tgtBy`). Venerated Rotpriest now also sees an opponent's spell.

## Not wired (a target picked there is not announced yet)
Effect types with an inline pick that were not touched: `copy`, `yardExileOne`/`yardBottom`/`graveyard` picks (graveyard cards are not permanents), `proliferate`, `untap*`, `becomeArtifact`, `skate`, `domeCopy`, `blightLand`, `courtCopy`, `hostage`, `fiendHunter`, `drakeSwap`/`totemSwap`, `redirect`, `phelia`, `needle`, `ripples`, `gate`, `tide`, `flood`, `breath`, `strive`, `distribute`, `divideDamage`, `ignition`, `jenova`, `payDouble`, and loyalty abilities' targets. Hostile picks among them that reach `answered()` are announced anyway.

## Exact next action
When Teach commanders slice 3 (PR #283) lands: merge live, delete its Monk Gyatso reader (`a.gyatso`, `partial`) and its `answered()` block (this branch's `targeted` line stays), and change its test's Gyatso checks (the log wording is `X becomes the target of Y: Monk Gyatso triggers`, the status is `ok`).
