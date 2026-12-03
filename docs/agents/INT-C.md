# INT-C: integration for v317 (seat-parity bundle + CT61)

TASK session. Branch `claude/merge-v317`, cut from the live branch `claude/visual-goldfish-calculator-1ztks5` at Version 316 (c218f23, fingerprint 50d55584d93af57ba38cb43d15e57d16). Not merged into the live branch; MAIN does that and adds the whatsnew entry.

## Merge order
1. `claude/seat-parity` @ 8e869e6 (contains `claude/deck-cheap-thrills` 2476b64 and `claude/fix-phylife` 19cdb0d): clean.
2. `claude/teach-ct61` @ 5bdf609: one sim.js conflict (tryCounter0's counter loop).

## The overlap: Spellstutter Sprite, one implementation
Live v316 had its own Sprite: fam-4's parse (`a.counter = { creature: true, faerieMv: true }`, a neutral MIRS2 line in the T-100 block), a counter-from-hand check counting `/\bFaerie\b/` in the type line (no changelings), and FIX-350B's `etbTrigsOff` gate on the `k.creature` path. CT61 added an earlier parse line (H-001 block) making the Sprite an enters-trigger counter (`etbCreature`, `faerieX`, the `counterPendingSpell` fx), so live's parse line was shadowed.

Kept: CT61's. Removed: live's faerieMv parse line, the faerieMv check in tryCounter0 (CT61's `faerieX` check with `faerieCount`, changelings included), the faerieMv/etbTrigsOff clause on the `k.creature` path, and the then-unused `etbTrigsOff`. The `k.creature` path stays for Hope-Ender Coatl only (a CAST trigger, Torpor Orb does not stop it).

Behaviour now (Oracle): the Sprite and Mystic Snake are flash creatures held for a response; cast in answer, the creature enters and its enters trigger resolves `counterPendingSpell`: Snake counters any counterable spell, the Sprite one with mana value <= the Faeries its controller controls at resolution (changelings count, itself included). A spell that can't be countered is not countered by either (Aven Interrupter still exiles it). Torpor Orb / Elesh Norn on ANY seat (`torporOn`, FIX-350B's pod fix) suppresses the trigger: `ps.exiled` stays false, `etbMissed`, the spell resolves, the creature stays.

## Generated files
- Set data and docs/SETS.md: regenerated with `node tools/fetch-sets.js --report` on the merged engine. Live's copy was stale: 77 of the 78 changed files change the same way when the report is run on live v316 alone. The merge adds Mystic Snake (APC) and Stern Scolding (LTR), both full; Spellstutter Sprite's coverage lines changed, still full. No `--import-builtin` needed (the deck branch already added its cards).
- decks/index.json: `node tools/build-deck-index.js` made no change.
- decks/fastest.json: kept as merged (65 decks, every built-in deck has an entry; cheap-thrills T3 seed 3224 vs Second Draw). fastest-duel 10/10: every stored win replays, so no `--only=` rerun.
- Bracket: Mystic Snake changed behaviour (CT61), so `node tools/verify-brackets.js --goldfish-only --only=cheap-thrills` was re-run: B4 -> B4, median kill T9 (unchanged); docs/agents/deck-brackets.json updated with the new run's numbers (small drift only).

## Assertions changed
None. Added tests/engine/int-c.test.js (16 checks): the Sprite has one parse (etbCreature + faerieX, no faerieMv); three Changeling Outcasts + Sprite counter Wrath of God (mv 4), none -> not offered; X is re-counted when the trigger resolves; Torpor Orb on a third pod seat stops Snake and Sprite (spell resolves, creature enters) and does not stop Hope-Ender Coatl.

## Verification
- Fingerprint (--olog): 50d55584d93af57ba38cb43d15e57d16 before and after (unchanged).
- Full engine suite (node tests/run.js, 4 jobs): 509/509 files passed (981 s), fastest-duel 10/10.
- every-default-sweep: bad 0 (3184 turns, 10447 questions).
- Cheap Thrills every-default sweep vs every built-in deck (64 decks, both orders, seeds 11/12/13, both seats = 768 games): bad 0 (11852 turns, 37771 questions).
- UI (--jobs 1): pay-choice, pay-choice-practice, counter-targets, priority, deck-menus, find-fastest, versus, versus-end, versus-fit, versus-step12, remote, remote-connect, remote-mobile, remote-nearby, remote-rejoin all ok; decisions.ui 83/86 (the 3 known turn-step bar failures). cancel-cast.ui (a 60 s timeout) and combat-remote.ui (1 check) failed once in the first run, which overlapped the 4-thread bracket check; both passed twice when re-run alone (19/19, 6/6).
- GitHub Tests and Launch check: success on 6aabbb9 (the head before this note).

## Mode matrix
| Card | Practice | Goldfish | Duel auto | Duel seated | Pod | Remote |
|---|---|---|---|---|---|---|
| Mystic Snake | ok (teach-ct61: empty stack, enters, nothing happens) | ok (teach-ct61: Cheap Thrills seeded games) | ok (teach-ct61 counters Wrath, not Supreme Verdict, Torpor; opponent's Counterspell on it; int-c Torpor on seat 3) | ok (teach-ct61: offered, Not now, default = autopilot; every-default sweeps bad 0) | ok (teach-ct61 next opponent + far seated seat; int-c Torpor on seat 3) | ok (teach-ct61: the counter question reaches the responder's device) |
| Spellstutter Sprite | n/a (needs an opponent's spell; Practice cast checked for Snake, same path) | n/a (same; no built-in deck plays it) | ok (teach-ct61 Faerie count; fix-350b Torpor; fam-4; int-c changelings, X on resolution) | ok (teach-ct61 offered within X only; fix-350b seated default under Torpor; fam-4) | ok (fix-350b Torpor on caster; int-c Torpor on a third seat; fam-4 seated third seat) | not tested (same counter question as Mystic Snake; no own remote check) |
