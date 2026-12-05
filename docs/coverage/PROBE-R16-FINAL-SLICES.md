# Probe round 16 (INT-R16)

Run with `node tools/engine/probe-slices.js --before DIR --after DIR --md FILE` (DIRs hold the four shard `.jsonl` files of `oracle-probe.js --all-cards`).

| | before (V375) | after (merge-r16) |
|---|---|---|
| cards | 7427 | 7877 |
| open lines | 5061 | 5410 |
| cards with an open line | 3746 | 4037 |
| open lines by verdict | COND 8, IGNORED 585, NOOP 148, PARTIAL 317, PLAY-PERMISSION 3, PROBE-LIMIT 762, SILENT 151, WAIT 3087 | COND 10, IGNORED 716, NOOP 163, PARTIAL 379, PLAY-PERMISSION 3, PROBE-LIMIT 776, SILENT 186, WAIT 3177 |
| EXECUTED lines | EXECUTED 2573, EXECUTED(scene) 873 | EXECUTED 2695, EXECUTED(scene) 920 |

"Open" = SILENT, NOOP, IGNORED, PARTIAL, UNREAD, PROBE-LIMIT, WAIT, COND, ERROR, HANG, PLAY-PERMISSION. An area is matched by keywords on the card type and the Oracle line, so one line can sit in several areas.

## Slices (actionable verdicts first: SILENT, NOOP, ERROR, HANG, PLAY-PERMISSION; then PARTIAL / IGNORED / PROBE-LIMIT / WAIT counts)

### battles

8 open lines on 6 cards: IGNORED 2, WAIT 6


### Pod reach/removal

743 open lines on 686 cards: IGNORED 42, NOOP 2, PARTIAL 41, PROBE-LIMIT 55, SILENT 26, WAIT 577

- SILENT Season of Loss: {P} — Each player sacrifices a creature of their choice.
- SILENT Season of Loss: {P}{P}{P} — Each opponent loses X life, where X is the number of creature cards in your graveyard.
- SILENT Druid of Purification: When ~ enters, starting with you, each player may choose an artifact or enchantment you don't control. Destroy
- SILENT Vulcan Mind-Meld: Target opponent looks at the top card of your library, then exiles it face down. You look at the top two cards
- SILENT Bringer of the Last Gift: When ~ enters, if you cast it, each player sacrifices all other creatures they control. Then each player retur
- NOOP Sharpshooter Elf: When ~ enters, it deals damage equal to its power to target creature with flying an opponent controls.
- SILENT Surgehacker Mech: When ~ enters, it deals damage equal to twice the number of Vehicles you control to target creature or planesw
- SILENT Crafty Cutpurse: When ~ enters, each token that would be created under an opponent's control this turn is created under your co
- SILENT Common Goal: One or two target creatures you control each deal damage equal to their power to target creature an opponent c
- SILENT Zero, Incorporeal Sensate: When ~ enters, look at target opponent's hand. You may exile a nonland card from it. For as long as that card 
- SILENT Assimilate the Wounded: For each opponent, assimilate up to one target creature card from that player's graveyard that was put there f
- SILENT Kang, Suspicious Captain: When ~ enters, choose target creature an opponent controls. ~ and that creature are goaded for as long as you 
- SILENT Myrkul's Edict: 1—9 | Choose an opponent. That player sacrifices a creature of their choice.
- SILENT Myrkul's Edict: 10—19 | Each opponent sacrifices a creature of their choice.
- SILENT Myrkul's Edict: 20 | Each opponent sacrifices a creature with the greatest power among creatures that player controls.
- SILENT Gyruda, Doom of Depths: When ~ enters, each player mills four cards. Put a creature card with an even mana value from among the milled
- SILENT High Perfect Morcant: Whenever ~ or another Elf you control enters, each opponent blights 1.
- SILENT Hope-Ender Coatl: When you cast ~, counter target spell an opponent controls unless they pay {1}.
- NOOP Knollspine Dragon: When ~ enters, you may discard your hand and draw cards equal to the damage dealt to target opponent this turn
- SILENT Stalking Leonin: When ~ enters, secretly choose an opponent.
- SILENT Rootweaver Druid: When ~ enters, each opponent may search their library for up to three basic land cards. They each put one of t
- SILENT Crabomination: When ~ enters, target opponent exiles the top card of their library, a card at random from their graveyard, an
- SILENT Animal Magnetism: Reveal the top five cards of your library. An opponent chooses a creature card from among them. Put that card 
- SILENT Worf, Intelligence Contractor: When ~ enters, for each opponent, gain control of up to one target creature that player controls with mana val
- SILENT The Borg Queen: Whenever ~ enters or attacks, target opponent exiles cards from the top of their library until they exile a cr

