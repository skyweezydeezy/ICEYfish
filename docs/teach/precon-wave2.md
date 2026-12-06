# Precons wave 2: teach briefs (PRE-W2)

Owner (2026-12-06): add the next 15 precons (queue rows 11-26 without Hatsune Miku), bringing the site to 100 built-in decks. Commander's intent: ICEYfish plays every card interaction by the official rules and grows into a peer of Moxfield, Archidekt and EDHREC.
Gap lines: tools/engine/card-verdicts.js on live v411, 2026-12-06 (974 unique cards: 643 ok, 248 unmeasured, 83 gap). Ichor Rats is left out (its pod line is a known partial). Start each test file with node tools/new-card-test.js.

## PRE-W2A: exquisite-invention, wretched-ranks (8 cards)
Files owned: tests/engine/pre-w2a.test.js, docs/agents/PRE-W2A.md, and its own parse/fx blocks in goldfish/static/sim.js (push lines inside its own block; no edits to shared hot spots).

### Bad Moon
  IGNORED: Black creatures get +1/+1.

### Blinkmoth Urn
  IGNORED: At the beginning of each player's first main phase, if ~ is untapped, that player adds {C} for each artifact they control.

### Hellkite Igniter
  PARTIAL: {1}{R}: ~ gets +X/+0 until end of turn, where X is the number of artifacts you control.

### Infernal Idol
  MANA: {T}: Add {B}.
  PARTIAL: {1}{B}{B}, {T}, Sacrifice ~: You draw two cards and lose 2 life.

### Marchesa's Decree
  IGNORED: Whenever a creature attacks you or a planeswalker you control, that creature's controller loses 1 life.
  EXECUTED: When ~ enters, you become the monarch.

### Necrotic Hex
  PARTIAL: Each player sacrifices six creatures of their choice. You create six tapped 2/2 black Zombie creature tokens.

### Retrofitter Foundry
  PROBE-LIMIT: {3}: Untap ~.
  PARTIAL: {1}, {T}, Sacrifice a Servo: Create a 1/1 colorless Thopter artifact creature token with flying.
  PARTIAL: {T}, Sacrifice a Thopter: Create a 4/4 colorless Construct artifact creature token.
  EXECUTED: {2}, {T}: Create a 1/1 colorless Servo artifact creature token.

### Vedalken Humiliator
  IGNORED: Metalcraft — Whenever ~ attacks, if you control three or more artifacts, creatures your opponents control lose all abilities and have base power and toughness 1

## PRE-W2B: mind-flayarrrs, silverquill-statement (10 cards)
Files owned: tests/engine/pre-w2b.test.js, docs/agents/PRE-W2B.md, and its own parse/fx blocks in goldfish/static/sim.js (push lines inside its own block; no edits to shared hot spots).

### Deathbringer Regent
  SILENT: When ~ enters, if you cast it from your hand and there are five or more other creatures on the battlefield, destroy all other creatures.

### Haunted One
  IGNORED: Commander creatures you own have "Whenever ~ becomes tapped, it and other creatures you control that share a creature type with it each get +2/+0 and gain undyi

### Hex
  SILENT: Destroy six target creatures.

### Magister of Worth
  PARTIAL: Will of the council — When ~ enters, starting with you, each player votes for grace or condemnation. If grace gets more votes, each player returns each creature

### Nighthowler
  PARTIAL: ~ and enchanted creature each get +X/+X, where X is the number of creature cards in all graveyards.

### Plague Spitter
  IGNORED: At the beginning of your upkeep, ~ deals 1 damage to each creature and each player.
  IGNORED: When ~ dies, it deals 1 damage to each creature and each player.

### Port of Karfell
  MANA: {T}: Add {U}.
  PARTIAL: {3}{U}{B}{B}, {T}, Sacrifice ~: Mill four cards, then return a creature card from your graveyard to the battlefield tapped.

### Scholarship Sponsor
  IGNORED: When ~ enters, each player who controls fewer lands than the player who controls the most lands searches their library for a number of basic land cards less tha

### Spectral Searchlight
  IGNORED: {T}: Choose a player. That player adds one mana of any color they choose.

### Stalking Leonin
  SILENT: When ~ enters, secretly choose an opponent.

## PRE-W2C: 20-ways-to-win, rebellion-rising (11 cards)
Files owned: tests/engine/pre-w2c.test.js, docs/agents/PRE-W2C.md, and its own parse/fx blocks in goldfish/static/sim.js (push lines inside its own block; no edits to shared hot spots).

### Biovisionary
  IGNORED: At the beginning of the end step, if you control four or more creatures named ~, you win the game.

### Glimmer Lens
  IGNORED: Whenever equipped creature and at least one other creature attack, draw a card.

