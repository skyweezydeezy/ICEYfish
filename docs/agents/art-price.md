# ART-PRICE (TASK, Sonnet) — default art by price

Owner ask (2026-12-06): "change default art for cards to most expensive non foil in the past 15 years"; then "if card is older use orignal art".

- **Rule** (tools/default-art.js `build`): per card name, the paper printing released in the last 15 years with the highest `prices.usd` (ties: newest, then lowest collector number). No such printing (all older, or none with a USD price) -> the ORIGINAL printing (earliest `released_at`, ties lowest number). Skipped: digital/mtgo-only, oversized, art_series/token/emblem layouts, non-English. A card with no paper printing is left out (old name lookup).
- **Table**: `goldfish/static/data/default-art.json`, `{"v":1,"built","since","n","c":{"<lowercase name>":"set/cn"}}`, one line per card. Two-faced cards under the full name and the front name. Rebuild: `node tools/default-art.js` (downloads Scryfall default_cards, ~7 s) or `--in file --today YYYY-MM-DD`.
- **Lookup** (source.js): `loadDeck` fetches the table once (lazily, only when a line has no printing; Node/offline: none, so the old name lookup runs). A name-only line asks Scryfall for `{set, collector_number}` from the table; if that printing is not found it falls back to the name lookup. `lineKey(e)` is the one place that decides a line's key. New exports: `setDefaultArt(t)`, `loadDefaultArt()`, `defaultPrinting(name)`.
- **Picked printings** are written on the line (`savePrinting`/`pinInText`, isf_biart), so they are explicit lines and win. "Default art"/"Reset art" (app.js `artToShipped`) reload the deck text: a name-only line returns to the table's printing; a line that carries a printing in the shipped deck file returns to that printing (app.js not changed).
- **Tests**: tests/engine/default-art.test.js (26 checks, 0.2 s, no network); tests/ui/default-art.ui.js (Build, Practice, Duel show the table's printing and picture).
- **Open**: data file in sw.js SHELL and a weekly rebuild workflow wait for MAIN's yes.
