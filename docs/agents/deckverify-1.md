# DECKVERIFY-1 (slice 1 of 4): hand-over notes

Branch `claude/deckverify-1`, test `tests/engine/deckverify-1.test.js` (one scene per card or group; modes: Practice, Duel both seats, Duel seated, Pod seats 0/3, seated in a Pod, two-device remote, goldfish groups). Merged with `origin/claude/deckverify-0`; the Pathway work is deckverify-0's `dualFaceLand` (colour sheet for a person, the autopilot takes the colour its hand needs, then the scarcer one).

## Needs its own task (assign these)
1. **Brimaz, King of Oreskos**: "Whenever Brimaz blocks a creature, create a 1/1 white Cat Soldier creature token with vigilance that's blocking that creature." The engine has no 'blocks' trigger kind at all; the line is marked partial/dev. Needs a block-trigger kind in the blocker step of `combat`/`resolveCombatVs` and a token that joins the block.
2. **Crew sheet**: `crewManual` (the "Crew N" menu entry) taps the weakest creatures that are enough; a person cannot choose which creatures crew. Needs a multi-pick sheet (decide kind with `multi`, total power >= N).
3. **Land from the graveyard for a person** (Ramunap Excavator, Crucible of Worlds and the other `statics.landsFromYard` cards): `landStep` moves a graveyard land into the hand for the autopilot; a seated person has no control to play one. Needs a graveyard "Play land" entry (app.js menu, versus.js hand/graveyard strip).
4. **Graveyard cast control in versus.js** (Duel/Pod seated UI): `yardCastable` now includes affordable flashback instants and sorceries and `castCard0` sets `fbCast` for a person, and app.js (Practice) offers "Cast from your graveyard"; versus.js has no graveyard-cast control, so flashback (Strike It Rich), Zul Ashur casts etc. cannot be used by a person in Duel/Pod.
5. **POD-TARGET** (already assigned by MAIN): "damage / loses life to an opponent" hits every opponent in a Pod (pinned by nl-ac.test.js:208, teach-ct57, modes309). Per-card `single`/`one` flags are on Orcish Bowmasters, Niv-Mizzet, Geralf's Messenger; every other single-target line (Lightning Bolt ...) still hits all opponents.

## Smaller gaps
- Snarls ("you may reveal ..."): a person is not asked whether to reveal.
- Mishra's Bauble: the "look at the top card" is not shown to a person (the draw at the next upkeep is right).
- Esika's Chariot's token-target sheet (`target/copy`) is checked in a seated run; `D.resolveSeats` surfaces no question raised inside `G.combat`, so it is not tested over the two-device wire.
- `decks/fastest.json` needs `node tools/fastest-kill.js` once after all slices are merged (MAIN does it).
