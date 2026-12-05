# PRICE-HIST: price history stats and graphs (TASK, 2026-12-05)

Owner's ask (2026-12-04): "Keep stats/graphs of changes in price." Decided with the owner: cheapest copy of a card, any printing (what `manapool-names.json` holds); coverage = every card in `goldfish/static/decks/*.txt` + the 5000 cards of `data/top-cards.json` (5393 names today); other cards show "no history"; no backfill; at least 365 days kept; the app shows the deck's total over time and its 7/30-day movers, folded under the deck price.

## Storage
- **Data branch `price-history`**, written only by the deploy (`tools/price-history-publish.sh`, called from the "Price history" step of `.github/workflows/pages.yml`, after the Mana Pool prices step). Pushed with the workflow's own `github.token`, so the push starts no run; nothing is ever committed to the default branch and no version number is involved. The step is `continue-on-error`: a failure never stops a deploy, the site just gets the history it already had. A deploy without prices (failed download) skips the update but still copies the branch into the published copy. The branch is created on the first run (orphan).
- The step runs on every deploy that has prices (merge deploys and the daily refresh): one entry per day, a second run the same (UTC) day replaces that day.
- The published copy gets `prices/history-meta.json` + `prices/history-0..f.json` (17 files). Not in the repository, not in start.bat copies: without them the section stays hidden (same as the prices).

## File format (`tools/price-history.js`)
- `history-meta.json`: `{v:1, shards:16, dates:[...]}`, the recorded days, oldest first. Entries are recorded days, not calendar days (a day with no deploy has no entry).
- `history-<0-f>.json`: `{v:1, cards:{name:[c0, gap, delta, gap, delta, ...]}}`. `c0` = cents on `dates[0]` (0 = not for sale); then one `(gap, delta)` pair per change (gap in recorded days since the previous change). Keys are lower-case front-face names; a card lives in shard `fnv1a(name) % 16` (the app has the same hash). The app loads only the shards its deck needs.
- Prices above $10 are kept to three significant digits (`$123.45` stored as `$123.00`), which keeps small day-to-day noise out of the file.
- Trim: newest 366 calendar days kept (today + 365 before). Size on the worst plausible synthetic year (12% of cards move up to 5% a day, 5393 cards): 791 KB in total, largest file 56 KB. A deck loads at most 16 shards.
- A short export (<10000 cards) never writes history. A date older than the newest entry is refused.

## App (`goldfish/static/app.js` "Price history", `index.html` `#priceHist`, `styles.css` `.price-hist`)
- A folded `<details>` under the Build page's deck buttons; shown once the Mana Pool deck price is known (it is painted from `paintBuyDeckPrice`). Folded line: the deck's 30-day change, else 7-day, else since-start.
- Body: today's price, an inline SVG line graph (hover titles per day), 7 / 30 day tabs with Up and Down lists (5 each, change = price x copies, plus %), and a note with how many cards are not counted.
- Total = the cards with a price both on the first day counted and today. The first day counted is the first day at least 90% of today's priced cards have a price, so a card newly added to the tracked list is left out instead of making a jump. Days a card is unlisted carry its last price forward.
- Fewer than 2 recorded days: a "Price history starts <date>" note, no graph. 7/30-day movers say when they appear until that much history exists. No history files at all: the section is hidden. A deck with none of the tracked cards says so.
- The app is dark-only (no light theme), so the "light" screenshot is the same dark page rendered with `prefers-color-scheme: light`.

## Tests
- `tests/engine/price-history.test.js` (about 1 s): encoding round trip, two days = two entries, same day twice = one, 366+ days trimmed, new/dropped cards, files with a fake export, size of a year, and the publish script against a local bare repo (only `price-history` is created, same day replaces, no-prices and no-branch cases).
- `tests/ui/price-history.ui.js` (about 20 s, needs the app on 127.0.0.1:8800): fixture history written with the tool; graph, movers, 30-day tab, "starts" note, 10-day fallback, no files, no tracked cards. All external hosts aborted, price files mocked. `SHOTS=docs/agents/price-hist-shots` saves screenshots.

## Gotchas / for MAIN
- First real run: the first deploy after merge creates the branch with one day; the app shows "starts <date>" until a second day exists (the daily 5:42 am refresh). Check the branch exists after the first deploy (`git ls-remote origin price-history`).
- The workflow was changed by one added step only (the refresh input and version-number logic are untouched). It could not be run here: only the script (against a local bare repo) and the YAML parse were tested.
- If the branch is ever deleted, history restarts from the next deploy. Nothing else depends on it.
- No change to `sw.js`: the prices/ files go through the same stale-while-revalidate path as the prices.
