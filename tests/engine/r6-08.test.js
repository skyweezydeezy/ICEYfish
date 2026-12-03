// R6-08: modal part 2. Cards: Silent Hallcreeper, Teval's Judgment, Breeches Eager Pillager (+ Galadriel: "choose one that hasn't been chosen"),
// Balor, Vindictive Lich, Shadrix Silverquill ("each mode must target a different player"), Kolaghan's Command (the mode sheet hides every mode with no legal target).
// Siege battles (choose an opponent to protect it) are not built here: the engine has no Battle type (see docs/agents/R6-08.md).
// One check per mode each card can appear in: Practice | Goldfish | Duel auto | Duel seated | Pod | Remote.
const NAMES = ['Balor', 'Vindictive Lich', 'Shadrix Silverquill', 'Silent Hallcreeper', "Teval's Judgment", 'Breeches, Eager Pillager', 'Galadriel, Light of Valinor', "Kolaghan's Command", 'Memnite'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, putOn, T } = X;
const mkpod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const trig = (name, kind) => X.by(name).a.triggers.find(t => t.kinds.includes(kind));
const fire = (g, perm, name, kind, ev) => G.applyEffects(g, trig(name, kind).fx, perm, ev || [], null);
const opt = (q, re) => q.options.findIndex(o => re.test(o.name));
const pick = (d, q, re) => { const i = opt(q, re); return i < 0 ? null : d.options[i]; };
const picks = (d, q, ...res) => res.map(re => pick(d, q, re)).filter(Boolean);
const notes = ev => ev.filter(e => e.type === 'note').map(e => e.text).join(' | ');

// ---- the reading
T('parse: Balor / Lich read their three modes, Balor on attack and on death, Breeches has all three modes', () => {
  const bt = X.by('Balor').a.triggers, lt = X.by('Vindictive Lich').a.triggers;
  check('Balor: an attack trigger and a dies trigger, modes draw3,sacArt,handDmg', bt.length === 2 && bt[0].kinds[0] === 'attack' && bt[1].kinds[0] === 'dies' && bt[0].fx[0].keys.join() === 'draw3,sacArt,handDmg', JSON.stringify(bt.map(t => t.fx[0].keys)));
  check('Lich: a dies trigger, modes sac,disc2,lose5', lt.length === 1 && lt[0].fx[0].keys.join() === 'sac,disc2,lose5', JSON.stringify(lt.map(t => t.fx[0].keys)));
  const bm = trig('Breeches, Eager Pillager', 'attackAny').fx[0];
  check('Breeches: Treasure, exile-and-play, can\'t block (three modes, texts alongside)', bm.modes.length === 3 && bm.texts.length === 3 && bm.modes.some(m => m[0].type === 'cantBlockOne'), JSON.stringify(bm.texts));
});