### Go-Shintai of Life's Origin
  PARTIAL: {W}{U}{B}{R}{G}, {T}: Return target enchantment card from your graveyard to the battlefield.
  EXECUTED: Whenever ~ or another nontoken Shrine you control enters, create a 1/1 colorless Shrine enchantment creature token.

### Goldwardens' Gambit
  PARTIAL: Create five 2/2 red Rebel creature tokens. They gain haste until end of turn. For each of those tokens, you may attach an Equipment you control to it.

### Happily Ever After
  IGNORED: At the beginning of your upkeep, if there are five colors among permanents you control, there are six or more card types among permanents you control and/or car
  EXECUTED: When ~ enters, each player gains 5 life and draws a card.

### Harmonious Archon
  IGNORED: Non-Archon creatures have base power and toughness 3/3.
  EXECUTED: When ~ enters, create two 1/1 white Human creature tokens.

### Heroic Reinforcements
  PARTIAL: Create two 1/1 white Soldier creature tokens. Until end of turn, creatures you control get +1/+1 and gain haste.

### Kynaios and Tiro of Meletis
  PARTIAL: At the beginning of your end step, draw a card. Each player may put a land card from their hand onto the battlefield, then each opponent who didn't draws a card

### Mayael's Aria
  PARTIAL: At the beginning of your upkeep, put a +1/+1 counter on each creature you control if you control a creature with power 5 or greater. Then you gain 10 life if yo

### Neyali, Suns' Vanguard
  PARTIAL: Attacking tokens you control have double strike.
  WAIT: Whenever one or more tokens you control attack a player, exile the top card of your library. During any turn you attacked with a token, you may play that card.

### Trace of Abundance
  IGNORED: Enchanted land has shroud.
  WAIT: Whenever enchanted land is tapped for mana, its controller adds an additional one mana of any color.

## PRE-W2D: animated-army, squirreled-away (12 cards)
Files owned: tests/engine/pre-w2d.test.js, docs/agents/PRE-W2D.md, and its own parse/fx blocks in goldfish/static/sim.js (push lines inside its own block; no edits to shared hot spots).

### Bello, Bard of the Brambles
  PARTIAL: During your turn, each non-Equipment artifact and non-Aura enchantment you control with mana value 4 or greater is a 4/4 Elemental creature in addition to its o

### Bootleggers' Stash
  PARTIAL: Lands you control have "{T}: Create a Treasure token."

### Cache Grab
  PARTIAL: Mill four cards. You may put a permanent card from among the cards milled this way into your hand. If you control a Squirrel or returned a Squirrel card to your

### Evercoat Ursine
  IGNORED: Whenever ~ deals combat damage to a player, if there are cards exiled with it, you may play one of them without paying its mana cost.
  EXECUTED: Hideaway 3, hideaway 3

### Gourmand's Talent
  IGNORED: During your turn, artifacts you control are Foods in addition to their other types and have "{2}, {T}, Sacrifice ~: You gain 3 life."
  WAIT: Whenever you gain life for the first time each turn, create a 3/3 green Raccoon creature token.
  WAIT: Whenever you gain life for the first time each turn, put a +1/+1 counter on each creature you control.
  EXECUTED(scene): {2}{G}: Level 2
  EXECUTED(scene): {3}{G}: Level 3

### Grothama, All-Devouring
  IGNORED: When ~ leaves the battlefield, each player draws cards equal to the amount of damage dealt to ~ this turn by sources they controlled.

### Insatiable Frugivore
  PARTIAL: When ~ enters, create a Food token, then you may exile three cards from your graveyard. If you do, repeat this process.
  IGNORED: {3}{B}, Sacrifice X Foods: Creatures you control get +X/+0 and gain menace until end of turn.

### Moonstone Eulogist
  IGNORED: Whenever you sacrifice an artifact, put a +1/+1 counter on ~ and you gain 1 life.
  EXECUTED(scene): Whenever a creature an opponent controls dies, you create a Blood token.

### Pyreswipe Hawk
  IGNORED: Whenever you expend 6, gain control of up to one target artifact for as long as you control ~.
  EXECUTED(scene): Whenever ~ attacks, it gets +X/+0 until end of turn, where X is the greatest mana value among artifacts you control.

### Sword of the Squeak
  PARTIAL: Equipped creature gets +1/+1 for each creature you control with base power or toughness 1.
  WAIT: Whenever a Hamster, Mouse, Rat, or Squirrel you control enters, you may attach ~ to that creature.

### Teapot Slinger
  IGNORED: Whenever you expend 4, ~ deals 2 damage to each opponent.

