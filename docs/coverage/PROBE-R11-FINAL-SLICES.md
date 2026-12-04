# Probe round 11 final (INT-R11): v338 engine vs merged round-11 engine, for the round-12 briefs

Run with `node tools/engine/probe-slices.js --before DIR --after DIR --md FILE` (DIRs hold the four shard `.jsonl` files of `oracle-probe.js --all-cards`).

| | before (v338 engine; R11-06 tool) | after (merge-r11 engine; R11-06 tool) |
|---|---|---|
| cards | 7386 | 7386 |
| open lines | 5383 | 5373 |
| cards with an open line | 3996 | 3985 |
| open lines by verdict | COND 11, IGNORED 587, NOOP 419, PARTIAL 337, PLAY-PERMISSION 2, PROBE-LIMIT 754, SILENT 226, WAIT 3047 | COND 11, IGNORED 587, NOOP 418, PARTIAL 338, PLAY-PERMISSION 2, PROBE-LIMIT 754, SILENT 214, WAIT 3049 |
| EXECUTED lines | EXECUTED 2343, EXECUTED(scene) 721 | EXECUTED 2354, EXECUTED(scene) 720 |

"Open" = SILENT, NOOP, IGNORED, PARTIAL, UNREAD, PROBE-LIMIT, WAIT, COND, ERROR, HANG, PLAY-PERMISSION. An area is matched by keywords on the card type and the Oracle line, so one line can sit in several areas.

## Slices (actionable verdicts first: SILENT, NOOP, ERROR, HANG, PLAY-PERMISSION; then PARTIAL / IGNORED / PROBE-LIMIT / WAIT counts)

### battles

8 open lines on 6 cards: IGNORED 2, WAIT 6


### Pod reach/removal

743 open lines on 684 cards: IGNORED 35, NOOP 28, PARTIAL 31, PROBE-LIMIT 54, SILENT 31, WAIT 564

- SILENT Season of Loss: {P} — Each player sacrifices a creature of their choice.
- SILENT Season of Loss: {P}{P}{P} — Each opponent loses X life, where X is the number of creature cards in your graveyard.
- NOOP Jeska's Will: • Add {R} for each card in target opponent's hand.
- NOOP Intellect Devourer: Devour Intellect — When ~ enters, each opponent exiles a card from their hand until ~ leaves the battlefield.
- NOOP Seal Away: When ~ enters, exile target tapped creature an opponent controls until ~ leaves the battlefield.
- NOOP Burglar Rat: When ~ enters, each opponent discards a card.
- NOOP Kitesail Freebooter: When ~ enters, target opponent reveals their hand. You choose a noncreature, nonland card from it. Exile that 
- NOOP Field of Ruin: {2}, {T}, Sacrifice ~: Destroy target nonbasic land an opponent controls. Each player searches their library f
- NOOP Elderfang Disciple: When ~ enters, each opponent discards a card.
- NOOP Eyeblight Assassin: When ~ enters, target creature an opponent controls gets -1/-1 until end of turn.
- NOOP Obsidian Charmaw: When ~ enters, destroy target nonbasic land an opponent controls.
- NOOP Tinybones, Pocket Nuisance: When ~ enters, each opponent discards a card.
- NOOP Knollspine Dragon: When ~ enters, you may discard your hand and draw cards equal to the damage dealt to target opponent this turn
- NOOP Demolition Field: {2}, {T}, Sacrifice ~: Destroy target nonbasic land an opponent controls. That land's controller may search th
- NOOP Duress: Target opponent reveals their hand. You choose a noncreature, nonland card from it. That player discards that 
- SILENT Beza, the Bounding Spring: When ~ enters, create a Treasure token if an opponent controls more lands than you. You gain 4 life if an oppo
- NOOP Sharpshooter Elf: When ~ enters, it deals damage equal to its power to target creature with flying an opponent controls.
- NOOP Fell Specter: When ~ enters, target opponent discards a card.
- SILENT Sepulchral Primordial: When ~ enters, for each opponent, you may put up to one target creature card from that player's graveyard onto
- SILENT Gonti, Lord of Luxury: When ~ enters, look at the top four cards of target opponent's library, exile one of them face down, then put 
- NOOP Skysovereign, Consul Flagship: Whenever ~ enters or attacks, it deals 3 damage to target creature or planeswalker an opponent controls.
- SILENT Burning-Rune Demon: When ~ enters, you may search your library for exactly two cards not named ~ that have different names. If you
- NOOP Virus Beetle: When ~ enters, each opponent discards a card.
- SILENT Puppeteer Clique: When ~ enters, put target creature card from an opponent's graveyard onto the battlefield under your control. 
- SILENT Bringer of the Last Gift: When ~ enters, if you cast it, each player sacrifices all other creatures they control. Then each player retur

### stack

383 open lines on 360 cards: IGNORED 17, NOOP 5, PARTIAL 12, PROBE-LIMIT 15, SILENT 4, WAIT 330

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

