# TRIAGE-R14: the 369 untested open lines left after round 13 (PROBE-R13-FINAL-SLICES.md), re-triaged on Version 348

Made by `node tools/engine/triage-r13.js --from docs/coverage/PROBE-R13-FINAL-SLICES.md --md docs/coverage/TRIAGE-R14.md` (R14-01, base Version 348 / 2e2ca61f, no sim.js edit). Each card of the appendix is re-probed three ways beyond the first probe: two boards where BOTH sides hold creatures, an artifact, an enchantment, a token, a hand, graveyards and exile (seeds 5 and 9), and a four-seat Pod. The whole state is diffed (permanents with computed power / toughness and keywords, every zone, life, energy, the mana pool), not only the probe counters.

- **probe-limit**: the line works once the board allows it (an applied oracle event names it on a richer board), or it needs a combat / stack / gift / later-turn situation a cast-only probe never makes, or the cast does not resolve. No card work.
- **emit gap**: something runs (state changes, or the log says it) but no oracle event names the line, or the event says `applied, nothing visible changed` while the state does change (EOT pumps, keywords, mana pool: the probe snapshot cannot see them). A probe / emit fix, not a card fix. Caveat: on a card with several lines the state change may come from another line; the card still needs one look.
- **real gap**: the cast resolves, the board offers targets, a hand and yards, and nothing happens: the engine marks the line neutral (no rule), reads only part of it (PARTIAL: the unread clause is quoted), or the "applied" event changes nothing.
- Areas: Pod reach, damage, copy, counters, costs, permissions, other (keyword match on the type line and the line; first match wins in the order copy, permissions, costs, counters, damage, Pod reach).
- The classification is automatic. Spot-check a few SILENT / NOOP cards against sim.js before briefing a session on them.

## Counts

| class | SILENT | NOOP | PARTIAL | total |
|---|---|---|---|---|
| probe-limit | 6 | 33 | 1 | 40 |
| emit gap | 16 | 20 | 0 | 36 |
| real gap | 68 | 26 | 199 | 293 |
| all | 90 | 79 | 200 | 369 |

| area | probe-limit | emit gap | real gap | all |
|---|---|---|---|---|
| Pod reach | 1 | 1 | 22 | 24 |
| damage | 6 | 6 | 58 | 70 |
| copy | 0 | 0 | 5 | 5 |
| counters | 0 | 3 | 53 | 56 |
| costs | 1 | 1 | 29 | 31 |
| permissions | 0 | 0 | 7 | 7 |
| other | 32 | 25 | 119 | 176 |

Cards with a real gap: 285 of 353. Real-gap lines that are SILENT or NOOP (the engine reads nothing, the strongest candidates): 94; PARTIAL real gaps (the engine reads part of the line): 199.

## Ready-made groups of real-gap cards (made from the data)

Real-gap SILENT / NOOP lines whose card no tests/engine or tests/ui file names yet, bucketed by area and by the fx case the compiled card uses, about 7 cards a group (19 groups, 94 cards). Cards in one group share an fx case: give a group to ONE session, and two groups of the same fx case must not run in parallel. Hot-spot owners are the round's briefs, not this tool. A card with several lines sits in one group only (its first real-gap line).

### other / no fx: new parse line (1)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: other

- Inventory Management (SILENT, other): For each Aura and Equipment you control, you may attach it to a creature you control.
- Grave Scrabbler (SILENT, other): When ~ enters, if its madness cost was paid, you may return target creature card from a graveyard to
- Gathering Stone (SILENT, other): When ~ enters and at the beginning of your upkeep, look at the top card of your library. If it's a c
- Break the Ice (SILENT, other): Destroy target land that is snow or could produce {C}.
- Semester's End (SILENT, other): Exile any number of target creatures and/or planeswalkers you control. At the beginning of the next 
- Vanishing Verse (SILENT, other): Exile target monocolored permanent.
- Nightshade Assassin (SILENT, other): When ~ enters, you may reveal X black cards in your hand. If you do, target creature gets -X/-X unti

### other / no fx: new parse line (2)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: other

- Meltdown (SILENT, other): Destroy each artifact with mana value X or less.
- Not Dead After All (SILENT, other): Until end of turn, target creature you control gains "When ~ dies, return it to the battlefield tapp
- Echoing Truth (SILENT, other): Return target nonland permanent and all other permanents with the same name as that permanent to the
- Danitha, Benalia's Hope (SILENT, other): When ~ enters, you may put an Aura or Equipment card from your hand or graveyard onto the battlefiel
- Gaze of Granite (SILENT, other): Destroy each nonland permanent with mana value X or less.
- Runic Repetition (SILENT, other): Return target exiled card with flashback you own to your hand.
- Selfless Safewright (SILENT, other): When ~ enters, choose a creature type. Other permanents you control of that type gain hexproof and i

### other / no fx: new parse line (3)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: other

- Peel from Reality (SILENT, other): Return target creature you control and target creature you don't control to their owners' hands.
- Ravnica at War (SILENT, other): Exile all multicolored permanents.
- Majestic Genesis (SILENT, other): Reveal the top X cards of your library, where X is the greatest mana value of a commander you own on
- Flood of Tears (SILENT, other): Return all nonland permanents to their owners' hands. If you return four or more nontoken permanents
- Consign to Dust (SILENT, other): Destroy any number of target artifacts and/or enchantments.
- Sanctifier en-Vec (SILENT, other): When ~ enters, exile all cards that are black or red from all graveyards.
- Scurrilous Sentry (SILENT, other): Whenever ~ enters or attacks, it connives.

### other / no fx: new parse line (4)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: other

- Mists of Lórien (SILENT, other): Return target nonland permanent and each other nonland permanent with the same mana value as that pe
- Pest Infestation (SILENT, other): Destroy up to X target artifacts and/or enchantments. Create twice X 1/1 black and green Pest creatu
- Traumatic Visions (SILENT, other): Basic landcycling {1}{U}
- Risen Reef (SILENT, other): Whenever ~ or another Elemental you control enters, look at the top card of your library. If it's a 
- Aethermage's Touch (SILENT, other): Reveal the top four cards of your library. You may put a creature card from among them onto the batt
- Everything Comes to Dust (SILENT, other): Exile all creatures except those that share a creature type with a creature that convoked ~, all art
- Slinn Voda, the Rising Deep (SILENT, other): When ~ enters, if it was kicked, return all creatures to their owners' hands except for Merfolk, Kra

### other / no fx: new parse line (5)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: other

- Ghostway (SILENT, other): Exile each creature you control. Return those cards to the battlefield under their owner's control a
- Scourge of Fleets (SILENT, other): When ~ enters, return each creature your opponents control with toughness X or less to its owner's h
- Spectral Deluge (SILENT, other): Return each creature your opponents control with toughness X or less to its owner's hand, where X is
- Woodfall Primus (SILENT, other): When ~ enters, destroy target noncreature permanent.
- Teferi's Time Twist (SILENT, other): Exile target permanent you control. Return that card to the battlefield under its owner's control at
- Soul of New Phyrexia (NOOP, other): {5}: Permanents you control gain indestructible until end of turn.
- Sakura-Tribe Scout (NOOP, other): {T}: You may put a land card from your hand onto the battlefield.

### damage / no fx: new parse line (1)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: damage

- Windswift Slice (SILENT, damage): Target creature you control deals damage equal to its power to target creature you don't control. Cr
- Prismatic Strands (SILENT, damage): Prevent all damage that sources of the color of your choice would deal this turn.
- Moonmist (SILENT, damage): Transform all Humans. Prevent all combat damage that would be dealt this turn by creatures other tha
- Noxious Ghoul (SILENT, damage): Whenever ~ or another Zombie enters, all non-Zombie creatures get -1/-1 until end of turn.
- Rain of Filth (SILENT, damage): Until end of turn, lands you control gain "Sacrifice ~: Add {B}."
- Massacre Girl (SILENT, damage): When ~ enters, each other creature gets -1/-1 until end of turn. Whenever a creature dies this turn,
- Apex Altisaur (SILENT, damage): When ~ enters, it fights up to one target creature you don't control.

### damage / no fx: new parse line (2)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: damage

