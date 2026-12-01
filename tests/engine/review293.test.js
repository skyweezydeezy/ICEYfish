// Review of PR #293 (Codex): three findings on the CT47 tap/untap batch 2, each reproduced first (these checks fail on 06dc3b7).
//  1 Fear of Sleep Paralysis: stun counters can't be removed from the permanents of its controller's opponents: also not as Falco Spara's additional cost
//  2 Kiora Bests the Sea God II: in a pod a person chooses the target opponent (a 'player' question); the autopilot keeps g.opp
//  3 Verity Circle & co: a locked target is revalidated with the same kind predicates tuPool uses (flying gained in response -> illegal target)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Fear of Sleep Paralysis', 'Kiora Bests the Sea God', 'Verity Circle', 'Falco Spara, Pactweaver', 'Lightning Bolt', 'Serra Angel', 'Llanowar Elves', 'Sylvan Caryatid', 'Mountain', 'Island', 'Forest'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(find));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n, tapped, ev) => { const p = G.enterWithTriggers(g, inst(g, n), {}, ev || []); p.sick = false; p.tapped = !!tapped; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const texts = ev => ev.filter(e => e.text).map(e => e.text);

// ---- 1 Fear of Sleep Paralysis x Falco Spara
T('1 stun counters can\'t be removed as Falco Spara\'s cost while an opponent has Fear of Sleep Paralysis; they can without it', () => {
  const mk = fear => {
    const a = bare(3), b = bare(4); G.linkMatch(a, b); a.activeTurn = true; b.activeTurn = false;
    const fal = putOn(a, 'Falco Spara, Pactweaver'); fal.other = {}; const angel = putOn(a, 'Serra Angel'); if (fear) putOn(b, 'Fear of Sleep Paralysis'); angel.stun = 1; angel.tapped = false; angel.other = {};
    for (let i = 0; i < 3; i++) putOn(a, 'Mountain'); a.library.unshift(inst(a, 'Lightning Bolt')); return { a, b, angel, top: a.library[0] };
  };
  const k = mk(true), top = k.a.library[0], hand0 = k.a.hand.length;
  const opt = G.topPlay(k.a) && G.topPlay(k.a).options.find(o => o.via === 'counter');
  check('with Fear in play the counter option is not offered as payable', !opt || !opt.ok, JSON.stringify(opt && { ok: opt.ok, why: opt.why }));
  G.playTop(k.a, 'counter'); G.flushLeaves(k.a, []);
  check('the stun counter stays and Lightning Bolt stays on top', k.angel.stun === 1 && k.a.library[0] === top, k.angel.stun + ' ' + (k.a.library[0] && k.a.library[0].card.name));
  const n = mk(false); G.playTop(n.a, 'counter'); G.flushLeaves(n.a, []);
  check('without Fear the stun counter is removed to cast', n.angel.stun === 0 && n.a.library[0] !== n.top, n.angel.stun);
});

// ---- 2 Kiora Bests the Sea God: the target opponent in a pod
T('2 Kiora II in a three-player pod: a person chooses the opponent (player question); the autopilot keeps g.opp', () => {
  const mk = () => { const gs = [bare(3), bare(4), bare(5)]; G.linkPod(gs); const [a, b, c] = gs; a.opp = b; b.opp = a; c.opp = a;
    const eb = putOn(b, 'Serra Angel'), ec = putOn(c, 'Llanowar Elves'); const sg = G.enterWithTriggers(a, inst(a, 'Kiora Bests the Sea God'), {}, []); sg.lore = 1; return { a, b, c, eb, ec, sg }; };
  const p = mk(), ev = []; let q = null;
  seated(p.a, d => { if (d.kind === 'player') { q = d; return p.c; } }, () => { G.sagaAdvance(p.a, p.sg, ev); });
  check('a player question was issued', !!q);
  check('the chosen third player\'s creature is tapped, the current g.opp\'s is not', p.ec.tapped && !p.eb.tapped, p.ec.tapped + '/' + p.eb.tapped);
  check('g.opp is unchanged afterwards', p.a.opp === p.b);
  const auto = mk(); G.sagaAdvance(auto.a, auto.sg, []);
  check('the autopilot (no ask) still taps g.opp\'s permanents', auto.eb.tapped && !auto.ec.tapped, auto.eb.tapped + '/' + auto.ec.tapped);
});

// ---- 3 locked targets use the same kind predicates as tuPool
T('3 Verity Circle (abilityTargets): a target that gains flying in response is an illegal target at resolution', () => {
  const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); });
  putOn(b, 'Mountain'); putOn(b, 'Mountain'); b.hand.push(inst(b, 'Lightning Bolt'));
  const bears = putOn(b, 'Llanowar Elves'), vc = putOn(a, 'Verity Circle'); for (let i = 0; i < 5; i++) putOn(a, 'Island'); let gave = false;
  b.ask = (gg, d) => { if (d.kind === 'priority' && d.step === 'stack' && !gave) { gave = true; bears.kwCounters = new Set(['flying']); } };
  let ev = null;
  seated(a, d => { if (d.what === 'tapMany') return [bears]; }, () => { const m = G.abilityMenu(a, vc); const i = m.findIndex(x => /Tap target creature without flying/.test(x.label)); if (i >= 0) ev = G.useAbility(a, vc, i); });
  check('the response happened and Elves have flying', gave && G.hasKw(b, bears, 'flying'), String(gave));
  check('Llanowar Elves stay untapped, the log says it is no longer a legal target', !bears.tapped && texts(ev || []).some(t => /no longer a legal target/.test(t)), bears.tapped + ' | ' + texts(ev || []).join(' | '));
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
