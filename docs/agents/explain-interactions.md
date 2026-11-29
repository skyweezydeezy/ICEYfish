# Explain interactions (T-151 candidate) — engine events + table cues

Branch `claude/explain-interactions`, from Version 266. Owner principle: every step of a kill or key interaction is an event the log shows AND a cue on the table.

New engine event `type: 'explain'` (like `consult`), with `phase`:
- `pwEnter`: "Vraska, Betrayal's Sting enters with 6 loyalty, doubled to 12 by Doubling Season" (from `enterWithTriggers`, reading the real `counterMult` / Vorinclex halving; `byIids` = the doubler permanents).
- `pwCost`: "Vraska, Betrayal's Sting −9: loyalty 12 → 3" (+ "(+1 doubled by Doubling Season)" for a doubled plus cost). Added just before the existing `pw` event.
- `prolif`: ONE grouped event, spliced in before the individual counter events: "Atraxa, Praetors' Voice proliferates at the beginning of your end step: Second Draw poison 9 → 10; Vraska loyalty 3 → 5 (the +1 doubled by Doubling Season)". `items` lists each change.
- `poison` (`grouped: true` inside a proliferate): "Second Draw: 9 → 10 poison (proliferate)". `poisonSet`: "Vraska sets Second Draw to 9 poison; one more poison counter loses the game". `poisonLoss`: "Second Draw loses: 10 poison counters (the last from Atraxa's proliferate)", emitted before "is out of the game" and the kill.
- Existing event texts are unchanged. The two poison/proliferate notes that say the same now carry `explained: true`; `decide.summary` and Practice's log skip a poison note with that flag (the "Proliferate: one more of each counter on …" note is kept: tests read it).
- `match.cause = { kind, victim, killer, short, text }` for every ending (life, commander, poison, decked/empty, thassa, effect, combo); `match.out[i].cause` per eliminated player. versus.js shows `short` as a chip next to the result (detail behind ⓘ, a `<details>`), and on the loser's plate.

Table cues: `card-effects.js` `explainCues` (same gating as the Consultation reveal: reduced motion, hidden tab, `ctx.skip`, `ctx.short`, speed slider). Glow `.fx-src`, tick `.fx-tick`, loser `.fx-lose`. Plates carry `data-pid`.

Tests: `tests/engine/explain-interactions.test.js` (owner scenario fixture), `tests/ui/explain-cues.ui.js` (desktop, phone portrait/landscape, reduced motion, fast-forward). Screenshots in `docs/mockups/explain-interactions/` are of a synthetic table fixture, not a live Duel.

Finding for MAIN: with Doubling Season on the table the engine doubles the proliferate loyalty counter too (3 → 5). That is correct under the rules (counters put on a permanent you control); the log now says so.
