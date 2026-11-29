# Design mockups (DS1)

Static mockups only: no app, `sim.js` or test changes. Open the `.html` files in a browser (they link `mock-common.css` and the app's real playmat/sleeve images in `goldfish/static/looks/`). Coloured blocks stand in for card images.

## combo-replay-mockup.html (`combo-replay-desktop.jpg`, `combo-replay-phone.jpg`)
Combo "instant replay" (Kiki-Jiki + Pestermite, Duel vs Death Tax). Desktop frames: a start (table dims, banner), b cards pulled into one foreground row, c card 1 highlighted with caption, d hand -> battlefield motion with dashed trail, e the loop (x1, x2, then counter, "repeat: infinite haste attackers"), f result (lethal) with the control strip. Phone: b, c, e, f. Also: fallback frame for a combo with no written steps (desktop + phone), and the same layer on the Pod and Practice tabletops. Gold tags show where each caption comes from.
- Caption sources: the combo's step text where it exists; otherwise the card's oracle text plus the engine log order. `combos.json` rows have `needs`/`does`/`zones`/`loops` but no ordered steps, so **the fallback will be the common case**; a build either writes step text for the top combos or accepts generic captions.
- Controls: back / pause / forward, 0.5x 1x 2x, skip, replay, close.
- Would touch: `versus.js` (`watchGame` replay spec, a new `.vs-replay` overlay inside `.vs-arena`, hooks in `advance`/`render`), `versus.css` (overlay rules), `app.js` (`showWatch`: the new button), `combos.js` (step text lookup, fallback), Practice's log in `app.js`; `sw.js` SHELL only if a new file is added.
- Size: **medium to large.** The overlay and controls are small. The hard part is knowing which engine events belong to which combo card and replaying the log without rewinding the game (the Duel replay already rebuilds from the seed, which helps). Pod and Practice add small-to-medium work each.

## puzzle-tabletop-mockup.html (`puzzle-tabletop-desktop.jpg`, `puzzle-tabletop-phone.jpg`, `puzzle-tabletop-full.jpg`)
Puzzle fast-1 "Rocks before the dragon" (real data from `puzzles.json`) on the tabletop: the player's playmat behind their seat, sleeves on library/graveyard/exile, the opponent on a different set with hidden hand, goal strip (win by end of turn 2, opponent at 4), 🎨 My playmat button, Hint n/3, Undo, Reset, End turn, Give up. Frames: start, mid-puzzle with a hint, solved (desktop + phone). The Before is `puzzle-current-desk.jpg` / `puzzle-current-phone.jpg`, rendered from `puzzle-current-replica.html`: the real `puzzle.js` markup with the real `puzzle.css`/`styles.css`, but placeholder tiles, because Scryfall is blocked in this sandbox (the live screen could not load). Say so if the exact live look matters.
- Would touch: `puzzle.js` (render: swap `.pz-table`/`.pz-opp` for `.vs-seat` markup and the pile drawing used by Practice/Duel; look setup via `window.__isfLooks`/`looks.js` like `versus.js` `myLook`/`dealLooks`), `puzzle.css`, small reuse of `versus.css` seat rules. `puzzle-core.js` should not change. Undo needs a state snapshot per play (new).
- Size: **medium** (mostly view code; Undo is the one new behaviour).

Not done: no interaction or animation (static frames); no sound; Pod/Practice puzzle variants.
