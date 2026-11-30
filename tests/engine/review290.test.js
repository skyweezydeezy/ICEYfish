// Review of PR #290 (Codex): six findings on the CT45 tap/untap batch, each reproduced first. // Teach ct45 (tap/untap queue, batch 1): the Sagas that tap a creature and put a stun counter on it (Vault 112, Summon: Shiva, Summon: Valefor, Origin of Captain America, Scroll of Isildur, Kang Dynasty).
// Before: those lines read 'ok' but the engine put the stun counter on the SAGA ITSELF and never tapped anything (parseEffects "counters scope self"); Kang's goad / draw, Valefor's Sonic Wings, Vault 112 III,
// Scroll I and III, Origin II and Kang III had no (or a wrong) effect. Now: fx tapMany / drawTapped / stealWhile / sonicWings / vaultPlay (sim.js).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Vault 112: Sadistic Simulation', 'Summon: Shiva', 'Summon: Valefor', 'Origin of Captain America', 'Kang Dynasty', 'Scroll of Isildur', 'Serra Angel', 'Sylvan Caryatid', 'Wurmcoil Engine', 'Sol Ring', 'Llanowar Elves', 'Merfolk Trickster', 'Tempest Caller', 'Lorthos, the Tidemaker', 'Shipbreaker Kraken', 'Kiora\'s Follower', 'Vizier of Tumbling Sands', 'Minamo, School at Water\'s Edge', 'Voltaic Key', 'Voltaic Construct', 'Thousand-Year Elixir', 'Staff of Domination', 'Clock of Omens', 'Ioreth of the Healing House', 'Forensic Researcher', 'Kelpie Guide', 'Fallowsage', 'Quest for Renewal', 'Stasis', 'Lightning Bolt', 'Mountain', 'Island', 'Forest'];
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
// a match: a casts the Saga; b has an untapped Serra Angel, a Llanowar Elves and a hexproof Sylvan Caryatid
const scene = () => {
  const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); });
  const angel = putOn(b, 'Serra Angel'), bears = putOn(b, 'Llanowar Elves'), scout = putOn(b, 'Sylvan Caryatid');
  return { a, b, angel, bears, scout };
};
const saga = (g, n, ev) => G.enterWithTriggers(g, inst(g, n), {}, ev);

const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
const run = (g, fx, src, ev) => G.applyEffects(g, fx, src, ev, null);
const SEAT = (g, fn) => { g.ask = (gg, d) => fn(d); const x = putOn(g, 'Mountain'); putOn(g, 'Mountain'); g.hand.push(inst(g, 'Lightning Bolt')); };

T('1 Kang Dynasty: a goaded creature that hits a THIRD player still draws Kang\'s controller a card', () => {
  const gs = [bare(3), bare(4), bare(5)]; G.linkPod(gs); const [a, b, c] = gs;
  const angel = putOn(b, 'Serra Angel'); angel.kangDraw = { who: a, until: G.turnSeq ? G.turnSeq(b) + 1 : 99 };
  b.turn = 7; b.opp = c; c.opp = b; angel.tapped = false; angel.sick = false; angel.goaded = null;
  const h0 = a.hand.length, l0 = a.library.length, c0 = c.life; b.activeTurn = true;
  try { G.combat(b); } catch (e) { check('combat ran', false, String(e.stack).split('\n').slice(0, 3).join('|')); }
  check('Serra Angel hit the third player', c.life < c0, c0 + ' -> ' + c.life);
  check('Kang\'s controller (a, not the defender) drew a card', a.hand.length === h0 + 1 && a.library.length === l0 - 1, (a.hand.length - h0) + '/' + (l0 - a.library.length));
});

T('2 Merfolk Trickster: a blanked mana creature makes no mana until end of turn, and has it again after', () => {
  const { a, b, angel, bears } = scene(); const ev = [];
  const prod0 = bears.produce; check('Llanowar Elves has a mana ability cached', !!prod0);
  seated(a, d => { if (d.what === 'tapMany') return [bears]; }, () => { putOn(a, 'Merfolk Trickster', false, ev); });
  bears.tapped = false;          // an untap effect later in the turn
  const mana = G.allUnits(b).filter(u => u.src === bears).length;
  check('blanked: no mana unit from Llanowar Elves', mana === 0, mana);
  G.endTurn(a);
  check('restored at end of turn', bears.produce === prod0 && G.allUnits(b).filter(u => u.src === bears).length >= 1, String(bears.produce));
});

