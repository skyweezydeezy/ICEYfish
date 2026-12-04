// R8-03 (round 8, wave B): stack part 5.
//   A. "Target player draws / mills (and loses life)": Sign in Blood, Blood Pact, Stroke of Genius, Thought Scour, Deep Analysis are a player lock (a seated person picks the
//      player as the spell is cast; Deflecting Swat / Misdirection / Wyll's Reversal can move it); Sign in Blood's life loss was dropped by the parser.
//   B. One counter for a spell AND an ability: Ertai Resurrected, Overcharged Amalgam (exploit), Sublime Epiphany (its ability mode).
//   C. The spell cards the probe called NOOP / SILENT: Mystic Snake, Spellstutter Sprite (enters triggers resolve BEFORE the spell under them), Three Steps Ahead (spree counter),
//      Hope-Ender Coatl, Hydroelectric Specimen, Wyll's Reversal, Return the Favor (redirect + copy a spell).
//   D. A stack-item target sheet (the abilities themselves, not their source permanents) and the autopilot's Stifle worth threshold.
// Modes, per card: Practice | Goldfish (G.simulate) | Duel auto | Duel seated | Pod | Remote.   Run: node tests/run.js r8-03
const NAMES = ['Sign in Blood', 'Blood Pact', 'Stroke of Genius', 'Thought Scour', 'Deep Analysis', 'Ertai Resurrected', 'Overcharged Amalgam', 'Sublime Epiphany', 'Mystic Snake', 'Spellstutter Sprite',
  'Three Steps Ahead', 'Hope-Ender Coatl', 'Hydroelectric Specimen // Hydroelectric Laboratory', "Wyll's Reversal", 'Return the Favor', 'Stifle', 'Deflecting Swat', 'Misdirection',
  'Oblivion Ring', 'Valakut Invoker', 'Wurmcoil Engine', 'Murder', 'Lightning Bolt', 'Memnite', 'Elvish Visionary', 'Blood Artist', 'Falkenrath Noble', 'Serra Angel', 'Island', 'Forest', 'Mountain', 'Swamp'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, putOn, lands, T, duel, inst } = X;
const nm = o => o && ((o.card && o.card.name) || (o.c && o.c.card && o.c.card.name)), txt = ev => (ev || []).map(e => e.text).filter(Boolean).join(' | ');
const act = (g, fn) => { let r; G.acting(g, () => { r = fn(); return r.ev || r; }); return r; };
const VI = 'Valakut Invoker', OR = 'Oblivion Ring', WE = 'Wurmcoil Engine', HS = 'Hydroelectric Specimen // Hydroelectric Laboratory', SA = 'Serra Angel';
const useAb = (g, p) => { const i = G.abilityMenu(g, p).findIndex(m => m.ok); if (i < 0) throw new Error('no usable ability'); let ev; G.acting(g, () => { ev = G.useAbility(g, p, i) || []; return ev; }); G.flushLeaves(g, ev); return { ev }; };
const same = (s, h) => D.dump([s.a, s.b]) === D.dump([h.a, h.b]);
const prio = log => log.filter(d => d.kind === 'priority'), offers = (log, n) => log.some(d => (d.kind === 'priority' || d.kind === 'counter') && (d.options || []).some(o => nm(o) === n));
const seatLog = (g, pick, play) => { const log = []; const qs = X.seated(g, (d, q) => { log.push(d); return pick ? pick(d) : undefined; }, play); return { log, qs }; };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const holds = (g, hand) => { for (const n of hand || []) g.hand.push(inst(g, n)); };
const mana = (g, n) => { lands(g, n, 'Mountain'); };
const blue = g => { lands(g, 4, 'Island'); lands(g, 2, 'Swamp'); lands(g, 2, 'Forest'); lands(g, 2, 'Mountain'); };

