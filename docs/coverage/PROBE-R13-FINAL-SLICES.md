# Probe round 13 final (INT-R13)

Run with `node tools/engine/probe-slices.js --before DIR --after DIR --md FILE` (DIRs hold the four shard `.jsonl` files of `oracle-probe.js --all-cards`).

| | before (v347 engine + R13-01 probe) | after (round-13 final) |
|---|---|---|
| cards | 7393 | 7393 |
| open lines | 5228 | 5205 |
| cards with an open line | 3882 | 3861 |
| open lines by verdict | COND 8, IGNORED 586, NOOP 266, PARTIAL 336, PLAY-PERMISSION 3, PROBE-LIMIT 751, SILENT 209, WAIT 3069 | COND 8, IGNORED 585, NOOP 266, PARTIAL 336, PLAY-PERMISSION 3, PROBE-LIMIT 752, SILENT 186, WAIT 3069 |
| EXECUTED lines | EXECUTED 2482, EXECUTED(scene) 762 | EXECUTED 2502, EXECUTED(scene) 765 |

"Open" = SILENT, NOOP, IGNORED, PARTIAL, UNREAD, PROBE-LIMIT, WAIT, COND, ERROR, HANG, PLAY-PERMISSION. An area is matched by keywords on the card type and the Oracle line, so one line can sit in several areas.

## Slices (actionable verdicts first: SILENT, NOOP, ERROR, HANG, PLAY-PERMISSION; then PARTIAL / IGNORED / PROBE-LIMIT / WAIT counts)

### battles

4 open lines on 4 cards: IGNORED 2, WAIT 2


### Pod reach/removal

352 open lines on 331 cards: IGNORED 34, PARTIAL 23, PROBE-LIMIT 28, SILENT 14, WAIT 253

- SILENT Bringer of the Last Gift: When ~ enters, if you cast it, each player sacrifices all other creatures they control. Then each player retur
- SILENT Oversimplify: Exile all creatures. Each player creates a 0/0 green and blue Fractal creature token and puts a number of +1/+
- SILENT Spectacular Showdown: Put a double strike counter on target creature, then goad each creature that had a double strike counter put o
- SILENT Druid of Purification: When ~ enters, starting with you, each player may choose an artifact or enchantment you don't control. Destroy
- SILENT Inevitable Betrayal: Search target opponent's library for a creature card and put that card onto the battlefield under your control
- SILENT Tourach's Canticle: Target opponent reveals their hand. You choose a card from it. That player discards that card, then discards a
- SILENT Lobelia, Defender of Bag End: When ~ enters, look at the top card of each opponent's library and exile those cards face down.
- SILENT Stalking Leonin: When ~ enters, secretly choose an opponent.
- SILENT Rootweaver Druid: When ~ enters, each opponent may search their library for up to three basic land cards. They each put one of t
- SILENT Cataclysmic Gearhulk: When ~ enters, each player chooses an artifact, a creature, an enchantment, and a planeswalker from among the 
- SILENT Surgehacker Mech: When ~ enters, it deals damage equal to twice the number of Vehicles you control to target creature or planesw
- SILENT Crabomination: When ~ enters, target opponent exiles the top card of their library, a card at random from their graveyard, an
- SILENT Animal Magnetism: Reveal the top five cards of your library. An opponent chooses a creature card from among them. Put that card 
- SILENT Crafty Cutpurse: When ~ enters, each token that would be created under an opponent's control this turn is created under your co

### stack

166 open lines on 156 cards: IGNORED 15, PARTIAL 5, WAIT 146


### permissions

41 open lines on 41 cards: IGNORED 10, PARTIAL 2, PROBE-LIMIT 6, WAIT 23


### costs

128 open lines on 120 cards: IGNORED 38, PARTIAL 31, PROBE-LIMIT 32, WAIT 27


### copy

60 open lines on 58 cards: IGNORED 15, NOOP 2, PARTIAL 3, PROBE-LIMIT 2, WAIT 38

- NOOP Clone Legion: For each creature target player controls, create a token that's a copy of that creature.
- NOOP Garth One-Eye: {T}: Choose a card name that hasn't been chosen from among Disenchant, Braingeyser, Terror, Shivan Dragon, Reg

### counters/energy

336 open lines on 299 cards: IGNORED 79, NOOP 11, PARTIAL 45, PROBE-LIMIT 27, SILENT 7, WAIT 167

- SILENT Lux Cannon: {T}, Remove three charge counters from ~: Destroy target permanent.
- NOOP Hidden Hideout: {2}, {T}: Target creature you control with a counter on it gains lifelink until end of turn.
- SILENT Overmaster: The next instant or sorcery spell you cast this turn can't be countered.
- NOOP Marath, Will of the Wild: ~ enters with a number of +1/+1 counters on it equal to the amount of mana spent to cast it.
- NOOP Sweet-Gum Recluse: When ~ enters, put three +1/+1 counters on each of any number of target creatures that entered this turn.
- NOOP Drillworks Mole: {2}, {T}: Put a +1/+1 counter on ~ and a +1/+1 counter on up to one target commander creature you control.
- NOOP Animal Sanctuary: {2}, {T}: Put a +1/+1 counter on target Bird, Cat, Dog, Goat, Ox, or Snake.
- NOOP Patron of the Valiant: When ~ enters, put a +1/+1 counter on each creature you control with a +1/+1 counter on it.
- SILENT Grey Host Reinforcements: When ~ enters, exile target player's graveyard. Put a number of +1/+1 counters on ~ equal to the number of cre
- NOOP Monstrosity of the Lake: When ~ enters, you may pay {5}. If you do, tap all creatures your opponents control, then put a stun counter o
- NOOP Galadriel's Dismissal: Target creature phases out. If ~ was kicked, each creature target player controls phases out instead.
- NOOP Feign Death: Until end of turn, target creature gains "When ~ dies, return it to the battlefield tapped under its owner's c
- SILENT Oversimplify: Exile all creatures. Each player creates a 0/0 green and blue Fractal creature token and puts a number of +1/+
- SILENT Spectacular Showdown: Put a double strike counter on target creature, then goad each creature that had a double strike counter put o
- SILENT Clever Concealment: Any number of target nonland permanents you control phase out.
- NOOP Satsuki, the Living Lore: {T}: Put a lore counter on each Saga you control. Activate only as a sorcery.
- NOOP Strength of Will: Until end of turn, target creature you control gains indestructible and "Whenever ~ is dealt damage, put that 
- SILENT Wave Goodbye: Return each creature without a +1/+1 counter on it to its owner's hand.

### damage

315 open lines on 303 cards: IGNORED 74, NOOP 5, PARTIAL 29, PROBE-LIMIT 13, SILENT 11, WAIT 183

