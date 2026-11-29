// Mystic Sanctuary (owner-reported, MAIN 4): "enters tapped unless you control three or more other Islands" (a general tapCond: N or more other <land type>)
// and "When this land enters untapped, you may put target instant or sorcery card from your graveyard on top of your library" (only if it entered untapped, CR 603.6a).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mystic Sanctuary', 'Island', 'Tropical Island', 'Urborg, Tomb of Yawgmoth', "Witch's Cottage", 'Dwarven Mine', 'Starting Town', 'Lightning Bolt', 'Counterspell', 'Swamp', 'Mountain', 'Serra Angel', 'Turbulent Wilderness', 'Temple of the Dragon Queen'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, o) => { const p = G.enterWithTriggers(g, inst(g, n), o || {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const play = (g, name, ev) => { const i = inst(g, name); const p = G.enterWithTriggers(g, i, {}, ev || []); G.flushLeaves(g, ev || []); return p; };

T('the lines read ok because they are built', () => {
  const c = by('Mystic Sanctuary'); check('both lines ok, tapCond is "three or more other Islands"', c.a.coverage.every(r => r.status === 'ok') && c.a.tapCond && c.a.tapCond.kind === 'otherType' && c.a.tapCond.min === 3 && c.a.tapCond.type === 'Island', JSON.stringify(c.a.tapCond));
  check('the trigger waits for an untapped entry', c.a.triggers.some(t => t.untappedOnly));
  const st = by('Starting Town'); check('Starting Town and the Turbulent lands are built too: ok', st.a.coverage.every(r => r.status === 'ok') && by('Turbulent Wilderness').a.coverage.every(r => r.status === 'ok'), JSON.stringify(st.a.coverage.map(r => r.status)));
  check('Temple of the Dragon Queen (reveal a Dragon or control one) is built since T-145 CT37: its condition line reads ok', by('Temple of the Dragon Queen').a.coverage.some(r => /enters tapped unless/i.test(r.text) && r.status === 'ok'));
});

T('no other Islands: enters tapped, no mana, no trigger', () => {
  const g = bare(); g.graveyard.push(inst(g, 'Lightning Bolt')); const top0 = g.library[0], ev = [];
  const p = play(g, 'Mystic Sanctuary', ev);
  check('it entered tapped and makes no mana', p.tapped === true && !G.allUnits(g).some(u => u.src === p));
  check('the graveyard card did not go on top (the trigger did not fire)', g.library[0] === top0 && g.graveyard.some(i => i.card.name === 'Lightning Bolt'));
});
T('two other Islands: still tapped', () => {
  const g = bare(); for (let i = 0; i < 2; i++) putOn(g, 'Island'); const p = play(g, 'Mystic Sanctuary');
  check('tapped with only two other Islands', p.tapped === true);
});
T('three other Islands: enters untapped, taps for {U}, and the trigger puts an instant or sorcery on top', () => {
  const g = bare(); for (let i = 0; i < 3; i++) putOn(g, 'Island'); g.graveyard.push(inst(g, 'Lightning Bolt'), inst(g, 'Serra Angel'));
  const bolt = g.graveyard[0], ev = []; const p = play(g, 'Mystic Sanctuary', ev);
  check('untapped, and it makes {U}', p.tapped === false && G.allUnits(g).some(u => u.src === p && u.colors.has('U')));
  check('Lightning Bolt (the instant, not the Angel) is on top of the library', g.library[0] === bolt && !g.graveyard.includes(bolt), g.library[0] && g.library[0].card.name);
});
T('a person is offered the instant or sorcery cards only', () => {
  const g = bare(); for (let i = 0; i < 3; i++) putOn(g, 'Island'); g.graveyard.push(inst(g, 'Lightning Bolt'), inst(g, 'Serra Angel'), inst(g, 'Counterspell'));
  let opts = null; const qs = seated(g, d => { opts = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Counterspell'); }, () => play(g, 'Mystic Sanctuary'));
  check('Bolt and Counterspell offered, not the Angel; the chosen Counterspell goes on top', opts && opts.length === 2 && !opts.includes('Serra Angel') && g.library[0].card.name === 'Counterspell', JSON.stringify(opts));
});
T('lands that are Islands count (Tropical Island), and other basic land types are generalised (Dwarven Mine, Witch\'s Cottage)', () => {
  const g = bare(); putOn(g, 'Island'); putOn(g, 'Tropical Island'); putOn(g, 'Island'); const p = play(g, 'Mystic Sanctuary');
  check('Island + Tropical Island + Island = three other Islands: untapped', p.tapped === false);
  const h = bare(); for (let i = 0; i < 3; i++) putOn(h, 'Mountain'); const dm = play(h, 'Dwarven Mine');
  check('Dwarven Mine with three Mountains: untapped', dm.tapped === false);
  const h2 = bare(); for (let i = 0; i < 2; i++) putOn(h2, 'Mountain'); check('Dwarven Mine with two Mountains: tapped', play(h2, 'Dwarven Mine').tapped === true);
  const w = bare(); for (let i = 0; i < 3; i++) putOn(w, 'Swamp'); check('Witch\'s Cottage with three Swamps: untapped', play(w, 'Witch\'s Cottage').tapped === false);
});
T('types granted by other permanents count (Urborg makes every land a Swamp)', () => {
  const g = bare(); putOn(g, 'Urborg, Tomb of Yawgmoth'); putOn(g, 'Mountain'); putOn(g, 'Mountain'); const p = play(g, "Witch's Cottage");
  check('Urborg, Tomb of Yawgmoth plus two Mountains: three other Swamps, untapped', p.tapped === false);
  const h = bare(); putOn(h, 'Mountain'); putOn(h, 'Mountain'); putOn(h, 'Mountain'); check('without Urborg the Mountains are not Swamps: tapped', play(h, "Witch's Cottage").tapped === true);
});
T('Starting Town: untapped on your first three turns, tapped after; Turbulent Wilderness: untapped only against eight or more lands', () => {
  const g = bare(); g.turn = 3; check('turn 3: untapped', play(g, 'Starting Town').tapped === false);
  const h = bare(); h.turn = 4; check('turn 4: tapped', play(h, 'Starting Town').tapped === true);
  const [a, b] = (() => { const x = bare(3), y = bare(4); G.linkMatch(x, y); return [x, y]; })();
  check('their seven lands: tapped', (() => { for (let i = 0; i < 7; i++) putOn(b, 'Mountain'); return play(a, 'Turbulent Wilderness').tapped === true; })());
  const [c, d] = (() => { const x = bare(3), y = bare(4); G.linkMatch(x, y); return [x, y]; })();
  check('their eight lands: untapped', (() => { for (let i = 0; i < 8; i++) putOn(d, 'Mountain'); return play(c, 'Turbulent Wilderness').tapped === false; })());
});
T('the "when it enters untapped" trigger of the other cards: not when it entered tapped', () => {
  const g = bare(); const n0 = g.battlefield.length; const dm = play(g, 'Dwarven Mine'); const tok = g.battlefield.filter(q => q.token).length;
  check('Dwarven Mine tapped: no Dwarf token', dm.tapped === true && tok === 0, tok);
  const h = bare(); for (let i = 0; i < 3; i++) putOn(h, 'Mountain'); play(h, 'Dwarven Mine'); check('Dwarven Mine untapped: a Dwarf token', h.battlefield.filter(q => q.token).length >= 1, h.battlefield.filter(q => q.token).length);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
