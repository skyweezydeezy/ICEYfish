# Probe round 9 (INT-R9): before / after and per-area slices (for the round-10 briefs)

Run with `node tools/engine/probe-slices.js --before DIR --after DIR --md FILE` (DIRs hold the four shard `.jsonl` files of `oracle-probe.js --all-cards`).

| | before (V336 engine, R9-02 probe tool) | after (claude/merge-r9 engine @ 4c9989f, same tool) |
|---|---|---|
| cards | 7386 | 7386 |
| open lines | 5551 | 5533 |
| cards with an open line | 4122 | 4110 |
| open lines by verdict | COND 10, IGNORED 591, NOOP 553, PARTIAL 338, PLAY-PERMISSION 2, PROBE-LIMIT 751, SILENT 249, WAIT 3057 | COND 10, IGNORED 589, NOOP 547, PARTIAL 338, PLAY-PERMISSION 2, PROBE-LIMIT 754, SILENT 236, WAIT 3057 |
| EXECUTED lines | EXECUTED 2314, EXECUTED(scene) 582 | EXECUTED 2332, EXECUTED(scene) 582 |

"Open" = SILENT, NOOP, IGNORED, PARTIAL, UNREAD, PROBE-LIMIT, WAIT, COND, ERROR, HANG, PLAY-PERMISSION. An area is matched by keywords on the card type and the Oracle line, so one line can sit in several areas.

## Slices (actionable verdicts first: SILENT, NOOP, ERROR, HANG, PLAY-PERMISSION; then PARTIAL / IGNORED / PROBE-LIMIT / WAIT counts)

### battles

8 open lines on 6 cards: IGNORED 2, WAIT 6


### Pod reach/removal

759 open lines on 697 cards: IGNORED 35, NOOP 32, PARTIAL 30, PROBE-LIMIT 54, SILENT 43, WAIT 565

- NOOP The Last Agni Kai: Target creature you control fights target creature an opponent controls. If the creature the opponent controls
- SILENT Season of Loss: {P} — Each player sacrifices a creature of their choice.
- SILENT Season of Loss: {P}{P}{P} — Each opponent loses X life, where X is the number of creature cards in your graveyard.
- SILENT Sandstone Oracle: When ~ enters, choose an opponent. If that player has more cards in hand than you, draw cards equal to the dif
- NOOP Theoretical Duplication: Whenever a nontoken creature an opponent controls enters this turn, create a token that's a copy of that creat
- NOOP Jeska's Will: • Add {R} for each card in target opponent's hand.
- NOOP Intellect Devourer: Devour Intellect — When ~ enters, each opponent exiles a card from their hand until ~ leaves the battlefield.
- SILENT Split the Spoils: Exile up to five target permanent cards from your graveyard and separate them into two piles. An opponent choo
- NOOP Seal Away: When ~ enters, exile target tapped creature an opponent controls until ~ leaves the battlefield.
- NOOP Kefka, Court Mage // Kefka, Ruler of Ruin: Whenever ~ enters or attacks, each player discards a card. Then you draw a card for each card type among cards
- NOOP Burglar Rat: When ~ enters, each opponent discards a card.
- SILENT Boneyard Parley: Exile up to five target creature cards from graveyards. An opponent separates those cards into two piles. Put 
- NOOP Kitesail Freebooter: When ~ enters, target opponent reveals their hand. You choose a noncreature, nonland card from it. Exile that 
- NOOP Field of Ruin: {2}, {T}, Sacrifice ~: Destroy target nonbasic land an opponent controls. Each player searches their library f
- NOOP Elderfang Disciple: When ~ enters, each opponent discards a card.
- NOOP Eyeblight Assassin: When ~ enters, target creature an opponent controls gets -1/-1 until end of turn.
- NOOP Obsidian Charmaw: When ~ enters, destroy target nonbasic land an opponent controls.
- SILENT Tempt with Mayhem: Tempting offer — Choose target instant or sorcery spell. Each opponent may copy that spell and may choose new 
- NOOP Tinybones, Pocket Nuisance: When ~ enters, each opponent discards a card.
- SILENT Knollspine Dragon: When ~ enters, you may discard your hand and draw cards equal to the damage dealt to target opponent this turn
- NOOP Demolition Field: {2}, {T}, Sacrifice ~: Destroy target nonbasic land an opponent controls. That land's controller may search th
- NOOP Duress: Target opponent reveals their hand. You choose a noncreature, nonland card from it. That player discards that 
- SILENT Riptide Gearhulk: When ~ enters, for each opponent, put up to one target nonland permanent that player controls into its owner's
- SILENT Beza, the Bounding Spring: When ~ enters, create a Treasure token if an opponent controls more lands than you. You gain 4 life if an oppo
- SILENT Gifts Ungiven: Search your library for up to four cards with different names and reveal them. Target opponent chooses two of 

