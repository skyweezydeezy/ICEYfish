// T-146 part C, layer 6 (CR 613.1f, 613.7): abilities are granted and removed in timestamp order. An effect that removes abilities takes the printed ones and every
// grant OLDER than itself; a grant made after it still applies. Sudden Spoiling, Humility (its 1/1 base is a layer 7b record), Will Kenrith's +2.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const fx = path.join(ROOT, 'tests', 'fixtures');
const O = { turns: 14, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };

const base = JSON.parse(fs.readFileSync(path.join(fx, 'red-rum-raiders-loaded.json'), 'utf8'));
// Humility is not in the card data yet: the same record shape as any other enchantment
const HUMILITY = Object.assign({}, find('Fervor'), { id: 'humility-test', name: 'Humility', mana_cost: '{2}{W}{W}', cmc: 4, colors: ['W'], color_identity: ['W'], oracle_text: 'Creatures lose all abilities and have base power and toughness 1/1.', front_oracle: 'Creatures lose all abilities and have base power and toughness 1/1.' });
const NAMES = ['Serra Angel', 'Fervor', 'Lord of Atlantis', 'Merfolk Looter', 'Sudden Spoiling', 'Swamp', 'Will Kenrith', 'Favorable Winds'];
function table(layers) {
  const deck = G.buildDeck(base.cards.slice(0, 20).concat(NAMES.map(find), [HUMILITY]), base.tokens);
  const g = G.newGame(deck, Object.assign({}, O, { layers }), 3); g.turn = 5; g.hand = []; g.battlefield = []; g.library = g.library.slice(0, 30);
  const by = n => deck.unique.find(c => c.name === n);
  return { g, deck, by, put: n => G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []) };
}
const kws = (g, p) => ['flying', 'vigilance', 'haste', 'islandwalk'].filter(k => G.hasKw(g, p, k)).join();

T('Humility is understood: parsed as ok', () => {
  const { by } = table(true), a = by('Humility').a;
  check('statics.humility is set and the line is ok', a.statics.humility === true && a.coverage.every(r => r.status === 'ok'), JSON.stringify(a.coverage.map(r => r.status)));
});

T('Sudden Spoiling removes everything whatever the order, but a later grant still applies', () => {
  const { g, put } = table(true), an = put('Serra Angel'); put('Fervor');
  check('before: flying, vigilance and the haste from Fervor', kws(g, an) === 'flying,vigilance,haste', kws(g, an));
  G.loseKw(g, an, true); an.eotNoKw = true;              // the effect of Sudden Spoiling
  check('after Spoiling: nothing (printed keywords and the older Fervor grant are gone)', kws(g, an) === '', kws(g, an));
  G.grantKw(g, an, ['flying']);                          // "gains flying until end of turn", later
  check('a later "gains flying" applies', kws(g, an) === 'flying', kws(g, an));
  check('and nothing else comes back', !G.hasKw(g, an, 'vigilance') && !G.hasKw(g, an, 'haste'));
});

T('the same grant made BEFORE Spoiling is removed (timestamp order, 613.7)', () => {
  const { g, put } = table(true), an = put('Serra Angel');
  G.grantKw(g, an, ['haste']); check('haste until end of turn', G.hasKw(g, an, 'haste'));
  G.loseKw(g, an, true); an.eotNoKw = true;
  check('lost with everything else', kws(g, an) === '');
});

T('a static grant that enters AFTER the removal applies (Fervor after Spoiling)', () => {
  const { g, put } = table(true), an = put('Serra Angel');
  G.loseKw(g, an, true); an.eotNoKw = true;
  check('nothing yet', kws(g, an) === '');
  const f = put('Fervor');
  check('Fervor came later: haste yes, the printed flying and vigilance stay gone', kws(g, an) === 'haste' && f.ts > an.kwFx[0].ts, kws(g, an));
});