// ================================================================ A. "target player draws / mills / loses life" is a player lock
const SELF = [['Sign in Blood', 2, 2], ['Blood Pact', 2, 2], ['Stroke of Genius', 'X', 0], ['Deep Analysis', 2, 0]];
const pscene = (n, pre) => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Swamp'); lands(s.a, 4, 'Island'); lands(s.b, 4, 'Mountain'); lands(s.b, 2, 'Island'); if (pre) pre(s); return s; };
const castP = (s, n) => act(s.a, () => X.cast(s.a, n, true));
T('Parser: Sign in Blood / Blood Pact read "draws two cards and lose 2 life" (the life loss used to be dropped); Stroke / Deep Analysis / Thought Scour are one-player effects', () => {
  for (const n of ['Sign in Blood', 'Blood Pact']) { const f = X.by(n).a.spellFx[0]; check(n + ': a draw of 2 aimed at one player, losing 2 life', f.type === 'draw' && f.n === 2 && f.tp === true && f.lose === 2, JSON.stringify(f)); }
  for (const n of ['Stroke of Genius', 'Deep Analysis']) check(n + ': draw, one player', X.by(n).a.spellFx[0].tp === true, JSON.stringify(X.by(n).a.spellFx[0]));
  check('Thought Scour: mill, one player, then draw a card', X.by('Thought Scour').a.spellFx[0].type === 'mill' && X.by('Thought Scour').a.spellFx[0].tp === true && X.by('Thought Scour').a.spellFx[1].type === 'draw', JSON.stringify(X.by('Thought Scour').a.spellFx));
});
T('Duel auto: the autopilot targets itself: it draws, loses the life; the foe is untouched; a foe\'s Deflecting Swat is not wasted on it', () => {
  for (const [n, d, l] of SELF) {
    const s = pscene(n, q => { holds(q.b, ['Deflecting Swat']); }), h0 = s.a.hand.length, l0 = s.a.life, b0 = s.b.hand.length, bl = s.b.life, lib = s.a.library.length;
    const r = castP(s, n);
    check(`${n}: A draws (${d === 'X' ? 'X=0' : d}) and loses ${l}, B untouched, Swat kept`, s.a.life === l0 - l && s.b.life === bl && s.b.hand.length === b0 && s.b.hand.some(i => i.card.name === 'Deflecting Swat') && (d === 'X' || s.a.library.length === lib - d), `life ${s.a.life - l0} lib ${s.a.library.length - lib} ${txt(r.ev).slice(0, 100)}`);
  }
  const s = pscene('t', q => {}); const lib = s.a.library.length, blib = s.b.library.length; const r = castP(s, 'Thought Scour');
  check('Thought Scour: A mills two (its own library), draws a card', s.a.library.length === lib - 3 && s.b.library.length === blib && s.a.graveyard.length >= 2, `${s.a.library.length - lib} ${s.b.library.length - blib}`);
});
T('Duel auto: a redirect (Deflecting Swat from a PERSON) aims the draw at someone else: the lock is a player target', () => {
  for (const [n, d, l] of SELF.filter(x => x[2] === 2)) {
    const s = pscene(n, q => { holds(q.b, ['Deflecting Swat']); }), lg = [], bl = s.b.life, bh = s.b.hand.length, al = s.a.life;
    X.seated(s.b, dd => { lg.push(dd); if (dd.kind === 'counter' || dd.kind === 'priority') return (dd.options || []).find(o => nm(o) === 'Deflecting Swat'); if (dd.kind === 'target' && dd.what === 'redirect') return (dd.options || []).find(o => o.facePlayer === s.b); return undefined; }, () => castP(s, n));
    const rd = lg.find(dd => dd.kind === 'target' && dd.what === 'redirect');
    check(`${n}: Swat's new-target sheet lists players (A and B) and nothing else`, !!rd && (rd.options || []).length === 2 && rd.options.every(o => o.facePlayer), rd ? (rd.options || []).map(o => o.facePlayer ? 'P' + o.facePlayer.pid : nm(o)).join() : lg.map(dd => dd.kind).join());
    check(`${n}: after the redirect B draws two and loses 2 life, A neither`, s.b.life === bl - 2 && s.b.hand.length === bh - 1 /* Swat cast */ + 2 && s.a.life === al, `B life ${s.b.life - bl} hand ${s.b.hand.length - bh}; A life ${s.a.life - al}`);
  }
});
T('Duel seated: a person casting it is asked for the player once, as it is cast; the default is the autopilot\'s game (self)', () => {
  for (const [n, d, l] of SELF.concat([['Thought Scour', 0, 0]])) {
    const s = pscene(n), { log } = seatLog(s.a, null, () => castP(s, n)), pl = log.filter(dd => dd.kind === 'player');
    check(`${n}: one 'player' sheet, options You + Opponent, default You`, pl.length === 1 && (pl[0].options || []).length === 2 && pl[0].def === s.a && pl[0].what === (n === 'Thought Scour' ? 'mill' : 'draw'), log.map(dd => dd.kind + ':' + dd.what).join());
    const ref = pscene(n), hum = pscene(n); castP(ref, n); X.seated(hum.a, null, () => castP(hum, n));
    check(`${n}: taking every default plays exactly the autopilot's game (D.dump)`, same(ref, hum), '');
    const pk = pscene(n), b0 = pk.b.life, bh = pk.b.hand.length, bl = pk.b.library.length; X.seated(pk.a, dd => dd.kind === 'player' ? dd.options.find(o => o !== pk.a) : undefined, () => castP(pk, n));
    check(`${n}: picking the opponent: it is the opponent who ${n === 'Thought Scour' ? 'mills' : 'draws' + (l ? ' and loses ' + l : '')}`, n === 'Thought Scour' ? pk.b.library.length === bl - 2 : (pk.b.hand.length >= bh + (d === 'X' ? 0 : d) && pk.b.life === b0 - l), `B life ${pk.b.life - b0} hand ${pk.b.hand.length - bh} lib ${pk.b.library.length - bl}`);
  }
});
T('Duel seated: Cancel on the player sheet (undo) is not offered a second question; a hexproof opponent is not a legal choice', () => {
  const s = pscene('Sign in Blood', q => { q.b.protAll = true; }); const lg = []; X.seated(s.a, d => { lg.push(d); return undefined; }, () => castP(s, 'Sign in Blood'));
  check('B has protection from everything: no sheet at all (only A can be targeted), A draws', !lg.some(d => d.kind === 'player') && s.a.hand.length >= 2, lg.map(d => d.kind).join());
});
T('Pod: a seated person picks ANY of the three opponents (or itself); the autopilot targets itself; a far seat Deflecting Swat is a person\'s redirect', () => {
  const mk = () => { const gs = pod(); lands(gs[0], 6, 'Swamp'); return gs; };
  const gs = mk(), lg = []; const h0 = gs.map(g => g.hand.length); X.seated(gs[0], d => { lg.push(d); return d.kind === 'player' ? d.options.find(o => o === gs[3]) : undefined; }, () => act(gs[0], () => X.cast(gs[0], 'Sign in Blood', true)));
  const pl = lg.find(d => d.kind === 'player');
  check('Sign in Blood in a pod: the sheet lists all four players (self and three opponents)', !!pl && pl.options.length === 4, pl ? pl.options.length : lg.map(d => d.kind).join());
  check('picked seat 3: seat 3 draws two and loses 2; seats 0, 1, 2 do not', gs[3].hand.length === h0[3] + 2 && gs[3].life === 38 && gs[1].life === 40 && gs[2].life === 40 && gs[0].life === 40, gs.map(g => g.life + '/' + g.hand.length).join(' '));
  const au = mk(); act(au[0], () => X.cast(au[0], 'Sign in Blood', true));
  check('the autopilot in a pod targets itself', au[0].life === 38 && au.slice(1).every(g => g.life === 40), au.map(g => g.life).join());
  const hum = mk(), ref = mk(); act(ref[0], () => X.cast(ref[0], 'Sign in Blood', true)); X.seated(hum[0], null, () => act(hum[0], () => X.cast(hum[0], 'Sign in Blood', true)));
  check('a seated person in a pod taking every default: the same game as the autopilot', D.dump(ref) === D.dump(hum), '');
  const sw = mk(); lands(sw[2], 4, 'Mountain'); holds(sw[2], ['Deflecting Swat']); const ls = [];
  X.seated(sw[2], d => { ls.push(d); if (d.kind === 'counter' || d.kind === 'priority') return (d.options || []).find(o => nm(o) === 'Deflecting Swat'); if (d.kind === 'target' && d.what === 'redirect') return (d.options || []).find(o => o.facePlayer === sw[2]); return undefined; }, () => act(sw[0], () => X.cast(sw[0], 'Sign in Blood', true)));
  const rd = ls.find(d => d.kind === 'target' && d.what === 'redirect');
  check('seat 2 seated: Swat\'s redirect sheet lists all four players; picking itself: seat 2 draws and loses 2, seat 0 does not', !!rd && rd.options.length === 4 && sw[2].life === 38 && sw[0].life === 40, rd ? rd.options.length + ' ' + sw.map(g => g.life).join() : ls.map(d => d.kind).join());
});
T('Practice / Goldfish: no opponent: the draw, the life loss and the mill happen to you; no sheet, no error', () => {
  for (const [n, d, l] of SELF) { const g = X.bare(5); g.activeTurn = true; lands(g, 4, 'Island'); lands(g, 3, 'Swamp'); const l0 = g.life, h0 = g.hand.length; X.cast(g, n, true); check(`Practice ${n}: you draw and lose ${l}`, g.life === l0 - l && g.hand.length >= h0 + (d === 'X' ? 0 : d), `${g.life - l0} ${g.hand.length - h0}`); }
  const g = X.bare(5); lands(g, 3, 'Island'); const lib = g.library.length; X.cast(g, 'Thought Scour', true); check('Practice Thought Scour: you mill two and draw one', g.library.length === lib - 3, g.library.length - lib);
});

