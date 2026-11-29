# replay-snapshots (TASK, T-148 follow-up): the slow replay's table follows each event

Branch `claude/replay-snapshots`, base `claude/visual-goldfish-calculator-1ztks5` at Version 273 (528d292). Role: engine + replay UI, reports to MAIN.

## What it does
The engine runs each turn step in one call, so the table could only show the state before the step, then after it. Now the replay of the winning turn records the table after every engine event, and the 🐌 slow replay draws snapshot *i* at step *i* (cards leave the hand, arrive on the battlefield, life changes), Prev/Next go both ways, closing the dock returns to the real final state.

## Design (small and local)
- `sim.js`, just before `cloneState`: `SNAP`, `RecArr`, `evArr(g, init)`, `evSnap`, `snapStart(games, cap)`, `snapStop()`, `snapOf(rec, event)`, `snapView(games, snap)` (exported).
  - Off (the default): `evArr(g)` returns a plain `[]`; one null check per call site. Nothing else changes.
  - On: the turn-level event arrays are `RecArr` (an Array subclass, species = Array). Its `push` takes one plain-data snapshot of every seat per event object (battlefield permanents copied like `cloneState`, zone lists, life, poison, ring, floating) in a `WeakMap` keyed by the event object. An event merged into a parent array keeps its snapshot. Permanent copies are shared with the previous snapshot while unchanged (a 16-event combo turn adds about 22 KB). Cap: 400 snapshots, then events simply have none.
  - Call sites changed (`const ev = []` → `evArr(g)`): `castCard0`, `castPhaseInner`, `useAbilities0`, `playLandCard` (+ `evSnap` on its land event), `combat0`, `postCombat0`, `beginTurn0` (the untap event), `endTurn0` (`necroEv`). Not changed: `previewAttack`, `beginCombatOnly`, `postCombatTriggers` (dry or human-only paths).
  - No event's wording or any existing function's behaviour changed.
- `versus.js` (`computerTurn`, `snapFrames`): recording is on only while a step of the winning turn runs, under the same condition as the slow dock (`st.slowOn`, replay with a spot, not `gm.fast`, `isf_spotlight` not `'0'`, `gm.ply === spot.winPly`). The dock gets `frame(e, i)` / `end()`: `frame` sets `gm.preview` (the view the table already draws while a person is asked something) to `G.snapView(...)` and calls `render(mode)`; `end` clears it. An event with no snapshot keeps the one before it. A card that just arrived on a battlefield pulses once (`.cs-arrive`, no animation under reduced motion).
- `combo-spotlight.js` `slow()` takes optional `o.frame`, `o.end`; `replayWin` passes `ctx.frame/end` through. The game-ender offer (step 4) records nothing in normal games, so it passes none and behaves as before.
- `combo-spotlight.css`: `.cs-arrive` only. No new JS/CSS file, so `sw.js` SHELL is unchanged.

## Verified (see the report to MAIN for numbers)
`node tests/engine/replay-snapshots.test.js` (17 checks): same game on/off, every event has a snapshot, hand→battlefield order for death-tax seed 13, copies are not live objects, cap, view. Autopilot fingerprint identical to v273. Every-default sweep: bad 1 (the known T-118 loyalty-program v zimone). UI: `tests/ui/replay-snapshots.ui.js` and the existing combo/table tests, each run alone. Screenshots in `docs/mockups/replay-snapshots/`.

## Not verified / gotchas
- Real iOS Safari. Only Chromium (desktop, phone portrait and landscape sizes, reduced motion).
- Snapshots share nested objects of a permanent (`produce`, `kwFx`...) that the engine might mutate in place; the table does not draw them. Sets and arrays are copied.
- Events pushed on an array that is not a `RecArr` and merged in a batch get the table at the merge (after the whole batch); cast/pay/trigger sequences were checked for the death-tax combo only.
- The table's own `vs-new` entry animation (versus.css) still applies to new cards under reduced motion; it is older than this task.
- A new turn-level `const ev = []` in the engine will not be recorded until it uses `evArr(g)`; the viewer degrades to the previous snapshot.
