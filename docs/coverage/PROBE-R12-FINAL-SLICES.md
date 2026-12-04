# Probe round 12 final (INT-R12)

Run with `node tools/engine/probe-slices.js --before DIR --after DIR --md FILE` (DIRs hold the four shard `.jsonl` files of `oracle-probe.js --all-cards`).

| | before (R12-01 probe on v344 engine) | after (merge-r12 final) |
|---|---|---|
| cards | 7393 | 7393 |
| open lines | 5228 | 5228 |
| cards with an open line | 3882 | 3882 |
| open lines by verdict | COND 8, IGNORED 586, NOOP 266, PARTIAL 338, PLAY-PERMISSION 3, PROBE-LIMIT 751, SILENT 213, WAIT 3063 | COND 8, IGNORED 586, NOOP 266, PARTIAL 336, PLAY-PERMISSION 3, PROBE-LIMIT 751, SILENT 209, WAIT 3069 |
| EXECUTED lines | EXECUTED 2460, EXECUTED(scene) 768 | EXECUTED 2482, EXECUTED(scene) 762 |

"Open" = SILENT, NOOP, IGNORED, PARTIAL, UNREAD, PROBE-LIMIT, WAIT, COND, ERROR, HANG, PLAY-PERMISSION. An area is matched by keywords on the card type and the Oracle line, so one line can sit in several areas.

## Slices (actionable verdicts first: SILENT, NOOP, ERROR, HANG, PLAY-PERMISSION; then PARTIAL / IGNORED / PROBE-LIMIT / WAIT counts)

### battles

8 open lines on 6 cards: IGNORED 2, WAIT 6


### Pod reach/removal

707 open lines on 652 cards: IGNORED 35, NOOP 4, PARTIAL 31, PROBE-LIMIT 53, SILENT 26, WAIT 558

- SILENT Season of Loss: {P} — Each player sacrifices a creature of their choice.
- SILENT Season of Loss: {P}{P}{P} — Each opponent loses X life, where X is the number of creature cards in your graveyard.
- NOOP Jeska's Will: • Add {R} for each card in target opponent's hand.
- NOOP Molten Psyche: Metalcraft — If you control three or more artifacts, ~ deals damage to each opponent equal to the number of ca
- SILENT Bringer of the Last Gift: When ~ enters, if you cast it, each player sacrifices all other creatures they control. Then each player retur
- NOOP Sharpshooter Elf: When ~ enters, it deals damage equal to its power to target creature with flying an opponent controls.
- NOOP Knollspine Dragon: When ~ enters, you may discard your hand and draw cards equal to the damage dealt to target opponent this turn
- SILENT Oversimplify: Exile all creatures. Each player creates a 0/0 green and blue Fractal creature token and puts a number of +1/+
- SILENT Myrkul's Edict: 1—9 | Choose an opponent. That player sacrifices a creature of their choice.
- SILENT Myrkul's Edict: 10—19 | Each opponent sacrifices a creature of their choice.
- SILENT Myrkul's Edict: 20 | Each opponent sacrifices a creature with the greatest power among creatures that player controls.
- SILENT Spectacular Showdown: Put a double strike counter on target creature, then goad each creature that had a double strike counter put o
- SILENT Zodiark, Umbral God: When ~ enters, each player sacrifices half the non-God creatures they control of their choice, rounded down.
- SILENT Druid of Purification: When ~ enters, starting with you, each player may choose an artifact or enchantment you don't control. Destroy
- SILENT Inevitable Betrayal: Search target opponent's library for a creature card and put that card onto the battlefield under your control
- SILENT Grief: When ~ enters, target opponent reveals their hand. You choose a nonland card from it. That player discards tha
- SILENT Tourach's Canticle: Target opponent reveals their hand. You choose a card from it. That player discards that card, then discards a
- SILENT Hope-Ender Coatl: When you cast ~, counter target spell an opponent controls unless they pay {1}.
- SILENT Puppeteer Clique: When ~ enters, put target creature card from an opponent's graveyard onto the battlefield under your control. 
- SILENT Lobelia, Defender of Bag End: When ~ enters, look at the top card of each opponent's library and exile those cards face down.
- SILENT Stalking Leonin: When ~ enters, secretly choose an opponent.
- SILENT Rootweaver Druid: When ~ enters, each opponent may search their library for up to three basic land cards. They each put one of t
- SILENT Gyruda, Doom of Depths: When ~ enters, each player mills four cards. Put a creature card with an even mana value from among the milled
- SILENT Cataclysmic Gearhulk: When ~ enters, each player chooses an artifact, a creature, an enchantment, and a planeswalker from among the 
- SILENT Surgehacker Mech: When ~ enters, it deals damage equal to twice the number of Vehicles you control to target creature or planesw

### stack

382 open lines on 359 cards: IGNORED 17, NOOP 5, PARTIAL 12, PROBE-LIMIT 15, SILENT 4, WAIT 329

- SILENT Skyfire Phoenix: When you cast your commander, return ~ from your graveyard to the battlefield.
- NOOP Storm King's Thunder: When you next cast an instant or sorcery spell this turn, copy that spell X times. You may choose new targets 
- NOOP Titans' Vanguard: When you cast ~ and whenever ~ attacks, put a +1/+1 counter on each colorless creature you control.
- SILENT Wyll's Reversal: 1—14 | You may choose new targets for that spell or ability.
- SILENT Wyll's Reversal: 15+ | You may choose new targets for that spell or ability. Then copy it. You may choose new targets for the c
- NOOP Hydroelectric Specimen // Hydroelectric Laboratory: When ~ enters, you may change the target of target instant or sorcery spell with a single target to ~.
- NOOP Increasing Vengeance: Copy target instant or sorcery spell you control. If ~ was cast from a graveyard, copy that spell twice instea
- SILENT Hope-Ender Coatl: When you cast ~, counter target spell an opponent controls unless they pay {1}.
- NOOP Hydroid Krasis: When you cast ~, you gain half X life and draw half X cards. Round down each time.

### permissions

123 open lines on 120 cards: IGNORED 11, NOOP 1, PARTIAL 4, PROBE-LIMIT 14, SILENT 2, WAIT 91

- NOOP Isochron Scepter: {2}, {T}: You may copy the exiled card. If you do, you may cast the copy without paying its mana cost.
- SILENT Gale's Redirection: 1—14 | You may cast the exiled card for as long as it remains exiled, and you may spend mana as though it were
- SILENT Gale's Redirection: 15+ | You may cast the exiled card without paying its mana cost for as long as it remains exiled.

### costs

254 open lines on 235 cards: IGNORED 43, NOOP 5, PARTIAL 47, PROBE-LIMIT 89, SILENT 3, WAIT 67

- SILENT Drag to the Roots: Delirium — ~ costs {2} less to cast as long as there are four or more card types among cards in your graveyard
- NOOP Fain, the Broker: {T}, Sacrifice a creature: Put two +1/+1 counters on target creature.
- SILENT Bespoke Battlewagon: {T}, Pay {E}{E}: Tap target creature.
- SILENT Bespoke Battlewagon: {T}, Pay {E}{E}{E}: Draw a card.
- NOOP Windswept Heath: {T}, Pay 1 life, Sacrifice ~: Search your library for a Forest or Plains card, put it onto the battlefield, th
- NOOP Aang, Swift Savior // Aang and La, Ocean's Fury: Waterbend {8}: Transform ~.
- NOOP Trading Post: {1}, {T}, Sacrifice a creature: Return target artifact card from your graveyard to your hand.
- NOOP Indulgent Aristocrat: {2}, Sacrifice a creature: Put a +1/+1 counter on each Vampire you control.

### copy

193 open lines on 185 cards: IGNORED 17, NOOP 8, PARTIAL 9, PROBE-LIMIT 31, SILENT 2, WAIT 126

