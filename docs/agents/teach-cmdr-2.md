# Teach commanders, slice 2 (TASK session teach-cmdr-2)

**Branch:** `claude/teach-cmdr-2` (draft PR #281). **Brief:** `docs/teach/BRIEF-commanders.md` on `claude/teach-cmdr-list`. **Slice:** lines 51-100 of `docs/teach/commanders-2026-11-30.txt` (Erinis, Gloom Stalker ... Ketramose, the New Dawn). The assignment text said "Codie ... Halana"; those names are lines 37-70, so the numbers were followed and MAIN was told. Test: `tests/engine/teach-cmdr-2.test.js` (100 checks). All my engine code is in one block of `goldfish/static/sim.js` (search `Teach commanders, slice 2`) plus `tc2*` cases, helpers and small hooks (grep `tc2`).

## Library (done)
All 50 cards exist in the set data with the requested printing. `node tools/teach-cards.js docs/teach/commanders-2026-11-30.txt 51 100` files exact printings (it borrows fetch-sets.js's functions and ends with the same rebuild); then `node tools/build-fuzzy-index.js` and `node tools/engine/t145-known.js`. `fetch-sets --report` also refreshes stale `cov` blocks in many set files: on a merge conflict take live's files and regenerate.

## Fully understood (every line ok or neutral)
Batch 1: Flubs, Katara, Halana, Jan Jansen, Jaws, Jeska, Gorma, Hazezon, Kess. Batch 2: Extus, Kalamax, Ketramose, Hashaton, Inalla, Kethis. Batch 3: Ezio, Gale, Grenzo, Grolnok, Evelyn, Haldan. All other cards of the slice were already ok.

## Left, with the exact reason
- **Falco Spara, Pactweaver:** "You may cast spells from the top of your library by removing a counter from a creature you control in addition to paying their other costs." Needs the top-of-library cast path (`topCastable`/`playTop`, "look at the top card any time") to take an additional cost "remove a counter (any kind) from a creature you control" and a choice of which counter for a person. Not built.
- **Jeleva, Nephalia's Scourge:** ETB "each player exiles the top X cards of their library, where X is the mana spent to cast Jeleva" (`inst.paidMana` exists; the exiled cards must be remembered as "exiled with Jeleva": suggest `inst.exWith = jelevaPerm.iid`), and on attack "you may cast an instant or sorcery spell from among cards exiled with Jeleva without paying its mana cost" (`grantPlay(..., {free: true})` and an attack trigger; the card must go back if unused). Not built.

## Gotchas
- `tableHas(g, 'flag')` reads `g.U`, filled by `know(g, card)`; a flag set on `a.` is picked up automatically. A line that matches only on a battlefield loop is skipped when no permanent is there: the command-zone Eminence of Inalla has its own loop in `fireEnterWatchers`.
- `matchesFilter(card, 'creature')` is true for any card: check `card.a.isCreature` in the effect instead of using a trigger `filter: 'creature'` on a discard trigger.
- `fire(g, t, q, ev, subject)`: the discard hook passes the discarded card as `subject` only when the trigger has `tc2Subj`.
- Cards played from exile (Grolnok, Evelyn, Haldan) use `grantPlay(until 'turn')` each turn from `tc2ExilePerm` (called in `landStep0` and `castPhaseInner`); the card keeps `exCtr` ('croak', 'collection', 'fetch'). Nothing in the engine puts `exCtr: 'fetch'` on a card (that is Pako, Arcane Retriever, not in the database), so Haldan's permission is built but has no source yet.
- Ketramose: `tc2ExileCheck` compares zones once per stack pass; a card that enters the graveyard and is exiled inside one pass is not seen.
- Katara: her first line (experience counter when you cast a spell during an opponent's turn) stays neutral as before; the second line reads `g.experience`.

## Exact next action
A fresh session (Sonnet, medium) takes Falco Spara and Jeleva from this note on `claude/teach-cmdr-2`, one test each in `teach-cmdr-2.test.js` that fails before the change, then the standard checks (`node tests/run.js t145 mana-sources builtin-decks teach`, every-default sweep bad 1, fingerprint `cb7483321658846e7547a42600693915` on live 1adbe7e), regenerate the set data, push, report to MAIN.