### stack

397 open lines on 374 cards: IGNORED 17, NOOP 15, PARTIAL 12, PROBE-LIMIT 15, SILENT 9, WAIT 329

- NOOP Dualcaster Mage: When ~ enters, copy target instant or sorcery spell. You may choose new targets for the copy.
- SILENT Skyfire Phoenix: When you cast your commander, return ~ from your graveyard to the battlefield.
- NOOP Storm King's Thunder: When you next cast an instant or sorcery spell this turn, copy that spell X times. You may choose new targets 
- SILENT Barroom Brawl: Target creature you control fights target creature the opponent to your left controls. Then that player may co
- NOOP Kozilek, the Broken Reality: When you cast ~, up to two target players each manifest two cards from their hands. For each card manifested t
- NOOP Petrifying Meddler: When you cast ~, tap up to one target creature and put a stun counter on it.
- SILENT Sowing Mycospawn: When you cast ~, if it was kicked, exile target land.
- NOOP Titans' Vanguard: When you cast ~ and whenever ~ attacks, put a +1/+1 counter on each colorless creature you control.
- SILENT Tempt with Mayhem: Tempting offer — Choose target instant or sorcery spell. Each opponent may copy that spell and may choose new 
- SILENT Wyll's Reversal: 1—14 | You may choose new targets for that spell or ability.
- SILENT Wyll's Reversal: 15+ | You may choose new targets for that spell or ability. Then copy it. You may choose new targets for the c
- NOOP Refuse // Cooperate: Copy target instant or sorcery spell. You may choose new targets for the copy.
- SILENT Genesis Hydra: When you cast ~, reveal the top X cards of your library. You may put a nonland permanent card with mana value 
- NOOP Flare of Duplication: Copy target instant or sorcery spell. You may choose new targets for the copy.
- NOOP Hydroelectric Specimen // Hydroelectric Laboratory: When ~ enters, you may change the target of target instant or sorcery spell with a single target to ~.
- NOOP Increasing Vengeance: Copy target instant or sorcery spell you control. If ~ was cast from a graveyard, copy that spell twice instea
- NOOP Wild Ricochet: You may choose new targets for target instant or sorcery spell. Then copy that spell. You may choose new targe
- SILENT Hope-Ender Coatl: When you cast ~, counter target spell an opponent controls unless they pay {1}.
- SILENT Wumpus Aberration: When you cast ~, if {C} wasn't spent to cast it, target opponent may put a creature card from their hand onto 
- NOOP Hydroid Krasis: When you cast ~, you gain half X life and draw half X cards. Round down each time.
- NOOP Reiterate: Copy target instant or sorcery spell. You may choose new targets for the copy.
- NOOP Narset's Reversal: Copy target instant or sorcery spell, then return it to its owner's hand. You may choose new targets for the c
- NOOP Fury Storm: Copy target instant or sorcery spell. You may choose new targets for the copy.
- NOOP Reverberate: Copy target instant or sorcery spell. You may choose new targets for the copy.

### permissions

