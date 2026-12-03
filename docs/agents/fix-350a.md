# FIX350A: Codex review of PR #350 (v316 bundle), findings 1-4

TASK session. Branch `claude/fix-350a`, base `claude/merge-v316` @ f7ff03bc. Sibling FIX350B (other four findings) on `claude/fix-350b`.

## Fixes (goldfish/static/sim.js)
1. `destroyMany` (Terastodon): `indestructible()` and `regenerates()` checked before `leavePerm`; neither gives an Elephant.
2. `biteDamage` (Soul's Fire): player damage in a pod goes through `faceSeat(g, pm, source, { seat: 'pick' })` + `atSeat` (one player; a seated person gets the 'player' / 'face' sheet). Duel unchanged.
3. `exileOwnUntil` (Worldgorger Dragon, Glorious Protector, Mardu Siegebreaker): tokens are in the pool; a token exiled ceases to exist and gets no return bookkeeping. The autopilot's pick for the up-to variants still skips tokens (fingerprint unchanged).
4. `giveCreature` (Wrong Turn): options are every player's targetable creature; a pick not in the options is refused (it used to be accepted by `|| t` and duplicated a foreign creature). The recipient (target opponent) was already chosen in a pod by the shared `onOpp` wrapper. Autopilot default unchanged (its own least useful non-commander creature).

## Verification
tests/engine/fix-350a.test.js (37 checks; 19 failed before the fix). Gates green; every-default-sweep bad 0; fingerprint --olog 50d55584d93af57ba38cb43d15e57d16 before and after.
