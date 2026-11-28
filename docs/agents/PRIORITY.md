# T-127 / T-132 / T-143 / T-144: the stack, priority and abilities (hand-over note)

- **Role:** TASK (engine), "Priority 2". Owned the real stack and priority loop (T-127 stages 3-6), targets of abilities chosen on the stack (T-132, T-143) and the remaining abilities on the stack (T-144). MAIN is the Visuals session (see the top of `CLAUDE.md` for the current id). Previous owner of stages 0-2: the T-122 session.
- **Read first:** `CLAUDE.md`, `PROJECT_STATE.md`, `docs/PRIORITY-DESIGN.md` (sections 1-10 the design; 11 stages 0+1; 12 stage 2; 13 stage 3; 14 stage 4; 15 stage 5; 16 stage 6; 17 T-132; 18 T-143; 19 T-144), this note.
- **Branches / state:** everything up to T-143 is live (v243). T-144 is `claude/t144-abilities-stack` @ 8bfe07f (accepted by MAIN, being tested as v244). Nothing of mine is unmerged after v244.

## What exists now (all in `goldfish/static/sim.js`)

- **One stack per table:** `tableStack(g)`. `castCard` pushes `{kind:'spell'}`; `settle` pushes triggered and activated objects above its own `base`; `trigQ` holds what waits to go on. `stackView` reads it.
- **Priority loop** (`opts.priority`, ON by default; `priority: false` or `ISF_PRIORITY=0` turns it off): `priorityRound(g, step, ev, over)`. Skipped in a lone goldfish game and when nobody is seated and no autopilot defender acts. A seated person is asked the question kind `priority` (default Pass). `opts.autoPass`: `smart` (default: your own turn after blockers; the other player's turn at the stack, attackers, blockers, end step), `stops`, `never`, `always`. The attackers and end-step windows (`instantWindow`) keep the old question kind `instant` and its wording (UI tests and users know it). Hooks: upkeep, draw, main, beginning of combat, after blockers, first-strike damage step, after damage, end of combat, and before each stack object resolves.
- **Autopilot responders:** `autoRespond` (spells: caster's veil, `stackResponses`, `tryCounter0`), `autoRespondAttack` (answerAttack + protectLethal + the attackers window), `autoRespondTarget` (= protectOne). At blockers and damage the autopilot defender plays its instant-speed pick through the loop (`instantPick`), and a seated defender's default is that same pick.
- **Abilities on the stack:** `stackRun(g, source, text, ev, fn, fx, X)` = the effect half of an ability after the cost was paid (queues an 'activated' object, locks targets through `lockAbilityFx`, settles at once; runs `fn` inline when the rule is off or no action is open). Inside `abilityList`, `resolveAs` does the same. `ABIL_STATS = {stacked, legacy, other}` counts them. Every sacrifice must use `sacPerm` (CR 701.21). Mana abilities (CR 605) stay off the stack.
- **Targets of abilities (T-132, T-143; `opts.abilityTargets`, on by default; `abilityTargets: false` or `ISF_ABILITY_TARGETS=0` turns it off):** as a trigger or activated ability goes on the stack, `lockAbility` / `lockAbilityFx` run lock mode over the effect types in `lockable` (= `lockableBase` for spells and abilities, plus `lockableA`..`lockableG` for abilities only); on resolution `settle` puts the stored lock in force (`LOCKS`) and the handlers use `tgtLock` + `lockLegal` (`lockLegalCtr`, `lockLegalYard` for other cases): a target that is no longer legal means the effect does nothing for it (CR 608.2b).
- **`endCombat` trigger kind** ("At end of combat, ..."), fired only when the rule is on.

## What was converted in T-144

Loyalty abilities (`activateLoyalty`; `useLoyalty` runs in `acting`), the generic coverage-line abilities (`ln`), the hand/command-zone/graveyard abilities (Derevi, Talon Gates, channel, cycling, Cauldron Familiar, Monoliths), equip, The One Ring, Necropotence, Fauna Shaman, Deathrite (two), the sacrifice family (Viscera Seer, Mondrak, Chatterfang, Scroll Rack, Sidisi, Experimental Frenzy, Zul Ashur, Umbral Mantle), and the autopilot routines (zombieAbilities, deathTaxAbilities, raiderAbilities, batch4Abilities, tribeAbilities, attackStepAbilities, deckAbilities, preAbilities; 85 abilities).

## Left on purpose (and why)

- **Mana abilities (605):** Deathrite's exile-a-land, Rainboom, altar family (altar, sacRestrict, foodSacMana). Correct to stay off the stack.
- **Special actions (no stack):** morph turn face up, Room unlocks, foretell.
- **Cost and effect interleaved in a loop or tied to a state trigger:** Fain's untap, Dark Depths (state trigger after the last counter), Ugin's Labyrinth, Transmute and landcycling (cost + search bundled in one shared helper), Kamahl, Siege-Gang, Jarad (per-iteration loops), Maze's End, Bitter Reunion, Iron Spider, Strip Mine/Wasteland (separate function), Sunforger (casts a free spell from inside an ability), keyCity, harness, prepSpell, flickerform, encore, Chromatic Star and Vorpal Sword (no separate effect), typecycling, Decree of Annihilation's cycleWipe (never applied by the cycling closure: pre-existing).
- **T-143 residue (targets still chosen on resolution):** flickerTwo and flickerAll (spell-only), sozinReanimate, returnOwn, deathReturn, mirrorCopy, animateArtifacts without f.one and copyToken without a target (not targeted), counters scope upTo, damage with f.multi (Fireball, Comet Storm: spells), redirectSpell, putFromHand, lookBf, threaten 'each', gateExile and breathFury (text does not target).

## Open design questions for MAIN / the next owner

1. The loops and special actions above: should they stay one-step (their cost and effect really are one decision) or be rewritten so each iteration is its own stack object (Siege-Gang, Kamahl, Jarad)?
2. **Lock mode for hand-coded targets:** Equip, Deathrite, Chatterfang's shrink, Sidisi, Zul Ashur choose their target at activation (before the cost) and only re-check "still in the zone" on resolution; they are not in the `lockable` machinery (that is for fx-based effects). Moving them in needs a per-closure pick/record split.
3. Spells still lock only `lockableBase`; extending the groups A-G to spells is a behaviour change (results move) and a separate decision.

## Gates (what MAIN asks for every change in this area)

1. Option off: fingerprint identical (`ISF_PRIORITY=0` or `ISF_ABILITY_TARGETS=0` against the same hash from a clean checkout of live). Option on: suite, `every-default-sweep` and `PRIORITY=1` sweep bad 0, bench within +20% of 92.19 s (this machine is noisy, +/-8%), every moved fingerprint line explained.
2. A CR-cited test per behaviour (`tests/engine/priority-stageN`, `ability-targets`, `t143-*`, `t144-*`) and a README row.
3. Run benches alone; do not edit `sim.js` while a suite runs.

## Gotchas learned

- **Background jobs die when the session sits idle** (the container freezes): stay active (Monitor) until a gate run finishes.
- A seated person's `ask` is replayed on copies by `decide.js`; never keep per-game state on the game object that only a played copy would set (use a WeakMap, like `PRIO_MAIN`).
- `fire()` runs a trigger immediately when no action is open (`actingHost(g)` null); tests that need a queued trigger must act inside `castPhase`/`castOne`.
- Spells' lock mode (`lockTargets`) filters with `lockableBase` only on purpose; abilities use the full `lockable`.
- Parallel agents in worktrees worked well for disjoint code regions (7 for T-143, 6 for T-144): give each its own stub or region and its own test file, tell them not to touch README/docs and never `git add -A` (the `.claude/worktrees` folder must not be committed), merge in order and resolve the rare adjacent-line conflict by keeping both.
- UI tests that fail identically on a clean live checkout in this sandbox (no Scryfall): commander-rule, fetch, imprint, ring (they pass on MAIN's machine); `remote-mobile` fails on live too. `duel-floating.ui.js` was a random-start flake, fixed (answers an opening sheet). Never run two UI runs at once: they share port 8800.
- `tune-pool-failure.test.js` sets `priority: false` because its worker runs in a vm that cannot see the environment.