### The Odd Acorn Gang
  IGNORED: Squirrels you control have "{T}: Target Squirrel gets +2/+2 and gains trample until end of turn. Activate only as a sorcery."
  EXECUTED(scene): Whenever one or more Squirrels you control deal combat damage to a player, draw a card.

## PRE-W2E: arm-for-battle, token-triumph (12 cards)
Files owned: tests/engine/pre-w2e.test.js, docs/agents/PRE-W2E.md, and its own parse/fx blocks in goldfish/static/sim.js (push lines inside its own block; no edits to shared hot spots).

### Blazing Sunsteel
  PARTIAL: Equipped creature gets +1/+0 for each opponent you have.
  IGNORED: Whenever equipped creature is dealt damage, it deals that much damage to any target.

### Condemn
  SILENT: Put target attacking creature on the bottom of its owner's library. Its controller gains life equal to its toughness.

### Devouring Light
  SILENT: Exile target attacking or blocking creature.

### Karametra's Favor
  IGNORED: Enchanted creature has "{T}: Add one mana of any color."
  EXECUTED: When ~ enters, draw a card.

### Master Warcraft
  IGNORED: Cast ~ only before attackers are declared.
  IGNORED: You choose which creatures attack this turn.
  IGNORED: You choose which creatures block this turn and how those creatures block.

### On Serra's Wings
  IGNORED: Enchanted creature is legendary, gets +1/+1, and has flying, vigilance, and lifelink.

### Presence of Gond
  PARTIAL: Enchanted creature has "{T}: Create a 1/1 green Elf Warrior creature token."

### Relic Seeker
  IGNORED: Renown 1
  IGNORED: When ~ becomes renowned, you may search your library for an Equipment card, reveal it, put it into your hand, then shuffle.

### Slate of Ancestry
  IGNORED: {4}, {T}, Discard your hand: Draw a card for each creature you control.

### Sylvan Reclamation
  IGNORED: Exile up to two target artifacts and/or enchantments.
  SILENT: Basic landcycling {2}

### Tiana, Ship's Caretaker
  IGNORED: Whenever an Aura or Equipment you control is put into a graveyard from the battlefield, you may return that card to its owner's hand at the beginning of the nex

### Trostani Discordant
  IGNORED: At the beginning of your end step, each player gains control of all creatures they own.
  EXECUTED: When Trostani enters, create two 1/1 white Soldier creature tokens with lifelink.

## PRE-W2F: corrupting-influence, dance-of-the-elements (11 cards)
Files owned: tests/engine/pre-w2f.test.js, docs/agents/PRE-W2F.md, and its own parse/fx blocks in goldfish/static/sim.js (push lines inside its own block; no edits to shared hot spots).

### Cavalier of Thorns
  SILENT: When ~ enters, reveal the top five cards of your library. Put a land card from among them onto the battlefield and the rest into your graveyard.
  IGNORED: When ~ dies, you may exile it. If you do, put another target card from your graveyard on top of your library.

### Elemental Spectacle
  IGNORED: Vivid — Create a number of 5/5 red and green Elemental creature tokens equal to the number of colors among permanents you control. Then you gain life equal to t

### Expand the Sphere
  PARTIAL: Look at the top six cards of your library. Put up to two land cards from among them onto the battlefield tapped and the rest on the bottom of your library in a 

### Feed the Infection
  IGNORED: Corrupted — Each opponent who has three or more poison counters loses 3 life.
  EXECUTED: You draw three cards and you lose 3 life.

### Geth's Summons
  SILENT: Corrupted — For each opponent who has three or more poison counters as you cast ~, put up to one target creature card from that player's graveyard onto the batt
  EXECUTED: Return up to one target creature card from your graveyard to the battlefield.

### Hoofprints of the Stag
  IGNORED: {2}{W}, Remove four hoofprint counters from ~: Create a 4/4 white Elemental creature token with flying. Activate only during your turn.
  EXECUTED(scene): Whenever you draw a card, you may put a hoofprint counter on ~.

### Horde of Notions
  IGNORED: {W}{U}{B}{R}{G}: You may play target Elemental card from your graveyard without paying its mana cost.

### Impulsivity
  IGNORED: When ~ enters, you may cast target instant or sorcery card from a graveyard without paying its mana cost. If that spell would be put into a graveyard, exile it 

### Mass of Mysteries
  IGNORED: At the beginning of combat on your turn, another target Elemental you control gains myriad until end of turn.

### Noxious Assault
  PARTIAL: Creatures you control get +2/+2 until end of turn. Whenever a creature blocks this turn, its controller gets a poison counter.

### Phyrexian Atlas
  MANA: {T}: Add one mana of any color.
  IGNORED: Corrupted — Whenever ~ becomes tapped, each opponent who has three or more poison counters loses 1 life.

