// T-150: Demonic Consultation plays out step by step: the named card, every exiled or revealed card in order, the find (engine events 'consult').
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Port Razer', 'Mana Tithe', 'Demonic Consultation', 'Basalt Monolith', 'Kinnan, Bonder Prodigy', 'Rings of Brighthearth', 'Serra Angel', 'Shivan Dragon', 'Llanowar Elves', 'Wurmcoil Engine', 'Sol Ring', 'Plains', 'Mountain', 'Island', 'Swamp', 'Forest', 'Lightning Bolt', 'Brainstorm', 'Murder'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const lands = (g, n, name) => { const o = []; for (let i = 0; i < n; i++) o.push(putOn(g, name || 'Mountain')); return o; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const match2 = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return [g, b]; };
const kill = (g, q) => { const ev = []; G.leavePerm(g, q, ev); G.flushLeaves(g, ev); return ev; };
const label = (n, re) => { const c = by(n); const r = c.a.coverage.concat(c.a.backCard ? c.a.backCard.a.coverage : []).find(x => re.test(x.text)); return r; };

const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const setLib = (g, names) => { g.library = names.map(n => inst(g, n)); };
const cast = (g, n) => { const c = inst(g, n); g.hand.push(c); return G.castCard(g, c); };
const JUNK = ['Mountain', 'Mountain', 'Mountain', 'Mountain', 'Mountain', 'Mountain'];
const named = (g, name, lib) => { lands(g, 1, 'Swamp'); setLib(g, lib); let ev = []; seated(g, d => (d.kind === 'mode' ? d.options.find(o => o.mode === name) : undefined), () => { ev = cast(g, 'Demonic Consultation') || []; }); return ev.filter(e => e.type === 'consult'); };

T('Demonic Consultation: naming first, then the top six, then each card until the named one, then the find', () => {
  const g = bare(); const lib = JUNK.concat(['Island', 'Sol Ring', 'Plains', 'Swamp']);
  const cs = named(g, 'Plains', lib);
  const ph = cs.map(e => e.phase);
  check('order: name, six exile, two reveals, find', ph.join() === ['name', ...Array(6).fill('exile'), 'reveal', 'reveal', 'find'].join(), ph.join());
  check('the naming says which card', cs[0].text === 'Demonic Consultation names Plains' && cs[0].name === 'Plains', cs[0].text);
  check('the cards are listed in library order with their wording', cs.slice(1, 7).every(e => e.text === 'exiles Mountain') && cs[7].text === 'reveals Island, exiled' && cs[8].text === 'reveals Sol Ring, exiled', cs.map(e => e.text).join(' | '));
  check('the find: the named card goes into hand', cs[9].phase === 'find' && cs[9].inst.card.name === 'Plains' && /finds it and puts it into hand/.test(cs[9].text) && g.hand.some(i => i.iid === cs[9].inst.iid), cs[9].text);
  check('exile count: 8 cards exiled, one left in the library', g.exile.length === 8 && g.library.length === 1, `${g.exile.length} ${g.library.length}`);
  check('the cards are numbered 1..n', cs.slice(1).every((e, k) => e.n === k + 1), cs.slice(1).map(e => e.n).join());
});

T('Demonic Consultation: the named card is not in the library', () => {
  const g = bare(); const cs = named(g, '', JUNK.concat(['Island', 'Sol Ring', 'Plains']));
  const ph = cs.map(e => e.phase);
  check('name, six exile, three reveals (all exiled), then a miss that says so', ph.join() === ['name', ...Array(6).fill('exile'), 'reveal', 'reveal', 'reveal', 'miss'].join(), ph.join());
  check('the miss is not hidden: the whole library and the loss on drawing are said', /whole library \(9 cards\) is exiled/.test(cs[cs.length - 1].text) && /lose the game/.test(cs[cs.length - 1].text), cs[cs.length - 1].text);
  check('the library is empty and nothing came into hand', g.library.length === 0 && g.exile.length === 9 && !g.hand.some(i => ['Island', 'Sol Ring', 'Plains'].includes(i.card.name)), `${g.library.length} ${g.exile.length}`);
});

T('Demonic Consultation: the autopilot names a card below the top six, and the log lines carry it', () => {
  const g = bare(); lands(g, 1, 'Swamp'); setLib(g, JUNK.concat(['Island', 'Island', 'Sol Ring', 'Plains', 'Plains']));
  const ev = cast(g, 'Demonic Consultation') || []; const cs = ev.filter(e => e.type === 'consult');
  check('the autopilot announces its naming before it exiles anything', cs.length > 7 && cs[0].phase === 'name' && !!cs[0].name && ev.indexOf(cs[0]) < ev.indexOf(cs[1]), cs[0] && cs[0].text);
  const lines = G.turnSummary(g, ev);
  check('the Duel/Pod turn summary shows the naming, each card and the find', lines.some(l => /names /.test(l)) && lines.some(l => /^exiles /.test(l)) && lines.some(l => /finds it and puts it into hand/.test(l)), lines.join(' ; ').slice(0, 300));
  check('the old summary note is still there', ev.some(e => e.type === 'note' && /Demonic Consultation names/.test(e.text)));
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