- Cataclysmic Gearhulk (SILENT, damage): When ~ enters, each player chooses an artifact, a creature, an enchantment, and a planeswalker from 
- Horrific Assault (SILENT, damage): Target creature you control deals damage equal to its power to target creature or planeswalker you d
- Druid's Deliverance (SILENT, damage): Prevent all combat damage that would be dealt to you this turn. Populate.

### Pod reach / no fx: new parse line (1)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: Pod reach

- Druid of Purification (SILENT, Pod reach): When ~ enters, starting with you, each player may choose an artifact or enchantment you don't contro
- River's Rebuke (SILENT, Pod reach): Return all nonland permanents target player controls to their owner's hand.
- Inevitable Betrayal (SILENT, Pod reach): Search target opponent's library for a creature card and put that card onto the battlefield under yo
- Tourach's Canticle (SILENT, Pod reach): Target opponent reveals their hand. You choose a card from it. That player discards that card, then 
- Stalking Leonin (SILENT, Pod reach): When ~ enters, secretly choose an opponent.
- Rootweaver Druid (SILENT, Pod reach): When ~ enters, each opponent may search their library for up to three basic land cards. They each pu
- Crabomination (SILENT, Pod reach): When ~ enters, target opponent exiles the top card of their library, a card at random from their gra

### Pod reach / no fx: new parse line (2)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: Pod reach

- Animal Magnetism (SILENT, Pod reach): Reveal the top five cards of your library. An opponent chooses a creature card from among them. Put 
- Dimir Machinations (SILENT, Pod reach): Look at the top three cards of target player's library. Exile any number of those cards, then put th
- Crafty Cutpurse (SILENT, Pod reach): When ~ enters, each token that would be created under an opponent's control this turn is created und

### counters / no fx: new parse line (1)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: counters

- Lightform (SILENT, counters): When ~ enters, it becomes an Aura with enchant creature. Manifest the top card of your library and a
- Cloudform (SILENT, counters): When ~ enters, it becomes an Aura with enchant creature. Manifest the top card of your library and a
- Grey Host Reinforcements (SILENT, counters): When ~ enters, exile target player's graveyard. Put a number of +1/+1 counters on ~ equal to the num
- Oversimplify (SILENT, counters): Exile all creatures. Each player creates a 0/0 green and blue Fractal creature token and puts a numb
- Spectacular Showdown (SILENT, counters): Put a double strike counter on target creature, then goad each creature that had a double strike cou
- Clever Concealment (SILENT, counters): Any number of target nonland permanents you control phase out.
- Ghastly Conscription (SILENT, counters): Exile all creature cards from target player's graveyard in a face-down pile, shuffle that pile, then

### counters / no fx: new parse line (2)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: counters

- Wave Goodbye (SILENT, counters): Return each creature without a +1/+1 counter on it to its owner's hand.

### counters / counters

fx case: counters; area: counters

- Lux Cannon (SILENT, counters): {T}, Remove three charge counters from ~: Destroy target permanent.
- Drillworks Mole (NOOP, counters): {2}, {T}: Put a +1/+1 counter on ~ and a +1/+1 counter on up to one target commander creature you co
- Animal Sanctuary (NOOP, counters): {2}, {T}: Put a +1/+1 counter on target Bird, Cat, Dog, Goat, Ox, or Snake.
- Patron of the Valiant (NOOP, counters): When ~ enters, put a +1/+1 counter on each creature you control with a +1/+1 counter on it.
- Strength of Will (NOOP, counters): Until end of turn, target creature you control gains indestructible and "Whenever ~ is dealt damage,

### permissions / mixed fx

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: permissions

- Deathbringer Regent (SILENT, permissions): When ~ enters, if you cast it from your hand and there are five or more other creatures on the battl
- Bringer of the Last Gift (SILENT, permissions): When ~ enters, if you cast it, each player sacrifices all other creatures they control. Then each pl
- Cacophony Unleashed (SILENT, permissions): When ~ enters, if you cast it, destroy all nonenchantment creatures.
- Marath, Will of the Wild (NOOP, permissions): ~ enters with a number of +1/+1 counters on it equal to the amount of mana spent to cast it.

### other / mixed fx (1)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: other

- Gingerbread Cabin (SILENT, other): When ~ enters untapped, create a Food token.
- Elven Ambush (NOOP, other): Create a 1/1 green Elf Warrior creature token for each Elf you control.
- Cloud of Faeries (NOOP, other): When ~ enters, untap up to two lands.
- Palinchron (NOOP, other): When ~ enters, untap up to seven lands.
- Lucid Dreams (NOOP, other): Draw X cards, where X is the number of card types among cards in your graveyard.
- Earthshaker Dreadmaw (NOOP, other): When ~ enters, draw a card for each other Dinosaur you control.
- Bilbo's Gambit (NOOP, other): Gift a Treasure

### other / mixed fx (2)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: other

- Long River's Pull (NOOP, other): Gift a card
- Fiery Inscription (NOOP, other): When ~ enters, the Ring tempts you.
- Inherited Envelope (NOOP, other): When ~ enters, the Ring tempts you.
- Circle of the Land Druid (SILENT, other): When ~ enters, you may mill four cards.
- Arboreal Grazer (NOOP, other): When ~ enters, you may put a land card from your hand onto the battlefield tapped.
- Restoration Magic (NOOP, other): • Cure — {0} — Target permanent gains hexproof and indestructible until end of turn.
- Deploy the Gatewatch (NOOP, other): Look at the top seven cards of your library. Put up to two planeswalker cards from among them onto t

### other / mixed fx (3)

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: other

- Storm God's Oracle (NOOP, other): {1}: ~ gets +1/-1 until end of turn.

### damage / mixed fx

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: damage

- Kogla, the Titan Ape (SILENT, damage): When ~ enters, it fights up to one target creature you don't control.
- Consuming Corruption (NOOP, damage): ~ deals X damage to target creature or planeswalker and you gain X life, where X is the number of Sw

### counters / mixed fx

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: counters

- Monstrosity of the Lake (NOOP, counters): When ~ enters, you may pay {5}. If you do, tap all creatures your opponents control, then put a stun
- Galadriel's Dismissal (NOOP, counters): Target creature phases out. If ~ was kicked, each creature target player controls phases out instead
- Satsuki, the Living Lore (NOOP, counters): {T}: Put a lore counter on each Saga you control. Activate only as a sorcery.

### copy / mixed fx

