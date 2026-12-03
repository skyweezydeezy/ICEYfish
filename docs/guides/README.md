# Play guides and plans

The owner's instruction: *"update ai logic to play decks according to strategies introduced in play guides that ship with the decks."*

Every built-in deck has a **play guide** (a Google Doc in the owner's Drive, "<Deck> [B#] (<Commander>) — Play Guide"). This folder holds

- `<stem>.md` — the guide's text exported from Drive, with the Doc id and `modifiedTime` at the top (`stem` = the deck file in `goldfish/static/decks/<stem>.txt`). Never edit these by hand to change the strategy: edit the Doc in Drive, re-export, then re-read the plan. `EXPORT.md` lists decks without a guide and guides without a deck.
- this how-to.

A guide's actionable part is written once more as data, a **plan**: `goldfish/static/data/plans/<stem>.json`, one file per deck (so sessions working on different decks never touch the same file). The autopilot reads the plan; there is no deck name anywhere in `sim.js`.

## Where a plan is read

A plan rides in the seat's policy as `policy.plan` (the Policy lab's per-seat choices already reach every mode), so one mechanism covers

| Mode | How the plan arrives |
|---|---|
| Practice, Simulate, Odds | `app.js` `opts()` → `policy: withPlan(currentPolicy(), loadedBuiltin())`, only while the loaded deck is an unchanged built-in |
| Duel, Pod, Play a friend | `versus.js` / `remote.js` seat policies (`A.seatPolicy()`; an opponent built-in gets its own `A.withPlan(b.policy, b)`) — each seat plays its own deck's plan |
| Node tools and tests | `tools/lib/fastest.js` `loadDecks()` adds the plan to the deck's policy (`ISF_NO_PLAN=1` leaves it out: the A/B baseline) |

The app fetches `data/plans/<stem>.json` with the deck (404 = no plan = plays as before). It is not saved into the user's lab choices. A person's seat uses the same cast/mulligan code as the autopilot, so their DEFAULT follows the plan too. **A value the person or the Policy lab sets for a knob wins over the plan's `policy` block.**

## The file

```json
{
 "deck": "blood-bank",
 "guide": "docs/guides/blood-bank.md",
 "guideModified": "2026-11-28T11:24:15.938Z",
 "policy":   { "comboChase": "eager" },
 "mulligan": { "need": [ ... ], "keep": [ ... ] },
 "rules":    [ { "do": "hold", ... }, { "do": "prefer", ... }, { "do": "tutor", ... } ]
}
```

Every directive may carry `"why"`: the guide sentence it comes from (quote it; this is how the owner audits a plan). Cards are named exactly as in the guide (`[[Name]]`), i.e. as in the deck list. `node tests/run.js guide-plans` checks every plan file against its deck: unknown card, knob, directive or condition fails.

### `policy`
Any key of `DEFAULT_POLICY` in `goldfish/static/sim.js` (`commanderTiming`, `comboChase`, `holdCounters`, `tutorFocus`, `keepLands`, `mullTo`, `wipeMargin`, `pumpTiming`, `instantTiming`, `xMin`, ...). The Policy lab's list (`CHOICES` in `sim.js`) says what each value means.

### `rules`

| `do` | fields | meaning |
|---|---|---|
| `hold` | `cards` (or `"commander": true`), `until`, `while`, `turns` | the card is **not cast** by the autopilot while it is in `turns` [lo, hi], `while` holds (default: always) and `until` does not (default: never). Use it for "hold X until …", "never cast X before …", "lead with the payoff, not the hub" (hold the hub until a payoff is in play). Always give a way out (`until` or `turns`) unless the card must never be cast. |
| `prefer` | `cards` (or `commander`), `bonus` (default 40), `turns`, `when` | adds `bonus` to the card's cast score while `turns` and `when` hold. Negative = behind everything else. Scale: `castMv` is 0-8, ramp scores about 100, commander bonus 50-150, a combo piece that completes a line 1000. +40 nudges between close spells, +100..+300 beats most things, +1000 is absolute. Check by looking at what actually gets cast (below). |
| `tutor` | `order` [cards, best first], `turns`, `when` | searches score the listed cards 400, 390, 380... (not if the card is already in hand or on the table). A card that completes a combo line still wins. |

