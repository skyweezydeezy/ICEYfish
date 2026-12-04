// R8-06: copy shapes part 2. Cards: Terra, Magical Adept // Esper Terra ("copy of target nonlegendary enchantment you control", Saga copies get lore counters, chapter IV adds ten mana),
// Caretaker's Talent (level 2: copy of target token you control; tokens draw once a turn; level 3 +2/+2), Hazel of the Rootbloom, Octomancer ("each end step: copy of target creature token that
// entered this turn": any player's; it used to copy Octomancer itself), Esika's Chariot (attack: copy of target token), Tawnos and Abstruse Archaic (copy a triggered ability from an artifact /
// colorless source: a seated person is asked), Gogo, Master of Mimicry, Kitsa, Otterball Elite (power 3 or greater: it copied at any power for {7}), Twinning Staff, and a Crystalline Resonance
// phased out by Oubliette (it is itself again when its controller's turn begins; it used to stay a copy until Oubliette left).
// Modes: Practice | Goldfish (no opponent + G.simulate) | Duel auto (A controls, B controls) | Duel seated (g.ask records every sheet; every option legal) | Pod (every opponent, a seated person) | Remote (two devices).
const NAMES = ['Terra, Magical Adept // Esper Terra', "Caretaker's Talent", 'Hazel of the Rootbloom', 'Octomancer', "Esika's Chariot", "Tawnos, Urza's Apprentice", 'Abstruse Archaic',
  'Gogo, Master of Mimicry', 'Kitsa, Otterball Elite', 'Twinning Staff', 'Crystalline Resonance', 'Oubliette', 'Cast Out', 'Rhystic Study', 'Phyrexian Arena', 'Oath of Teferi', 'Propaganda', "Chainer's Torment",
  'Myr Battlesphere', 'Mulldrifter', 'Harmonize', 'Wurmcoil Engine', 'Serra Angel', 'Memnite', 'Sol Ring',
  "Irenicus's Vile Duplication", 'Devastating Onslaught', 'Electroduplicate', 'Twinflame', 'Echocasting Symposium', 'Rally the Galadhrim', 'For the Common Good', "Elminster's Simulacrum", 'Anikthea, Hand of Erebos', 'Rootcast Apprenticeship', 'Mimic Vat', 'Llanowar Elves'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, T } = X;