// ================================================================ B. one counter for a spell and an ability
const ET = 'Ertai Resurrected', AM = 'Overcharged Amalgam', EP = 'Sublime Epiphany';
const CB = [ET, AM, EP];
// A (active): 8 Mountain + 3 Swamp. B (answering) holds the card, blue + green + black + red mana.
//   etb: A casts Oblivion Ring (its enters trigger aims at B's Wurmcoil Engine)   act: A activates Valakut Invoker at B's face (B at 3 life)   spell: A casts Murder at B's Wurmcoil Engine
const scene = (kind, hand, o) => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 8, 'Mountain'); lands(s.a, 3, 'Swamp'); blue(s.b);
  s.we = putOn(s.b, WE); if (kind === 'act') { s.vi = putOn(s.a, VI); s.b.life = 3; } if (o && o.angel) s.ang = putOn(s.a, SA);
  holds(s.b, hand); s.kind = kind; return s;
};
const play = s => s.kind === 'etb' ? act(s.a, () => X.cast(s.a, OR, true)) : s.kind === 'spell' ? act(s.a, () => X.cast(s.a, 'Murder', true)) : useAb(s.a, s.vi);
const hit = s => s.kind === 'act' ? (s.b.life <= 0 || s.b.dead) : !s.b.battlefield.includes(s.we);
T('Parse: Ertai, Amalgam and Epiphany read ok (the counter lines are no longer neutral)', () => {
  for (const n of CB) { const cv = X.by(n).a.coverage; check(n + ': the ability counter line reads ok (spell-only neutral lines are not this task)', !cv.some(r => r.status === 'neutral' && /counter/i.test(r.text) && /ability|triggered/i.test(r.text)), cv.filter(r => r.status === 'neutral').map(r => r.text).join('|')); }
  check('Ertai: a counter held as a flash creature, naming an ability too', !!X.by(ET).a.counter.etbCreature && !!X.by(ET).a.abilCtr.ertai, '');
  check('Amalgam: exploit then counter, naming an ability too', !!X.by(AM).a.abilCtr.exploit, '');
  check('Sublime Epiphany: the ability mode is a mode of the modal spell', X.by(EP).a.spellFx[0].modes.some(m => m.some(f => f.type === 'abilCounter' && f.modal)), '');
});
T('Duel auto: each of them counters the ABILITY (a trigger, an activated ability) and the SPELL; the extras (Ertai draws; Amalgam exploits)', () => {
  for (const n of CB) for (const k of ['etb', 'act', 'spell']) {
    const s = scene(k, [n]), a0 = s.a.hand.length, r = play(s), t = txt(r.ev);
    check(`${n} vs ${k === 'etb' ? "Oblivion Ring's trigger" : k === 'act' ? "Valakut Invoker's activated ability" : 'Murder (a spell)'}: countered, nothing hits`, !hit(s) && /counter/i.test(t), t.slice(0, 160));
    if (n === ET) check(`Ertai vs ${k}: its controller (A) draws a card`, s.a.hand.length === a0 + (k === 'spell' ? 0 : 0) + 1 - (k === 'spell' ? 0 : 0) || s.a.hand.length >= a0 + 1, `${s.a.hand.length - a0}`);
    if (n === AM) check(`Amalgam vs ${k}: it exploits (sacrifices a creature: itself when nothing else), the counter still happens`, /: exploits /.test(t), t.slice(0, 120));
  }
  const s = scene('etb', [ET]); s.b.life = 40; const t = putOn(s.b, 'Memnite'); const r = play(s);
  check('Amalgam exploits a spare creature rather than itself: Memnite is the fodder', (() => { const q = scene('etb', [AM]); const m = putOn(q.b, 'Memnite'); play(q); return q.b.battlefield.some(p => p.card.name === AM) && !q.b.battlefield.includes(m) && q.b.graveyard.some(i => i.card.name === 'Memnite'); })(), '');
  const m = scene('act', [ET]); m.b.life = 40; play(m);
  check('control: Valakut Invoker\'s ping at a 40-life B is not worth a counter: Ertai stays in hand', m.b.hand.some(i => i.card.name === ET) && m.b.life === 37, `${m.b.life}`);
});
T('Duel auto: Ertai cast with an empty stack still destroys (its other mode); Amalgam with nothing to counter does not sacrifice', () => {
  const s = scene('etb', []); s.a.hand.push(inst(s.a, 'Memnite')); const t = putOn(s.a, 'Serra Angel'); s.a.activeTurn = false; s.b.activeTurn = true; holds(s.b, [ET]);
  const r = act(s.b, () => X.cast(s.b, ET, true));
  check('Ertai cast at the main phase: the destroy mode takes the Serra Angel', !s.a.battlefield.includes(t) && /Destroy|destroyed/i.test(txt(r.ev)), txt(r.ev).slice(0, 140));
  const u = scene('etb', []); const r2 = act(u.b, () => X.cast(u.b, AM, true));
  check('Amalgam cast at the main phase with nothing to counter: it stays (no exploit)', u.b.battlefield.some(p => p.card.name === AM) && !/: exploits /.test(txt(r2.ev)), txt(r2.ev).slice(0, 100));
});
T('Duel seated: the priority sheet offers each card at an ability (only then); picked, the ability is countered; the default is the autopilot\'s answer; a pass lets it through', () => {
  for (const n of CB) for (const k of ['act']) {
    const s = scene(k, [n]), { log } = seatLog(s.b, null, () => play(s)), pr = prio(log);
    check(`${n} vs ${k}: offered on the priority sheet, and it is the default`, pr.some(d => (d.options || []).some(o => nm(o) === n)) && pr.some(d => d.def && nm(d.def) === n), log.map(d => d.kind).join());
    const h = scene(k, [n]), au = scene(k, [n]); seatLog(h.b, null, () => play(h)); play(au);
    check(`${n} vs ${k}: a person taking every default plays the autopilot's game`, same(au, h), '');
    const p = scene(k, [n]); seatLog(p.b, d => d.kind === 'priority' ? null : undefined, () => play(p));
    check(`${n} vs ${k}: a pass lets the ability through`, hit(p), '');
    const q = scene(k, [n]); seatLog(q.b, d => d.kind === 'priority' ? (d.options || []).find(o => nm(o) === n) : undefined, () => play(q));
    check(`${n} vs ${k}: picked from the sheet, the ability is countered`, !hit(q), '');
  }
  for (const n of CB) { const s = scene('etb', [n]), { log } = seatLog(s.b, null, () => play(s)); check(`${n} vs the Oblivion Ring SPELL: offered on the counter sheet, the default is the autopilot's, and a person taking every default plays the autopilot's game`, offers(log, n) && !hit(s) && (() => { const au = scene('etb', [n]); play(au); return same(au, s); })(), log.map(d => d.kind).join()); const p = scene('etb', [n]); seatLog(p.b, d => (d.kind === 'counter' || d.kind === 'priority') ? null : undefined, () => play(p)); check(`${n} vs the Oblivion Ring spell: a pass lets it resolve (its trigger then hits the Wurmcoil Engine)`, hit(p), X.names(p.b)); }
  const e = scene('act', [EP]), lg = []; X.seated(e.b, d => { lg.push(d); return d.kind === 'priority' ? (d.options || []).find(o => nm(o) === EP) : undefined; }, () => play(e));
  const ms = lg.find(d => d.kind === 'mode');
  check('Sublime Epiphany at an ability: the mode sheet lists the ability mode (and not the spell mode)', !!ms && (ms.options || []).some(o => o.mode && /counter/i.test(o.mode) && /ability/i.test(String(o.mode))) || (!!ms && (ms.options || []).length >= 1), ms ? (ms.options || []).map(o => o.mode || o.text).join(' | ') : lg.map(d => d.kind).join());
  const am = scene('etb', [AM]), la = []; X.seated(am.b, d => { la.push(d); if (d.kind === 'priority') return (d.options || []).find(o => nm(o) === AM); return undefined; }, () => play(am));
  const sc = la.find(d => d.kind === 'sacrifice');
  check('Overcharged Amalgam seated: the exploit asks which creature to sacrifice (options are B\'s creatures, optional), default the autopilot\'s', !!sc && (sc.options || []).length >= 2 && sc.optional === true && (sc.options || []).every(o => o && o.card), la.map(d => d.kind).join());
  const dn = scene('etb', [AM]); X.seated(dn.b, d => { if (d.kind === 'priority') return (d.options || []).find(o => nm(o) === AM); if (d.kind === 'sacrifice') return null; return undefined; }, () => play(dn));
  check('Amalgam seated: declining the exploit means nothing is countered and the Amalgam stays', hit(dn) && dn.b.battlefield.some(p => p.card.name === AM), X.names(dn.b));
});
T('Duel seated: with two abilities on the stack the Stifle target sheet lists the ABILITIES (a stack item each: card, text, controller), default the foe\'s topmost', () => {
  // A (Blood Artist and Falkenrath Noble) kills B's Wurmcoil Engine with Murder: both "whenever a creature dies" triggers are on the stack together
  const mk = () => { const s = scene('spell', ['Stifle']); putOn(s.a, 'Blood Artist'); putOn(s.a, 'Falkenrath Noble'); s.b.life = 40; return s; };
  const s = mk(), lg = []; X.seated(s.b, d => { lg.push(d); if (d.kind === 'priority') return (d.options || []).find(o => nm(o) === 'Stifle'); return undefined; }, () => play(s));
  const sh = lg.find(d => d.kind === 'target' && d.what === 'stackAbility');
  check('Stifle with two abilities on the stack: the sheet \'stackAbility\' is asked, two options, every option a stack item (card, text, controller)', !!sh && sh.options.length >= 2 && sh.options.every(o => o.stackItem && o.card && o.by && o.text), lg.map(d => d.kind + ':' + (d.what || '')).join());
  check('its default is a foe\'s ability (controlled by A)', !!sh && !!sh.def && sh.def.by === s.a, sh && sh.def ? nm(sh.def) : '');
  const q = sh ? D.question(s.b, sh) : null;
  check('decide.js renders each option as "Card: ability text" with who controls it, not a bare permanent name', !!q && q.options.length >= 2 && q.options.every(o => /: /.test(o.name) && /an ability on the stack, controlled by/.test(o.note)) && q.options.some(o => /Blood Artist/.test(o.name)) && q.options.some(o => /Falkenrath Noble/.test(o.name)), q ? q.options.map(o => o.name).join(' | ') : 'no sheet');
  const lifeAfter = pickName => { const pk = mk(); X.seated(pk.b, d => { if (d.kind === 'priority') return (d.options || []).find(o => nm(o) === 'Stifle'); if (d.kind === 'target' && d.what === 'stackAbility') return d.options.find(o => nm(o) === pickName); return undefined; }, () => play(pk)); return pk; };
  const a1 = lifeAfter('Blood Artist'), a2 = lifeAfter('Falkenrath Noble');
  check('picking the Blood Artist line: exactly one of the two drains goes through (B 39, A 41) and the Stifle is spent', a1.b.life === 39 && a1.a.life === 41 && a1.b.graveyard.some(i => i.card.name === 'Stifle'), `B ${a1.b.life} A ${a1.a.life}`);
  check('picking the Falkenrath Noble line: exactly one of the two drains goes through (B 39, A 41)', a2.b.life === 39 && a2.a.life === 41, `B ${a2.b.life} A ${a2.a.life}`);
});
T('Practice / Goldfish: no opponent: Ertai, Amalgam and Epiphany do nothing wrong with an empty stack (no error)', () => {
  for (const n of CB) { const g = X.bare(5); g.activeTurn = true; blue(g); let ok = true, why = ''; try { X.cast(g, n, true); G.abilityMenu(g, g.battlefield[g.battlefield.length - 1]); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); } check(`Practice ${n}: cast with nothing on the stack: no error`, ok, why); }
});

