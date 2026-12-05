# Precons wave 1: teach briefs (PRE-W1)

Owner (Schuyler, 2026-12-05): add every official Commander precon as a built-in deck, labelled B2, fewest cards to teach first; wave 1 approved 15:48Z.
Commander's intent: ICEYfish plays every card interaction by the official rules and grows into a peer of Moxfield, Archidekt and EDHREC.
Mission: three Sonnet/medium Teach sessions, starting from live (Version 381+), teach the 29 cards below (every line ok in every mode, the usual card matrix and matrix-check --strict 0 warnings) so the first 10 precons in docs/teach/precon-queue.md can become built-in decks.
After all three merge, the precon thread (branch claude/project-thread-fcz3e8, PR #444) re-probes the 10 decks, runs verify-brackets on each and adds them to goldfish/static/decks.
Gap lines: tools/engine/card-verdicts.js on 2026-12-05. Bruna, the Fading Light probes ok. Start each test file with node tools/new-card-test.js.

## PRE-W1A: counters, death and draw triggers, equipment (10 cards)

Files owned: its own test file tests/engine/pre-w1a.test.js and its own parse/fx blocks in goldfish/static/sim.js (add list push lines inside its own block; no edits to shared hot spots).

## Angelic Sleuth [gap]
  IGNORED: Whenever another permanent you control leaves the battlefield, if it had counters on it, investigate.

## Sage of Fables [gap]
  IGNORED: Each other Wizard creature you control enters with an additional +1/+1 counter on it.
  PARTIAL: {2}, Remove a +1/+1 counter from a creature you control: Draw a card.

## Tributary Instructor [gap]
  IGNORED: Whenever a creature you control with a +1/+1 counter on it dies, draw a card.

## Omarthis, Ghostfire Initiate [gap]
  IGNORED: When ~ dies, manifest a number of cards from the top of your library equal to the number of counters on it.

## Investigator's Journal [gap]
  IGNORED: ~ enters with a number of suspect counters on it equal to the greatest number of creatures a player controls.
  PARTIAL: {2}, {T}, Remove a suspect counter from ~: Draw a card.

## Clan Crafter [gap]
  PARTIAL: Commander creatures you own have "{2}, Sacrifice an artifact: Put a +1/+1 counter on ~ and draw a card."

## Tamiyo's Logbook [gap]
  PARTIAL: {5}{U}, {T}: Draw a card. This ability costs {1} less to activate for each other artifact you control.

## Heirloom Blade [gap]
  PARTIAL: Whenever equipped creature dies, you may reveal cards from the top of your library until you reveal a creature card that shares a creature t

## Arden Angel [gap]
  IGNORED: At the beginning of your upkeep, if ~ is in your graveyard, roll a four-sided die. If the result is 1, return ~ from your graveyard to the b

## Breathkeeper Seraph [gap]
  IGNORED: As long as ~ is paired with another creature, each of those creatures has "When ~ dies, you may return it to the battlefield under its owner

## PRE-W1B: statics, commander-linked effects, enchantment and saga triggers, combat pumps (9 cards)

Files owned: its own test file tests/engine/pre-w1b.test.js and its own parse/fx blocks in goldfish/static/sim.js (add list push lines inside its own block; no edits to shared hot spots).

## Angelic Field Marshal [gap]
  PARTIAL: Lieutenant — As long as you control your commander, ~ gets +2/+2 and creatures you control have vigilance.

## Cacophony Unleashed [gap]
  SILENT: When ~ enters, if you cast it, destroy all nonenchantment creatures.
  IGNORED: Whenever ~ or another enchantment you control enters, until end of turn, ~ becomes a legendary 6/6 Nightmare God creature with menace and de

## Narci, Fable Singer [gap]
  IGNORED: Whenever you sacrifice an enchantment, draw a card.
  IGNORED: Whenever the final chapter ability of a Saga you control resolves, each opponent loses X life and you gain X life, where X is that Saga's ma

## Graaz, Unstoppable Juggernaut [gap]
  IGNORED: Other creatures you control have base power and toughness 5/3 and are Juggernauts in addition to their other creature types.

## Tangleweave Armor [gap]
  IGNORED: Equipped creature gets +X/+X, where X is the greatest mana value among your commanders.

## Archivist of Gondor [gap]
  IGNORED: When your commander deals combat damage to a player, if there is no monarch, you become the monarch.
  WAIT: At the beginning of the monarch's end step, that player draws a card.

## Surrak, the Hunt Caller [gap]
  IGNORED: Formidable — At the beginning of combat on your turn, if creatures you control have total power 8 or greater, target creature you control ga

## Rhonas the Indomitable [gap]
  PARTIAL: {2}{G}: Another target creature gets +2/+0 and gains trample until end of turn.

## Warmonger Hellkite [gap]
  PARTIAL: {1}{R}: Attacking creatures get +1/+0 until end of turn.

## PRE-W1C: spells, lands, graveyard abilities, copies, meld (10 cards)

Files owned: its own test file tests/engine/pre-w1c.test.js and its own parse/fx blocks in goldfish/static/sim.js (add list push lines inside its own block; no edits to shared hot spots).

## Wandering Fumarole [gap]
  IGNORED: {2}{U}{R}: Until end of turn, ~ becomes a 1/4 blue and red Elemental creature with "{0}: Switch ~'s power and toughness until end of turn." 

## Bygone Marvels [gap]
  IGNORED: Descend 8 — When you cast ~, if there are eight or more permanent cards in your graveyard, copy ~ twice. You may choose new targets for the 

## Ghired's Belligerence [gap]
  IGNORED: ~ deals X damage divided as you choose among any number of target creatures. Whenever a creature dealt damage this way dies this turn, popul

## Soul Foundry [gap]
  IGNORED: Imprint — When ~ enters, you may exile a creature card from your hand.
  IGNORED: {X}, {T}: Create a token that's a copy of the exiled card. X is the mana value of that card.

## Soul of Zendikar [gap]
  PROBE-LIMIT: {3}{G}{G}: Create a 3/3 green Beast creature token.
  PARTIAL: {3}{G}{G}, Exile ~ from your graveyard: Create a 3/3 green Beast creature token.

## Lost to Legend [gap]
  IGNORED: Put target nonland historic permanent into its owner's library fourth from the top.

## Desecrate Reality [gap]
  IGNORED: Adamant — If at least three colorless mana was spent to cast ~, return a permanent card with an odd mana value from your graveyard to the ba

## Soul of New Phyrexia [gap]
  NOOP: {5}: Permanents you control gain indestructible until end of turn.
  SILENT: {5}, Exile ~ from your graveyard: Permanents you control gain indestructible until end of turn.

## Misleading Signpost [gap]
  SILENT: When ~ enters during the declare attackers step, you may reselect which player or permanent target attacking creature is attacking.

## Gisela, the Broken Blade [unmeasured]
  WAIT: At the beginning of your end step, if you both own and control ~ and a creature named Bruna, the Fading Light, exile them, then meld them in