### stack

399 open lines on 376 cards: IGNORED 19, NOOP 2, PARTIAL 13, PROBE-LIMIT 15, SILENT 4, WAIT 346

- SILENT Skyfire Phoenix: When you cast your commander, return ~ from your graveyard to the battlefield.
- NOOP Storm King's Thunder: When you next cast an instant or sorcery spell this turn, copy that spell X times. You may choose new targets 
- SILENT Wyll's Reversal: 1—14 | You may choose new targets for that spell or ability.
- SILENT Wyll's Reversal: 15+ | You may choose new targets for that spell or ability. Then copy it. You may choose new targets for the c
- SILENT Hope-Ender Coatl: When you cast ~, counter target spell an opponent controls unless they pay {1}.
- NOOP Increasing Vengeance: Copy target instant or sorcery spell you control. If ~ was cast from a graveyard, copy that spell twice instea

### permissions

134 open lines on 131 cards: IGNORED 15, NOOP 1, PARTIAL 6, PROBE-LIMIT 15, SILENT 2, WAIT 95

- NOOP Release to the Wind: Exile target nonland permanent. For as long as that card remains exiled, its owner may cast it without paying 
- SILENT Gale's Redirection: 1—14 | You may cast the exiled card for as long as it remains exiled, and you may spend mana as though it were
- SILENT Gale's Redirection: 15+ | You may cast the exiled card without paying its mana cost for as long as it remains exiled.

### costs

262 open lines on 244 cards: IGNORED 46, NOOP 3, PARTIAL 51, PROBE-LIMIT 90, SILENT 4, WAIT 68

- SILENT Drag to the Roots: Delirium — ~ costs {2} less to cast as long as there are four or more card types among cards in your graveyard
- NOOP Trading Post: {1}, {T}, Sacrifice a creature: Return target artifact card from your graveyard to your hand.
- SILENT Bespoke Battlewagon: {T}, Pay {E}{E}: Tap target creature.
- SILENT Bespoke Battlewagon: {T}, Pay {E}{E}{E}: Draw a card.
- NOOP Aang, Swift Savior // Aang and La, Ocean's Fury: Waterbend {8}: Transform ~.
- NOOP Windswept Heath: {T}, Pay 1 life, Sacrifice ~: Search your library for a Forest or Plains card, put it onto the battlefield, th
- SILENT Own the Day: Battlefront — ~ costs {1} less to cast for each opponent you attacked this turn.

### copy

203 open lines on 195 cards: IGNORED 23, NOOP 5, PARTIAL 11, PROBE-LIMIT 32, SILENT 3, WAIT 129

- NOOP Storm King's Thunder: When you next cast an instant or sorcery spell this turn, copy that spell X times. You may choose new targets 
- SILENT Wyll's Reversal: 15+ | You may choose new targets for that spell or ability. Then copy it. You may choose new targets for the c
- SILENT Infinite Diversity: Federation — Exile target instant or sorcery card from your graveyard. Copy that card X times, where X is the 
- NOOP Double Major: Copy target creature spell you control, except it isn't legendary if the spell is legendary.
- SILENT Season of Weaving: {P}{P} — Choose an artifact or creature you control. Create a token that's a copy of it.
- NOOP Anikthea, Hand of Erebos: Whenever ~ enters or attacks, exile up to one target non-Aura enchantment card from your graveyard. Create a t
- NOOP Mimic Vat: {3}, {T}: Create a token that's a copy of a card exiled with ~. It gains haste. Exile it at the beginning of t
- NOOP Increasing Vengeance: Copy target instant or sorcery spell you control. If ~ was cast from a graveyard, copy that spell twice instea

### counters/energy

914 open lines on 797 cards: IGNORED 117, NOOP 30, PARTIAL 93, PROBE-LIMIT 91, SILENT 13, WAIT 570