- NOOP Storm King's Thunder: When you next cast an instant or sorcery spell this turn, copy that spell X times. You may choose new targets 
- NOOP Double Major: Copy target creature spell you control, except it isn't legendary if the spell is legendary.
- SILENT Wyll's Reversal: 15+ | You may choose new targets for that spell or ability. Then copy it. You may choose new targets for the c
- SILENT Season of Weaving: {P}{P} — Choose an artifact or creature you control. Create a token that's a copy of it.
- NOOP Anikthea, Hand of Erebos: Whenever ~ enters or attacks, exile up to one target non-Aura enchantment card from your graveyard. Create a t
- NOOP Increasing Vengeance: Copy target instant or sorcery spell you control. If ~ was cast from a graveyard, copy that spell twice instea
- NOOP Isochron Scepter: {2}, {T}: You may copy the exiled card. If you do, you may cast the copy without paying its mana cost.
- NOOP Mimic Vat: {3}, {T}: Create a token that's a copy of a card exiled with ~. It gains haste. Exile it at the beginning of t
- NOOP Clone Legion: For each creature target player controls, create a token that's a copy of that creature.
- NOOP Garth One-Eye: {T}: Choose a card name that hasn't been chosen from among Disenchant, Braingeyser, Terror, Shivan Dragon, Reg

### counters/energy

857 open lines on 742 cards: IGNORED 88, NOOP 36, PARTIAL 80, PROBE-LIMIT 87, SILENT 17, WAIT 549

- NOOP Guardian of Faith: When ~ enters, any number of other target creatures you control phase out.
- NOOP Honored Dreyleader: When ~ enters, put a +1/+1 counter on it for each other Squirrel and/or Food you control.
- NOOP Centaur Vinecrasher: ~ enters with a number of +1/+1 counters on it equal to the number of land cards in all graveyards.
- NOOP Titans' Vanguard: When you cast ~ and whenever ~ attacks, put a +1/+1 counter on each colorless creature you control.
- NOOP Ruins of Oran-Rief: {T}: Put a +1/+1 counter on target colorless creature that entered this turn.
- SILENT Lux Cannon: {T}, Remove three charge counters from ~: Destroy target permanent.
- NOOP Diregraf Colossus: ~ enters with a +1/+1 counter on it for each Zombie card in your graveyard.
- NOOP Level Up: When ~ enters, put a +1/+1 counter on enchanted creature.
- NOOP Hidden Hideout: {2}, {T}: Target creature you control with a counter on it gains lifelink until end of turn.
- SILENT Idyllic Grange: When ~ enters untapped, put a +1/+1 counter on target creature you control.
- SILENT Overmaster: The next instant or sorcery spell you cast this turn can't be countered.
- NOOP Marath, Will of the Wild: ~ enters with a number of +1/+1 counters on it equal to the amount of mana spent to cast it.
- NOOP Deepglow Skate: When ~ enters, double the number of each kind of counter on any number of target permanents.
- NOOP Sweet-Gum Recluse: When ~ enters, put three +1/+1 counters on each of any number of target creatures that entered this turn.
- NOOP Drillworks Mole: {2}, {T}: Put a +1/+1 counter on ~ and a +1/+1 counter on up to one target commander creature you control.
- SILENT Banefire: If X is 5 or more, ~ can't be countered and the damage can't be prevented.
- NOOP Animal Sanctuary: {2}, {T}: Put a +1/+1 counter on target Bird, Cat, Dog, Goat, Ox, or Snake.
- NOOP Inspiring Call: Draw a card for each creature you control with a +1/+1 counter on it. Those creatures gain indestructible unti
- NOOP Undying Malice: Until end of turn, target creature gains "When ~ dies, return it to the battlefield tapped under its owner's c
- NOOP Patron of the Valiant: When ~ enters, put a +1/+1 counter on each creature you control with a +1/+1 counter on it.
- SILENT Damning Verdict: Destroy all creatures with no counters on them.
- NOOP Thalia's Lieutenant: When ~ enters, put a +1/+1 counter on each other Human you control.
- SILENT Grey Host Reinforcements: When ~ enters, exile target player's graveyard. Put a number of +1/+1 counters on ~ equal to the number of cre
- NOOP Monstrosity of the Lake: When ~ enters, you may pay {5}. If you do, tap all creatures your opponents control, then put a stun counter o
- NOOP Galadriel's Dismissal: Target creature phases out. If ~ was kicked, each creature target player controls phases out instead.

### damage

698 open lines on 657 cards: IGNORED 79, NOOP 21, PARTIAL 49, PROBE-LIMIT 50, SILENT 20, WAIT 479

- NOOP Hobgoblin Bandit Lord: {R}, {T}: ~ deals damage equal to the number of Goblins that entered the battlefield under your control this t
- NOOP Enter the Avatar State: Until end of turn, target creature you control becomes an Avatar in addition to its other types and gains flyi
- NOOP Bruse Tarl, Boorish Herder: Whenever ~ enters or attacks, target creature you control gains double strike and lifelink until end of turn.
- SILENT Voracious Hydra: When ~ enters, ~ fights target creature you don't control.
- SILENT Circle of Power: Wizards you control get +1/+0 and gain lifelink until end of turn.
- NOOP Molten Psyche: Metalcraft — If you control three or more artifacts, ~ deals damage to each opponent equal to the number of ca
- SILENT Windswift Slice: Target creature you control deals damage equal to its power to target creature you don't control. Create a num
- NOOP Hidden Hideout: {2}, {T}: Target creature you control with a counter on it gains lifelink until end of turn.
- SILENT Thunderwave: 1—9 | ~ deals 3 damage to each creature.
- SILENT Thunderwave: 10—19 | You may choose a creature. ~ deals 3 damage to each creature not chosen this way.
- SILENT Thunderwave: 20 | ~ deals 6 damage to each creature your opponents control.
- NOOP Poison the Blade: Target creature gains deathtouch until end of turn.
- NOOP Sharpshooter Elf: When ~ enters, it deals damage equal to its power to target creature with flying an opponent controls.
- SILENT Kogla, the Titan Ape: When ~ enters, it fights up to one target creature you don't control.
- SILENT Prismatic Strands: Prevent all damage that sources of the color of your choice would deal this turn.
- NOOP Triumph of the Hordes: Until end of turn, creatures you control get +1/+1 and gain trample and infect.
- SILENT Galadhrim Ambush: Prevent all combat damage that would be dealt this turn by non-Elf creatures.
- NOOP Firestorm: ~ deals X damage to each of X targets.
- SILENT Everybody Lives!: All creatures gain hexproof and indestructible until end of turn. Players gain hexproof until end of turn. Pla
- NOOP Crash Through: Creatures you control gain trample until end of turn.
- SILENT Moonmist: Transform all Humans. Prevent all combat damage that would be dealt this turn by creatures other than Werewolv
- NOOP Kogla and Yidaro: When ~ enters, It gains trample and haste until end of turn.
- NOOP Consuming Corruption: ~ deals X damage to target creature or planeswalker and you gain X life, where X is the number of Swamps you c
- NOOP Goblin War Strike: ~ deals damage to target player or planeswalker equal to the number of Goblins you control.
- NOOP Bladebrand: Target creature gains deathtouch until end of turn.

### Classes/level up

71 open lines on 20 cards: PROBE-LIMIT 30, SILENT 2, WAIT 39

- SILENT Artist's Talent: {2}{R}: Level 3
- SILENT Cool but Rude: {1}{R}: Level 3


## Untested open lines (INT-R12): SILENT / NOOP / PARTIAL lines of cards that no test file names
The slice heads above are mostly cards already proven by their own tests (the probe scene cannot see them; rule g). This list is the opposite set: no file in tests/engine or tests/ui mentions the card name, so nothing proves it. 393 lines on 384 cards (SILENT 115, NOOP 76, PARTIAL 202). Round 13 triages these first (probe item or real gap) before briefing card areas.

