// FAM-4 (families 8, 17, 20: copy, control change, stack interaction). One scene per rule group; every check can fail.
// Groups: commander-storm copies; respond-copy ("copy target instant or sorcery spell", Narset's Reversal returns the original).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Lightning Bolt', 'Reverberate', "Narset's Reversal", 'Flare of Duplication', 'Reiterate', 'Skull Storm', 'Fury Storm', 'Sol Ring', 'Grizzly Bears', 'Serra Angel', 'Llanowar Elves'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, sick) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = !!sick; p.tapped = false; p.enteredTurn = sick ? g.turn : 1; return p; };
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Mountain'); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const oppLife = g => g.opp ? g.opp.life : g.opts.oppLife - g.damage;
const notes = ev => (ev || []).filter(e => e.type === 'note').map(e => e.text).join(' / ');

T('commander storm: a copy for each commander cast', () => {
  for (const [n, k] of [['Skull Storm', 0], ['Skull Storm', 2], ['Fury Storm', 2]]) {
    const g = bare(); lands(g, 8, 'Swamp'); lands(g, 4, 'Mountain'); putOn(g, 'Serra Angel'); g.cmdrCasts = k ? { 1: k } : {};
    const sp = inst(g, n); g.hand.push(sp); const ev = G.castCard(g, sp) || [];
    const t = notes(ev);
    check(`${n} with ${k} commander casts: ${k ? k + ' copies' : 'no copies'}`, k ? new RegExp(k + ' copies').test(t) : /no copies/.test(t), t.slice(0, 160));
  }
});

T('respond-copy: Reverberate / Flare / Reiterate copy your own Bolt', () => {
  for (const n of ['Reverberate', 'Flare of Duplication', 'Reiterate']) {
    const g = bare(); lands(g, 8); const life0 = oppLife(g); const bolt = inst(g, 'Lightning Bolt'), rv = inst(g, n); g.hand.push(bolt, rv);
    G.castCard(g, bolt);
    check(`${n}: Bolt and its copy both hit (6 damage)`, life0 - oppLife(g) === 6 && g.graveyard.concat(g.hand).some(i => i.iid === rv.iid), 'life ' + life0 + '->' + oppLife(g));
  }
  const g = bare(); lands(g, 4); lands(g, 4, 'Island'); const life0 = oppLife(g); const bolt = inst(g, 'Lightning Bolt'), nr = inst(g, "Narset's Reversal"); g.hand.push(bolt, nr);
  G.castCard(g, bolt);
  check("Narset's Reversal: the copy hits once (3) and the original Bolt is back in hand", life0 - oppLife(g) === 3 && g.hand.some(i => i.iid === bolt.iid) && !g.graveyard.some(i => i.iid === bolt.iid), 'life ' + life0 + '->' + oppLife(g) + ' hand ' + g.hand.map(i => i.card.name));
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
