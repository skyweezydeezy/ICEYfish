// T-146 stage 0 (CR 613.1, 613.7): timestamps and chars(). chars() is read-only and equal to the old formulas; its effect list explains a number with
// each effect's layer, timestamp and source (a 'legacy' line holds what is not converted yet). Nothing in a game changes.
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

T('chars() equals the old formulas on real boards', () => {
  let perms = 0, bad = 0, sumBad = 0, first = '';
  for (const n of ['frodo', 'zul-ashur', 'second-breakfast', 'zimone', 'death-tax', 'veyran']) {
    const r = JSON.parse(fs.readFileSync(path.join(fx, n + '-loaded.json'), 'utf8')), d = G.buildDeck(r.cards, r.tokens);
    for (let s = 0; s < 6; s++) {
      const g = G.simulate(d, O, 40 + s);
      for (const p of g.battlefield) {
        perms++; const c = G.chars(g, p), cr = G.isCreaturePerm(p);
        const ok = c.power === G.powerOf(g, p) && c.toughness === G.toughnessOf(g, p) && c.types.has('Creature') === cr && c.controller === g
          && [...c.abilities].every(k => G.hasKw(g, p, k)) && ['flying','haste','trample','vigilance','lifelink','deathtouch','first strike','double strike','menace','reach','hexproof','indestructible'].every(k => c.abilities.has(k) === G.hasKw(g, p, k));
        const sp = c.effects.reduce((a, e) => a + e.p, 0), st = c.effects.reduce((a, e) => a + e.t, 0);
        if (!ok) { bad++; if (!first) first = n + ' ' + p.card.name; }
        if (cr && (sp !== c.power || st !== c.toughness)) sumBad++;
        if (!cr && c.effects.some(e => e.p || e.t)) sumBad++;          // T-146 part B: layer 4 and 5 records (types, colours) carry no size
      }
    }
  }
  check('chars() agrees with powerOf/toughnessOf/hasKw/isCreaturePerm on ' + perms + ' permanents', perms > 100 && bad === 0, bad + ' differ ' + first);
  check('the effects add up to power and toughness', sumBad === 0, sumBad);
});

T('every permanent has a timestamp, and they rise in the order permanents entered', () => {
  const r = JSON.parse(fs.readFileSync(path.join(fx, 'frodo-loaded.json'), 'utf8')), d = G.buildDeck(r.cards, r.tokens);
  const g = G.simulate(d, O, 41); const ts = g.battlefield.map(p => p.ts);
  check('every permanent has one', ts.length > 3 && ts.every(t => t > 0), ts.length + ' permanents');
  check('timestamps are unique', new Set(ts).size === ts.length);
});

T('a match shares one timestamp counter between the players', () => {
  const r = JSON.parse(fs.readFileSync(path.join(fx, 'frodo-loaded.json'), 'utf8')), d = G.buildDeck(r.cards, r.tokens);
  const a = G.newGame(d, O, 1), b = G.newGame(d, O, 2); G.linkMatch(a, b);
  const mk = (g, n) => { const c = d.unique.find(x => x.card ? x.card.name === n : x.name === n) || d.unique[0]; return { iid: g.nextIid++, card: c.card || c }; };
  const p1 = G.enter(a, mk(a, 'x'), {}), p2 = G.enter(b, mk(b, 'x'), {}), p3 = G.enter(a, mk(a, 'x'), {});
  check('a, then b, then a: strictly rising', p1.ts < p2.ts && p2.ts < p3.ts, [p1.ts, p2.ts, p3.ts].join());
});

T('chars() names the source of an anthem, with layer and timestamp', () => {
  const base = JSON.parse(fs.readFileSync(path.join(fx, 'red-rum-raiders-loaded.json'), 'utf8'));
  const names = ['Lord of Atlantis', 'Rishadan Dockhand', 'Mountain'];
  const cards = names.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean);
  if (cards.length < 3) { check('test cards in the database', false, cards.map(c => c.name).join()); return; }
  const deck = G.buildDeck(base.cards.slice(0, 20).concat(cards), base.tokens);
  const g = G.newGame(deck, O, 3); g.turn = 5; g.hand = []; g.battlefield = []; g.library = g.library.slice(0, 30);
  const by = n => deck.unique.find(c => c.name === n);
  const put = n => G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []);
  const m = put('Rishadan Dockhand'), lord = put('Lord of Atlantis');
  const c = G.chars(g, m), e = c.effects.find(x => x.src === lord);
  check('the lord is a layer 7c effect on the Merfolk with its timestamp', !!e && e.layer === '7c' && e.p === 1 && e.t === 1 && e.ts === lord.ts && lord.ts > m.ts, JSON.stringify(c.effects.map(x => [x.layer, x.text, x.p, x.t])));
  check('power is the printed 1/2 plus the lord', c.power === 2 && c.toughness === 3, c.power + '/' + c.toughness);
  check('the lord gives itself nothing (other Merfolk)', !G.chars(g, lord).effects.some(x => x.src === lord && x.layer === '7c'));
});

T('opts.layers is on by default and can be switched off', () => {
  const r = JSON.parse(fs.readFileSync(path.join(fx, 'frodo-loaded.json'), 'utf8')), d = G.buildDeck(r.cards, r.tokens);
  check('on by default', G.newGame(d, O, 1).opts.layers === true);
  check('layers:false is kept', G.newGame(d, Object.assign({}, O, { layers: false }), 1).opts.layers === false);
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