// ---- Silent Hallcreeper
const hall = (g, ev) => { const h = X.putOn(g, 'Silent Hallcreeper'); fire(g, h, 'Silent Hallcreeper', 'combatDamage', ev); return h; };
T('practice (Hallcreeper): a person sees only the modes left that can be played; copy is hidden with no other creature', () => {
  const g = X.bare(3); g.library = g.library.slice(0, 20); const h = X.putOn(g, 'Silent Hallcreeper'); const h0 = g.hand.length; let first = null;
  const qs = X.seated(g, (d, q) => { if (d.kind === 'mode') { if (!first) first = q.options.map(o => o.name); return pick(d, q, /^Draw/) ? [pick(d, q, /^Draw/)] : undefined; } }, () => fire(g, h, 'Silent Hallcreeper', 'combatDamage'));
  check('first sheet: counters + draw only (no creature to copy)', !!first && first.length === 2 && !first.some(n => /copy/i.test(n)), JSON.stringify(first));
  check('drew the card, no counters', g.hand.length === h0 + 1 && !(h.counters > 0), g.hand.length - h0 + ' ' + h.counters);
  X.seated(g, null, () => { fire(g, h, 'Silent Hallcreeper', 'combatDamage'); });
  check('second hit: only counters left, taken (no sheet for a single mode)', h.counters === 2, h.counters);
  X.seated(g, null, () => { fire(g, h, 'Silent Hallcreeper', 'combatDamage'); });
  check('third hit: nothing left that can be done', h.counters === 2 && g.hand.length === h0 + 1);
});
T('practice (Hallcreeper): copy is offered with another creature, and the creature to copy is chosen', () => {
  const g = X.bare(3); g.library = g.library.slice(0, 20); const h = X.putOn(g, 'Silent Hallcreeper'); X.angel(g); X.big(g); let sheet = null, tgt = null;
  h.hallModes = { counters: true, draw: true };
  X.seated(g, (d, q) => { if (d.kind === 'mode') { sheet = q.options.map(o => o.name); return undefined; } if (d.kind === 'target' && d.what === 'hallCopy') { tgt = d.options.map(o => o.card.name); return d.options.find(o => o.card.name === 'Serra Angel'); } }, () => fire(g, h, 'Silent Hallcreeper', 'combatDamage'));
  check('only the copy mode was left: no mode sheet', sheet === null, JSON.stringify(sheet));
  check('the target sheet lists both creatures, the person chose Serra Angel', !!tgt && tgt.length === 2 && h.card.name === 'Serra Angel', JSON.stringify(tgt) + ' ' + h.card.name);
});
T('seated defaults (Hallcreeper): a person who takes every default plays the autopilot\'s game', () => {
  const run = ask => { const g = X.bare(3); g.library = g.library.slice(0, 20); const h = X.putOn(g, 'Silent Hallcreeper'); X.big(g); const go = () => { for (let i = 0; i < 4; i++) fire(g, h, 'Silent Hallcreeper', 'combatDamage'); }; if (ask) X.seated(g, null, go); else go(); return [h.counters, g.hand.length, h.card.name].join(); };
  const a = run(false), p = run(true); check('same counters, hand and copy', a === p, a + ' vs ' + p);
});
T('duel auto (Hallcreeper): the opponent controlling it gets its modes; both seats', () => {
  for (const seat of [0, 1]) { const { a, b } = X.duel(), c = seat ? b : a; c.library = c.library.slice(0, 20); const h = X.putOn(c, 'Silent Hallcreeper'); fire(c, h, 'Silent Hallcreeper', 'combatDamage'); fire(c, h, 'Silent Hallcreeper', 'combatDamage');
    check(`seat ${seat}: counters then a card for the controller`, h.counters === 2 && c.hand.length === 1, h.counters + ' ' + c.hand.length); }
});
T('duel seated (Hallcreeper): the sheet is for the controller\'s seat', () => {
  const { a } = X.duel(); a.library = a.library.slice(0, 20); const h = X.putOn(a, 'Silent Hallcreeper'); let q0 = null; X.seated(a, (d, q) => { if (d.kind === 'mode' && !q0) q0 = q; }, () => fire(a, h, 'Silent Hallcreeper', 'combatDamage'));
  check('mode sheet seat = controller', !!q0 && q0.seat === a.pid, q0 && q0.seat);
});
T('pod (Hallcreeper): works for any seat, a seated person at seat 3 chooses', () => {
  const gs = mkpod(), d = gs[3]; d.library = d.library.slice(0, 20); const h = X.putOn(d, 'Silent Hallcreeper'); let q0 = null;
  X.seated(d, (dd, q) => { if (dd.kind === 'mode') { q0 = q; return [pick(dd, q, /^Draw/)]; } }, () => fire(d, h, 'Silent Hallcreeper', 'combatDamage'));
  check('seat 3\'s sheet, drew a card', !!q0 && q0.seat === d.pid && d.hand.length === 1, q0 && q0.seat);
});

