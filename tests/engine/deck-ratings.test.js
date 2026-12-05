// Mini games (games.js): the deck ratings that order the Ladder and seed the Tournament. tools/rate-decks.js plays every built-in deck against every
// other in the Commander Duel and fits a Bradley-Terry model; this checks the fit on known results, that decks/ratings.json rates every built-in deck,
// and that its pair results agree with its ratings. The Ladder's rung choice and the Tournament's seeding (games.js) are pure functions, checked by the
// UI test (tests/ui/mini-games.ui.js).
const fs = require('fs'), path = require('path');
const { makeCheck } = require('../lib/builtin-decks-load.js');
const { check, finish } = makeCheck();
const { fit } = require('../../tools/rate-decks.js');
const DECKS = path.join(__dirname, '..', '..', 'goldfish', 'static', 'decks');

// the fit on made-up results: a beats b 75%, b beats c 75%; the order is a > b > c, equal decks get equal ratings, a perfect record stays finite
{
  const r = fit(['a', 'b', 'c'], { 'a|b': [30, 10, 0], 'b|c': [30, 10, 0], 'a|c': [36, 4, 0] }), by = Object.fromEntries(r.map(x => [x.stem, x.elo]));
  check('fit: a > b > c from their head-to-head results', by.a > by.b && by.b > by.c, JSON.stringify(by));
  check('fit: the average is 1500 (geometric mean of the strengths)', Math.abs((by.a + by.b + by.c) / 3 - 1500) <= 1, JSON.stringify(by));
  check('fit: a 75% matchup is about 190 points (Elo: 400·log10(3))', Math.abs((by.a - by.b) - 191) < 40, by.a - by.b);
  const e = fit(['x', 'y'], { 'x|y': [10, 10, 4] });
  check('fit: equal records give equal ratings, no-winner games count half each', e[0].elo === e[1].elo && e[0].draws === 4, JSON.stringify(e));
  const p = fit(['w', 'z'], { 'w|z': [16, 0, 0] });
  check('fit: a deck that never loses still gets a finite rating (the prior)', p.every(x => Number.isFinite(x.elo)) && p[0].elo > p[1].elo, JSON.stringify(p));
}
// the stored ratings: every built-in deck is rated, ranks run 1..n by rating, and the results behind them are there
{
  const index = JSON.parse(fs.readFileSync(path.join(DECKS, 'index.json'), 'utf8')), R = JSON.parse(fs.readFileSync(path.join(DECKS, 'ratings.json'), 'utf8'));
  const P = JSON.parse(fs.readFileSync(path.join(DECKS, 'ratings-pairs.json'), 'utf8'));
  const missing = index.decks.filter(d => !R.decks[d.file]).map(d => d.file);
  check('ratings.json rates every built-in deck (a new deck: node tools/rate-decks.js --only=<its stem>)', !missing.length, missing.join(', '));
  const list = Object.entries(R.decks).sort((a, b) => a[1].rank - b[1].rank);
  check('ranks run 1..n in rating order', list.every(([, v], i) => v.rank === i + 1 && (i === 0 || list[i - 1][1].rating >= v.rating)));
  const refit = fit(list.map(([f]) => f.replace(/\.txt$/, '')), P.pairs), off = refit.filter(x => Math.abs(x.elo - R.decks[x.stem + '.txt'].rating) > 1);
  check('the ratings are the fit of the stored pair results (nothing edited by hand)', !off.length, off.slice(0, 3).map(x => x.stem + ' ' + x.elo).join(', '));
  check('each rated deck has played games', list.every(([, v]) => v.games > 0 && v.wins + v.losses + v.draws === v.games));
}
finish();