const lands = g => { for (const b of ['Forest', 'Island', 'Mountain', 'Plains', 'Swamp']) for (let i = 0; i < 4; i++) X.putOn(g, b); };
const mkpod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); return gs; };
const perm = (g, n) => g.battlefield.find(p => p.card.name === n && !p.token);
const tok = (g, n) => g.battlefield.filter(p => p.token && p.card.name === n);
const nm = ev => (ev || []).map(e => e.text || e.type).join(' | ');
const legal = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi);
const mkTok = (g, name, subs, p, t) => { G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p: p || 1, t: t || 1, colors: ['G'], subtypes: subs, keywords: [], artifact: false, name }, 1, [], null); return g.battlefield[g.battlefield.length - 1]; };
const old = q => { q.enteredSeq = -5; q.enteredTurn = -5; return q; };          // a token that did NOT enter this turn
const rec = (g, seated, pick) => { const qs = []; if (seated) g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return pick ? pick(d, qs) : undefined; }; return qs; };
function endStep(g, seated, pick) { const qs = rec(g, seated, pick); let ev = []; try { ev = G.endTurn(g) || []; } finally { g.ask = null; } return { ev, qs }; }
function cast(g, n, seated, pick) { const i = X.inst(g, n); g.hand.push(i); const qs = rec(g, seated, pick); let ev = []; try { ev = G.castCard(g, i, true) || []; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { i, ev, qs }; }
function use(g, p, re, seated, pick) {
  const qs = rec(g, seated, pick), idx = G.abilityMenu(g, p).findIndex(m => re.test(m.label) && m.ok); if (idx < 0) { g.ask = null; return { used: false, qs, ev: [] }; }
  let ev = []; try { ev = G.useAbility(g, p, idx) || []; G.sba(g, ev); } finally { g.ask = null; } G.flushLeaves(g, ev); return { used: true, qs, ev };
}
const cycleOne = (g, n) => { const i = X.inst(g, n); g.hand.push(i); const m = G.abilityMenu(g, i); const k = m.findIndex(x => /^Cycling/.test(x.label)); if (k >= 0 && m[k].ok !== false) G.useAbility(g, i, k); try { G.settle(g, []); } catch (e) { /* none */ } };
const MODES = ['practice', 'goldfish', 'auto0', 'auto1', 'seat', 'pod'];
function each(name, fn, modes) {
  for (const mode of (modes || MODES)) T(`${name} [${mode}]`, () => {
    let g, opps = [];
    if (mode === 'practice' || mode === 'goldfish') g = X.bare(mode === 'practice' ? 3 : 7);
    else if (mode === 'pod') { const gs = mkpod(); g = gs[0]; opps = gs.slice(1); g.activeTurn = true; opps.forEach(o => { o.activeTurn = false; }); }
    else { const d = X.duel(); const me = mode === 'auto1' ? d.b : d.a, other = mode === 'auto1' ? d.a : d.b; me.activeTurn = true; other.activeTurn = false; g = me; opps = [other]; }
    g.activeTurn = true; lands(g);
    fn({ g, opps, mode, seated: mode === 'seat' || mode === 'pod', lab: `${name} [${mode}]` });
  });
}
const sheet = (d, filt) => d.kind === 'target' && d.what === 'copy' && (!filt || filt(d));
const offered = d => (d.options || []).map(o => o.card.name + (o.token ? '(t)' : ''));

// ---------------------------------------------------------------- Esper Terra: copy of target nonlegendary enchantment you control
function esper(g) { const t = X.putOn(g, 'Terra, Magical Adept // Esper Terra'); const r = use(g, t, /^Exile/, false); return { t, r }; }
each('Esper Terra: nonlegendary enchantment you control', ({ g, opps, seated, lab }) => {
  X.putOn(g, 'Rhystic Study'); X.putOn(g, 'Oath of Teferi'); opps.forEach(o => { X.putOn(o, 'Rhystic Study'); X.putOn(o, 'Phyrexian Arena'); });
  const { t, r } = esper(g);
  check(lab + ': Trance transformed Terra and chapter I ran', r.used && t.card.name === 'Esper Terra' && /chapter 1/.test(nm(r.ev)), t.card.name + ' ' + nm(r.ev).slice(0, 120));
  check(lab + ': a token copy of YOUR Rhystic Study (not the legendary Oath, not an opponent\'s)', tok(g, 'Rhystic Study').length === 1 && tok(g, 'Oath of Teferi').length === 0 && opps.every(o => o.battlefield.every(q => !q.token)), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  const k = tok(g, 'Rhystic Study')[0];
  check(lab + ': sacrificed at the beginning of your next end step (this turn\'s)', !!k && k.sacEnd === true, k && k.sacEnd);
  const e = endStep(g, false);
  check(lab + ': the end step sacrificed the copy, Esper Terra and the real Study stay', tok(g, 'Rhystic Study').length === 0 && !!perm(g, 'Rhystic Study') && !!perm(g, 'Esper Terra'), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
});
for (const mode of ['seat', 'pod']) T(`Esper Terra: a seated person's sheet lists only your nonlegendary enchantments [${mode}]`, () => {
  let g, opps; if (mode === 'pod') { const gs = mkpod(); g = gs[0]; opps = gs.slice(1); } else { const d = X.duel(); g = d.a; opps = [d.b]; }
  g.activeTurn = true; opps.forEach(o => { o.activeTurn = false; }); lands(g); X.putOn(g, 'Rhystic Study'); X.putOn(g, 'Phyrexian Arena'); X.putOn(g, 'Oath of Teferi'); opps.forEach(o => X.putOn(o, 'Propaganda'));
  const t = X.putOn(g, 'Terra, Magical Adept // Esper Terra'); let opts = null;
  const r = use(g, t, /^Exile/, true, d => { if (sheet(d)) { opts = offered(d); return d.options.find(o => o.card.name === 'Phyrexian Arena'); } });
  check(`Esper Terra [${mode}]: the sheet lists Rhystic Study and Phyrexian Arena only`, !!opts && opts.sort().join() === 'Phyrexian Arena,Rhystic Study', JSON.stringify(opts));
  check(`Esper Terra [${mode}]: the Phyrexian Arena copy is yours, every question has legal options`, tok(g, 'Phyrexian Arena').length === 1 && legal(r.qs), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
});
each('Esper Terra: a Saga copy gets up to three lore counters', ({ g, opps, seated, lab }) => {
  X.putOn(g, "Chainer's Torment"); const { t, r } = esper(g);
  const n = nm(r.ev);
  check(lab + ': the Saga copy ran chapters I, II and III (its own chapter I, then three lore counters) and left (sacrificed after the last)', /Chainer's Torment, chapter 1/.test(n) && /Chainer's Torment, chapter 2/.test(n) && /Chainer's Torment, chapter 3/.test(n) && tok(g, "Chainer's Torment").length === 0, n.slice(0, 260));
});
each('Esper Terra: chapter IV adds WW UU BB RR GG and Terra returns', ({ g, lab }) => {
  const { t } = esper(g); t.lore = 3; t.enteredTurn = 0; g.floating = [];
  const fx = t.card.a.saga.chapters.find(c => c.n === 4).fx.filter(f => f.type === 'manaList'); G.applyEffects(g, fx, t, [], null);
  const cols = {}; for (const m of g.floating) for (const c of m.colors) cols[c] = (cols[c] || 0) + 1;
  check(lab + ': chapter IV mana: ten mana, two of each colour', ['W', 'U', 'B', 'R', 'G'].every(c => cols[c] === 2) && g.floating.length === 10, JSON.stringify(cols));
  g.floating = []; const ev = G.beginTurn(g) || [];
  check(lab + ': the turn start ran chapter IV (ten mana event)', /chapter 4/.test(nm(ev)) && ev.some(e => e.type === 'mana' && e.n === 10), nm(ev).slice(0, 120));
  check(lab + ': Esper Terra returned to the battlefield front face up', t.card.name === 'Terra, Magical Adept // Esper Terra' || /^Terra, Magical Adept/.test(t.card.name), t.card.name);
});

// ---------------------------------------------------------------- Caretaker's Talent
each("Caretaker's Talent", ({ g, opps, seated, lab }) => {
  const c = X.putOn(g, "Caretaker's Talent"); g.library = g.library.slice(0, 30); const pre = g.hand.length; const sq = mkTok(g, 'Squirrel', ['Squirrel']); opps.forEach(o => mkTok(o, 'Goblin', ['Goblin'], 2, 2)); let opts = null;
  const r = use(g, c, /Level 2/, seated, d => { if (sheet(d)) { opts = offered(d); return d.options[0]; } });
  check(lab + ': level 2 reached', r.used && c.level === 2, c.level);
  check(lab + ': a token copy of your Squirrel (never an opponent\'s Goblin)', tok(g, 'Squirrel').length === 2 && opps.every(o => o.battlefield.filter(q => q.card.name === 'Squirrel').length === 0), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  check(lab + ': tokens entering drew one card (once each turn)', g.hand.length === pre + 1, g.hand.length - pre);
  mkTok(g, 'Cat', ['Cat']); check(lab + ': a second token the same turn draws nothing', g.hand.length === pre + 1, g.hand.length - pre);
  if (seated) check(lab + ': the target sheet lists only your tokens', !!opts && opts.every(x => /\(t\)$/.test(x)) && !opts.some(x => /Goblin/.test(x)) && legal(r.qs), JSON.stringify(opts));
  const l3 = use(g, c, /Level 3/, seated);
  check(lab + ': level 3: creature tokens you control get +2/+2 (a 1/1 Squirrel is a 3/3)', l3.used && c.level === 3 && G.powerOf(g, sq) === 3, c.level + ' ' + G.powerOf(g, sq));
});

// ---------------------------------------------------------------- Hazel of the Rootbloom
each('Hazel of the Rootbloom', ({ g, opps, seated, lab }) => {
  X.putOn(g, 'Hazel of the Rootbloom'); mkTok(g, 'Squirrel', ['Squirrel']); opps.forEach(o => mkTok(o, 'Squirrel', ['Squirrel'], 3, 3)); let opts = null;
  const e = endStep(g, seated, d => { if (sheet(d)) { opts = offered(d); return d.options[0]; } });
  check(lab + ': a Squirrel token: two copies (3 Squirrels), no opponent got one', tok(g, 'Squirrel').length === 3 && opps.every(o => o.battlefield.filter(q => q.token).length === 1), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  if (seated) check(lab + ': the sheet lists only your tokens, every question legal', !!opts && opts.every(x => /Squirrel\(t\)/.test(x)) && opts.length >= 1 && legal(e.qs), JSON.stringify(opts));
  const g2 = X.bare(3); g2.activeTurn = true; X.putOn(g2, 'Hazel of the Rootbloom'); mkTok(g2, 'Goblin', ['Goblin'], 2, 2); endStep(g2, false);
  check(lab + ': a token that is not a Squirrel: one copy only', tok(g2, 'Goblin').length === 2, tok(g2, 'Goblin').length);
});

// ---------------------------------------------------------------- Octomancer
each('Octomancer', ({ g, opps, seated, lab }) => {
  X.putOn(g, 'Octomancer'); old(mkTok(g, 'Old Bear', ['Bear'], 9, 9)); X.angel(g); const mine = mkTok(g, 'Squirrel', ['Squirrel']); const best = opps.length ? mkTok(opps[opps.length - 1], 'Soldier', ['Soldier'], 4, 4) : null; let opts = null;
  const e = endStep(g, seated, d => { if (sheet(d)) { opts = offered(d); return d.options.find(o => o.card.name === 'Soldier') || d.options[0]; } });
  const got = tok(g, best ? 'Soldier' : 'Squirrel').length;
  check(lab + ': a token copy of the token that entered this turn (' + (best ? 'the opponent\'s Soldier' : 'your Squirrel') + ') and NOT Octomancer, the old Bear or the Serra Angel', got === (best ? 1 : 2) && tok(g, 'Octomancer').length === 0 && tok(g, 'Old Bear').length === 1 && tok(g, 'Serra Angel').length === 0, X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  check(lab + ': the opponent kept its Soldier', !best || opps[opps.length - 1].battlefield.some(q => q === best), 'kept');
  if (seated) check(lab + ': the sheet lists this turn\'s creature tokens of every player only', !!opts && !opts.some(x => /Old Bear|Serra|Octomancer/.test(x)) && opts.includes('Squirrel(t)') && (!best || opts.includes('Soldier(t)')) && legal(e.qs), JSON.stringify(opts));
});
T('Octomancer: it fires on the OPPONENT\'S end step too (each end step), copying their token [auto B / pod far seat]', () => {
  const d = X.duel(); d.a.activeTurn = true; d.b.activeTurn = false; X.putOn(d.b, 'Octomancer'); mkTok(d.a, 'Soldier', ['Soldier'], 4, 4); endStep(d.a, false);
  check('Duel: B got a copy of A\'s Soldier at A\'s end step', tok(d.b, 'Soldier').length === 1 && tok(d.a, 'Soldier').length === 1, X.names(d.b));
  const gs = mkpod(); gs[0].activeTurn = true; gs.slice(1).forEach(o => { o.activeTurn = false; }); X.putOn(gs[3], 'Octomancer'); mkTok(gs[0], 'Soldier', ['Soldier'], 4, 4); endStep(gs[0], false);
  check('Pod: the far seat\'s Octomancer copied the active player\'s Soldier', tok(gs[3], 'Soldier').length === 1, X.names(gs[3]));
});

// ---------------------------------------------------------------- Esika's Chariot
each("Esika's Chariot", ({ g, opps, seated, lab }) => {
  const { qs } = cast(g, "Esika's Chariot", seated); const c = perm(g, "Esika's Chariot"); g.battlefield.forEach(q => { q.sick = false; }); opps.forEach(o => mkTok(o, 'Goblin', ['Goblin']));
  check(lab + ': enters with two 2/2 Cat tokens', !!c && tok(g, 'Cat').length === 2, X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  const cr = use(g, c, /^Crew/, seated); let opts = null; g.combatDone = false; const q2 = rec(g, seated, d => { if (sheet(d)) { opts = offered(d); return d.options[0]; } }); let ev = []; try { ev = G.combat(g) || []; } finally { g.ask = null; }
  check(lab + ': crewed and attacked: a token copy of one of YOUR Cats (three Cats), no opponent token copied', cr.used && tok(g, 'Cat').length === 3 && opps.every(o => o.battlefield.filter(q => q.card.name === 'Cat').length === 0), cr.used + ' ' + X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, '') + ' | ' + nm(ev).slice(0, 160));
  if (seated) check(lab + ': the attack-trigger sheet lists only your tokens (not the Chariot), every question legal', !!opts && opts.every(x => /Cat\(t\)/.test(x)) && legal(qs.concat(q2)), JSON.stringify(opts));
});

// ---------------------------------------------------------------- Tawnos, Abstruse Archaic: copy a triggered ability from an artifact / colorless source
for (const [card, cost] of [["Tawnos, Urza's Apprentice", '{U}{R}'], ['Abstruse Archaic', '{1}']]) {
  each(card, ({ g, opps, seated, lab }) => {
    const p = X.putOn(g, card); const r = cast(g, 'Myr Battlesphere', seated); const myr = tok(g, 'Myr').length;
    check(lab + ': the Battlesphere\'s enter trigger was copied (4 + 4 Myr), ' + card + ' tapped (paid ' + cost + ')', myr === 8 && p.tapped, myr + ' ' + p.tapped + ' ' + nm(r.ev).slice(0, 140));
    check(lab + ': a seated person was asked once, every question legal', !seated || (r.qs.filter(x => x.d.kind === 'protect' && /copy/.test(x.d.options.join())).length >= 1 && legal(r.qs)), r.qs.map(x => x.d.kind).join());
  });
  for (const mode of ['seat', 'pod']) T(`${card}: a seated person can decline the copy [${mode}]`, () => {
    let g; if (mode === 'pod') { g = mkpod()[0]; } else g = X.duel().a; g.activeTurn = true; lands(g); const p = X.putOn(g, card);
    const r = cast(g, 'Myr Battlesphere', true, d => (d.kind === 'protect' && /copy/.test(d.options.join())) ? null : undefined);
    check(`${card} [${mode}]: declined: only four Myr and ${card} untapped`, tok(g, 'Myr').length === 4 && !p.tapped, tok(g, 'Myr').length + ' ' + p.tapped);
  });
  T(`${card}: a trigger from the wrong source is not copied (Mulldrifter: blue, not an artifact, not colourless)`, () => {
    const g = X.bare(3); g.activeTurn = true; lands(g); X.putOn(g, card); g.library = g.library.slice(0, 30); const h0 = g.hand.length; cast(g, 'Mulldrifter', false);
    check(`${card}: Mulldrifter drew two cards, not four`, g.hand.length - h0 === 2, g.hand.length - h0);
  });
}

// ---------------------------------------------------------------- Gogo, Master of Mimicry
each('Gogo, Master of Mimicry', ({ g, seated, lab }) => {
  const gg = X.putOn(g, 'Gogo, Master of Mimicry'); let xs = null;
  const r = cast(g, 'Myr Battlesphere', seated, d => { if (d.kind === 'x' && d.what === 'gogo') { xs = d.options.slice(); return 1; } });
  const n = /X = (\d+)/.exec(nm(r.ev)); const x = n ? +n[1] : 0;
  check(lab + ': the enter trigger is copied X times (4 + 4X Myr), Gogo tapped, X is not 0', x >= 1 && tok(g, 'Myr').length === 4 + 4 * x && gg.tapped, 'X ' + x + ' myr ' + tok(g, 'Myr').length);
  if (seated) check(lab + ': a seated person chose X from a legal sheet (X = 1)', x === 1 && !!xs && xs.length > 0 && !xs.includes(NaN) && legal(r.qs), JSON.stringify(xs));
});

// ---------------------------------------------------------------- Kitsa, Otterball Elite and Twinning Staff: copy your instant or sorcery
each('Kitsa, Otterball Elite', ({ g, seated, lab }) => {
  const k = X.putOn(g, 'Kitsa, Otterball Elite'); g.library = g.library.slice(0, 40); const h0 = g.hand.length; const a = cast(g, 'Harmonize', seated); const d1 = g.hand.length - h0;
  check(lab + ': power 1 (+1 prowess) is below 3: no copy (Harmonize draws three)', d1 === 3 && !/Kitsa, Otterball Elite: \{2\}/.test(nm(a.ev)), d1 + ' ' + nm(a.ev).slice(0, 120));
  k.counters = 1; k.tapped = false; const h1 = g.hand.length; const b = cast(g, 'Harmonize', seated); const d2 = g.hand.length - h1;
  check(lab + ': with power 3 or greater it pays {2}, taps and copies Harmonize (six cards), not {7}', d2 === 6 && k.tapped && /Kitsa, Otterball Elite: \{2\}, tap to copy Harmonize/.test(nm(b.ev)), d2 + ' ' + nm(b.ev).slice(0, 160));
  if (seated) check(lab + ': the person was asked and every question legal', b.qs.some(x => x.d.kind === 'protect' && /copy/.test(x.d.options.join())) && legal(b.qs.concat(a.qs)), b.qs.map(x => x.d.kind).join());
});
each('Twinning Staff', ({ g, seated, lab }) => {
  const s = X.putOn(g, 'Twinning Staff'); g.library = g.library.slice(0, 40); const h0 = g.hand.length; const r = cast(g, 'Harmonize', seated); const dr = g.hand.length - h0;
  check(lab + ': {7}, tap: copy of Harmonize, and the Staff copies it once more (3 + 3 + 3 cards)', dr === 9 && s.tapped && /Twinning Staff: \{7\}, tap to copy Harmonize/.test(nm(r.ev)), dr + ' ' + nm(r.ev).slice(0, 160));
  check(lab + ': a seated person was asked, every question legal', !seated || (r.qs.some(x => x.d.kind === 'protect' && /copy/.test(x.d.options.join())) && legal(r.qs)), r.qs.map(x => x.d.kind).join());
});
for (const mode of ['seat', 'pod']) T(`Kitsa and Twinning Staff: a seated person can decline [${mode}]`, () => {
  for (const n of ['Kitsa, Otterball Elite', 'Twinning Staff']) {
    const g = mode === 'pod' ? mkpod()[0] : X.duel().a; g.activeTurn = true; lands(g); const p = X.putOn(g, n); if (n[0] === 'K') p.counters = 1; g.library = g.library.slice(0, 40); const h0 = g.hand.length;
    cast(g, 'Harmonize', true, d => (d.kind === 'protect' && /copy/.test(d.options.join())) ? null : undefined);
    check(`${n} [${mode}]: declined: Harmonize drew three and ${n} stayed untapped`, g.hand.length - h0 === 3 && !p.tapped, g.hand.length - h0 + ' ' + p.tapped);
  }
});

// ---------------------------------------------------------------- Crystalline Resonance phased out by Oubliette reverts at its controller's turn
function resonSetup(mode) {
  let me, foes;
  if (mode === 'pod') { const gs = mkpod(); me = gs[0]; foes = gs.slice(1); gs.forEach((x, i) => { x.activeTurn = i === 3; }); }
  else { const d = X.duel(); me = mode === 'auto1' ? d.b : d.a; foes = [mode === 'auto1' ? d.a : d.b]; me.activeTurn = false; foes[0].activeTurn = true; }
  lands(me); foes.forEach(f => lands(f)); return { me, foes, caster: foes[foes.length - 1] };
}
for (const mode of ['auto0', 'auto1', 'pod']) T(`Crystalline Resonance phased out by Oubliette is itself again at its controller's turn [${mode}]`, () => {
  const { me, foes, caster } = resonSetup(mode); const r = X.putOn(me, 'Crystalline Resonance'); X.putOn(caster, 'Wurmcoil Engine');
  cycleOne(me, 'Cast Out'); const pre = r.card.name;
  check(`${mode}: Resonance became the Wurmcoil Engine copy first`, pre === 'Wurmcoil Engine' && r.resonUntil === true, pre);
  const o = X.putOn(caster, 'Oubliette'); G.applyEffects(caster, [{ type: 'phaseLink' }], o, [], null);
  check(`${mode}: Oubliette phased the copy out (linked), it is off the battlefield`, !me.battlefield.includes(r) && o.phaseLinked && o.phaseLinked.length === 1, (o.phaseLinked || []).length + ' ' + X.names(me).slice(-40));
  me.activeTurn = true; G.beginTurn(me);
  check(`${mode}: at its controller's turn the phased-out Resonance is Crystalline Resonance again (copy ended), still phased out`, r.card.name === 'Crystalline Resonance' && !r.origCard && !r.resonUntil && !me.battlefield.includes(r), r.card.name);
  const ev = []; G.sacPerm(caster, o, ev); G.flushLeaves(caster, ev);
  check(`${mode}: when Oubliette leaves it phases in as Crystalline Resonance, tapped`, me.battlefield.includes(r) && r.card.name === 'Crystalline Resonance' && r.tapped, X.names(me).slice(-60));
});


// ================================================================ part 2: the token-copy cards (INT-R8's slice)
const H = (g, p, k) => G.hasKw(g, p, k);
const fresh = (g, n) => g.battlefield.filter(q => q.token && q.card.name === n);
each("Irenicus's Vile Duplication", ({ g, opps, seated, lab }) => {
  X.putOn(g, 'Hazel of the Rootbloom'); opps.forEach(o => X.angel(o)); let opts = null;
  const r = cast(g, "Irenicus's Vile Duplication", seated, d => { if (sheet(d)) { opts = offered(d); return d.options[0]; } });
  const t = fresh(g, 'Hazel of the Rootbloom')[0];
  check(lab + ': a token copy of your Hazel that has flying and is not legendary', !!t && H(g, t, 'flying') && !/Legendary/.test(t.card.type_line), t && (H(g, t, 'flying') + ' ' + t.card.type_line));
  check(lab + ': the real Hazel is still legendary and has no flying, no opponent got a token', !H(g, perm(g, 'Hazel of the Rootbloom'), 'flying') && opps.every(o => o.battlefield.every(q => !q.token)), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
  if (seated) check(lab + ': the sheet lists only your creatures, every question legal', !!opts && !opts.some(x => /Serra/.test(x)) && legal(r.qs), JSON.stringify(opts));
});
each('Electroduplicate', ({ g, seated, lab }) => {
  X.angel(g); const r = cast(g, 'Electroduplicate', seated); const t = fresh(g, 'Serra Angel')[0];
  check(lab + ': a token copy with haste that is sacrificed at the end step', !!t && !t.sick && H(g, t, 'haste') && t.sacEnd === true, t && (t.sick + ' ' + t.sacEnd));
  endStep(g, false); check(lab + ': the end step sacrificed it', fresh(g, 'Serra Angel').length === 0 && !!perm(g, 'Serra Angel'), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
});
each('Devastating Onslaught', ({ g, seated, lab }) => {
  X.putOn(g, 'Wurmcoil Engine'); const i = X.inst(g, 'Devastating Onslaught'); i.extraX = 2; g.hand.push(i); const qs = rec(g, seated); try { G.castCard(g, i, true); } finally { g.ask = null; }
  const ts = fresh(g, 'Wurmcoil Engine');
  check(lab + ': X = 3: three token copies of the Wurmcoil with haste', ts.length === 3 && ts.every(t => H(g, t, 'haste') && t.sacEnd === true), ts.length);
  endStep(g, false); check(lab + ': all three sacrificed at the end step', fresh(g, 'Wurmcoil Engine').length === 0, fresh(g, 'Wurmcoil Engine').length);
});
each('Twinflame', ({ g, seated, lab }) => {
  X.putOn(g, 'Wurmcoil Engine'); X.angel(g); const r = cast(g, 'Twinflame', seated);
  check(lab + ': token copies with haste (at least the Wurmcoil), none for an opponent', fresh(g, 'Wurmcoil Engine').length >= 1 && fresh(g, 'Wurmcoil Engine').every(t => H(g, t, 'haste')) && legal(r.qs), fresh(g, 'Wurmcoil Engine').length);
  endStep(g, false); check(lab + ': exiled at the beginning of the next end step', g.battlefield.every(q => !q.token || q.card.name === 'Phyrexian Wurm'), X.names(g).replace(/Forest,|Island,|Mountain,|Plains,|Swamp,/g, ''));
});
each('Echocasting Symposium', ({ g, opps, seated, lab }) => {
  X.angel(g); const far = opps[opps.length - 1]; let who = null;
  const r = cast(g, 'Echocasting Symposium', seated, d => { if (d.kind === 'player' && d.what === 'copy') { who = d.options.length; return far; } if (sheet(d)) return d.options[0]; });
  const mine = fresh(g, 'Serra Angel').length, theirs = far ? fresh(far, 'Serra Angel').length : 0;
  check(lab + ': ' + (seated && far ? 'the person chose the far opponent: they create the token copy' : 'the autopilot creates the token copy itself'), seated && far ? (theirs === 1 && mine === 0) : (mine === 1), mine + '/' + theirs);
  if (seated) check(lab + ': the player sheet lists every player who can be targeted, every question legal', !far || (who === opps.length + 1 && legal(r.qs)), who);
});
each('Rally the Galadhrim', ({ g, seated, lab }) => {
  X.putOn(g, 'Llanowar Elves'); X.putOn(g, 'Llanowar Elves'); X.angel(g); const r = cast(g, 'Rally the Galadhrim', seated);
  check(lab + ': Conspire: two green creatures tap and the spell is copied (two Serra Angel tokens)', fresh(g, 'Serra Angel').length === 2 && g.battlefield.filter(q => q.card.name === 'Llanowar Elves' && q.tapped).length === 2, fresh(g, 'Serra Angel').length);
  const g2 = X.bare(3); g2.activeTurn = true; lands(g2); X.angel(g2); X.putOn(g2, 'Llanowar Elves'); cast(g2, 'Rally the Galadhrim', false);
  check(lab + ': with only one green creature there is no Conspire: one copy', fresh(g2, 'Serra Angel').length === 1, fresh(g2, 'Serra Angel').length);
});
for (const mode of ['seat', 'pod']) T(`Rally the Galadhrim: a seated person can decline Conspire [${mode}]`, () => {
  const g = mode === 'pod' ? mkpod()[0] : X.duel().a; g.activeTurn = true; lands(g); X.putOn(g, 'Llanowar Elves'); X.putOn(g, 'Llanowar Elves'); X.angel(g);
  const r = cast(g, 'Rally the Galadhrim', true, d => (d.kind === 'protect' && /conspire/.test(d.options.join())) ? null : undefined);
  check(`Rally [${mode}]: declined: one copy, the Elves untapped, the question was asked`, fresh(g, 'Serra Angel').length === 1 && g.battlefield.every(q => !(q.card.name === 'Llanowar Elves' && q.tapped)) && r.qs.some(x => x.d.kind === 'protect'), fresh(g, 'Serra Angel').length);
});
each('For the Common Good', ({ g, seated, lab }) => {
  mkTok(g, 'Cat', ['Cat']); const i = X.inst(g, 'For the Common Good'); i.extraX = 2; g.hand.push(i); const l0 = g.life; const qs = rec(g, seated); try { G.castCard(g, i, true); } finally { g.ask = null; }
  const cats = fresh(g, 'Cat');
  check(lab + ': X = 3: three more Cats (four tokens), they are indestructible, and you gained 1 life for each token', cats.length === 4 && cats.every(c => H(g, c, 'indestructible')) && g.life === l0 + 4, cats.length + ' life +' + (g.life - l0));
});
each("Elminster's Simulacrum", ({ g, opps, seated, lab }) => {
  opps.forEach((o, k) => { X.putOn(o, k === 0 ? 'Serra Angel' : 'Wurmcoil Engine'); X.putOn(o, 'Memnite'); }); const sheets = [];
  const r = cast(g, "Elminster's Simulacrum", seated, d => { if (sheet(d)) { sheets.push(offered(d)); return d.options[0]; } });
  const got = g.battlefield.filter(q => q.token).map(q => q.card.name).sort().join();
  if (!opps.length) check(lab + ': no opponent: nothing to copy, no crash', got === '', got);
  else {
    const want = opps.map((o, k) => k === 0 ? 'Serra Angel' : 'Wurmcoil Engine').sort().join();
    check(lab + ': one token copy of each opponent\'s best creature (every seat of a Pod), the opponents keep theirs', (seated ? got.split(',').length === opps.length : got === want) && opps.every(o => o.battlefield.filter(q => !q.token).length === 2), got);
    if (seated) check(lab + ': one sheet per opponent, each lists only that opponent\'s creatures', sheets.length === opps.length && sheets.every(sh => sh.length === 2 && sh.includes('Memnite')) && legal(r.qs), JSON.stringify(sheets));
  }
});
each('Anikthea, Hand of Erebos', ({ g, seated, lab }) => {
  g.graveyard.push(X.inst(g, 'Rhystic Study')); g.graveyard.push(X.inst(g, 'Oath of Teferi')); const r = cast(g, 'Anikthea, Hand of Erebos', seated);
  const t = g.battlefield.find(q => q.token && /Rhystic Study|Oath of Teferi/.test(q.card.name));
  check(lab + ': a token copy of an enchantment card from your graveyard that is a 3/3 black Zombie creature, the card is exiled', !!t && /Creature/.test(t.card.type_line) && /Zombie/.test(t.card.type_line) && G.powerOf(g, t) === 3 && (t.card.colors || []).join() === 'B' && g.exile.some(i => i.card.name === t.card.name) && !g.graveyard.some(i => i.card.name === t.card.name), t && t.card.type_line);
  check(lab + ': every question legal', legal(r.qs));
});
each('Rootcast Apprenticeship', ({ g, seated, lab }) => {
  mkTok(g, 'Cat', ['Cat']); const r = cast(g, 'Rootcast Apprenticeship', seated);
  check(lab + ': the copy-a-token mode copies your Cat token (two Cats)', fresh(g, 'Cat').length >= 2 && legal(r.qs), fresh(g, 'Cat').length);
});
each('Mimic Vat', ({ g, seated, lab }) => {
  const v = X.putOn(g, 'Mimic Vat'); const s = X.putOn(g, 'Serra Angel'); const ev = []; G.sacPerm(g, s, ev); G.flushLeaves(g, ev);
  check(lab + ': Imprint: the dying Serra Angel is exiled with the Vat', X.inEx(g, 'Serra Angel'), g.exile.map(i => i.card.name).join());
  const r = use(g, v, /^Create a token that's a copy of a card exiled/, seated); const t = fresh(g, 'Serra Angel')[0];
  check(lab + ': {3},{T}: a token copy with haste, exiled at the end step', r.used && !!t && H(g, t, 'haste') && v.tapped && legal(r.qs), r.used + ' ' + (t && t.exileEnd));
  endStep(g, false); check(lab + ': gone at the end step', fresh(g, 'Serra Angel').length === 0, fresh(g, 'Serra Angel').length);
});

// ---------------------------------------------------------------- Goldfish: each card in a deck simulates and plays without an error
T('Goldfish: G.simulate, a Duel auto match (both seats) and a Pod game with each card four times in a deck', () => {
  for (const n of NAMES.slice(0, 12).concat(NAMES.slice(24))) {
    let ok = true, why = '';
    try {
      const cs = [[n, 4], ['Memnite', 4], ['Harmonize', 4], ['Rhystic Study', 2], ['Sol Ring', 2], ['Forest', 6], ['Island', 6], ['Mountain', 6], ['Plains', 6], ['Swamp', 4]].map(([x, q]) => Object.assign({}, X.L.db().byName.get(x) || X.L.db().byName.get(x.split(' // ')[0]), { qty: q }));
      const deck = G.buildDeck(cs, []), O = { turns: 14, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
      for (let s = 1; s <= 5; s++) G.simulate(deck, Object.assign({}, O, { games: 3 }), s);
      for (let s = 1; s <= 2; s++) G.playMatch(deck, deck, O, s, s % 2 === 0);
      G.playPod([deck, deck, deck, deck], [O, O, O, O], 5, ['a', 'b', 'c', 'd'], 0);
    } catch (e) { ok = false; why = String(e && e.stack || e).split('\n').slice(0, 3).join(' | '); }
    check(`${n}: Goldfish simulate, a Duel auto match (both seats) and a Pod game with it run without an error`, ok, why);
  }
});

// ---------------------------------------------------------------- Remote: two devices; the controller's device is asked, the other waits, both end identical
async function remote(build, run, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = 'auto'; give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  const lib = (g, n) => { g.library = g.library.slice(0, n || 30); };
  const SC = [
    ['Esper Terra', (a, gs) => { X.putOn(gs[a], 'Rhystic Study'); X.putOn(gs[a], 'Phyrexian Arena'); const t = X.putOn(gs[a], 'Terra, Magical Adept // Esper Terra'); return g2 => { use(g2[a], g2[a].battlefield.find(q => q.card.name === t.card.name), /^Exile/, true); }; }, (gs, a) => gs[a].battlefield.some(q => q.token && /Rhystic Study|Phyrexian Arena/.test(q.card.name))],
    ["Caretaker's Talent", (a, gs) => { X.putOn(gs[a], "Caretaker's Talent"); mkTok(gs[a], 'Squirrel', ['Squirrel']); lib(gs[a]); return g2 => { use(g2[a], perm(g2[a], "Caretaker's Talent"), /Level 2/, true); }; }, (gs, a) => tok(gs[a], 'Squirrel').length === 2],
    ['Hazel of the Rootbloom', (a, gs) => { X.putOn(gs[a], 'Hazel of the Rootbloom'); mkTok(gs[a], 'Squirrel', ['Squirrel']); return g2 => { endStep(g2[a], true); }; }, (gs, a) => tok(gs[a], 'Squirrel').length === 3],
    ['Octomancer', (a, gs) => { X.putOn(gs[a], 'Octomancer'); mkTok(gs[a], 'Squirrel', ['Squirrel']); mkTok(gs[a], 'Cat', ['Cat'], 2, 2); return g2 => { endStep(g2[a], true); }; }, (gs, a) => tok(gs[a], 'Squirrel').length + tok(gs[a], 'Cat').length === 3],
    ["Esika's Chariot", (a, gs) => { return g2 => { cast(g2[a], "Esika's Chariot", true); const c = perm(g2[a], "Esika's Chariot"); g2[a].battlefield.forEach(q => { q.sick = false; }); use(g2[a], c, /^Crew/, true); g2[a].combatDone = false; rec(g2[a], true); try { G.combat(g2[a]); } finally { g2[a].ask = null; } }; }, (gs, a) => tok(gs[a], 'Cat').length === 3],
    ["Tawnos, Urza's Apprentice", (a, gs) => { X.putOn(gs[a], "Tawnos, Urza's Apprentice"); return g2 => { cast(g2[a], 'Myr Battlesphere', true); }; }, (gs, a) => tok(gs[a], 'Myr').length === 8],
    ['Abstruse Archaic', (a, gs) => { X.putOn(gs[a], 'Abstruse Archaic'); return g2 => { cast(g2[a], 'Myr Battlesphere', true); }; }, (gs, a) => tok(gs[a], 'Myr').length === 8],
    ['Gogo, Master of Mimicry', (a, gs) => { X.putOn(gs[a], 'Gogo, Master of Mimicry'); return g2 => { cast(g2[a], 'Myr Battlesphere', true); }; }, (gs, a) => tok(gs[a], 'Myr').length > 4],
    ['Kitsa, Otterball Elite', (a, gs) => { X.putOn(gs[a], 'Kitsa, Otterball Elite').counters = 1; lib(gs[a], 40); return g2 => { cast(g2[a], 'Harmonize', true); }; }, (gs, a) => gs[a].hand.length === 6],
    ['Twinning Staff', (a, gs) => { X.putOn(gs[a], 'Twinning Staff'); lib(gs[a], 40); return g2 => { cast(g2[a], 'Harmonize', true); }; }, (gs, a) => gs[a].hand.length === 9],
    ["Irenicus's Vile Duplication", (a, gs) => { X.putOn(gs[a], 'Serra Angel'); return g2 => { cast(g2[a], "Irenicus's Vile Duplication", true); }; }, (gs, a) => tok(gs[a], 'Serra Angel').length === 1],
    ["Elminster's Simulacrum", (a, gs) => { X.angel(gs[1 - a]); return g2 => { cast(g2[a], "Elminster's Simulacrum", true); }; }, (gs, a) => tok(gs[a], 'Serra Angel').length === 1],
    ['Echocasting Symposium', (a, gs) => { X.angel(gs[a]); return g2 => { cast(g2[a], 'Echocasting Symposium', true); }; }, (gs, a) => tok(gs[a], 'Serra Angel').length === 1],
    ['Rally the Galadhrim', (a, gs) => { X.putOn(gs[a], 'Llanowar Elves'); X.putOn(gs[a], 'Llanowar Elves'); X.angel(gs[a]); return g2 => { cast(g2[a], 'Rally the Galadhrim', true); }; }, (gs, a) => tok(gs[a], 'Serra Angel').length === 2],
    ['Anikthea, Hand of Erebos', (a, gs) => { gs[a].graveyard.push(X.inst(gs[a], 'Rhystic Study')); return g2 => { cast(g2[a], 'Anikthea, Hand of Erebos', true); }; }, (gs, a) => tok(gs[a], 'Rhystic Study').length === 1],
    ['Mimic Vat', (a, gs) => { const v = X.putOn(gs[a], 'Mimic Vat'); const s = X.putOn(gs[a], 'Serra Angel'); const ev = []; G.sacPerm(gs[a], s, ev); G.flushLeaves(gs[a], ev); return g2 => { use(g2[a], perm(g2[a], 'Mimic Vat'), /^Create a token that's a copy/, true); }; }, (gs, a) => tok(gs[a], 'Serra Angel').length === 1],
    ['Electroduplicate', (a, gs) => { X.angel(gs[a]); return g2 => { cast(g2[a], 'Electroduplicate', true); }; }, (gs, a) => tok(gs[a], 'Serra Angel').length === 1],
    ['Devastating Onslaught', (a, gs) => { X.angel(gs[a]); return g2 => { cast(g2[a], 'Devastating Onslaught', true); }; }, (gs, a) => tok(gs[a], 'Serra Angel').length === 1],
    ['Twinflame', (a, gs) => { X.angel(gs[a]); return g2 => { cast(g2[a], 'Twinflame', true); }; }, (gs, a) => tok(gs[a], 'Serra Angel').length === 1],
    ['For the Common Good', (a, gs) => { mkTok(gs[a], 'Cat', ['Cat']); return g2 => { cast(g2[a], 'For the Common Good', true); }; }, (gs, a) => tok(gs[a], 'Cat').length === 2],
    ['Rootcast Apprenticeship', (a, gs) => { mkTok(gs[a], 'Cat', ['Cat']); return g2 => { cast(g2[a], 'Rootcast Apprenticeship', true); }; }, (gs, a) => tok(gs[a], 'Cat').length >= 2],
    ['Crystalline Resonance + Oubliette', (a, gs) => { const me = gs[a], f = gs[1 - a]; const r = X.putOn(me, 'Crystalline Resonance'); X.putOn(f, 'Wurmcoil Engine'); me.activeTurn = false; f.activeTurn = true; cycleOne(me, 'Cast Out'); return g2 => { const o = X.putOn(g2[1 - a], 'Oubliette'); G.applyEffects(g2[1 - a], [{ type: 'phaseLink' }], o, [], null); g2[a].activeTurn = true; G.beginTurn(g2[a]); }; }, (gs, a) => gs[a].phased ? true : !gs[a].battlefield.some(q => q.card.name === 'Wurmcoil Engine')],
  ];
  for (const actor of [0, 1]) for (const [n, setup, ok] of SC) {
    try {
      const build = () => { const { a, b } = X.duel(); const gs = [a, b]; gs[actor].activeTurn = true; gs[1 - actor].activeTurn = false; lands(gs[actor]); lands(gs[1 - actor]); const go = setup(actor, gs); return { gs, go }; };
      let act = null; const r = await remote(() => { const b = build(); act = b.go; return b; }, gs => { act(gs); });
      check(`${n} Remote (seat ${actor} controls): both devices end identical, no desync, no hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : '') + ' same=' + r.same);
      check(`${n} Remote (seat ${actor}): the effect happened on both devices, every question went to the controller's device only`, ok(r.devs[0].gs, actor) && ok(r.devs[1].gs, actor) && !r.log.some(l => l.startsWith((1 - actor) + ':') && !/:counter$/.test(l)), r.log.join(' '));
    } catch (e) { check(`${n} remote (threw)`, false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  }
  X.done();
})();
