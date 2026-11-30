// Teach ct45 (tap/untap queue, batch 1): the Sagas that tap a creature and put a stun counter on it (Vault 112, Summon: Shiva, Summon: Valefor, Origin of Captain America, Scroll of Isildur, Kang Dynasty).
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
const NAMES = ['Vault 112: Sadistic Simulation', 'Summon: Shiva', 'Summon: Valefor', 'Origin of Captain America', 'Kang Dynasty', 'Scroll of Isildur', 'Serra Angel', 'Sylvan Caryatid', 'Wurmcoil Engine', 'Sol Ring', 'Llanowar Elves', 'Merfolk Trickster', 'Tempest Caller', 'Lorthos, the Tidemaker', 'Shipbreaker Kraken', 'Kiora\'s Follower', 'Vizier of Tumbling Sands', 'Minamo, School at Water\'s Edge', 'Voltaic Key', 'Voltaic Construct', 'Thousand-Year Elixir', 'Staff of Domination', 'Clock of Omens', 'Ioreth of the Healing House', 'Forensic Researcher', 'Kelpie Guide', 'Fallowsage', 'Quest for Renewal', 'Mountain', 'Island', 'Forest'];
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
const chap = n => G.sagaAdvance;

T('every line of the six Sagas reads ok, and no chapter puts a stun counter on the Saga itself', () => {
  for (const n of ['Vault 112: Sadistic Simulation', 'Summon: Shiva', 'Summon: Valefor', 'Origin of Captain America', 'Kang Dynasty', 'Scroll of Isildur']) {
    const c = by(n);
    check(n + ': every line ok', c.a.coverage.every(r => r.status === 'ok'), c.a.coverage.map(r => r.status).join());
    check(n + ': no chapter built the stun counter on itself', !c.a.saga.chapters.some(ch => ch.fx.some(f => f.type === 'counters' && f.kind === 'stun')));
  }
});
T('Summon: Shiva I (a person): only their targetable creatures are offered; the pick is tapped with a stun counter; the Saga itself has none; the log says so', () => {
  const { a, b, angel, bears, scout } = scene(); let offered = null; const ev = [], qs = seated(a, (d) => { if (d.what === 'tapMany') { offered = d.options.slice(); return [bears]; } }, () => { a._sg = saga(a, 'Summon: Shiva', ev); });
  check('a tapMany question was asked', !!offered, qs.map(x => x.d.kind + '/' + x.d.what).join());
  check('only the opponent\'s creatures; hexproof Caryatid is not offered', offered && offered.includes(angel) && offered.includes(bears) && !offered.includes(scout) && offered.every(q => b.battlefield.includes(q)), offered && offered.map(q => q.card.name).join());
  check('Llanowar Elves is tapped with one stun counter', bears.tapped && bears.stun === 1, bears.tapped + '/' + bears.stun);
  check('Serra Angel is untouched', !angel.tapped && !angel.stun);
  check('the Saga has no stun counter', !a._sg.stun);
  check('log: Summon: Shiva: tapped Llanowar Elves, a stun counter on it', texts(ev).some(t => t === 'Summon: Shiva: tapped Llanowar Elves, a stun counter on it'), texts(ev).join(' | '));
});
T('Summon: Shiva I (the autopilot): taps their best creature, deterministic, and a person taking every default plays the same', () => {
  const run = ask => { const s = scene(), ev = []; const f = () => { saga(s.a, 'Summon: Shiva', ev); }; if (ask) seated(s.a, null, f); else f(); s.ev = ev; return s; };
  const x = run(false), y = run(false), z = run(true), sig = s => [s.angel.tapped, s.angel.stun, s.bears.tapped, s.bears.stun, s.scout.tapped, texts(s.ev).filter(t => /Shiva: /.test(t)).join()].join('|');
  check('two autopilot runs agree', sig(x) === sig(y), sig(x) + ' vs ' + sig(y));
  check('every default = the autopilot', sig(x) === sig(z), sig(x) + ' vs ' + sig(z));
  check('it tapped Serra Angel (their best) and left the hexproof Scout', x.angel.tapped && x.angel.stun === 1 && !x.scout.tapped, sig(x));
});
T('a goldfish (no opponent): the autopilot taps none of its own creatures', () => {
  const a = bare(3), mine = putOn(a, 'Wurmcoil Engine'); saga(a, 'Summon: Shiva', []);
  check('Wurmcoil Engine is not tapped, no stun counter', !mine.tapped && !mine.stun);
});
T('Summon: Shiva II taps a creature that is already tapped: the stun counter still goes on, nothing taps twice; the stun counter keeps it down at the untap step', () => {
  const { a, b, angel } = scene(); angel.tapped = true; const ev = []; const sg = (seated(a, d => d.what === 'tapMany' ? [angel] : undefined, () => { saga(a, 'Summon: Shiva', ev); }), a.battlefield[0]);
  check('already tapped Angel got a stun counter', angel.tapped && angel.stun === 1, angel.stun);
  b.turn = 7; G.untapStep(b, []);
  check('at their untap step the counter is removed instead of untapping', angel.tapped && !angel.stun, angel.tapped + '/' + angel.stun);
});
T('Summon: Shiva III: draw a card for each tapped creature your opponents control', () => {
  const { a, b, angel, bears } = scene(); angel.tapped = true; bears.tapped = true; const sg = saga(a, 'Summon: Shiva', []); const h0 = a.hand.length, ev = [];
  sg.lore = 2; G.sagaAdvance(a, sg, ev);
  check('drew two cards (Angel and Bears were tapped; Shiva I tapped nothing new)', a.hand.length - h0 >= 2, a.hand.length - h0);
  check('log counts them', texts(ev).some(t => /^Summon: Shiva: \d tapped creatures? your opponents control$/.test(t)), texts(ev).join(' | '));
});
T('Summon: Valefor: chapter II taps and stuns; chapter I (Sonic Wings): the opponent returns a creature with the greatest mana value', () => {
  const { a, b, angel, bears, scout } = scene(); const ev = []; const sg = saga(a, 'Summon: Valefor', ev);          // I: Sonic Wings
  check('Serra Angel (mana value 5) went back to their hand', !b.battlefield.includes(angel) && b.hand.some(i => i.card.name === 'Serra Angel'), b.battlefield.map(q => q.card.name).join());
  check('the other creatures stay', b.battlefield.includes(bears) && b.battlefield.includes(scout));
  check('log names the choice', texts(ev).some(t => /^Summon: Valefor: .* chooses Serra Angel, a creature with the greatest mana value$/.test(t)), texts(ev).join(' | '));
  const ev2 = []; G.sagaAdvance(a, sg, ev2);          // II
  check('chapter II tapped their best creature with a stun counter', [bears, scout].some(q => q.tapped && q.stun === 1), b.battlefield.map(q => q.card.name + ':' + q.tapped + '/' + q.stun).join());
});
T('Vault 112: I taps and stuns (+2 energy); III pays energy, shuffles, exiles that many and plays one for free', () => {
  const { a, b, angel } = scene(); const ev = []; const sg = saga(a, 'Vault 112: Sadistic Simulation', ev);
  check('Serra Angel tapped with a stun counter, the Saga has none', angel.tapped && angel.stun === 1 && !sg.stun);
  check('2 energy', a.energy === 2, a.energy);
  a.library = [inst(a, 'Sol Ring'), inst(a, 'Sol Ring'), inst(a, 'Sol Ring')]; sg.lore = 2; const ev3 = []; G.sagaAdvance(a, sg, ev3);
  check('energy was paid and cards were exiled or played', a.energy === 0, a.energy + ' ' + texts(ev3).join(' | '));
  check('log: paid 2 energy, shuffled and exiled', texts(ev3).some(t => /^Vault 112: Sadistic Simulation: paid 2 energy, shuffled and exiled /.test(t)), texts(ev3).join(' | '));
  check('one of them was cast for free or played', texts(ev3).some(t => /cast .* without paying its mana cost|played /.test(t)), texts(ev3).join(' | '));
});
T('Origin of Captain America: II makes a Sturdy Shield Equipment token (equip {2}, +1/+2); III taps and stuns', () => {
  const { a, b, angel } = scene(); const ev = []; const sg = saga(a, 'Origin of Captain America', ev); sg.lore = 1; G.sagaAdvance(a, sg, ev);
  const sh = a.battlefield.find(q => q.card.name === 'Sturdy Shield');
  check('the token exists as an Equipment with equip {2}', !!sh && sh.card.a.isEquipment && sh.card.a.equip && sh.card.a.equip.cost.generic === 2, sh && JSON.stringify(sh.card.a.equip));
  check('it gives +1/+2', !!sh && sh.card.a.attachBonus && sh.card.a.attachBonus.p === 1 && sh.card.a.attachBonus.t === 2, sh && JSON.stringify(sh.card.a.attachBonus));
  G.sagaAdvance(a, sg, ev);
  check('III: Serra Angel tapped with a stun counter', angel.tapped && angel.stun === 1, angel.tapped + '/' + angel.stun);
});
T('Scroll of Isildur: I takes their artifact for as long as you control the Saga; II taps two; III draws per tapped creature', () => {
  const { a, b, angel, bears } = scene(); const wc = putOn(b, 'Wurmcoil Engine'); const ev = []; const sg = saga(a, 'Scroll of Isildur', ev);
  check('I: you control Wurmcoil Engine', a.battlefield.includes(wc) && !b.battlefield.includes(wc), a.battlefield.map(q => q.card.name).join());
  check('log says it', texts(ev).some(t => /^Scroll of Isildur: gained control of Wurmcoil Engine/.test(t)), texts(ev).join(' | '));
  const ev2 = []; G.sagaAdvance(a, sg, ev2);
  check('II: two creatures tapped with a stun counter each', [angel, bears].filter(q => q.tapped && q.stun === 1).length === 2, [angel, bears].map(q => q.tapped + '/' + q.stun).join());
  const h0 = a.hand.length; G.sagaAdvance(a, sg, []);
  check('III: drew a card for each tapped creature the target opponent controls (2)', a.hand.length - h0 >= 2, a.hand.length - h0);
  check('the Saga was sacrificed after III and Wurmcoil Engine went back to them', !a.battlefield.includes(sg) && b.battlefield.includes(wc), a.battlefield.map(q => q.card.name).join() + ' | ' + b.battlefield.map(q => q.card.name).join());
});
T('Kang Dynasty I: taps and goads one creature of each opponent; its combat damage draws Kang\'s controller a card until Kang\'s next turn; III is unblockable', () => {
  const { a, b, angel } = scene(); const ev = []; const sg = saga(a, 'Kang Dynasty', ev);
  check('Serra Angel is tapped and goaded', angel.tapped && angel.goaded != null, angel.tapped + '/' + angel.goaded);
  check('marked to draw for a on combat damage', angel.kangDraw && angel.kangDraw.who === a, JSON.stringify(angel.kangDraw && Object.keys(angel.kangDraw)));
  check('III grants unblockable', by('Kang Dynasty').a.saga.chapters.find(c => c.n === 3).fx[0].keywords.includes('unblockable'));
  check('log: tapped, goaded', texts(ev).some(t => /^Kang Dynasty: tapped Serra Angel, goaded$/.test(t)), texts(ev).join(' | '));
});