### `mulligan`
- `need`: `[{ "any": [names], "min": 1 }]` — a hand with fewer than `min` of those cards is sent back (all `need` rules must hold; at the last allowed mulligan the hand is kept anyway). **A restriction: it costs cards, so use it only when the guide says to ship hands without something.** It measurably hurt in the pilots when it was too strict (see the A/B table in the report).
- `keep`: `[{ "cards": [names], "min": 2, "lands": [lo, hi] }]` — also keeps a hand with at least `min` of those cards and a land count in range, even when the land test would send it back ("keep 1 land plus a Mox and a dork").

### Conditions (`until`, `while`, `when`; all keys of one condition must hold)

`turn [lo, hi]` (the seat's own turn number; `null` = open) · `inPlay` / `inHand` / `inYard` [names, all of them] · `notInPlay` / `notInHand` [names, none of them] · `anyInPlay` / `anyInHand` [names, at least one] · `wipeSeen` (a sweeper has resolved on the table) · `attackReady n` (power of your untapped, not-summoning-sick creatures is at least n) · `oppCreatures n` · `hasOpp` (a real opponent; false in goldfish) · `life [lo, hi]` · `lands n` · `mana n` · `comboReady` (hand + table + command zone fill a whole combo line of the deck) · `not {cond}` · `any [cond, cond]`.

## How to write a plan (one deck, about 20 minutes)

1. Read `docs/guides/<stem>.md`. Underline the sentences that tell the pilot **what to do or not do and when**: turn windows ("Turns 1-3: cheap Vampires"), holds ("Hold Edgar until…"), orderings ("Lead with the payoff, not the hub"), mulligan advice, tutor targets, "never cast X". Skip descriptions of what the deck is, combo lists, bracket talk.
2. Write `goldfish/static/data/plans/<stem>.json`. One directive per sentence, with `why`. Prefer `prefer` + `hold` + `policy`; use `mulligan.need` only when the guide really says to ship a hand.
3. `node tests/run.js guide-plans` (validates names/keys), then `node tools/plan-ab.js <stem> --games=2000 --duels=200` (baseline vs plan: goldfish kill turns and Duel win % against the fixed opponent, same seeds; ~3 minutes). Noise: with 200 duels one standard error is about 3 points, so only a drop of 6+ points means something; run 400+ to be sure.
4. The owner's instruction is to follow the guide. **If a directive measurably makes the deck worse, keep it and flag it** in your report with the numbers (baseline vs plan) so MAIN can put it to the owner. Do not silently drop guide advice.
5. Directives you could not express (the engine has no hook, e.g. "bank mana instead of spending it"): write them in the plan as `"gaps": ["…"]` (free text list at the top level; ignored by the engine) and in your report.
6. Check what the plan does in a real game: `node -e` with `tools/lib/fastest.js` (`loadDecks([stem])`, `G.playDuel`) and read the log, or use the Practice tab; a `prefer` that does nothing usually has too small a bonus.
7. Do **not** regenerate `decks/fastest.json` in full. If `node tests/run.js fastest-duel` says your deck's stored win no longer replays, re-run only that deck: `node tools/fastest-kill.js --only=<stem>`. Do not edit `index.json`, `sw.js` or `sim.js`; tell MAIN if you need an engine hook.

## Checking a plan against the engine by hand

```
node tools/plan-ab.js blood-bank --games=2000 --duels=200      # A/B table
ISF_NO_PLAN=1 node tools/fastest-kill.js --only=blood-bank     # the deck as before
```