T('end of turn: the effects are gone and the printed keywords are back', () => {
  const { g, put } = table(true), an = put('Serra Angel');
  G.loseKw(g, an, true); an.eotNoKw = true; G.grantKw(g, an, ['haste']);
  const ev = []; G.endTurn(g);
  check('printed again after the cleanup step', kws(g, an) === 'flying,vigilance', kws(g, an));
});

T('Sudden Spoiling cast in a real combat (answerAttack)', () => {
  const { g, deck, by } = table(true), d = G.newGame(deck, Object.assign({}, O, { layers: true }), 4); g.opp = d; d.opp = g; d.turn = 5; d.hand = []; d.battlefield = []; g.life = 40; d.life = 20;
  const put = (x, n) => G.enterWithTriggers(x, { iid: x.nextIid++, card: by(n) }, {}, []);
  const ats = [put(g, 'Serra Angel'), put(g, 'Serra Angel'), put(g, 'Serra Angel')]; ats.forEach(a => { G.grantKw(g, a, ['trample']); a.kwFx = null; });
  for (let i = 0; i < 3; i++) put(d, 'Swamp'); d.hand.push({ iid: d.nextIid++, card: by('Sudden Spoiling') });
  d.opts.layers = true;
  const left = G.answerAttack(g, d, ats, []);
  check('the answer was cast: every attacker has no abilities and is a 0/2', ats.every(a => G.hasKw(g, a, 'flying') === false && G.powerOf(g, a) === 0 && G.toughnessOf(g, a) === 2), ats.map(a => kws(g, a) + ' ' + G.powerOf(g, a) + '/' + G.toughnessOf(g, a)).join(' | '));
  G.grantKw(g, ats[0], ['flying']);
  check('one gets "flying until end of turn" afterwards: it flies, the others do not', G.hasKw(g, ats[0], 'flying') && !G.hasKw(g, ats[1], 'flying'));
});

T('Humility: all creatures lose all abilities and are 1/1; abilities granted AFTER it still work', () => {
  const { g, put } = table(true), an = put('Serra Angel'), lord = put('Lord of Atlantis'), mf = put('Merfolk Looter');
  const before = [G.hasKw(g, mf, 'islandwalk'), G.powerOf(g, an), G.powerOf(g, mf)];
  const h = put('Humility');
  check('before: the Lord gives the Merfolk islandwalk and the Angel is 4/4', before[0] === true && before[1] === 4, before.join());
  check('Angel: no flying, no vigilance, 1/1', kws(g, an) === '' && G.powerOf(g, an) === 1 && G.toughnessOf(g, an) === 1, kws(g, an) + ' ' + G.powerOf(g, an) + '/' + G.toughnessOf(g, an));
  check('the Lord no longer gives islandwalk (its ability is gone)', !G.hasKw(g, mf, 'islandwalk') && !G.hasKw(g, lord, 'islandwalk'));
  const ec = G.chars(g, an);
  check('chars() lists Humility as a layer 6 effect with its timestamp and the creature as 1/1', ec.effects.some(e => e.layer === '6' && e.src === h && e.ts === h.ts && e.lose === true) && ec.power === 1 && ec.toughness === 1, ec.effects.map(e => e.layer + ':' + e.text).join(' | '));
  const f = put('Fervor');
  check('Fervor entering after Humility: the creatures have haste', G.hasKw(g, an, 'haste') && f.ts > h.ts);
  check('the permanent that is not a creature keeps its abilities (Fervor still works, Humility is no creature)', G.hasKw(g, mf, 'haste'));
});

T('Humility: the 1/1 base is under the +1/+1 of an anthem and a counter (7b before 7c)', () => {
  const { g, put } = table(true), an = put('Serra Angel'); put('Humility'); put('Favorable Winds');
  an.counters = 2;
  check('a Favorable Winds that loses flying gives nothing; counters still add: 1/1 + 2 counters = 3/3', G.powerOf(g, an) === 3 && G.toughnessOf(g, an) === 3, G.powerOf(g, an) + '/' + G.toughnessOf(g, an));
});