// ---- Teval's Judgment / Breeches / Galadriel: "choose one that hasn't been chosen this turn"
const gyLeave = g => { g.exile.push(g.graveyard.shift()); G.castPhase(g); };
T('practice (Teval): the sheet lists the modes not chosen yet; a person picks the Treasure first', () => {
  const g = X.bare(3); g.library = g.library.slice(0, 20); const tj = X.putOn(g, "Teval's Judgment"); g.graveyard = [X.inst(g, 'Memnite'), X.inst(g, 'Memnite'), X.inst(g, 'Memnite')]; G.castPhase(g); let sheets = [];
  X.seated(g, (d, q) => { if (d.kind === 'mode') { sheets.push(q.options.map(o => o.name)); return sheets.length === 1 ? [pick(d, q, /Treasure/)] : undefined; } }, () => { gyLeave(g); gyLeave(g); });
  check('first sheet: draw / Treasure / Zombie Druid', sheets[0] && sheets[0].length === 3, JSON.stringify(sheets));
  check('the Treasure was made first, the second sheet no longer lists it', X.names(g).includes('Treasure') && sheets[1] && sheets[1].length === 2 && !sheets[1].some(n => /Treasure/.test(n)), JSON.stringify(sheets[1]) + ' ' + X.names(g));
});
T('practice (Teval): with an empty library "draw a card" is not offered', () => {
  const g = X.bare(3); g.library = []; X.putOn(g, "Teval's Judgment"); g.graveyard = [X.inst(g, 'Memnite')]; G.castPhase(g); let sheet = null;
  X.seated(g, (d, q) => { if (d.kind === 'mode') sheet = q.options.map(o => o.name); }, () => gyLeave(g));
  check('Treasure and Zombie only', !!sheet && sheet.length === 2 && !sheet.some(n => /Draw/.test(n)), JSON.stringify(sheet));
});
T('seated defaults (Teval, Breeches, Galadriel): every default plays the autopilot\'s game', () => {
  const runT = ask => { const g = X.bare(3); g.library = g.library.slice(0, 20); X.putOn(g, "Teval's Judgment"); g.graveyard = [1, 2, 3].map(() => X.inst(g, 'Memnite')); G.castPhase(g); const go = () => { gyLeave(g); gyLeave(g); gyLeave(g); }; if (ask) X.seated(g, null, go); else go(); return g.hand.length + '/' + X.names(g); };
  check("Teval's Judgment", runT(false) === runT(true), runT(false) + ' vs ' + runT(true));
  const runB = ask => { const { a, b } = X.duel(); a.library = a.library.slice(0, 20); const br = X.putOn(a, 'Breeches, Eager Pillager'); X.angel(b); const go = () => { for (let i = 0; i < 3; i++) fire(a, br, 'Breeches, Eager Pillager', 'attackAny'); }; if (ask) X.seated(a, null, go); else go(); return X.names(a) + '|' + a.exile.length + '|' + b.battlefield.map(p => p.cantBlockTurn != null).join(); };
  check('Breeches, Eager Pillager', runB(false) === runB(true), runB(false) + ' vs ' + runB(true));
});
T('practice + duel seated (Breeches): the sheet hides "can\'t block" with no creature and exile with an empty library; with a creature it is offered and aimed', () => {
  const g = X.bare(3); g.library = []; const br = X.putOn(g, 'Breeches, Eager Pillager'); let s1 = null; X.seated(g, (d, q) => { if (d.kind === 'mode') s1 = q.options.map(o => o.name); }, () => fire(g, br, 'Breeches, Eager Pillager', 'attackAny'));
  check('empty library + only Breeches: Treasure and "can\'t block" (Breeches itself is a creature)', s1 === null || (s1.length === 2 && !s1.some(n => /Exile/.test(n))), JSON.stringify(s1));
  const { a, b } = X.duel(); a.library = a.library.slice(0, 20); const br2 = X.putOn(a, 'Breeches, Eager Pillager'), ang = X.angel(b); let s2 = null;
  X.seated(a, (d, q) => { if (d.kind === 'mode') { s2 = q.options.map(o => o.name); return [pick(d, q, /can't block/)]; } if (d.kind === 'target' && d.what === 'cantBlock') return d.options.find(o => o === ang); }, () => fire(a, br2, 'Breeches, Eager Pillager', 'attackAny'));
  check('three modes listed, the opponent\'s creature can\'t block', !!s2 && s2.length === 3 && ang.cantBlockTurn != null, JSON.stringify(s2));
});
T('duel auto + pod (Teval / Breeches / Galadriel): the controller is any seat', () => {
  for (const seat of [0, 1]) { const { a, b } = X.duel(), c = seat ? b : a; c.library = c.library.slice(0, 20); X.putOn(c, "Teval's Judgment"); c.graveyard = [X.inst(c, 'Memnite'), X.inst(c, 'Memnite')]; G.castPhase(c); gyLeave(c); gyLeave(c);
    check(`Teval, seat ${seat}: a card, then a Treasure`, c.hand.length === 1 && X.names(c).includes('Treasure'), c.hand.length + ' ' + X.names(c)); }
  const gs = mkpod(), d = gs[2]; d.library = d.library.slice(0, 20); const br = X.putOn(d, 'Breeches, Eager Pillager'); X.angel(gs[0]); X.angel(gs[1]);
  X.seated(d, null, () => { fire(d, br, 'Breeches, Eager Pillager', 'attackAny'); fire(d, br, 'Breeches, Eager Pillager', 'attackAny'); });
  check('pod, seat 2 Breeches: Treasure, then the exile-and-play mode (two different modes this turn)', X.names(d).includes('Treasure') && br.unchosen && br.unchosen.used.length === 2, X.names(d) + ' ' + JSON.stringify(br.unchosen));
  const gal = X.bare(3); gal.library = gal.library.slice(0, 20); const gp = X.putOn(gal, 'Galadriel, Light of Valinor'); let sh = null;
  X.seated(gal, (dd, q) => { if (dd.kind === 'mode') sh = q.options.map(o => o.name); }, () => { G.applyEffects(gal, X.by('Galadriel, Light of Valinor').a.triggers[0].fx, gp, [], X.putOn(gal, 'Memnite')); });
  check('Galadriel (same engine): a sheet or the forced mode, no crash', sh === null || sh.length >= 2, JSON.stringify(sh));
});

// ---- Balor / Vindictive Lich: each mode a different player
const OPP = (n, setup) => { const { a, b } = X.duel(); setup && setup(a, b); return { a, b }; };
const die = (g, perm, ev) => { G.leavePerm(g, perm, ev || [], 'graveyard'); G.flushLeaves(g, ev || []); };
T('duel auto (Lich): the dying Lich takes five life from the opponent; either seat controls it', () => {
  for (const seat of [0, 1]) { const { a, b } = X.duel(), c = seat ? b : a, o = seat ? a : b; const l = X.putOn(c, 'Vindictive Lich'), ev = []; X.angel(o); const l0 = o.life; die(c, l, ev);
    check(`Lich, controller seat ${seat}: the other player loses 5`, l0 - o.life === 5 && /loses 5 life/.test(notes(ev)), l0 - o.life + ' ' + notes(ev)); }
});
T('duel seated (Lich): the sheet lists the three modes, a person picks the sacrifice, the opponent gives up the Angel', () => {
  const { a, b } = X.duel(); const ang = X.angel(b), l = X.putOn(a, 'Vindictive Lich'); let q0 = null;
  X.seated(a, (d, q) => { if (d.kind === 'mode') { q0 = q; return [pick(d, q, /sacrifices a creature/)]; } }, () => die(a, l));
  check('three modes on the sheet, for the controller', !!q0 && q0.options.length === 3 && q0.seat === a.pid, q0 && q0.options.map(o => o.name).join(' / '));
  check('the opponent sacrificed Serra Angel and kept its life', !b.battlefield.includes(ang) && b.life === 40, X.names(b) + ' ' + b.life);
  const p1 = (() => { const t = OPP(0); const l2 = X.putOn(t.a, 'Vindictive Lich'); X.angel(t.b); X.seated(t.a, null, () => die(t.a, l2)); return t.b.life; })(), p2 = (() => { const t = OPP(0); const l2 = X.putOn(t.a, 'Vindictive Lich'); X.angel(t.b); die(t.a, l2); return t.b.life; })();
  check('every default = the autopilot (five life)', p1 === p2 && p2 === 35, p1 + ' vs ' + p2);
});
T('duel seated (Balor): attack and death triggers; a person chooses the artifact sacrifice; the hand-size damage default', () => {
  const { a, b } = X.duel(); const sol = X.putOn(b, 'Sol Ring'), bal = X.putOn(a, 'Balor'); let n = 0;
  X.seated(a, (d, q) => { if (d.kind === 'mode') { n++; return [pick(d, q, /nontoken artifact/)]; } }, () => fire(a, bal, 'Balor', 'attack'));
  check('Sol Ring sacrificed on attack', n === 1 && !b.battlefield.includes(sol), n + ' ' + X.names(b));
  b.hand.push(X.inst(b, 'Memnite'), X.inst(b, 'Memnite'), X.inst(b, 'Memnite')); const l0 = b.life; const ev = []; fire(a, bal, 'Balor', 'dies', ev);
  check('on death the autopilot deals damage equal to the hand (3)', l0 - b.life === 3 && /3 damage/.test(notes(ev)), l0 - b.life + ' ' + notes(ev));
});
T('duel auto (Balor): attack and death triggers hit the other player; either seat controls it', () => {
  for (const seat of [0, 1]) { const { a, b } = X.duel(), c = seat ? b : a, o = seat ? a : b; const bal = X.putOn(c, 'Balor'); o.hand.push(X.inst(o, 'Memnite'), X.inst(o, 'Memnite')); const l0 = o.life, ev = [];
    fire(c, bal, 'Balor', 'attack', ev); check(`Balor attack, controller seat ${seat}: damage equal to the opponent's hand (2)`, l0 - o.life === 2 && /2 damage/.test(notes(ev)), l0 - o.life + ' ' + notes(ev));
    const ev2 = []; fire(c, bal, 'Balor', 'dies', ev2); check(`Balor dies, controller seat ${seat}: the same mode again, from the other player's hand`, l0 - o.life === 4, l0 - o.life); }
});
T('practice + goldfish (Balor / Lich): with no opponent they do nothing and never throw', () => {
  const g = X.bare(3); const l = X.putOn(g, 'Vindictive Lich'), bal = X.putOn(g, 'Balor'); let ok = true, why = '';
  try { X.seated(g, null, () => { fire(g, bal, 'Balor', 'attack'); die(g, l); }); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('Practice: no sheet, no effect, no throw', ok, why);
  let ok2 = true, w2 = ''; try { for (let i = 0; i < 40; i++) G.simulate(X.deck, { turns: 10, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }, 700 + i); } catch (e) { ok2 = false; w2 = String(e.stack).split('\n').slice(0, 3).join(' | '); }
  check('Goldfish: 40 simulated games with all the cards, no throw', ok2, w2);
});
T('pod (Lich): three modes go to three different opponents; a seated person assigns them, defaults split them too', () => {
  const gs = mkpod(), [a, b, c, d] = gs; const l = X.putOn(a, 'Vindictive Lich'); [b, c, d].forEach(x => X.angel(x)); c.hand.push(X.inst(c, 'Memnite'), X.inst(c, 'Memnite')); const cl = [b, c, d].map(x => x.life); let pl = 0, modeSheet = null;
  X.seated(a, (dd, q) => { if (dd.kind === 'mode') { modeSheet = q; return dd.options.slice(); } if (dd.kind === 'player' && dd.what === 'diffMode') { pl++; const want = /sacrifices a creature/.test(dd.title) ? b : /discards two/.test(dd.title) ? c : d; return dd.options.find(o => o === want); } }, () => die(a, l));
  check('all three modes chosen, one sheet per mode with a choice (2: the last has one player left)', !!modeSheet && modeSheet.max === 3 && pl === 2, modeSheet && modeSheet.max + ' ' + pl);
  check('b sacrificed its Angel, c discarded both cards, d lost 5', !b.battlefield.some(p => p.card.name === 'Serra Angel') && c.hand.length === 0 && d.life === cl[2] - 5, X.names(b) + ' ' + c.hand.length + ' ' + d.life);
  const g2 = mkpod(), l2 = X.putOn(g2[0], 'Vindictive Lich'); g2.slice(1).forEach(x => X.angel(x)); g2[2].hand.push(X.inst(g2[2], 'Memnite'), X.inst(g2[2], 'Memnite')); const ev = []; die(g2[0], l2, ev);
  const hit = g2.slice(1).filter((x, i) => x.life < 40 || x.hand.length < 2 || !x.battlefield.some(p => p.card.name === 'Serra Angel')).length;
  check('autopilot in a pod: modes land on different opponents (at least two are affected, nobody twice over)', hit >= 2 && g2.slice(1).every(x => 40 - x.life <= 5), notes(ev));
});
T('pod (Balor): attack trigger across opponents, the farthest opponent can be chosen', () => {
  const gs = mkpod(), [a, b, c, d] = gs; const bal = X.putOn(a, 'Balor'); const sol = X.putOn(d, 'Sol Ring'); let opts = null;
  X.seated(a, (dd, q) => { if (dd.kind === 'mode') return [pick(dd, q, /nontoken artifact/)]; if (dd.kind === 'player' && dd.what === 'diffMode') { opts = dd.options.length; return dd.options.find(o => o === d); } }, () => fire(a, bal, 'Balor', 'attack'));
  check('all three opponents offered, the farthest one sacrificed Sol Ring', opts === 3 && !d.battlefield.includes(sol), opts + ' ' + X.names(d));
});

// ---- Shadrix Silverquill: you may choose two modes, each for a different player
T('duel seated (Shadrix): a person chooses two modes and who gets them; defaults = the autopilot', () => {
  const run = ask => { const { a, b } = X.duel(); a.library = a.library.slice(0, 20); b.library = b.library.slice(0, 20); const s = X.putOn(a, 'Shadrix Silverquill'); const go = () => fire(a, s, 'Shadrix Silverquill', 'combat'); if (ask) X.seated(a, null, go); else go(); return [X.names(a), b.hand.length, b.life].join('|'); };
  const au = run(false), pe = run(true); check('every default plays the autopilot\'s two modes', au === pe, au + ' vs ' + pe);
  const { a, b } = X.duel(); a.library = a.library.slice(0, 20); b.library = b.library.slice(0, 20); const s = X.putOn(a, 'Shadrix Silverquill'); X.putOn(b, 'Memnite'); let may = 0, msheet = null;
  X.seated(a, (d, q) => { if (d.kind === 'may') { may++; return true; } if (d.kind === 'mode') { msheet = q; return picks(d, q, /Inkling/, /\+1\/\+1 counter/); } if (d.kind === 'player' && d.what === 'diffMode') return d.options.find(o => o === b); }, () => fire(a, s, 'Shadrix Silverquill', 'combat'));
  check('asked once, an exact-two sheet', may === 1 && !!msheet && msheet.max === 2 && msheet.min === 2, may + ' ' + (msheet && msheet.min + '/' + msheet.max));
  check('the opponent got the Inkling (first mode sheet picked them), I got the counters (the only player left)', b.battlefield.some(p => p.card.name === 'Inkling') && s.counters >= 1, X.names(b) + ' ' + s.counters);
});
T('pod + auto (Shadrix): any of the three opponents can be the other target', () => {
  const gs = mkpod(), [a, b, c, d] = gs; [a, b, c, d].forEach(x => { x.library = x.library.slice(0, 20); }); const s = X.putOn(a, 'Shadrix Silverquill'); let opts = null;
  X.seated(a, (dd, q) => { if (dd.kind === 'may') return true; if (dd.kind === 'mode') return picks(dd, q, /draws a card and loses/, /\+1\/\+1 counter/); if (dd.kind === 'player' && dd.what === 'diffMode' && !opts) { opts = dd.options.length; return dd.options.find(o => o === d); } }, () => fire(a, s, 'Shadrix Silverquill', 'combat'));
  check('four players offered, the farthest drew a card and lost 1, I got counters', opts === 4 && d.hand.length === 1 && d.life === 39, opts + ' ' + d.hand.length + ' ' + d.life);
  const g2 = mkpod(); const s2 = X.putOn(g2[0], 'Shadrix Silverquill'); let ok = true, why = ''; try { fire(g2[0], s2, 'Shadrix Silverquill', 'combat'); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('autopilot in a pod: no crash', ok, why);
});

// ---- the modal sheet hides every mode with no legal target (Kolaghan's Command)
T('duel seated (Kolaghan\'s Command): destroy-artifact and return-creature are not offered with nothing to hit or return', () => {
  const sheet = (setup) => { const { a, b } = X.duel(); a.library = a.library.slice(0, 20); setup(a, b); let names = null; X.seated(a, (d, q) => { if (d.kind === 'mode') { names = q.options.map(o => o.name); return undefined; } }, () => X.cast(a, "Kolaghan's Command", true)); return names; };
  const lands = g => X.lands(g, 3, 'Swamp');
  const s1 = sheet((a, b) => { lands(a); a.graveyard.push(X.inst(a, 'Memnite')); });
  check('creature in graveyard, no artifact: return / discard / damage, no destroy-artifact', !!s1 && s1.length === 3 && !s1.some(n => /artifact/i.test(n)), JSON.stringify(s1));
  const s2 = sheet((a, b) => { lands(a); X.putOn(b, 'Sol Ring'); });
  check('an artifact, empty graveyard: no return-creature', !!s2 && s2.length === 3 && !s2.some(n => /Return/i.test(n)), JSON.stringify(s2));
  const s3 = sheet((a, b) => { lands(a); X.putOn(b, 'Sol Ring'); a.graveyard.push(X.inst(a, 'Memnite')); });
  check('both available: all four modes', !!s3 && s3.length === 4, JSON.stringify(s3));
  const gs = mkpod(); const p = gs[0]; X.lands(p, 3, 'Swamp'); X.putOn(gs[3], 'Sol Ring'); let names = null;
  X.seated(p, (d, q) => { if (d.kind === 'mode') { names = q.options.map(o => o.name); } }, () => X.cast(p, "Kolaghan's Command", true));
  check('pod: an artifact on the farthest opponent counts (destroy offered; return hidden)', !!names && names.some(n => /artifact/i.test(n)) && !names.some(n => /Return/i.test(n)), JSON.stringify(names));
});

// ---- Duel auto: whole matches, both seats, the cards in both decks
T('duel auto: matches with every card in both decks play on', () => {
  let ok = true, why = '', n = 0; try { for (let i = 0; i < 12; i++) G.playMatch(X.deck, X.deck, { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 }, 90 + i, i % 2 === 0, (g, t, ev) => { n += ev.filter(e => e.type === 'note' && /Lich|Balor|Shadrix|Hallcreeper|Teval|Breeches|Galadriel/.test(e.text || '')).length; }, null); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 3).join(' | '); }
  check('12 matches, no throw', ok, why);
});

// ---- Remote: two devices; the mode sheet goes to the controller's device, the other device waits for the answer and ends identical
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const SC = [
    ['Vindictive Lich', (actor, gs) => { X.angel(gs[1 - actor]); X.putOn(gs[actor], 'Vindictive Lich'); return g2 => die(g2[actor], g2[actor].battlefield.find(p => p.card.name === 'Vindictive Lich')); }, (gs, actor) => gs[1 - actor].life === 35],
    ['Silent Hallcreeper', (actor, gs) => { gs[actor].library = gs[actor].library.slice(0, 20); X.putOn(gs[actor], 'Silent Hallcreeper'); X.angel(gs[actor]); return g2 => fire(g2[actor], g2[actor].battlefield.find(p => p.card.name === 'Silent Hallcreeper'), 'Silent Hallcreeper', 'combatDamage'); }, (gs, actor) => gs[actor].battlefield.some(p => p.card.name === 'Silent Hallcreeper' && p.counters >= 2) || gs[actor].hand.length === 1],
    ["Teval's Judgment", (actor, gs) => { gs[actor].library = gs[actor].library.slice(0, 20); X.putOn(gs[actor], "Teval's Judgment"); gs[actor].graveyard = [X.inst(gs[actor], 'Memnite'), X.inst(gs[actor], 'Memnite')]; G.castPhase(gs[actor]); return g2 => gyLeave(g2[actor]); }, (gs, actor) => gs[actor].hand.length === 1 || gs[actor].battlefield.some(p => p.card.name === 'Treasure')],
    ['Breeches', (actor, gs) => { gs[actor].library = gs[actor].library.slice(0, 20); X.putOn(gs[actor], 'Breeches, Eager Pillager'); X.angel(gs[1 - actor]); return g2 => fire(g2[actor], g2[actor].battlefield.find(p => p.card.name === 'Breeches, Eager Pillager'), 'Breeches, Eager Pillager', 'attackAny'); }, 0],
    ['Balor', (actor, gs) => { X.putOn(gs[actor], 'Balor'); X.putOn(gs[1 - actor], 'Sol Ring'); gs[1 - actor].hand.push(X.inst(gs[1 - actor], 'Memnite')); return g2 => fire(g2[actor], g2[actor].battlefield.find(p => p.card.name === 'Balor'), 'Balor', 'attack'); }, 0],
    ['Shadrix', (actor, gs) => { gs[actor].library = gs[actor].library.slice(0, 20); gs[1 - actor].library = gs[1 - actor].library.slice(0, 20); X.putOn(gs[actor], 'Shadrix Silverquill'); return g2 => fire(g2[actor], g2[actor].battlefield.find(p => p.card.name === 'Shadrix Silverquill'), 'Shadrix Silverquill', 'combat'); }, 0],
  ];
  for (const actor of [0, 1]) for (const [n, setup, ok] of SC) {
    try {
      const build = () => { const { a, b } = X.duel(); const gs = [a, b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; X.small(gs[actor]); const go = setup(actor, gs); return { gs, go }; };
      let act = null; const r = await remote(() => { const b = build(); act = b.go; return b; }, gs => { act(gs); }, q => q.kind === 'mode' ? (q.options && q.options.length ? q.options.slice(0, Math.max(1, q.min || 1)) : 'auto') : q.kind === 'may' ? true : 'auto');
      check(`${n} Remote (seat ${actor} controls): both devices end identical, no desync, no hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(`${n} Remote (seat ${actor}): a mode or may sheet was asked at all`, n === 'Breeches' || r.log.some(l => /:(mode|may)$/.test(l)), r.log.join(' '));
      check(`${n} Remote (seat ${actor}): any mode sheet went to the controller's device only`, !r.log.some(l => l === (1 - actor) + ':mode'), r.log.join(' '));
    } catch (e) { check(`${n} remote (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