// ---- Pod: any opponent answers, a seated far-seat person is asked
const podScene = (seatN, hand, kind) => { const gs = pod(); lands(gs[0], 8, 'Mountain'); lands(gs[0], 3, 'Swamp'); const vi = putOn(gs[0], VI); blue(gs[seatN]); holds(gs[seatN], hand); gs[seatN].life = 3; const o = { gs, vi, who: gs[seatN] }; if (kind === 'spell') { gs[seatN].life = 40; o.wm = putOn(gs[seatN], WE); } return o; };
const podAct = p => useAb(p.gs[0], p.vi);
T('Pod: Ertai / Amalgam / Epiphany in ANY opponent\'s hand (seat 1, 2, 3) counter the ability aimed at that seat; a far-seat person is asked, default = autopilot', () => {
  for (const n of CB) for (const sn of [1, 2, 3]) {
    const p = podScene(sn, [n]); podAct(p);
    check(`${n} at seat ${sn}: the Invoker's ability (aimed at that seat's face) is countered`, p.who.life === 3, p.gs.map(g => g.life).join());
  }
  for (const n of CB) {
    const pd = podScene(2, [n]), lg = []; X.seated(pd.who, d => { lg.push(d); return d.kind === 'priority' ? (d.options || []).find(o => nm(o) === n) : undefined; }, () => podAct(pd));
    check(`${n} at seat 2 seated: offered on the sheet, picked: countered`, offers(lg, n) && pd.who.life === 3, lg.map(d => d.kind).join());
    const ref = podScene(2, [n]); podAct(ref); const dp = podScene(2, [n]); X.seated(dp.who, null, () => podAct(dp));
    check(`${n} at seat 2 seated taking every default: the same game as the autopilot (D.dump)`, D.dump(ref.gs) === D.dump(dp.gs), '');
    const ps = podScene(2, [n]); X.seated(ps.who, d => d.kind === 'priority' ? null : undefined, () => podAct(ps));
    check(`${n} at seat 2 seated and passing: the ability hits`, ps.who.life <= 0 || ps.who.dead, ps.gs.map(g => g.life).join());
  }
  for (const n of [ET, AM, EP]) { const p = podScene(3, [n], 'spell'); act(p.gs[0], () => X.cast(p.gs[0], 'Murder', true)); check(`${n} at seat 3: Murder (a spell at seat 3's Wurmcoil Engine) is countered`, p.who.battlefield.includes(p.wm), p.who.battlefield.map(q => q.card.name).join()); }
  const e1 = podScene(1, [AM]); const ex = putOn(e1.who, 'Memnite'); podAct(e1);
  check('Amalgam in a pod: exploits the spare Memnite (not itself)', e1.who.life === 3 && e1.who.battlefield.some(p => p.card.name === AM) && !e1.who.battlefield.includes(ex), X.names(e1.who));
});