- SILENT Windswift Slice: Target creature you control deals damage equal to its power to target creature you don't control. Create a num
- NOOP Hidden Hideout: {2}, {T}: Target creature you control with a counter on it gains lifelink until end of turn.
- NOOP Poison the Blade: Target creature gains deathtouch until end of turn.
- SILENT Kogla, the Titan Ape: When ~ enters, it fights up to one target creature you don't control.
- SILENT Prismatic Strands: Prevent all damage that sources of the color of your choice would deal this turn.
- SILENT Galadhrim Ambush: Prevent all combat damage that would be dealt this turn by non-Elf creatures.
- NOOP Crash Through: Creatures you control gain trample until end of turn.
- SILENT Moonmist: Transform all Humans. Prevent all combat damage that would be dealt this turn by creatures other than Werewolv
- NOOP Consuming Corruption: ~ deals X damage to target creature or planeswalker and you gain X life, where X is the number of Swamps you c
- NOOP Bladebrand: Target creature gains deathtouch until end of turn.
- SILENT Apex Altisaur: When ~ enters, it fights up to one target creature you don't control.
- SILENT Ultimate Magic: Holy: Permanents you control gain indestructible until end of turn. If ~ was cast from exile, prevent all damage tha
- SILENT Surgehacker Mech: When ~ enters, it deals damage equal to twice the number of Vehicles you control to target creature or planesw
- SILENT Lens Flare: ~ deals 5 damage to target attacking or blocking creature.
- SILENT Horrific Assault: Target creature you control deals damage equal to its power to target creature or planeswalker you don't contr
- SILENT Druid's Deliverance: Prevent all combat damage that would be dealt to you this turn. Populate.

### Classes/level up

0 open lines on 0 cards: 


## TESTED cards (r13-01)

4132 of 7393 cards are named by a file in tests/engine or tests/ui; their 2851 open lines are left out of the slices above (probe items: the probe board cannot show what their tests prove).

## Untested open lines: SILENT / NOOP / PARTIAL lines of cards no test file names (369 lines on 353 cards: SILENT 90, NOOP 79, PARTIAL 200)

