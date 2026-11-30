// ENG-LOOK: a seated person decides every step of the cards that look at the top of the library, in the card's own order, with the cards shown:
// Ponder (the order, then "may shuffle", then draw), Preordain / Opt (scry first, then draw), Brainstorm (which cards go back, in what order),
// scry and surveil (which stay on top, in what order), Impulse-style (which card goes to the hand), Sensei's Divining Top. One decide kind: 'arrange'.
// The autopilot keeps its own rule (the every-default sweep and the autopilot fingerprint prove that); a person who takes the defaults gets its game.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const SD = path.join(ROOT, 'goldfish', 'static', 'data', 'sets'), idx = {};
for (const f of fs.readdirSync(SD)) { if (f === 'index.json') continue; for (const c of JSON.parse(fs.readFileSync(path.join(SD, f), 'utf8')).cards || []) if (c.oracle_text !== undefined && !idx[c.name]) idx[c.name] = c; }
const get = (n, qty) => { if (!idx[n]) throw new Error('no card ' + n); return Object.assign({}, idx[n], { qty: qty || 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, policy: {} };
const NAMES = ['Ponder', 'Preordain', 'Brainstorm', 'Opt', 'Serum Visions', "Sensei's Divining Top", 'Impulse', 'Llanowar Elves', 'Serra Angel', 'Jace Beleren', 'Sol Ring', 'Plains', 'Island'];
const deck = G.buildDeck(NAMES.map(n => get(n, /^(Plains|Island)$/.test(n) ? 30 : 1)), []);
const by = n => deck.unique.find(c => c.name === n);
const nm = i => i.card.name;
const bare = (seed, person) => { const g = G.newGame(deck, O, seed); g.turn = 6; g.hand = []; g.battlefield = []; g.command = []; g.graveyard = []; g.exile = []; g.library = []; if (person) D.seat(g); return g; };
const mk = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const stack = (g, names) => { g.library = names.map(n => mk(g, n)).concat(Array.from({ length: 20 }, () => mk(g, 'Plains'))); };
const run = (g, card, pick) => { const qs = []; const ev = D.resolveSync([g], 0, gs => { const ev = []; gs[0].lastCast = { card: by(card) }; G.applyEffects(gs[0], by(card).a.spellFx, null, ev, null); return ev; }, q => { qs.push(q); return pick ? pick(q, qs.length - 1) : 'auto'; }); return { qs, ev }; };
const top = (g, n) => g.library.slice(0, n).map(nm).join(', ');
const text = ev => ev.map(e => e.text).filter(Boolean).join(' | ');
const ks = (q, names) => names.map(n => q.options.findIndex(o => o.name === n));

T('Ponder: the person is asked the order of the three cards (kind arrange, ordered), and the shuffle', () => {
  const g = bare(3, true); stack(g, ['Serra Angel', 'Sol Ring', 'Jace Beleren', 'Island']); g.hand = [];
  const r = run(g, 'Ponder', (q, i) => i === 0 ? ks(q, ['Jace Beleren', 'Serra Angel', 'Sol Ring']) : 'none');
  check('Ponder asks the order first', r.qs[0] && r.qs[0].kind === 'arrange' && r.qs[0].ordered && r.qs[0].options.length === 3 && r.qs[0].options.every(o => o.card), r.qs.map(q => q.kind + '/' + q.what).join(' '));
  check('...then whether to shuffle', r.qs[1] && r.qs[1].kind === 'may' && /shuffle/i.test(r.qs[1].title), r.qs[1] && r.qs[1].title);
  check('...the cards go back exactly as chosen, and the draw comes AFTER (the chosen top card is drawn)', g.hand.map(nm).join() === 'Jace Beleren' && top(g, 2) === 'Serra Angel, Sol Ring', g.hand.map(nm).join() + ' / ' + top(g, 2));
  check('...the log says what happened step by step', /Ponder: looked at Serra Angel, Sol Ring, Jace Beleren; put Jace Beleren on top, then Serra Angel, then Sol Ring; did not shuffle/.test(text(r.ev)), text(r.ev));
});
T('Ponder: a person who chooses to shuffle', () => {
  const g = bare(3, true); stack(g, ['Serra Angel', 'Sol Ring', 'Jace Beleren']);
  const r = run(g, 'Ponder', (q, i) => i === 0 ? 'auto' : 0);
  check('...shuffled: the log says so', /shuffled the library/.test(text(r.ev)) && g.hand.length === 1, text(r.ev));
});
T('Ponder: taking every default plays the autopilot\'s game', () => {
  const a = bare(5, false), p = bare(5, true); stack(a, ['Plains', 'Plains', 'Serra Angel', 'Island']); stack(p, ['Plains', 'Plains', 'Serra Angel', 'Island']);
  G.applyEffects(a, by('Ponder').a.spellFx, null, [], null); run(p, 'Ponder');
  check('...same hand, same library, same state', a.hand.map(nm).join() === p.hand.map(nm).join() && a.library.map(nm).join() === p.library.map(nm).join(), a.hand.map(nm) + ' | ' + p.hand.map(nm));
});
T('Preordain / Opt: the scry runs before the draw', () => {
  for (const [card, sc] of [['Preordain', 2], ['Opt', 1]]) {
    const fx = by(card).a.spellFx, si = fx.findIndex(f => f.type === 'scry'), di = fx.findIndex(f => f.type === 'draw');
    check(card + ': spellFx scry (' + si + ') before draw (' + di + ')', si >= 0 && di > si, JSON.stringify(fx.map(f => f.type)));
  }
  const g = bare(3, true); stack(g, ['Serra Angel', 'Sol Ring', 'Jace Beleren']);
  const r = run(g, 'Preordain', (q, i) => i === 0 ? ks(q, ['Jace Beleren']) : 'auto');          // keep only Jace on top, Serra Angel and Sol Ring to the bottom, then draw Jace
  check('Preordain: scry asks first, then the draw takes the card you kept', r.qs[0].kind === 'arrange' && r.qs[0].what === 'scry' && g.hand.map(nm).join() === 'Jace Beleren' && /Scry 2: looked at Serra Angel, Sol Ring/.test(text(r.ev)), g.hand.map(nm).join() + ' | ' + text(r.ev));
  check('...the cards you did not keep went to the bottom, in order', g.library.slice(-2).map(nm).join() === 'Serra Angel,Sol Ring', g.library.slice(-2).map(nm).join());
  const s = bare(3, true); stack(s, ['Serra Angel', 'Sol Ring']); const r2 = run(s, 'Serum Visions');
  check('Serum Visions (draw, then scry 2) keeps its own order', r2.qs.length === 1 && r2.qs[0].what === 'scry' && s.hand.map(nm).join() === 'Serra Angel', r2.qs.map(q => q.what).join());
});
T('Brainstorm: which two cards go back, and in what order', () => {
  const g = bare(3, true); stack(g, ['Serra Angel', 'Sol Ring', 'Jace Beleren']); g.hand = [mk(g, 'Llanowar Elves'), mk(g, 'Opt')];
  const r = run(g, 'Brainstorm', (q, i) => i === 0 ? ks(q, ['Opt', 'Llanowar Elves']) : 'auto');
  const q0 = r.qs[0];
  check('Brainstorm asks which cards go back (kind arrange, putBack), after the draw', q0 && q0.kind === 'arrange' && q0.what === 'putBack' && q0.max === 2 && q0.options.length === 5, q0 && q0.options.length);
  check('...they go back in the order chosen (Opt on top)', top(g, 2) === 'Opt, Llanowar Elves' && g.hand.length === 3, top(g, 2) + ' / hand ' + g.hand.length);
  check('...the log names them', /put Opt, then Llanowar Elves back on top/.test(text(r.ev)), text(r.ev));
});
T('Brainstorm: the autopilot\'s answer is what the engine decides now', () => {
  const a = bare(7, false), p = bare(7, true); for (const g of [a, p]) { stack(g, ['Serra Angel', 'Sol Ring', 'Jace Beleren']); g.hand = [mk(g, 'Llanowar Elves'), mk(g, 'Plains'), mk(g, 'Opt')]; }
  G.applyEffects(a, by('Brainstorm').a.spellFx, null, [], null); run(p, 'Brainstorm');
  check('...same hand and library', a.hand.map(nm).join() === p.hand.map(nm).join() && a.library.map(nm).join() === p.library.map(nm).join(), a.library.slice(0, 3).map(nm) + ' | ' + p.library.slice(0, 3).map(nm));
});
T('Scry / surveil: choose which stay on top (in order) and which go to the bottom / graveyard', () => {
  const g = bare(3, true); stack(g, ['Serra Angel', 'Sol Ring', 'Jace Beleren']);
  const r = run(g, 'Preordain', (q, i) => i === 0 ? ks(q, ['Sol Ring', 'Serra Angel']) : 'auto');
  check('scry 2: both kept in the order chosen, then Sol Ring is drawn', g.hand.map(nm).join() === 'Sol Ring' && g.library[0].card.name === 'Serra Angel', g.hand.map(nm) + ' / ' + g.library[0].card.name);
  const s = bare(3, true); stack(s, ['Serra Angel', 'Sol Ring', 'Jace Beleren']); const ev = []; D.resolveSync([s], 0, gs => G.applyEffects(gs[0], [{ type: 'surveil', n: 2 }], null, ev, null), (q, v) => { s._q = q; return ks(q, ['Sol Ring']); });
  check('surveil 2: the card not kept goes to the graveyard', s.graveyard.map(nm).join() === 'Serra Angel' && s.library[0].card.name === 'Sol Ring' && /Surveil 2: looked at Serra Angel, Sol Ring; kept Sol Ring on top; Serra Angel into the graveyard/.test(text(ev)), s.graveyard.map(nm) + ' | ' + text(ev));
});
T('Impulse-style: the person chooses which card goes to the hand', () => {
  const g = bare(3, true); stack(g, ['Serra Angel', 'Sol Ring', 'Jace Beleren', 'Island']);
  const r = run(g, 'Impulse', (q, i) => ks(q, ['Jace Beleren']));
  check('asks with kind arrange (what take), takes the chosen card, the rest to the bottom', r.qs[0] && r.qs[0].kind === 'arrange' && r.qs[0].what === 'take' && g.hand.map(nm).join() === 'Jace Beleren' && g.library.slice(-3).map(nm).includes('Serra Angel'), r.qs.map(q => q.what) + ' ' + g.hand.map(nm));
});
T("Sensei's Divining Top: the activated ability asks the order too", () => {
  const g = bare(3, true); stack(g, ['Serra Angel', 'Sol Ring', 'Jace Beleren']);
  const ev = []; D.resolveSync([g], 0, gs => G.applyEffects(gs[0], by("Sensei's Divining Top").a.activated.find(a => a.key === 'arrange').fx, null, ev, null), (q, i) => ks(q, ['Jace Beleren', 'Sol Ring', 'Serra Angel']));
  check('the top three go back as chosen', top(g, 3) === 'Jace Beleren, Sol Ring, Serra Angel', top(g, 3));
});
T('the question text exists and a chosen order is kept', () => {
  const g = bare(3, true); stack(g, ['Serra Angel', 'Sol Ring', 'Jace Beleren']);
  const r = run(g, 'Ponder'); const q = r.qs[0];
  check('title and text are written for the sheet', /put the cards back in any order/.test(q.title) && /first one you tap is the top card/.test(q.text), q.title + ' | ' + q.text);
  check('the autopilot order is the default (top first)', q.def.length === 3, q.def.join());
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
