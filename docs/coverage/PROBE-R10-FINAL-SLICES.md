# Probe round 10 final (INT-R10): v337 engine vs merged round-10 engine, for the round-11 briefs

Run with `node tools/engine/probe-slices.js --before DIR --after DIR --md FILE` (DIRs hold the four shard `.jsonl` files of `oracle-probe.js --all-cards`).

| | before (v337 engine; R10-06 tool) | after (merge-r10 engine; R10-06 tool) |
|---|---|---|
| cards | 7386 | 7386 |
| open lines | 5491 | 5473 |
| cards with an open line | 4081 | 4065 |
| open lines by verdict | COND 10, IGNORED 589, NOOP 506, PARTIAL 338, PLAY-PERMISSION 2, PROBE-LIMIT 754, SILENT 236, WAIT 3056 | COND 11, IGNORED 587, NOOP 498, PARTIAL 337, PLAY-PERMISSION 2, PROBE-LIMIT 754, SILENT 226, WAIT 3058 |
| EXECUTED lines | EXECUTED 2332, EXECUTED(scene) 624 | EXECUTED 2343, EXECUTED(scene) 631 |

"Open" = SILENT, NOOP, IGNORED, PARTIAL, UNREAD, PROBE-LIMIT, WAIT, COND, ERROR, HANG, PLAY-PERMISSION. An area is matched by keywords on the card type and the Oracle line, so one line can sit in several areas.

## Slices (actionable verdicts first: SILENT, NOOP, ERROR, HANG, PLAY-PERMISSION; then PARTIAL / IGNORED / PROBE-LIMIT / WAIT counts)

### battles

8 open lines on 6 cards: IGNORED 2, WAIT 6


### Pod reach/removal

752 open lines on 692 cards: IGNORED 35, NOOP 30, PARTIAL 30, PROBE-LIMIT 54, SILENT 38, WAIT 565

- NOOP The Last Agni Kai: Target creature you control fights target creature an opponent controls. If the creature the opponent controls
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
- SILENT Riptide Gearhulk: When ~ enters, for each opponent, put up to one target nonland permanent that player controls into its owner's
- SILENT Beza, the Bounding Spring: When ~ enters, create a Treasure token if an opponent controls more lands than you. You gain 4 life if an oppo
- SILENT Gifts Ungiven: Search your library for up to four cards with different names and reveal them. Target opponent chooses two of 
- NOOP Sharpshooter Elf: When ~ enters, it deals damage equal to its power to target creature with flying an opponent controls.
- NOOP Fell Specter: When ~ enters, target opponent discards a card.
- SILENT Sepulchral Primordial: When ~ enters, for each opponent, you may put up to one target creature card from that player's graveyard onto
- SILENT Gonti, Lord of Luxury: When ~ enters, look at the top four cards of target opponent's library, exile one of them face down, then put 
- NOOP Skysovereign, Consul Flagship: Whenever ~ enters or attacks, it deals 3 damage to target creature or planeswalker an opponent controls.
- SILENT Burning-Rune Demon: When ~ enters, you may search your library for exactly two cards not named ~ that have different names. If you

### stack

384 open lines on 361 cards: IGNORED 17, NOOP 5, PARTIAL 12, PROBE-LIMIT 15, SILENT 5, WAIT 330

- SILENT Skyfire Phoenix: When you cast your commander, return ~ from your graveyard to the battlefield.
- NOOP Storm King's Thunder: When you next cast an instant or sorcery spell this turn, copy that spell X times. You may choose new targets 
- NOOP Titans' Vanguard: When you cast ~ and whenever ~ attacks, put a +1/+1 counter on each colorless creature you control.
- SILENT Wyll's Reversal: 1—14 | You may choose new targets for that spell or ability.
- SILENT Wyll's Reversal: 15+ | You may choose new targets for that spell or ability. Then copy it. You may choose new targets for the c
- NOOP Hydroelectric Specimen // Hydroelectric Laboratory: When ~ enters, you may change the target of target instant or sorcery spell with a single target to ~.
- NOOP Increasing Vengeance: Copy target instant or sorcery spell you control. If ~ was cast from a graveyard, copy that spell twice instea
- SILENT Hope-Ender Coatl: When you cast ~, counter target spell an opponent controls unless they pay {1}.
- SILENT Wumpus Aberration: When you cast ~, if {C} wasn't spent to cast it, target opponent may put a creature card from their hand onto 
- NOOP Hydroid Krasis: When you cast ~, you gain half X life and draw half X cards. Round down each time.

### permissions

131 open lines on 128 cards: IGNORED 11, NOOP 1, PARTIAL 4, PROBE-LIMIT 14, SILENT 10, WAIT 91

- SILENT Author of Shadows: When ~ enters, exile all opponents' graveyards. Choose a nonland card exiled this way. You may cast that card 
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

262 open lines on 243 cards: IGNORED 43, NOOP 11, PARTIAL 47, PROBE-LIMIT 89, SILENT 5, WAIT 67

