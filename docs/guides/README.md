# Play guides and plans

The owner's instruction was *"update ai logic to play decks according to strategies introduced in play guides that ship with the decks"*. After the first A/B numbers (a guide-wide rule set cost Duel wins) the owner decided (2026-12-03): **"Scrap the guide rule and only add rules that hold combo pieces in hand until needed."** That is all a plan does.

- `<stem>.md`: the guide's text exported from the owner's Drive Doc, with the Doc id and `modifiedTime` on top (`stem` = `goldfish/static/decks/<stem>.txt`). `EXPORT.md`: decks without a guide, guides without a deck. Re-export when a Doc is newer than its header.
- `PLANS.md`: per deck, the pieces held, the exceptions, and the A/B numbers.
- `goldfish/static/data/plans/<stem>.json`: the plan, one file per deck.

## The rule

A **combo piece** is a card of one of the deck's combos (the guide's win-condition lines, plus the engine's own snapshot `deckCombos` that the guide does not list). While a piece is in hand the autopilot does not cast it, unless

1. **the combo can be finished this turn**: in one of its combos every other slot is on the battlefield, or is in hand / the command zone and payable with this piece out of the mana available now;
2. **casting it keeps the player alive**: facing lethal damage next turn a creature piece can chump-block (a Walking Ballista also pings: the existing `ballistaSaves`);
3. **there is infinite mana already**.

Pieces that **make mana** (rocks, dorks, mana lands; they are part of "the combo" but must be cast on curve) are listed in `free` and never held. A commander is never "in hand", so it is not held; a commander in the command zone counts as available for the other pieces' rule 1.

## The file

```json
{ "deck": "blood-bank", "guide": "docs/guides/blood-bank.md", "guideModified": "...",
  "combos": [ { "slots": [["Exquisite Blood", "Bloodthirsty Conqueror"], ["Vito, Thorn of the Dusk Rose"]], "source": "guide", "why": "the guide line" } ],
  "free":   [ { "cards": ["Sol Ring"], "why": "makes mana: ..." } ] }
```

A combo is a list of **slots**; a slot is a list of alternative cards ("A or B"): `[["A","B"],["C"]]` means (A or B) + C. Cards are named as in the deck list. `source` is `guide` or `engine`. `node tests/run.js guide-plans` checks every plan against its deck.

Decks with no combo get no file (and plan-free decks play exactly as before); the standard Duel opponent of the fastest-win replay (`second-draw`) and its fallback (`dead-ringers`) have no plan on purpose, so the fixed opponent does not move.

## Where it is read

The plan rides in the seat's policy as `policy.plan` (the seat policy already reaches every mode): `holdForCombo` in `sim.js` calls `planHold`. App: `app.js` fetches `data/plans/<stem>.json` with a built-in deck (404 = none; nothing to add to `sw.js` SHELL) and adds it only while the loaded deck is an unchanged built-in (`withPlan`, `A.seatPolicy()`, `A.withPlan`); `versus.js` and `remote.js` pass each seat's own plan. Node: `tools/lib/fastest.js` `loadDecks()` adds it to the deck's policy (`ISF_NO_PLAN=1` leaves it out). A seated person's DEFAULT goes through the same code, so `every-default-sweep` stays at bad 0 (also `GUIDE_PLANS=1`).

## Writing or updating a plan

```
node tools/draft-hold-plans.js --only=<stem>            # prints guide/engine combo counts; add --write to write the file
node tests/run.js guide-plans
node tools/plan-ab.js <stem> --games=2000 --duels=300   # baseline vs plan: goldfish kill turns and Duel wins vs second-draw, same seeds
```

`draft-hold-plans.js` reads every "A + B (+ C)" bullet of the guide whose parts name cards of the deck; combos a guide states in prose go in its `MANUAL` table. Read the draft: a slot that lists a whole package ("any of these 12 creatures") holds all of them. If a hold costs more than 3 points of Duel wins, keep it (the owner wants the holds) and report it with the numbers.