### untested SILENT (115)
- SILENT Aethermage's Touch: Reveal the top four cards of your library. You may put a creature card from among them onto the battlefield. It gains "At the beginning of y
- SILENT Animal Magnetism: Reveal the top five cards of your library. An opponent chooses a creature card from among them. Put that card onto the battlefield and the r
- SILENT Apex Altisaur: When ~ enters, it fights up to one target creature you don't control.
- SILENT Armor of Shadows: Until end of turn, target creature gets +1/+0 and gains indestructible.
- SILENT Arms of Hadar: Creatures target player controls get -2/-2 until end of turn.
- SILENT Artful Dodge: Target creature can't be blocked this turn.
- SILENT Bilbo's Gambit: Return target spell to its owner's hand. If the gift was promised, players can't cast spells this turn.
- SILENT Break the Ice: Destroy target land that is snow or could produce {C}.
- SILENT Bribery: Search target opponent's library for a creature card and put that card onto the battlefield under your control. Then that player shuffles.
- SILENT Bringer of the Last Gift: When ~ enters, if you cast it, each player sacrifices all other creatures they control. Then each player returns all creature cards from the
- SILENT Burnt Offering: Add X mana in any combination of {B} and/or {R}, where X is the sacrificed creature's mana value.
- SILENT Cacophony Unleashed: When ~ enters, if you cast it, destroy all nonenchantment creatures.
- SILENT Cataclysmic Gearhulk: When ~ enters, each player chooses an artifact, a creature, an enchantment, and a planeswalker from among the nonland permanents they contro
- SILENT Circle of the Land Druid: When ~ enters, you may mill four cards.
- SILENT Citywide Bust: Destroy all creatures with toughness 4 or greater.
- SILENT Clever Concealment: Any number of target nonland permanents you control phase out.
- SILENT Cloudform: When ~ enters, it becomes an Aura with enchant creature. Manifest the top card of your library and attach ~ to it.
- SILENT Coiling Oracle: When ~ enters, reveal the top card of your library. If it's a land card, put it onto the battlefield. Otherwise, put that card into your han
- SILENT Condemn: Put target attacking creature on the bottom of its owner's library. Its controller gains life equal to its toughness.
- SILENT Consign to Dust: Destroy any number of target artifacts and/or enchantments.
- SILENT Crabomination: When ~ enters, target opponent exiles the top card of their library, a card at random from their graveyard, and a card at random from their 
- SILENT Crafty Cutpurse: When ~ enters, each token that would be created under an opponent's control this turn is created under your control instead.
- SILENT Damning Verdict: Destroy all creatures with no counters on them.
- SILENT Danitha, Benalia's Hope: When ~ enters, you may put an Aura or Equipment card from your hand or graveyard onto the battlefield attached to ~.
- SILENT Dawn's Truce: You and permanents you control gain hexproof until end of turn. If the gift was promised, permanents you control also gain indestructible un
- SILENT Deathbringer Regent: When ~ enters, if you cast it from your hand and there are five or more other creatures on the battlefield, destroy all other creatures.
- SILENT Desynchronization: Return each nonland permanent that's not historic to its owner's hand.
- SILENT Devastation Tide: Return all nonland permanents to their owners' hands.
- SILENT Dimir Machinations: Look at the top three cards of target player's library. Exile any number of those cards, then put the rest back in any order.
- SILENT Druid of Purification: When ~ enters, starting with you, each player may choose an artifact or enchantment you don't control. Destroy each permanent chosen this wa
- SILENT Druid's Deliverance: Prevent all combat damage that would be dealt to you this turn. Populate.
- SILENT Eagle Vision: Freerunning {1}{U}
- SILENT Echoing Truth: Return target nonland permanent and all other permanents with the same name as that permanent to their owners' hands.
- SILENT Enter the Enigma: Target creature can't be blocked this turn.
- SILENT Evacuation: Return all creatures to their owners' hands.
- SILENT Everybody Lives!: All creatures gain hexproof and indestructible until end of turn. Players gain hexproof until end of turn. Players can't lose life this turn
- SILENT Everything Comes to Dust: Exile all creatures except those that share a creature type with a creature that convoked ~, all artifacts, and all enchantments.
- SILENT Eyeblight Massacre: Non-Elf creatures get -2/-2 until end of turn.
- SILENT Fiery Fall: Basic landcycling {1}{R}
- SILENT Flare of Fortitude: Until end of turn, your life total can't change, and permanents you control gain hexproof and indestructible.
- SILENT Flood of Tears: Return all nonland permanents to their owners' hands. If you return four or more nontoken permanents you control this way, you may put a per
- SILENT Galadhrim Ambush: Prevent all combat damage that would be dealt this turn by non-Elf creatures.
- SILENT Gathering Stone: When ~ enters and at the beginning of your upkeep, look at the top card of your library. If it's a card of the chosen type, you may reveal i
- SILENT Gaze of Granite: Destroy each nonland permanent with mana value X or less.
- SILENT Genesis Ultimatum: Look at the top five cards of your library. Put any number of permanent cards from among them onto the battlefield and the rest into your ha
- SILENT Ghastly Conscription: Exile all creature cards from target player's graveyard in a face-down pile, shuffle that pile, then manifest those cards.
- SILENT Ghostway: Exile each creature you control. Return those cards to the battlefield under their owner's control at the beginning of the next end step.
- SILENT Gingerbread Cabin: When ~ enters untapped, create a Food token.
- SILENT Grave Scrabbler: When ~ enters, if its madness cost was paid, you may return target creature card from a graveyard to its owner's hand.
- SILENT Grey Host Reinforcements: When ~ enters, exile target player's graveyard. Put a number of +1/+1 counters on ~ equal to the number of creature cards exiled this way.
- SILENT Grisly Salvage: Reveal the top five cards of your library. You may put a creature or land card from among them into your hand. Put the rest into your gravey
- SILENT Hard Evidence: Investigate.
- SILENT Horrific Assault: Target creature you control deals damage equal to its power to target creature or planeswalker you don't control. If you control an Eldrazi,
- SILENT Inevitable Betrayal: Search target opponent's library for a creature card and put that card onto the battlefield under your control. Then that player shuffles.
- SILENT Inventory Management: For each Aura and Equipment you control, you may attach it to a creature you control.
- SILENT Kogla, the Titan Ape: When ~ enters, it fights up to one target creature you don't control.
- SILENT Kruphix's Insight: Reveal the top six cards of your library. Put up to three enchantment cards from among them into your hand and the rest of the revealed card
- SILENT Lens Flare: ~ deals 5 damage to target attacking or blocking creature.
- SILENT Life's Legacy: Draw cards equal to the sacrificed creature's power.
- SILENT Lightform: When ~ enters, it becomes an Aura with enchant creature. Manifest the top card of your library and attach ~ to it.
- SILENT Lobelia, Defender of Bag End: When ~ enters, look at the top card of each opponent's library and exile those cards face down.
- SILENT Lux Cannon: {T}, Remove three charge counters from ~: Destroy target permanent.
- SILENT Lórien Revealed: Islandcycling {1}
- SILENT Majestic Genesis: Reveal the top X cards of your library, where X is the greatest mana value of a commander you own on the battlefield or in the command zone.
- SILENT Massacre Girl: When ~ enters, each other creature gets -1/-1 until end of turn. Whenever a creature dies this turn, each creature other than ~ gets -1/-1 u
- SILENT Meltdown: Destroy each artifact with mana value X or less.
- SILENT Mental Journey: Basic landcycling {1}{U}
- SILENT Migratory Route: Basic landcycling {2}
- SILENT Mists of Lórien: Return target nonland permanent and each other nonland permanent with the same mana value as that permanent to their owners' hands.
- SILENT Moonmist: Transform all Humans. Prevent all combat damage that would be dealt this turn by creatures other than Werewolves and Wolves.
- SILENT Nexus of Fate: If ~ would be put into a graveyard from anywhere, reveal ~ and shuffle it into its owner's library instead.
- SILENT Nightshade Assassin: When ~ enters, you may reveal X black cards in your hand. If you do, target creature gets -X/-X until end of turn.
- SILENT Not Dead After All: Until end of turn, target creature you control gains "When ~ dies, return it to the battlefield tapped under its owner's control, then creat
- SILENT Noxious Ghoul: Whenever ~ or another Zombie enters, all non-Zombie creatures get -1/-1 until end of turn.
- SILENT Overmaster: The next instant or sorcery spell you cast this turn can't be countered.
- SILENT Oversimplify: Exile all creatures. Each player creates a 0/0 green and blue Fractal creature token and puts a number of +1/+1 counters on it equal to the 
- SILENT Peel from Reality: Return target creature you control and target creature you don't control to their owners' hands.
- SILENT Pest Infestation: Destroy up to X target artifacts and/or enchantments. Create twice X 1/1 black and green Pest creature tokens with "When ~ dies, you gain 1 
- SILENT Planar Genesis: Look at the top four cards of your library. You may put a land card from among them onto the battlefield tapped. If you don't, put a card fr
- SILENT Prismatic Strands: Prevent all damage that sources of the color of your choice would deal this turn.
- SILENT Rain of Filth: Until end of turn, lands you control gain "Sacrifice ~: Add {B}."
- SILENT Ravnica at War: Exile all multicolored permanents.
- SILENT Renegade Tactics: Target creature can't block this turn.
- SILENT Reprieve: Return target spell to its owner's hand.
- SILENT Restart Sequence: Freerunning {1}{B}
- SILENT Risen Reef: Whenever ~ or another Elemental you control enters, look at the top card of your library. If it's a land card, you may put it onto the battl
- SILENT River's Rebuke: Return all nonland permanents target player controls to their owner's hand.
- SILENT Rootweaver Druid: When ~ enters, each opponent may search their library for up to three basic land cards. They each put one of those cards onto the battlefiel
- SILENT Runic Repetition: Return target exiled card with flashback you own to your hand.
- SILENT Sanctifier en-Vec: When ~ enters, exile all cards that are black or red from all graveyards.
- SILENT Satyr Wayfinder: When ~ enters, reveal the top four cards of your library. You may put a land card from among them into your hand. Put the rest into your gra
- SILENT Scourge of Fleets: When ~ enters, return each creature your opponents control with toughness X or less to its owner's hand, where X is the number of Islands yo
- SILENT Scurrilous Sentry: Whenever ~ enters or attacks, it connives.
- SILENT Seismic Sense: Look at the top X cards of your library, where X is the number of lands you control. You may reveal a creature or land card from among them 
- SILENT Selfless Safewright: When ~ enters, choose a creature type. Other permanents you control of that type gain hexproof and indestructible until end of turn.
- SILENT Semester's End: Exile any number of target creatures and/or planeswalkers you control. At the beginning of the next end step, return each of them to the bat
- SILENT Slinn Voda, the Rising Deep: When ~ enters, if it was kicked, return all creatures to their owners' hands except for Merfolk, Krakens, Leviathans, Octopuses, and Serpent
- SILENT Slip Through Space: Target creature can't be blocked this turn.
- SILENT Soul of New Phyrexia: {5}, Exile ~ from your graveyard: Permanents you control gain indestructible until end of turn.
- SILENT Spectacular Showdown: Put a double strike counter on target creature, then goad each creature that had a double strike counter put on it this way.
- SILENT Spectral Deluge: Return each creature your opponents control with toughness X or less to its owner's hand, where X is the number of Islands you control.
- SILENT Splinter's Technique: Sneak {1}{B}
- SILENT Stalking Leonin: When ~ enters, secretly choose an opponent.
- SILENT Surgehacker Mech: When ~ enters, it deals damage equal to twice the number of Vehicles you control to target creature or planeswalker an opponent controls.
- SILENT Teferi's Time Twist: Exile target permanent you control. Return that card to the battlefield under its owner's control at the beginning of the next end step. If 
- SILENT Tourach's Canticle: Target opponent reveals their hand. You choose a card from it. That player discards that card, then discards a card at random.
- SILENT Traumatic Visions: Basic landcycling {1}{U}
- SILENT Ultimate Magic: Holy: Permanents you control gain indestructible until end of turn. If ~ was cast from exile, prevent all damage that would be dealt to you this t
- SILENT Upheaval: Return all permanents to their owners' hands.
- SILENT Vanishing Verse: Exile target monocolored permanent.
- SILENT Wave Goodbye: Return each creature without a +1/+1 counter on it to its owner's hand.
- SILENT Whelming Wave: Return all creatures to their owners' hands except for Krakens, Leviathans, Octopuses, and Serpents.
- SILENT Windswift Slice: Target creature you control deals damage equal to its power to target creature you don't control. Create a number of 1/1 green Elf Warrior c
- SILENT Woodfall Primus: When ~ enters, destroy target noncreature permanent.
- SILENT Wrap in Vigor: Regenerate each creature you control.