fx case: none or mixed (a parse line in analyzeAbilities each, in the session's own block); area: copy

- Clone Legion (NOOP, copy): For each creature target player controls, create a token that's a copy of that creature.
- Garth One-Eye (NOOP, copy): {T}: Choose a card name that hasn't been chosen from among Disenchant, Braingeyser, Terror, Shivan D

## real gap lines

### real gap: Pod reach (22)

| card | line | probe | what is wrong |
|---|---|---|---|
| Druid of Purification | When ~ enters, starting with you, each player may choose an artifact or enchantment you do | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| River's Rebuke | Return all nonland permanents target player controls to their owner's hand. | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Inevitable Betrayal | Search target opponent's library for a creature card and put that card onto the battlefiel | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Tourach's Canticle | Target opponent reveals their hand. You choose a card from it. That player discards that c | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Stalking Leonin | When ~ enters, secretly choose an opponent. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Rootweaver Druid | When ~ enters, each opponent may search their library for up to three basic land cards. Th | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Crabomination | When ~ enters, target opponent exiles the top card of their library, a card at random from | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Animal Magnetism | Reveal the top five cards of your library. An opponent chooses a creature card from among  | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Dimir Machinations | Look at the top three cards of target player's library. Exile any number of those cards, t | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Crafty Cutpurse | When ~ enters, each token that would be created under an opponent's control this turn is c | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Skullwinder | When ~ enters, return target card from your graveyard to your hand, then choose an opponen | PARTIAL | the engine reads only part of the line; unread: That player returns a card from their graveyard to their hand. |
| Veteran Soldier | Commander creatures you own have "Whenever ~ attacks a player, if no opponent has more lif | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Drumbellower | Untap all creatures you control during each other player's untap step. | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Blazing Sunsteel | Equipped creature gets +1/+0 for each opponent you have. | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Magister of Worth | Will of the council — When ~ enters, starting with you, each player votes for grace or con | PARTIAL | the engine reads only part of the line; unread: starting with you, each player votes for grace or condemnation. If grace gets more votes, each player returns each creature card from their gr |
| Scourge of the Throne | Whenever ~ attacks for the first time each turn, if it's attacking the player with the mos | PARTIAL | the engine reads only part of the line; unread: for the first time each turn, if it's attacking the player with the most life or tied for most life, untap all attacking creatures. |
| Galadriel, Elven-Queen | Will of the council — At the beginning of combat on your turn, if another Elf entered the  | PARTIAL | the engine reads only part of the line; unread: if another Elf entered the battlefield under your control this turn, starting with you, each player votes for dominion or guidance. |
| Elrond of the White Council | Secret council — When ~ enters, each player secretly votes for fellowship or aid, then tho | PARTIAL | the engine reads only part of the line; unread: each player secretly votes for fellowship or aid, then those votes are revealed. For each fellowship vote, the voter chooses a creature they c |
| Sylvan Offering | Choose an opponent. You and that player each create an X/X green Treefolk creature token. | PARTIAL | the engine reads only part of the line; unread: Choose an opponent. |
| Sylvan Offering | Choose an opponent. You and that player each create X 1/1 green Elf Warrior creature token | PARTIAL | the engine reads only part of the line; unread: Choose an opponent. |
| The Second Doctor | How Civil of You — At the beginning of your end step, each player may draw a card. Each op | PARTIAL | the engine reads only part of the line; unread: Each opponent who does can't attack you or permanents you control during their next turn. |
| Master of Ceremonies | At the beginning of your upkeep, each opponent chooses money, friends, or secrets. For eac | PARTIAL | the engine reads only part of the line; unread: each opponent chooses money, friends, or secrets. |

### real gap: damage (58)

| card | line | probe | what is wrong |
|---|---|---|---|
| Windswift Slice | Target creature you control deals damage equal to its power to target creature you don't c | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Kogla, the Titan Ape | When ~ enters, it fights up to one target creature you don't control. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Prismatic Strands | Prevent all damage that sources of the color of your choice would deal this turn. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Moonmist | Transform all Humans. Prevent all combat damage that would be dealt this turn by creatures | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Noxious Ghoul | Whenever ~ or another Zombie enters, all non-Zombie creatures get -1/-1 until end of turn. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Rain of Filth | Until end of turn, lands you control gain "Sacrifice ~: Add {B}." | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Massacre Girl | When ~ enters, each other creature gets -1/-1 until end of turn. Whenever a creature dies  | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Apex Altisaur | When ~ enters, it fights up to one target creature you don't control. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Cataclysmic Gearhulk | When ~ enters, each player chooses an artifact, a creature, an enchantment, and a planeswa | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Horrific Assault | Target creature you control deals damage equal to its power to target creature or planeswa | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Druid's Deliverance | Prevent all combat damage that would be dealt to you this turn. Populate. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Consuming Corruption | ~ deals X damage to target creature or planeswalker and you gain X life, where X is the nu | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Feywild Visitor | Commander creatures you own have "Whenever one or more nontoken creatures you control deal | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Haunted Fengraf | {3}, {T}, Sacrifice ~: Return a creature card at random from your graveyard to your hand. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Hearthhull, the Worldseed | Whenever you sacrifice a land, each opponent loses 2 life. | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Eden, Seat of the Sanctum | {5}, {T}: Mill two cards. Then you may sacrifice ~. When you do, return another target per | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Burning Anger | Enchanted creature has "{T}: ~ deals damage equal to its power to any target." | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Hedron Detonator | {T}, Sacrifice two artifacts: Exile the top card of your library. You may play that card t | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Viridian Longbow | Equipped creature has "{T}: ~ deals 1 damage to any target." | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Yusri, Fortune's Flame | Whenever ~ attacks, choose a number between 1 and 5. Flip that many coins. For each flip y | PARTIAL | the engine reads only part of the line; unread: choose a number between 1 and 5. Flip that many coins. If you won five flips this way, you may cast spells from your hand this turn without pa |
| Fodder Tosser | {T}, Discard a card: ~ deals 2 damage to target player or planeswalker. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Wildheart Invoker | {8}: Target creature gets +5/+5 and gains trample until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Skarrg, the Rage Pits | {R}{G}, {T}: Target creature gets +1/+1 and gains trample until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Magma Opus | ~ deals 4 damage divided as you choose among any number of targets. Tap two target permane | PARTIAL | the engine reads only part of the line; unread: (3 effects for 4 sentences) |
| Pippin, Warden of Isengard | {T}, Sacrifice four Foods: Other creatures you control get +3/+3 and gain haste until end  | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Rhonas the Indomitable | {2}{G}: Another target creature gets +2/+0 and gains trample until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Smothering Abomination | Whenever you sacrifice a creature, draw a card. | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Spawning Grounds | Enchanted land has "{T}: Create a 5/5 green Beast creature token with trample." | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Necrotic Hex | Each player sacrifices six creatures of their choice. You create six tapped 2/2 black Zomb | PARTIAL | the engine reads only part of the line; unread: (1 effects for 2 sentences) |
| Knight of the Ebon Legion | {2}{B}: ~ gets +3/+3 and gains deathtouch until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Whisper, Blood Liturgist | {T}, Sacrifice two creatures: Return target creature card from your graveyard to the battl | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Fungal Plots | Sacrifice two Saprolings: You gain 2 life and draw a card. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Nemata, Primeval Warden | {1}{B}, Sacrifice two Saprolings: Draw a card. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Fires of Yavimaya | Sacrifice ~: Target creature gets +2/+2 until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Brainstone | {2}, {T}, Sacrifice ~: Draw three cards, then put two cards from your hand on top of your  | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| The Gitrog, Ravenous Ride | Whenever ~ deals combat damage to a player, you may sacrifice a creature that saddled it t | PARTIAL | the engine reads only part of the line; unread: (1 effects for 2 sentences) |
| Necrotic Sliver | All Slivers have "{3}, Sacrifice ~: Destroy target permanent." | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Atzocan Seer | Sacrifice ~: Return target Dinosaur card from your graveyard to your hand. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Agent of the Iron Throne | Commander creatures you own have "Whenever an artifact or creature you control is put into | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Marauding Raptor | Whenever another creature you control enters, ~ deals 2 damage to it. If a Dinosaur is dea | PARTIAL | the engine reads only part of the line; unread: ~ deals 2 damage to it. |
| Marionette Master | Whenever an artifact you control is put into a graveyard from the battlefield, target oppo | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Toralf, God of Fury // Toralf's Hammer | Equipped creature has "{1}{R}, {T}, Unattach ~: It deals 3 damage to any target. Return ~  | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Port of Karfell | {3}{U}{B}{B}, {T}, Sacrifice ~: Mill four cards, then return a creature card from your gra | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| The Underworld Cookbook | {4}, {T}, Sacrifice ~: Return target creature card from your graveyard to your hand. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Seal of Removal | Sacrifice ~: Return target creature to its owner's hand. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Doomed Necromancer | {B}, {T}, Sacrifice ~: Return target creature card from your graveyard to the battlefield. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Golem Artisan | {2}: Target artifact creature gains your choice of flying, trample, or haste until end of  | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Bone-Cairn Butcher | Attacking tokens you control have deathtouch. | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Starfall Invocation | Destroy all creatures. If the gift was promised, return a creature card put into your grav | PARTIAL | the engine reads only part of the line; unread: If the gift was promised, return a creature card put into your graveyard this way to the battlefield under your control. |
| Lupinflower Village | {1}{W}, {T}, Sacrifice ~: Look at the top six cards of your library. You may reveal a Bat, | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Xantcha, Sleeper Agent | {3}: ~'s controller loses 2 life and you draw a card. Any player may activate this ability | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Bonecaller Cleric | {3}{B}, Sacrifice ~: Return target creature card from your graveyard to the battlefield. A | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Passionate Archaeologist | Commander creatures you own have "Whenever you cast a spell from exile, ~ deals damage equ | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Capricious Sliver | Sliver creatures you control have "Whenever ~ deals combat damage to a player, exile the t | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Mavren Fein, Dusk Apostle | Whenever one or more nontoken Vampires you control attack, create a 1/1 white Vampire crea | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Stensian Sanguinist // Exsanguinate | Whenever you attack, target creature gains deathtouch until end of turn. Whenever that cre | PARTIAL | the engine reads only part of the line; unread: Whenever that creature deals combat damage to a player this combat, ~ becomes prepared. |
| Titan of Eternal Fire | Each Human creature you control has "{R}, {T}: ~ deals 1 damage to any target." | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Apprentice Necromancer | {B}, {T}, Sacrifice ~: Return target creature card from your graveyard to the battlefield. | PARTIAL | the engine marks the line yours (approximated, not fully read) |

### real gap: copy (5)

| card | line | probe | what is wrong |
|---|---|---|---|
| Clone Legion | For each creature target player controls, create a token that's a copy of that creature. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Garth One-Eye | {T}: Choose a card name that hasn't been chosen from among Disenchant, Braingeyser, Terror | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Ultron, Artificial Malevolence | Whenever another nontoken artifact you control enters, you may pay {2}. If you do, create  | PARTIAL | the engine reads only part of the line; unread: you may pay {2}. If the token isn't a creature, it becomes a 2/2 Robot Villain creature in addition to its other types. |
| Firion, Wild Rose Warrior | Whenever a nontoken Equipment you control enters, create a token that's a copy of it, exce | PARTIAL | the engine reads only part of the line; unread: Sacrifice that token at the beginning of the next upkeep. |
| Benthic Anomaly | When you cast ~, for each opponent, choose a creature that player controls. Create a token | PARTIAL | the engine reads only part of the line; unread: for each opponent, choose a creature that player controls. |

### real gap: counters (53)

| card | line | probe | what is wrong |
|---|---|---|---|
| Lightform | When ~ enters, it becomes an Aura with enchant creature. Manifest the top card of your lib | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Lux Cannon | {T}, Remove three charge counters from ~: Destroy target permanent. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Cloudform | When ~ enters, it becomes an Aura with enchant creature. Manifest the top card of your lib | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Grey Host Reinforcements | When ~ enters, exile target player's graveyard. Put a number of +1/+1 counters on ~ equal  | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Oversimplify | Exile all creatures. Each player creates a 0/0 green and blue Fractal creature token and p | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Spectacular Showdown | Put a double strike counter on target creature, then goad each creature that had a double  | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Clever Concealment | Any number of target nonland permanents you control phase out. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Ghastly Conscription | Exile all creature cards from target player's graveyard in a face-down pile, shuffle that  | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Wave Goodbye | Return each creature without a +1/+1 counter on it to its owner's hand. | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Drillworks Mole | {2}, {T}: Put a +1/+1 counter on ~ and a +1/+1 counter on up to one target commander creat | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Animal Sanctuary | {2}, {T}: Put a +1/+1 counter on target Bird, Cat, Dog, Goat, Ox, or Snake. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Patron of the Valiant | When ~ enters, put a +1/+1 counter on each creature you control with a +1/+1 counter on it | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Monstrosity of the Lake | When ~ enters, you may pay {5}. If you do, tap all creatures your opponents control, then  | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Galadriel's Dismissal | Target creature phases out. If ~ was kicked, each creature target player controls phases o | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Satsuki, the Living Lore | {T}: Put a lore counter on each Saga you control. Activate only as a sorcery. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Strength of Will | Until end of turn, target creature you control gains indestructible and "Whenever ~ is dea | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Stocking the Pantry | {2}, Remove a supply counter from ~: Draw a card. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Noble Heritage | Commander creatures you own have "When ~ enters and at the beginning of your upkeep, each  | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Gluntch, the Bestower | At the beginning of your end step, choose a player. They put two +1/+1 counters on a creat | PARTIAL | the engine reads only part of the line; unread: choose a player. |
| Realm Seekers | {2}{G}, Remove a +1/+1 counter from ~: Search your library for a land card, reveal it, put | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Spawning Pit | {1}, Remove two charge counters from ~: Create a 2/2 colorless Spawn artifact creature tok | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Yes Man, Personal Securitron | {T}: Target opponent gains control of ~. When they do, you draw two cards and put a quest  | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Sunset Pyramid | {2}, {T}, Remove a brick counter from ~: Draw a card. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Teachings of the Kirin // Kirin-Touched Orochi | Whenever ~ attacks, Exile target noncreature card from a graveyard. When you do, put a +1/ | PARTIAL | the engine reads only part of the line; unread: (1 effects for 2 sentences) |
| Myr Scrapling | Sacrifice ~: Put a +1/+1 counter on target creature. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Jolene, the Plunder Queen | Sacrifice five Treasures: Put five +1/+1 counters on ~. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| World at War | After the second main phase this turn, there's an additional combat phase followed by an a | PARTIAL | the engine reads only part of the line; unread: At the beginning of that combat, untap all creatures that attacked this turn. |
| Capricopian | {2}: Put a +1/+1 counter on ~, then you may reselect which player ~ is attacking. Only the | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Noble's Purse | {T}, Remove a coin counter from ~: Create a Treasure token. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Well Rested | Enchanted creature has "Whenever ~ becomes untapped, put two +1/+1 counters on it, then yo | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Venat, Heart of Hydaelyn // Hydaelyn, the Mothercrystal | Blessing of Light — At the beginning of combat on your turn, put a +1/+1 counter on anothe | PARTIAL | the engine reads only part of the line; unread: Until your next turn, it gains indestructible. |
| Ashling the Pilgrim | {1}{R}: Put a +1/+1 counter on Ashling. If this is the third time this ability has resolve | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Wither and Bloom | {1}{B}, Exile ~ from your graveyard: Put a +1/+1 counter on target creature you control. A | PARTIAL | the engine reads only part of the line; unread: Activate only as a sorcery. |
| Hydra Trainer | You may exert ~ as it attacks. When you do, target creature gets +X/+X until end of turn,  | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Suppression Ray // Orderly Plaza | Tap all creatures target player controls. You may pay any amount of {E}. If you do, choose | PARTIAL | the engine reads only part of the line; unread: Tap all creatures target player controls. You may pay any amount of {E}. If you do, choose up to that many creatures tapped this way. |
| Take the Bait | Prevent all combat damage that would be dealt to you and planeswalkers you control this tu | PARTIAL | the engine reads only part of the line; unread: Prevent all combat damage that would be dealt to you and planeswalkers you control this turn. Untap all attacking creatures and goad them. |
| Luxior, Giada's Gift | Equipped creature gets +1/+1 for each counter on it. | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Relentless Assault | Untap all creatures that attacked this turn. After this main phase, there is an additional | PARTIAL | the engine reads only part of the line; unread: Untap all creatures that attacked this turn. |
| Kenku Artificer | Homunculus Servant — When ~ enters, put three +1/+1 counters on up to one target noncreatu | PARTIAL | the engine reads only part of the line; unread: That artifact becomes a 0/0 Homunculus artifact creature with flying. |
| Light of Promise | Enchanted creature has "Whenever you gain life, put that many +1/+1 counters on ~." | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Grimoire of the Dead | {1}, {T}, Discard a card: Put a study counter on ~. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Invigorating Hot Spring | Remove a +1/+1 counter from ~: Put a +1/+1 counter on target creature you control. Activat | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Argent Dais | {2}, {T}, Remove two oil counters from ~: Exile another target nonland permanent. Its cont | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Mari, the Killing Quill | Assassins, Mercenaries, and Rogues you control have deathtouch and "Whenever ~ deals comba | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Perch Protection | Create four 2/2 blue Bird creature tokens with flying. If the gift was promised, all perma | PARTIAL | the engine reads only part of the line; unread: If the gift was promised, all permanents you control phase out, and until your next turn, your life total can't change and you gain protection |
| Illusionist's Gambit | Remove all attacking creatures from combat and untap them. After this phase, there is an a | PARTIAL | the engine reads only part of the line; unread: Remove all attacking creatures from combat and untap them. Each of those creatures attacks that combat if able. They can't attack you or plane |
| Agent of the Shadow Thieves | Commander creatures you own have "Whenever ~ attacks a player, if no opponent has more lif | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Jon Irenicus, Shattered One | At the beginning of your end step, target opponent gains control of up to one target creat | PARTIAL | the engine reads only part of the line; unread: target opponent gains control of up to one target creature you control. It's goaded for the rest of the game and it gains "~ can't be sacrific |
| Cryogen Relic | {1}{U}, Sacrifice ~: Put a stun counter on up to one target tapped creature. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Dionus, Elvish Archdruid | Elves you control have "Whenever ~ becomes tapped during your turn, untap it and put a +1/ | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Investigator's Journal | {2}, {T}, Remove a suspect counter from ~: Draw a card. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Seize the Day | Untap target creature. After this main phase, there is an additional combat phase followed | PARTIAL | the engine reads only part of the line; unread: (1 effects for 2 sentences) |
| Call the Spirit Dragons | At the beginning of your upkeep, for each color, put a +1/+1 counter on a Dragon you contr | PARTIAL | the engine marks the line partial (approximated, not fully read) |

### real gap: costs (29)

| card | line | probe | what is wrong |
|---|---|---|---|
| Lunar Convocation | {1}{B}, Pay 2 life: Draw a card. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Ghen, Arcanum Weaver | {R}{W}{B}, {T}, Sacrifice an enchantment: Return target enchantment card from your graveya | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Spawning Pit | Sacrifice a creature: Put a charge counter on ~. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Makeshift Munitions | {1}, Sacrifice an artifact or creature: ~ deals 1 damage to any target. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Filigree Vector | {1}, {T}, Sacrifice another artifact: Proliferate. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Breya's Apprentice | {T}, Sacrifice an artifact: Exile the top card of your library. Until the end of your next | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Breya's Apprentice | {T}, Sacrifice an artifact: Target creature gets +2/+0 until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Inspiring Statuary | Nonartifact spells you cast have improvise. | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Audacious Reshapers | {T}, Sacrifice an artifact: Reveal cards from the top of your library until you reveal an  | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Street Urchin | Commander creatures you own have "{1}, Sacrifice another creature or an artifact: ~ deals  | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Nemata, Primeval Warden | {G}, Sacrifice a Saproling: ~ gets +2/+2 until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Gilt-Blade Prowler | {1}, {T}, Pay 1 life: Draw a card. Activate only if you've discarded a card this turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Glimmer Bairn | Sacrifice a token: ~ gets +2/+2 until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Combine Chrysalis | {2}{G}{U}, {T}, Sacrifice a token: Create a 4/4 green Beast creature token. Activate only  | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Defiant Salvager | Sacrifice an artifact or creature: Put a +1/+1 counter on ~. Activate only as a sorcery. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Marrow-Gnawer | {T}, Sacrifice a Rat: Create X 1/1 black Rat creature tokens, where X is the number of Rat | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Retrofitter Foundry | {1}, {T}, Sacrifice a Servo: Create a 1/1 colorless Thopter artifact creature token with f | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Retrofitter Foundry | {T}, Sacrifice a Thopter: Create a 4/4 colorless Construct artifact creature token. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Osgir, the Reconstructor | {1}, Sacrifice an artifact: Target creature you control gets +2/+0 until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Clan Crafter | Commander creatures you own have "{2}, Sacrifice an artifact: Put a +1/+1 counter on ~ and | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Ramunap Ruins | {2}{R}{R}, {T}, Sacrifice a Desert: ~ deals 2 damage to each opponent. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Pyre of Heroes | {2}, {T}, Sacrifice a creature: Search your library for a creature card that shares a crea | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Quest for the Necropolis | {5}{B}, Sacrifice ~: Put target creature card from a graveyard onto the battlefield under  | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Extruder | Sacrifice an artifact: Put a +1/+1 counter on target creature. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Repurposing Bay | {2}, {T}, Sacrifice another artifact: Search your library for an artifact card with mana v | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Bloodtracker | {B}, Pay 2 life: Put a +1/+1 counter on ~. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Shilgengar, Sire of Famine | Sacrifice another creature: Create a Blood token. If you sacrificed an Angel this way, cre | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Throne of Geth | {T}, Sacrifice an artifact: Proliferate. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Hammer of Purphoros | {2}{R}, {T}, Sacrifice a land: Create a 3/3 colorless Golem enchantment artifact creature  | PARTIAL | the engine marks the line yours (approximated, not fully read) |

### real gap: permissions (7)

| card | line | probe | what is wrong |
|---|---|---|---|
| Deathbringer Regent | When ~ enters, if you cast it from your hand and there are five or more other creatures on | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Bringer of the Last Gift | When ~ enters, if you cast it, each player sacrifices all other creatures they control. Th | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Cacophony Unleashed | When ~ enters, if you cast it, destroy all nonenchantment creatures. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Marath, Will of the Wild | ~ enters with a number of +1/+1 counters on it equal to the amount of mana spent to cast i | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Raggadragga, Goreguts Boss | Whenever you cast a spell, if at least seven mana was spent to cast it, untap target creat | PARTIAL | the engine reads only part of the line; unread: (1 effects for 2 sentences) |
| Elder Brain | Whenever ~ attacks a player, exile all cards from that player's hand, then they draw that  | PARTIAL | the engine reads only part of the line; unread: You may play lands and cast spells from among the exiled cards for as long as they remain exiled. If you cast a spell this way, you may spend  |
| Abstruse Appropriation | Exile target nonland permanent. You may cast that card for as long as it remains exiled, a | PARTIAL | the engine reads only part of the line; unread: You may cast that card for as long as it remains exiled, and you may spend colorless mana as though it were mana of any color to cast that spe |

### real gap: other (119)

| card | line | probe | what is wrong |
|---|---|---|---|
| Inventory Management | For each Aura and Equipment you control, you may attach it to a creature you control. | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Grave Scrabbler | When ~ enters, if its madness cost was paid, you may return target creature card from a gr | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Gathering Stone | When ~ enters and at the beginning of your upkeep, look at the top card of your library. I | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Break the Ice | Destroy target land that is snow or could produce {C}. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Semester's End | Exile any number of target creatures and/or planeswalkers you control. At the beginning of | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Vanishing Verse | Exile target monocolored permanent. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Nightshade Assassin | When ~ enters, you may reveal X black cards in your hand. If you do, target creature gets  | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Meltdown | Destroy each artifact with mana value X or less. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Not Dead After All | Until end of turn, target creature you control gains "When ~ dies, return it to the battle | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Echoing Truth | Return target nonland permanent and all other permanents with the same name as that perman | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Danitha, Benalia's Hope | When ~ enters, you may put an Aura or Equipment card from your hand or graveyard onto the  | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Gaze of Granite | Destroy each nonland permanent with mana value X or less. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Runic Repetition | Return target exiled card with flashback you own to your hand. | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Selfless Safewright | When ~ enters, choose a creature type. Other permanents you control of that type gain hexp | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Peel from Reality | Return target creature you control and target creature you don't control to their owners'  | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Ravnica at War | Exile all multicolored permanents. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Circle of the Land Druid | When ~ enters, you may mill four cards. | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Majestic Genesis | Reveal the top X cards of your library, where X is the greatest mana value of a commander  | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Flood of Tears | Return all nonland permanents to their owners' hands. If you return four or more nontoken  | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Consign to Dust | Destroy any number of target artifacts and/or enchantments. | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Sanctifier en-Vec | When ~ enters, exile all cards that are black or red from all graveyards. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Scurrilous Sentry | Whenever ~ enters or attacks, it connives. | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Mists of Lórien | Return target nonland permanent and each other nonland permanent with the same mana value  | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Pest Infestation | Destroy up to X target artifacts and/or enchantments. Create twice X 1/1 black and green P | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Traumatic Visions | Basic landcycling {1}{U} | SILENT | nothing changes on a board with targets, a hand and yards and no oracle event names the line |
| Risen Reef | Whenever ~ or another Elemental you control enters, look at the top card of your library.  | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Aethermage's Touch | Reveal the top four cards of your library. You may put a creature card from among them ont | SILENT | no rule: the engine marks the line neutral (solo) and nothing happens on a board with targets, a hand and yards |
| Everything Comes to Dust | Exile all creatures except those that share a creature type with a creature that convoked  | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Slinn Voda, the Rising Deep | When ~ enters, if it was kicked, return all creatures to their owners' hands except for Me | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Ghostway | Exile each creature you control. Return those cards to the battlefield under their owner's | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Scourge of Fleets | When ~ enters, return each creature your opponents control with toughness X or less to its | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Spectral Deluge | Return each creature your opponents control with toughness X or less to its owner's hand,  | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Woodfall Primus | When ~ enters, destroy target noncreature permanent. | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Gingerbread Cabin | When ~ enters untapped, create a Food token. | SILENT | nothing changes on a board with targets, a hand and yards and no oracle event names the line |
| Teferi's Time Twist | Exile target permanent you control. Return that card to the battlefield under its owner's  | SILENT | no rule: the engine marks the line neutral (opp) and nothing happens on a board with targets, a hand and yards |
| Elven Ambush | Create a 1/1 green Elf Warrior creature token for each Elf you control. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Cloud of Faeries | When ~ enters, untap up to two lands. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Arboreal Grazer | When ~ enters, you may put a land card from your hand onto the battlefield tapped. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Restoration Magic | • Cure — {0} — Target permanent gains hexproof and indestructible until end of turn. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Lucid Dreams | Draw X cards, where X is the number of card types among cards in your graveyard. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Deploy the Gatewatch | Look at the top seven cards of your library. Put up to two planeswalker cards from among t | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Bilbo's Gambit | Gift a Treasure | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Fiery Inscription | When ~ enters, the Ring tempts you. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Earthshaker Dreadmaw | When ~ enters, draw a card for each other Dinosaur you control. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Palinchron | When ~ enters, untap up to seven lands. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Long River's Pull | Gift a card | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Soul of New Phyrexia | {5}: Permanents you control gain indestructible until end of turn. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Storm God's Oracle | {1}: ~ gets +1/-1 until end of turn. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Sakura-Tribe Scout | {T}: You may put a land card from your hand onto the battlefield. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Inherited Envelope | When ~ enters, the Ring tempts you. | NOOP | the line is "applied" but changes nothing on a board that offers targets, a hand and yards |
| Isolated Watchtower | {2}, {T}: Scry 1, then you may reveal the top card of your library. If a basic land card i | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Surge to Victory | Exile target instant or sorcery card from your graveyard. Creatures you control get +X/+0  | PARTIAL | the engine reads only part of the line; unread: Whenever a creature you control deals combat damage to a player this turn, copy the exiled card. You may cast the copy without paying its mana |
| Candlekeep Sage | Commander creatures you own have "When ~ enters or leaves the battlefield, draw a card." | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Tavern Brawler | Commander creatures you own have "At the beginning of your upkeep, exile the top card of y | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| You Look Upon the Tarrasque | Target creature gets +5/+5 and gains indestructible until end of turn. All creatures your  | PARTIAL | the engine reads only part of the line; unread: All creatures your opponents control able to block that creature this turn do so. |
| Search for Azcanta // Azcanta, the Sunken Ruin | {2}{U}, {T}: Look at the top four cards of your library. You may reveal a noncreature, non | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Spectacular Spider-Man | {1}: ~ gains flying until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Ghost-Lit Drifter | {2}{U}: Another target creature gains flying until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Scuttletide | {1}, Discard a card: Create a 0/3 blue Crab creature token. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Journey to Eternity // Atzal, Cave of Eternity | {3}{B}{G}, {T}: Return target creature card from your graveyard to the battlefield. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Liliana, Heretical Healer // Liliana, Defiant Necromancer | Whenever another nontoken creature you control dies, exile ~, Heretical Healer, then retur | PARTIAL | the engine reads only part of the line; unread: exile ~, Heretical Healer, then return her to the battlefield transformed under her owner's control. |
| Grave Researcher // Reanimate | At the beginning of your upkeep, surveil 1. Then if there are three or more creature cards | PARTIAL | the engine reads only part of the line; unread: Then if there are three or more creature cards in your graveyard, ~ becomes prepared. |
| Bootleggers' Stash | Lands you control have "{T}: Create a Treasure token." | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| And They Shall Know No Fear | Choose a creature type. Pirate creatures you control get +1/+0 and gain indestructible unt | PARTIAL | the engine marks the line partial (approximated, not fully read) |
| Budoka Gardener // Dokai, Weaver of Life | {T}: You may put a land card from your hand onto the battlefield. If you control ten or mo | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Jazal Goldmane | {3}{W}{W}: Attacking creatures you control get +X/+X until end of turn, where X is the num | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Varina, Lich Queen | {2}, Exile two cards from your graveyard: Create a tapped 2/2 black Zombie creature token. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Pseudodragon Familiar | {2}{U}: Target creature gains flying until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Hardy Outlander | Commander creatures you own have "Whenever ~ attacks a player, if no opponent has more lif | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Folk Hero | Commander creatures you own have "Whenever you cast a spell that shares a creature type wi | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Fungal Plots | {1}{G}, Exile a creature card from your graveyard: Create a 1/1 green Saproling creature t | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Tyvar, the Pummeler | {3}{G}{G}: Creatures you control get +X/+X until end of turn, where X is the greatest powe | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Jumbo Cactuar | 10,000 Needles — Whenever ~ attacks, it gets +9999/+0 until end of turn. | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Pia Nalaar | {1}{R}: Target artifact creature gets +1/+0 until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| The Kami War // O-Kagachi Made Manifest | Whenever ~ attacks, defending player chooses a nonland card in your graveyard. Return that | PARTIAL | the engine reads only part of the line; unread: defending player chooses a nonland card in your graveyard. Return that card to your hand. |
| Timberwatch Elf | {T}: Target creature gets +X/+X until end of turn, where X is the number of Elves on the b | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Predatory Rampage | Creatures you control get +3/+3 until end of turn. Each creature your opponents control bl | PARTIAL | the engine reads only part of the line; unread: Each creature your opponents control blocks this turn if able. |
| Hellkite Igniter | {1}{R}: ~ gets +X/+0 until end of turn, where X is the number of artifacts you control. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Viashino Lashclaw | {T}, Discard a card: Creatures you control gain haste until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Zabaz, the Glimmerwasp | {W}: ~ gains flying until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Repulsive Mutation | Put X +1/+1 counters on target creature you control. Then counter up to one target spell u | PARTIAL | the engine reads only part of the line; unread: Then counter up to one target spell unless its controller pays mana equal to the greatest power among creatures you control. |
| Stoneforge Masterwork | Equipped creature gets +1/+1 for each other creature you control that shares a creature ty | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Rabble Rousing | Whenever you attack with one or more creatures, create that many 1/1 green and white Citiz | PARTIAL | the engine reads only part of the line; unread: Then if you control ten or more creatures, you may play the exiled card without paying its mana cost. |
| Patchwork Gnomes | Discard a card: Regenerate ~. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Dragon Mantle | Enchanted creature has "{R}: ~ gets +1/+0 until end of turn." | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Nylea, God of the Hunt | {3}{G}: Target creature gets +2/+2 until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Thornvault Forager | {3}{G}, {T}: Search your library for a Squirrel card, reveal it, put it into your hand, th | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Sword of the Squeak | Equipped creature gets +1/+1 for each creature you control with base power or toughness 1. | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Dragon Cultist | Commander creatures you own have "At the beginning of your end step, if a source you contr | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Guild Artisan | Commander creatures you own have "Whenever ~ attacks a player, if no opponent has more lif | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Faldorn, Dread Wolf Herald | {1}, {T}, Discard a card: Exile the top card of your library. You may play it this turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Nerd Rage | Enchanted creature has "You have no maximum hand size" and "Whenever ~ attacks, if you hav | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Renowned Weaponsmith | {U}, {T}: Search your library for a card named Heart-Piercer Bow or Vial of Dragonfire, re | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Jill, Shiva's Dominant // Shiva, Warden of Ice | III — Cold Snap — Tap all lands your opponents control. Exile ~, then return it to the bat | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Blazing Rootwalla | {R}: ~ gets +2/+0 until end of turn. Activate only once each turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| The Underworld Cookbook | {T}, Discard a card: Create a Food token. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Ral and the Implicit Maze | II — You may discard a card. If you do, exile the top two cards of your library. You may p | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Stonehewer Giant | {1}{W}, {T}: Search your library for an Equipment card, put it onto the battlefield, attac | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Null Caller | {3}{B}, Exile a creature card from your graveyard: Create a tapped 2/2 black Zombie creatu | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Righteous Authority | Enchanted creature gets +1/+1 for each card in its controller's hand. | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Golem Artisan | {2}: Target artifact creature gets +1/+1 until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Field-Tested Frying Pan | Equipped creature has "Whenever you gain life, ~ gets +X/+X until end of turn, where X is  | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Moria Scavenger | {T}, Discard a card: Draw a card. If the discarded card was a creature card, amass Orcs 1. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Clavileño, First of the Blessed | Whenever you attack, target attacking Vampire that isn't a Demon becomes a Demon in additi | PARTIAL | the engine reads only part of the line; unread: target attacking Vampire that isn't a Demon becomes a Demon in addition to its other types. |
| Oviya, Automech Artisan | {G}, {T}: You may put a creature or Vehicle card from your hand onto the battlefield. If y | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Wear Down | Destroy target artifact or enchantment. If the gift was promised, instead destroy two targ | PARTIAL | the engine reads only part of the line; unread: If the gift was promised, instead destroy two target artifacts and/or enchantments. |
| Heartbeat of Spring | Whenever a player taps a land for mana, that player adds one mana of any type that land pr | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Warmonger Hellkite | {1}{R}: Attacking creatures get +1/+0 until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Cloakwood Hermit | Commander creatures you own have "At the beginning of your end step, if a creature card wa | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Onakke Oathkeeper | {4}{W}{W}, Exile ~ from your graveyard: Return target planeswalker card from your graveyar | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Sparkshaper Visionary | At the beginning of combat on your turn, choose any number of target planeswalkers you con | PARTIAL | the engine reads only part of the line; unread: choose any number of target planeswalkers you control. |
| Blinkmoth Nexus | {1}, {T}: Target Blinkmoth creature gets +1/+1 until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Soul of Zendikar | {3}{G}{G}, Exile ~ from your graveyard: Create a 3/3 green Beast creature token. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Xu-Ifit, Osteoharmonist | {T}: Return target creature card from your graveyard to the battlefield. It's a Skeleton i | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Idolized | Enchanted creature has "Whenever ~ attacks alone, it gets +X/+X until end of turn, where X | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Chivalric Alliance | {2}, Discard a card: Create a 2/2 white and blue Knight creature token with vigilance. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Hollowhead Sliver | Sliver creatures you control have "{T}, Discard a card: Draw a card." | PARTIAL | the engine marks the line approx (approximated, not fully read) |
| Hell Mongrel | Discard a card: ~ gets +1/+1 until end of turn. | PARTIAL | the engine marks the line yours (approximated, not fully read) |
| Monstrous Rage | Target creature gets +2/+0 until end of turn. Create a Monster Role token attached to it. | PARTIAL | the engine reads only part of the line; unread: Create a Monster Role token attached to it. |

## emit gap lines

### emit gap: Pod reach (1)

| card | line | probe | what is wrong |
|---|---|---|---|
| Lobelia, Defender of Bag End | When ~ enters, look at the top card of each opponent's library and exile those cards face  | SILENT | something runs (me:bf:Sol Ring -, me:grave, me:life) but no oracle event names the line |

### emit gap: damage (6)

| card | line | probe | what is wrong |
|---|---|---|---|
| Galadhrim Ambush | Prevent all combat damage that would be dealt this turn by non-Elf creatures. | SILENT | something runs (me:tok, me:bf:Elf Warrior +) but no oracle event names the line |
| Surgehacker Mech | When ~ enters, it deals damage equal to twice the number of Vehicles you control to target | SILENT | something runs (me:bf:Serra Angel, me:bf:Soldier) but no oracle event names the line |
| Spectacular Spider-Man | {1}, Sacrifice ~: Creatures you control gain hexproof and indestructible until end of turn | NOOP | applied oracle event says nothing moved but the state changes (me:bf:Serra Angel, me:bf:Soldier): the event under-reports |
| Hakoda, Selfless Commander | Sacrifice ~: Creatures you control get +0/+5 and gain indestructible until end of turn. | NOOP | applied oracle event says nothing moved but the state changes (me:bf:Serra Angel, me:bf:Soldier): the event under-reports |
| Hajar, Loyal Bodyguard | Sacrifice ~: Legendary creatures you control get +1/+0 and gain indestructible until end o | NOOP | applied oracle event says nothing moved but the state changes (me:bf:Serra Angel, me:bf:Soldier): the event under-reports |
| Grasslands | {T}, Sacrifice ~: Search your library for a Forest or Plains card, put it onto the battlef | NOOP | applied oracle event says nothing moved but the state changes (me:lib, me:bf:Plains +): the event under-reports |

### emit gap: counters (3)

| card | line | probe | what is wrong |
|---|---|---|---|
| Hidden Hideout | {2}, {T}: Target creature you control with a counter on it gains lifelink until end of tur | NOOP | applied oracle event says nothing moved but the state changes (me:bf:Serra Angel): the event under-reports |
| Sweet-Gum Recluse | When ~ enters, put three +1/+1 counters on each of any number of target creatures that ent | NOOP | applied oracle event says nothing moved but the state changes (me:lib, me:bf:Llanowar Elves +): the event under-reports |
| Feign Death | Until end of turn, target creature gains "When ~ dies, return it to the battlefield tapped | NOOP | applied oracle event says nothing moved but the state changes (me:bf:Serra Angel): the event under-reports |

### emit gap: costs (1)

| card | line | probe | what is wrong |
|---|---|---|---|
| Burnt Offering | Add X mana in any combination of {B} and/or {R}, where X is the sacrificed creature's mana | SILENT | something runs (me:bf:Soldier -, me:tok) but no oracle event names the line |

### emit gap: other (25)

| card | line | probe | what is wrong |
|---|---|---|---|
| Renegade Tactics | Target creature can't block this turn. | SILENT | something runs (me:hand, me:lib) but no oracle event names the line |
| Lórien Revealed | Islandcycling {1} | SILENT | something runs (me:hand, me:lib) but no oracle event names the line |
| Overmaster | The next instant or sorcery spell you cast this turn can't be countered. | SILENT | something runs (me:hand, me:lib) but no oracle event names the line |
| Hard Evidence | Investigate. | SILENT | something runs (me:tok, me:bf:Crab +) but no oracle event names the line |
| Eagle Vision | Freerunning {1}{U} | SILENT | something runs (me:hand, me:lib) but no oracle event names the line |
| Migratory Route | Basic landcycling {2} | SILENT | something runs (me:tok, me:bf:Bird +, me:bf:Bird +) but no oracle event names the line |
| Fiery Fall | Basic landcycling {1}{R} | SILENT | something runs (opp:bf:Serra Angel -, opp:grave) but no oracle event names the line |
| Mental Journey | Basic landcycling {1}{U} | SILENT | something runs (me:hand, me:lib) but no oracle event names the line |
| Splinter's Technique | Sneak {1}{B} | SILENT | something runs (me:hand, me:lib) but no oracle event names the line |
| Restart Sequence | Freerunning {1}{B} | SILENT | something runs (me:grave, me:bf:Serra Angel +) but no oracle event names the line |
| Life's Legacy | Draw cards equal to the sacrificed creature's power. | SILENT | something runs (me:bf:Soldier -, me:tok) but no oracle event names the line |
| Soul of New Phyrexia | {5}, Exile ~ from your graveyard: Permanents you control gain indestructible until end of  | SILENT | something runs (log text names the effect) but no oracle event names the line |
| Coiling Rebirth | Gift a card | NOOP | applied oracle event says nothing moved but the state changes (me:grave, me:bf:Serra Angel +): the event under-reports |
| Flamekin Village | {R}, {T}: Target creature gains haste until end of turn. | NOOP | applied oracle event says nothing moved but the state changes (me:bf:Serra Angel): the event under-reports |
| Tarrian's Journal // The Tomb of Aclazotz | {2}, {T}, Discard your hand: Transform ~. | NOOP | applied oracle event says nothing moved but the state changes (me:bf:Soldier -, me:grave, me:hand): the event under-reports |
| Sazacap's Brew | Gift a tapped Fish | NOOP | applied oracle event says nothing moved but the state changes (me:bf:Serra Angel, me:grave, me:hand): the event under-reports |
| Nissa's Pilgrimage | Spell mastery — If there are two or more instant and/or sorcery cards in your graveyard, s | NOOP | applied oracle event says nothing moved but the state changes (me:lib, me:bf:Forest +): the event under-reports |
| Heliod, the Radiant Dawn // Heliod, the Warped Eclipse | When ~ enters, return target enchantment card that isn't a God from your graveyard to your | NOOP | applied oracle event says nothing moved but the state changes (me:life, me:bf:Heliod, the Warped Eclipse +): the event under-reports |
| Heliod, the Radiant Dawn // Heliod, the Warped Eclipse | {3}{U/P}: Transform ~. Activate only as a sorcery. | NOOP | applied oracle event says nothing moved but the state changes (me:life, me:bf:Heliod, the Warped Eclipse +): the event under-reports |
| Heroes' Podium | {X}, {T}: Look at the top X cards of your library. You may reveal a legendary creature car | NOOP | applied oracle event says nothing moved but the state changes (me:bf:Mind Stone, me:bf:Sol Ring): the event under-reports |
| Soaring Seacliff | When ~ enters, target creature gains flying until end of turn. | NOOP | applied oracle event says nothing moved but the state changes (me:bf:Serra Angel): the event under-reports |
| Starfall Invocation | Gift a card | NOOP | applied oracle event says nothing moved but the state changes (me:bf:Serra Angel -, me:bf:Soldier -, me:grave): the event under-reports |
| Wear Down | Gift a card | NOOP | applied oracle event says nothing moved but the state changes (opp:bf:Sol Ring -, opp:grave): the event under-reports |
| Perch Protection | Gift an extra turn | NOOP | applied oracle event says nothing moved but the state changes (me:tok, me:bf:Bird +, me:bf:Bird +): the event under-reports |
| Matzalantli, the Great Door // The Core | {4}, {T}: Transform ~. Activate only if there are four or more permanent types among cards | NOOP | applied oracle event says nothing moved but the state changes (me:grave, me:hand, me:lib): the event under-reports |

## probe-limit lines

### probe-limit: Pod reach (1)

| card | line | probe | what is wrong |
|---|---|---|---|
| Yavimaya Dryad | When ~ enters, you may search your library for a Forest card, put it onto the battlefield  | NOOP | applied with an oracle event on the rich(noop), rich2, pod(noop) board (the first probe board cannot show it) |

### probe-limit: damage (6)

| card | line | probe | what is wrong |
|---|---|---|---|
| Ultimate Magic | Holy: Permanents you control gain indestructible until end of turn. If ~ was cast from exi | SILENT | card not in the database under this name |
| Lens Flare | ~ deals 5 damage to target attacking or blocking creature. | SILENT | needs a combat / stack / later-turn situation the cast-only probe boards do not make |
| Selfless Savior | Sacrifice ~: Another target creature you control gains indestructible until end of turn. | NOOP | applied with an oracle event on the rich, rich2, pod board (the first probe board cannot show it) |
| Poison the Blade | Target creature gains deathtouch until end of turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Crash Through | Creatures you control gain trample until end of turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Bladebrand | Target creature gains deathtouch until end of turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |

### probe-limit: costs (1)

| card | line | probe | what is wrong |
|---|---|---|---|
| Outcaster Trailblazer | When ~ enters, add one mana of any color. | NOOP | the probe now reads it as EXECUTED (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |

### probe-limit: other (32)

| card | line | probe | what is wrong |
|---|---|---|---|
| Condemn | Put target attacking creature on the bottom of its owner's library. Its controller gains l | SILENT | needs a combat / stack / later-turn situation the cast-only probe boards do not make |
| Bilbo's Gambit | Return target spell to its owner's hand. If the gift was promised, players can't cast spel | SILENT | needs a combat / stack / later-turn situation the cast-only probe boards do not make |
| Reprieve | Return target spell to its owner's hand. | SILENT | needs a combat / stack / later-turn situation the cast-only probe boards do not make |
| Nexus of Fate | If ~ would be put into a graveyard from anywhere, reveal ~ and shuffle it into its owner's | SILENT | the cast does not resolve on any probe board (colour / restriction / needs a target the probe never makes) |
| Your Temple Is Under Attack | Creatures you control gain indestructible until end of turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Angel of the Dawn | When ~ enters, creatures you control get +1/+1 and gain vigilance until end of turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Enter the Enigma | Target creature can't be blocked this turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Preposterous Proportions | Creatures you control get +10/+10 and gain vigilance until end of turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Songs of the Damned | Add {B} for each creature card in your graveyard. | NOOP | the probe now reads it as EXECUTED (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Vorinclex // The Grand Evolution | When ~ enters, search your library for up to two Forest cards, reveal them, put them into  | NOOP | applied with an oracle event on the rich(noop), rich2, pod(noop) board (the first probe board cannot show it) |
| Slip Through Space | Target creature can't be blocked this turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Hunting Wilds | Search your library for up to two Forest cards, put them onto the battlefield tapped, then | NOOP | applied with an oracle event on the rich(noop), rich2, pod(noop) board (the first probe board cannot show it) |
| Beregond of the Guard | Whenever ~ or another Human you control enters, creatures you control get +1/+1 and gain v | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Battle Hymn | Add {R} for each creature you control. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Haze of Rage | Creatures you control get +1/+0 until end of turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Nissa's Pilgrimage | Search your library for up to two basic Forest cards, reveal those cards, and put one onto | NOOP | applied with an oracle event on the rich(noop), rich2, pod(noop) board (the first probe board cannot show it) |
| Make a Stand | Creatures you control get +1/+0 and gain indestructible until end of turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Expedite | Target creature gains haste until end of turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Pippin, Guard of the Citadel | {T}: Another target creature you control gains protection from the card type of your choic | NOOP | applied with an oracle event on the rich, rich2, pod board (the first probe board cannot show it) |
| You Meet in a Tavern | Creatures you control get +2/+2 until end of turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Archaeomancer's Map | When ~ enters, search your library for up to two basic Plains cards, reveal them, put them | NOOP | applied with an oracle event on the rich(noop), rich2, pod(noop) board (the first probe board cannot show it) |
| Tower Defense | Creatures you control get +0/+5 and gain reach until end of turn. | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Keep Watch | Draw a card for each attacking creature. | NOOP | needs a combat / stack / later-turn situation the cast-only probe boards do not make |
| Sinister Starfish | {T}: Surveil 1. | NOOP | applied with an oracle event on the rich(noop), rich2, pod board (the first probe board cannot show it) |
| Moonshaker Cavalry | When ~ enters, creatures you control gain flying and get +X/+X until end of turn, where X  | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Mana Geyser | Add {R} for each tapped land your opponents control. | NOOP | the probe now reads it as EXECUTED (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Infernal Plunge | Add {R}{R}{R}. | NOOP | the probe now reads it as EXECUTED (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Dark Petition | Spell mastery — If there are two or more instant and/or sorcery cards in your graveyard, a | NOOP | the probe now reads it as EXECUTED (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Théoden, King of Rohan | Whenever ~ or another Human you control enters, target creature gains double strike until  | NOOP | the probe now reads it as EXECUTED(scene) (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot) |
| Kor Cartographer | When ~ enters, you may search your library for a Plains card, put it onto the battlefield  | NOOP | applied with an oracle event on the rich(noop), rich2, pod(noop) board (the first probe board cannot show it) |
| Yasharn, Implacable Earth | When ~ enters, search your library for a basic Forest card and a basic Plains card, reveal | NOOP | applied with an oracle event on the rich(noop), rich2, pod(noop) board (the first probe board cannot show it) |
| Esper Origins // Summon | Esper Maduin: Surveil 2. You gain 2 life. If ~ was cast from a graveyard, exile it, then p | PARTIAL | card not in the database under this name |