T('a creature that lost all abilities gives no anthem (613.6): the Lord under Humility, and a Lord hit by Sudden Spoiling', () => {
  const { g, put } = table(true), lord = put('Lord of Atlantis'), mf = put('Merfolk Looter');
  check('the Lord gives +1/+1 and islandwalk first', G.powerOf(g, mf) === 2 && G.hasKw(g, mf, 'islandwalk'));
  G.loseKw(g, lord, true); lord.eotNoKw = true;
  check('Spoiled Lord: its anthem is gone (and the Looter keeps its own 1/1)', G.powerOf(g, mf) === 1 && G.toughnessOf(g, mf) === 1 && !G.hasKw(g, mf, 'islandwalk'), G.powerOf(g, mf) + '/' + G.toughnessOf(g, mf));
  const t2 = table(true), l2 = t2.put('Lord of Atlantis'), m2 = t2.put('Merfolk Looter'); t2.put('Humility');
  check('under Humility the Looter is a plain 1/1, not 2/2', G.powerOf(t2.g, m2) === 1 && G.toughnessOf(t2.g, m2) === 1, G.powerOf(t2.g, m2) + '/' + G.toughnessOf(t2.g, m2));
});

T('Humility from the other player\'s side reaches this table too', () => {
  const a = table(true), b = table(true); a.g.opp = b.g; b.g.opp = a.g; a.g.match = b.g.match = { winner: null, ts: 0 };
  const an = a.put('Serra Angel'); const before = a.g.battlefield.length;
  check('flying before', G.hasKw(a.g, an, 'flying') && G.powerOf(a.g, an) === 4);
  const h = b.put('Humility');
  check('the Angel loses flying and is 1/1', !G.hasKw(a.g, an, 'flying') && G.powerOf(a.g, an) === 1, G.powerOf(a.g, an));
  G.removePerm(b.g, h);
  check('Humility leaves: the Angel is a 4/4 flier again', G.hasKw(a.g, an, 'flying') && G.powerOf(a.g, an) === 4);
});

T('layers off: Humility changes nothing (v246 behaviour)', () => {
  const { g, put } = table(false), an = put('Serra Angel'); put('Humility');
  check('flying stays, 4/4', G.hasKw(g, an, 'flying') && G.powerOf(g, an) === 4);
});

T('Will Kenrith +2: base 0/3 and loses all abilities until your next turn; a grant after it applies', () => {
  const { g, put } = table(true), an = put('Serra Angel');
  an.baseTimed = { by: g, p: 0, t: 3, ts: G.nextTs(g) };
  check('no abilities', kws(g, an) === '');
  G.grantKw(g, an, ['haste']);
  check('haste granted after: yes; flying: no', G.hasKw(g, an, 'haste') && !G.hasKw(g, an, 'flying'));
});

T('the dual run: with no removal effect on the board hasKw is exactly the old walk', () => {
  let n = 0, bad = 0;
  for (const nm of ['frodo', 'zul-ashur', 'second-breakfast', 'zimone', 'death-tax', 'veyran']) {
    const r = JSON.parse(fs.readFileSync(path.join(fx, nm + '-loaded.json'), 'utf8')), d = G.buildDeck(r.cards, r.tokens);
    for (let s = 0; s < 4; s++) {
      const g = G.simulate(d, O, 70 + s), g2 = G.simulate(d, Object.assign({}, O, { layers: false }), 70 + s);
      for (const p of g.battlefield) for (const k of ['flying', 'haste', 'trample', 'vigilance', 'lifelink', 'deathtouch', 'first strike', 'menace', 'reach', 'hexproof', 'indestructible']) { n++; if (G.hasKw(g, p, k) !== G.hasKw(Object.assign({}, g, { opts: Object.assign({}, g.opts, { layers: false }) }), p, k)) bad++; }
    }
  }
  check('layers on equals layers off on ' + n + ' reads', n > 500 && bad === 0, bad + ' differ');
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