### untested NOOP (76)
- NOOP Angel of the Dawn: When ~ enters, creatures you control get +1/+1 and gain vigilance until end of turn.
- NOOP Animal Sanctuary: {2}, {T}: Put a +1/+1 counter on target Bird, Cat, Dog, Goat, Ox, or Snake.
- NOOP Arboreal Grazer: When ~ enters, you may put a land card from your hand onto the battlefield tapped.
- NOOP Archaeomancer's Map: When ~ enters, search your library for up to two basic Plains cards, reveal them, put them into your hand, then shuffle.
- NOOP Battle Hymn: Add {R} for each creature you control.
- NOOP Beregond of the Guard: Whenever ~ or another Human you control enters, creatures you control get +1/+1 and gain vigilance until end of turn.
- NOOP Bilbo's Gambit: Gift a Treasure
- NOOP Bladebrand: Target creature gains deathtouch until end of turn.
- NOOP Blur: Exile target creature you control, then return that card to the battlefield under its owner's control.
- NOOP Clone Legion: For each creature target player controls, create a token that's a copy of that creature.
- NOOP Cloud of Faeries: When ~ enters, untap up to two lands.
- NOOP Coiling Rebirth: Gift a card
- NOOP Consuming Corruption: ~ deals X damage to target creature or planeswalker and you gain X life, where X is the number of Swamps you control.
- NOOP Crash Through: Creatures you control gain trample until end of turn.
- NOOP Dark Petition: Spell mastery — If there are two or more instant and/or sorcery cards in your graveyard, add {B}{B}{B}.
- NOOP Dawn's Truce: Gift a card
- NOOP Deploy the Gatewatch: Look at the top seven cards of your library. Put up to two planeswalker cards from among them onto the battlefield. Put the rest on the bott
- NOOP Dizzy Spell: Target creature gets -3/-0 until end of turn.
- NOOP Drillworks Mole: {2}, {T}: Put a +1/+1 counter on ~ and a +1/+1 counter on up to one target commander creature you control.
- NOOP Earthshaker Dreadmaw: When ~ enters, draw a card for each other Dinosaur you control.
- NOOP Elven Ambush: Create a 1/1 green Elf Warrior creature token for each Elf you control.
- NOOP Expedite: Target creature gains haste until end of turn.
- NOOP Feign Death: Until end of turn, target creature gains "When ~ dies, return it to the battlefield tapped under its owner's control with a +1/+1 counter on
- NOOP Fiery Inscription: When ~ enters, the Ring tempts you.
- NOOP Flamekin Village: {R}, {T}: Target creature gains haste until end of turn.
- NOOP Galadriel's Dismissal: Target creature phases out. If ~ was kicked, each creature target player controls phases out instead.
- NOOP Garth One-Eye: {T}: Choose a card name that hasn't been chosen from among Disenchant, Braingeyser, Terror, Shivan Dragon, Regrowth, and Black Lotus. Create
- NOOP Grasslands: {T}, Sacrifice ~: Search your library for a Forest or Plains card, put it onto the battlefield, then shuffle.
- NOOP Hajar, Loyal Bodyguard: Sacrifice ~: Legendary creatures you control get +1/+0 and gain indestructible until end of turn.
- NOOP Hakoda, Selfless Commander: Sacrifice ~: Creatures you control get +0/+5 and gain indestructible until end of turn.
- NOOP Haze of Rage: Creatures you control get +1/+0 until end of turn.
- NOOP Heroes' Podium: {X}, {T}: Look at the top X cards of your library. You may reveal a legendary creature card from among them and put it into your hand. Put t
- NOOP Hidden Hideout: {2}, {T}: Target creature you control with a counter on it gains lifelink until end of turn.
- NOOP Hunting Wilds: Search your library for up to two Forest cards, put them onto the battlefield tapped, then shuffle.
- NOOP Infernal Plunge: Add {R}{R}{R}.
- NOOP Inherited Envelope: When ~ enters, the Ring tempts you.
- NOOP Keep Watch: Draw a card for each attacking creature.
- NOOP Kor Cartographer: When ~ enters, you may search your library for a Plains card, put it onto the battlefield tapped, then shuffle.
- NOOP Level Up: When ~ enters, put a +1/+1 counter on enchanted creature.
- NOOP Long River's Pull: Gift a card
- NOOP Lucid Dreams: Draw X cards, where X is the number of card types among cards in your graveyard.
- NOOP Make a Stand: Creatures you control get +1/+0 and gain indestructible until end of turn.
- NOOP Mana Geyser: Add {R} for each tapped land your opponents control.
- NOOP Marath, Will of the Wild: ~ enters with a number of +1/+1 counters on it equal to the amount of mana spent to cast it.
- NOOP Monstrosity of the Lake: When ~ enters, you may pay {5}. If you do, tap all creatures your opponents control, then put a stun counter on each of those creatures.
- NOOP Moonshaker Cavalry: When ~ enters, creatures you control gain flying and get +X/+X until end of turn, where X is the number of creatures you control.
- NOOP Nissa's Pilgrimage: Search your library for up to two basic Forest cards, reveal those cards, and put one onto the battlefield tapped and the rest into your han
- NOOP Nissa's Pilgrimage: Spell mastery — If there are two or more instant and/or sorcery cards in your graveyard, search your library for up to three basic Forest ca
- NOOP Outcaster Trailblazer: When ~ enters, add one mana of any color.
- NOOP Palinchron: When ~ enters, untap up to seven lands.
- NOOP Patron of the Valiant: When ~ enters, put a +1/+1 counter on each creature you control with a +1/+1 counter on it.
- NOOP Perch Protection: Gift an extra turn
- NOOP Pippin, Guard of the Citadel: {T}: Another target creature you control gains protection from the card type of your choice until end of turn.
- NOOP Poison the Blade: Target creature gains deathtouch until end of turn.
- NOOP Preposterous Proportions: Creatures you control get +10/+10 and gain vigilance until end of turn.
- NOOP Restoration Magic: • Cure — {0} — Target permanent gains hexproof and indestructible until end of turn.
- NOOP Sakura-Tribe Scout: {T}: You may put a land card from your hand onto the battlefield.
- NOOP Satsuki, the Living Lore: {T}: Put a lore counter on each Saga you control. Activate only as a sorcery.
- NOOP Sazacap's Brew: Gift a tapped Fish
- NOOP Selfless Savior: Sacrifice ~: Another target creature you control gains indestructible until end of turn.
- NOOP Sinister Starfish: {T}: Surveil 1.
- NOOP Soaring Seacliff: When ~ enters, target creature gains flying until end of turn.
- NOOP Songs of the Damned: Add {B} for each creature card in your graveyard.
- NOOP Soul of New Phyrexia: {5}: Permanents you control gain indestructible until end of turn.
- NOOP Spectacular Spider-Man: {1}, Sacrifice ~: Creatures you control gain hexproof and indestructible until end of turn.
- NOOP Starfall Invocation: Gift a card
- NOOP Storm God's Oracle: {1}: ~ gets +1/-1 until end of turn.
- NOOP Strength of Will: Until end of turn, target creature you control gains indestructible and "Whenever ~ is dealt damage, put that many +1/+1 counters on it."
- NOOP Sweet-Gum Recluse: When ~ enters, put three +1/+1 counters on each of any number of target creatures that entered this turn.
- NOOP Théoden, King of Rohan: Whenever ~ or another Human you control enters, target creature gains double strike until end of turn.
- NOOP Tower Defense: Creatures you control get +0/+5 and gain reach until end of turn.
- NOOP Wear Down: Gift a card
- NOOP Yasharn, Implacable Earth: When ~ enters, search your library for a basic Forest card and a basic Plains card, reveal those cards, put them into your hand, then shuffl
- NOOP Yavimaya Dryad: When ~ enters, you may search your library for a Forest card, put it onto the battlefield tapped under target player's control, then shuffle
- NOOP You Meet in a Tavern: Creatures you control get +2/+2 until end of turn.
- NOOP Your Temple Is Under Attack: Creatures you control gain indestructible until end of turn.