### untested SILENT (90)
- SILENT Deathbringer Regent: When ~ enters, if you cast it from your hand and there are five or more other creatures on the battlefield, de
- SILENT Inventory Management: For each Aura and Equipment you control, you may attach it to a creature you control.
- SILENT Lightform: When ~ enters, it becomes an Aura with enchant creature. Manifest the top card of your library and attach ~ to
- SILENT Grave Scrabbler: When ~ enters, if its madness cost was paid, you may return target creature card from a graveyard to its owner
- SILENT Burnt Offering: Add X mana in any combination of {B} and/or {R}, where X is the sacrificed creature's mana value.
- SILENT Renegade Tactics: Target creature can't block this turn.
- SILENT Gathering Stone: When ~ enters and at the beginning of your upkeep, look at the top card of your library. If it's a card of the
- SILENT Break the Ice: Destroy target land that is snow or could produce {C}.
- SILENT Lux Cannon: {T}, Remove three charge counters from ~: Destroy target permanent.
- SILENT Semester's End: Exile any number of target creatures and/or planeswalkers you control. At the beginning of the next end step, 
- SILENT Vanishing Verse: Exile target monocolored permanent.
- SILENT Windswift Slice: Target creature you control deals damage equal to its power to target creature you don't control. Create a num
- SILENT Lórien Revealed: Islandcycling {1}
- SILENT Bringer of the Last Gift: When ~ enters, if you cast it, each player sacrifices all other creatures they control. Then each player retur
- SILENT Nightshade Assassin: When ~ enters, you may reveal X black cards in your hand. If you do, target creature gets -X/-X until end of t
- SILENT Overmaster: The next instant or sorcery spell you cast this turn can't be countered.
- SILENT Meltdown: Destroy each artifact with mana value X or less.
- SILENT Not Dead After All: Until end of turn, target creature you control gains "When ~ dies, return it to the battlefield tapped under i
- SILENT Echoing Truth: Return target nonland permanent and all other permanents with the same name as that permanent to their owners'
- SILENT Condemn: Put target attacking creature on the bottom of its owner's library. Its controller gains life equal to its tou
- SILENT Danitha, Benalia's Hope: When ~ enters, you may put an Aura or Equipment card from your hand or graveyard onto the battlefield attached
- SILENT Gaze of Granite: Destroy each nonland permanent with mana value X or less.
- SILENT Cloudform: When ~ enters, it becomes an Aura with enchant creature. Manifest the top card of your library and attach ~ to
- SILENT Kogla, the Titan Ape: When ~ enters, it fights up to one target creature you don't control.
- SILENT Runic Repetition: Return target exiled card with flashback you own to your hand.
- SILENT Prismatic Strands: Prevent all damage that sources of the color of your choice would deal this turn.
- SILENT Selfless Safewright: When ~ enters, choose a creature type. Other permanents you control of that type gain hexproof and indestructi
- SILENT Hard Evidence: Investigate.
- SILENT Peel from Reality: Return target creature you control and target creature you don't control to their owners' hands.
- SILENT Grey Host Reinforcements: When ~ enters, exile target player's graveyard. Put a number of +1/+1 counters on ~ equal to the number of cre
- SILENT Galadhrim Ambush: Prevent all combat damage that would be dealt this turn by non-Elf creatures.
- SILENT Ravnica at War: Exile all multicolored permanents.
- SILENT Eagle Vision: Freerunning {1}{U}
- SILENT Migratory Route: Basic landcycling {2}
- SILENT Oversimplify: Exile all creatures. Each player creates a 0/0 green and blue Fractal creature token and puts a number of +1/+
- SILENT Circle of the Land Druid: When ~ enters, you may mill four cards.
- SILENT Majestic Genesis: Reveal the top X cards of your library, where X is the greatest mana value of a commander you own on the battl
- SILENT Spectacular Showdown: Put a double strike counter on target creature, then goad each creature that had a double strike counter put o
- SILENT Fiery Fall: Basic landcycling {1}{R}
- SILENT Flood of Tears: Return all nonland permanents to their owners' hands. If you return four or more nontoken permanents you contr
- SILENT Druid of Purification: When ~ enters, starting with you, each player may choose an artifact or enchantment you don't control. Destroy
- SILENT Moonmist: Transform all Humans. Prevent all combat damage that would be dealt this turn by creatures other than Werewolv
- SILENT River's Rebuke: Return all nonland permanents target player controls to their owner's hand.
- SILENT Consign to Dust: Destroy any number of target artifacts and/or enchantments.
- SILENT Noxious Ghoul: Whenever ~ or another Zombie enters, all non-Zombie creatures get -1/-1 until end of turn.
- SILENT Sanctifier en-Vec: When ~ enters, exile all cards that are black or red from all graveyards.
- SILENT Inevitable Betrayal: Search target opponent's library for a creature card and put that card onto the battlefield under your control
- SILENT Mental Journey: Basic landcycling {1}{U}
- SILENT Tourach's Canticle: Target opponent reveals their hand. You choose a card from it. That player discards that card, then discards a
- SILENT Scurrilous Sentry: Whenever ~ enters or attacks, it connives.
- SILENT Clever Concealment: Any number of target nonland permanents you control phase out.
- SILENT Lobelia, Defender of Bag End: When ~ enters, look at the top card of each opponent's library and exile those cards face down.
- SILENT Mists of Lórien: Return target nonland permanent and each other nonland permanent with the same mana value as that permanent to
- SILENT Splinter's Technique: Sneak {1}{B}
- SILENT Bilbo's Gambit: Return target spell to its owner's hand. If the gift was promised, players can't cast spells this turn.
- SILENT Reprieve: Return target spell to its owner's hand.
- SILENT Rain of Filth: Until end of turn, lands you control gain "Sacrifice ~: Add {B}."
- SILENT Massacre Girl: When ~ enters, each other creature gets -1/-1 until end of turn. Whenever a creature dies this turn, each crea
- SILENT Restart Sequence: Freerunning {1}{B}
- SILENT Stalking Leonin: When ~ enters, secretly choose an opponent.
- SILENT Apex Altisaur: When ~ enters, it fights up to one target creature you don't control.
- SILENT Pest Infestation: Destroy up to X target artifacts and/or enchantments. Create twice X 1/1 black and green Pest creature tokens 
- SILENT Rootweaver Druid: When ~ enters, each opponent may search their library for up to three basic land cards. They each put one of t
- SILENT Cacophony Unleashed: When ~ enters, if you cast it, destroy all nonenchantment creatures.
- SILENT Traumatic Visions: Basic landcycling {1}{U}
- SILENT Nexus of Fate: If ~ would be put into a graveyard from anywhere, reveal ~ and shuffle it into its owner's library instead.
- SILENT Risen Reef: Whenever ~ or another Elemental you control enters, look at the top card of your library. If it's a land card,
- SILENT Aethermage's Touch: Reveal the top four cards of your library. You may put a creature card from among them onto the battlefield. I
- SILENT Everything Comes to Dust: Exile all creatures except those that share a creature type with a creature that convoked ~, all artifacts, an
- SILENT Slinn Voda, the Rising Deep: When ~ enters, if it was kicked, return all creatures to their owners' hands except for Merfolk, Krakens, Levi
- SILENT Ghastly Conscription: Exile all creature cards from target player's graveyard in a face-down pile, shuffle that pile, then manifest 
- SILENT Ultimate Magic: Holy: Permanents you control gain indestructible until end of turn. If ~ was cast from exile, prevent all damage tha
- SILENT Ghostway: Exile each creature you control. Return those cards to the battlefield under their owner's control at the begi
- SILENT Scourge of Fleets: When ~ enters, return each creature your opponents control with toughness X or less to its owner's hand, where
- SILENT Cataclysmic Gearhulk: When ~ enters, each player chooses an artifact, a creature, an enchantment, and a planeswalker from among the 
- SILENT Spectral Deluge: Return each creature your opponents control with toughness X or less to its owner's hand, where X is the numbe
- SILENT Surgehacker Mech: When ~ enters, it deals damage equal to twice the number of Vehicles you control to target creature or planesw
- SILENT Life's Legacy: Draw cards equal to the sacrificed creature's power.
- SILENT Soul of New Phyrexia: {5}, Exile ~ from your graveyard: Permanents you control gain indestructible until end of turn.
- SILENT Lens Flare: ~ deals 5 damage to target attacking or blocking creature.
- SILENT Crabomination: When ~ enters, target opponent exiles the top card of their library, a card at random from their graveyard, an
- SILENT Horrific Assault: Target creature you control deals damage equal to its power to target creature or planeswalker you don't contr
- SILENT Animal Magnetism: Reveal the top five cards of your library. An opponent chooses a creature card from among them. Put that card 
- SILENT Dimir Machinations: Look at the top three cards of target player's library. Exile any number of those cards, then put the rest bac
- SILENT Druid's Deliverance: Prevent all combat damage that would be dealt to you this turn. Populate.
- SILENT Crafty Cutpurse: When ~ enters, each token that would be created under an opponent's control this turn is created under your co
- SILENT Woodfall Primus: When ~ enters, destroy target noncreature permanent.
- SILENT Wave Goodbye: Return each creature without a +1/+1 counter on it to its owner's hand.
- SILENT Gingerbread Cabin: When ~ enters untapped, create a Food token.
- SILENT Teferi's Time Twist: Exile target permanent you control. Return that card to the battlefield under its owner's control at the begin