125 open lines on 122 cards: IGNORED 11, NOOP 2, PARTIAL 4, PROBE-LIMIT 14, SILENT 3, WAIT 91

- NOOP Diluvian Primordial: When ~ enters, for each opponent, you may cast up to one target instant or sorcery card from that player's gra
- NOOP Isochron Scepter: {2}, {T}: You may copy the exiled card. If you do, you may cast the copy without paying its mana cost.
- SILENT Avatar's Wrath: Until your next turn, your opponents can't cast spells from anywhere other than their hands.
- SILENT Gale's Redirection: 1—14 | You may cast the exiled card for as long as it remains exiled, and you may spend mana as though it were
- SILENT Gale's Redirection: 15+ | You may cast the exiled card without paying its mana cost for as long as it remains exiled.

### costs

259 open lines on 240 cards: IGNORED 43, NOOP 10, PARTIAL 47, PROBE-LIMIT 89, SILENT 3, WAIT 67

- SILENT Drag to the Roots: Delirium — ~ costs {2} less to cast as long as there are four or more card types among cards in your graveyard
- NOOP Wall of Blood: Pay 1 life: ~ gets +1/+1 until end of turn.
- NOOP Blood Aspirant: {1}{R}, {T}, Sacrifice a creature or enchantment: ~ deals 1 damage to target creature. That creature can't blo
- NOOP Fain, the Broker: {T}, Sacrifice a creature: Put two +1/+1 counters on target creature.
- SILENT Bespoke Battlewagon: {T}, Pay {E}{E}: Tap target creature.
- SILENT Bespoke Battlewagon: {T}, Pay {E}{E}{E}: Draw a card.
- NOOP Windswept Heath: {T}, Pay 1 life, Sacrifice ~: Search your library for a Forest or Plains card, put it onto the battlefield, th
- NOOP Carrion Feeder: Sacrifice a creature: Put a +1/+1 counter on ~.
- NOOP Indulgent Aristocrat: {2}, Sacrifice a creature: Put a +1/+1 counter on each Vampire you control.
- NOOP Aang, Swift Savior // Aang and La, Ocean's Fury: Waterbend {8}: Transform ~.
- NOOP Prossh, Skyraider of Kher: Sacrifice another creature: ~ gets +1/+0 until end of turn.
- NOOP Trading Post: {1}, {T}, Sacrifice a creature: Return target artifact card from your graveyard to your hand.
- NOOP Dust Bowl: {3}, {T}, Sacrifice a land: Destroy target nonbasic land.

### copy

195 open lines on 187 cards: IGNORED 17, NOOP 9, PARTIAL 9, PROBE-LIMIT 31, SILENT 2, WAIT 127

- NOOP Storm King's Thunder: When you next cast an instant or sorcery spell this turn, copy that spell X times. You may choose new targets 
- SILENT Wyll's Reversal: 15+ | You may choose new targets for that spell or ability. Then copy it. You may choose new targets for the c
- NOOP Mimic Vat: {3}, {T}: Create a token that's a copy of a card exiled with ~. It gains haste. Exile it at the beginning of t
- NOOP Double Major: Copy target creature spell you control, except it isn't legendary if the spell is legendary.
- SILENT Season of Weaving: {P}{P} — Choose an artifact or creature you control. Create a token that's a copy of it.
- NOOP Anikthea, Hand of Erebos: Whenever ~ enters or attacks, exile up to one target non-Aura enchantment card from your graveyard. Create a t
- NOOP Increasing Vengeance: Copy target instant or sorcery spell you control. If ~ was cast from a graveyard, copy that spell twice instea
- NOOP Isochron Scepter: {2}, {T}: You may copy the exiled card. If you do, you may cast the copy without paying its mana cost.
- NOOP Blue Sun's Twilight: Gain control of target creature with mana value X or less. If X is 5 or more, create a token that's a copy of 
- NOOP Clone Legion: For each creature target player controls, create a token that's a copy of that creature.
- NOOP Garth One-Eye: {T}: Choose a card name that hasn't been chosen from among Disenchant, Braingeyser, Terror, Shivan Dragon, Reg

### counters/energy

911 open lines on 781 cards: IGNORED 88, NOOP 96, PARTIAL 80, PROBE-LIMIT 87, SILENT 17, WAIT 543