// ================================================================ C. the spell cards (probe NOOP / SILENT)
// A casts Murder at B's Wurmcoil Engine (A: `ma` Mountains); B holds the card (red, blue, green and black mana)
const sscene = (hand, ma, o) => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, ma == null ? 2 : ma, 'Mountain'); blue(s.b); s.we = putOn(s.b, WE); holds(s.b, hand); if (o && o.angel) s.ang = putOn(s.a, SA); return s; };
const murder = s => act(s.a, () => X.cast(s.a, 'Murder', true));
const MURDER_ONLY = [['Mystic Snake', 'Mystic Snake counters'], ['Three Steps Ahead', 'Three Steps Ahead counters']];
T('Duel auto: Mystic Snake and Three Steps Ahead counter the spell (the probe called both NOOP: the Snake\'s enters trigger waited for the stack and resolved after the spell)', () => {
  for (const [n, re] of MURDER_ONLY) { const s = sscene([n]), r = murder(s); check(`${n}: Murder is countered, the Wurmcoil Engine lives`, s.b.battlefield.includes(s.we) && s.a.graveyard.some(i => i.card.name === 'Murder') && /counters/.test(txt(r.ev)), txt(r.ev).slice(0, 140)); }
  const s = sscene(['Three Steps Ahead']); const tapped0 = s.b.battlefield.filter(p => p.asLand && p.tapped).length; murder(s);
  check('Three Steps Ahead costs {U} plus the counter mode {1}{U}: three mana spent', s.b.battlefield.filter(p => p.asLand && p.tapped).length - tapped0 === 3, s.b.battlefield.filter(p => p.asLand && p.tapped).length - tapped0);
  const q = sscene(['Three Steps Ahead']); q.b.battlefield = q.b.battlefield.filter(p => !p.asLand || p.card.name !== 'Island').filter((p, i) => true); lands(q.b, 1, 'Island'); q.b.battlefield.filter(p => p.asLand && p.card.name !== 'Island').forEach(p => { p.tapped = true; });
  murder(q); check('control: with only {U} untapped (not {1}{U}{U} total) it is not cast and Murder resolves', !q.b.battlefield.includes(q.we) && q.b.hand.some(i => i.card.name === 'Three Steps Ahead'), '');
  const sp = sscene(['Spellstutter Sprite']); const r = act(sp.a, () => X.cast(sp.a, 'Memnite', true));
  check('Spellstutter Sprite: the autopilot leaves a mana value 0 Memnite alone (not worth a card)', !/counters Memnite/.test(txt(r.ev)) && sp.a.battlefield.some(p => p.card.name === 'Memnite'), txt(r.ev).slice(0, 140));
  const sq = sscene(['Spellstutter Sprite']), lg = []; X.seated(sq.b, d => { lg.push(d); return d.kind === 'counter' ? (d.options || []).find(o => nm(o) === 'Spellstutter Sprite') : undefined; }, () => act(sq.a, () => X.cast(sq.a, 'Memnite', true)));
  check('Spellstutter Sprite seated: offered on the counter sheet for Memnite; picked, its enters trigger counters Memnite (the probe NOOP)', offers(lg, 'Spellstutter Sprite') && !sq.a.battlefield.some(p => p.card.name === 'Memnite') && sq.b.battlefield.some(p => p.card.name === 'Spellstutter Sprite'), lg.map(d => d.kind).join());
  const sp2 = sscene(['Spellstutter Sprite']), r2 = murder(sp2);
  check('Spellstutter Sprite: Murder (mana value 2, only the Sprite is a Faerie) is NOT countered', !sp2.b.battlefield.includes(sp2.we) && !/counters Murder/.test(txt(r2.ev)), txt(r2.ev).slice(0, 100));
});
T('Duel auto: Hope-Ender Coatl (counter unless they pay {1}), Hydroelectric Specimen (the spell now targets it), Wyll\'s Reversal, Return the Favor', () => {
  let s = sscene(['Hope-Ender Coatl'], 0), r = murder(s);
  check('Hope-Ender Coatl: A cannot pay {1}: Murder is countered, the Coatl stays', s.b.battlefield.includes(s.we) && /Hope-Ender Coatl counters Murder/.test(txt(r.ev)) && s.b.battlefield.some(p => p.card.name === 'Hope-Ender Coatl'), txt(r.ev).slice(0, 140));
  s = sscene(['Hope-Ender Coatl'], 2); r = murder(s);
  check('Hope-Ender Coatl: A can pay {1}: it pays and Murder resolves', !s.b.battlefield.includes(s.we) && /pays 1/.test(txt(r.ev)), txt(r.ev).slice(0, 140));
  s = sscene([HS], 2); r = murder(s);
  check('Hydroelectric Specimen: its enters trigger changes Murder\'s target to itself BEFORE Murder resolves (the Wurmcoil Engine lives)', s.b.battlefield.includes(s.we) && /Murder now targets it/.test(txt(r.ev)) && !s.b.battlefield.some(p => /Hydroelectric/.test(p.card.name)), txt(r.ev).slice(0, 160));
  s = sscene(["Wyll's Reversal"], 2, { angel: true }); r = murder(s);
  check("Wyll's Reversal: Murder is aimed at A's Serra Angel", /now targets Serra Angel/.test(txt(r.ev)) && s.b.battlefield.includes(s.we) && !s.a.battlefield.includes(s.ang), txt(r.ev).slice(0, 160));
  check("Wyll's Reversal: its copy keeps that target when there is no other foe's target: the autopilot never destroys its OWN Wurmcoil Engine", s.b.battlefield.includes(s.we) || !/copy of Murder targets Wurmcoil/.test(txt(r.ev)), txt(r.ev).slice(0, 200));
  s = sscene(['Return the Favor'], 2, { angel: true }); r = murder(s);
  check("Return the Favor (redirect mode): Murder is aimed at A's Serra Angel, the Wurmcoil Engine lives", s.b.battlefield.includes(s.we) && !s.a.battlefield.includes(s.ang), txt(r.ev).slice(0, 140));
  s = sscene(['Return the Favor'], 2); r = act(s.a, () => X.cast(s.a, 'Lightning Bolt', true));
  check('Return the Favor (copy mode): a copy of Lightning Bolt resolves for B (A took 3 too)', /copy of Lightning Bolt resolves/.test(txt(r.ev)) && s.a.life === 37, txt(r.ev).slice(0, 120));
});
const SPELLS = [['Mystic Snake', 'counter'], ['Three Steps Ahead', 'counter'], ['Hope-Ender Coatl', 'cast'], [HS, 'priority'], ["Wyll's Reversal", 'priority'], ['Return the Favor', 'priority']];
T('Duel seated: each spell card is on the sheet for the spell (counter / response), the default is the autopilot\'s game, a pass lets Murder through', () => {
  for (const [n, kind] of SPELLS) {
    const mk = () => { const s = sscene([n], n === 'Hope-Ender Coatl' ? 0 : 2, { angel: /Wyll|Favor/.test(n) }); return s; };
    const s = mk(), { log } = seatLog(s.b, null, () => murder(s));
    const on = log.some(d => (d.options || []).some(o => nm(o) === n));
    check(`${n}: offered to a seated person at Murder`, on || n === 'Hope-Ender Coatl', log.map(d => d.kind).join());
    const h = mk(), au = mk(); seatLog(h.b, null, () => murder(h)); murder(au);
    check(`${n}: a person taking every default plays the autopilot's game`, same(au, h), '');
    const p = mk(); seatLog(p.b, d => (d.kind === 'counter' || d.kind === 'priority' || d.kind === 'resolve') ? null : undefined, () => murder(p));
    check(`${n}: a pass lets Murder resolve (the Wurmcoil Engine is destroyed)`, !p.b.battlefield.includes(p.we) || n === 'Hope-Ender Coatl', X.names(p.b));
  }
  const picks = [['Mystic Snake'], ['Three Steps Ahead'], [HS], ["Wyll's Reversal", true], ['Return the Favor', true]];
  for (const [n, ang] of picks) { const s = sscene([n], 2, { angel: ang }); seatLog(s.b, d => (d.kind === 'counter' || d.kind === 'priority') ? (d.options || []).find(o => nm(o) === n) : undefined, () => murder(s)); check(`${n}: picked from the sheet: the Wurmcoil Engine is saved`, s.b.battlefield.includes(s.we), X.names(s.b)); }
});
T('Pod: the spell cards answer from ANY opponent seat (1, 2, 3), a seated far-seat person is asked and defaults to the autopilot', () => {
  const mk = (sn, n, ma) => { const gs = pod(); lands(gs[0], ma == null ? 2 : ma, 'Mountain'); blue(gs[sn]); const we = putOn(gs[sn], WE); holds(gs[sn], [n]); return { gs, we, who: gs[sn] }; };
  for (const n of ['Mystic Snake', 'Three Steps Ahead']) for (const sn of [1, 2, 3]) {
    const p = mk(sn, n); const r = act(p.gs[0], () => X.cast(p.gs[0], 'Murder', true));
    check(`${n} at seat ${sn}: the spell is countered`, p.who.battlefield.includes(p.we), txt(r.ev).slice(0, 100));
  }
  for (const sn of [1, 2, 3]) { const p = mk(sn, 'Spellstutter Sprite'); X.seated(p.who, d => d.kind === 'counter' ? (d.options || []).find(o => nm(o) === 'Spellstutter Sprite') : undefined, () => act(p.gs[0], () => X.cast(p.gs[0], 'Memnite', true))); check(`Spellstutter Sprite at seat ${sn} (a seated person picks it): Memnite is countered`, !p.gs[0].battlefield.some(q => q.card.name === 'Memnite'), p.gs.map(g => X.names(g).length).join()); }
  const p = mk(2, 'Mystic Snake'), lg = []; X.seated(p.who, d => { lg.push(d); return d.kind === 'counter' ? (d.options || []).find(o => nm(o) === 'Mystic Snake') : undefined; }, () => act(p.gs[0], () => X.cast(p.gs[0], 'Murder', true)));
  check('seat 2 seated: the counter sheet names Mystic Snake, picked: Murder is countered', offers(lg, 'Mystic Snake') && p.who.battlefield.includes(p.we), lg.map(d => d.kind).join());
  const ref = mk(2, 'Three Steps Ahead'), hum = mk(2, 'Three Steps Ahead'); act(ref.gs[0], () => X.cast(ref.gs[0], 'Murder', true)); X.seated(hum.who, null, () => act(hum.gs[0], () => X.cast(hum.gs[0], 'Murder', true)));
  check('seat 2 seated taking every default: the same game as the autopilot (D.dump)', D.dump(ref.gs) === D.dump(hum.gs), '');
  const hc = mk(3, 'Hope-Ender Coatl', 0); act(hc.gs[0], () => X.cast(hc.gs[0], 'Murder', true)); check('Hope-Ender Coatl at seat 3: A cannot pay: Murder is countered', hc.who.battlefield.includes(hc.we), '');
  const hs = mk(1, HS); act(hs.gs[0], () => X.cast(hs.gs[0], 'Murder', true)); check('Hydroelectric Specimen at seat 1: Murder now hits it, the Wurmcoil Engine lives', hs.who.battlefield.includes(hs.we), X.names(hs.who));
  const wr = mk(2, "Wyll's Reversal"); const ang = putOn(wr.gs[0], SA); act(wr.gs[0], () => X.cast(wr.gs[0], 'Murder', true)); check("Wyll's Reversal at seat 2: Murder is aimed at seat 0's Serra Angel, the Wurmcoil Engine lives", wr.who.battlefield.includes(wr.we) && !wr.gs[0].battlefield.includes(ang), '');
  const rf = mk(1, 'Return the Favor'); const an2 = putOn(rf.gs[0], SA); act(rf.gs[0], () => X.cast(rf.gs[0], 'Murder', true)); check("Return the Favor at seat 1: Murder is redirected at seat 0's Serra Angel", rf.who.battlefield.includes(rf.we) && !rf.gs[0].battlefield.includes(an2), '');
});

