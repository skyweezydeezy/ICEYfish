# DECKVERIFY-3 (TASK, slice 3 of 4 of the built-in-deck cards no engine test named): handoff

Branch `claude/deckverify-3`, base Version 314 (a8c5cea). Test: `tests/engine/deckverify-3.test.js` (one scene per card, every card through Practice / goldfish / duel both seats / seated defaults == autopilot / pod / seated pod, seated sheets, Play a friend).

## Fixed (sim.js, local hunks)
Pathways (one face), Morphic Pool (pod), Hickory Woodlot (depletion counters), Brokers Hideout (sacrificed), Crystal Vein (sacrifice for {C}{C}), Urza tron, Anim Pakal, Armorcraft Judge, Ophiomancer, Pensive Professor (Increment), Whispering Madness (cipher), Hyena Umbra (umbra armor), Painful Quandary (caster chooses), Kefka (discard, then draw per type), Stitcher's Supplier, Liliana's Reaver, Loyal Guardian, Kozilek's Unsealing, Reckless Handling, Storm Herd, Incubation Druid, Glen Elendra Archmage, Relentless Dead, Tireless Provisioner, Corrupted Conscience (person chooses), Echo of Eons / Massacre Wurm (every opponent of a pod); "you may" sheets for Emeria Angel, Mesa Enchantress, Cold-Eyed Selkie, Port Town and Vineglimmer Snarl.

## Needs its own task
1. **Pod single-target player effects hit every opponent** (POD-TARGET owns it): Tendrils of Agony, Boggart Shenanigans, Goblin Sharpshooter and Omnath (face), Lightning Bolt. `dealToOpp` spreads non-combat damage/drain over `podAlive(g)`.
2. **Aura spells choose their target on resolution**, so there is no Cancel at the target (Battle Mastery, Hyena Umbra, Corrupted Conscience); Cancel exists at the pay sheet.
3. Own permanents are not offered as targets of Introduction to Annihilation.
4. Gigantoplasm's "{X}: base power and toughness X/X" is only checked as far as the copy.
5. `goldfish/static/decks/fastest.json` must be regenerated (`node tools/fastest-kill.js`) after all four slices merge; fastest-duel fails until then.
6. Four slices each fixed the Pathway face: an integration session reconciles them by behaviour.

## Remote (two devices) cells run
Kefka (discard on each seat's device), Pathway (colour), Corrupted Conscience (steal), Painful Quandary (caster), Solve the Equation / Spellseeker / Brokers Hideout (search sheet; shared by Trinket Mage, Forerunner, Moggcatcher, Reckless Handling), Emeria Angel (protect/may sheet; shared by Glen Elendra, Relentless Dead, Mesa Enchantress, Selkie, Port Town, Vineglimmer), Whispering Madness (target sheet; shared by Gigantoplasm copy), Tireless Provisioner (food or treasure).