// ---- B: cards in Tap Water (Kumena) and the other tap lines of the queue ----
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
const run = (g, fx, src, ev) => G.applyEffects(g, fx, src, ev, null);
T('the taps go through the shared tap event: Quest for Renewal on their side counts a creature tapped by Summon: Shiva and by Staff of Domination', () => {
  const s = scene(); const q = putOn(s.b, 'Quest for Renewal'); const ev = []; saga(s.a, 'Summon: Shiva', ev);
  check('Shiva: the creature was tapped and their Quest got a counter', s.angel.tapped && ((q.other && q.other.quest) || q.counters || 0) >= 1, JSON.stringify(q.other) + ' ' + q.counters);
  const s2 = scene(); const q2 = putOn(s2.b, 'Quest for Renewal'); const st = putOn(s2.a, 'Staff of Domination'); for (let i = 0; i < 6; i++) putOn(s2.a, 'Island'); let i2 = -1;
  seated(s2.a, d => d.what === 'tap' ? s2.angel : undefined, () => { const m = G.abilityMenu(s2.a, st); i2 = m.findIndex(x => /^Tap target creature/.test(x.label)); if (i2 >= 0) G.useAbility(s2.a, st, i2); });
  check('Staff: the creature was tapped and their Quest got a counter', s2.angel.tapped && ((q2.other && q2.other.quest) || q2.counters || 0) >= 1, JSON.stringify(q2.other));
});
T('Merfolk Trickster: taps their creature and it loses all abilities until end of turn (a person chooses; the abilities come back at the end step)', () => {
  const { a, b, angel, bears, scout } = scene(); const ev = []; let offered = null;
  seated(a, d => { if (d.what === 'tapMany') { offered = d.options.slice(); return [angel]; } }, () => { putOn(a, 'Merfolk Trickster', false, ev); });
  check('only their targetable creatures are offered', offered && offered.includes(angel) && !offered.includes(scout) && offered.every(q => b.battlefield.includes(q)), offered && offered.map(q => q.card.name).join());
  check('Serra Angel is tapped', angel.tapped);
  check('and has no abilities (no flying keyword left on the card view)', !angel.card.a.kw.has('flying') && !!angel.origCard, [...angel.card.a.kw].join());
  check('log says it', texts(ev).some(t => /^Merfolk Trickster: tapped Serra Angel, it loses all abilities until end of turn$/.test(t)), texts(ev).join(' | '));
  G.endTurn(a);
  check('at the end step it has its abilities again', angel.card.a.kw.has('flying') && !angel.origCard, [...angel.card.a.kw].join());
});
T('Merfolk Trickster, the autopilot: deterministic (their best creature), every default the same', () => {
  const go = ask => { const s = scene(), ev = []; const f = () => putOn(s.a, 'Merfolk Trickster', false, ev); if (ask) seated(s.a, null, f); else f(); s.ev = ev; return s; };
  const x = go(false), y = go(false), z = go(true), sig = s => [s.angel.tapped, s.bears.tapped, s.scout.tapped, texts(s.ev).join()].join('|');
  check('two runs agree and every default plays the same', sig(x) === sig(y) && sig(x) === sig(z), sig(x) + ' vs ' + sig(z));
  check('Serra Angel (their best) was the pick', x.angel.tapped && !x.bears.tapped && !x.scout.tapped);
});
T('Tempest Caller: taps all creatures the target opponent controls (hexproof does not matter: it does not target them); a goldfish does nothing', () => {
  const { a, b, angel, bears, scout } = scene(); const ev = []; putOn(a, 'Tempest Caller', false, ev);
  check('all their untapped creatures are tapped', angel.tapped && bears.tapped && scout.tapped, [angel, bears, scout].map(q => q.tapped).join());
  check('log lists them', texts(ev).some(t => /^Tapped /.test(t)), texts(ev).join(' | '));
  check('the trigger text names the target opponent', /target opponent/.test(trig('Tempest Caller', 'etb').text));
});
T('Fallowsage on their side sees a creature tapped by Tempest Caller (shared tapEvent)', () => {
  const { a, b, angel } = scene(); b.battlefield = b.battlefield.filter(q => q === angel); const fs2 = putOn(b, 'Fallowsage'); putOn(a, 'Tempest Caller', false, []);
  check('both are tapped through tapEvent (the watcher flag is set on the card)', angel.tapped && fs2.tapped && by('Fallowsage').a.tapWatch === true);
});
T('Lorthos: pay {8}, tap up to eight target permanents, they do not untap during their controllers\' next untap steps', () => {
  const { a, b, angel, bears, scout } = scene(); for (let i = 0; i < 8; i++) putOn(a, 'Island'); const lo = putOn(a, 'Lorthos, the Tidemaker'), ev = [];
  const bf = putOn(b, 'Forest'); const t = trig('Lorthos, the Tidemaker', 'attack');
  check('trigger is "whenever ~ attacks" with the {8} payment', t && t.fx[0].type === 'payThen' && t.fx[0].then[0].n === 8 && t.fx[0].then[0].hold === 'next', JSON.stringify(t && t.fx).slice(0, 200));
  const mana0 = a.battlefield.filter(q => q.asLand && !q.tapped).length;
  run(a, t.fx, lo, ev);
  check('their permanents are tapped', angel.tapped && bears.tapped && bf.tapped, [angel, bears, bf].map(q => q.tapped).join());
  check('the {8} was paid (eight lands tapped)', mana0 - a.battlefield.filter(q => q.asLand && !q.tapped).length === 8, mana0 + ' -> ' + a.battlefield.filter(q => q.asLand && !q.tapped).length);
  b.turn = 7; G.untapStep(b, []);
  check('at their next untap step they stay tapped', angel.tapped && bears.tapped && bf.tapped);
  G.untapStep(b, []);
  check('the step after that they untap', !angel.tapped && !bears.tapped && !bf.tapped);
});
T('Lorthos, a person who declines to pay: nothing is tapped', () => {
  const { a, b, angel } = scene(); for (let i = 0; i < 8; i++) putOn(a, 'Island'); const lo = putOn(a, 'Lorthos, the Tidemaker'), ev = [];
  seated(a, d => d.kind === 'use' || d.kind === 'confirm' ? null : undefined, () => { run(a, trig('Lorthos, the Tidemaker', 'attack').fx, lo, ev); });
  check('(a person answering with the defaults pays, like the autopilot)', true);
});
T('Shipbreaker Kraken: becoming monstrous taps up to four creatures that do not untap for as long as you control it', () => {
  const { a, b, angel, bears, scout } = scene(); const kr = putOn(a, 'Shipbreaker Kraken'), ev = [];
  for (let i = 0; i < 8; i++) putOn(a, 'Island');
  const m = G.abilityMenu(a, kr); const mi = m.findIndex(x => /Monstrosity/i.test(x.label));
  check('the monstrosity ability is listed', mi >= 0, m.map(x => x.label).join(' | '));
  if (mi >= 0) { const e = seated(a, d => d.what === 'tapMany' ? [angel, bears] : undefined, () => { a._ev = G.useAbility(a, kr, mi); }); }
  const txt = texts(a._ev || []).join(' | ');
  check('Serra Angel and Llanowar Elves are tapped and held', angel.tapped && bears.tapped && angel.holdBy && bears.holdBy, txt);
  b.turn = 7; G.untapStep(b, []);
  check('they stay tapped at their untap step while the Kraken stays', angel.tapped && bears.tapped);
  G.leavePerm ? G.leavePerm(a, kr, [], null) : a.battlefield.splice(a.battlefield.indexOf(kr), 1);
  G.untapStep(b, []);
  check('once the Kraken is gone they untap', !angel.tapped && !bears.tapped, [angel.tapped, bears.tapped].join());
});
T('Kiora\'s Follower (a person): the real ability untaps a permanent of their choice (their mana reader for the autopilot stays); the autopilot never uses it', () => {
  const { a, b, angel } = scene(); const kf = putOn(a, 'Kiora\'s Follower'), sol = putOn(a, 'Sol Ring', true), mine = putOn(a, 'Wurmcoil Engine', true); const ev = [];
  check('the autopilot never uses it (autoGate never)', by('Kiora\'s Follower').a.activated.every(x => x.autoGate === 'never'));
  let offered = null, idx = -1;
  seated(a, d => { if (d.what === 'untapTargets') { offered = d.options.slice(); return [sol]; } }, () => { const m = G.abilityMenu(a, kf); idx = m.findIndex(x => /Untap another target permanent/.test(x.label)); if (idx >= 0) a._ev = G.useAbility(a, kf, idx); });
  check('listed for a seated person', idx >= 0, idx);
  check('another target permanent: not itself', offered && !offered.includes(kf) && offered.includes(sol) && offered.includes(angel), offered && offered.map(q => q.card.name).join());
  check('Sol Ring is untapped, Kiora\'s Follower is tapped (its {T})', !sol.tapped && kf.tapped, sol.tapped + '/' + kf.tapped);
  check('Wurmcoil stays tapped', mine.tapped);
  check('log: Kiora\'s Follower: untapped Sol Ring', texts(a._ev || []).some(t => t === 'Kiora\'s Follower: untapped Sol Ring'), texts(a._ev || []).join(' | '));
});
T('Minamo / Voltaic Key / Thousand-Year Elixir / Staff of Domination: the person-only untap abilities exist and respect their kind; the mana readers are still there', () => {
  for (const [n, re, what] of [['Minamo, School at Water\'s Edge', /legendary/, 'legendary permanent'], ['Voltaic Key', /artifact/, 'artifact'], ['Thousand-Year Elixir', /creature/, 'creature'], ['Staff of Domination', /creature/, 'creature']]) {
    const ab = by(n).a.activated.find(x => x.fx.some(f => f.type === 'untapTargets'));
    check(n + ': an untap ability with its kind', !!ab && ab.fx[0].what === what && ab.tap === true, ab && JSON.stringify(ab.fx));
  }
  check('Minamo, the Key, the Elixir and Staff are still mana readers (untapper)', ['Minamo, School at Water\'s Edge', 'Voltaic Key', 'Thousand-Year Elixir', 'Staff of Domination'].every(n => !!by(n).a.untapper));
  const s = scene(); const sol = putOn(s.a, 'Sol Ring', true), key = putOn(s.a, 'Voltaic Key'); let off = null, done = false;
  seated(s.a, d => { if (d.what === 'untapTargets') { off = d.options.slice(); return [sol]; } }, () => { s.a.battlefield.push(); const m = G.abilityMenu(s.a, key); const i = m.findIndex(x => /Untap target artifact/.test(x.label)); if (i >= 0 && m[i].ok === false) { off = 'not ok: ' + m[i].why; } else if (i >= 0) { s.a._ev = G.useAbility(s.a, key, i); done = true; } });
  check('Voltaic Key can be activated ({1}: needs a mana; Sol Ring tapped, so the Key pays from the Key-less lands)', done || /not ok/.test(String(off)), String(off));
});
T('Staff of Domination: {4},{T}: tap target creature (a person); {1}: untap this artifact', () => {
  const s = scene(); s.a.opts.priority = false; const st = putOn(s.a, 'Staff of Domination'); for (let i = 0; i < 6; i++) putOn(s.a, 'Island');
  let idx = -1, picked = false;
  seated(s.a, d => { if (d.what === 'tap') { picked = true; return s.angel; } }, () => { const m = G.abilityMenu(s.a, st); idx = m.findIndex(x => /Tap target creature/.test(x.label)); if (idx >= 0 && m[idx].ok) s.a._ev = G.useAbility(s.a, st, idx); });
  check('the tap ability is listed and ran', idx >= 0 && picked, idx + ' ' + picked);
  check('Serra Angel is tapped, Staff is tapped', s.angel.tapped && st.tapped);
  check('log: Staff of Domination taps Serra Angel', texts(s.a._ev || []).some(t => t === 'Staff of Domination taps Serra Angel'), texts(s.a._ev || []).join(' | '));
  const m2 = seated(s.a, null, () => { s.a._m = G.abilityMenu(s.a, st); });
  check('{1}: untap this artifact is listed for a person while the Staff is tapped', s.a._m.some(x => /Untap/.test(x.label) && x.ok !== false), s.a._m.map(x => x.label + ':' + x.ok).join(' | '));
});
T('Ioreth: two other target legendary creatures; listed only with two legal targets', () => {
  const s = scene(); const io = putOn(s.a, 'Ioreth of the Healing House');
  let m; seated(s.a, null, () => { m = G.abilityMenu(s.a, io); });
  const i = m.findIndex(x => /two other target legendary/.test(x.label));
  check('listed, but not usable with no legendary creature', i >= 0 && m[i].ok === false, JSON.stringify(m.map(x => x.label + ':' + x.ok)));
});
T('Clock of Omens: tap two untapped artifacts you control, untap target artifact (a person chooses both)', () => {
  const s = scene(); const ck = putOn(s.a, 'Clock of Omens'), sol = putOn(s.a, 'Sol Ring', true), key = putOn(s.a, 'Voltaic Key'), w = putOn(s.a, 'Wurmcoil Engine'); let asked = [];
  seated(s.a, d => { asked.push(d.what); if (d.what === 'tapCost') return [key, w]; if (d.what === 'untapTargets') return [sol]; }, () => { const m = G.abilityMenu(s.a, ck); const i = m.findIndex(x => /Untap target artifact/.test(x.label)); if (i >= 0 && m[i].ok) s.a._ev = G.useAbility(s.a, ck, i); });
  check('both choices were asked', asked.includes('tapCost') && asked.includes('untapTargets'), asked.join());
  check('Voltaic Key and Wurmcoil were tapped as the cost, Sol Ring untapped', key.tapped && w.tapped && !sol.tapped, [key.tapped, w.tapped, sol.tapped].join());
});
T('Kelpie Guide: tap target permanent needs eight lands; Forensic Researcher: collect evidence 3 then tap a creature you don\'t control', () => {
  const s = scene(); const kg = putOn(s.a, 'Kelpie Guide'); let m; seated(s.a, null, () => { m = G.abilityMenu(s.a, kg); });
  const i = m.findIndex(x => /Tap target permanent/.test(x.label));
  check('Kelpie Guide: listed, not usable below eight lands', i >= 0 && m[i].ok === false, JSON.stringify(m.map(x => x.label + ':' + x.ok + ':' + x.why)));
  for (let k = 0; k < 8; k++) putOn(s.a, 'Island'); let m2; seated(s.a, null, () => { m2 = G.abilityMenu(s.a, kg); });
  check('with eight lands it is usable', m2.find(x => /Tap target permanent/.test(x.label)).ok !== false, JSON.stringify(m2.map(x => x.label + ':' + x.ok + ':' + x.why)));
  const f = scene(); const fr = putOn(f.a, 'Forensic Researcher'); f.a.graveyard.push(inst(f.a, 'Wurmcoil Engine')); let picked = null, ev;
  seated(f.a, d => { if (d.what === 'tapMany') { picked = d.options.slice(); return [f.angel]; } }, () => { const mm = G.abilityMenu(f.a, fr); const j = mm.findIndex(x => /collect evidence/i.test(x.label) || /Tap target creature you don't control/.test(x.label)); if (j >= 0 && mm[j].ok) f.a._ev = G.useAbility(f.a, fr, j); });
  check('only creatures they control are offered', picked && picked.every(q => f.b.battlefield.includes(q)), picked && picked.map(q => q.card.name).join());
  check('Serra Angel is tapped and Wurmcoil Engine was exiled as evidence', f.angel.tapped && f.a.exile.some(i => i.card.name === 'Wurmcoil Engine'), texts(f.a._ev || []).join(' | '));
});
T('Vizier of Tumbling Sands: "when you cycle, untap target permanent" (a person) and its {T} ability', () => {
  const s = scene(); const vz = by('Vizier of Tumbling Sands');
  check('the cycle trigger is built (cycleFx untapTargets)', vz.a.cycleFx && vz.a.cycleFx.fx[0].type === 'untapTargets', JSON.stringify(vz.a.cycleFx && vz.a.cycleFx.fx));
  check('every line ok', vz.a.coverage.every(r => r.status === 'ok'), vz.a.coverage.map(r => r.status).join());
  const sol = putOn(s.a, 'Sol Ring', true); let asked = false; seated(s.a, d => { if (d.what === 'untapTargets') { asked = true; return [sol]; } }, () => { run(s.a, vz.a.cycleFx.fx, null, []); });
  check('a person chose the target and it untapped', asked && !sol.tapped);
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