136 open lines on 133 cards: IGNORED 11, NOOP 6, PARTIAL 4, PROBE-LIMIT 14, SILENT 10, WAIT 91

- NOOP Baral's Expertise: You may cast a spell with mana value 4 or less from your hand without paying its mana cost.
- NOOP Mizzix's Mastery: Exile target card that's an instant or sorcery from your graveyard. For each card exiled this way, copy it, an
- NOOP Torrential Gearhulk: When ~ enters, you may cast target instant card from your graveyard without paying its mana cost. If that spel
- SILENT Author of Shadows: When ~ enters, exile all opponents' graveyards. Choose a nonland card exiled this way. You may cast that card 
- NOOP Invoke Calamity: You may cast up to two instant and/or sorcery spells with total mana value 6 or less from your graveyard and/o
- NOOP Rishkar's Expertise: You may cast a spell with mana value 5 or less from your hand without paying its mana cost.
- SILENT Diluvian Primordial: When ~ enters, for each opponent, you may cast up to one target instant or sorcery card from that player's gra
- SILENT Villainous Wealth: Target opponent exiles the top X cards of their library. You may cast any number of spells with mana value X o
- NOOP Isochron Scepter: {2}, {T}: You may copy the exiled card. If you do, you may cast the copy without paying its mana cost.
- SILENT Sorcerous Squall: Target opponent mills nine cards, then you may cast an instant or sorcery spell from that player's graveyard w
- SILENT Avatar's Wrath: Until your next turn, your opponents can't cast spells from anywhere other than their hands.
- SILENT Mnemonic Deluge: Exile target instant or sorcery card from a graveyard. Copy that card three times. You may cast the copies wit
- SILENT Gale's Redirection: 1—14 | You may cast the exiled card for as long as it remains exiled, and you may spend mana as though it were
- SILENT Gale's Redirection: 15+ | You may cast the exiled card without paying its mana cost for as long as it remains exiled.
- SILENT Psionic Ritual: Exile target instant or sorcery card from a graveyard and copy it. You may cast the copy without paying its ma
- SILENT Siphon Insight: Look at the top two cards of target opponent's library. Exile one of them face down and put the other on the b

### costs

262 open lines on 243 cards: IGNORED 44, NOOP 11, PARTIAL 48, PROBE-LIMIT 89, SILENT 4, WAIT 66

- SILENT Drag to the Roots: Delirium — ~ costs {2} less to cast as long as there are four or more card types among cards in your graveyard
- NOOP Wall of Blood: Pay 1 life: ~ gets +1/+1 until end of turn.
- NOOP Blood Aspirant: {1}{R}, {T}, Sacrifice a creature or enchantment: ~ deals 1 damage to target creature. That creature can't blo
- NOOP Fain, the Broker: {T}, Sacrifice a creature: Put two +1/+1 counters on target creature.
- NOOP Goblin Chirurgeon: Sacrifice a Goblin: Regenerate target creature.
- SILENT Bespoke Battlewagon: {T}, Pay {E}{E}: Tap target creature.
- NOOP Windswept Heath: {T}, Pay 1 life, Sacrifice ~: Search your library for a Forest or Plains card, put it onto the battlefield, th
- NOOP Carrion Feeder: Sacrifice a creature: Put a +1/+1 counter on ~.
- NOOP Indulgent Aristocrat: {2}, Sacrifice a creature: Put a +1/+1 counter on each Vampire you control.
- NOOP Aang, Swift Savior // Aang and La, Ocean's Fury: Waterbend {8}: Transform ~.
- NOOP Prossh, Skyraider of Kher: Sacrifice another creature: ~ gets +1/+0 until end of turn.
- NOOP Trading Post: {1}, {T}, Sacrifice a creature: Return target artifact card from your graveyard to your hand.
- NOOP Dust Bowl: {3}, {T}, Sacrifice a land: Destroy target nonbasic land.
- SILENT Wrath of the Skies: You get X {E} , then you may pay any amount of {E}. Destroy each artifact, creature, and enchantment with mana
- SILENT Moonlight Bargain: Look at the top five cards of your library. For each card, put that card into your graveyard unless you pay 2 