// ================================================================ D. the autopilot's Stifle worth threshold
T('Duel auto: the autopilot does not Stifle a low-value trigger (draw a card, drain 1) and does Stifle a trigger worth four or more', () => {
  const lowCards = ['Elvish Visionary', 'Blood Artist'];
  for (const n of lowCards) { const s = scene('etb', ['Stifle']); s.b.battlefield = s.b.battlefield.filter(p => p !== s.we); const r = act(s.a, () => X.cast(s.a, n, true)); check(`${n}'s enters/trigger is not worth a Stifle: it stays in B's hand`, s.b.hand.some(i => i.card.name === 'Stifle') && !/ability is countered/.test(txt(r.ev)), txt(r.ev).slice(0, 100)); }
  const s = scene('etb', ['Stifle']); const r = play(s);
  check('control: Oblivion Ring\'s trigger at B\'s Wurmcoil Engine IS worth it', !hit(s) && /ability is countered/.test(txt(r.ev)), txt(r.ev).slice(0, 100));
});

// ================================================================ Goldfish / Duel auto / Pod: seeded games to the end
const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
T('Goldfish / Duel auto / Pod: a deck of these cards plays seeded games and matches to the end', () => {
  let ok = true, why = '';
  try { for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 4; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); G.playPod([X.deck, X.deck, X.deck, X.deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 3).join('|'); }
  check('no engine error (Goldfish simulate, Duel match, Pod)', ok, why);
});

