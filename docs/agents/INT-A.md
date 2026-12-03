# INT-A: integration of wave A ("every card interaction addressed")

TASK session. Branch `claude/merge-v315`, base the live branch `claude/visual-goldfish-calculator-1ztks5` at Version 314 (a8c5cea, fingerprint 89957c7f5282e370b8768bfd61915943). Not merged into the live branch; MAIN does that and adds the whatsnew entry.

## Merge order
1. `claude/probe-all` (0f8c537): clean.
2. `claude/pod-target` (259e218, PR #346): clean.
3. `claude/deckverify-1` (f70f1ff, PR #344, contains deckverify-0): 3 sim.js conflicts.
4. `claude/deckverify-2` (d071c3a): 8 sim.js conflicts.
5. `claude/deckverify-3` (38aef15): 9 sim.js conflicts + sorin.test.js.

## Conflicts and how each was resolved (by behaviour)
**One-target player effects in a Pod: POD-TARGET's seat model is kept** (`seatOf` tags 'pick' / 'opp' / none, `faceSeat`, `atSeat`, `g._podOne`, decide kind 'player' what 'face'/'draw'). Removed as redundant:
- dv0 `drain {one: true}` from "target player/opponent loses N life" (parseEffects now `seatOf`); dv0's drain case with its own player sheet.
- dv1's trailing `single` parameter on `dealToOpp`/`damageOpp` and the `single: true` flags on Orcish Bowmasters and Niv-Mizzet, the Firemind (both `any: true`, which faceSeat already handles). Bowmasters' amass is untouched.
- dv1 Geralf's Messenger `one: true` → `seat: 'pick'`.
- dv2 Hellrider `one: true` → pod-target's `seat: 'opp'` (the player it's attacking); Boggart Shenanigans → `seat: 'pick'`; dv2's own `g._podOne = !!f.one` in the damage case removed. dv2's Hobgoblin Bandit Lord rule gets `seat: 'pick'` (pod-target.test asserts it).
- dv0 Fate Unraveler's `_onlyOpp` set `one = true`, which made the damage COMBAT damage (wrong for prevention, Incinerator, etc.); now it sets `g._podOne` (one seat, still noncombat).
Kept (they are about something else): Tataru Taru's oppMayDraw sheet, Kalitas/Gisa every-opponent replacement (dv0's loop with `replOwner`; dv2's equivalent dropped), Painful Quandary, Goblin Chainwhirler.

**Pathways**: dv0/dv1 `a.dualFaceLand` kept (colour sheet with both faces for a person, the autopilot takes the colour the hand needs). dv3's `a.pathway` parse and its face block in enterWithTriggers removed; dv3's Pathway tests (Practice, seated, remote) pass against dualFaceLand.

**'Enters tapped unless you have two or more opponents'**: one tapCond, `{ kind: 'opps', min: 2 }` (dv1), counting live opponents; dv2's `opps2` and dv3's `oppCount` dropped.

**wheel()**: dv1's version (every opponent, Dark Deal's `minus`) kept; dv3's equivalent loop dropped.

**Clones**: dv1 `cloneExc` (Phantasmal Image, Flesh Duplicate, Progenitor Mimic) and `cloneEnch` (Copy Artifact) and dv2 `cloneExcept` {types, kw} (Mockingbird, Glasspool Mimic) are applied together on the copied card.

**Bounce lands**: the sheet is dv2's `what: 'bounceLand'` (its own text in decide.js); dv0's `'bounce'` dropped.

**Mana units**: dv3's Urza tron, Crystal Vein and Incubation Druid units come first, then dv2's `oneColor` (Sanctum Weaver) loop. Tap hooks keep both dv2 Pristine Talisman and dv3 depletion counters (Hickory Woodlot). Draw: dv3's Armorcraft Judge count runs before pod-target's target-player draw sheet. attackToken: dv3's counter-count version, with HEAD's `f.tok.tapped !== false`.

## Bugs found and fixed during integration
- **Massacre Wurm / Meathook Massacre in a Pod** (`oppDies`): the triggers fired only for the dying creature controller's focus opponent, and "that player" then meant the trigger owner's focus opponent (dv3's pod test: only one seat lost 2). Now every other player's `oppDies` triggers fire, with "that player" = the controller of the creature that died.
- **Temple of the False God** (from dv0's `actMinLands`, failed on deckverify-1 alone too): engine right (no mana below five lands); `mana-sources.test.js` gives it a fourth Swamp in EXTRA.

## Assertions changed
- `deckverify-0.test.js:345` Simic Growth Chamber: sheet `what === 'bounce'` → `'bounceLand'` (same check, unified sheet kind).
- `sorin.test.js`, `graveyard.test.js`, `confidant-shehulk.test.js` land filters: `!c.a.pathway` → `!c.a.dualFaceLand` (the Pathway property under the kept implementation; same intent: skip one-face lands).
- `t097.test.js` "Survivors' Encampment alone makes no mana" → "makes only {C}" (Oracle: `{T}: Add {C}`; the engine now reads it; stricter: exactly one colourless unit).
- `mana-sources.test.js` EXTRA: Temple of the False God gets one more Swamp (fixture, not the check).
- `replay-snapshots.test.js` (from dv3, kept): skips a seed whose winner won on the opponent's turn (no recorded turn to compare).

## Results
- Per-merge checks (each branch's tests + oracle-probe builtin-decks sweep0 decisions modes309 nl-ac teach-ct57): green after each merge.
- Full engine suite: 495/498; the 3 failures were mana-sources and t097 (fixed above, re-run green) and fastest-duel (stored wins, fixed by the regeneration).
- every-default-sweep: bad 0 (10424 questions).
- Fingerprint (--olog): 75188ae0b60cef44741be442c2c3ae30 (was 89957c7f; branches: pod-target 755fbd3b, dv1+dv0 950fa8c8, dv2 fad09c6c, dv3 d787903d).
- fastest.json: NOT fully regenerated (the user, 2026-12-03: "lets not do full rerun until i specifically state that... only make sure that every deck has run that test at least once"). Only the 3 decks whose stored wins no longer replayed were re-run (`--only=`): soul-brokers, the-shoal-must-go-on, void-tax. All 64 decks have an entry; fastest-duel 10/10.
- UI (alone, --jobs 1): versus, versus-end, versus-step12, abilities, land-abilities, cardview, card-feedback, settings-close, priority, card-effects, card-effects-suite, top-play all ok. decisions.ui: the 3 known pre-existing failures (turn-step bar). versus-fit: 'iPhone Pod: every card ... inside the screen' failed once (card widths 14px/28px), passed on the re-run; passed on base in one run: intermittent, depends on the live Pod board at the moment of the check.

## Still open (from the slice notes, not done here)
Brimaz block trigger; crew sheet; land from graveyard and graveyard cast for a seated person in versus.js; Snarl reveal; Mishra's Bauble look; Aura target Cancel; Introduction to Annihilation own permanents; Gigantoplasm X ability.