### copy

224 open lines on 216 cards: IGNORED 17, NOOP 36, PARTIAL 9, PROBE-LIMIT 31, SILENT 6, WAIT 125

- NOOP Rootcast Apprenticeship: • Create a token that's a copy of target token you control.
- NOOP Dualcaster Mage: When ~ enters, copy target instant or sorcery spell. You may choose new targets for the copy.
- NOOP Mizzix's Mastery: Exile target card that's an instant or sorcery from your graveyard. For each card exiled this way, copy it, an
- NOOP Theoretical Duplication: Whenever a nontoken creature an opponent controls enters this turn, create a token that's a copy of that creat
- NOOP Irenicus's Vile Duplication: Create a token that's a copy of target creature you control, except the token has flying and it isn't legendar
- NOOP Storm King's Thunder: When you next cast an instant or sorcery spell this turn, copy that spell X times. You may choose new targets 
- SILENT Barroom Brawl: Target creature you control fights target creature the opponent to your left controls. Then that player may co
- NOOP Devastating Onslaught: Create X tokens that are copies of target artifact or creature you control. Those tokens gain haste until end 
- SILENT Tempt with Mayhem: Tempting offer — Choose target instant or sorcery spell. Each opponent may copy that spell and may choose new 
- NOOP Replication Technique: Create a token that's a copy of target permanent you control.
- SILENT Wyll's Reversal: 15+ | You may choose new targets for that spell or ability. Then copy it. You may choose new targets for the c
- NOOP Electroduplicate: Create a token that's a copy of target creature you control, except it has haste and "At the beginning of the 
- NOOP Refuse // Cooperate: Copy target instant or sorcery spell. You may choose new targets for the copy.
- NOOP Twinflame: Choose any number of target creatures you control. For each of them, create a token that's a copy of that crea
- NOOP Flare of Duplication: Copy target instant or sorcery spell. You may choose new targets for the copy.
- NOOP Mimic Vat: {3}, {T}: Create a token that's a copy of a card exiled with ~. It gains haste. Exile it at the beginning of t
- NOOP Echocasting Symposium: Target player creates a token that's a copy of target creature you control.
- NOOP Applied Geometry: Create a token that's a copy of target non-Aura permanent you control, except it's a 0/0 Fractal creature in a
- NOOP Double Major: Copy target creature spell you control, except it isn't legendary if the spell is legendary.
- NOOP Rally the Galadhrim: Create a token that's a copy of target creature you control.
- SILENT Season of Weaving: {P}{P} — Choose an artifact or creature you control. Create a token that's a copy of it.
- NOOP For the Common Good: Create X tokens that are copies of target token you control. Then tokens you control gain indestructible until
- NOOP Anikthea, Hand of Erebos: Whenever ~ enters or attacks, exile up to one target non-Aura enchantment card from your graveyard. Create a t
- NOOP Increasing Vengeance: Copy target instant or sorcery spell you control. If ~ was cast from a graveyard, copy that spell twice instea
- NOOP Cackling Counterpart: Create a token that's a copy of target creature you control.

### counters/energy

920 open lines on 790 cards: IGNORED 88, NOOP 103, PARTIAL 81, PROBE-LIMIT 87, SILENT 18, WAIT 543

- NOOP Guardian of Faith: When ~ enters, any number of other target creatures you control phase out.
- NOOP Honored Dreyleader: When ~ enters, put a +1/+1 counter on it for each other Squirrel and/or Food you control.
- NOOP Rootcast Apprenticeship: • Put two +1/+1 counters on target creature.
- NOOP Centaur Vinecrasher: ~ enters with a number of +1/+1 counters on it equal to the number of land cards in all graveyards.
- NOOP Experiment Kraj: {T}: Put a +1/+1 counter on target creature.
- NOOP Snakeskin Veil: Put a +1/+1 counter on target creature you control. It gains hexproof until end of turn.
- SILENT March of Swirling Mist: Up to X target creatures phase out.
- NOOP Scrapyard Recombiner: Modular 2
- NOOP Arcbound Whelp: Modular 2
- NOOP Petrifying Meddler: When you cast ~, tap up to one target creature and put a stun counter on it.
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

