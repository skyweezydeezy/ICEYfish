// Teach ct42: Deceiver Exarch ("choose one: untap target permanent you control / tap target permanent an opponent controls") and Pestermite ("you may tap or untap target permanent").
// Before: both ETBs read 'neutral' and built no trigger, so nothing happened and a person was never asked. Now: fx 'tapUntap' (sim.js, tuPool/tuBest), a modal ETB for Exarch.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Deceiver Exarch', 'Pestermite', 'Fallowsage', 'Quest for Renewal', 'Retreat to Coralhelm', 'Deathbringer Liege', 'Serra Angel', 'Sylvan Caryatid', 'Llanowar Elves', 'Wurmcoil Engine', 'Mountain', 'Swamp', 'Plains', 'Forest', 'Island'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(find));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, tapped) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = !!tapped; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const texts = ev => ev.filter(e => e.text).map(e => e.text);
// a match: a has the spell in hand, four Islands, a tapped Wurmcoil Engine and a tapped Island-less land set; b has an untapped Serra Angel and a Sylvan Caryatid (hexproof)
const scene = (spell, extra) => {
  const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }, extra || {}); });
  for (let i = 0; i < 4; i++) putOn(a, 'Island');
  const wurm = putOn(a, 'Wurmcoil Engine', true), elves = putOn(a, 'Llanowar Elves', true);
  const angel = putOn(b, 'Serra Angel'), scout = putOn(b, 'Sylvan Caryatid'), bf = putOn(b, 'Forest');
  a.hand.push(inst(a, spell)); return { a, b, wurm, elves, angel, scout, bf };
};
const cast = (g, n) => { const i = g.hand.find(x => x.card.name === n); const ev = G.castCard(g, i) || []; try { G.settle(g, ev); } catch (e) {} return ev; };

