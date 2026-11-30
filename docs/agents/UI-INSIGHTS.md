# UI-INSIGHTS: the "Game insights" panel on Practice (desktop only)

Branch `claude/ui-insights`, from Version 287. Files: `goldfish/static/insights.js` (new), a 1-line hook and a 2-name export in `app.js`, one `<script>` line in `index.html`, a CSS block at the end of `styles.css`, `tests/engine/insights.test.js`, `tests/ui/insights.ui.js`.

## What it does
A small live panel in the free bottom-right area of the Practice table (`min-width: 1100px` and `pointer: fine`, not in table-focus mode). It is never built on phones and tablets. It is redrawn after every move (`render()` calls `Insights.onRender(g)`; nothing runs on a timer), 350 ms after the last render.

| Row | Definition |
|---|---|
| Kill by next turn | Share of simulated copies of this position dead by the end of next turn (also "this turn"). 160 copies, 95% margin shown when above 0. |
| Kill turn | Median and 10th/90th percentile of the same copies; bars by turn; the deck's Simulate median is noted when a run exists. |
| Next draw is a land | lands left / cards left (`Goldfish.hyperAtLeast`, the Odds tab's function). |
| Next draw: finisher / combo piece | Library cards that are a missing piece of a known Spellbook combo of the deck (win or drain combos; if none, any combo). |
| Finisher / combo done by next turn | `Combos.anySeen` over the missing pieces, 1 and 2 draws (exact up to 14 cards, else 20,000 seeded shuffles with a margin). |
| Lands next turn | Lands on the battlefield + the land drop still to play + the next drop (certain with a spare land in hand, else the chance to draw one). Lands only. |
| Library / Seen so far / damage trend | Counts and the opponent damage by turn. Dropped first when the corner is small. |

## How the forward simulation works (accuracy rules)
- `Remember.packGame({g}, deck)` once, `unpackGame` per sample: a faithful copy (checked: 40 games played 5 turns on a copy and on the original end identical).
- The copy's library is sorted by card id, then shuffled with a fresh seeded generator: the real order is never read (test: reversed library gives identical samples) and the real game's generator is untouched (test: a forwarded game plays on exactly like one that was not).
- The rest of the current turn is finished as the Autopilot turn button does (land, spells and abilities, combat, second main, end step), then `playTurn` for 4 more turns. It uses the game's own `opts` (including Turns): the engine plays differently near its last turn.
- Cost: about 35 ms per sample on the Frodo deck; run in slices of about 10 ms, cancelled the moment the game moves. A single heavy sample can hold the page for up to about 90 ms.

## Placement
`place()` measures the table at each render: the free rectangle right of the hand, or just above the hand when the hand takes the width, grown upward over battlefield rows whose cards stop left of it, at most 330 x 250 px. Under 130 x 96 px it is hidden. Under 230 x 190 px it is compact (no second lines). Whatever does not fit is left out by priority (`data-p`), never scrolled or cut. The panel is `position: absolute` inside `.table-main` with `pointer-events: none` (only the ⓘ takes clicks): the table, the drag targets and the layout tests are unaffected.

## Not done / limits
- Dead pieces: a combo piece in the graveyard or exile counts as out of reach (no recursion modelled).
- The forward simulation is the autopilot's play, not the player's.
- No "outs for the current plan" row (no plan object exists in the engine to count against).