T('3 Clock of Omens / Forensic Researcher: the cost is paid at activation, before the opponent can respond', () => {
  const s = scene(); [s.a, s.b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true }); });
  const ck = putOn(s.a, 'Clock of Omens'), sol = putOn(s.a, 'Sol Ring', true), key = putOn(s.a, 'Voltaic Key'), w = putOn(s.a, 'Wurmcoil Engine'); let seen = null;
  SEAT(s.b, d => { if (d.kind === 'priority' && d.step === 'stack' && !seen) seen = { key: key.tapped, w: w.tapped, sol: sol.tapped }; });
  seated(s.a, d => { if (d.what === 'tapCost') return [key, w]; if (d.what === 'untapTargets') return [sol]; }, () => { const m = G.abilityMenu(s.a, ck); const i = m.findIndex(x => /Untap target artifact/.test(x.label)); if (i >= 0 && m[i].ok) G.useAbility(s.a, ck, i); });
  check('Clock: while the ability is on the stack the two artifacts are already tapped', seen && seen.key && seen.w, JSON.stringify(seen));
  check('Clock: Sol Ring untapped after', !sol.tapped);
  const f = scene(); [f.a, f.b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true }); });
  const fr = putOn(f.a, 'Forensic Researcher'), wc = inst(f.a, 'Wurmcoil Engine'); f.a.graveyard.push(wc); let seen2 = null;
  SEAT(f.b, d => { if (d.kind === 'priority' && d.step === 'stack' && !seen2) seen2 = { inYard: f.a.graveyard.includes(wc), exiled: f.a.exile.includes(wc) }; });
  seated(f.a, d => { if (d.what === 'tapMany') return [f.angel]; }, () => { const mm = G.abilityMenu(f.a, fr); const j = mm.findIndex(x => /collect evidence/i.test(x.label) || /Tap target creature you don't control/.test(x.label)); if (j >= 0 && mm[j].ok) G.useAbility(f.a, fr, j); });
  check('Forensic Researcher: the evidence is exiled before the opponent can respond', seen2 && seen2.exiled && !seen2.inYard, JSON.stringify(seen2));
  check('Forensic Researcher: the creature ends up tapped', f.angel.tapped);
});

T('4 Lorthos: a skipped untap step (Stasis) does not use up "next untap step"', () => {
  const { a, b, angel } = scene(); const ev = [];
  angel.tapped = true; angel.holdNext = true; const st = putOn(a, 'Stasis'); b.turn = 7;
  G.untapStep(b, []);
  check('under Stasis: no untap step, still tapped', angel.tapped);
  a.battlefield.splice(a.battlefield.indexOf(st), 1); b.turn = 9;
  G.untapStep(b, []);
  check('first real untap step: it is still held', angel.tapped, String(angel.holdNext));
  G.untapStep(b, []);
  check('the step after: it untaps', !angel.tapped);
});

T('5 Scroll of Isildur: the artifact goes back at once when another player gains control of the Saga', () => {
  const gs = [bare(3), bare(4), bare(5)]; G.linkPod(gs); const [a, b, c] = gs; a.opp = b; b.opp = a;
  const wc = putOn(b, 'Wurmcoil Engine'); const ev = []; const sg = saga(a, 'Scroll of Isildur', ev);
  check('a took the artifact', a.battlefield.includes(wc), a.battlefield.map(q => q.card.name).join());
  G.stealPerm(c, sg, [], false, a);
  check('the Saga is c\'s', c.battlefield.includes(sg));
  check('Wurmcoil Engine went back to b', b.battlefield.includes(wc) && !a.battlefield.includes(wc), a.battlefield.map(q => q.card.name).join() + ' | ' + b.battlefield.map(q => q.card.name).join());
});

T('6 Kiora\'s Follower (priority + abilityTargets): the untap target is chosen at activation, before the opponent can respond; illegal if gone at resolution', () => {
  const s = scene(); const kf = putOn(s.a, 'Kiora\'s Follower'), sol = putOn(s.a, 'Sol Ring', true); const order = [];
  SEAT(s.b, d => { if (d.kind === 'priority' && d.step === 'stack') { order.push('opp-priority'); if (!s.removed) { s.removed = true; s.a.battlefield.splice(s.a.battlefield.indexOf(sol), 1); } } });
  seated(s.a, d => { if (d.what === 'untapTargets') { order.push('target'); return [sol]; } }, () => { const m = G.abilityMenu(s.a, kf); const i = m.findIndex(x => /Untap another target permanent/.test(x.label)); if (i >= 0) s.a._ev = G.useAbility(s.a, kf, i); });
  check('the target was asked first, then the opponent', order[0] === 'target' && order.includes('opp-priority'), order.join());
  check('the target left in response: it is not untapped and the log says it is illegal', sol.tapped && texts(s.a._ev || []).some(t => /no longer a legal target/.test(t)), texts(s.a._ev || []).join(' | '));
});
T('6 tapMany (Staff of Domination style / Forensic): the target is chosen at activation and visible to responders', () => {
  const s = scene(); const mk = putOn(s.a, 'Forensic Researcher'); s.a.graveyard.push(inst(s.a, 'Wurmcoil Engine')); const order = [];
  SEAT(s.b, d => { if (d.kind === 'priority' && d.step === 'stack') order.push('opp-priority'); });
  seated(s.a, d => { if (d.what === 'tapMany') { order.push('target'); return [s.angel]; } }, () => { const mm = G.abilityMenu(s.a, mk); const j = mm.findIndex(x => /Tap target creature you don't control/.test(x.label)); if (j >= 0 && mm[j].ok) s.a._ev = G.useAbility(s.a, mk, j); });
  check('target before the opponent\'s priority', order[0] === 'target' && order.includes('opp-priority'), order.join());
  check('the creature is tapped', s.angel.tapped);
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
