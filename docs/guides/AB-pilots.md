# Pilot A/B (task GUIDE-0)

`node tools/plan-ab.js <stem> --games=2000 --duels=300`: baseline (ISF_NO_PLAN=1) vs plan, same seeds, goldfish on the draw to turn 12 (no kill = 13), Duel vs the fixed standard opponent `second-draw` (seat 0 = the deck, first player alternates). Engine at Version 322 + this branch. One standard error of a Duel win % is about 2.6 points at n=300.

| Deck | Metric | Baseline | Plan |
|---|---|---|---|
| blood-bank | goldfish median / mean kill turn | 7 / 6.63 | 7 / 6.68 |
| | % kill by T5 / T6 / T7 | 13.8 / 48.6 / 80.5 | 16.4 / 49.3 / 77.8 |
| | Duel win % (median win turn) | 78.7 (8) | **70.0** (7) |
| samut-haz-samut-ty-mamacusa | goldfish median / mean | 9 / 8.88 | 9 / 8.99 |
| | % kill by T5 / T6 / T7 | 5.5 / 10.7 / 21.2 | 4.5 / 9.8 / 21.3 |
| | Duel win % (median win turn) | 35.7 (8) | **27.7** (8) |
| captains-lockdown | goldfish median / mean | 8 / 7.78 | 8 / 7.79 |
| | % kill by T5 / T6 / T7 | 5.7 / 17.4 / 45.8 | 5.8 / 17.1 / 45.3 |
| | Duel win % (median win turn) | 72.0 (8) | 70.3 (8) |

Ablations (150 Duels, one directive at a time, tools in the session scratchpad): Blood Bank loses about 5 points from "hold Edgar until an attack matters or a wipe has passed" alone (81.3 -> 76.0), the other directives are within noise. Samut: the mulligan `need` rules cost about 3 points, each rule alone is neutral. Captain's Lockdown: a strict mulligan `need` (a Mox or dork in the opening hand) cost 7 points (74 -> 67), so it was rewritten as a `keep` extension, after which the plan is neutral.