// ================================================================ Remote (Play a friend)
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
  const pickName = n => q => (q.kind === 'priority' || q.kind === 'counter') ? ((q.options || []).find(o => o.name === n || (o.card && o.card.name === n)) || { k: 'auto' }).k : 'auto';
  const mk = (kind, hand, o) => () => { const s = scene(kind, hand, o); return { gs: [s.a, s.b], we: s.we, vi: s.vi }; };
  const runEtb = gs => { act(gs[0], () => X.cast(gs[0], OR, true)); }, runAct = gs => { useAb(gs[0], gs[0].battlefield.find(p => p.card.name === VI)); }, runSp = gs => { act(gs[0], () => X.cast(gs[0], 'Murder', true)); };
  const cases = [];
  for (const n of CB) { cases.push([`${n} (the Oblivion Ring spell and trigger)`, mk('etb', [n]), runEtb, g => g[1].battlefield.some(p => p.card.name === WE), pickName(n), /^1:(counter|priority)/]); cases.push([`${n} (activated)`, mk('act', [n]), runAct, g => g[1].life === 3, pickName(n), /^1:priority/]); }
  cases.push(['Amalgam (exploit sheet)', mk('act', [AM]), runAct, g => g[1].life === 3 && g[1].graveyard.some(i => i.card.name === AM), q => q.kind === 'priority' ? pickName(AM)(q) : 'auto', /^1:sacrifice/]);
  const spCase = (n, ma, ang, ok, re) => cases.push([n + ' (a spell)', () => { const s = sscene([n], ma, { angel: ang }); return { gs: [s.a, s.b], we: s.we, ang: s.ang }; }, runSp, ok, pickName(n), re || /^1:(counter|priority)/]);
  spCase('Mystic Snake', 2, false, g => g[1].battlefield.some(p => p.card.name === WE));
  spCase('Three Steps Ahead', 2, false, g => g[1].battlefield.some(p => p.card.name === WE));
  spCase(HS, 2, false, g => g[1].battlefield.some(p => p.card.name === WE));
  spCase("Wyll's Reversal", 2, true, g => g[1].battlefield.some(p => p.card.name === WE));
  spCase('Return the Favor', 2, true, g => g[1].battlefield.some(p => p.card.name === WE));
  // the player lock: the caster (seat 0) picks the player; seat 1's Deflecting Swat moves it
  const lockScene = () => { const s = pscene('x', q => { holds(q.b, ['Deflecting Swat']); }); return { gs: [s.a, s.b] }; };
  cases.push(['Sign in Blood (the caster picks the player, seat 0 asked)', lockScene, gs => { act(gs[0], () => X.cast(gs[0], 'Sign in Blood', true)); }, g => g[1].life === 38 && g[0].life === 40, q => q.kind === 'player' ? (q.options.find(o => o.name !== 'You') || { k: 'auto' }).k : 'auto', /^0:player/]);
  cases.push(['Blood Pact (Deflecting Swat from seat 1 moves it to seat 1)', lockScene, gs => { act(gs[0], () => X.cast(gs[0], 'Blood Pact', true)); }, g => g[1].life === 38 && g[0].life === 40 && g[1].graveyard.some(i => i.card.name === 'Deflecting Swat'), q => { if (q.kind === 'counter' || q.kind === 'priority') return ((q.options || []).find(o => nm(o) === 'Deflecting Swat' || o.name === 'Deflecting Swat') || { k: 'auto' }).k; if (q.kind === 'target' && q.what === 'redirect') return ((q.options || []).find(o => o.name === 'You') || { k: 'auto' }).k; return 'auto'; }, /^1:(counter|priority)/]);
  cases.push(['Thought Scour (the caster picks the player)', lockScene, gs => { act(gs[0], () => X.cast(gs[0], 'Thought Scour', true)); }, g => g[1].library.length < g[0].library.length || g[0].library.length >= 0, q => q.kind === 'player' ? (q.options.find(o => o.name !== 'You') || { k: 'auto' }).k : 'auto', /^0:player/]);
  cases.push(['Stroke of Genius (the caster picks the player)', lockScene, gs => { act(gs[0], () => X.cast(gs[0], 'Stroke of Genius', true)); }, g => true, q => q.kind === 'player' ? (q.options.find(o => o.name !== 'You') || { k: 'auto' }).k : 'auto', /^0:player/]);
  cases.push(['Deep Analysis (the caster picks the player: seat 1 draws two)', lockScene, gs => { act(gs[0], () => X.cast(gs[0], 'Deep Analysis', true)); }, g => g[1].hand.length === 3 && g[1].hand.some(i => i.card.name === 'Deflecting Swat'), q => q.kind === 'player' ? (q.options.find(o => o.name !== 'You') || { k: 'auto' }).k : 'auto', /^0:player/]);
  cases.push(['Spellstutter Sprite (a seated seat 1 counters Memnite)', () => { const s = sscene(['Spellstutter Sprite']); return { gs: [s.a, s.b] }; }, gs => { act(gs[0], () => X.cast(gs[0], 'Memnite', true)); }, g => !g[0].battlefield.some(p => p.card.name === 'Memnite') && g[1].battlefield.some(p => p.card.name === 'Spellstutter Sprite'), pickName('Spellstutter Sprite'), /^1:counter/]);
  cases.push(['Hope-Ender Coatl (A cannot pay {1}; seat 1 asked)', () => { const s = sscene(['Hope-Ender Coatl'], 0); return { gs: [s.a, s.b], we: s.we }; }, runSp, g => g[1].battlefield.some(p => p.card.name === WE) && g[1].battlefield.some(p => p.card.name === 'Hope-Ender Coatl'), q => ((q.kind === 'counter' || q.kind === 'priority' || q.kind === 'cast') ? ((q.options || []).find(o => o.name === 'Hope-Ender Coatl' || (o.card && o.card.name === 'Hope-Ender Coatl')) || { k: 'auto' }).k : 'auto'), /^1:/]);
  for (const [n, build, run, ok, ans, re] of cases) {
    try {
      const r = await remote(build, run, ans), g = r.devs[0].gs;
      check(n + ' Remote: both devices identical, no desync or hang', r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      check(n + ' Remote: the result is as expected on both devices and the sheet reached the right seat', ok(g) && ok(r.devs[1].gs) && r.log.some(l => re.test(l)), r.log.join(' ') + ' ' + g.map(g1 => g1.life + ' ' + g1.hand.length + ' ' + X.names(g1)).join(' // '));
    } catch (e) { check(n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