### untested PARTIAL (202)
- PARTIAL Abstruse Appropriation: Exile target nonland permanent. You may cast that card for as long as it remains exiled, and you may spend colorless mana as though it were 
- PARTIAL Agent of the Iron Throne: Commander creatures you own have "Whenever an artifact or creature you control is put into a graveyard from the battlefield, each opponent l
- PARTIAL Agent of the Shadow Thieves: Commander creatures you own have "Whenever ~ attacks a player, if no opponent has more life than that player, put a +1/+1 counter on ~. It g
- PARTIAL And They Shall Know No Fear: Choose a creature type. Pirate creatures you control get +1/+0 and gain indestructible until end of turn.
- PARTIAL Apprentice Necromancer: {B}, {T}, Sacrifice ~: Return target creature card from your graveyard to the battlefield. That creature gains haste. At the beginning of th
- PARTIAL Argent Dais: {2}, {T}, Remove two oil counters from ~: Exile another target nonland permanent. Its controller draws two cards.
- PARTIAL Ashling the Pilgrim: {1}{R}: Put a +1/+1 counter on Ashling. If this is the third time this ability has resolved this turn, remove all +1/+1 counters from Ashlin
- PARTIAL Atzocan Seer: Sacrifice ~: Return target Dinosaur card from your graveyard to your hand.
- PARTIAL Audacious Reshapers: {T}, Sacrifice an artifact: Reveal cards from the top of your library until you reveal an artifact card. Put that card onto the battlefield 
- PARTIAL Benthic Anomaly: When you cast ~, for each opponent, choose a creature that player controls. Create a token that's a copy of one of those creatures, except i
- PARTIAL Blazing Rootwalla: {R}: ~ gets +2/+0 until end of turn. Activate only once each turn.
- PARTIAL Blazing Sunsteel: Equipped creature gets +1/+0 for each opponent you have.
- PARTIAL Blinkmoth Nexus: {1}, {T}: Target Blinkmoth creature gets +1/+1 until end of turn.
- PARTIAL Bloodtracker: {B}, Pay 2 life: Put a +1/+1 counter on ~.
- PARTIAL Bone-Cairn Butcher: Attacking tokens you control have deathtouch.
- PARTIAL Bonecaller Cleric: {3}{B}, Sacrifice ~: Return target creature card from your graveyard to the battlefield. Activate only as a sorcery.
- PARTIAL Bootleggers' Stash: Lands you control have "{T}: Create a Treasure token."
- PARTIAL Brainstone: {2}, {T}, Sacrifice ~: Draw three cards, then put two cards from your hand on top of your library in any order.
- PARTIAL Breya's Apprentice: {T}, Sacrifice an artifact: Exile the top card of your library. Until the end of your next turn, you may play that card.
- PARTIAL Breya's Apprentice: {T}, Sacrifice an artifact: Target creature gets +2/+0 until end of turn.
- PARTIAL Budoka Gardener // Dokai, Weaver of Life: {T}: You may put a land card from your hand onto the battlefield. If you control ten or more lands, flip ~.
- PARTIAL Burning Anger: Enchanted creature has "{T}: ~ deals damage equal to its power to any target."
- PARTIAL Call the Spirit Dragons: At the beginning of your upkeep, for each color, put a +1/+1 counter on a Dragon you control of that color. If you put +1/+1 counters on fiv
- PARTIAL Candlekeep Sage: Commander creatures you own have "When ~ enters or leaves the battlefield, draw a card."
- PARTIAL Capricious Sliver: Sliver creatures you control have "Whenever ~ deals combat damage to a player, exile the top card of your library. You may play that card th
- PARTIAL Capricopian: {2}: Put a +1/+1 counter on ~, then you may reselect which player ~ is attacking. Only the player ~ is attacking may activate this ability a
- PARTIAL Chivalric Alliance: {2}, Discard a card: Create a 2/2 white and blue Knight creature token with vigilance.
- PARTIAL Clan Crafter: Commander creatures you own have "{2}, Sacrifice an artifact: Put a +1/+1 counter on ~ and draw a card."
- PARTIAL Clavileño, First of the Blessed: Whenever you attack, target attacking Vampire that isn't a Demon becomes a Demon in addition to its other types. It gains "When ~ dies, draw
- PARTIAL Cloakwood Hermit: Commander creatures you own have "At the beginning of your end step, if a creature card was put into your graveyard from anywhere this turn,
- PARTIAL Combine Chrysalis: {2}{G}{U}, {T}, Sacrifice a token: Create a 4/4 green Beast creature token. Activate only as a sorcery.
- PARTIAL Cryogen Relic: {1}{U}, Sacrifice ~: Put a stun counter on up to one target tapped creature.
- PARTIAL Defiant Salvager: Sacrifice an artifact or creature: Put a +1/+1 counter on ~. Activate only as a sorcery.
- PARTIAL Dionus, Elvish Archdruid: Elves you control have "Whenever ~ becomes tapped during your turn, untap it and put a +1/+1 counter on it. This ability triggers only once 
- PARTIAL Doomed Necromancer: {B}, {T}, Sacrifice ~: Return target creature card from your graveyard to the battlefield.
- PARTIAL Dragon Cultist: Commander creatures you own have "At the beginning of your end step, if a source you controlled dealt 5 or more damage this turn, create a 4
- PARTIAL Dragon Mantle: Enchanted creature has "{R}: ~ gets +1/+0 until end of turn."
- PARTIAL Drumbellower: Untap all creatures you control during each other player's untap step.
- PARTIAL Eden, Seat of the Sanctum: {5}, {T}: Mill two cards. Then you may sacrifice ~. When you do, return another target permanent card from your graveyard to your hand.
- PARTIAL Elder Brain: Whenever ~ attacks a player, exile all cards from that player's hand, then they draw that many cards. You may play lands and cast spells fro
- PARTIAL Elrond of the White Council: Secret council — When ~ enters, each player secretly votes for fellowship or aid, then those votes are revealed. For each fellowship vote, t
- PARTIAL Esper Origins // Summon: Esper Maduin: Surveil 2. You gain 2 life. If ~ was cast from a graveyard, exile it, then put it onto the battlefield transformed under its owner's control
- PARTIAL Extruder: Sacrifice an artifact: Put a +1/+1 counter on target creature.
- PARTIAL Faldorn, Dread Wolf Herald: {1}, {T}, Discard a card: Exile the top card of your library. You may play it this turn.
- PARTIAL Feywild Visitor: Commander creatures you own have "Whenever one or more nontoken creatures you control deal combat damage to a player, you create a 1/1 blue 
- PARTIAL Field-Tested Frying Pan: Equipped creature has "Whenever you gain life, ~ gets +X/+X until end of turn, where X is the amount of life you gained."
- PARTIAL Filigree Vector: {1}, {T}, Sacrifice another artifact: Proliferate.
- PARTIAL Fires of Yavimaya: Sacrifice ~: Target creature gets +2/+2 until end of turn.
- PARTIAL Firion, Wild Rose Warrior: Whenever a nontoken Equipment you control enters, create a token that's a copy of it, except it has "~'s equip abilities cost {2} less to ac
- PARTIAL Fodder Tosser: {T}, Discard a card: ~ deals 2 damage to target player or planeswalker.
- PARTIAL Folk Hero: Commander creatures you own have "Whenever you cast a spell that shares a creature type with ~, draw a card. This ability triggers only once
- PARTIAL Fungal Plots: Sacrifice two Saprolings: You gain 2 life and draw a card.
- PARTIAL Fungal Plots: {1}{G}, Exile a creature card from your graveyard: Create a 1/1 green Saproling creature token.
- PARTIAL Galadriel, Elven-Queen: Will of the council — At the beginning of combat on your turn, if another Elf entered the battlefield under your control this turn, starting
- PARTIAL Ghen, Arcanum Weaver: {R}{W}{B}, {T}, Sacrifice an enchantment: Return target enchantment card from your graveyard to the battlefield.
- PARTIAL Ghost-Lit Drifter: {2}{U}: Another target creature gains flying until end of turn.
- PARTIAL Gilt-Blade Prowler: {1}, {T}, Pay 1 life: Draw a card. Activate only if you've discarded a card this turn.
- PARTIAL Glimmer Bairn: Sacrifice a token: ~ gets +2/+2 until end of turn.
- PARTIAL Gluntch, the Bestower: At the beginning of your end step, choose a player. They put two +1/+1 counters on a creature they control. Choose a second player to draw a
- PARTIAL Golem Artisan: {2}: Target artifact creature gains your choice of flying, trample, or haste until end of turn.
- PARTIAL Golem Artisan: {2}: Target artifact creature gets +1/+1 until end of turn.
- PARTIAL Grave Researcher // Reanimate: At the beginning of your upkeep, surveil 1. Then if there are three or more creature cards in your graveyard, ~ becomes prepared.
- PARTIAL Grimoire of the Dead: {1}, {T}, Discard a card: Put a study counter on ~.
- PARTIAL Guild Artisan: Commander creatures you own have "Whenever ~ attacks a player, if no opponent has more life than that player, you create two Treasure tokens
- PARTIAL Hammer of Purphoros: {2}{R}, {T}, Sacrifice a land: Create a 3/3 colorless Golem enchantment artifact creature token.
- PARTIAL Hardy Outlander: Commander creatures you own have "Whenever ~ attacks a player, if no opponent has more life than that player, another target creature you co
- PARTIAL Haunted Fengraf: {3}, {T}, Sacrifice ~: Return a creature card at random from your graveyard to your hand.
- PARTIAL Heartbeat of Spring: Whenever a player taps a land for mana, that player adds one mana of any type that land produced.
- PARTIAL Hearthhull, the Worldseed: Whenever you sacrifice a land, each opponent loses 2 life.
- PARTIAL Hedron Detonator: {T}, Sacrifice two artifacts: Exile the top card of your library. You may play that card this turn.
- PARTIAL Hell Mongrel: Discard a card: ~ gets +1/+1 until end of turn.
- PARTIAL Hellkite Igniter: {1}{R}: ~ gets +X/+0 until end of turn, where X is the number of artifacts you control.
- PARTIAL Hollowhead Sliver: Sliver creatures you control have "{T}, Discard a card: Draw a card."
- PARTIAL Hydra Trainer: You may exert ~ as it attacks. When you do, target creature gets +X/+X until end of turn, where X is the number of counters on permanents yo
- PARTIAL Idolized: Enchanted creature has "Whenever ~ attacks alone, it gets +X/+X until end of turn, where X is the number of nonland permanents you control."
- PARTIAL Illusionist's Gambit: Remove all attacking creatures from combat and untap them. After this phase, there is an additional combat phase. Each of those creatures at
- PARTIAL Inspiring Statuary: Nonartifact spells you cast have improvise.
- PARTIAL Investigator's Journal: {2}, {T}, Remove a suspect counter from ~: Draw a card.
- PARTIAL Invigorating Hot Spring: Remove a +1/+1 counter from ~: Put a +1/+1 counter on target creature you control. Activate only as a sorcery and only once each turn.
- PARTIAL Isolated Watchtower: {2}, {T}: Scry 1, then you may reveal the top card of your library. If a basic land card is revealed this way, put it onto the battlefield t
- PARTIAL Jazal Goldmane: {3}{W}{W}: Attacking creatures you control get +X/+X until end of turn, where X is the number of attacking creatures.
- PARTIAL Jill, Shiva's Dominant // Shiva, Warden of Ice: III — Cold Snap — Tap all lands your opponents control. Exile ~, then return it to the battlefield .
- PARTIAL Jolene, the Plunder Queen: Sacrifice five Treasures: Put five +1/+1 counters on ~.
- PARTIAL Jon Irenicus, Shattered One: At the beginning of your end step, target opponent gains control of up to one target creature you control. Put two +1/+1 counters on it and 
- PARTIAL Journey to Eternity // Atzal, Cave of Eternity: {3}{B}{G}, {T}: Return target creature card from your graveyard to the battlefield.
- PARTIAL Jumbo Cactuar: 10,000 Needles — Whenever ~ attacks, it gets +9999/+0 until end of turn.
- PARTIAL Kenku Artificer: Homunculus Servant — When ~ enters, put three +1/+1 counters on up to one target noncreature artifact. That artifact becomes a 0/0 Homunculu
- PARTIAL Knight of the Ebon Legion: {2}{B}: ~ gets +3/+3 and gains deathtouch until end of turn.
- PARTIAL Level Up: Enchanted creature has "Whenever ~ attacks, double the number of +1/+1 counters on it. Then if it has power 10 or greater, draw a card."
- PARTIAL Light of Promise: Enchanted creature has "Whenever you gain life, put that many +1/+1 counters on ~."
- PARTIAL Liliana, Heretical Healer // Liliana, Defiant Necromancer: Whenever another nontoken creature you control dies, exile ~, Heretical Healer, then return her to the battlefield transformed under her own
- PARTIAL Lunar Convocation: {1}{B}, Pay 2 life: Draw a card.
- PARTIAL Lupinflower Village: {1}{W}, {T}, Sacrifice ~: Look at the top six cards of your library. You may reveal a Bat, Bird, Mouse, or Rabbit card from among them and p
- PARTIAL Luxior, Giada's Gift: Equipped creature gets +1/+1 for each counter on it.
- PARTIAL Magister of Worth: Will of the council — When ~ enters, starting with you, each player votes for grace or condemnation. If grace gets more votes, each player r
- PARTIAL Magma Opus: ~ deals 4 damage divided as you choose among any number of targets. Tap two target permanents. Create a 4/4 blue and red Elemental creature 
- PARTIAL Makeshift Munitions: {1}, Sacrifice an artifact or creature: ~ deals 1 damage to any target.
- PARTIAL Marauding Raptor: Whenever another creature you control enters, ~ deals 2 damage to it. If a Dinosaur is dealt damage this way, ~ gets +2/+0 until end of turn
- PARTIAL Mari, the Killing Quill: Assassins, Mercenaries, and Rogues you control have deathtouch and "Whenever ~ deals combat damage to a player, you may remove a hit counter
- PARTIAL Marionette Master: Whenever an artifact you control is put into a graveyard from the battlefield, target opponent loses life equal to ~'s power.
- PARTIAL Marrow-Gnawer: {T}, Sacrifice a Rat: Create X 1/1 black Rat creature tokens, where X is the number of Rats you control.
- PARTIAL Master of Ceremonies: At the beginning of your upkeep, each opponent chooses money, friends, or secrets. For each player who chose money, you and that player each
- PARTIAL Mavren Fein, Dusk Apostle: Whenever one or more nontoken Vampires you control attack, create a 1/1 white Vampire creature token with lifelink.
- PARTIAL Monstrous Rage: Target creature gets +2/+0 until end of turn. Create a Monster Role token attached to it.
- PARTIAL Moria Scavenger: {T}, Discard a card: Draw a card. If the discarded card was a creature card, amass Orcs 1.
- PARTIAL Myr Scrapling: Sacrifice ~: Put a +1/+1 counter on target creature.
- PARTIAL Necrotic Hex: Each player sacrifices six creatures of their choice. You create six tapped 2/2 black Zombie creature tokens.
- PARTIAL Necrotic Sliver: All Slivers have "{3}, Sacrifice ~: Destroy target permanent."
- PARTIAL Nemata, Primeval Warden: {1}{B}, Sacrifice two Saprolings: Draw a card.
- PARTIAL Nemata, Primeval Warden: {G}, Sacrifice a Saproling: ~ gets +2/+2 until end of turn.
- PARTIAL Nerd Rage: Enchanted creature has "You have no maximum hand size" and "Whenever ~ attacks, if you have ten or more cards in hand, it gets +10/+10 until
- PARTIAL Noble Heritage: Commander creatures you own have "When ~ enters and at the beginning of your upkeep, each player may put two +1/+1 counters on a creature th
- PARTIAL Noble's Purse: {T}, Remove a coin counter from ~: Create a Treasure token.
- PARTIAL Null Caller: {3}{B}, Exile a creature card from your graveyard: Create a tapped 2/2 black Zombie creature token.
- PARTIAL Nylea, God of the Hunt: {3}{G}: Target creature gets +2/+2 until end of turn.
- PARTIAL Onakke Oathkeeper: {4}{W}{W}, Exile ~ from your graveyard: Return target planeswalker card from your graveyard to the battlefield.
- PARTIAL Osgir, the Reconstructor: {1}, Sacrifice an artifact: Target creature you control gets +2/+0 until end of turn.
- PARTIAL Out of Time: When ~ enters, untap all creatures, then those creatures phase out until ~ leaves the battlefield. Put a time counter on ~ for each creature
- PARTIAL Oviya, Automech Artisan: {G}, {T}: You may put a creature or Vehicle card from your hand onto the battlefield. If you put an artifact onto the battlefield this way, 
- PARTIAL Passionate Archaeologist: Commander creatures you own have "Whenever you cast a spell from exile, ~ deals damage equal to that spell's mana value to target opponent."
- PARTIAL Patchwork Gnomes: Discard a card: Regenerate ~.
- PARTIAL Perch Protection: Create four 2/2 blue Bird creature tokens with flying. If the gift was promised, all permanents you control phase out, and until your next t
- PARTIAL Pia Nalaar: {1}{R}: Target artifact creature gets +1/+0 until end of turn.
- PARTIAL Pippin, Warden of Isengard: {T}, Sacrifice four Foods: Other creatures you control get +3/+3 and gain haste until end of turn. Activate only as a sorcery.
- PARTIAL Port of Karfell: {3}{U}{B}{B}, {T}, Sacrifice ~: Mill four cards, then return a creature card from your graveyard to the battlefield tapped.
- PARTIAL Predatory Rampage: Creatures you control get +3/+3 until end of turn. Each creature your opponents control blocks this turn if able.
- PARTIAL Pseudodragon Familiar: {2}{U}: Target creature gains flying until end of turn.
- PARTIAL Pyre of Heroes: {2}, {T}, Sacrifice a creature: Search your library for a creature card that shares a creature type with the sacrificed creature and has man
- PARTIAL Quest for the Necropolis: {5}{B}, Sacrifice ~: Put target creature card from a graveyard onto the battlefield under your control. This ability costs {1} less to activ
- PARTIAL Rabble Rousing: Whenever you attack with one or more creatures, create that many 1/1 green and white Citizen creature tokens. Then if you control ten or mor
- PARTIAL Raggadragga, Goreguts Boss: Whenever you cast a spell, if at least seven mana was spent to cast it, untap target creature. It gets +7/+7 and gains trample until end of 
- PARTIAL Ral and the Implicit Maze: II — You may discard a card. If you do, exile the top two cards of your library. You may play them until the end of your next turn.
- PARTIAL Ramunap Ruins: {2}{R}{R}, {T}, Sacrifice a Desert: ~ deals 2 damage to each opponent.
- PARTIAL Realm Seekers: {2}{G}, Remove a +1/+1 counter from ~: Search your library for a land card, reveal it, put it into your hand, then shuffle.
- PARTIAL Relentless Assault: Untap all creatures that attacked this turn. After this main phase, there is an additional combat phase followed by an additional main phase
- PARTIAL Renowned Weaponsmith: {U}, {T}: Search your library for a card named Heart-Piercer Bow or Vial of Dragonfire, reveal it, put it into your hand, then shuffle.
- PARTIAL Repulsive Mutation: Put X +1/+1 counters on target creature you control. Then counter up to one target spell unless its controller pays mana equal to the greate
- PARTIAL Repurposing Bay: {2}, {T}, Sacrifice another artifact: Search your library for an artifact card with mana value equal to 1 plus the sacrificed artifact's man
- PARTIAL Retrofitter Foundry: {1}, {T}, Sacrifice a Servo: Create a 1/1 colorless Thopter artifact creature token with flying.
- PARTIAL Retrofitter Foundry: {T}, Sacrifice a Thopter: Create a 4/4 colorless Construct artifact creature token.
- PARTIAL Rhonas the Indomitable: {2}{G}: Another target creature gets +2/+0 and gains trample until end of turn.
- PARTIAL Righteous Authority: Enchanted creature gets +1/+1 for each card in its controller's hand.
- PARTIAL Scourge of the Throne: Whenever ~ attacks for the first time each turn, if it's attacking the player with the most life or tied for most life, untap all attacking 
- PARTIAL Scuttletide: {1}, Discard a card: Create a 0/3 blue Crab creature token.
- PARTIAL Seal of Removal: Sacrifice ~: Return target creature to its owner's hand.
- PARTIAL Search for Azcanta // Azcanta, the Sunken Ruin: {2}{U}, {T}: Look at the top four cards of your library. You may reveal a noncreature, nonland card from among them and put it into your han
- PARTIAL Seize the Day: Untap target creature. After this main phase, there is an additional combat phase followed by an additional main phase.
- PARTIAL Shilgengar, Sire of Famine: Sacrifice another creature: Create a Blood token. If you sacrificed an Angel this way, create a number of Blood tokens equal to its toughnes
- PARTIAL Skarrg, the Rage Pits: {R}{G}, {T}: Target creature gets +1/+1 and gains trample until end of turn.
- PARTIAL Skullwinder: When ~ enters, return target card from your graveyard to your hand, then choose an opponent. That player returns a card from their graveyard
- PARTIAL Smothering Abomination: Whenever you sacrifice a creature, draw a card.
- PARTIAL Soul of Zendikar: {3}{G}{G}, Exile ~ from your graveyard: Create a 3/3 green Beast creature token.
- PARTIAL Sparkshaper Visionary: At the beginning of combat on your turn, choose any number of target planeswalkers you control. Until end of turn, they become 3/3 blue Bird
- PARTIAL Spawning Grounds: Enchanted land has "{T}: Create a 5/5 green Beast creature token with trample."
- PARTIAL Spawning Pit: Sacrifice a creature: Put a charge counter on ~.
- PARTIAL Spawning Pit: {1}, Remove two charge counters from ~: Create a 2/2 colorless Spawn artifact creature token.
- PARTIAL Spectacular Spider-Man: {1}: ~ gains flying until end of turn.
- PARTIAL Starfall Invocation: Destroy all creatures. If the gift was promised, return a creature card put into your graveyard this way to the battlefield under your contr
- PARTIAL Stensian Sanguinist // Exsanguinate: Whenever you attack, target creature gains deathtouch until end of turn. Whenever that creature deals combat damage to a player this combat,
- PARTIAL Stocking the Pantry: {2}, Remove a supply counter from ~: Draw a card.
- PARTIAL Stoneforge Masterwork: Equipped creature gets +1/+1 for each other creature you control that shares a creature type with it.
- PARTIAL Stonehewer Giant: {1}{W}, {T}: Search your library for an Equipment card, put it onto the battlefield, attach it to a creature you control, then shuffle.
- PARTIAL Street Urchin: Commander creatures you own have "{1}, Sacrifice another creature or an artifact: ~ deals 1 damage to any target."
- PARTIAL Sunset Pyramid: {2}, {T}, Remove a brick counter from ~: Draw a card.
- PARTIAL Suppression Ray // Orderly Plaza: Tap all creatures target player controls. You may pay any amount of {E}. If you do, choose up to that many creatures tapped this way. Put a 
- PARTIAL Surge to Victory: Exile target instant or sorcery card from your graveyard. Creatures you control get +X/+0 until end of turn, where X is that card's mana val
- PARTIAL Sword of the Squeak: Equipped creature gets +1/+1 for each creature you control with base power or toughness 1.
- PARTIAL Sylvan Offering: Choose an opponent. You and that player each create X 1/1 green Elf Warrior creature tokens.
- PARTIAL Sylvan Offering: Choose an opponent. You and that player each create an X/X green Treefolk creature token.
- PARTIAL Take the Bait: Prevent all combat damage that would be dealt to you and planeswalkers you control this turn. Untap all attacking creatures and goad them. A
- PARTIAL Tavern Brawler: Commander creatures you own have "At the beginning of your upkeep, exile the top card of your library. ~ gets +X/+0 until end of turn, where
- PARTIAL Teachings of the Kirin // Kirin-Touched Orochi: Whenever ~ attacks, Exile target noncreature card from a graveyard. When you do, put a +1/+1 counter on target creature you control.
- PARTIAL The Gitrog, Ravenous Ride: Whenever ~ deals combat damage to a player, you may sacrifice a creature that saddled it this turn. If you do, draw X cards, then put up to 
- PARTIAL The Kami War // O-Kagachi Made Manifest: Whenever ~ attacks, defending player chooses a nonland card in your graveyard. Return that card to your hand. ~ gets +X/+0 until end of turn
- PARTIAL The Second Doctor: How Civil of You — At the beginning of your end step, each player may draw a card. Each opponent who does can't attack you or permanents you
- PARTIAL The Underworld Cookbook: {4}, {T}, Sacrifice ~: Return target creature card from your graveyard to your hand.
- PARTIAL The Underworld Cookbook: {T}, Discard a card: Create a Food token.
- PARTIAL Thornvault Forager: {3}{G}, {T}: Search your library for a Squirrel card, reveal it, put it into your hand, then shuffle.
- PARTIAL Throne of Geth: {T}, Sacrifice an artifact: Proliferate.
- PARTIAL Timberwatch Elf: {T}: Target creature gets +X/+X until end of turn, where X is the number of Elves on the battlefield.
- PARTIAL Titan of Eternal Fire: Each Human creature you control has "{R}, {T}: ~ deals 1 damage to any target."
- PARTIAL Toralf, God of Fury // Toralf's Hammer: Equipped creature has "{1}{R}, {T}, Unattach ~: It deals 3 damage to any target. Return ~ to its owner's hand."
- PARTIAL Tyvar, the Pummeler: {3}{G}{G}: Creatures you control get +X/+X until end of turn, where X is the greatest power among creatures you control.
- PARTIAL Ultron, Artificial Malevolence: Whenever another nontoken artifact you control enters, you may pay {2}. If you do, create a token that's a copy of it. If the token isn't a 
- PARTIAL Varina, Lich Queen: {2}, Exile two cards from your graveyard: Create a tapped 2/2 black Zombie creature token.
- PARTIAL Venat, Heart of Hydaelyn // Hydaelyn, the Mothercrystal: Blessing of Light — At the beginning of combat on your turn, put a +1/+1 counter on another target creature you control. Until your next tur
- PARTIAL Veteran Soldier: Commander creatures you own have "Whenever ~ attacks a player, if no opponent has more life than that player, for each opponent, create a 1/
- PARTIAL Viashino Lashclaw: {T}, Discard a card: Creatures you control gain haste until end of turn.
- PARTIAL Viridian Longbow: Equipped creature has "{T}: ~ deals 1 damage to any target."
- PARTIAL Warmonger Hellkite: {1}{R}: Attacking creatures get +1/+0 until end of turn.
- PARTIAL Wear Down: Destroy target artifact or enchantment. If the gift was promised, instead destroy two target artifacts and/or enchantments.
- PARTIAL Well Rested: Enchanted creature has "Whenever ~ becomes untapped, put two +1/+1 counters on it, then you gain 2 life and draw a card. This ability trigge
- PARTIAL Whisper, Blood Liturgist: {T}, Sacrifice two creatures: Return target creature card from your graveyard to the battlefield.
- PARTIAL Wildheart Invoker: {8}: Target creature gets +5/+5 and gains trample until end of turn.
- PARTIAL Wither and Bloom: {1}{B}, Exile ~ from your graveyard: Put a +1/+1 counter on target creature you control. Activate only as a sorcery.
- PARTIAL World at War: After the second main phase this turn, there's an additional combat phase followed by an additional main phase. At the beginning of that com
- PARTIAL Xantcha, Sleeper Agent: {3}: ~'s controller loses 2 life and you draw a card. Any player may activate this ability.
- PARTIAL Xu-Ifit, Osteoharmonist: {T}: Return target creature card from your graveyard to the battlefield. It's a Skeleton in addition to its other types and has no abilities
- PARTIAL Yes Man, Personal Securitron: {T}: Target opponent gains control of ~. When they do, you draw two cards and put a quest counter on ~. Activate only during your turn.
- PARTIAL You Look Upon the Tarrasque: Target creature gets +5/+5 and gains indestructible until end of turn. All creatures your opponents control able to block that creature this
- PARTIAL Yusri, Fortune's Flame: Whenever ~ attacks, choose a number between 1 and 5. Flip that many coins. For each flip you win, draw a card. For each flip you lose, ~ dea
- PARTIAL Zabaz, the Glimmerwasp: {W}: ~ gains flying until end of turn.
