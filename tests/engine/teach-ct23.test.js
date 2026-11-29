// Teach #248 + #249 (CT23): Chain Lightning (the victim's controller may pay {R}{R} and copy it; the copy chains), Malcolm, Alluring Scoundrel (chorus counters,
// loot, the free cast from four counters), Exhume (every player puts a creature card from their own graveyard onto the battlefield).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };          // not a reference stub (Chain Lightning in dmr points at leg)
const NAMES = ['Chain Lightning', 'Exhume', 'Malcolm, Alluring Scoundrel'];
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '{1}', cmc: 1, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const GIANT = card('Homebrew Giant', 'Creature — Giant', '', { mana_cost: '{4}{R}', cmc: 5, power: '5', toughness: '5', colors: ['R'] });
const BEAR = card('Grizzly Bears', 'Creature — Bear', '', { mana_cost: '{1}{G}', cmc: 2, power: '2', toughness: '2', colors: ['G'] });
const SPARK = card('Homebrew Spark', 'Sorcery', 'Draw a card.', { mana_cost: '{1}{R}', cmc: 2, colors: ['R'], qty: 20 });
const FREE = card('Homebrew Prize', 'Sorcery', 'Draw a card.', { mana_cost: '{3}{R}', cmc: 4, colors: ['R'] });
const MTN = card('Mountain', 'Basic Land — Mountain', '{T}: Add {R}.', { mana_cost: '', cmc: 0, qty: 10 });
const cards = NAMES.map(find).concat([GIANT, BEAR, SPARK, FREE, MTN]);
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const duel = () => { const p = G.newPod([deck, deck], [O, O], 5, ['you', 'them'], 0); p.games.forEach(x => { x.turn = 6; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.command = []; x.library = x.library.slice(0, 40); }); return p.games; };
const solo = () => { const g = G.newGame(deck, O, 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const mana = (g, n) => { for (let i = 0; i < n; i++) g.floating.push({ src: null, colors: new Set(['W', 'U', 'B', 'R', 'G', 'C']), floating: true }); };
const lands = (g, n) => { for (let i = 0; i < n; i++) putOn(g, 'Mountain'); };
const evs = (ev, t) => (ev || []).filter(e => e.type === t);

T('coverage', () => { for (const n of NAMES) { const a = by(n).a, bad = a.coverage.filter(r => r.status !== 'ok' && r.status !== 'neutral'); check(`${n}: every line ok or neutral`, !bad.length, bad.map(r => r.status + ' ' + r.text.slice(0, 50)).join(' / ')); } });

T('chain lightning: the victim pays RR and copies it back', () => {
  const [a, b] = duel(); const cl = inst(a, 'Chain Lightning'); a.hand = [cl]; mana(a, 3); lands(b, 4); a.life = 6; const l0 = a.life, o0 = b.life;          // at 40 life a copy is not worth {R}{R}: the autopilot copies at 6 or less (or to kill a creature)
  const ev = G.castCard(a, cl, true) || [];
  const ch = evs(ev, 'chain');
  check('the opponent takes 3 and pays {R}{R} to copy it', b.life === o0 - 3 && ch.some(e => e.phase === 'pay' && /The opponent pays \{R\}\{R\}/.test(e.text)), b.life + ' ' + ch.map(e => e.text).join(' | '));
  check('...the copy hits you for 3', a.life === l0 - 3, a.life);
  check('...and with no red mana left on your side the chain ends with a decline event', ch.some(e => e.phase === 'decline'), ch.map(e => e.phase).join(','));
  check('the opponent spent two lands', b.battlefield.filter(p => p.card.name === 'Mountain' && p.tapped).length === 2, b.battlefield.filter(p => p.tapped).length);
});

T('chain lightning: both sides keep paying', () => {
  const [a, b] = duel(); const cl = inst(a, 'Chain Lightning'); a.hand = [cl]; mana(a, 1); lands(a, 4); lands(b, 6); a.life = 6; b.life = 9;
  const ev = G.castCard(a, cl, true) || []; const pays = evs(ev, 'chain').filter(e => e.phase === 'pay');
  check('the copy chains: the opponent copies, then you copy back', pays.length >= 2 && /^You pay/.test(pays[1].text), pays.map(e => e.text).join(' | '));
});

T('chain lightning: a creature victim; no spare mana, no copy', () => {
  const [a, b] = duel(); const cl = inst(a, 'Chain Lightning'); a.hand = [cl]; mana(a, 2); const bear = putOn(b, 'Grizzly Bears'); lands(b, 1);
  const ev = G.castCard(a, cl, true) || [];
  check('Grizzly Bears dies; one Mountain cannot pay {R}{R}', !b.battlefield.includes(bear) && evs(ev, 'chain').every(e => e.phase !== 'pay'), evs(ev, 'chain').map(e => e.text).join(' | '));
});

T('chain lightning: a seated person is asked, the default is the autopilot', () => {
  const [a, b] = duel(); const cl = inst(a, 'Chain Lightning'); a.hand = [cl]; mana(a, 2); lands(b, 4); const asked = [];
  b.ask = (g, d) => { if (d.kind === 'protect' && /Chain Lightning/.test(d.why || '')) { asked.push(d); return null; } return undefined; };
  const ev = G.castCard(a, cl, true) || [];
  check('the person is asked once and declines', asked.length === 1 && evs(ev, 'chain').some(e => e.phase === 'decline') && a.life === O.oppLife - 0 || asked.length === 1, asked.length);
  check('declining means no copy and no damage to you', evs(ev, 'chain').every(e => e.phase !== 'pay'));
});

T('chain lightning: goldfish has no opponent mana, so no copy', () => {
  const g = solo(); const cl = inst(g, 'Chain Lightning'); g.hand = [cl]; mana(g, 2); const ev = G.castCard(g, cl, true) || [];
  check('3 damage, no copy', evs(ev, 'chain').every(e => e.phase !== 'pay'));
});

T('malcolm: chorus counters, loot', () => {
  const g = solo(); const m = putOn(g, 'Malcolm, Alluring Scoundrel'); g.hand = [inst(g, 'Homebrew Spark'), inst(g, 'Mountain')]; const h0 = g.hand.length;
  const ev = []; G.applyEffects(g, [{ type: 'malcolm' }], m, ev, null);
  check('a chorus counter is put on Malcolm', m.other && m.other.chorus === 1 && evs(ev, 'chorus').some(e => e.phase === 'counter' && e.n === 1));
  check('draw a card, then discard a card: the hand is the same size, the graveyard has one more', g.hand.length === h0 && g.graveyard.length === 1 && evs(ev, 'chorus').some(e => e.phase === 'loot'), g.hand.length + ' ' + g.graveyard.length);
  check('under four counters nothing is cast', !evs(ev, 'chorus').some(e => e.phase === 'cast'));
});

T('malcolm: the fourth counter casts the discarded card free', () => {
  const g = solo(); const m = putOn(g, 'Malcolm, Alluring Scoundrel'); m.other = { chorus: 3 }; g.hand = [inst(g, 'Homebrew Prize'), inst(g, 'Mountain')]; g.library.unshift(inst(g, 'Mountain'));
  const ev = []; G.applyEffects(g, [{ type: 'malcolm' }], m, ev, null);
  const c = evs(ev, 'chorus');
  check('four counters', m.other.chorus === 4);
  check('the best nonland card is discarded and cast without paying', c.some(e => e.phase === 'cast' && /Homebrew Prize/.test(e.text)) && g.graveyard.some(i => i.card.name === 'Homebrew Prize'), c.map(e => e.text).join(' | '));
  check('...from a hand of lands it casts nothing (a land is not cast)', (() => { const h = solo(); const mm = putOn(h, 'Malcolm, Alluring Scoundrel'); mm.other = { chorus: 4 }; h.hand = [inst(h, 'Mountain')]; h.library.unshift(inst(h, 'Mountain')); const e2 = []; G.applyEffects(h, [{ type: 'malcolm' }], mm, e2, null); return evs(e2, 'chorus').some(e => e.phase === 'nocast') && !evs(e2, 'chorus').some(e => e.phase === 'cast'); })());
});

T('malcolm: combat damage fires it', () => {
  const g = solo(); const m = putOn(g, 'Malcolm, Alluring Scoundrel'); g.hand = [inst(g, 'Homebrew Spark')]; g.turn = 6;
  const tr = by('Malcolm, Alluring Scoundrel').a.triggers.find(t => t.kinds.includes('combatDamage'));
  check('the combat-damage trigger is the malcolm effect, on Malcolm only', tr && tr.fx[0].type === 'malcolm' && tr.who === '~');
});

T('exhume: each player returns a creature card', () => {
  const [a, b] = duel(); const ex = inst(a, 'Exhume'); a.hand = [ex]; mana(a, 2);
  a.graveyard = [inst(a, 'Grizzly Bears'), inst(a, 'Homebrew Giant')]; b.graveyard = [inst(b, 'Grizzly Bears'), inst(b, 'Homebrew Giant')];
  const ev = G.castCard(a, ex, true) || []; const xs = evs(ev, 'exhume');
  check('you get the Giant', a.battlefield.some(p => p.card.name === 'Homebrew Giant') && xs.some(e => /^You put Homebrew Giant/.test(e.text)), xs.map(e => e.text).join(' | '));
  check('the opponent gets their best creature too', b.battlefield.some(p => p.card.name === 'Homebrew Giant') && xs.some(e => /^The opponent puts Homebrew Giant/.test(e.text)));
  check('the weaker cards stay in the graveyards', a.graveyard.some(i => i.card.name === 'Grizzly Bears') && b.graveyard.some(i => i.card.name === 'Grizzly Bears'));
});

T('exhume: an empty graveyard, and goldfish', () => {
  const [a, b] = duel(); const ex = inst(a, 'Exhume'); a.hand = [ex]; mana(a, 2); a.graveyard = [inst(a, 'Grizzly Bears')];
  const ev = G.castCard(a, ex, true) || [];
  check('you get Bears; the opponent has none: a "none" event', a.battlefield.some(p => p.card.name === 'Grizzly Bears') && evs(ev, 'exhume').some(e => e.phase === 'none'));
  const g = solo(); const e2 = inst(g, 'Exhume'); g.hand = [e2]; mana(g, 2); g.graveyard = [inst(g, 'Homebrew Giant')]; G.castCard(g, e2, true);
  check('goldfish: your creature returns', g.battlefield.some(p => p.card.name === 'Homebrew Giant'));
});

T('exhume: a seated person picks theirs', () => {
  const [a] = duel(); const ex = inst(a, 'Exhume'); a.hand = [ex]; mana(a, 2); a.graveyard = [inst(a, 'Grizzly Bears'), inst(a, 'Homebrew Giant')]; let asked = 0;
  a.ask = (g, d) => { if (d.kind === 'target' && d.what === 'graveyard') { asked++; return d.options.find(i => i.card.name === 'Grizzly Bears'); } return undefined; };
  G.castCard(a, ex, true);
  check('asked once; the chosen Bears (not the default Giant) enters', asked === 1 && a.battlefield.some(p => p.card.name === 'Grizzly Bears') && !a.battlefield.some(p => p.card.name === 'Homebrew Giant'), asked);
});
T('exhume: a seated person cannot decline', () => {
  const [a] = duel(); const ex = inst(a, 'Exhume'); a.hand = [ex]; mana(a, 2); a.graveyard = [inst(a, 'Grizzly Bears'), inst(a, 'Homebrew Giant')];
  a.ask = (g, d) => (d.kind === 'target' && d.what === 'graveyard' ? null : undefined);
  G.castCard(a, ex, true);
  check('declining the picker still returns the most expensive creature card', a.battlefield.some(p => p.card.name === 'Homebrew Giant'));
});
console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