### untested NOOP (79)
- NOOP Coiling Rebirth: Gift a card
- NOOP Flamekin Village: {R}, {T}: Target creature gains haste until end of turn.
- NOOP Your Temple Is Under Attack: Creatures you control gain indestructible until end of turn.
- NOOP Angel of the Dawn: When ~ enters, creatures you control get +1/+1 and gain vigilance until end of turn.
- NOOP Selfless Savior: Sacrifice ~: Another target creature you control gains indestructible until end of turn.
- NOOP Enter the Enigma: Target creature can't be blocked this turn.
- NOOP Preposterous Proportions: Creatures you control get +10/+10 and gain vigilance until end of turn.
- NOOP Songs of the Damned: Add {B} for each creature card in your graveyard.
- NOOP Elven Ambush: Create a 1/1 green Elf Warrior creature token for each Elf you control.
- NOOP Vorinclex // The Grand Evolution: When ~ enters, search your library for up to two Forest cards, reveal them, put them into your hand, then shuf
- NOOP Spectacular Spider-Man: {1}, Sacrifice ~: Creatures you control gain hexproof and indestructible until end of turn.
- NOOP Slip Through Space: Target creature can't be blocked this turn.
- NOOP Hunting Wilds: Search your library for up to two Forest cards, put them onto the battlefield tapped, then shuffle.
- NOOP Beregond of the Guard: Whenever ~ or another Human you control enters, creatures you control get +1/+1 and gain vigilance until end o
- NOOP Hidden Hideout: {2}, {T}: Target creature you control with a counter on it gains lifelink until end of turn.
- NOOP Tarrian's Journal // The Tomb of Aclazotz: {2}, {T}, Discard your hand: Transform ~.
- NOOP Cloud of Faeries: When ~ enters, untap up to two lands.
- NOOP Arboreal Grazer: When ~ enters, you may put a land card from your hand onto the battlefield tapped.
- NOOP Battle Hymn: Add {R} for each creature you control.
- NOOP Hakoda, Selfless Commander: Sacrifice ~: Creatures you control get +0/+5 and gain indestructible until end of turn.
- NOOP Sazacap's Brew: Gift a tapped Fish
- NOOP Marath, Will of the Wild: ~ enters with a number of +1/+1 counters on it equal to the amount of mana spent to cast it.
- NOOP Sweet-Gum Recluse: When ~ enters, put three +1/+1 counters on each of any number of target creatures that entered this turn.
- NOOP Poison the Blade: Target creature gains deathtouch until end of turn.
- NOOP Drillworks Mole: {2}, {T}: Put a +1/+1 counter on ~ and a +1/+1 counter on up to one target commander creature you control.
- NOOP Animal Sanctuary: {2}, {T}: Put a +1/+1 counter on target Bird, Cat, Dog, Goat, Ox, or Snake.
- NOOP Restoration Magic: • Cure — {0} — Target permanent gains hexproof and indestructible until end of turn.
- NOOP Haze of Rage: Creatures you control get +1/+0 until end of turn.
- NOOP Patron of the Valiant: When ~ enters, put a +1/+1 counter on each creature you control with a +1/+1 counter on it.
- NOOP Nissa's Pilgrimage: Search your library for up to two basic Forest cards, reveal those cards, and put one onto the battlefield tap
- NOOP Nissa's Pilgrimage: Spell mastery — If there are two or more instant and/or sorcery cards in your graveyard, search your library f
- NOOP Heliod, the Radiant Dawn // Heliod, the Warped Eclipse: When ~ enters, return target enchantment card that isn't a God from your graveyard to your hand.
- NOOP Heliod, the Radiant Dawn // Heliod, the Warped Eclipse: {3}{U/P}: Transform ~. Activate only as a sorcery.
- NOOP Lucid Dreams: Draw X cards, where X is the number of card types among cards in your graveyard.
- NOOP Make a Stand: Creatures you control get +1/+0 and gain indestructible until end of turn.
- NOOP Expedite: Target creature gains haste until end of turn.
- NOOP Monstrosity of the Lake: When ~ enters, you may pay {5}. If you do, tap all creatures your opponents control, then put a stun counter o
- NOOP Galadriel's Dismissal: Target creature phases out. If ~ was kicked, each creature target player controls phases out instead.
- NOOP Pippin, Guard of the Citadel: {T}: Another target creature you control gains protection from the card type of your choice until end of turn.
- NOOP Feign Death: Until end of turn, target creature gains "When ~ dies, return it to the battlefield tapped under its owner's c
- NOOP You Meet in a Tavern: Creatures you control get +2/+2 until end of turn.
- NOOP Heroes' Podium: {X}, {T}: Look at the top X cards of your library. You may reveal a legendary creature card from among them an
- NOOP Archaeomancer's Map: When ~ enters, search your library for up to two basic Plains cards, reveal them, put them into your hand, the
- NOOP Deploy the Gatewatch: Look at the top seven cards of your library. Put up to two planeswalker cards from among them onto the battlef
- NOOP Tower Defense: Creatures you control get +0/+5 and gain reach until end of turn.
- NOOP Crash Through: Creatures you control gain trample until end of turn.
- NOOP Keep Watch: Draw a card for each attacking creature.
- NOOP Sinister Starfish: {T}: Surveil 1.
- NOOP Consuming Corruption: ~ deals X damage to target creature or planeswalker and you gain X life, where X is the number of Swamps you c
- NOOP Outcaster Trailblazer: When ~ enters, add one mana of any color.
- NOOP Bladebrand: Target creature gains deathtouch until end of turn.
- NOOP Hajar, Loyal Bodyguard: Sacrifice ~: Legendary creatures you control get +1/+0 and gain indestructible until end of turn.
- NOOP Bilbo's Gambit: Gift a Treasure
- NOOP Fiery Inscription: When ~ enters, the Ring tempts you.
- NOOP Earthshaker Dreadmaw: When ~ enters, draw a card for each other Dinosaur you control.
- NOOP Palinchron: When ~ enters, untap up to seven lands.
- NOOP Moonshaker Cavalry: When ~ enters, creatures you control gain flying and get +X/+X until end of turn, where X is the number of cre
- NOOP Soaring Seacliff: When ~ enters, target creature gains flying until end of turn.
- NOOP Starfall Invocation: Gift a card
- NOOP Long River's Pull: Gift a card
- NOOP Wear Down: Gift a card
- NOOP Perch Protection: Gift an extra turn
- NOOP Clone Legion: For each creature target player controls, create a token that's a copy of that creature.
- NOOP Mana Geyser: Add {R} for each tapped land your opponents control.
- NOOP Infernal Plunge: Add {R}{R}{R}.
- NOOP Satsuki, the Living Lore: {T}: Put a lore counter on each Saga you control. Activate only as a sorcery.
- NOOP Soul of New Phyrexia: {5}: Permanents you control gain indestructible until end of turn.
- NOOP Dark Petition: Spell mastery — If there are two or more instant and/or sorcery cards in your graveyard, add {B}{B}{B}.
- NOOP Strength of Will: Until end of turn, target creature you control gains indestructible and "Whenever ~ is dealt damage, put that 
- NOOP Grasslands: {T}, Sacrifice ~: Search your library for a Forest or Plains card, put it onto the battlefield, then shuffle.
- NOOP Garth One-Eye: {T}: Choose a card name that hasn't been chosen from among Disenchant, Braingeyser, Terror, Shivan Dragon, Reg
- NOOP Storm God's Oracle: {1}: ~ gets +1/-1 until end of turn.
- NOOP Sakura-Tribe Scout: {T}: You may put a land card from your hand onto the battlefield.
- NOOP Théoden, King of Rohan: Whenever ~ or another Human you control enters, target creature gains double strike until end of turn.
- NOOP Inherited Envelope: When ~ enters, the Ring tempts you.
- NOOP Matzalantli, the Great Door // The Core: {4}, {T}: Transform ~. Activate only if there are four or more permanent types among cards in your graveyard.
- NOOP Yavimaya Dryad: When ~ enters, you may search your library for a Forest card, put it onto the battlefield tapped under target 
- NOOP Kor Cartographer: When ~ enters, you may search your library for a Plains card, put it onto the battlefield tapped, then shuffle
- NOOP Yasharn, Implacable Earth: When ~ enters, search your library for a basic Forest card and a basic Plains card, reveal those cards, put th