- SILENT Drag to the Roots: Delirium — ~ costs {2} less to cast as long as there are four or more card types among cards in your graveyard
- NOOP Wall of Blood: Pay 1 life: ~ gets +1/+1 until end of turn.
- NOOP Blood Aspirant: {1}{R}, {T}, Sacrifice a creature or enchantment: ~ deals 1 damage to target creature. That creature can't blo
- NOOP Fain, the Broker: {T}, Sacrifice a creature: Put two +1/+1 counters on target creature.
- NOOP Goblin Chirurgeon: Sacrifice a Goblin: Regenerate target creature.
- SILENT Bespoke Battlewagon: {T}, Pay {E}{E}: Tap target creature.
- SILENT Bespoke Battlewagon: {T}, Pay {E}{E}{E}: Draw a card.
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

212 open lines on 204 cards: IGNORED 17, NOOP 25, PARTIAL 9, PROBE-LIMIT 31, SILENT 4, WAIT 126

- NOOP Rootcast Apprenticeship: • Create a token that's a copy of target token you control.
- NOOP Irenicus's Vile Duplication: Create a token that's a copy of target creature you control, except the token has flying and it isn't legendar
- NOOP Storm King's Thunder: When you next cast an instant or sorcery spell this turn, copy that spell X times. You may choose new targets 
- NOOP Devastating Onslaught: Create X tokens that are copies of target artifact or creature you control. Those tokens gain haste until end 
- NOOP Replication Technique: Create a token that's a copy of target permanent you control.
- SILENT Wyll's Reversal: 15+ | You may choose new targets for that spell or ability. Then copy it. You may choose new targets for the c
- NOOP Electroduplicate: Create a token that's a copy of target creature you control, except it has haste and "At the beginning of the 
- NOOP Twinflame: Choose any number of target creatures you control. For each of them, create a token that's a copy of that crea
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
- NOOP Isochron Scepter: {2}, {T}: You may copy the exiled card. If you do, you may cast the copy without paying its mana cost.
- NOOP Blue Sun's Twilight: Gain control of target creature with mana value X or less. If X is 5 or more, create a token that's a copy of 
- SILENT Mnemonic Deluge: Exile target instant or sorcery card from a graveyard. Copy that card three times. You may cast the copies wit
- NOOP Astral Dragon: Project Image — When ~ enters, create two tokens that are copies of target noncreature permanent, except they'
- SILENT Psionic Ritual: Exile target instant or sorcery card from a graveyard and copy it. You may cast the copy without paying its ma
- NOOP Sublime Epiphany: Create a token that's a copy of target creature you control.
- NOOP Quantum Misalignment: Create a token that's a copy of target creature you control, except it isn't legendary.

### counters/energy

918 open lines on 788 cards: IGNORED 88, NOOP 102, PARTIAL 80, PROBE-LIMIT 87, SILENT 18, WAIT 543

- NOOP Guardian of Faith: When ~ enters, any number of other target creatures you control phase out.
- NOOP Honored Dreyleader: When ~ enters, put a +1/+1 counter on it for each other Squirrel and/or Food you control.
- NOOP Rootcast Apprenticeship: • Put two +1/+1 counters on target creature.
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

### damage

713 open lines on 669 cards: IGNORED 79, NOOP 67, PARTIAL 49, PROBE-LIMIT 52, SILENT 20, WAIT 446

- NOOP Hobgoblin Bandit Lord: {R}, {T}: ~ deals damage equal to the number of Goblins that entered the battlefield under your control this t
- NOOP Monstrous Onslaught: ~ deals X damage divided as you choose among any number of target creatures, where X is the greatest power amo
- NOOP Heart-Piercer Manticore: When ~ enters, you may sacrifice another creature. When you do, ~ deals damage equal to that creature's power 
- NOOP Enter the Avatar State: Until end of turn, target creature you control becomes an Avatar in addition to its other types and gains flyi
- NOOP The Last Agni Kai: Target creature you control fights target creature an opponent controls. If the creature the opponent controls
- NOOP Overprotect: Target creature you control gets +3/+3 and gains trample, hexproof, and indestructible until end of turn.
- NOOP Bruse Tarl, Boorish Herder: Whenever ~ enters or attacks, target creature you control gains double strike and lifelink until end of turn.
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
- SILENT Thunderwave: 20 | ~ deals 6 damage to each creature your opponents control.
- NOOP Poison the Blade: Target creature gains deathtouch until end of turn.

### Classes/level up

73 open lines on 20 cards: NOOP 2, PROBE-LIMIT 30, SILENT 2, WAIT 39

- SILENT Artist's Talent: {2}{R}: Level 3
- NOOP Hunter's Talent: When ~ enters, target creature you control deals damage equal to its power to target creature you don't contro
- SILENT Cool but Rude: {1}{R}: Level 3
- NOOP Bandit's Talent: When ~ enters, each opponent discards two cards unless they discard a nonland card.

