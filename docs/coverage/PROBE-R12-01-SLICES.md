# Probe round 12 part 7 (R12-01)

Run with `node tools/engine/probe-slices.js --before DIR --after DIR --md FILE` (DIRs hold the four shard `.jsonl` files of `oracle-probe.js --all-cards`).

| | before (v344 probe) | after (R12-01 probe + oracle emit) |
|---|---|---|
| cards | 7393 | 7393 |
| open lines | 5374 | 5228 |
| cards with an open line | 3987 | 3882 |
| open lines by verdict | COND 11, IGNORED 586, NOOP 418, PARTIAL 338, PLAY-PERMISSION 2, PROBE-LIMIT 754, SILENT 215, WAIT 3050 | COND 8, IGNORED 586, NOOP 266, PARTIAL 338, PLAY-PERMISSION 3, PROBE-LIMIT 751, SILENT 213, WAIT 3063 |
| EXECUTED lines | EXECUTED 2360, EXECUTED(scene) 720 | EXECUTED 2460, EXECUTED(scene) 768 |

"Open" = SILENT, NOOP, IGNORED, PARTIAL, UNREAD, PROBE-LIMIT, WAIT, COND, ERROR, HANG, PLAY-PERMISSION. An area is matched by keywords on the card type and the Oracle line, so one line can sit in several areas.

## Slices (actionable verdicts first: SILENT, NOOP, ERROR, HANG, PLAY-PERMISSION; then PARTIAL / IGNORED / PROBE-LIMIT / WAIT counts)

### battles

8 open lines on 6 cards: IGNORED 2, WAIT 6


### Pod reach/removal

709 open lines on 654 cards: IGNORED 35, NOOP 4, PARTIAL 31, PROBE-LIMIT 53, SILENT 29, WAIT 557

- SILENT Season of Loss: {P} — Each player sacrifices a creature of their choice.
- SILENT Season of Loss: {P}{P}{P} — Each opponent loses X life, where X is the number of creature cards in your graveyard.
- NOOP Jeska's Will: • Add {R} for each card in target opponent's hand.
- NOOP Molten Psyche: Metalcraft — If you control three or more artifacts, ~ deals damage to each opponent equal to the number of ca
- SILENT Bringer of the Last Gift: When ~ enters, if you cast it, each player sacrifices all other creatures they control. Then each player retur
- NOOP Sharpshooter Elf: When ~ enters, it deals damage equal to its power to target creature with flying an opponent controls.
- SILENT Sepulchral Primordial: When ~ enters, for each opponent, you may put up to one target creature card from that player's graveyard onto
- SILENT Gonti, Lord of Luxury: When ~ enters, look at the top four cards of target opponent's library, exile one of them face down, then put 
- SILENT Burning-Rune Demon: When ~ enters, you may search your library for exactly two cards not named ~ that have different names. If you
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

124 open lines on 121 cards: IGNORED 11, NOOP 1, PARTIAL 4, PROBE-LIMIT 14, SILENT 3, WAIT 91

- NOOP Isochron Scepter: {2}, {T}: You may copy the exiled card. If you do, you may cast the copy without paying its mana cost.
- SILENT Avatar's Wrath: Until your next turn, your opponents can't cast spells from anywhere other than their hands.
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

853 open lines on 738 cards: IGNORED 88, NOOP 36, PARTIAL 80, PROBE-LIMIT 87, SILENT 17, WAIT 545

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

696 open lines on 655 cards: IGNORED 79, NOOP 21, PARTIAL 49, PROBE-LIMIT 50, SILENT 20, WAIT 477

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