## PRE-W2G: jeskai-striker, scions-spellcraft-final-fantasy-xiv (12 cards)
Files owned: tests/engine/pre-w2g.test.js, docs/agents/PRE-W2G.md, and its own parse/fx blocks in goldfish/static/sim.js (push lines inside its own block; no edits to shared hot spots).

### Adaptive Training Post
  WAIT: Whenever you cast an instant or sorcery spell, if ~ has fewer than three charge counters on it, put a charge counter on it.
  IGNORED: Remove three charge counters from ~: When you next cast an instant or sorcery spell this turn, copy it and you may choose new targets for the copy.

### Astrologian's Planisphere
  PARTIAL: Equipped creature is a Wizard in addition to its other types and has "Whenever you cast a noncreature spell and whenever you draw your third card each turn, put

### Baral and Kari Zev
  PARTIAL: Whenever you cast your first instant or sorcery spell each turn, you may cast a spell with lesser mana value that shares a card type with it from your hand with

### G'raha Tia, Scion Reborn
  PARTIAL: Throw Wide the Gates — Whenever you cast a noncreature spell, you may pay X life, where X is that spell's mana value. If you do, create a 1/1 colorless Hero cre

### Hildibrand Manderville // Gentleman's Rise
  WAIT: Creature tokens you control get +1/+1.
  IGNORED: When ~ dies, you may cast it from your graveyard as an Adventure until the end of your next turn.

### Krile Baldesion
  IGNORED: Trace Aether — Whenever you cast a noncreature spell, you may return target creature card with mana value equal to that spell's mana value from your graveyard t

### Magma Opus
  PARTIAL: ~ deals 4 damage divided as you choose among any number of targets. Tap two target permanents. Create a 4/4 blue and red Elemental creature token. Draw two card
  EXECUTED: {U/R}{U/R}, Discard ~: Create a Treasure token.

### Manaform Hellkite
  PARTIAL: Whenever you cast a noncreature spell, create an X/X red Dragon Illusion creature token with flying and haste, where X is the amount of mana spent to cast that 

### Reaper's Scythe
  PARTIAL: Equipped creature gets +1/+1 for each soul counter on ~ and is an Assassin in addition to its other types.
  EXECUTED(scene): At the beginning of your end step, put a soul counter on ~ for each player who lost life this turn.

### Transcendent Dragon
  SILENT: When ~ enters, if you cast it, counter target spell. If that spell is countered this way, exile it instead of putting it into its owner's graveyard, then you ma

### Transforming Flourish
  PARTIAL: Destroy target artifact or creature you don't control. If that permanent is destroyed this way, its controller exiles cards from the top of their library until 

### Urianger Augurelt
  WAIT: Whenever you play a land from exile or cast a spell from exile, you gain 2 life.
  PROBE-LIMIT: Draw Arcanum — {T}: Look at the top card of your library. You may exile it face down.
  IGNORED: Play Arcanum — {T}: Until end of turn, you may play cards exiled with ~. Spells you cast this way cost {2} less to cast.

## PRE-W2H: lorehold-legacies (6 cards)
Files owned: tests/engine/pre-w2h.test.js, docs/agents/PRE-W2H.md, and its own parse/fx blocks in goldfish/static/sim.js (push lines inside its own block; no edits to shared hot spots).

### Audacious Reshapers
  PARTIAL: {T}, Sacrifice an artifact: Reveal cards from the top of your library until you reveal an artifact card. Put that card onto the battlefield and the rest on the 

### Battlemage's Bracers
  PARTIAL: Whenever an ability of equipped creature is activated, if it isn't a mana ability, you may pay {1}. If you do, copy that ability. You may choose new targets for

### Laelia, the Blade Reforged
  PARTIAL: Whenever one or more cards are put into exile from your library and/or your graveyard, put a +1/+1 counter on ~.
  EXECUTED(scene): Whenever ~ attacks, exile the top card of your library. You may play that card this turn.

### Osgir, the Reconstructor
  PARTIAL: {1}, Sacrifice an artifact: Target creature you control gets +2/+0 until end of turn.
  EXECUTED(scene): {X}, {T}, Exile an artifact card with mana value X from your graveyard: Create two tokens that are copies of the exiled card. Activate only as a sorcery.

### Pia Nalaar
  PARTIAL: {1}{R}: Target artifact creature gets +1/+0 until end of turn.
  PROBE-LIMIT: {1}, Sacrifice an artifact: Target creature can't block this turn.
  EXECUTED: When ~ enters, create a 1/1 colorless Thopter artifact creature token with flying.

### Reconstruct History
  IGNORED: Return up to one target artifact card, up to one target enchantment card, up to one target instant card, up to one target sorcery card, and up to one target pla
