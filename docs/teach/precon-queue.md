# Official Commander precons: teach queue

Every official Commander precon (MTGJSON "Commander Deck" lists, which cite the Wizards decklist pages; Collector's Editions folded into their regular deck): 186 lists. Rewritten by node tools/engine/precon-queue.js.
Probe: tools/engine/card-verdicts.js on 2026-12-06, engine version v414 (status "gap" = a line did nothing, is unread, errored or is partial; LEGAL-EARLY / LEGAL-NEVER lines are engine-timing items, counted in their own column, never as cards to teach: see node tools/engine/timing-brief.js).
Order: fewest cards still to teach first (greedy, so cards a deck shares with an earlier one, or that the in-progress wave is already teaching, are not counted twice; ties: fewer gap cards in all, then name). A deck joins goldfish/static/decks only when every card in it probes ok and node tools/verify-brackets.js has rated it (default label B2, the verified bracket wins).
Lists: 186. Built in already (skipped): 10. In progress (wave being added, treated as built in): 15. Name clashes (a different deck holds the name): 2. Queued: 159 (ready now 0; ready once the in-progress wave is live 0; a deck is ready only when none of its cards is a gap, still being taught in the in-progress wave, or missing from the data). Unique cards probed: 5961: 1750 gap, 8 timing only, 0 not found.

## Ready now (0 cards to teach)

None: every queued list has at least one card to teach (or a card the data lacks).

## Queue (fewest new cards to teach first)

| # | Deck | Set | New cards to teach | Timing (LEGAL) | Not found | Running total | File |
|---|---|---|---|---|---|---|---|
| 1 | Reap the Tides | CMR | 3 | 0 | 0 | 3 | precons/reap-the-tides.txt |
| 2 | Federation Fleet | TRC | 5 | 0 | 0 | 8 | precons/federation-fleet.txt |
| 3 | Family Matters | BLC | 6 | 1 | 0 | 14 | precons/family-matters.txt |
| 4 | Quantum Quandrix | C21 | 6 | 1 | 0 | 20 | precons/quantum-quandrix.txt |
| 5 | Arcane Maelstrom | C20 | 7 | 0 | 0 | 27 | precons/arcane-maelstrom.txt |
| 6 | Planeswalker Party | CMM | 6 | 0 | 0 | 33 | precons/planeswalker-party.txt |
| 7 | Blood Rites | LCC | 7 | 1 | 0 | 40 | precons/blood-rites.txt |
| 8 | Chaos Incarnate | SCD | 7 | 0 | 0 | 47 | precons/chaos-incarnate.txt |
| 9 | Endless Punishment | DSC | 6 | 0 | 0 | 53 | precons/endless-punishment.txt |
| 10 | Exit from Exile | CLB | 6 | 0 | 0 | 59 | precons/exit-from-exile.txt |
| 11 | Mishra's Burnished Banner | BRC | 6 | 0 | 0 | 65 | precons/mishras-burnished-banner.txt |
| 12 | Counter Blitz (FINAL FANTASY X) | FIC | 7 | 0 | 0 | 72 | precons/counter-blitz-final-fantasy-x.txt |
| 13 | Fae Dominion | WOC | 7 | 0 | 0 | 79 | precons/fae-dominion.txt |
| 14 | Peace Offering | BLC | 6 | 1 | 0 | 85 | precons/peace-offering.txt |
| 15 | Mystic Intellect | C19 | 7 | 0 | 0 | 92 | precons/mystic-intellect.txt |
| 16 | Quandrix Unlimited | SOC | 7 | 0 | 0 | 99 | precons/quandrix-unlimited.txt |
| 17 | Reign of Dragons | FDC | 7 | 0 | 0 | 106 | precons/reign-of-dragons.txt |
| 18 | Ahoy Mateys | LCC | 7 | 0 | 0 | 113 | precons/ahoy-mateys.txt |
| 19 | Breed Lethality | C16 | 7 | 0 | 0 | 120 | precons/breed-lethality.txt |
| 20 | Breed Lethality | CM2 | 0 | 0 | 0 | 120 | precons/breed-lethality-cm2.txt |
| 21 | Call the Spirits | C15 | 7 | 0 | 0 | 127 | precons/call-the-spirits.txt |
| 22 | Eternal Might | DRC | 7 | 0 | 0 | 134 | precons/eternal-might.txt |
| 23 | Sultai Arisen | TDC | 7 | 0 | 0 | 141 | precons/sultai-arisen.txt |
| 24 | Witherbloom Witchcraft | C21 | 7 | 0 | 0 | 148 | precons/witherbloom-witchcraft.txt |
| 25 | Eldrazi Incursion | M3C | 8 | 0 | 0 | 156 | precons/eldrazi-incursion.txt |
| 26 | Landing Party | TRC | 8 | 0 | 0 | 164 | precons/landing-party.txt |
| 27 | Mardu Surge | TDC | 8 | 0 | 0 | 172 | precons/mardu-surge.txt |
| 28 | Party Time | CLB | 7 | 0 | 0 | 179 | precons/party-time.txt |
| 29 | Goblin Storm | SLD | 8 | 0 | 0 | 187 | precons/goblin-storm.txt |
| 30 | Witherbloom Pestilence | SOC | 8 | 0 | 0 | 195 | precons/witherbloom-pestilence.txt |
| 31 | World Shaper | EOC | 8 | 0 | 0 | 203 | precons/world-shaper.txt |
| 32 | Grand Larceny | OTC | 9 | 0 | 0 | 212 | precons/grand-larceny.txt |
| 33 | Graveyard Overdrive | M3C | 9 | 0 | 0 | 221 | precons/graveyard-overdrive.txt |
| 34 | Quick Draw | OTC | 9 | 0 | 0 | 230 | precons/quick-draw.txt |
| 35 | Counterpunch | CMD | 9 | 0 | 0 | 239 | precons/counterpunch.txt |
| 36 | Buckle Up | NEC | 9 | 0 | 0 | 248 | precons/buckle-up.txt |
| 37 | Built From Scratch | C14 | 9 | 0 | 0 | 257 | precons/built-from-scratch.txt |
| 38 | Built From Scratch | CM2 | 0 | 0 | 0 | 257 | precons/built-from-scratch-cm2.txt |
| 39 | Cabaretti Cacophony | NCC | 9 | 0 | 0 | 266 | precons/cabaretti-cacophony.txt |
| 40 | Ruthless Regiment | C20 | 9 | 0 | 0 | 275 | precons/ruthless-regiment.txt |
| 41 | Seize Control | C15 | 9 | 0 | 0 | 284 | precons/seize-control.txt |
| 42 | The Hosts of Mordor | LTC | 9 | 0 | 0 | 293 | precons/the-hosts-of-mordor.txt |
| 43 | Raining Cats and Dogs | SLD | 9 | 0 | 0 | 302 | precons/raining-cats-and-dogs.txt |
| 44 | Urza's Iron Alliance | BRC | 9 | 0 | 0 | 311 | precons/urzas-iron-alliance.txt |
| 45 | Stalwart Unity | C16 | 9 | 0 | 0 | 320 | precons/stalwart-unity.txt |
| 46 | Land's Wrath | ZNC | 9 | 0 | 0 | 329 | precons/lands-wrath.txt |
| 47 | First Flight | SCD | 9 | 0 | 0 | 338 | precons/first-flight.txt |
| 48 | Food and Fellowship | LTC | 10 | 0 | 0 | 348 | precons/food-and-fellowship.txt |
| 49 | Growing Threat | MOC | 10 | 0 | 0 | 358 | precons/growing-threat.txt |
| 50 | Divine Convocation | MOC | 8 | 0 | 0 | 366 | precons/divine-convocation.txt |
| 51 | Plunder the Graves | C15 | 10 | 0 | 0 | 376 | precons/plunder-the-graves.txt |
| 52 | Plunder the Graves | CMA | 0 | 0 | 0 | 376 | precons/plunder-the-graves-cma.txt |
| 53 | Symbiotic Swarm | C20 | 9 | 0 | 0 | 385 | precons/symbiotic-swarm.txt |
| 54 | Forged In Stone | C14 | 9 | 0 | 0 | 394 | precons/forged-in-stone.txt |
| 55 | Subjective Reality | C18 | 9 | 0 | 0 | 403 | precons/subjective-reality.txt |
| 56 | Sworn To Darkness | C14 | 10 | 1 | 0 | 413 | precons/sworn-to-darkness.txt |
| 57 | Vampiric Bloodlust | C17 | 9 | 0 | 0 | 422 | precons/vampiric-bloodlust.txt |
| 58 | Elven Empire | KHC | 10 | 0 | 0 | 432 | precons/elven-empire.txt |
| 59 | Miracle Worker | DSC | 10 | 0 | 0 | 442 | precons/miracle-worker.txt |
| 60 | Virtue and Valor | WOC | 10 | 0 | 0 | 452 | precons/virtue-and-valor.txt |
| 61 | Guided by Nature | CMA | 10 | 0 | 0 | 462 | precons/guided-by-nature-cma.txt |
| 62 | Guided By Nature | C14 | 0 | 0 | 0 | 462 | precons/guided-by-nature.txt |
| 63 | Prismari Performance | C21 | 10 | 0 | 0 | 472 | precons/prismari-performance.txt |
| 64 | Swell the Host | C15 | 10 | 0 | 0 | 482 | precons/swell-the-host.txt |
| 65 | Open Hostility | C16 | 9 | 0 | 0 | 491 | precons/open-hostility.txt |
| 66 | Entropic Uprising | C16 | 9 | 0 | 0 | 500 | precons/entropic-uprising.txt |
| 67 | Invent Superiority | C16 | 9 | 0 | 0 | 509 | precons/invent-superiority.txt |
| 68 | Multiverse Reforged | FRC | 10 | 0 | 0 | 519 | precons/multiverse-reforged.txt |
| 69 | Eternal Bargain | C13 | 10 | 0 | 0 | 529 | precons/eternal-bargain.txt |
| 70 | Devour for Power | CM2 | 10 | 0 | 0 | 539 | precons/devour-for-power.txt |
| 71 | Devour for Power | CMD | 0 | 0 | 0 | 539 | precons/devour-for-power-cmd.txt |
| 72 | Nature's Vengeance | C18 | 9 | 0 | 0 | 548 | precons/natures-vengeance.txt |
| 73 | Phantom Premonition | KHC | 10 | 0 | 0 | 558 | precons/phantom-premonition.txt |
| 74 | Temur Roar | TDC | 10 | 0 | 0 | 568 | precons/temur-roar.txt |
| 75 | Draconic Destruction | SCD | 8 | 0 | 0 | 576 | precons/draconic-destruction.txt |
| 76 | Draconic Domination | C17 | 10 | 0 | 0 | 586 | precons/draconic-domination.txt |
| 77 | Mirror Mastery | CMD | 10 | 0 | 0 | 596 | precons/mirror-mastery.txt |
| 78 | Prismari Artistry | SOC | 10 | 0 | 0 | 606 | precons/prismari-artistry.txt |
| 79 | Sneak Attack | ZNC | 10 | 0 | 0 | 616 | precons/sneak-attack.txt |
| 80 | Feline Ferocity | C17 | 10 | 0 | 0 | 626 | precons/feline-ferocity.txt |
| 81 | Wade into Battle | C15 | 10 | 0 | 0 | 636 | precons/wade-into-battle.txt |
| 82 | Wade into Battle | CM2 | 0 | 0 | 0 | 636 | precons/wade-into-battle-cm2.txt |
| 83 | Vampiric Bloodline | VOC | 10 | 0 | 0 | 646 | precons/vampiric-bloodline.txt |
| 84 | Abzan Armor | TDC | 11 | 0 | 0 | 657 | precons/abzan-armor.txt |
| 85 | Adaptive Enchantment | C18 | 11 | 0 | 0 | 668 | precons/adaptive-enchantment.txt |
| 86 | Obscura Operation | NCC | 10 | 0 | 0 | 678 | precons/obscura-operation.txt |
| 87 | Blame Game | MKC | 11 | 0 | 0 | 689 | precons/blame-game.txt |
| 88 | Death Toll | DSC | 11 | 0 | 0 | 700 | precons/death-toll.txt |
| 89 | Evasive Maneuvers | C13 | 11 | 0 | 0 | 711 | precons/evasive-maneuvers.txt |
| 90 | Evasive Maneuvers | CMA | 0 | 0 | 0 | 711 | precons/evasive-maneuvers-cma.txt |
| 91 | Cavalry Charge | MOC | 11 | 1 | 0 | 722 | precons/cavalry-charge.txt |
| 92 | Legends' Legacy | DMC | 11 | 0 | 0 | 733 | precons/legends-legacy.txt |
| 93 | Merciless Rage | C19 | 11 | 0 | 0 | 744 | precons/merciless-rage.txt |
| 94 | Grave Danger | SCD | 11 | 0 | 0 | 755 | precons/grave-danger.txt |
| 95 | Undead Unleashed | MIC | 11 | 0 | 0 | 766 | precons/undead-unleashed.txt |
| 96 | Mind Seize | C13 | 11 | 0 | 0 | 777 | precons/mind-seize.txt |
| 97 | Spirit Squadron | VOC | 11 | 0 | 0 | 788 | precons/spirit-squadron.txt |
| 98 | Deep Clue Sea | MKC | 11 | 0 | 0 | 799 | precons/deep-clue-sea.txt |
| 99 | Arcane Wizardry | C17 | 11 | 0 | 0 | 810 | precons/arcane-wizardry.txt |
| 100 | Nature of the Beast | C13 | 11 | 0 | 0 | 821 | precons/nature-of-the-beast.txt |
| 101 | Heads I Win, Tails You Lose | SLD | 12 | 0 | 0 | 833 | precons/heads-i-win-tails-you-lose.txt |
| 102 | Aura of Courage | AFC | 12 | 0 | 0 | 845 | precons/aura-of-courage.txt |
| 103 | Draconic Rage | AFC | 11 | 1 | 0 | 856 | precons/draconic-rage.txt |
| 104 | Planar Portal | AFC | 10 | 0 | 0 | 866 | precons/planar-portal.txt |
| 105 | Lorehold Spirit | SOC | 12 | 0 | 0 | 878 | precons/lorehold-spirit.txt |
| 106 | Painbow | DMC | 12 | 0 | 0 | 890 | precons/painbow.txt |
| 107 | Counter Intelligence | EOC | 12 | 0 | 0 | 902 | precons/counter-intelligence.txt |
| 108 | Coven Counters | MIC | 12 | 0 | 0 | 914 | precons/coven-counters.txt |
| 109 | Elven Council | LTC | 12 | 0 | 0 | 926 | precons/elven-council.txt |
| 110 | Limit Break (FINAL FANTASY VII) | FIC | 12 | 0 | 0 | 938 | precons/limit-break-final-fantasy-vii.txt |
| 111 | Desert Bloom | OTC | 12 | 0 | 0 | 950 | precons/desert-bloom.txt |
| 112 | Everyone's Invited! | SLD | 11 | 0 | 0 | 961 | precons/everyones-invited.txt |
| 113 | Call for Backup | MOC | 11 | 0 | 0 | 972 | precons/call-for-backup.txt |
| 114 | Tricky Terrain | M3C | 12 | 0 | 0 | 984 | precons/tricky-terrain.txt |
| 115 | Heavenly Inferno | CMA | 12 | 0 | 0 | 996 | precons/heavenly-inferno.txt |
| 116 | Heavenly Inferno | CMD | 0 | 0 | 0 | 996 | precons/heavenly-inferno-cmd.txt |
| 117 | Riveteers Rampage | NCC | 12 | 0 | 0 | 1008 | precons/riveteers-rampage.txt |
| 118 | Political Puppets | CMD | 12 | 0 | 0 | 1020 | precons/political-puppets.txt |
| 119 | Most Wanted | OTC | 12 | 0 | 0 | 1032 | precons/most-wanted.txt |
| 120 | Power Hungry | C13 | 12 | 0 | 0 | 1044 | precons/power-hungry.txt |
| 121 | Mutant Menace | PIP | 13 | 0 | 0 | 1057 | precons/mutant-menace.txt |
| 122 | Veloci-Ramp-Tor | LCC | 13 | 0 | 0 | 1070 | precons/veloci-ramp-tor.txt |
| 123 | Maestros Massacre | NCC | 13 | 0 | 0 | 1083 | precons/maestros-massacre.txt |
| 124 | Blight Curse | ECC | 13 | 0 | 0 | 1096 | precons/blight-curse.txt |
| 125 | Sliver Swarm | CMM | 13 | 0 | 0 | 1109 | precons/sliver-swarm.txt |
| 126 | Revival Trance (FINAL FANTASY VI) | FIC | 13 | 0 | 0 | 1122 | precons/revival-trance-final-fantasy-vi.txt |
| 127 | Silverquill Influence | SOC | 13 | 1 | 0 | 1135 | precons/silverquill-influence.txt |
| 128 | Jump Scare! | DSC | 13 | 0 | 0 | 1148 | precons/jump-scare.txt |
| 129 | Tinker Time | MOC | 13 | 0 | 0 | 1161 | precons/tinker-time.txt |
| 130 | Faceless Menace | C19 | 13 | 0 | 0 | 1174 | precons/faceless-menace.txt |
| 131 | Peer Through Time | C14 | 13 | 0 | 0 | 1187 | precons/peer-through-time.txt |
| 132 | Klingon Fury | TRC | 14 | 0 | 0 | 1201 | precons/klingon-fury.txt |
| 133 | The Ruinous Powers | 40K | 14 | 0 | 0 | 1215 | precons/the-ruinous-powers.txt |
| 134 | Revenant Recon | MKC | 14 | 1 | 0 | 1229 | precons/revenant-recon.txt |
| 135 | Timeless Wisdom | C20 | 13 | 0 | 0 | 1242 | precons/timeless-wisdom.txt |
| 136 | Bedecked Brokers | NCC | 14 | 0 | 0 | 1256 | precons/bedecked-brokers.txt |
| 137 | Dungeons of Death | AFC | 14 | 0 | 0 | 1270 | precons/dungeons-of-death.txt |
| 138 | Forces of the Imperium | 40K | 15 | 0 | 0 | 1285 | precons/forces-of-the-imperium.txt |
| 139 | We Are the Borg | TRC | 15 | 0 | 0 | 1300 | precons/we-are-the-borg.txt |
| 140 | Living Energy | DRC | 15 | 0 | 0 | 1315 | precons/living-energy.txt |
| 141 | Wakanda Forever | MSC | 16 | 0 | 0 | 1331 | precons/wakanda-forever.txt |
| 142 | Scrappy Survivors | PIP | 18 | 0 | 0 | 1349 | precons/scrappy-survivors.txt |
| 143 | Avengers Assemble | MSC | 18 | 0 | 0 | 1367 | precons/avengers-assemble.txt |
| 144 | Enhanced Evolution | C20 | 18 | 0 | 0 | 1385 | precons/enhanced-evolution.txt |
| 145 | Upgrades Unleashed | NEC | 18 | 0 | 0 | 1403 | precons/upgrades-unleashed.txt |
| 146 | The Fantastic Four | MSC | 19 | 0 | 0 | 1422 | precons/the-fantastic-four.txt |
| 147 | Hail, Caesar | PIP | 19 | 0 | 0 | 1441 | precons/hail-caesar.txt |
| 148 | Doom Prevails | MSC | 19 | 0 | 0 | 1460 | precons/doom-prevails.txt |
| 149 | Creative Energy | M3C | 19 | 0 | 0 | 1479 | precons/creative-energy.txt |
| 150 | Necron Dynasties | 40K | 20 | 0 | 0 | 1499 | precons/necron-dynasties.txt |
| 151 | Deadly Disguise | MKC | 23 | 0 | 0 | 1522 | precons/deadly-disguise.txt |
| 152 | From Cute to Brute | SLD | 24 | 0 | 0 | 1546 | precons/from-cute-to-brute.txt |
| 153 | Tyranid Swarm | 40K | 24 | 0 | 0 | 1570 | precons/tyranid-swarm.txt |
| 154 | Masters of Evil | WHO | 25 | 0 | 0 | 1595 | precons/masters-of-evil.txt |
| 155 | Paradox Power | WHO | 24 | 0 | 0 | 1619 | precons/paradox-power.txt |
| 156 | Science! | PIP | 25 | 0 | 0 | 1644 | precons/science.txt |
| 157 | Turtle Power! | TMC | 25 | 0 | 0 | 1669 | precons/turtle-power.txt |
| 158 | Blast from the Past | WHO | 25 | 0 | 0 | 1694 | precons/blast-from-the-past.txt |
| 159 | Timey-Wimey | WHO | 32 | 0 | 0 | 1726 | precons/timey-wimey.txt |

## Cards to teach, per deck, in queue order

1. **Reap the Tides** (CMR): Stumpsquall Hydra; Meloku the Clouded Mirror; Ior Ruin Expedition
2. **Federation Fleet** (TRC): Ezri Dax, Newly Joined; Tuvok, Chief Tactical Officer; Cmdr. Troi, Outgoing Empath; U.S.S. Enterprise-C, Time-Tossed; Chronomantic Escape
3. **Family Matters** (BLC): Zinnia, Valley's Voice; Jazal Goldmane; Storm of Souls; Boss's Chauffeur; Rapid Augmenter; Calamity of Cinders
4. **Quantum Quandrix** (C21): Esix, Fractal Bloom; Ruxa, Patient Professor; Champion of Wits; Crafty Cutpurse; Plaxcaster Frogling; Geometric Nexus
5. **Arcane Maelstrom** (C20): Jace, Architect of Thought; Ravenous Gigantotherium; Djinn Illuminatus; Wort, the Raidmother; Clash of Titans; Channeled Force; Lavabrink Floodgates
6. **Planeswalker Party** (CMM): Onakke Oathkeeper; Sparkshaper Visionary; Chandra, Legacy of Fire; Guff Rewrites History; Semester's End; Honor-Worn Shaku
7. **Blood Rites** (LCC): Clavileño, First of the Blessed; Dusk Legion Sergeant; Mavren Fein, Dusk Apostle; Bloodtracker; Crossway Troublemakers; Glass-Cast Heart; Timothar, Baron of Bats
8. **Chaos Incarnate** (SCD): Kardur, Doomscourge; Scythe Specter; Titan Hunter; Wildfire Devils; Unlicensed Disintegration; Nihil Spellbomb; Molten Slagheap
9. **Endless Punishment** (DSC): Sadistic Shell Game; Barbflare Gremlin; Spiked Corridor // Torture Pit; Star Athlete; Fear of Burning Alive; Light Up the Stage
10. **Exit from Exile** (CLB): Faldorn, Dread Wolf Herald; Xenagos, the Reveler; Izzet Chemister; Passionate Archaeologist; Tlincalli Hunter // Retrieve Prey; Sarevok's Tome | WAITS on wave 2 (being taught): Laelia, the Blade Reforged
11. **Mishra's Burnished Banner** (BRC): Workshop Elders; Oni-Cult Anvil; Glint Raker; Blast-Furnace Hellkite; Farid, Enterprising Salvager; Scavenged Brawler | WAITS on wave 2 (being taught): Audacious Reshapers; Hellkite Igniter
12. **Counter Blitz (FINAL FANTASY X)** (FIC): Gatta and Luzzu; O'aka, Traveling Merchant; Yuna's Decision; Yuna's Whistle; Shelinda, Yevon Acolyte; Resourceful Defense; Endless Detour
13. **Fae Dominion** (WOC): Shadow Puppeteers; Tegwyll's Scouring; Illusionist's Gambit; Thrilling Encore; Oona, Queen of the Fae; Quickling; Halo Forager
14. **Peace Offering** (BLC): Mr. Foxglove; Perch Protection; Sphinx of Enlightenment; Intellectual Offering; Fisher's Talent; Jolly Gerbils | WAITS on wave 2 (being taught): Hoofprints of the Stag
15. **Mystic Intellect** (C19): Backdraft Hellkite; Gerrard, Weatherlight Hero; Pristine Angel; River Kelpie; Mass Diminish; Runic Repetition; Mandate of Peace
16. **Quandrix Unlimited** (SOC): Owlin Spiralmancer; Nexus Mentality; Kinetic Ooze; Lattice Library; Zimone's Hypothesis; Mana Bloom; Quandrix Charm
17. **Reign of Dragons** (FDC): Goddric, Cloaked Reveler; Minion of the Mighty; Parapet Thrasher; Sarkhan, Dragon Ascendant; Scourge of the Throne; Tyrant's Familiar; Breaching Dragonstorm
18. **Ahoy Mateys** (LCC): The Grim Captain's Locker; Arm-Mounted Anchor; Timestream Navigator; Dire Fleet Ravager; King Narfi's Betrayal; Zara, Renegade Recruiter; Ghost of Ramirez DePietro | WAITS on wave 2 (being taught): Port of Karfell
19. **Breed Lethality** (C16): Custodi Soulbinders; Manifold Insights; Migratory Route; Solidarity of Heroes; Grip of Phyresis; Ancient Excavation; Mirrorweave | WAITS on wave 2 (being taught): Sylvan Reclamation
20. **Breed Lethality** (CM2): counted in an earlier deck: Custodi Soulbinders; Manifold Insights; Migratory Route; Solidarity of Heroes; Grip of Phyresis; Ancient Excavation; Mirrorweave | WAITS on wave 2 (being taught): Sylvan Reclamation
21. **Call the Spirits** (C15): Daxos the Returned; Underworld Coinsmith; Dawnglare Invoker; Dreadbringer Lampads; Crystal Chimes; Underworld Connections; Daxos's Torment | WAITS on wave 2 (being taught): Nighthowler
22. **Eternal Might** (DRC): Temmet, Naktamun's Will; Prophet of the Scarab; Rhet-Tomb Mystic; Lost Monarch of Ifnir; Rot Hulk; Gempalm Polluter; Gate to the Afterlife
23. **Sultai Arisen** (TDC): Kotis, Sibsig Champion; Diviner of Mist; Afterlife from the Loam; Floral Evoker; Steward of the Harvest; Lord of the Forsaken; Essence Anchor
24. **Witherbloom Witchcraft** (C21): Marshland Bloodcaster; Yedora, Grave Gardener; Gluttonous Troll; Sapling of Colfenor; Pest Infestation; Gaze of Granite; Gift of Paradise
25. **Eldrazi Incursion** (M3C): Benthic Anomaly; Angelic Aberration; Bismuth Mindrender; Twins of Discord; Mutated Cultist; Inversion Behemoth; Vile Redeemer; Ulamog's Nullifier
26. **Landing Party** (TRC): Commander Spock; Merciful Mandate; Shuttlecraft Galileo; T'Pring, Never Parted; The Guardian of Forever; Starfleet Communicator; U.S.S. Defiant, Mirror Migrant; U.S.S. Farragut, Bold Explorer
27. **Mardu Surge** (TDC): Neriv, Crackling Vanguard; Ironwill Forger; Bone Devourer; Twilight Drover; Eliminate the Competition; Mindblade Render; Grenzo, Havoc Raiser; Aron, Benalia's Ruin
28. **Party Time** (CLB): Eight-and-a-Half-Tails; Calculating Lich; Valiant Changeling; Starlit Sanctum; Burakos, Party Leader; Folk Hero; Solemn Doomguide
29. **Goblin Storm** (SLD): Frontline Heroism; Rundvelt Hordemaster; Daring Discovery; Gempalm Incinerator; Goblin Negotiation; Renegade Tactics; Goblin Burrows; Hidden Volcano
30. **Witherbloom Pestilence** (SOC): Dina, Essence Brewer; Stensian Sanguinist // Exsanguinate; Feral Appetite; Ribtruss Roaster; Eccentric Pestfinder // Turn Stones; Immoral Bargain; Smothering Abomination; Witherbloom Command
31. **World Shaper** (EOC): Hearthhull, the Worldseed; Eumidian Wastewaker; Planetary Annihilation; Scouring Swarm; Hammer of Purphoros; Loamcrafter Faun; Soul of Windgrace; Sprouting Goblin
32. **Grand Larceny** (OTC): Gonti, Canny Acquisitor; Felix Five-Boots; Stolen Goods; Dazzling Sphinx; Smirking Spelljacker; Predators' Hour; Thieving Amalgam; Heartless Conscription; Extract Brain
33. **Graveyard Overdrive** (M3C): Disa the Restless; Coram, the Undertaker; Gluttonous Hellkite; Pyrogoyf; Sawhorn Nemesis; Infested Thrinax; Tarmogoyf Nest; Garruk, Apex Predator; Riveteers Charm
34. **Quick Draw** (OTC): Lock and Load; Forger's Foundry; Crackling Spellslinger; Pyretic Charge; Smoldering Stagecoach; Bloodthirsty Adversary; Finale of Promise; Kaza, Roil Chaser; Leyline Dowser
35. **Counterpunch** (CMD): Golgari Guildmage; Nantuko Husk; Squallmonger; Vish Kal, Blood Arbiter; Chorus of the Conclave; Alliance of Arms; Footbottom Feast; Nemesis Trap; Acorn Catapult | WAITS on wave 2 (being taught): Hex
36. **Buckle Up** (NEC): Kotori, Pilot Prodigy; Ironsoul Enforcer; Indomitable Archangel; Release to Memory; Armed and Armored; Mobilizer Mech; Surgehacker Mech; Peacewalker Colossus; Swift Reconfiguration
37. **Built From Scratch** (C14): Epochrasite; Bottle Gnomes; Pentavus; Whipflare; Incite Rebellion; Impact Resonance; Panic Spellbomb; Caged Sun; Bitter Feud
38. **Built From Scratch** (CM2): counted in an earlier deck: Epochrasite; Bottle Gnomes; Pentavus; Tyrant's Familiar; Whipflare; Incite Rebellion; Impact Resonance; Panic Spellbomb; Caged Sun; Bitter Feud
39. **Cabaretti Cacophony** (NCC): Bess, Soul Nourisher; Life of the Party; Master of Ceremonies; Cabaretti Confluence; Sylvan Offering; Vivien's Stampede; False Floor; Killer Service; Prosperous Partnership
40. **Ruthless Regiment** (C20): Kelsien, the Plague; Thraben Doomsayer; Xathrid Necromancer; Alesha, Who Smiles at Death; Fumiko the Lowblood; Titan of Eternal Fire; Cavalry Pegasus; Garna, the Bloodflame; Dire Tactics
41. **Seize Control** (C15): Sleep; Meteor Blast; Blustersquall; Urza's Rage; Steam Augury; Act of Aggression; Mirror Match; Seal of the Guildpact; Thought Reflection
42. **The Hosts of Mordor** (LTC): Shelob, Dread Weaver; The Balrog of Moria; Gríma, Saruman's Footman; Lidless Gaze; Moria Scavenger; Treason of Isengard; Bitter Downfall; Grishnákh, Brash Instigator; The Mouth of Sauron
43. **Raining Cats and Dogs** (SLD): Rin and Seri, Inseparable; Jinnie Fay, Jetmir's Second; Highcliff Felidar; Hungry Lynx; Seht's Tiger; Qasali Slingers; Fleetfoot Panther; Nacatl War-Pride; Warp World | WAITS on wave 2 (being taught): Stalking Leonin
44. **Urza's Iron Alliance** (BRC): Ethersworn Adjudicator; Tawnos, Solemn Survivor; Sanwell, Avenger Ace; March of Progress; Wire Surgeons; Wreck Hunter; Hexavus; Kayla's Music Box; Thopter Shop | WAITS on wave 2 (being taught): Vedalken Humiliator
45. **Stalwart Unity** (C16): Veteran Explorer; Gwafa Hazid, Profiteer; Realm Seekers; Rubblehulk; Minds Aglow; Collective Voyage; Wave of Reckoning; Reverse the Sands; Treacherous Terrain | WAITS on wave 2 (being taught): Kynaios and Tiro of Meletis; Sylvan Reclamation; Hoofprints of the Stag
46. **Land's Wrath** (ZNC): Obuun, Mul Daya Ancestor; Trove Warden; Sylvan Advocate; Living Twister; Elvish Rejuvenator; Embodiment of Insight; Murasa Rootgrazer; Planar Outburst; Struggle // Survive | WAITS on wave 2 (being taught): Condemn; Sylvan Reclamation
47. **First Flight** (SCD): Archon of Redemption; Steel-Plume Marshal; Gravitational Shift; Inspired Sphinx; Windreader Sphinx; Moorland Haunt; Kangee's Lieutenant; Rally of Wings; Kangee, Sky Warden | WAITS on wave 2 (being taught): Condemn
48. **Food and Fellowship** (LTC): Field-Tested Frying Pan; Gwaihir, Greatest of the Eagles; Lobelia, Defender of Bag End; Feasting Hobbit; Motivated Pony; Bilbo, Birthday Celebrant; Pippin, Warden of Isengard; Woodfall Primus; Landroval, Horizon Witness; Shire Shirriff
49. **Growing Threat** (MOC): Brimaz, Blight of Oreskos; Moira and Teshar; Ichor Elixir; Excise the Imperfect; Filigree Vector; Path of the Schemer; Vulpine Harvester; Fractured Powerstone; Phyrexian Ghoul; Compleated Huntmaster
50. **Divine Convocation** (MOC): Wand of the Worldsoul; Flockchaser Phantom; Path of the Ghosthunter; Deluxe Dragster; Mistmeadow Vanisher; Angel of Salvation; Chant of Vitu-Ghazi; Temporal Cleansing | WAITS on wave 2 (being taught): Devouring Light
51. **Plunder the Graves** (C15): Korozda Guildmage; Lotleth Troll; Blood Bairn; Skullwinder; Champion of Stray Souls; Eater of Hope; Scourge of Nel Toth; Rise from the Grave; Bonehoard; Diabolic Servitude
52. **Plunder the Graves** (CMA): counted in an earlier deck: Korozda Guildmage; Lotleth Troll; Blood Bairn; Skullwinder; Champion of Stray Souls; Eater of Hope; Scourge of Nel Toth; Rise from the Grave; Bonehoard; Diabolic Servitude
53. **Symbiotic Swarm** (C20): Ajani Unyielding; Yannik, Scavenging Sentinel; Vitality Hunter; Cairn Wanderer; Soul of Innistrad; Void Beckoner; Titanoth Rex; Ever After; Netherborn Altar
54. **Forged In Stone** (C14): Silverblade Paladin; Requiem Angel; Adarkar Valkyrie; Twilight Shepherd; Angel of the Dire Hour; Wing Shards; Benevolent Offering; Strata Scythe; Mobilization | WAITS on wave 2 (being taught): Condemn
55. **Subjective Reality** (C18): Enigma Sphinx; Jeskai Infiltrator; Duskmantle Seer; Terminus; Banishing Stroke; Varina, Lich Queen; Primordial Mist; Isolated Watchtower; Aethermage's Touch
56. **Sworn To Darkness** (C14): Skirsdag High Priest; Flesh Carver; Abyssal Persecutor; Raving Dead; Xathrid Demon; Aether Snap; Dregs of Sorrow; Malicious Affliction; Sudden Spoiling; Skeletal Scrying | WAITS on wave 2 (being taught): Bad Moon
57. **Vampiric Bloodlust** (C17): Licia, Sanguine Tribune; Kheru Mind-Eater; Crimson Honor Guard; Bloodlord of Vaasgoth; Dark Impostor; Skeletal Vampire; Vein Drinker; Blood Tribute; Consuming Vapors
58. **Elven Empire** (KHC): Cultivator of Blades; Jagged-Scar Archers; Numa, Joraga Chieftain; Rhys the Exiled; Timberwatch Elf; Voice of the Woods; Bounty of Skemfar; Serpent's Soul-Jar; Elderfang Venom; Prowess of the Fair
59. **Miracle Worker** (DSC): Aminatou, Veil Piercer; Cramped Vents // Access Maze; Phenomenon Investigators; Arvinox, the Mind Flail; Athreos, Shroud-Veiled; Life Insurance; Spirit-Sister's Call; Diabolic Vision; Thirst for Meaning; Brainstone
60. **Virtue and Valor** (WOC): Liberated Livestock; Songbirds' Blessing; Knickknack Ouphe; Timber Paladin; Eidolon of Countless Battles; Spectral Steel; Careful Cultivation; Warbriar Blessing; Siona, Captain of the Pyleas; Syr Armont, the Redeemer
61. **Guided by Nature** (CMA): Wren's Run Packmaster; Creeperhulk; Grave Sifter; Siege Behemoth; Tornado Elemental; Hunting Triad; Whirlwind; Praetor's Counsel; Predator, Flagship; Haunted Fengraf
62. **Guided By Nature** (C14): counted in an earlier deck: Timberwatch Elf; Wren's Run Packmaster; Creeperhulk; Grave Sifter; Siege Behemoth; Tornado Elemental; Hunting Triad; Whirlwind; Praetor's Counsel; Sylvan Offering; Predator, Flagship; Haunted Fengraf
63. **Prismari Performance** (C21): Jaya Ballard; Radiant Performer; Naru Meha, Master Wizard; Rootha, Mercurial Artist; Living Lore; Creative Technique; Surge to Victory; Traumatic Visions; Fiery Fall; Metallurgic Summonings
64. **Swell the Host** (C15): Ezuri, Claw of Progress; Experiment One; Plaxmanta; Loaming Shaman; Noble Quarry; Patagia Viper; Thelonite Hermit; Chameleon Colossus; Snakeform; Synthetic Destiny
65. **Open Hostility** (C16): Saskia the Unyielding; Den Protector; Wild Beastmaster; Charging Cinderhorn; Grave Upheaval; Grab the Reins; Divergent Transformations; Everlasting Torment; Frenzied Fugue | WAITS on wave 2 (being taught): Sylvan Reclamation
66. **Entropic Uprising** (C16): Academy Elite; Gamekeeper; Glint-Eye Nephilim; Aeon Chronicler; Blood Tyrant; Spelltwine; Whims of the Fates; Cruel Entertainment; Ghastly Conscription
67. **Invent Superiority** (C16): Breya, Etherium Shaper; Chief Engineer; Armory Automaton; Magus of the Will; Sydri, Galvanic Genius; Etched Oracle; Beacon of Unrest; Read the Runes; Curse of Vengeance | WAITS on wave 2 (being taught): Hellkite Igniter; Blinkmoth Urn
68. **Multiverse Reforged** (FRC): Dack Fayden, Helping Hand; Ob Nixilis, the Ascended; Jhoira, Weatherlight Corsair; Niv-Mizzet, Ghost Counsel; Darksteel Angel; Ginger, Queen of Sweets; Mass Polymorph; Proteus Staff; Plan for All Outcomes; Fatehold Charm
69. **Eternal Bargain** (C13): Augury Adept; Azorius Herald; Disciple of Griselbrand; Marrow Bats; Serene Master; Order of Succession; Tempt with Immortality; Spinal Embrace; Act of Authority; Curse of Shallow Graves
70. **Devour for Power** (CM2): Skullbriar, the Walking Grave; Desecrator Hag; Wrexial, the Risen Deep; Patron of the Nezumi; Damia, Sage of Stone; Szadek, Lord of Secrets; Avatar of Woe; Shared Trauma; Stitch Together; Svogthos, the Restless Tomb
71. **Devour for Power** (CMD): counted in an earlier deck: Skullbriar, the Walking Grave; Desecrator Hag; Scythe Specter; Wrexial, the Risen Deep; Patron of the Nezumi; Damia, Sage of Stone; Szadek, Lord of Secrets; Avatar of Woe; Minds Aglow; Shared Trauma; Stitch Together; Rise from the Grave; Svogthos, the Restless Tomb
72. **Nature's Vengeance** (C18): Budoka Gardener // Dokai, Weaver of Life; Moldgraf Monstrosity; Borderland Explorer; Ruinous Path; Hunting Wilds; Emissary of Grudges; Reality Scramble; Turntimber Sower; Xantcha, Sleeper Agent
73. **Phantom Premonition** (KHC): Ranar the Ever-Watchful; Cloudgoat Ranger; Ethereal Valkyrie; Evangel of Heliod; Hero of Bretagard; Stoic Farmer; Surtland Elementalist; Cosmic Intervention; Iron Verdict; Tales of the Ancestors
74. **Temur Roar** (TDC): Zenith Festival; Broodcaller Scourge; Glorybringer; Opportunistic Dragon; Skarrgan Hellkite; Stormbreath Dragon; Verix Bladewing; Frontier Siege; Selvala's Stampede; Harbinger of the Hunt
75. **Draconic Destruction** (SCD): Akoum Hellkite; Dragonkin Berserker; Mordant Dragon; Sarkhan, the Dragonspeaker; Thundermaw Hellkite; Foe-Razer Regent; Fires of Yavimaya; Atarka Monument
76. **Draconic Domination** (C17): Boneyard Scourge; Taigam, Ojutai Master; Wasitora, Nekoru Queen; Intet, the Dreamer; Niv-Mizzet, Dracogenius; Orator of Ojutai; Fist of Suns; Mirror of the Forebears; Monastery Siege; Palace Siege | WAITS on wave 2 (being taught): Deathbringer Regent
77. **Mirror Mastery** (CMD): Riku of Two Reflections; Magus of the Vineyard; Deadwood Treefolk; Faultgrinder; Krosan Tusker; Trench Gorger; Death by Dragons; Disaster Radius; Ray of Command; Fungal Reaches
78. **Prismari Artistry** (SOC): Muddle, the Ever-Changing; Inspired Skypainter // Maestro's Gift; Abstract Performance; Dirgur Focusmage // Braingeyser; Prismari Pianist; Renegade Bull; Dance with Calamity; Mirrorwing Dragon; Galazeth Prismari; Hall of Oracles | WAITS on wave 2 (being taught): Manaform Hellkite; Magma Opus
79. **Sneak Attack** (ZNC): Enigma Thief; Latchkey Faerie; Marang River Prowler; Master Thief; Oona's Blackguard; Stinkdrinker Bandit; Notorious Throng; Open into Wonder; Fated Return; Whispersteel Dagger | WAITS on wave 2 (being taught): Nighthowler
80. **Feline Ferocity** (C17): Arahbo, Roar of the World; Nazahn, Revered Bladesmith; Jareth, Leonine Titan; Leonin Arbiter; Leonin Shikari; Raksha Golden Cub; Phantom Nishoba; Sunspear Shikari; Grappling Hook; Saltcrusted Steppe | WAITS on wave 2 (being taught): Stalking Leonin; Condemn
81. **Wade into Battle** (C15): Kalemne, Disciple of Iroas; Desolation Giant; Hunted Dragon; Thundercloud Shaman; Hammerfist Giant; Victory's Herald; Arbiter of Knollridge; Magma Giant; Fall of the Hammer; Orim's Thunder
82. **Wade into Battle** (CM2): counted in an earlier deck: Kalemne, Disciple of Iroas; Dawnglare Invoker; Desolation Giant; Fumiko the Lowblood; Hunted Dragon; Thundercloud Shaman; Hammerfist Giant; Jareth, Leonine Titan; Victory's Herald; Arbiter of Knollridge; Magma Giant; Disaster Radius; Meteor Blast; Fall of the Hammer; Orim's Thunder
83. **Vampiric Bloodline** (VOC): Markov Enforcer; Midnight Arsonist; Scion of Opulence; Stromkirk Condemned; Falkenrath Gorger; Vampiric Dragon; Imposing Grandeur; Sinister Waltz; Urge to Feed; Arterial Alchemy
84. **Abzan Armor** (TDC): Betor, Ancestor's Voice; Protector of the Wastes; Reunion of the House; Tip the Scales; Rampart Architect; Wakestone Gargoyle; Colfenor's Urn; Staff of Compleation; Wingmantle Chaplain; Wall of Limbs; Walking Bulwark
85. **Adaptive Enchantment** (C18): Daxos of Meletis; Elderwood Scion; Creeping Renaissance; Bant Charm; Ground Seal; Spawning Grounds; Righteous Authority; Dawn's Reflection; Kestia, the Cultivator; Myth Unbound; Nylea's Colossus
86. **Obscura Operation** (NCC): Skyway Robber; Misfortune Teller; Archon of Coronation; Identity Thief; Custodi Lich; Inkfathom Witch; Jailbreak; Obscura Charm; Obscura Confluence; In Too Deep
87. **Blame Game** (MKC): Feather, Radiant Arbiter; Immortal Obligation; Otherworldly Escort; Havoc Eater; Hot Pursuit; Mob Verdict; Take the Bait; Ransom Note; Darien, King of Kjeldor; Boros Reckoner; Gideon's Sacrifice | WAITS on wave 2 (being taught): Stalking Leonin
88. **Death Toll** (DSC): Winter, Cynical Opportunist; Rendmaw, Creaking Nest; Demonic Covenant; Into the Pit; Polluted Cistern // Dim Oubliette; Demolisher Spawn; Ursine Monstrosity; Deathcap Cultivator; Vile Mutilator; Carrion Grub; Skola Grovedancer
89. **Evasive Maneuvers** (C13): Aerie Mystics; Djinn of Infinite Deceits; Roon of the Hidden Realm; Tempt with Glory; Wash Out; Azorius Keyrune; Leonin Bladetrap; Surveyor's Scope; Thunderstaff; Curse of Predation; Leafdrake Roost | WAITS on wave 2 (being taught): Presence of Gond
90. **Evasive Maneuvers** (CMA): counted in an earlier deck: Aerie Mystics; Djinn of Infinite Deceits; Roon of the Hidden Realm; Tempt with Glory; Wash Out; Aethermage's Touch; Azorius Keyrune; Leonin Bladetrap; Surveyor's Scope; Thunderstaff; Curse of Predation; Leafdrake Roost; Saltcrusted Steppe | WAITS on wave 2 (being taught): Presence of Gond
91. **Cavalry Charge** (MOC): Elenda and Azor; Locthwain Lancer; Chivalric Alliance; Path of the Enigma; Haakon, Stromgald Scourge; Knights' Charge; Valiant Knight; Knight of the Last Breath; Knights of the Black Rose; Wintermoor Commander; Xerex Strobe-Knight
92. **Legends' Legacy** (DMC): Ashling the Pilgrim; Bell Borca, Spectral Sergeant; Kothophed, Soul Hoarder; Tajic, Blade of the Legion; Sword of the Chosen; Shanid, Sleepers' Scourge; Cadric, Soul Kindler; Gerrard's Hourglass Pendant; Moira, Urborg Haunt; The Peregrine Dynamo; Verrak, Warped Sengir
93. **Merciless Rage** (C19): Greven, Predator Captain; Skyfire Phoenix; Asylum Visitor; Doomed Necromancer; Flayer of the Hatebound; Grave Scrabbler; Nightshade Assassin; Aeon Engine; Grimoire of the Dead; Curse of Fool's Wisdom; Zombie Infestation
94. **Grave Danger** (SCD): Geralf's Mindcrusher; Gravespawn Sovereign; Liliana, Untouched by Death; Unbreathing Horde; Enter the God-Eternals; Havengul Lich; Vela the Night-Clad; Lazotep Plating; Liliana's Devotee; Vizier of the Scorpion; Pilfered Plans | WAITS on wave 2 (being taught): Necrotic Hex
95. **Undead Unleashed** (MIC): Havengul Runebinder; Ruthless Deathfang; Hour of Eternity; Eloise, Nephalia Sleuth; Curse of Unbinding; Empty the Laboratory; Curse of the Restless Dead; Ghouls' Night Out; Prowling Geistcatcher; Ravenous Rotbelly; Tomb Tyrant
96. **Mind Seize** (C13): Echo Mage; Nivix Guildmage; Thraximundar; Uyo, Silent Prophet; Molten Disaster; Prosperity; Skyscribing; Tempt with Reflections; Eye of Doom; Mirari; Curse of Chaos
97. **Spirit Squadron** (VOC): Millicent, Restless Revenant; Donal, Herald of Wings; Drogskol Reinforcements; Spectral Arcanist; Rattlechains; Geist of Saint Traft; Haunting Imitation; Sudden Salvation; Disorder in the Court; Promise of Bunrei; Field of Souls
98. **Deep Clue Sea** (MKC): Sophia, Dogged Detective; Armed with Proof; Detective of the Month; Follow the Bodies; Tangletrove Kelp; Innocuous Researcher; Knowledge Is Power; Inspiring Statuary; Erdwal Illuminator; Graf Mole; Ulvenwald Mysteries
99. **Arcane Wizardry** (C17): Mairsil, the Pretender; Galecaster Colossus; Magus of the Mind; Marchesa, the Black Rose; Arcanis the Omnipotent; Serendib Sorcerer; Apprentice Necromancer; Mercurial Chemister; Nin, the Pain Artist; Polymorphist's Jest; Cauldron Dance
100. **Nature of the Beast** (C13): Marath, Will of the Wild; Crater Hellion; Mold Shambler; Naya Soulbeast; Rakeclaw Gargantuan; Ravenous Baloth; Fiery Justice; From the Ashes; Slice and Dice; Mystic Barrier; Where Ancients Tread
101. **Heads I Win, Tails You Lose** (SLD): Zndrsplt, Eye of Wisdom; Okaun, Eye of Chaos; Karplusan Minotaur; Tavern Scoundrel; Yusri, Fortune's Flame; Stitch in Time; Fiery Gambit; Squee's Revenge; Krark's Thumb; Chance Encounter; Footfall Crater; Risky Move
102. **Aura of Courage** (AFC): Viridian Longbow; Storvald, Frost Giant Jarl; Valiant Endeavor; Diviner's Portent; Netherese Puzzle-Ward; Belt of Giant Strength; Song of Inspiration; Catti-brie of Mithral Hall; Ride the Avalanche; Clay Golem; Ebony Fly; Sword of Hours
103. **Draconic Rage** (AFC): Vrondiss, Rage of Ancients; Skyship Stalker; Rile; Berserker's Frenzy; Bag of Tricks; Druid of Purification; Wild Endeavor; Dragonborn Champion; Wulfgar of Icewind Dale; Earth-Cult Elemental; Underdark Rift
104. **Planar Portal** (AFC): Fiend of the Shadows; Dark-Dweller Oracle; Dead Man's Chest; Danse Macabre; Hellish Rebuke; Share the Spoils; Hurl Through Hell; Warlock Class; Chaos Channeler; Bucknard's Everfull Purse | WAITS on wave 2 (being taught): Hex
105. **Lorehold Spirit** (SOC): Quintorius, History Chaser; Excava, the Risen Past; Lorehold Archivist // Restore Relic; Augusta, Order Returned; Advanced Reconstruction; Fateful Tempest; Naktamun Lorespinner // Wheel of Fortune; Guardian Scalelord; Hofri Ghostforge; Quintorius, Loremaster; Venerable Warsinger; Kirol, History Buff // Pack a Punch | WAITS on wave 2 (being taught): Laelia, the Blade Reforged
106. **Painbow** (DMC): Jared Carthalion; Archelos, Lagoon Mystic; Illuna, Apex of Wishes; Knight of New Alara; Maelstrom Archangel; Nethroi, Apex of Death; Rienne, Angel of Rebirth; Radiant Flames; Unite the Coalition; Fallaji Wayfarer; Iridian Maelstrom; Primeval Spawn | WAITS on wave 2 (being taught): Sylvan Reclamation
107. **Counter Intelligence** (EOC): Inspirit, Flagship Vessel; Depthshaker Titan; Long-Range Sensor; Moxite Refinery; Gavel of the Righteous; Chrome Host Seedshark; Lux Artillery; Lux Cannon; Titan Forge; Coretapper; Golem Foundry; Mindless Automaton
108. **Coven Counters** (MIC): Angel of Glory's Rise; Heron's Grace Champion; Sigarda, Heron's Grace; Biogenic Upgrade; Celestial Judgment; Curse of Conformity; Moorland Rescuer; Sigarda's Vanguard; Wall of Mourning; Celebrate the Harvest; Curse of Clinging Webs; Sigardian Zealot
109. **Elven Council** (LTC): Galadriel, Elven-Queen; Galadhrim Ambush; Haldir, Lórien Lieutenant; Legolas Greenleaf; Círdan the Shipwright; Elrond of the White Council; Mirkwood Trapper; Radagast, Wizard of Wilds; Lothlórien Blade; Lórien Revealed; Wose Pathfinder; Learn from the Past
110. **Limit Break (FINAL FANTASY VII)** (FIC): Tifa, Martial Artist; Elena, Turk Recruit; Helitrooper; SOLDIER Military Program; Ultimate Magic: Holy; Ultimate Magic: Meteor; Yuffie, Materia Hunter; Professor Hojo; Barret, Avalanche Leader; Sephiroth, Fallen Hero; Barret Wallace; Furious Rise
111. **Desert Bloom** (OTC): Yuma, Proud Protector; Kirri, Talented Sprout; Heaven // Earth; Dune Chanter; Cataclysmic Prospecting; Dunes of the Dead; Shefet Dunes; Hashep Oasis; Winding Way; Unholy Heat; Ramunap Ruins; Nantuko Cultivator
112. **Everyone's Invited!** (SLD): Amoeboid Changeling; Brenard, Ginger Sculptor; Bruse Tarl, Roving Rancher; Double Down; Mothdust Changeling; Nameless Inversion; Realmbreaker, the Invasion Tree; Rukarumel, Biologist; Shapesharer; Shields of Velis Vel; The Bears of Littjara
113. **Call for Backup** (MOC): Bright-Palm, Soul Awakener; Death-Greeter's Champion; Mirror-Style Master; Emergent Woodwurm; Path of the Pyromancer; Conclave Sledge-Captain; Ion Storm; Bretagard Stronghold; Constable of the Realm; Falkenrath Exterminator; Hindervines
114. **Tricky Terrain** (M3C): Omo, Queen of Vesuva; Jyoti, Moag Ancient; March from Velis Vel; Wonderscape Sage; Copy Land; Sage of the Maze; Rampant Frogantua; Sunken Palace; Aggressive Biomancy; Summary Dismissal; Hidden Cataract; Hidden Nursery
115. **Heavenly Inferno** (CMA): Archangel of Strife; Basandra, Battle Seraph; Boros Guildmage; Fallen Angel; Malfegor; Mana-Charged Dragon; Oni of Wild Places; Oros, the Avenger; Reiver Demon; Bathe in Light; Congregate; Righteous Cause | WAITS on wave 2 (being taught): Master Warcraft
116. **Heavenly Inferno** (CMD): counted in an earlier deck: Boros Guildmage; Fallen Angel; Basandra, Battle Seraph; Oni of Wild Places; Mana-Charged Dragon; Oros, the Avenger; Malfegor; Archangel of Strife; Reiver Demon; Death by Dragons; Bathe in Light; Orim's Thunder; Congregate; Righteous Cause; Molten Slagheap | WAITS on wave 2 (being taught): Master Warcraft
117. **Riveteers Rampage** (NCC): Henzie "Toolbox" Torre; Jolene, the Plunder Queen; Caldaia Guardian; Mezzio Mugger; Wave of Rats; Grime Gorger; First Responder; Treeshaker Chimera; Riveteers Confluence; Life's Legacy; Turf War; Evolutionary Leap | WAITS on wave 2 (being taught): Deathbringer Regent
118. **Political Puppets** (CMD): Jötun Grunt; Court Hussar; Gomazoa; Vedalken Plotter; False Prophet; Dominus of Fealty; Trade Secrets; Lash Out; Pollen Lullaby; Whirlpool Whelm; Murmurs from Beyond; Crescendo of War
119. **Most Wanted** (OTC): Olivia, Opulent Outlaw; Vihaan, Goldwaker; We Ride at Dawn; Mari, the Killing Quill; Discreet Retreat; Charred Graverobber; Mass Mutiny; Dead Before Sunrise; Graywater's Fixer; Aetherborn Marauder; Tenured Inkcaster; Bandit's Haul | WAITS on wave 2 (being taught): Hex
120. **Power Hungry** (C13): Brooding Saurian; Endless Cockroaches; Fell Shepherd; Hunted Troll; Dirge of Dread; Sudden Demise; Reincarnation; Carnage Altar; Furnace Celebration; Night Soil; Tooth and Claw; Widespread Panic
121. **Mutant Menace** (PIP): Jason Bright, Glowing Prophet; Piper Wright, Publick Reporter; Hancock, Ghoulish Mayor; Nuclear Fallout; Vault 12: The Necropolis; Harold and Bob, First Numens; Watchful Radstag; Nuka-Nuke Launcher; Mariposa Military Base; Infesting Radroach; Cathedral Acolyte; Nightkin Ambusher; Young Deathclaws
122. **Veloci-Ramp-Tor** (LCC): Wayta, Trainer Prodigy; From the Rubble; Dinosaur Egg; Progenitor's Icon; Marauding Raptor; Deathgorge Scavenger; Majestic Heliopterus; Otepec Huntmaster; Itzquinth, Firstborn of Gishath; Drover of the Mighty; Savage Stomp; Atzocan Seer; Raging Swordtooth
123. **Maestros Massacre** (NCC): Rekindling Phoenix; Spellbinding Soprano; Sinister Concierge; Syrix, Carrier of the Flame; Skyclave Shade; Flawless Forgery; Maestros Confluence; Xander's Pact; Zndrsplt's Judgment; A Little Chat; Audacious Swap; Body Count; Cryptic Pursuit | WAITS on wave 2 (being taught): Hex
124. **Blight Curse** (ECC): Auntie Ool, Cursewretch; Wickersmith's Tools; Eventide's Shadow; Aberrant Return; Dread Tiller; Oft-Nabbed Goat; Puca's Covenant; Ferrafor, Young Yew; The Scorpion God; Carnifex Demon; Grim Poppet; Burning Curiosity; Hoarder's Greed
125. **Sliver Swarm** (CMM): Sliver Gravemother; Lazotep Sliver; Capricious Sliver; Hatchery Sliver; Synapse Sliver; Brood Sliver; Winged Sliver; Clot Sliver; Crypt Sliver; Hollowhead Sliver; Two-Headed Sliver; Firewake Sliver; Necrotic Sliver
126. **Revival Trance (FINAL FANTASY VI)** (FIC): Espers to Magicite; The Falcon, Airship Restored; Interceptor, Shadow's Hound; Rejoin the Fight; Shadow, Mysterious Assassin; Sabin, Master Monk; Summon: Esper Valigarmanda; Umaro, Raging Yeti; Banon, the Returners' Leader; Mog, Moogle Warrior; Setzer, Wandering Gambler; The Warring Triad; Phoenix Down
127. **Silverquill Influence** (SOC): Killian, Decisive Mentor; Scriv, the Obligator; Eiganjo Dynastorian // Replenish; Forum Filibuster; Herald of Amity; Changing Loyalty; Intermediate Chirography; Tomik, Wielder of Law; Vanishing Verse; Screams from Within; Raffine's Guidance; Hateful Eidolon; Killian, Ink Duelist
128. **Jump Scare!** (DSC): Zimone, Mystery Unraveler; Kianne, Corrupted Memory; Glitch Interpreter; They Came from the Pipes; Curator Beastie; Disorienting Choice; Experimental Lab // Staff Room; Skaab Ruinator; Deathmist Raptor; Trail of Mystery; Whisperwood Elemental; Scroll of Fate; Growing Dread
129. **Tinker Time** (MOC): Rashmi and Ragavan; Sandsteppe War Riders; Hedron Detonator; Path of the Animist; Pain Distributor; Everquill Phoenix; Masterful Replication; Rise and Shine; Root Out; Combine Chrysalis; Ghirapur Aether Grid; Vampires' Vengeance; Weirding Wood | WAITS on wave 2 (being taught): Hellkite Igniter; Vedalken Humiliator
130. **Faceless Menace** (C19): Kadena, Slinking Sorcerer; Rayami, First of the Fallen; Volrath, the Shapestealer; Kadena's Silencer; Thought Sponge; Grismold, the Dreadsower; Stratus Dancer; Silumgar Assassin; Willbender; Ainok Survivalist; Icefeather Aven; Road of Return; Secret Plans | WAITS on wave 2 (being taught): Hex
131. **Peer Through Time** (C14): Fathom Seer; Riptide Survivor; Stormsurge Kraken; Phyrexian Ingester; Hoverguard Sweepers; Breaching Leviathan; Rush of Knowledge; Distorting Wake; Turn to Frog; Crown of Doom; Infinite Reflection; Well of Ideas; Fool's Demise
132. **Klingon Fury** (TRC): Indelicate Healer; The Promise of Kahless; Voq, Torchbearer; Gagh Slinger; Gnarling Targ; Grilka, Widowed Warrior; Kang, Suspicious Captain; Own the Day; Alexander, Ship's Fool; I.K.S. Negh'Var, Imperial Flagship; K't'inga-Class Battle Cruiser; Concerted Effort; World at War; Pest Control
133. **The Ruinous Powers** (40K): Bile Blight; Mortarion, Daemon Primarch; Nurgle's Conscription; Plague Drone; Poxwalkers; Sloppity Bilepiper; Tallyman of Nurgle; Dark Apostle; Let the Galaxy Burn; Chaos Mutation; Helbrute; Mutalith Vortex Beast; Tzaangor Shaman; Chaos Terminator Lord
134. **Revenant Recon** (MKC): Mirko, Obsessive Theorist; Marvo, Deep Operative; Case of the Shifting Visage; Copy Catchers; Watcher of Hours; Foreboding Steamboat; Unshakable Tail; Master of Death; Hostile Desert; Enhanced Surveillance; Ephara's Dispersal; Thoughtbound Phantasm; Whispering Snitch; Dimir Spybug | WAITS on wave 2 (being taught): Port of Karfell
135. **Timeless Wisdom** (C20): Gavi, Nest Warden; Akim, the Soaring Wind; Cryptic Trilobite; Herald of the Forgotten; Ethereal Forager; Curator of Mysteries; Valiant Rescuer; Rooting Moloch; Savai Thundermane; Abandoned Sarcophagus; New Perspectives; Tectonic Reformation; Spirit Cairn | WAITS on wave 2 (being taught): Hoofprints of the Stag
136. **Bedecked Brokers** (NCC): Perrie, the Pulverizer; Aven Courier; Aven Mimeomancer; Bribe Taker; Denry Klin, Editor in Chief; Skyship Plunderer; Brokers Charm; Contractual Safeguard; Exotic Pets; Storm of Forms; Family's Favor; Agent's Toolkit; Oracle's Vault; Power Conduit | WAITS on wave 2 (being taught): Hoofprints of the Stag
137. **Dungeons of Death** (AFC): Obsessive Stitcher; Vanish into Memory; Nihiloor; Immovable Rod; Revivify; Thorough Investigation; Arcane Endeavor; Minn, Wily Illusionist; Phantom Steed; Rod of Absorption; Grave Endeavor; Wand of Orcus; Hama Pashar, Ruin Seeker; Dungeon Map
138. **Forces of the Imperium** (40K): Inquisitor Greyfax; Defenders of Humanity; Space Marine Devastator; Triumph of Saint Katherine; Company Commander; Cybernetica Datasmith; Epistolary Librarian; Exterminatus; The Flesh Is Weak; Inquisitor Eisenhorn; The Golden Throne; Knight Paladin; Redemptor Dreadnought; And They Shall Know No Fear; Grey Knight Paragon
139. **We Are the Borg** (TRC): The Borg Queen; Emergency Regeneration; Supplementation Node; Co-Option Adjutant; Transwarp Hub; Assimilate the Wounded; Assimilation Assessor; Battle of Wolf 359; Reclamation Specialist; The Best of Both Worlds; Jurati, Cordial Queen; One, Borg Evolved; Reconnaissance Partition; Conquest Mission; Hive Mind Coprocessor
140. **Living Energy** (DRC): Pia Nalaar, Chief Mechanic; Territorial Aetherkite; Nissa, Worldsoul Speaker; Peema Trailblazer; Rampaging Aetherhood; Aetherflux Conduit; Aethertide Whale; Confiscation Coup; Lightning Runner; Aetherwind Basker; Architect of the Untamed; Bespoke Battlewagon; Era of Innovation; Peema Aether-Seer; Whirler Virtuoso | WAITS on wave 2 (being taught): Bootleggers' Stash; Retrofitter Foundry
141. **Wakanda Forever** (MSC): T'Challa, the Black Panther; Dora Milaje Elite; Hatut Zeraze Strike Force; King Solomon's Frogs; Royal Talon Fighter Jet; Ancestral Communion; Nakia, Wakandan Operative; Wakanda Forever!; Bast, Panther Goddess; Storm, Queen of Wakanda; T'Chaka, Venerable King; Kimoyo Beads; Shuri's Fabricator; Vibranium Mining Mech; The Great Mound; Loyal Retainers
142. **Scrappy Survivors** (PIP): Dogmeat, Ever Loyal; Preston Garvey, Minuteman; Idolized; Pre-War Formalwear; Duchess, Wayward Tavernkeep; Junk Jet; Megaton's Fate; Veronica, Dissident Scribe; Animal Friend; Strong Back; Armory Paladin; Cass, Hand of Vengeance; Moira Brown, Guide Author; Three Dog, Galaxy News DJ; Acquired Mutation; Ian the Reckless; Bighorner Rancher; Well Rested
143. **Avengers Assemble** (MSC): Avenge; Hercules, Olympian Hero; Heroic Return; Heroic Sacrifice; Winter Soldier, Reborn Avenger; Iron Man, Armored Avenger; The Wasp, Winsome Avenger; West Coast Expansion; Firebird, Blazing Ranger; Photon, Mighty Marvel; She-Hulk, Wallbreaker; Captain Marvel, Apex Avenger; Quicksilver, Speedster; Shang-Chi and the Ten Rings; Jocasta, Automaton Avenger; Captain America, Living Legend; Avengers Tower; Rescue, Pepper Potts
144. **Enhanced Evolution** (C20): Otrimi, the Ever-Playful; Souvenir Snatcher; Mindleecher; Capricopian; Sawtusk Demolisher; Vastwood Hydra; Archipelagore; Dreamtail Heron; Pouncing Shoreshark; Cavern Whisperer; Chittering Harvester; Insatiable Hemophage; Auspicious Starrix; Glowstone Recluse; Migratory Greathorn; Boneyard Lurker; Trumpeting Gnarr; Manascape Refractor
145. **Upgrades Unleashed** (NEC): Chishiro, the Shattered Blade; Kaima, the Fractured Calm; Ox of Agonas; Kami of Celebration; Ascendant Acolyte; Kosei, Penitent Warlord; Tanuki Transplanter; Orochi Merge-Keeper; Towashi Guide-Bot; Goblin Razerunners; Ulasht, the Hate Seed; Collision of Realms; Smoke Spirits' Aid; Unquenchable Fury; Concord with the Kami; One with the Kami; Invigorating Hot Spring; Elemental Mastery
146. **The Fantastic Four** (MSC): Mister Fantastic; Human Torch; The Thing; Silver Surfer, Galactus's Herald; Invisible Force Field; Ultimate Nullification; Council of Reeds; Lockjaw, Slobbering Teleporter; Alicia Masters, Skilled Sculptor; Franklin Richards, Ascendant; Nova Flame; Cosmic Crucible; Dragon Man, Reformed Robot; Namor, Atlantean King; Willie Lumpkin, Postman; The Fantasticar; Negative Zone Portal; Recurring Insight; Baxter Building
147. **Hail, Caesar** (PIP): Mr. House, President and CEO; Aradesh, the Founder; Battle of Hoover Dam; Overseer of Vault 76; Sierra, Nuka's Biggest Fan; Yes Man, Personal Securitron; Mysterious Stranger; Rose, Cutthroat Raider; Thrill-Kill Disciple; Colonel Autumn; Desdemona, Freedom's Edge; The Nipton Lottery; Paladin Elizabeth Taggerdy; ED-E, Lonesome Eyebot; Diamond City; Butch DeLoria, Tunnel Snake; Ruthless Radrat; Craig Boone, Novac Guard; Survivor's Med Kit | WAITS on wave 2 (being taught): Heroic Reinforcements
148. **Doom Prevails** (MSC): Doctor Doom, King of Latveria; Molecule Man; Extract Power; Glorious Purpose; Helmut Zemo, Mastermind; Endless Ranks of HYDRA; The Frightful Four; Iron Monger, Sadistic Tycoon; Batroc the Leaper; Killmonger, Ruthless Usurper; Lady Loki, Agent of Chaos; Living Laser; Loki's Scepter; Kang Prime; Typhoid Mary, Fractured; Ultron, Unlimited; Tri-Sentinel, Act of Vengeance; Moonstone, Harsh Mistress; Superior Foes of Spider-Man
149. **Creative Energy** (M3C): Sphinx of the Revelation; Filigree Racer; Localized Destruction; Aether Refinery; Hourglass of the Lost; Salvation Colossus; Blaster Hulk; Razorfield Ripper; Silverquill Lecturer; Overclocked Electromancer; Stone Idol Generator; Aurora Shifter; Conversion Apparatus; Aethergeode Miner; Jolted Awake; Roil Cartographer; Unstable Amulet; Amped Raptor; Scurry of Gremlins
150. **Necron Dynasties** (40K): Szarekh, the Silent King; Imotekh the Stormlord; Anrakyr the Traveller; Biotransference; Chronomancer; Cryptek; Lychguard; Shard of the Nightbringer; Shard of the Void Dragon; Their Number Is Legion; Tomb Blade; Trazyn the Infinite; Triarch Stalker; Canoptek Spyder; Canoptek Wraith; Convergence of Dominion; Ghost Ark; Tomb Fortress; Psychomancer; Sautekh Immortal
151. **Deadly Disguise** (MKC): Kaust, Eyes of the Glade; Duskana, the Rage Mother; True Identity; Unexplained Absence; Veiled Ascension; Boltbender; Showstopping Surprise; Tesak, Judith's Hellhound; Experiment Twelve; Printlifter Ooze; Panoptic Projektor; Exalted Angel; Hidden Dragonslayer; Master of Pearls; Mastery of the Unseen; Ashcloud Phoenix; Imperial Hellkite; Obscuring Aether; Root Elemental; Broodhatch Nantuko; Nervous Gardener; Salt Road Ambushers; Branch of Vitu-Ghazi
152. **From Cute to Brute** (SLD): Archangel Avacyn // Avacyn, the Purifier; Arlinn Kord // Arlinn, Embraced by the Moon; Voldaren Pariah // Abolisher of Bloodlines; Elbrus, the Binding Blade // Withengar Unbound; Altar of the Pantheon; Chandra, Fire of Kaladesh // Chandra, Roaring Flame; Jace, Vryn's Prodigy // Jace, Telepath Unbound; Liliana, Heretical Healer // Liliana, Defiant Necromancer; Nissa, Vastwood Seer // Nissa, Sage Animist; Hadana's Climb // Winged Temple of Orazca; Journey to Eternity // Atzal, Cave of Eternity; Search for Azcanta // Azcanta, the Sunken Ruin; Thaumatic Compass // Spires of Orazca; Garruk Relentless // Garruk, the Veil-Cursed; Valki, God of Lies // Tibalt, Cosmic Impostor; Kolvori, God of Kinship // The Ringhart Crest; Cosima, God of the Voyage // The Omenkeel; Plargg, Dean of Chaos // Augusta, Dean of Order; Shaile, Dean of Radiance // Embrose, Dean of Shadow; Mila, Crafty Companion // Lukka, Wayward Bonder; Arlinn, the Pack's Hope // Arlinn, the Moon's Fury; Ludevic, Necrogenius // Olag, Ludevic's Hubris; Dennick, Pious Apprentice // Dennick, Pious Apparition; Tovolar's Huntmaster // Tovolar's Packleader
153. **Tyranid Swarm** (40K): The Swarmlord; New Horizons; Cave of Temptation; Genestealer Patriarch; Exocrine; The Red Terror; Screamer-Killer; Broodlord; Clamavus; Hierophant Bio-Titan; Nexos; Old One Eye; Termagant Swarm; Toxicrene; Deathleaper, Terror Weapon; Malanthrope; Ravener; Tyranid Harridan; Tyranid Prime; Winged Hive Tyrant; Acolyte Hybrid; Purestrain Genestealer; Tyranid Invasion; Trygon Prime
154. **Masters of Evil** (WHO): Missy; The Flood of Mars; Cyber Conversion; Hunted by The Family; Dalek Drone; Time Reaper; Doomsday Confluence; The Toymaker's Trap; Genesis of the Daleks; Death in Heaven; Delete; Rassilon, the War President; The Beast, Deathless Prince; The Rani; The Cyber-Controller; Cult of Skaro; Ashad, the Lone Cyberman; The Master, Formed Anew; Cybership; Lavaclaw Reaches; Renegade Silent; Zygon Infiltrator; Don't Blink; Clockwork Droid; Ominous Cemetery
155. **Paradox Power** (WHO): The Thirteenth Doctor; Yasmin Khan; Twice Upon a Time // Unlikely Meeting; Flatline; Bill Potts; Dan Lewis; Ryan Sinclair; Return the Past; Sisterhood of Karn; The Foretold Soldier; Madame Vastra; Jenny Flint; Strax, Sontaran Nurse; The Twelfth Doctor; Me, the Immortal; Lunar Hatchling; Last Night Together; River Song's Diary; Confession Dial; Clara Oswald; TARDIS; Start the TARDIS; Truth or Consequences; Bigger on the Inside
156. **Science!** (PIP): Dr. Madison Li; Liberty Prime, Recharged; Automated Assembly Line; Brotherhood Scribe; Overencumbered; Sentry Bot; Vault 13: Dweller's Journey; Curie, Emergent Intelligence; Nick Valentine, Private Eye; Assaultron Dominator; The Motherlode, Excavator; Plasma Caster; Synth Eradicator; Arcade Gannon; Red Death, Shipwrecker; Rex, Cyber-Hound; Sentinel Sarah Lyons; Shaun, Father of Synths; T-45 Power Armor; HELIOS One; Nerd Rage; Robobrain War Mind; Elder Owyn Lyons; C.A.M.P.; Expert-Level Safe
157. **Turtle Power!** (TMC): Heroes in a Half Shell; Donatello, the Brains; Splinter, the Mentor; Raphael, the Muscle; Continue?; April O'Neil, Live on the Scene; Krang, the All-Powerful; Game Over; Rat King, Pale Piper; Shredder, Shadow Master; Casey Jones, Back Alley Brute; Electric Seaweed; Fast Forward; Shellshock; Tempestra, Dame of Games; Tokka & Rahzar, Unsupervised; Level Up; Super Combo; Double Jump // Flying Kick; Arcade Cabinet; Exploding Barrel; Mole Module; Roadkill Rodney; Voracious Hydra; Lita, Little Orphan Amphibian
158. **Blast from the Past** (WHO): The Fourth Doctor; Romana II; Jo Grant; Barbara Wright; Ian Chesterton; Peri Brown; The Caves of Androzani; Traverse Eternity; Adric, Mathematical Genius; Nyssa of Traken; Reverse the Polarity; An Unearthly Child; Ace, Fearless Rebel; The Five Doctors; Gallifrey Stands; The Second Doctor; The Third Doctor; The Fifth Doctor; The Seventh Doctor; The Eighth Doctor; Duggan, Private Detective; Ace's Baseball Bat; Trenzalore Clocktower; Time Lord Regeneration; Displaced Dinosaurs
159. **Timey-Wimey** (WHO): The Tenth Doctor; Rose Tyler; Wilfred Mott; The Wedding of River Song; Adipose Offspring; Astrid Peth; The Girl in the Fireplace; Nanogene Conversion; All of History, All at Once; Donna Noble; Amy Pond; Ecstatic Beauty; The Parting of the Ways; The Ninth Doctor; Sally Sparrow; Rory Williams; The Eleventh Doctor; The War Doctor; Regenerations Restored; Idris, Soul of the TARDIS; The Face of Boe; Run for Your Life; The Day of the Doctor; Dinosaurs on a Spaceship; Kate Stewart; Rotating Fireplace; Out of Time; Wibbly-wobbly, Timey-wimey; Time Beetle; Sibylline Soothsayer; Judoon Enforcers; Clockspinning

## Engine-timing cards (LEGAL-EARLY / LEGAL-NEVER only: not cards to teach)

- **Family Matters** (BLC): Fortune Teller's Talent
- **Quantum Quandrix** (C21): Incubation // Incongruity
- **Blood Rites** (LCC): Vona, Butcher of Magan
- **Peace Offering** (BLC): Wizard Class
- **Sworn To Darkness** (C14): Wake the Dead
- **Cavalry Charge** (MOC): Vona, Butcher of Magan
- **Draconic Rage** (AFC): Barbarian Class
- **Silverquill Influence** (SOC): Defacing Duskmage // Vandal's Edit
- **Revenant Recon** (MKC): Discovery // Dispersal

## Name clashes (a built-in deck with this file name is NOT the official precon)

Not queued. MAIN decides: rename the precon file (for example <stem>-<set>) or keep the existing deck.

- hatsune-miku: Hatsune Miku (SLD), goldfish/static/decks/hatsune-miku.txt exists without "// Official precon"
- odds-and-ends: Odds and Ends (SLD), goldfish/static/decks/odds-and-ends.txt exists without "// Official precon"

## Wave 2, in progress (being added on claude/merge-pre-w2; treated as built in)

20-ways-to-win, animated-army, arm-for-battle, corrupting-influence, dance-of-the-elements, exquisite-invention, jeskai-striker, lorehold-legacies, mind-flayarrrs, rebellion-rising, scions-spellcraft-final-fantasy-xiv, silverquill-statement, squirreled-away, token-triumph, wretched-ranks

## Built in already (goldfish/static/decks, "// Official precon")

angels-theyre-just-like-us-but-cooler-and-with-wings, calling-all-angels, draconic-dissent, eldrazi-unbound, enduring-enchantments, explorers-of-the-deep, keen-engineering, primal-genesis, riders-of-rohan, tramplesaurus-rex
