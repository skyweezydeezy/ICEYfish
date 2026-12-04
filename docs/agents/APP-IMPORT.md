# APP-IMPORT: Import a deck from a link (TASK APP-IMPORT)

Branch `claude/app-import`, from `claude/visual-goldfish-calculator-1ztks5` at Version 338 (63b39bcd). Probed 2026-12-04 from a cloud container (datacenter IP).

## What each site allows (real requests; browser test = headless Chromium on a github.io-origin page)

| Site | Public data | Browser fetch from github.io | From this container (server-side) |
|---|---|---|---|
| Archidekt | `GET archidekt.com/api/decks/<id>/` JSON, no key (200 on a public deck, 404 `{"error":"Deck not found."}` otherwise) | **Blocked.** `Access-Control-Allow-Origin` is a fixed `http://localhost:3000`, not echoed | 200 |
| Moxfield | `api2.moxfield.com/v3/decks/all/<publicId>` (v2 same) | **Blocked** (no CORS header) | **403 Cloudflare** HTML (datacenter IP, no registered client). From a home PC with a browser User-Agent it may work: **not verified** |
| Mana Pool | No public deck pages or JSON found. The only deck link is `manapool.com/add-deck?deck=<base64url list>` (the one this app already makes for "Buy deck"); `manapool.com/decks/build` redirects (307) | n/a: the list is inside the link | n/a |
| TappedOut | `?fmt=txt` export | Blocked | Cloudflare challenge (403). Unverified |
| MTGGoldfish | `/deck/download/<id>` text | Blocked | Cloudflare challenge (403). Unverified |
| Deckstats | `/decks/<uid>/<id>-slug/en?export_dec=1` text | Blocked | Cloudflare challenge (403). Unverified |
| Scryfall | `api.scryfall.com/decks/<id>/export/text` sends `Access-Control-Allow-Origin: *` | Allowed (headers checked on a 404; no real public deck id found to test the body) | n/a. Not implemented: its output format, commander marking, unverified |

So: **no deck site lets the live static site read its decks.** No third-party CORS proxy is used. Only Mana Pool links work on the live site, because the list is in the link. Archidekt and Moxfield work from the local server (start.bat). If the owner wants Moxfield on the live site, the only way is a CORS proxy or a small server of our own: a question for MAIN, not shipped.