### untested PARTIAL (200)
- PARTIAL Stocking the Pantry: {2}, Remove a supply counter from ~: Draw a card.
- PARTIAL Lunar Convocation: {1}{B}, Pay 2 life: Draw a card.
- PARTIAL Skullwinder: When ~ enters, return target card from your graveyard to your hand, then choose an opponent. That player retur
- PARTIAL Isolated Watchtower: {2}, {T}: Scry 1, then you may reveal the top card of your library. If a basic land card is revealed this way,
- PARTIAL Surge to Victory: Exile target instant or sorcery card from your graveyard. Creatures you control get +X/+0 until end of turn, w
- PARTIAL Ghen, Arcanum Weaver: {R}{W}{B}, {T}, Sacrifice an enchantment: Return target enchantment card from your graveyard to the battlefiel
- PARTIAL Noble Heritage: Commander creatures you own have "When ~ enters and at the beginning of your upkeep, each player may put two +
- PARTIAL Veteran Soldier: Commander creatures you own have "Whenever ~ attacks a player, if no opponent has more life than that player, 
- PARTIAL Candlekeep Sage: Commander creatures you own have "When ~ enters or leaves the battlefield, draw a card."
- PARTIAL Feywild Visitor: Commander creatures you own have "Whenever one or more nontoken creatures you control deal combat damage to a 
- PARTIAL Tavern Brawler: Commander creatures you own have "At the beginning of your upkeep, exile the top card of your library. ~ gets 
- PARTIAL You Look Upon the Tarrasque: Target creature gets +5/+5 and gains indestructible until end of turn. All creatures your opponents control ab
- PARTIAL Gluntch, the Bestower: At the beginning of your end step, choose a player. They put two +1/+1 counters on a creature they control. Ch
- PARTIAL Raggadragga, Goreguts Boss: Whenever you cast a spell, if at least seven mana was spent to cast it, untap target creature. It gets +7/+7 a
- PARTIAL Realm Seekers: {2}{G}, Remove a +1/+1 counter from ~: Search your library for a land card, reveal it, put it into your hand, 
- PARTIAL Haunted Fengraf: {3}, {T}, Sacrifice ~: Return a creature card at random from your graveyard to your hand.
- PARTIAL Spawning Pit: Sacrifice a creature: Put a charge counter on ~.
- PARTIAL Spawning Pit: {1}, Remove two charge counters from ~: Create a 2/2 colorless Spawn artifact creature token.
- PARTIAL Hearthhull, the Worldseed: Whenever you sacrifice a land, each opponent loses 2 life.
- PARTIAL Yes Man, Personal Securitron: {T}: Target opponent gains control of ~. When they do, you draw two cards and put a quest counter on ~. Activa
- PARTIAL Esper Origins // Summon: Esper Maduin: Surveil 2. You gain 2 life. If ~ was cast from a graveyard, exile it, then put it onto the battlefield transfo
- PARTIAL Eden, Seat of the Sanctum: {5}, {T}: Mill two cards. Then you may sacrifice ~. When you do, return another target permanent card from you
- PARTIAL Sunset Pyramid: {2}, {T}, Remove a brick counter from ~: Draw a card.
- PARTIAL Search for Azcanta // Azcanta, the Sunken Ruin: {2}{U}, {T}: Look at the top four cards of your library. You may reveal a noncreature, nonland card from among
- PARTIAL Makeshift Munitions: {1}, Sacrifice an artifact or creature: ~ deals 1 damage to any target.
- PARTIAL Teachings of the Kirin // Kirin-Touched Orochi: Whenever ~ attacks, Exile target noncreature card from a graveyard. When you do, put a +1/+1 counter on target
- PARTIAL Burning Anger: Enchanted creature has "{T}: ~ deals damage equal to its power to any target."
- PARTIAL Filigree Vector: {1}, {T}, Sacrifice another artifact: Proliferate.
- PARTIAL Hedron Detonator: {T}, Sacrifice two artifacts: Exile the top card of your library. You may play that card this turn.
- PARTIAL Ultron, Artificial Malevolence: Whenever another nontoken artifact you control enters, you may pay {2}. If you do, create a token that's a cop
- PARTIAL Spectacular Spider-Man: {1}: ~ gains flying until end of turn.
- PARTIAL Viridian Longbow: Equipped creature has "{T}: ~ deals 1 damage to any target."
- PARTIAL Ghost-Lit Drifter: {2}{U}: Another target creature gains flying until end of turn.
- PARTIAL Scuttletide: {1}, Discard a card: Create a 0/3 blue Crab creature token.
- PARTIAL Breya's Apprentice: {T}, Sacrifice an artifact: Exile the top card of your library. Until the end of your next turn, you may play 
- PARTIAL Breya's Apprentice: {T}, Sacrifice an artifact: Target creature gets +2/+0 until end of turn.
- PARTIAL Yusri, Fortune's Flame: Whenever ~ attacks, choose a number between 1 and 5. Flip that many coins. For each flip you win, draw a card.
- PARTIAL Fodder Tosser: {T}, Discard a card: ~ deals 2 damage to target player or planeswalker.
- PARTIAL Myr Scrapling: Sacrifice ~: Put a +1/+1 counter on target creature.
- PARTIAL Drumbellower: Untap all creatures you control during each other player's untap step.
- PARTIAL Jolene, the Plunder Queen: Sacrifice five Treasures: Put five +1/+1 counters on ~.
- PARTIAL World at War: After the second main phase this turn, there's an additional combat phase followed by an additional main phase
- PARTIAL Wildheart Invoker: {8}: Target creature gets +5/+5 and gains trample until end of turn.
- PARTIAL Journey to Eternity // Atzal, Cave of Eternity: {3}{B}{G}, {T}: Return target creature card from your graveyard to the battlefield.
- PARTIAL Skarrg, the Rage Pits: {R}{G}, {T}: Target creature gets +1/+1 and gains trample until end of turn.
- PARTIAL Liliana, Heretical Healer // Liliana, Defiant Necromancer: Whenever another nontoken creature you control dies, exile ~, Heretical Healer, then return her to the battlef
- PARTIAL Grave Researcher // Reanimate: At the beginning of your upkeep, surveil 1. Then if there are three or more creature cards in your graveyard, 
- PARTIAL Bootleggers' Stash: Lands you control have "{T}: Create a Treasure token."
- PARTIAL Magma Opus: ~ deals 4 damage divided as you choose among any number of targets. Tap two target permanents. Create a 4/4 bl
- PARTIAL Pippin, Warden of Isengard: {T}, Sacrifice four Foods: Other creatures you control get +3/+3 and gain haste until end of turn. Activate on
- PARTIAL And They Shall Know No Fear: Choose a creature type. Pirate creatures you control get +1/+0 and gain indestructible until end of turn.
- PARTIAL Inspiring Statuary: Nonartifact spells you cast have improvise.
- PARTIAL Rhonas the Indomitable: {2}{G}: Another target creature gets +2/+0 and gains trample until end of turn.
- PARTIAL Smothering Abomination: Whenever you sacrifice a creature, draw a card.
- PARTIAL Budoka Gardener // Dokai, Weaver of Life: {T}: You may put a land card from your hand onto the battlefield. If you control ten or more lands, flip ~.
- PARTIAL Spawning Grounds: Enchanted land has "{T}: Create a 5/5 green Beast creature token with trample."
- PARTIAL Jazal Goldmane: {3}{W}{W}: Attacking creatures you control get +X/+X until end of turn, where X is the number of attacking cre
- PARTIAL Varina, Lich Queen: {2}, Exile two cards from your graveyard: Create a tapped 2/2 black Zombie creature token.
- PARTIAL Capricopian: {2}: Put a +1/+1 counter on ~, then you may reselect which player ~ is attacking. Only the player ~ is attacki
- PARTIAL Audacious Reshapers: {T}, Sacrifice an artifact: Reveal cards from the top of your library until you reveal an artifact card. Put t
- PARTIAL Necrotic Hex: Each player sacrifices six creatures of their choice. You create six tapped 2/2 black Zombie creature tokens.
- PARTIAL Blazing Sunsteel: Equipped creature gets +1/+0 for each opponent you have.
- PARTIAL Pseudodragon Familiar: {2}{U}: Target creature gains flying until end of turn.
- PARTIAL Elder Brain: Whenever ~ attacks a player, exile all cards from that player's hand, then they draw that many cards. You may 
- PARTIAL Street Urchin: Commander creatures you own have "{1}, Sacrifice another creature or an artifact: ~ deals 1 damage to any targ
- PARTIAL Hardy Outlander: Commander creatures you own have "Whenever ~ attacks a player, if no opponent has more life than that player, 
- PARTIAL Noble's Purse: {T}, Remove a coin counter from ~: Create a Treasure token.
- PARTIAL Folk Hero: Commander creatures you own have "Whenever you cast a spell that shares a creature type with ~, draw a card. T
- PARTIAL Magister of Worth: Will of the council — When ~ enters, starting with you, each player votes for grace or condemnation. If grace 
- PARTIAL Knight of the Ebon Legion: {2}{B}: ~ gets +3/+3 and gains deathtouch until end of turn.
- PARTIAL Whisper, Blood Liturgist: {T}, Sacrifice two creatures: Return target creature card from your graveyard to the battlefield.
- PARTIAL Fungal Plots: {1}{G}, Exile a creature card from your graveyard: Create a 1/1 green Saproling creature token.
- PARTIAL Fungal Plots: Sacrifice two Saprolings: You gain 2 life and draw a card.
- PARTIAL Nemata, Primeval Warden: {G}, Sacrifice a Saproling: ~ gets +2/+2 until end of turn.
- PARTIAL Nemata, Primeval Warden: {1}{B}, Sacrifice two Saprolings: Draw a card.
- PARTIAL Tyvar, the Pummeler: {3}{G}{G}: Creatures you control get +X/+X until end of turn, where X is the greatest power among creatures yo
- PARTIAL Well Rested: Enchanted creature has "Whenever ~ becomes untapped, put two +1/+1 counters on it, then you gain 2 life and dr
- PARTIAL Venat, Heart of Hydaelyn // Hydaelyn, the Mothercrystal: Blessing of Light — At the beginning of combat on your turn, put a +1/+1 counter on another target creature yo
- PARTIAL Jumbo Cactuar: 10,000 Needles — Whenever ~ attacks, it gets +9999/+0 until end of turn.
- PARTIAL Fires of Yavimaya: Sacrifice ~: Target creature gets +2/+2 until end of turn.
- PARTIAL Pia Nalaar: {1}{R}: Target artifact creature gets +1/+0 until end of turn.
- PARTIAL The Kami War // O-Kagachi Made Manifest: Whenever ~ attacks, defending player chooses a nonland card in your graveyard. Return that card to your hand. 
- PARTIAL Timberwatch Elf: {T}: Target creature gets +X/+X until end of turn, where X is the number of Elves on the battlefield.
- PARTIAL Ashling the Pilgrim: {1}{R}: Put a +1/+1 counter on Ashling. If this is the third time this ability has resolved this turn, remove 
- PARTIAL Predatory Rampage: Creatures you control get +3/+3 until end of turn. Each creature your opponents control blocks this turn if ab
- PARTIAL Hellkite Igniter: {1}{R}: ~ gets +X/+0 until end of turn, where X is the number of artifacts you control.
- PARTIAL Gilt-Blade Prowler: {1}, {T}, Pay 1 life: Draw a card. Activate only if you've discarded a card this turn.
- PARTIAL Viashino Lashclaw: {T}, Discard a card: Creatures you control gain haste until end of turn.
- PARTIAL Glimmer Bairn: Sacrifice a token: ~ gets +2/+2 until end of turn.
- PARTIAL Combine Chrysalis: {2}{G}{U}, {T}, Sacrifice a token: Create a 4/4 green Beast creature token. Activate only as a sorcery.
- PARTIAL Brainstone: {2}, {T}, Sacrifice ~: Draw three cards, then put two cards from your hand on top of your library in any order
- PARTIAL Zabaz, the Glimmerwasp: {W}: ~ gains flying until end of turn.
- PARTIAL Wither and Bloom: {1}{B}, Exile ~ from your graveyard: Put a +1/+1 counter on target creature you control. Activate only as a so
- PARTIAL Hydra Trainer: You may exert ~ as it attacks. When you do, target creature gets +X/+X until end of turn, where X is the numbe
- PARTIAL Suppression Ray // Orderly Plaza: Tap all creatures target player controls. You may pay any amount of {E}. If you do, choose up to that many cre
- PARTIAL Repulsive Mutation: Put X +1/+1 counters on target creature you control. Then counter up to one target spell unless its controller
- PARTIAL Take the Bait: Prevent all combat damage that would be dealt to you and planeswalkers you control this turn. Untap all attack
- PARTIAL Stoneforge Masterwork: Equipped creature gets +1/+1 for each other creature you control that shares a creature type with it.
- PARTIAL The Gitrog, Ravenous Ride: Whenever ~ deals combat damage to a player, you may sacrifice a creature that saddled it this turn. If you do,
- PARTIAL Necrotic Sliver: All Slivers have "{3}, Sacrifice ~: Destroy target permanent."
- PARTIAL Atzocan Seer: Sacrifice ~: Return target Dinosaur card from your graveyard to your hand.
- PARTIAL Rabble Rousing: Whenever you attack with one or more creatures, create that many 1/1 green and white Citizen creature tokens. 
- PARTIAL Luxior, Giada's Gift: Equipped creature gets +1/+1 for each counter on it.
- PARTIAL Patchwork Gnomes: Discard a card: Regenerate ~.
- PARTIAL Dragon Mantle: Enchanted creature has "{R}: ~ gets +1/+0 until end of turn."
- PARTIAL Nylea, God of the Hunt: {3}{G}: Target creature gets +2/+2 until end of turn.
- PARTIAL Relentless Assault: Untap all creatures that attacked this turn. After this main phase, there is an additional combat phase follow
- PARTIAL Defiant Salvager: Sacrifice an artifact or creature: Put a +1/+1 counter on ~. Activate only as a sorcery.
- PARTIAL Thornvault Forager: {3}{G}, {T}: Search your library for a Squirrel card, reveal it, put it into your hand, then shuffle.
- PARTIAL Sword of the Squeak: Equipped creature gets +1/+1 for each creature you control with base power or toughness 1.
- PARTIAL Marrow-Gnawer: {T}, Sacrifice a Rat: Create X 1/1 black Rat creature tokens, where X is the number of Rats you control.
- PARTIAL Retrofitter Foundry: {1}, {T}, Sacrifice a Servo: Create a 1/1 colorless Thopter artifact creature token with flying.
- PARTIAL Retrofitter Foundry: {T}, Sacrifice a Thopter: Create a 4/4 colorless Construct artifact creature token.
- PARTIAL Osgir, the Reconstructor: {1}, Sacrifice an artifact: Target creature you control gets +2/+0 until end of turn.
- PARTIAL Kenku Artificer: Homunculus Servant — When ~ enters, put three +1/+1 counters on up to one target noncreature artifact. That ar
- PARTIAL Agent of the Iron Throne: Commander creatures you own have "Whenever an artifact or creature you control is put into a graveyard from th
- PARTIAL Dragon Cultist: Commander creatures you own have "At the beginning of your end step, if a source you controlled dealt 5 or mor
- PARTIAL Guild Artisan: Commander creatures you own have "Whenever ~ attacks a player, if no opponent has more life than that player, 
- PARTIAL Faldorn, Dread Wolf Herald: {1}, {T}, Discard a card: Exile the top card of your library. You may play it this turn.
- PARTIAL Clan Crafter: Commander creatures you own have "{2}, Sacrifice an artifact: Put a +1/+1 counter on ~ and draw a card."
- PARTIAL Scourge of the Throne: Whenever ~ attacks for the first time each turn, if it's attacking the player with the most life or tied for m
- PARTIAL Marauding Raptor: Whenever another creature you control enters, ~ deals 2 damage to it. If a Dinosaur is dealt damage this way, 
- PARTIAL Light of Promise: Enchanted creature has "Whenever you gain life, put that many +1/+1 counters on ~."
- PARTIAL Nerd Rage: Enchanted creature has "You have no maximum hand size" and "Whenever ~ attacks, if you have ten or more cards 
- PARTIAL Renowned Weaponsmith: {U}, {T}: Search your library for a card named Heart-Piercer Bow or Vial of Dragonfire, reveal it, put it into
- PARTIAL Jill, Shiva's Dominant // Shiva, Warden of Ice: III — Cold Snap — Tap all lands your opponents control. Exile ~, then return it to the battlefield .
- PARTIAL Firion, Wild Rose Warrior: Whenever a nontoken Equipment you control enters, create a token that's a copy of it, except it has "~'s equip
- PARTIAL Ramunap Ruins: {2}{R}{R}, {T}, Sacrifice a Desert: ~ deals 2 damage to each opponent.
- PARTIAL Grimoire of the Dead: {1}, {T}, Discard a card: Put a study counter on ~.
- PARTIAL Marionette Master: Whenever an artifact you control is put into a graveyard from the battlefield, target opponent loses life equa
- PARTIAL Toralf, God of Fury // Toralf's Hammer: Equipped creature has "{1}{R}, {T}, Unattach ~: It deals 3 damage to any target. Return ~ to its owner's hand.
- PARTIAL Pyre of Heroes: {2}, {T}, Sacrifice a creature: Search your library for a creature card that shares a creature type with the s
- PARTIAL Port of Karfell: {3}{U}{B}{B}, {T}, Sacrifice ~: Mill four cards, then return a creature card from your graveyard to the battle
- PARTIAL Invigorating Hot Spring: Remove a +1/+1 counter from ~: Put a +1/+1 counter on target creature you control. Activate only as a sorcery 
- PARTIAL Blazing Rootwalla: {R}: ~ gets +2/+0 until end of turn. Activate only once each turn.
- PARTIAL The Underworld Cookbook: {T}, Discard a card: Create a Food token.
- PARTIAL The Underworld Cookbook: {4}, {T}, Sacrifice ~: Return target creature card from your graveyard to your hand.
- PARTIAL Argent Dais: {2}, {T}, Remove two oil counters from ~: Exile another target nonland permanent. Its controller draws two car
- PARTIAL Quest for the Necropolis: {5}{B}, Sacrifice ~: Put target creature card from a graveyard onto the battlefield under your control. This a
- PARTIAL Ral and the Implicit Maze: II — You may discard a card. If you do, exile the top two cards of your library. You may play them until the e
- PARTIAL Stonehewer Giant: {1}{W}, {T}: Search your library for an Equipment card, put it onto the battlefield, attach it to a creature y
- PARTIAL Seal of Removal: Sacrifice ~: Return target creature to its owner's hand.
- PARTIAL Mari, the Killing Quill: Assassins, Mercenaries, and Rogues you control have deathtouch and "Whenever ~ deals combat damage to a player
- PARTIAL Null Caller: {3}{B}, Exile a creature card from your graveyard: Create a tapped 2/2 black Zombie creature token.
- PARTIAL Doomed Necromancer: {B}, {T}, Sacrifice ~: Return target creature card from your graveyard to the battlefield.
- PARTIAL Righteous Authority: Enchanted creature gets +1/+1 for each card in its controller's hand.
- PARTIAL Golem Artisan: {2}: Target artifact creature gets +1/+1 until end of turn.
- PARTIAL Golem Artisan: {2}: Target artifact creature gains your choice of flying, trample, or haste until end of turn.
- PARTIAL Galadriel, Elven-Queen: Will of the council — At the beginning of combat on your turn, if another Elf entered the battlefield under yo
- PARTIAL Field-Tested Frying Pan: Equipped creature has "Whenever you gain life, ~ gets +X/+X until end of turn, where X is the amount of life y
- PARTIAL Elrond of the White Council: Secret council — When ~ enters, each player secretly votes for fellowship or aid, then those votes are reveale
- PARTIAL Moria Scavenger: {T}, Discard a card: Draw a card. If the discarded card was a creature card, amass Orcs 1.
- PARTIAL Bone-Cairn Butcher: Attacking tokens you control have deathtouch.
- PARTIAL Clavileño, First of the Blessed: Whenever you attack, target attacking Vampire that isn't a Demon becomes a Demon in addition to its other type
- PARTIAL Extruder: Sacrifice an artifact: Put a +1/+1 counter on target creature.
- PARTIAL Repurposing Bay: {2}, {T}, Sacrifice another artifact: Search your library for an artifact card with mana value equal to 1 plus
- PARTIAL Oviya, Automech Artisan: {G}, {T}: You may put a creature or Vehicle card from your hand onto the battlefield. If you put an artifact o
- PARTIAL Starfall Invocation: Destroy all creatures. If the gift was promised, return a creature card put into your graveyard this way to th
- PARTIAL Wear Down: Destroy target artifact or enchantment. If the gift was promised, instead destroy two target artifacts and/or 
- PARTIAL Lupinflower Village: {1}{W}, {T}, Sacrifice ~: Look at the top six cards of your library. You may reveal a Bat, Bird, Mouse, or Rab
- PARTIAL Perch Protection: Create four 2/2 blue Bird creature tokens with flying. If the gift was promised, all permanents you control ph
- PARTIAL Heartbeat of Spring: Whenever a player taps a land for mana, that player adds one mana of any type that land produced.
- PARTIAL Illusionist's Gambit: Remove all attacking creatures from combat and untap them. After this phase, there is an additional combat pha
- PARTIAL Warmonger Hellkite: {1}{R}: Attacking creatures get +1/+0 until end of turn.
- PARTIAL Sylvan Offering: Choose an opponent. You and that player each create an X/X green Treefolk creature token.
- PARTIAL Sylvan Offering: Choose an opponent. You and that player each create X 1/1 green Elf Warrior creature tokens.
- PARTIAL Bloodtracker: {B}, Pay 2 life: Put a +1/+1 counter on ~.
- PARTIAL Xantcha, Sleeper Agent: {3}: ~'s controller loses 2 life and you draw a card. Any player may activate this ability.
- PARTIAL Agent of the Shadow Thieves: Commander creatures you own have "Whenever ~ attacks a player, if no opponent has more life than that player, 
- PARTIAL Bonecaller Cleric: {3}{B}, Sacrifice ~: Return target creature card from your graveyard to the battlefield. Activate only as a so
- PARTIAL Cloakwood Hermit: Commander creatures you own have "At the beginning of your end step, if a creature card was put into your grav
- PARTIAL Jon Irenicus, Shattered One: At the beginning of your end step, target opponent gains control of up to one target creature you control. Put
- PARTIAL Passionate Archaeologist: Commander creatures you own have "Whenever you cast a spell from exile, ~ deals damage equal to that spell's m
- PARTIAL Onakke Oathkeeper: {4}{W}{W}, Exile ~ from your graveyard: Return target planeswalker card from your graveyard to the battlefield
- PARTIAL Sparkshaper Visionary: At the beginning of combat on your turn, choose any number of target planeswalkers you control. Until end of t
- PARTIAL Capricious Sliver: Sliver creatures you control have "Whenever ~ deals combat damage to a player, exile the top card of your libr
- PARTIAL Blinkmoth Nexus: {1}, {T}: Target Blinkmoth creature gets +1/+1 until end of turn.
- PARTIAL The Second Doctor: How Civil of You — At the beginning of your end step, each player may draw a card. Each opponent who does can'
- PARTIAL Soul of Zendikar: {3}{G}{G}, Exile ~ from your graveyard: Create a 3/3 green Beast creature token.
- PARTIAL Cryogen Relic: {1}{U}, Sacrifice ~: Put a stun counter on up to one target tapped creature.
- PARTIAL Xu-Ifit, Osteoharmonist: {T}: Return target creature card from your graveyard to the battlefield. It's a Skeleton in addition to its ot
- PARTIAL Idolized: Enchanted creature has "Whenever ~ attacks alone, it gets +X/+X until end of turn, where X is the number of no
- PARTIAL Dionus, Elvish Archdruid: Elves you control have "Whenever ~ becomes tapped during your turn, untap it and put a +1/+1 counter on it. Th
- PARTIAL Investigator's Journal: {2}, {T}, Remove a suspect counter from ~: Draw a card.
- PARTIAL Mavren Fein, Dusk Apostle: Whenever one or more nontoken Vampires you control attack, create a 1/1 white Vampire creature token with life
- PARTIAL Chivalric Alliance: {2}, Discard a card: Create a 2/2 white and blue Knight creature token with vigilance.
- PARTIAL Hollowhead Sliver: Sliver creatures you control have "{T}, Discard a card: Draw a card."
- PARTIAL Hell Mongrel: Discard a card: ~ gets +1/+1 until end of turn.
- PARTIAL Shilgengar, Sire of Famine: Sacrifice another creature: Create a Blood token. If you sacrificed an Angel this way, create a number of Bloo
- PARTIAL Abstruse Appropriation: Exile target nonland permanent. You may cast that card for as long as it remains exiled, and you may spend col
- PARTIAL Benthic Anomaly: When you cast ~, for each opponent, choose a creature that player controls. Create a token that's a copy of on
- PARTIAL Master of Ceremonies: At the beginning of your upkeep, each opponent chooses money, friends, or secrets. For each player who chose m
- PARTIAL Seize the Day: Untap target creature. After this main phase, there is an additional combat phase followed by an additional ma
- PARTIAL Throne of Geth: {T}, Sacrifice an artifact: Proliferate.
- PARTIAL Stensian Sanguinist // Exsanguinate: Whenever you attack, target creature gains deathtouch until end of turn. Whenever that creature deals combat d
- PARTIAL Call the Spirit Dragons: At the beginning of your upkeep, for each color, put a +1/+1 counter on a Dragon you control of that color. If
- PARTIAL Hammer of Purphoros: {2}{R}, {T}, Sacrifice a land: Create a 3/3 colorless Golem enchantment artifact creature token.
- PARTIAL Titan of Eternal Fire: Each Human creature you control has "{R}, {T}: ~ deals 1 damage to any target."
- PARTIAL Apprentice Necromancer: {B}, {T}, Sacrifice ~: Return target creature card from your graveyard to the battlefield. That creature gains
- PARTIAL Monstrous Rage: Target creature gets +2/+0 until end of turn. Create a Monster Role token attached to it.