- NOOP Guardian of Faith: When ~ enters, any number of other target creatures you control phase out.
- NOOP Honored Dreyleader: When ~ enters, put a +1/+1 counter on it for each other Squirrel and/or Food you control.
- NOOP Centaur Vinecrasher: ~ enters with a number of +1/+1 counters on it equal to the number of land cards in all graveyards.
- SILENT Chronomantic Escape: Until your next turn, creatures can't attack you. Exile ~ with three time counters on it.
- NOOP Undying Malice: Until end of turn, target creature gains "When ~ dies, return it to the battlefield tapped under its owner's c
- NOOP Patron of the Valiant: When ~ enters, put a +1/+1 counter on each creature you control with a +1/+1 counter on it.
- NOOP Ruins of Oran-Rief: {T}: Put a +1/+1 counter on target colorless creature that entered this turn.
- SILENT Lux Cannon: {T}, Remove three charge counters from ~: Destroy target permanent.
- NOOP Essence Flux: Exile target creature you control, then return that card to the battlefield under its owner's control. If it's
- NOOP Warp Core: {1}, {T}: Put two charge counters on target Spacecraft. Activate only as a sorcery.
- NOOP Jefferies Tube: {2}, {T}: Put two charge counters on target artifact.
- NOOP Cryogenic Stasis: Tap target creature and put a stun counter on it.
- NOOP Éomer, King of Rohan: ~ enters with a +1/+1 counter on it for each other Human you control.
- SILENT Idyllic Grange: When ~ enters untapped, put a +1/+1 counter on target creature you control.
- NOOP Marath, Will of the Wild: ~ enters with a number of +1/+1 counters on it equal to the amount of mana spent to cast it.
- NOOP Deepglow Skate: When ~ enters, double the number of each kind of counter on any number of target permanents.
- NOOP Sweet-Gum Recluse: When ~ enters, put three +1/+1 counters on each of any number of target creatures that entered this turn.
- NOOP Drillworks Mole: {2}, {T}: Put a +1/+1 counter on ~ and a +1/+1 counter on up to one target commander creature you control.
- SILENT Banefire: If X is 5 or more, ~ can't be countered and the damage can't be prevented.
- NOOP Satsuki, the Living Lore: {T}: Put a lore counter on each Saga you control. Activate only as a sorcery.
- NOOP Level Up: When ~ enters, put a +1/+1 counter on enchanted creature.
- NOOP Hidden Hideout: {2}, {T}: Target creature you control with a counter on it gains lifelink until end of turn.
- NOOP Dawn of a New Age: ~ enters with a hope counter on it for each creature you control.
- SILENT Overmaster: The next instant or sorcery spell you cast this turn can't be countered.
- NOOP Feign Death: Until end of turn, target creature gains "When ~ dies, return it to the battlefield tapped under its owner's c

### damage

722 open lines on 681 cards: IGNORED 93, NOOP 7, PARTIAL 65, PROBE-LIMIT 53, SILENT 14, WAIT 490

- SILENT Ultimate Magic: Holy: Permanents you control gain indestructible until end of turn. If ~ was cast from exile, prevent all damage tha
- SILENT Unholy Heat: Delirium — ~ deals 6 damage instead if there are four or more card types among cards in your graveyard.
- SILENT Thunderwave: 1—9 | ~ deals 3 damage to each creature.
- SILENT Thunderwave: 10—19 | You may choose a creature. ~ deals 3 damage to each creature not chosen this way.
- SILENT Thunderwave: 20 | ~ deals 6 damage to each creature your opponents control.
- NOOP Sharpshooter Elf: When ~ enters, it deals damage equal to its power to target creature with flying an opponent controls.
- SILENT Voracious Hydra: When ~ enters, ~ fights target creature you don't control.
- SILENT Surgehacker Mech: When ~ enters, it deals damage equal to twice the number of Vehicles you control to target creature or planesw
- NOOP Kogla and Yidaro: When ~ enters, It gains trample and haste until end of turn.
- SILENT Common Goal: One or two target creatures you control each deal damage equal to their power to target creature an opponent c
- NOOP Hidden Hideout: {2}, {T}: Target creature you control with a counter on it gains lifelink until end of turn.
- NOOP Consuming Corruption: ~ deals X damage to target creature or planeswalker and you gain X life, where X is the number of Swamps you c
- SILENT Galvanic Blast: Metalcraft — ~ deals 4 damage instead if you control three or more artifacts.
- SILENT Galadhrim Ambush: Prevent all combat damage that would be dealt this turn by non-Elf creatures.
- NOOP Sokrates, Athenian Teacher: Sokratic Dialogue — {T}: Until end of turn, target creature gains "If ~ would deal combat damage to a player, 
- SILENT Season of Gathering: {P} — Put a +1/+1 counter on a creature you control. It gains vigilance and trample until end of turn.
- SILENT Lens Flare: ~ deals 5 damage to target attacking or blocking creature.
- SILENT Smell Fear: Target creature you control fights up to one target creature you don't control.
- SILENT Horrific Assault: Target creature you control deals damage equal to its power to target creature or planeswalker you don't contr
- NOOP Goblin War Strike: ~ deals damage to target player or planeswalker equal to the number of Goblins you control.
- NOOP Poison Dart Frog: {2}: ~ gains deathtouch until end of turn.

### Classes/level up

71 open lines on 20 cards: PROBE-LIMIT 30, SILENT 2, WAIT 39

- SILENT Artist's Talent: {2}{R}: Level 3
- SILENT Cool but Rude: {1}{R}: Level 3