### damage

717 open lines on 673 cards: IGNORED 80, NOOP 67, PARTIAL 49, PROBE-LIMIT 52, SILENT 23, WAIT 446

- NOOP Hobgoblin Bandit Lord: {R}, {T}: ~ deals damage equal to the number of Goblins that entered the battlefield under your control this t
- NOOP Monstrous Onslaught: ~ deals X damage divided as you choose among any number of target creatures, where X is the greatest power amo
- NOOP Heart-Piercer Manticore: When ~ enters, you may sacrifice another creature. When you do, ~ deals damage equal to that creature's power 
- SILENT Enter the Avatar State: Until end of turn, target creature you control becomes an Avatar in addition to its other types and gains flyi
- NOOP The Last Agni Kai: Target creature you control fights target creature an opponent controls. If the creature the opponent controls
- NOOP Overprotect: Target creature you control gets +3/+3 and gains trample, hexproof, and indestructible until end of turn.
- NOOP Bruse Tarl, Boorish Herder: Whenever ~ enters or attacks, target creature you control gains double strike and lifelink until end of turn.
- SILENT Selective Adaptation: Reveal the top seven cards of your library. Choose from among them a card with flying, a card with first strik
- SILENT Barroom Brawl: Target creature you control fights target creature the opponent to your left controls. Then that player may co
- SILENT Voracious Hydra: When ~ enters, ~ fights target creature you don't control.
- NOOP Moogles' Valor: For each creature you control, create a 1/2 white Moogle creature token with lifelink. Then creatures you cont
- SILENT Circle of Power: Wizards you control get +1/+0 and gain lifelink until end of turn.
- NOOP Nibelheim Aflame: Choose target creature you control. It deals damage equal to its power to each other creature. If ~ was cast f
- NOOP Temur Charm: Target creature you control gets +1/+1 until end of turn. It fights target creature you don't control.
- NOOP Unholy Heat: ~ deals 2 damage to target creature or planeswalker.
- NOOP Reiterating Bolt: ~ deals 3 damage to target creature or planeswalker.
- NOOP End-Raze Forerunners: When ~ enters, other creatures you control get +2/+2 and gain vigilance and trample until end of turn.
- NOOP Electrickery: ~ deals 1 damage to target creature you don't control.
- NOOP Orcish Medicine: Target creature gains your choice of lifelink or indestructible until end of turn.
- NOOP Poison Dart Frog: {2}: ~ gains deathtouch until end of turn.
- NOOP Blood Aspirant: {1}{R}, {T}, Sacrifice a creature or enchantment: ~ deals 1 damage to target creature. That creature can't blo
- NOOP Kenrith, the Returned King: {R}: All creatures gain trample and haste until end of turn.
- NOOP Hunter's Talent: When ~ enters, target creature you control deals damage equal to its power to target creature you don't contro
- SILENT Thunderwave: 1—9 | ~ deals 3 damage to each creature.
- SILENT Thunderwave: 10—19 | You may choose a creature. ~ deals 3 damage to each creature not chosen this way.

### Classes/level up

73 open lines on 20 cards: NOOP 2, PROBE-LIMIT 30, SILENT 2, WAIT 39

- SILENT Artist's Talent: {2}{R}: Level 3
- NOOP Hunter's Talent: When ~ enters, target creature you control deals damage equal to its power to target creature you don't contro
- SILENT Cool but Rude: {1}{R}: Level 3
- NOOP Bandit's Talent: When ~ enters, each opponent discards two cards unless they discard a nonland card.