## What shipped
- **Import** button next to Clear (one word). It opens a one-line link box with Go. A deck-site link pasted in the deck box and Load deck does the same thing.
- Flow (`importDeck` in app.js): Mana Pool link, decoded in the page. Otherwise, in local mode, `/api/import?url=` on the server. Otherwise one direct fetch (Archidekt, Moxfield; it is blocked today, kept in case a site opens up). Otherwise the fallback: a message with a link to open the deck and one line on where its Export/Copy as text button is, then paste.
- Output text: `Commander` section, then `Deck` section, `qty Name (SET) cn`. Sideboard/Maybeboard left out. The deck title becomes the Save default name (and the auto-save name).
- Parsers: Archidekt (real fixture, trimmed), Moxfield v3 and v2 shape. **The Moxfield fixture is hand-written from the known API shape, not a live response** (Cloudflare blocked every real request). TappedOut/MTGGoldfish/Deckstats text exports go in the box as-is (untested live).
- `goldfish/server.py`: `/api/import?url=`. Exact-host regex allow-list for 5 sites, https upstream address built from site + id (never the caller's string), redirects to another host refused, 3 MB cap, 15 s timeout. Returns `{site, json}` or `{site, text}`, or `{error}` (400 not allowed, 502 site refused).
- No new static file; `sw.js` SHELL untouched.

## Tests
- `tests/ui/import-deck.ui.js` (23 checks, ~10 s, network stubbed, fixtures in `tests/fixtures/import/`): allowed Archidekt, blocked Moxfield fallback, Mana Pool link, deck-box paste, bad links, local-server stub (Moxfield JSON, text export, refusal), Save name.
- `tests/launch/test_launch.py` `ImportEndpointTests` (4 tests, <1 s): host allow-list (lookalike hosts, localhost, file:), built address, failures, running server returns 400 for other hosts.
- `tests/ui/decklinks.ui.js`: the Moxfield-link check now reads the message box and stubs Moxfield.
- Screenshots (2x): `docs/agents/app-import/button.png`, `imported.png`, `blocked.png`.

## Suggested What's new line
"Import a deck from a link: paste a Moxfield, Archidekt or Mana Pool link behind the new Import button (Mana Pool works anywhere; Moxfield and Archidekt need the local copy, otherwise it tells you where to copy the list)."

## Update (owner's change of scope: "Those sites provide an export button. That export button can be used, and then imported.")
The Export file is now the core; link fetching is secondary (still: Mana Pool link in the page, direct fetch where allowed, server endpoint; no proxy).
- **Import** opens a small sheet: one box (paste a deck link OR an export), **Choose file** (.txt .csv .dek .xml), **Go**, and an ⓘ that unfolds one line on where each site's Export is. A file can also be dropped on the deck box. All go through `normalizeExport` in app.js -> the clean `Commander` + `Deck` list; the deck is named from the file's own title line (Arena `Name`) or the file name.
- Cleaning: foil/etch marks (`*F*`, `*E*`), Archidekt `[Category]`, `^tag^`, `#tag` dropped; `[Maybeboard]`/Sideboard/Considering cards dropped; commander from a Commander section, `*CMDR*`, a `[Commander{top}]` category, a Tags/Category column, or (MTGO style) a 1-2 card sideboard beside a 98/99-card main deck; Mana Pool `[SET] 123` becomes `(SET) 123`.
- The blocked-link message now also points to Import ▸ Choose file.

| Format | Fixture | Basis |
|---|---|---|
| Moxfield text (MTGO style, commander in SIDEBOARD:) | moxfield-mtgo.txt | documented/recalled shape, **not a captured real export** |
| Moxfield Arena (Commander/Deck/Sideboard sections, `*F*`) | moxfield-arena.txt | documented shape, not captured |
| Moxfield CSV (Count, Name, Edition, Foil, Tags, Collector Number…) | moxfield.csv | recalled column set, not captured; parser is header-driven |
| Archidekt text (`1x Name (set) cn [Category] ^tags^`, `[Commander{top}]`) | archidekt.txt | documented shape, not captured |
| Archidekt CSV (Quantity, Name, Edition Code, Collector Number, Tags…) | archidekt.csv | recalled column set, not captured |
| Mana Pool list (`4 Name [SET] 123`) | manapool.txt | the format of their add-deck link; no commander marker, so the deck loads but asks for one. Their own export button was not reachable to check |
| MTGO .dek XML | mtgo.dek | documented shape, not captured |
No real export could be captured from this container (the sites are client-side apps behind Cloudflare/login). Please check one real export per site; the parsers are header/marker driven, so a differing column name is a one-line fix.

Tests: `tests/ui/import-deck.ui.js` now 35 checks (~15 s): each fixture via Choose file, pasted text, drop on the box, no-cards error, folded Export line. Extra screenshot: `docs/agents/app-import/sheet.png`.

## Update 3 (owner: "Importing deck links from mana pool with my affiliate code should be an exclusive feature")
- **Link import is Mana Pool only.** Removed: the Archidekt/Moxfield link fetching, `/api/import` in server.py and its Python tests (server.py and test_launch.py are back to the base). The findings table above stays as the record of why no other site's link can be read. A pasted Moxfield/Archidekt/TappedOut/MTGGoldfish/Deckstats/Scryfall link is never fetched: the message links to the deck and says to use that site's Export, then Import > Choose file or paste.
- The Import box says "Paste a Mana Pool deck link, or an export"; the ⓘ line says Mana Pool links are the one kind that import directly.
- Mana Pool ref: every outgoing Mana Pool link is made by `manaPoolBuyUrl` -> `AFFILIATE.manapool` (Buy deck, the manager's "Buy on Mana Pool", card links). New "Link" button next to Buy deck (`#copyMP`, "Copy Mana Pool link") copies that same link. A pasted link only contributes its list (the `deck=` value); its `ref` is dropped, so outgoing links carry the owner's ref only. The ref value is filled in by the deploy (MANAPOOL_REF): nothing in the repository. UI test checks a stubbed ref (`testref`: on Buy deck and Copy, once, with a pasted `&ref=someoneelse` absent) and the placeholder (no ref at all).
- Plain pasting an export into the deck box + Load deck now goes through `normalizeExport` when the text carries export markers (`[tags]`, `^tags^`, `*F*`, `SB:`, `SIDEBOARD:`, `<Cards`, CSV header); a plain list is left exactly as typed (a `// Specialty` line is kept).
- UI test now 30 checks; sheet.png/blocked.png refreshed.