- NOOP Guardian of Faith: When ~ enters, any number of other target creatures you control phase out.
- NOOP Honored Dreyleader: When ~ enters, put a +1/+1 counter on it for each other Squirrel and/or Food you control.
- NOOP Centaur Vinecrasher: ~ enters with a number of +1/+1 counters on it equal to the number of land cards in all graveyards.
- NOOP Experiment Kraj: {T}: Put a +1/+1 counter on target creature.
- NOOP Snakeskin Veil: Put a +1/+1 counter on target creature you control. It gains hexproof until end of turn.
- NOOP Scrapyard Recombiner: Modular 2
- NOOP Arcbound Whelp: Modular 2
- NOOP Titans' Vanguard: When you cast ~ and whenever ~ attacks, put a +1/+1 counter on each colorless creature you control.
- NOOP Silkguard: Put a +1/+1 counter on each of up to X target creatures you control.
- NOOP Ruins of Oran-Rief: {T}: Put a +1/+1 counter on target colorless creature that entered this turn.
- NOOP Thalia's Lieutenant: When ~ enters, put a +1/+1 counter on each other Human you control.
- NOOP Quandrix Command: Put two +1/+1 counters on target creature.
- NOOP Éomer, King of Rohan: ~ enters with a +1/+1 counter on it for each other Human you control.
- NOOP Rosie Cotton of South Lane: Whenever you create a token, put a +1/+1 counter on target creature you control other than ~.
- SILENT Wave Goodbye: Return each creature without a +1/+1 counter on it to its owner's hand.
- NOOP Blast Zone: {X}{X}, {T}: Put X charge counters on ~.
- NOOP Oran-Rief, the Vastwood: {T}: Put a +1/+1 counter on each green creature that entered this turn.
- NOOP Inscription of Abundance: Put two +1/+1 counters on target creature.
- NOOP Tender Wildguide: {T}: Put a +1/+1 counter on ~.
- NOOP Marath, Will of the Wild: ~ enters with a number of +1/+1 counters on it equal to the amount of mana spent to cast it.
- NOOP Verdant Confluence: • Put two +1/+1 counters on target creature.
- NOOP Deepglow Skate: When ~ enters, double the number of each kind of counter on any number of target permanents.
- NOOP Sweet-Gum Recluse: When ~ enters, put three +1/+1 counters on each of any number of target creatures that entered this turn.
- NOOP Drillworks Mole: {2}, {T}: Put a +1/+1 counter on ~ and a +1/+1 counter on up to one target commander creature you control.
- SILENT Banefire: If X is 5 or more, ~ can't be countered and the damage can't be prevented.

### damage

689 open lines on 647 cards: IGNORED 79, NOOP 46, PARTIAL 49, PROBE-LIMIT 52, SILENT 20, WAIT 443

- NOOP Hobgoblin Bandit Lord: {R}, {T}: ~ deals damage equal to the number of Goblins that entered the battlefield under your control this t
- NOOP Enter the Avatar State: Until end of turn, target creature you control becomes an Avatar in addition to its other types and gains flyi
- NOOP Overprotect: Target creature you control gets +3/+3 and gains trample, hexproof, and indestructible until end of turn.
- NOOP Bruse Tarl, Boorish Herder: Whenever ~ enters or attacks, target creature you control gains double strike and lifelink until end of turn.
- SILENT Voracious Hydra: When ~ enters, ~ fights target creature you don't control.
- SILENT Circle of Power: Wizards you control get +1/+0 and gain lifelink until end of turn.
- NOOP Unholy Heat: ~ deals 2 damage to target creature or planeswalker.
- NOOP Reiterating Bolt: ~ deals 3 damage to target creature or planeswalker.
- NOOP End-Raze Forerunners: When ~ enters, other creatures you control get +2/+2 and gain vigilance and trample until end of turn.
- NOOP Electrickery: ~ deals 1 damage to target creature you don't control.
- NOOP Orcish Medicine: Target creature gains your choice of lifelink or indestructible until end of turn.
- NOOP Poison Dart Frog: {2}: ~ gains deathtouch until end of turn.
- NOOP Blood Aspirant: {1}{R}, {T}, Sacrifice a creature or enchantment: ~ deals 1 damage to target creature. That creature can't blo
- NOOP Kenrith, the Returned King: {R}: All creatures gain trample and haste until end of turn.
- SILENT Thunderwave: 1—9 | ~ deals 3 damage to each creature.
- SILENT Thunderwave: 10—19 | You may choose a creature. ~ deals 3 damage to each creature not chosen this way.
- SILENT Thunderwave: 20 | ~ deals 6 damage to each creature your opponents control.
- NOOP Poison the Blade: Target creature gains deathtouch until end of turn.
- NOOP Sharpshooter Elf: When ~ enters, it deals damage equal to its power to target creature with flying an opponent controls.
- NOOP Take Up the Shield: Put a +1/+1 counter on target creature. It gains lifelink and indestructible until end of turn.
- NOOP Chainsaw: When ~ enters, it deals 3 damage to up to one target creature.
- NOOP Biosynthic Burst: Put a +1/+1 counter on target creature you control. It gains reach, trample, and indestructible until end of t
- SILENT Kogla, the Titan Ape: When ~ enters, it fights up to one target creature you don't control.
- SILENT Prismatic Strands: Prevent all damage that sources of the color of your choice would deal this turn.
- NOOP Welding Sparks: ~ deals X damage to target creature, where X is 3 plus the number of artifacts you control.

### Classes/level up

72 open lines on 20 cards: NOOP 1, PROBE-LIMIT 30, SILENT 2, WAIT 39

- SILENT Artist's Talent: {2}{R}: Level 3
- SILENT Cool but Rude: {1}{R}: Level 3
- NOOP Bandit's Talent: When ~ enters, each opponent discards two cards unless they discard a nonland card.