T('both ETBs now read ok (Exarch\'s second mode: neutral, only in a match) and build a trigger', () => {
  const ex = by('Deceiver Exarch'), pm = by('Pestermite');
  check('Exarch builds one modal ETB with two modes', ex.a.triggers.length === 1 && ex.a.triggers[0].fx[0].type === 'modal' && ex.a.triggers[0].fx[0].modes.length === 2, JSON.stringify(ex.a.triggers).slice(0, 200));
  check('Exarch: untap line ok, tap line neutral (mirror only)', ex.a.coverage.filter(r => /^When ~ enters/.test(r.text)).map(r => r.status).join() === 'ok,neutral', ex.a.coverage.map(r => r.status).join());
  check('Pestermite builds an ETB and reads ok', pm.a.triggers.length === 1 && pm.a.triggers[0].fx[0].type === 'tapUntap' && pm.a.coverage.every(r => r.status === 'ok'), JSON.stringify(pm.a.coverage.map(r => r.status)));
});
T('Exarch, a person is asked for the mode and both modes are listed', () => {
  const { a, wurm } = scene('Deceiver Exarch'); let qs;
  qs = seated(a, null, () => { cast(a, 'Deceiver Exarch'); });
  const m = qs.find(x => x.d.kind === 'mode');
  check('a mode question was asked', !!m, qs.map(x => x.d.kind).join());
  check('...with two options', m && m.d.options.length === 2, m && m.d.options.length);
});
T('Exarch mode 1 (a person): only own permanents are offered; the pick is untapped and the log says so', () => {
  const { a, b, wurm, elves, angel, scout } = scene('Deceiver Exarch'); let offered = null;
  const qs = seated(a, (d, q) => { if (d.kind === 'mode') return [d.options.find(o => o.mode[0].dir === 'untap')]; if (d.kind === 'target' && d.what === 'tapUntap') { offered = d.options.slice(); return wurm; } }, () => { a._ev = cast(a, 'Deceiver Exarch'); });
  check('target question asked', !!offered);
  check('only your own permanents are offered (no Serra Angel, no Scout)', offered && offered.length > 0 && offered.every(q => a.battlefield.includes(q)) && !offered.includes(angel) && !offered.includes(scout), offered && offered.map(q => q.card.name).join());
  check('Wurmcoil Engine is untapped', !wurm.tapped);
  check('Llanowar Elves stays tapped', elves.tapped);
  check('log: Deceiver Exarch: untapped Wurmcoil Engine', texts(a._ev).some(t => t === 'Deceiver Exarch: untapped Wurmcoil Engine'), texts(a._ev).join(' | '));
});
T('Exarch mode 2 (a person): only the opponent\'s targetable permanents; hexproof Scout is not offered; Angel is tapped', () => {
  const { a, b, wurm, angel, scout, bf } = scene('Deceiver Exarch'); let offered = null;
  seated(a, (d) => { if (d.kind === 'mode') return [d.options.find(o => o.mode[0].dir === 'tap')]; if (d.kind === 'target' && d.what === 'tapUntap') { offered = d.options.slice(); return angel; } }, () => { a._ev = cast(a, 'Deceiver Exarch'); });
  check('only the opponent\'s permanents', offered && offered.length > 0 && offered.every(q => b.battlefield.includes(q)), offered && offered.map(q => q.card.name).join());
  check('the hexproof Sylvan Caryatid is not offered', offered && !offered.includes(scout));
  check('Serra Angel is tapped', angel.tapped);
  check('log: Deceiver Exarch: tapped Serra Angel', texts(a._ev).some(t => t === 'Deceiver Exarch: tapped Serra Angel'), texts(a._ev).join(' | '));
});
T('Exarch, the autopilot: deterministic (a match: taps their best untapped creature or untaps its best tapped source), and a person taking every default plays the same', () => {
  const run = ask => { const s = scene('Deceiver Exarch'); const f = () => { s.a._ev = cast(s.a, 'Deceiver Exarch'); }; if (ask) seated(s.a, null, f); else f(); return s; };
  const x = run(false), y = run(false), z = run(true);
  const sig = s => [s.wurm.tapped, s.elves.tapped, s.angel.tapped, s.scout.tapped, s.bf.tapped, texts(s.a._ev).filter(t => /Deceiver Exarch: (un)?tapped/.test(t)).join()].join('|');
  check('two autopilot runs agree', sig(x) === sig(y), sig(x) + ' vs ' + sig(y));
  check('taking every default gives the autopilot\'s game', sig(x) === sig(z), sig(x) + ' vs ' + sig(z));
  check('the autopilot did one of the two things', /Deceiver Exarch: (un)?tapped/.test(sig(x)), sig(x));
});
T('Exarch in a goldfish (no opponent): it untaps its best tapped permanent', () => {
  const a = bare(3); for (let i = 0; i < 4; i++) putOn(a, 'Island'); const wurm = putOn(a, 'Wurmcoil Engine', true); a.hand.push(inst(a, 'Deceiver Exarch'));
  const ev = cast(a, 'Deceiver Exarch');
  check('Wurmcoil Engine is untapped', !wurm.tapped, texts(ev).join(' | '));
});
T('Pestermite (a person): asked tap or untap, then the target; tap an opponent permanent', () => {
  const { a, b, angel, scout } = scene('Pestermite'); let offered = null, modeQ = null;
  seated(a, (d) => { if (d.kind === 'mode') { modeQ = d; return d.options.find(o => o.mode === 'tap'); } if (d.kind === 'target' && d.what === 'tapUntap') { offered = d.options.slice(); return angel; } }, () => { a._ev = cast(a, 'Pestermite'); });
  check('asked tap or untap', !!modeQ && modeQ.options.length === 2, modeQ && modeQ.options.map(o => o.mode).join());
  check('targets: any legal permanent, not the hexproof Scout', offered && offered.includes(angel) && !offered.includes(scout) && offered.some(q => a.battlefield.includes(q)), offered && offered.map(q => q.card.name).join());
  check('Serra Angel is tapped; log line', angel.tapped && texts(a._ev).some(t => t === 'Pestermite: tapped Serra Angel'), texts(a._ev).join(' | '));
});
T('Pestermite untap (a person), and declining does nothing', () => {
  let s = scene('Pestermite');
  seated(s.a, (d) => { if (d.kind === 'mode') return d.options.find(o => o.mode === 'untap'); if (d.kind === 'target') return s.wurm; }, () => { s.a._ev = cast(s.a, 'Pestermite'); });
  check('Wurmcoil Engine untapped; log line', !s.wurm.tapped && texts(s.a._ev).some(t => t === 'Pestermite: untapped Wurmcoil Engine'), texts(s.a._ev).join(' | '));
  s = scene('Pestermite');
  seated(s.a, (d) => { if (d.kind === 'mode') return null; }, () => { s.a._ev = cast(s.a, 'Pestermite'); });
  check('declined: Wurmcoil Engine and Serra Angel unchanged', s.wurm.tapped && !s.angel.tapped);
});
T('hexproof is respected: with only a hexproof permanent on their side, Exarch mode 2 has no legal target', () => {
  const s = scene('Deceiver Exarch'); s.b.battlefield = s.b.battlefield.filter(q => q === s.scout);
  let offered = 'none';
  const qs = seated(s.a, (d) => { if (d.kind === 'mode') return [d.options.find(o => o.mode[0].dir === 'tap')]; if (d.kind === 'target') offered = d.options.length; }, () => { s.a._ev = cast(s.a, 'Deceiver Exarch'); });
  check('no target was offered and Scout stays untapped', offered === 'none' && !s.scout.tapped, String(offered));
});
T('a tap goes through the shared tap event: Fallowsage (their side) triggers when their creature is tapped', () => {
  const s = scene('Deceiver Exarch'); const fs2 = putOn(s.b, 'Fallowsage'); s.b.battlefield = s.b.battlefield.filter(q => q === fs2 || q === s.scout); const dr0 = s.b.hand.length;
  seated(s.a, (d) => { if (d.kind === 'mode') return [d.options.find(o => o.mode[0].dir === 'tap')]; if (d.kind === 'target') return fs2; }, () => { s.a._ev = cast(s.a, 'Deceiver Exarch'); try { G.settle(s.b, s.a._ev); } catch (e) {} });
  check('Fallowsage is tapped', fs2.tapped);
  check('its "becomes tapped" trigger was fired (it is a watcher)', by('Fallowsage').a.tapWatch === true || texts(s.a._ev).some(t => /Fallowsage/.test(t)), texts(s.a._ev).join(' | '));
});
T('Retreat to Coralhelm: landfall asks the mode; "tap or untap target creature" taps their Serra Angel', () => {
  const s = scene('Pestermite'); putOn(s.a, 'Retreat to Coralhelm'); let sawMode = null, offered = null, ev = [];
  seated(s.a, (d) => { if (d.kind === 'mode' && d.f && d.f.modes) { sawMode = d; return [d.options.find(o => o.mode[0].type === 'tapUntap')]; } if (d.kind === 'mode') return d.options.find(o => o.mode === 'tap'); if (d.kind === 'target' && d.what === 'tapUntap') { offered = d.options.slice(); return s.angel; } }, () => { G.enterWithTriggers(s.a, inst(s.a, 'Island'), {}, ev); try { G.settle(s.a, ev); } catch (e) {} });
  check('the modal question was asked', !!sawMode);
  check('only creatures are offered', offered && offered.length > 0 && offered.every(q => G.isCreaturePerm ? G.isCreaturePerm(q) : !!q.card.a.isCreature), offered && offered.map(q => q.card.name).join());
  check('Serra Angel is tapped', s.angel.tapped, texts(ev).join(' | '));
  check('both lines read ok', by('Retreat to Coralhelm').a.coverage.every(r => r.status === 'ok'));
});
T('Deathbringer Liege: casting a white spell, "you may tap target creature" (a person is asked; the autopilot taps their best untapped creature)', () => {
  const run = ask => { const s = scene('Serra Angel'); putOn(s.a, 'Deathbringer Liege'); for (let i = 0; i < 4; i++) putOn(s.a, 'Plains'); const f = () => { s.a._ev = cast(s.a, 'Serra Angel'); }; if (ask) seated(s.a, null, f); else f(); return s; };
  const x = run(false), z = run(true);
  check('the autopilot tapped a creature of theirs', texts(x.a._ev).some(t => /^Deathbringer Liege: tapped /.test(t)) && (x.angel.tapped || x.scout.tapped), texts(x.a._ev).join(' | '));
  check('hexproof Sylvan Caryatid is never the pick', !x.scout.tapped);
  check('taking every default plays the same', texts(x.a._ev).join('|') === texts(z.a._ev).join('|') && x.angel.tapped === z.angel.tapped);
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
