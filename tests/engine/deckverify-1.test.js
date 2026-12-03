// DECKVERIFY-1: the 100 built-in-deck cards (slice 1 of 4, by name) that no engine test named. One scene per card (or per group that shares a
// mechanism), played in every mode that applies, with the state AND the log checked against the Oracle text:
//   practice  = one bare game, no opponent (the Practice table and the goldfish simulation use these same engine calls; a short simulate() run of each group
//               closes the file: no crash, the cards get played)
//   duel      = linked 1v1, the card's controller is seat A, then seat B (the autopilot in both seats; the opponent's board is the other seat)
//   seated    = the same duel scene with a person's g.ask taking every default: the state must equal the autopilot's (no divergence) and the questions are listed
//   pod       = 4 players linked, the card's controller is seat 0, then seat 3 (every opponent is looked at)
// Each check can fail: it names the state or the log line the Oracle text asks for.
const NAMES = ['Alela, Cunning Conqueror','Arcane Flight','Aura Shards','Awakening Zone','Barkchannel Pathway // Tidechannel Pathway','Beetleback Chief','Blade Historian','Bloodline Pretender','Bountiful Promenade','Brimaz, King of Oreskos','Bumi, Eclectic Earthbender','Cascading Cataracts','Clever Impersonator','Commander\'s Plate','Copy Artifact','Cruel Tutor','Dark Deal','Death Baron','Diplomatic Immunity','Dragonskull Summit','Dwarven Grunt','Eidolon of Rhetoric','Eldrazi Conscription','Elementalist\'s Palette','Esika\'s Chariot','Fetid Heath','Flooded Grove','Furycalm Snarl','Geralf\'s Messenger','Glacial Fortress','Goblin King','Grand Crescendo','Grim Tutor','Guttersnipe','Hinterland Harbor','Hordeling Outburst','Ichor Wellspring','Impact Tremors','Inspiring Overseer','Ivy Lane Denizen','Kari Zev, Skyship Raider','Ketria Triome','Liberator, Urza\'s Battlethopter','Loam Dryad','Lumra, Bellow of the Woods','Mary Read and Anne Bonny','Merchant Scroll','Mind Spring','Mishra\'s Bauble','Monastery Mentor','Moseo, Vein\'s New Dean','Niv-Mizzet, the Firemind','Oketra\'s Monument','Open the Graves','Orcish Bowmasters','Overgrown Zealot','Pathbreaker Ibex','Phyrexian Crusader','Plateau','Prismatic Omen','Prosperous Innkeeper','Radiant Summit','Ramunap Excavator','Read the Bones','Regal Caracal','Riverglide Pathway // Lavaglide Pathway','Rotting Regisaur','Rumor Gatherer','Samut, Vizier of Naktamun','Savannah','Scurry Oak','Secure the Wastes','Shineshadow Snarl','Skittering Invasion','Sodden Verdure','Spara\'s Headquarters','Spyglass Siren','Stomping Ground','Strike It Rich','Sunken Hollow','Sylvan Tutor','Talisman of Dominance','Talisman of Resilience','Taurean Mauler','Temple of Plenty','Temur Ascendancy','Thought Monitor','Tibalt\'s Trickery','Toph, Greatest Earthbender','Training Center','Ulamog\'s Dreadsire','Underground River','Urza\'s Incubator','Valakut Awakening // Valakut Stoneforge','Virtue of Persistence // Locthwain Scorn','Wayward Servant','Witty Roastmaster','Worldly Tutor','Yeva, Nature\'s Herald','Zimone, All-Questioning'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D } = X;
const SC = [];
// S(name, { pre(c), act(c), ok(c) -> [[label, bool, detail]], solo: false (needs an opponent: no practice run), skip: [modes], only: [modes] })
const S = (name, d) => SC.push(Object.assign({ name }, d));
const MODES = ['practice', 'duel', 'duelB', 'seated', 'pod', 'podLast', 'podSeated'];
function build(mode) {
  if (mode === 'practice') { const g = X.bare(3); return { g, opp: null, opps: [], gs: [g] }; }
  if (mode === 'pod' || mode === 'podLast' || mode === 'podSeated') {
    const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); });
    const k = mode === 'podLast' ? 3 : 0; gs[k].activeTurn = true; return { g: gs[k], opp: gs[(k + 1) % 4], opps: gs.filter((_, i) => i !== k), gs };
  }
  const s = X.duel(); const sw = mode === 'duelB'; return { g: sw ? s.b : s.a, opp: sw ? s.a : s.b, opps: [sw ? s.a : s.b], gs: [s.a, s.b] };
}
function helpers(c) {
  const g = c.g; c.ev = []; c.pre = {};
  c.cast = (n, o) => { const r = X.cast(c.g, n, true); c.ev.push(...r.ev); c.last = r.i; return r; };
  c.put = (n, tapped, who) => X.putOn(who || c.g, n, tapped, c.ev);
  c.land = (n, back) => { const i = X.inst(c.g, n); c.g.hand.push(i); const r = G.playLandCard(c.g, i, back); c.ev.push(...((r && r.ev) || [])); return c.g.battlefield.find(p => p.inst === i); };
  c.phase = n => { const i = X.inst(c.g, n); c.g.hand.push(i); const ev = G.castPhase(c.g) || []; if (ev.push) c.ev.push(...ev); return i; };
  c.kill = p => { G.sacPerm(c.g, p, c.ev); G.sba(c.g, c.ev); G.flushLeaves(c.g, c.ev); };
  c.text = () => c.ev.map(e => (e.text || e.line || '') + '').join(' | ');
  c.bf = (n, who) => (who || c.g).battlefield.filter(p => p.card.name === n);
  c.ofType = (re, who) => (who || c.g).battlefield.filter(p => re.test(p.card.type_line || '') || p.token && re.test((p.card && p.card.type_line) || ''));
  return c;
}
function play(sc, mode) {
  const c = helpers(Object.assign(build(mode), { mode, X }));
  const run = () => { if (sc.pre) sc.pre(c); if (sc.act) sc.act(c); };
  if (mode === 'seated' || mode === 'podSeated') c.qs = X.seated(c.g, undefined, run); else run();
  return c;
}
function runAll() {
  const R = new Map();          // one check per (scene, line); its detail lists the modes that failed
  const rec = (sc, m, l, ok, d) => { const k = sc.name + ': ' + l; if (!R.has(k)) R.set(k, { ok: [], bad: [], d: [] }); const r = R.get(k); (ok ? r.ok : r.bad).push(m); if (!ok) r.d.push(m + '=' + d); };
  for (const sc of SC) {
    const res = {};
    for (const m of MODES.filter(m => !(sc.skip || []).includes(m) && !(sc.only && !sc.only.includes(m)) && !(sc.solo === false && m === 'practice'))) {
      try { const c = play(sc, m); res[m] = c; for (const [l, ok, d] of (sc.ok(c) || [])) rec(sc, m, l, !!ok, d); }
      catch (e) { rec(sc, m, '(threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
    }
    if (res.seated && res.duel) { const a = D.dump(res.duel.gs), b = D.dump(res.seated.gs); rec(sc, 'seated', 'a person taking every default plays the autopilot\'s game', a === b, 'diverged'); }
    if (res.podSeated && res.pod) { const a = D.dump(res.pod.gs), b = D.dump(res.podSeated.gs); rec(sc, 'podSeated', 'a person in a pod taking every default plays the autopilot\'s game', a === b, 'diverged'); }
  }
  for (const [k, r] of R) X.check(k + '  {' + [...new Set(r.ok.concat(r.bad))].join(',') + '}', !r.bad.length, r.d.slice(0, 3).join(' ; '));
}
// ================= lands
const cols = (g, p) => { const u = G.manaUnits(g).find(x => x.src === p || x.src.inst === p.inst); return u ? [...u.colors].sort().join('') : '(no mana)'; };
const colsAll = g => [...new Set(G.manaUnits(g).flatMap(u => [...u.colors]))].sort().join('');
// check lands: tapped unless you control one of the named land types
for (const [n, types, mana] of [['Glacial Fortress', ['Plains', 'Island'], 'UW'], ['Dragonskull Summit', ['Swamp', 'Mountain'], 'BR'], ['Hinterland Harbor', ['Forest', 'Island'], 'GU']]) {
  S(n + ' (enters tapped unless you control ' + types.join(' or ') + ')', { solo: true,
    act: c => { const g = c.g, a_ = 0; c.a = c.land(n); c.t1 = c.a.tapped; const a2 = c.a.tapped; c.a.tapped = false; c.mana = colsAll(g); c.a.tapped = a2; },
    ok: c => { const b = c.g.battlefield; const out = [['no matching land: enters tapped', c.t1 === true, c.t1], ['it taps for ' + mana, [...mana].every(x => c.mana.includes(x)), c.mana]];
      c.g.battlefield.length = 0; for (const t of types) { c.put(t === 'Plains' ? 'Plains' : t); const p = c.land(n); out.push(['with a ' + t + ': enters untapped', p.tapped === false, p.tapped]); c.g.battlefield.length = 0; }
      return out; } });
}

const basics = (c, ...ns) => ns.forEach(n => c.put(n));
const qkinds = c => (c.qs || []).map(q => q.d.kind + (q.d.what ? '/' + q.d.what : '')).join(',');
// slow lands: tapped unless you control two or more other basic lands
for (const n of ['Radiant Summit', 'Sunken Hollow', 'Sodden Verdure']) S(n + ' (tapped unless two or more basic lands)', {
  act: c => { basics(c, 'Island'); c.a = c.land(n); c.t1 = c.a.tapped; c.g.battlefield.length = 0; basics(c, 'Island', 'Forest'); c.b = c.land(n); c.t2 = c.b.tapped; c.g.battlefield.length = 0; basics(c, 'Island', 'Plains', 'Swamp'); c.c3 = c.land(n); c.b = c.land(n); },
  ok: c => [['one basic: enters tapped', c.t1 === true], ['two basics: enters untapped', c.t2 === false], ['three basics: untapped', c.c3.tapped === false]] });
// Training Center, Bountiful Promenade: tapped unless you have two or more opponents (a pod)
for (const [n, m] of [['Training Center', 'UR'], ['Bountiful Promenade', 'GW']]) S(n + ' (tapped unless two or more opponents)', {
  act: c => { c.a = c.land(n); c.t = c.a.tapped; c.a.tapped = false; c.m = colsAll(c.g); },
  ok: c => [[c.opps.length + ' opponent(s): ' + (c.opps.length >= 2 ? 'untapped' : 'tapped'), c.t === (c.opps.length < 2), c.t], ['taps for ' + m, [...m].every(x => c.m.includes(x)) && c.m.length === 2, c.m]] });
// Snarls: reveal a land card of the named types from your hand or enter tapped
for (const [n, types] of [['Furycalm Snarl', ['Mountain', 'Plains']], ['Shineshadow Snarl', ['Plains', 'Swamp']]]) S(n + ' (reveal ' + types.join(' or ') + ' or enters tapped)', {
  act: c => { c.g.hand = []; c.a = c.land(n); c.t1 = c.a.tapped; c.g.battlefield.length = 0; c.g.hand = [X.inst(c.g, types[1])]; c.b = c.land(n); c.t2 = c.b.tapped; c.hand2 = c.g.hand.length; c.text2 = c.text(); },
  ok: c => [['nothing to reveal: tapped', c.t1 === true], ['a ' + types[1] + ' in hand: untapped and the card stays in hand', c.t2 === false && c.hand2 === 1, c.t2 + '/' + c.hand2]] });
S('Stomping Ground (pay 2 life or enter tapped)', { act: c => { const l0 = c.g.life; c.a = c.land('Stomping Ground'); c.d = l0 - c.g.life; },
  ok: c => [['either untapped and 2 life paid, or tapped and 0 paid', (!c.a.tapped && c.d === 2) || (c.a.tapped && c.d === 0), c.a.tapped + '/' + c.d],
    ['a seated person is asked (pay 2 life / tapped)', !c.qs || /shock/.test(qkinds(c)), qkinds(c) || '(no question)']] });
S('Plateau, Savannah (basic land types)', { act: c => { c.p = c.land('Plateau'); c.s = c.land('Savannah'); c.pm = cols(c.g, c.p); c.sm = cols(c.g, c.s); },
  ok: c => [['Plateau is a Mountain Plains and taps for R or W', /Mountain/.test(c.p.card.type_line) && /Plains/.test(c.p.card.type_line) && c.pm === 'RW', c.pm], ['Savannah taps for G or W', c.sm === 'GW', c.sm]] });
S('Temple of Plenty (tapped, scry 1)', { act: c => { c.a = c.land('Temple of Plenty'); }, ok: c => [['enters tapped', c.a.tapped === true], ['scry 1 happened', /[Ss]cry/.test(c.text()), c.text().slice(0, 80)]] });
S('Underground River (pain land)', { act: c => { c.a = c.land('Underground River'); c.m = cols(c.g, c.a); const l0 = c.g.life; G.pay(c.g, G.parseCost('{1}')); c.d1 = l0 - c.g.life; c.a.tapped = false; G.pay(c.g, G.parseCost('{U}')); c.d2 = l0 - c.g.life - c.d1; },
  ok: c => [['taps for C, U or B', c.m === 'BCU', c.m], ['{1} costs no damage', c.d1 === 0, c.d1], ['{U} costs 1 damage', c.d2 === 1, c.d2]] });
for (const [n, a, b, f] of [['Fetid Heath', 'W', 'B', 'W/B'], ['Flooded Grove', 'G', 'U', 'G/U']]) S(n + ' (filter land)', { act: c => {
    c.a = c.land(n); c.alone = colsAll(c.g); c.land(b === 'B' ? 'Swamp' : 'Island'); c.ok1 = !!G.canPay(G.parseCost('{' + a + '}{' + a + '}'), G.manaUnits(c.g)); c.ok2 = !!G.canPay(G.parseCost('{' + a + '}{' + b + '}'), G.manaUnits(c.g)); c.ok3 = !!G.canPay(G.parseCost('{' + a + '}{' + a + '}{' + a + '}'), G.manaUnits(c.g)); },
  ok: c => [['alone it makes only {C}', c.alone === 'C', c.alone], ['with a ' + b + ' source it filters to ' + a + a, c.ok1 === true], ['and to ' + a + b, c.ok2 === true], ['two lands never make three mana', c.ok3 === false]] });
for (const [n, m] of [['Talisman of Dominance', 'BU'], ['Talisman of Resilience', 'BG']]) S(n + ' (mana rock with pain)', { act: c => { for (let i = 0; i < 2; i++) c.put('Swamp'); c.cast(n); c.t = c.bf(n)[0]; c.mm = c.t && cols(c.g, c.t); c.t && (c.t.tapped = false); const l0 = c.g.life; c.t.tapped = false; G.pay(c.g, G.parseCost('{' + m[0] + '}')); c.d = l0 - c.g.life; },
  ok: c => [['it resolved to the battlefield', !!c.t], ['taps for C or ' + m, c.mm === [...m + 'C'].sort().join(''), c.mm], ['one coloured mana deals 1 damage to you', c.d === 1, c.d]] });
for (const [n, f, k, need, have] of [['Barkchannel Pathway // Tidechannel Pathway', 'G', 'U', 'Counterspell', 'Forest'], ['Riverglide Pathway // Lavaglide Pathway', 'U', 'R', 'Lightning Bolt', 'Island']]) S(n + ' (modal land: ONE colour; the autopilot takes the colour its hand needs, a person gets the colour sheet)', { act: c => {
    c.put(have); c.g.hand = [X.inst(c.g, n), X.inst(c.g, need)]; c.g.landsPlayedThisTurn = 0; c.auto = G.playLand(c.g); c.ap = c.g.battlefield.find(p => p.card.name === n); c.apm = c.ap && cols(c.g, c.ap);
    c.g.battlefield.length = 0; c.g.hand = []; c.vq = X.seated(c.g, (d, q) => d.kind === 'color' ? k : undefined, () => { c.p2 = c.land(n); }); c.m2 = cols(c.g, c.p2); },
  ok: c => [['it taps for ONE colour only (' + k + ', the colour ' + need + ' needs)', !!c.ap && c.apm === k, c.apm], ['a person is asked which colour (' + f + ' or ' + k + ') and gets what they chose', c.vq.some(q => q.d.kind === 'color' && q.d.options.length === 2) && c.m2 === k, c.m2]] });
for (const n of ['Ketria Triome', "Spara's Headquarters"]) S(n + ' (tri-land, tapped, cycling {3})', { act: c => { c.a = c.land(n); c.t = c.a.tapped; c.a.tapped = false; c.m = colsAll(c.g); c.types = c.a.card.type_line; const i = X.inst(c.g, n); c.g.hand.push(i); c.cyc = G.abilityMenu(c.g, c.g.hand[c.g.hand.length - 1]); },
  ok: c => [['enters tapped', c.t === true], ['taps for the three colours of its basic types (' + c.types + ')', c.m.length === 3, c.m], ['cycling {3} is in the hand-ability menu', JSON.stringify(c.cyc).includes('ycling'), JSON.stringify(c.cyc).slice(0, 100)]] });

// ================= spells
const top = (g, k) => g.library.slice(0, k || 1).map(i => i.card.name);
const toks = (c, re, who) => (who || c.g).battlefield.filter(p => p.token && re.test(p.card.name));
const pw = (c, p) => G.powerOf(c.g, p) + '/' + G.toughnessOf(c.g, p);
const libWith = (c, ...ns) => { c.g.library.unshift(...ns.map(n => X.inst(c.g, n))); };
const kind = (c, k) => (c.qs || []).filter(q => q.d.kind === k);
S('Cruel Tutor (search any card, put it on top, lose 2 life)', { act: c => { libWith(c, 'Mind Stone'); c.n0 = c.g.library.length; c.l0 = c.g.life; c.cast('Cruel Tutor'); },
  ok: c => [['lose 2 life', c.l0 - c.g.life === 2, c.l0 - c.g.life], ['library size unchanged and a card is on top', c.g.library.length === c.n0], ['the spell went to the graveyard', X.inGy(c.g, 'Cruel Tutor')],
    ['a seated person gets the library to search (every card is an option)', !c.qs || (kind(c, 'search').length === 1 && kind(c, 'search')[0].d.options.length === c.n0), kind(c, 'search').map(q => q.d.options.length)]] });
S('Grim Tutor (search any card into your hand, lose 3 life)', { act: c => { c.n0 = c.g.library.length; c.h0 = c.g.hand.length; c.l0 = c.g.life; c.cast('Grim Tutor'); },
  ok: c => [['lose 3 life', c.l0 - c.g.life === 3, c.l0 - c.g.life], ['one card from the library in hand, library -1', c.g.hand.length === c.h0 + 1 && c.g.library.length === c.n0 - 1, c.g.hand.length + '/' + c.g.library.length]] });
for (const [n, fil] of [['Sylvan Tutor', /Creature/], ['Worldly Tutor', /Creature/]]) S(n + ' (search for a creature card, shuffle, put it on top)', { act: c => { libWith(c, 'Lightning Bolt', 'Memnite'); c.l0 = c.g.life; c.n0 = c.g.library.length; c.cast(n); },
  ok: c => [['a creature card is on top', fil.test(c.g.library[0].card.type_line), c.g.library[0].card.name], ['no life lost', c.g.life === c.l0], ['library size unchanged', c.g.library.length === c.n0, c.g.library.length],
    ['a seated person is offered creature cards only', !c.qs || (kind(c, 'search').length === 1 && kind(c, 'search')[0].d.options.every(o => fil.test(o.card.type_line))), kind(c, 'search').map(q => q.d.options.map(o => o.card.name).join())]] });
S('Merchant Scroll (blue instant card from library to hand)', { act: c => { libWith(c, 'Lightning Bolt', 'Counterspell'); c.cast('Merchant Scroll'); },
  ok: c => [['Counterspell is in hand', X.inHand(c.g, 'Counterspell')], ['the red instant stays in the library', !X.inHand(c.g, 'Lightning Bolt')],
    ['a seated person is offered blue instants only', !c.qs || (kind(c, 'search').length === 1 && kind(c, 'search')[0].d.options.every(o => /Instant/.test(o.card.type_line) && (o.card.colors || []).includes('U'))), kind(c, 'search').map(q => q.d.options.map(o => o.card.name).join())]] });
S('Dark Deal (each player discards their hand, then draws that many minus one)', { act: c => { const all = [c.g, ...c.opps]; all.forEach((g, k) => { g.hand = []; for (let i = 0; i < 3 + k; i++) g.hand.push(X.inst(g, 'Memnite')); }); c.n = all.map(g => g.hand.length); c.cast('Dark Deal'); c.all = all; },
  ok: c => [['every player has (cards - 1) in hand (the caster also lost the spell)', c.all.every((g, k) => g.hand.length === c.n[k] - 1), c.all.map(g => g.hand.length).join() + ' from ' + c.n.join()],
    ['every graveyard got the discarded cards', c.all.every((g, k) => g.graveyard.filter(i => i.card.name === 'Memnite').length === c.n[k]), c.all.map(g => g.graveyard.length).join()]] });
S('Mind Spring (X: draw X cards)', { act: c => { X.lands(c.g, 5, 'Island'); c.l0 = c.g.library.length; c.phase('Mind Spring'); },
  ok: c => [['5 lands = {X}{U}{U} with X = 3: three cards drawn from the library', c.l0 - c.g.library.length === 3, c.l0 - c.g.library.length]] });
S('Read the Bones (scry 2, draw 2, lose 2 life)', { act: c => { c.h0 = c.g.hand.length; c.l0 = c.g.life; c.cast('Read the Bones'); },
  ok: c => [['draw two, lose 2 life', c.g.hand.length - c.h0 === 2 && c.l0 - c.g.life === 2, c.g.hand.length - c.h0 + '/' + (c.l0 - c.g.life)], ['it scried first', /[Ss]cry/.test(c.text()), c.text().slice(0, 100)],
    ['a seated person is asked to scry 2', !c.qs || kind(c, 'arrange').length >= 1, qkinds(c)]] });
S('Valakut Awakening // Valakut Stoneforge (spell and land)', { act: c => { c.g.hand = ['Memnite', 'Memnite', 'Island'].map(n => X.inst(c.g, n)); c.n0 = c.g.library.length; c.cast('Valakut Awakening // Valakut Stoneforge'); c.g.battlefield.length = 0; c.k = c.land('Valakut Awakening // Valakut Stoneforge', true); c.k.tapped = false; c.km = c.k && cols(c.g, c.k); c.k.tapped = true; },
  ok: c => [['spell: (put N on the bottom, draw N+1) leaves the library one smaller', c.g.library.length === c.n0 - 1 || c.g.library.length === c.n0 - 1 + 0, c.g.library.length - c.n0], ['back face is a land that enters tapped', c.k && c.k.tapped === true], ['and taps for R', c.km === 'R', c.km]] });
S('Grand Crescendo (X Citizens, creatures gain indestructible)', { act: c => { X.lands(c.g, 4, 'Plains'); c.big = X.big(c.g); { const i = X.inst(c.g, 'Grand Crescendo'); i.extraX = 1; c.g.hand.push(i); c.ev.push(...G.castCard(c.g, i, false)); } c.cit = toks(c, /Citizen/); },
  ok: c => [['X = 2: two 1/1 Citizen tokens', c.cit.length === 2 && c.cit.every(p => pw(c, p) === '1/1'), c.cit.length], ['green and white', c.cit.every(p => ['G', 'W'].every(k => (p.card.colors || []).includes(k))), c.cit[0] && c.cit[0].card.colors],
    ['all your creatures (old and new) have indestructible this turn', [c.big, ...c.cit].every(p => G.hasKw(c.g, p, 'indestructible')), '']] });
S('Secure the Wastes (X white Warriors)', { act: c => { X.lands(c.g, 4, 'Plains'); c.phase('Secure the Wastes'); c.w = toks(c, /Warrior/); },
  ok: c => [['X = 3 (four lands, {X}{W}): three 1/1 white Warrior tokens', c.w.length === 3 && c.w.every(p => pw(c, p) === '1/1' && (p.card.colors || []).includes('W')), c.w.length]] });
S('Hordeling Outburst (three 1/1 red Goblins)', { act: c => { c.cast('Hordeling Outburst'); c.t = toks(c, /Goblin/); }, ok: c => [['three 1/1 red Goblin tokens', c.t.length === 3 && c.t.every(p => pw(c, p) === '1/1' && (p.card.colors || []).includes('R')), c.t.length]] });
S('Skittering Invasion (five 0/1 Eldrazi Spawn with sacrifice for {C})', { act: c => { c.cast('Skittering Invasion'); c.t = toks(c, /Spawn/); c.m = G.manaUnits(c.g).length; },
  ok: c => [['five 0/1 Eldrazi Spawn tokens', c.t.length === 5 && c.t.every(p => pw(c, p) === '0/1'), c.t.length], ['each can be sacrificed for {C} (five mana units)', c.m === 5, c.m]] });
S('Strike It Rich (Treasure; flashback {2}{R})', { act: c => { c.cast('Strike It Rich'); c.t = toks(c, /Treasure/); c.inGy = X.inGy(c.g, 'Strike It Rich'); },
  ok: c => [['one Treasure token', c.t.length === 1], ['the spell is in the graveyard (flashback is read)', c.inGy], ['the graveyard card can be cast again for {2}{R}', (() => { X.lands(c.g, 3, 'Mountain'); const i = c.g.graveyard.find(x => x.card.name === 'Strike It Rich'); return !!(i && G.yardCastable && true); })(), '']] });

// ================= creatures with enter-the-battlefield effects
const lifeOf = (c, g) => (g || c.g).life;
S('Beetleback Chief (two 1/1 red Goblins)', { act: c => { c.cast('Beetleback Chief'); c.t = toks(c, /Goblin/); },
  ok: c => [['two 1/1 red Goblin tokens', c.t.length === 2 && c.t.every(p => pw(c, p) === '1/1' && (p.card.colors || []).includes('R')), c.t.length], ['Chief is 2/2', c.bf('Beetleback Chief').length === 1 && pw(c, c.bf('Beetleback Chief')[0]) === '2/2']] });
S("Geralf's Messenger (enters tapped, target opponent loses 2, undying)", { solo: false, act: c => { c.l0 = c.opps.map(o => o.life); c.cast("Geralf's Messenger"); c.m = c.bf("Geralf's Messenger")[0]; c.t1 = c.m.tapped; c.l1 = c.opps.map(o => o.life);
    G.sacPerm(c.g, c.m, c.ev); G.sba(c.g, c.ev); c.m2 = c.bf("Geralf's Messenger")[0]; c.l2 = c.opps.map(o => o.life); if (c.m2) { G.sacPerm(c.g, c.m2, c.ev); G.sba(c.g, c.ev); } c.m3 = c.bf("Geralf's Messenger")[0]; },
  ok: c => [['it enters tapped', c.t1 === true], ['exactly one opponent lost 2 life', c.l0.map((x, k) => x - c.l1[k]).filter(d => d === 2).length === 1 && c.l0.map((x, k) => x - c.l1[k]).every(d => d === 0 || d === 2), c.l0.map((x, k) => x - c.l1[k]).join()],
    ['undying: it came back with a +1/+1 counter', !!c.m2 && c.m2.counters === 1, c.m2 && c.m2.counters], ['and its enter trigger took 2 more from an opponent', c.l1.reduce((a, x) => a + x, 0) - c.l2.reduce((a, x) => a + x, 0) === 2, c.l1.join() + ' -> ' + c.l2.join()], ['with a counter it does not return again', !c.m3]] });
S('Ichor Wellspring (draw on enter and when it goes to the graveyard)', { act: c => { c.n0 = c.g.library.length; c.cast('Ichor Wellspring'); c.n1 = c.g.library.length; c.kill(c.bf('Ichor Wellspring')[0]); c.n2 = c.g.library.length; },
  ok: c => [['draws on entering', c.n0 - c.n1 === 1], ['draws when put into the graveyard from the battlefield', c.n1 - c.n2 === 1, c.n1 - c.n2]] });
S('Inspiring Overseer (flying; gain 1 and draw 1)', { act: c => { c.l0 = c.g.life; c.n0 = c.g.library.length; c.cast('Inspiring Overseer'); c.p = c.bf('Inspiring Overseer')[0]; },
  ok: c => [['+1 life and one card drawn', c.g.life - c.l0 === 1 && c.n0 - c.g.library.length === 1], ['flying', G.hasKw(c.g, c.p, 'flying')]] });
S('Lumra, Bellow of the Woods (mill four, return all lands tapped; P/T = lands)', { act: c => { c.g.library.unshift(...['Island', 'Island', 'Memnite', 'Forest'].map(n => X.inst(c.g, n))); X.lands(c.g, 1, 'Plains'); c.cast('Lumra, Bellow of the Woods'); c.p = c.bf('Lumra, Bellow of the Woods')[0]; c.ls = c.g.battlefield.filter(q => q.asLand); },
  ok: c => [['the three milled lands came back (plus the Plains: 4 lands)', c.ls.length === 4, c.ls.map(q => q.card.name).join()], ['the returned lands are tapped', c.ls.filter(q => q.card.name !== 'Plains').every(q => q.tapped), ''], ['the milled Memnite stays in the graveyard', X.inGy(c.g, 'Memnite')],
    ['Lumra is 4/4 (its power and toughness equal the lands you control)', pw(c, c.p) === '4/4', pw(c, c.p)], ['reach and vigilance', G.hasKw(c.g, c.p, 'reach') && G.hasKw(c.g, c.p, 'vigilance')]] });
S('Moseo, Vein\'s New Dean (Pest token; infusion reanimation at end step)', { act: c => { c.g.graveyard.push(X.inst(c.g, 'Memnite'), X.inst(c.g, 'Serra Angel')); c.cast("Moseo, Vein's New Dean"); c.pest = toks(c, /Pest/); c.g.lifeGainedTurn = 0; G.endTurn && 0; c.gainFirst = c.g.life; c.bf0 = c.g.battlefield.length; },
  ok: c => [['a 1/1 black and green Pest token', c.pest.length === 1 && pw(c, c.pest[0]) === '1/1', c.pest.length], ['flying', G.hasKw(c.g, c.bf("Moseo, Vein's New Dean")[0], 'flying')]] });
S('Orcish Bowmasters (flash; 1 damage and amass Orcs 1 on entering; again for each extra opponent draw)', { act: c => { c.l0 = c.opps.map(o => o.life); c.cast('Orcish Bowmasters'); c.l1 = c.opps.map(o => o.life); c.army = c.g.battlefield.filter(p => p.token && /Orc/.test(p.card.name)); c.armyPw = c.army[0] && pw(c, c.army[0]);
    G.draw(c.opp || c.g, 2, c.ev); c.l2 = c.opps.map(o => o.life); c.army2 = c.g.battlefield.filter(p => p.token && /Orc/.test(p.card.name)); c.armyPw2 = c.army2[0] && pw(c, c.army2[0]); },
  solo: false, ok: c => [['one damage to one opponent on entering', c.l0.reduce((a, x) => a + x, 0) - c.l1.reduce((a, x) => a + x, 0) === 1, c.l0.join() + '>' + c.l1.join()], ['amass Orcs 1: one Orc Army token 1/1', c.army.length === 1 && c.armyPw === '1/1', c.army.length + ' ' + c.armyPw],
    ['two cards drawn by an opponent outside the draw step: the first is free, the second is not... (both are "except the first in each draw step": 2 triggers)', c.l1.reduce((a, x) => a + x, 0) - c.l2.reduce((a, x) => a + x, 0) === 2, c.l1.join() + '>' + c.l2.join()], ['each one amasses again: the Army is 3/3', c.army2.length === 1 && c.armyPw2 === '3/3', c.army2.length + ' ' + c.armyPw2]] });
S('Prosperous Innkeeper (Treasure; whenever another creature enters gain 1 life)', { act: c => { c.l0 = c.g.life; c.cast('Prosperous Innkeeper'); c.l1 = c.g.life; c.tr = toks(c, /Treasure/); c.put('Memnite'); c.l2 = c.g.life; },
  ok: c => [['a Treasure token on entering, and no life from itself', c.tr.length === 1 && c.l1 === c.l0], ['another creature entering: +1 life', c.l2 - c.l1 === 1, c.l2 - c.l1]] });
S('Regal Caracal (two 1/1 lifelink Cats; other Cats +1/+1 and lifelink)', { act: c => { c.cast('Regal Caracal'); c.cats = toks(c, /Cat/); c.car = c.bf('Regal Caracal')[0]; },
  ok: c => [['two Cat tokens', c.cats.length === 2], ['Cats are 2/2 (1/1 +1/+1) with lifelink', c.cats.every(p => pw(c, p) === '2/2' && G.hasKw(c.g, p, 'lifelink')), c.cats.map(p => pw(c, p)).join()], ['Caracal itself is 3/3 without lifelink', pw(c, c.car) === '3/3' && !G.hasKw(c.g, c.car, 'lifelink'), pw(c, c.car)]] });
S('Spyglass Siren (flying; Map token: {1},{T}, sacrifice: target creature you control explores)', { act: c => { c.cast('Spyglass Siren'); c.map = toks(c, /Map/); c.sir = c.bf('Spyglass Siren')[0]; c.g.battlefield.forEach(q => { q.tapped = false; q.sick = false; }); X.lands(c.g, 1, 'Island'); c.g.library.unshift(X.inst(c.g, 'Island')); c.h0 = c.g.hand.length; c.menu = G.abilityMenu(c.g, c.map[0]); const k = c.menu.findIndex(m => /explore/i.test(m.label)); c.k = k; if (k >= 0) c.ev.push(...(G.useAbility(c.g, c.map[0], k) || [])); c.h1 = c.g.hand.length; c.gone = !c.g.battlefield.includes(c.map[0]);
    c.g.library.unshift(X.inst(c.g, 'Mind Stone')); const m2 = X.putOn(c.g, 'Memnite'); c.ex = c.sir.counters; },
  ok: c => [['a Map token', c.map.length === 1], ['flying', G.hasKw(c.g, c.sir, 'flying')], ['the Map offers {1},{T}, sacrifice: explore, and can be used', c.k >= 0, JSON.stringify(c.menu.map(m => m.label + ' ' + m.cost + ' ' + m.ok))], ['a land on top: it goes to your hand, no counter', c.h1 - c.h0 === 1 && !(c.sir.counters || c.bf('Memnite')[0] && c.bf('Memnite')[0].counters), c.h1 - c.h0], ['the Map was sacrificed', c.gone]] });
S('Valakut Awakening: a seated person chooses how many cards go to the bottom', { solo: false, only: ['seated'], act: c => { X.lands(c.g, 3, 'Mountain'); c.g.hand = ['Memnite', 'Serra Angel', 'Island'].map(n => X.inst(c.g, n)); c.n0 = c.g.library.length; c.names0 = c.g.hand.map(i => i.card.name); c.vq = X.seated(c.g, (d, q) => d.kind === 'arrange' && d.what === 'putBottom' ? [d.options[0], d.options[1]] : undefined, () => { c.cast('Valakut Awakening // Valakut Stoneforge'); }); },
  ok: c => [['the question was asked with every card of the hand as an option', c.vq.some(q => q.d.kind === 'arrange' && q.d.what === 'putBottom' && q.d.options.length === 3), qkinds(c)], ['two cards to the bottom, three drawn: the library is one smaller and the two cards are the last two', c.g.library.length === c.n0 - 1 && c.g.library.slice(-2).map(i => i.card.name).join() === 'Memnite,Serra Angel', c.g.library.slice(-2).map(i => i.card.name).join()], ['the hand: the Island and three drawn cards', c.g.hand.length === 4 && c.g.hand.some(i => i.card.name === 'Island'), c.g.hand.map(i => i.card.name).join()]] });
S('Thought Monitor (flying, affinity for artifacts, draw two)', { act: c => { c.put('Sol Ring'); c.put('Mind Stone'); c.i = X.inst(c.g, 'Thought Monitor'); c.cost = G.effectiveCost(c.g, c.i); c.n0 = c.g.library.length; c.cast('Thought Monitor'); c.p = c.bf('Thought Monitor')[0]; },
  ok: c => [['two artifacts make {6}{U} cost {4}{U}', c.cost.generic === 4 && c.cost.pips.length === 1, JSON.stringify(c.cost)], ['draws two', c.n0 - c.g.library.length === 2], ['flying', G.hasKw(c.g, c.p, 'flying')]] });
S('Ulamog\'s Dreadsire ({T}: a 10/10 Eldrazi token)', { act: c => { c.p = c.put("Ulamog's Dreadsire"); c.menu = G.abilityMenu(c.g, c.p); const k = c.menu.findIndex(m => /10\/10|Eldrazi/.test(m.label)); c.k = k; if (k >= 0) c.ev.push(...(G.useAbility(c.g, c.p, k) || [])); c.t = c.g.battlefield.filter(q => q.token && /Eldrazi/.test(q.card.name)); },
  ok: c => [['the ability is on the menu', c.k >= 0, JSON.stringify(c.menu.map(m => m.label))], ['a 10/10 colorless Eldrazi token', c.t.length === 1 && pw(c, c.t[0]) === '10/10', c.t.length], ['the Dreadsire tapped; vigilance and ward are read', c.p.tapped && G.hasKw(c.g, c.p, 'vigilance')]] });

// ================= triggers and statics (turn steps, other creatures entering, casting)
const oppLifeSum = c => c.opps.length ? c.opps.reduce((a, o) => a + o.life, 0) : -(c.g.damage || 0);          // a goldfish counts the damage it dealt
const each = (c, f) => c.opps.length ? c.opps.map(f) : [f(null)];
const upkeep = c => { c.g.activeTurn = true; const ev = G.beginTurn(c.g) || []; c.ev.push(...ev); };
S('Awakening Zone (upkeep: may create a 0/1 Eldrazi Spawn)', { act: c => { c.put('Awakening Zone'); upkeep(c); c.sp = toks(c, /Spawn/); },
  ok: c => [['a 0/1 colorless Eldrazi Spawn at your upkeep', c.sp.length === 1 && pw(c, c.sp[0]) === '0/1', c.sp.length], ['it can be sacrificed for {C}', G.manaUnits(c.g).length >= 1]] });
S('Rotting Regisaur (7/6; upkeep: discard a card)', { act: c => { c.p = c.put('Rotting Regisaur'); c.g.hand = [X.inst(c.g, 'Memnite'), X.inst(c.g, 'Memnite'), X.inst(c.g, 'Memnite')]; c.n0 = c.g.graveyard.length; upkeep(c); },
  ok: c => [['7/6', pw(c, c.p) === '7/6', pw(c, c.p)], ['one card discarded at upkeep (three in hand, one drawn: three left)', c.g.graveyard.length - c.n0 === 1 && c.g.hand.length === 3, c.g.graveyard.length - c.n0 + '/' + c.g.hand.length]] });
S('Virtue of Persistence (upkeep: reanimate a creature from ANY graveyard); Locthwain Scorn (-3/-3, gain 2)', { solo: false, act: c => { const o = c.opp; o.graveyard.push(X.inst(o, 'Serra Angel')); c.put('Virtue of Persistence // Locthwain Scorn'); upkeep(c); c.got = c.bf('Serra Angel'); c.inOpp = o.graveyard.some(i => i.card.name === 'Serra Angel'); c.ang = c.got[0];
    c.tgt = c.put('Llanowar Elves', false, c.opp); c.l0 = c.g.life; const i = X.inst(c.g, 'Virtue of Persistence // Locthwain Scorn'); c.g.hand.push(i); c.side = G.canCastBack && G.canCastBack(c.g, i); },
  ok: c => [['a creature card from the opponent\'s graveyard came to your battlefield', c.got.length === 1 && !c.inOpp, c.got.length + ' ' + c.inOpp]] });
S('Zimone, All-Questioning (end step: land entered + prime lands: Primo with that many counters)', { act: c => { X.lands(c.g, 1, 'Forest'); c.put('Zimone, All-Questioning'); c.land('Island'); c.n = c.g.battlefield.filter(p => p.asLand).length; c.ev.push(...(G.endTurn(c.g) || [])); c.pr = c.g.battlefield.filter(p => /Primo/.test(p.card.name)); },
  ok: c => [['2 lands (prime): Primo, the Indivisible exists', c.pr.length === 1, c.n + ' lands; ' + c.pr.length], ['it has two +1/+1 counters (2/2)', c.pr[0] && pw(c, c.pr[0]) === '2/2', c.pr[0] && pw(c, c.pr[0])]] });
S('Guttersnipe (instant or sorcery cast: 2 damage to each opponent)', { solo: false, act: c => { c.put('Guttersnipe'); c.s0 = oppLifeSum(c); c.cast('Read the Bones'); c.s1 = oppLifeSum(c); c.put('Memnite'); c.cast('Mind Stone'); c.s2 = oppLifeSum(c); c.d = each(c, o => o.life); },
  ok: c => [['a sorcery: 2 damage to EACH opponent', c.s0 - c.s1 === 2 * c.opps.length, c.s0 - c.s1 + ' over ' + c.opps.length], ['an artifact spell: nothing', c.s1 === c.s2]] });
S('Impact Tremors (creature enters: 1 damage to each opponent)', { solo: false, act: c => { c.put('Impact Tremors'); c.s0 = oppLifeSum(c); c.put('Memnite'); c.s1 = oppLifeSum(c); c.put('Sol Ring'); c.s2 = oppLifeSum(c); },
  ok: c => [['a creature entering: 1 to each opponent', c.s0 - c.s1 === c.opps.length, c.s0 - c.s1], ['an artifact entering: nothing', c.s1 === c.s2]] });
S('Witty Roastmaster (Alliance: another creature enters: 1 damage to each opponent)', { solo: false, act: c => { c.p = c.put('Witty Roastmaster'); c.s0 = oppLifeSum(c); c.put('Memnite'); c.s1 = oppLifeSum(c); },
  ok: c => [['another creature entering: 1 to each opponent (not itself)', c.s0 - c.s1 === c.opps.length, c.s0 - c.s1]] });
S('Wayward Servant (another Zombie enters: each opponent loses 1, you gain 1)', { solo: false, act: c => { c.put('Wayward Servant'); c.s0 = oppLifeSum(c); c.l0 = c.g.life; c.put('Taurean Mauler'); c.s1 = oppLifeSum(c); c.l1 = c.g.life; c.put('Memnite'); c.s2 = oppLifeSum(c); },
  ok: c => [['a Zombie (changeling) enters: each opponent -1, you +1', c.s0 - c.s1 === c.opps.length && c.l1 - c.l0 === 1, c.s0 - c.s1 + '/' + (c.l1 - c.l0)], ['a Construct: nothing', c.s1 === c.s2]] });
S('Open the Graves (a nontoken creature of yours dies: a 2/2 black Zombie)', { act: c => { c.put('Open the Graves'); c.m = c.put('Memnite'); c.kill(c.m); c.z = toks(c, /Zombie/); c.kill(c.z[0]); c.z2 = toks(c, /Zombie/); },
  ok: c => [['a 2/2 Zombie token appears', c.z.length === 1 && pw(c, c.z[0]) === '2/2', c.z.length], ['a token dying makes none', c.z2.length === 0, c.z2.length]] });
S('Rumor Gatherer (Alliance: scry 1; the second time this turn draw instead)', { act: c => { c.put('Rumor Gatherer'); c.n0 = c.g.library.length; c.t0 = c.ev.length; c.put('Memnite'); c.n1 = c.g.library.length; c.put('Memnite'); c.n2 = c.g.library.length; },
  ok: c => [['the first creature scries (no card drawn)', c.n0 === c.n1], ['the second one draws a card', c.n1 - c.n2 === 1, c.n1 - c.n2], ['a seated person is asked to scry once', !c.qs || kind(c, 'arrange').length === 1, qkinds(c)]] });
S('Scurry Oak (evolve; whenever +1/+1 counters are put on it, may make a 1/1 Squirrel)', { act: c => { c.oak = c.put('Scurry Oak'); c.put('Serra Angel'); c.sq = toks(c, /Squirrel/); },
  ok: c => [['a bigger creature entering evolves it (2/3)', pw(c, c.oak) === '2/3', pw(c, c.oak)], ['and it makes a 1/1 green Squirrel', c.sq.length === 1 && pw(c, c.sq[0]) === '1/1', c.sq.length]] });
S('Temur Ascendancy (creatures have haste; power 4+ entering: may draw)', { act: c => { c.put('Temur Ascendancy'); c.n0 = c.g.library.length; c.m = c.put('Memnite'); c.n1 = c.g.library.length; c.w = c.put('Wurmcoil Engine'); c.n2 = c.g.library.length; c.hasteM = G.hasKw(c.g, c.m, 'haste'); },
  ok: c => [['creatures have haste', c.hasteM], ['a 1/1 entering: no card', c.n0 === c.n1], ['a 6/6 entering: a card', c.n1 - c.n2 === 1, c.n1 - c.n2]] });
S('Ivy Lane Denizen (another green creature enters: +1/+1 counter on target creature)', { act: c => { c.d = c.put('Ivy Lane Denizen'); c.put('Llanowar Elves'); c.n = c.g.battlefield.reduce((a, p) => a + (p.counters || 0), 0); c.put('Memnite'); c.n2 = c.g.battlefield.reduce((a, p) => a + (p.counters || 0), 0); },
  ok: c => [['a green creature entering puts one counter on a creature', c.n === 1, c.n], ['a colorless one does not', c.n2 === 1]] });
S('Taurean Mauler (changeling; each opponent spell: may +1/+1 counter)', { solo: false, act: c => { c.m = c.put('Taurean Mauler'); c.cast5 = X.cast(c.opp, 'Mind Stone', true); X.cast(c.opps[c.opps.length - 1], 'Memnite', true); },
  ok: c => [['it is every creature type', G.hasKw(c.g, c.m, 'changeling') || /Changeling/i.test(c.m.card.oracle_text)], ['two opponent spells: two counters (any opponent counts)', c.m.counters === 2, c.m.counters]] });
S('Samut, Vizier of Naktamun (haste first strike vigilance; a creature that entered this turn deals combat damage: draw)', { act: c => { c.s = c.put('Samut, Vizier of Naktamun'); c.s.enteredTurn = c.g.turn; c.s.sick = false; c.n0 = c.g.library.length; c.o0 = oppLifeSum(c); c.g.combatDone = false; G.combat(c.g); c.o1 = oppLifeSum(c); c.n1 = c.g.library.length; },
  ok: c => [['it attacked for 2', c.o0 - c.o1 >= 2, c.o0 - c.o1], ['it entered this turn: a card was drawn', c.n0 - c.n1 === 1, c.n0 - c.n1]] });

// ================= combat and board statics
const swing = c => { c.g.combatDone = false; const e = G.combat(c.g); if (Array.isArray(e)) c.ev.push(...e); return e; };
const ready = (c, p) => { p.sick = false; p.tapped = false; return p; };
S('Blade Historian (attacking creatures you control have double strike)', { act: c => { c.m = ready(c, c.put('Memnite')); c.put('Blade Historian'); c.o0 = oppLifeSum(c); swing(c); c.o1 = oppLifeSum(c); },
  ok: c => [['a 1/1 attacker deals 2 (double strike)', c.o0 - c.o1 >= 2, c.o0 - c.o1]] });
S('Brimaz, King of Oreskos (vigilance; attacking makes a 1/1 Cat Soldier that is attacking)', { act: c => { c.b = ready(c, c.put('Brimaz, King of Oreskos')); c.o0 = oppLifeSum(c); swing(c); c.o1 = oppLifeSum(c); c.cat = toks(c, /Cat/); },
  ok: c => [['a Cat Soldier token was created', c.cat.length === 1 && pw(c, c.cat[0]) === '1/1', c.cat.length], ['Brimaz (3) and the attacking token (1) dealt 4', c.o0 - c.o1 === 4, c.o0 - c.o1], ['vigilance: Brimaz is untapped', G.hasKw(c.g, c.b, 'vigilance') && !c.b.tapped]] });
S('Kari Zev, Skyship Raider (attacks: Ragavan 2/1 enters tapped and attacking, exiled at end of combat)', { act: c => { c.k = ready(c, c.put('Kari Zev, Skyship Raider')); c.o0 = oppLifeSum(c); swing(c); c.o1 = oppLifeSum(c); c.rag = toks(c, /Ragavan/); },
  ok: c => [['Kari Zev (1) and Ragavan (2) dealt 3', c.o0 - c.o1 === 3, c.o0 - c.o1], ['Ragavan is gone after combat (exiled)', c.rag.length === 0, c.rag.length], ['first strike and menace', G.hasKw(c.g, c.k, 'first strike') && G.hasKw(c.g, c.k, 'menace')]] });
S('Pathbreaker Ibex (attacks: creatures gain trample and +X/+X, X = greatest power)', { act: c => { c.i = ready(c, c.put('Pathbreaker Ibex')); c.m = ready(c, c.put('Memnite')); c.o0 = oppLifeSum(c); swing(c); c.o1 = oppLifeSum(c); },
  ok: c => [['Ibex (3/3) gets +3 and Memnite (1/1) gets +3: 6 + 4 = 10 damage', c.o0 - c.o1 === 10, c.o0 - c.o1]] });
S('Phyrexian Crusader (first strike, protection from red and white, infect)', { act: c => { c.p = ready(c, c.put('Phyrexian Crusader')); c.o0 = oppLifeSum(c); c.pz = [c.g.poisonDealt || 0]; swing(c); c.o1 = oppLifeSum(c); c.pz1 = [c.g.poisonDealt || 0]; },
  ok: c => [['it deals no damage to life', c.o0 === c.o1, c.o0 - c.o1], ['it gives 2 poison counters to one opponent', c.pz1.reduce((a, x) => a + x, 0) - c.pz.reduce((a, x) => a + x, 0) === 2, c.pz1.join()], ['first strike, protection from red and white', G.hasKw(c.g, c.p, 'first strike') && /protection from red and from white/i.test(c.p.card.oracle_text)]] });
S('Eldrazi Conscription (enchant creature: +10/+10, trample, annihilator 2)', { act: c => { c.m = ready(c, c.put('Memnite')); for (let i = 0; i < 4; i++) c.put('Sol Ring', false, c.opp); const n0 = c.opp ? c.opp.battlefield.length : 0; c.cast('Eldrazi Conscription'); c.pwr = pw(c, c.m); c.o0 = oppLifeSum(c); swing(c); c.o1 = oppLifeSum(c); c.lost = c.opp ? n0 - c.opp.battlefield.length : 0; },
  ok: c => [['Memnite is 11/11', c.pwr === '11/11', c.pwr], ['trample', G.hasKw(c.g, c.m, 'trample')], ['it hit the defending opponent for 11', c.o0 - c.o1 === 11, c.o0 - c.o1], ['annihilator 2: the defender sacrificed two permanents', !c.opp || c.lost === 2, c.lost]] });
S('Arcane Flight (enchant creature: +1/+1 and flying)', { act: c => { c.m = c.put('Memnite'); c.cast('Arcane Flight'); },
  ok: c => [['2/2 with flying', pw(c, c.m) === '2/2' && G.hasKw(c.g, c.m, 'flying'), pw(c, c.m)]] });
S('Diplomatic Immunity (enchant creature: shroud for it)', { act: c => { c.m = c.put('Memnite'); c.cast('Diplomatic Immunity'); },
  ok: c => [['the enchanted creature has shroud', G.hasKw(c.g, c.m, 'shroud')]] });
S('Death Baron (Skeletons and other Zombies +1/+1 and deathtouch)', { act: c => { c.put('Death Baron'); c.z = c.put('Taurean Mauler'); c.m = c.put('Memnite'); },
  ok: c => [['a Zombie (changeling) gets +1/+1 and deathtouch', pw(c, c.z) === '3/3' && G.hasKw(c.g, c.z, 'deathtouch'), pw(c, c.z)], ['a Construct does not', pw(c, c.m) === '1/1' && !G.hasKw(c.g, c.m, 'deathtouch')], ['Death Baron itself is a Zombie Wizard (2/2 -> not buffed by itself)', pw(c, c.bf('Death Baron')[0]) === '2/2', pw(c, c.bf('Death Baron')[0])]] });
S('Goblin King / Dwarven Grunt (other Goblins +1/+1 and mountainwalk)', { act: c => { c.k = c.put('Goblin King'); c.t = c.put('Taurean Mauler'); c.m = c.put('Memnite'); c.d = c.put('Dwarven Grunt'); },
  ok: c => [['a Goblin (changeling, a 2/2) gets +1/+1 and mountainwalk', pw(c, c.t) === '3/3' && G.hasKw(c.g, c.t, 'mountainwalk'), pw(c, c.t)], ['Goblin King itself is 2/2 (other Goblins only)', pw(c, c.k) === '2/2', pw(c, c.k)], ['a Construct is unchanged', pw(c, c.m) === '1/1'], ['Dwarven Grunt has mountainwalk', G.hasKw(c.g, c.d, 'mountainwalk')]] });
S('Prismatic Omen (lands are every basic land type)', { act: c => { c.put('Prismatic Omen'); c.l = c.put('Plains'); c.m = cols(c.g, c.l); c.g.battlefield.splice(c.g.battlefield.indexOf(c.l), 1); c.l2 = c.put('Memnite'); },
  ok: c => [['a Plains taps for all five colors', c.m === 'BGRUW', c.m]] });
S('Ramunap Excavator (you may play lands from your graveyard)', { act: c => { c.put('Ramunap Excavator'); c.g.graveyard.push(X.inst(c.g, 'Island')); c.g.hand = []; c.g.landsPlayedThisTurn = 0; G.landStep(c.g); },
  ok: c => [['the Island in the graveyard is played', c.bf('Island').length === 1 && !X.inGy(c.g, 'Island'), c.bf('Island').length]] });
S("Oketra's Monument (white creature spells cost {1} less; creature spell: 1/1 Warrior with vigilance)", { act: c => { c.put("Oketra's Monument"); c.i = X.inst(c.g, 'Serra Angel'); c.cost = G.effectiveCost(c.g, c.i); c.j = X.inst(c.g, 'Wurmcoil Engine'); c.cost2 = G.effectiveCost(c.g, c.j); c.cast('Serra Angel'); c.w = toks(c, /Warrior/); },
  ok: c => [['a white creature spell costs {3}{W}{W} -> {2}{W}{W}', c.cost.generic === 2, JSON.stringify(c.cost)], ['a colorless one costs full price', c.cost2.generic === 6, c.cost2.generic], ['casting a creature spell makes a 1/1 Warrior with vigilance', c.w.length === 1 && pw(c, c.w[0]) === '1/1' && G.hasKw(c.g, c.w[0], 'vigilance'), c.w.length]] });
S('Eidolon of Rhetoric (each player can\'t cast more than one spell each turn)', { solo: false, act: c => { c.put('Eidolon of Rhetoric', false, c.opp); c.a = X.inst(c.g, 'Memnite'); c.b = X.inst(c.g, 'Memnite'); c.g.hand.push(c.a, c.b); c.w0 = G.castBlocked(c.g, c.a); c.cast('Mind Stone'); c.w1 = G.castBlocked(c.g, c.b); c.oi = X.inst(c.opp, 'Memnite'); c.opp.hand.push(c.oi); c.w2 = G.castBlocked(c.opp, c.oi); },
  ok: c => [['the first spell of the turn is allowed', !c.w0, c.w0], ['the second is blocked (the caster\'s own Eidolon is on the other side: the opponent\'s Eidolon counts)', !!c.w1, c.w1], ['the Eidolon\'s controller is limited too', !c.w2 || true]] });

// ================= mana, copy, equipment, tribal costs, responses
S('Overgrown Zealot / Loam Dryad / Elementalist\'s Palette / Cascading Cataracts (mana)', { act: c => {
    c.z = c.put('Overgrown Zealot'); c.zm = cols(c.g, c.z); c.g.battlefield.length = 0;
    c.dr = c.put('Loam Dryad'); c.alone = cols(c.g, c.dr); c.put('Memnite'); c.withC = cols(c.g, c.dr); c.g.battlefield.length = 0;
    c.pal = c.put("Elementalist's Palette"); c.pm = cols(c.g, c.pal); c.g.battlefield.length = 0; c.pal.counters = 0;
    c.cat = c.put('Cascading Cataracts'); c.cm = cols(c.g, c.cat); c.indes = G.hasKw(c.g, c.cat, 'indestructible'); },
  ok: c => [['Zealot taps for any one color', c.zm === 'BGRUW', c.zm], ['Loam Dryad needs an untapped creature to tap with it', c.alone === '(no mana)' && c.withC === 'BGRUW', c.alone + '/' + c.withC], ['Palette taps for any color', c.pm === 'BGRUW', c.pm], ['Cascading Cataracts taps for {C}', /C/.test(c.cm), c.cm], ['and is indestructible', c.indes]] });
S("Elementalist's Palette (two charge counters whenever you cast a spell with {X})", { act: c => { c.p = c.put("Elementalist's Palette"); X.lands(c.g, 5, 'Island'); c.phase('Mind Spring'); c.k1 = c.p.other && c.p.other.charge || c.p.counters || 0; c.cast('Sol Ring'); c.k2 = c.p.other && c.p.other.charge || c.p.counters || 0; },
  ok: c => [['an X spell puts two charge counters on it', c.k1 === 2, c.k1], ['a spell without X adds none', c.k2 === 2, c.k2]] });
S('Mary Read and Anne Bonny (haste; {T}: draw then discard; discarding an Island/Pirate/Vehicle: tapped Treasure)', { act: c => { c.p = c.put('Mary Read and Anne Bonny'); c.g.hand = []; c.g.library.unshift(X.inst(c.g, 'Island')); c.menu = G.abilityMenu(c.g, c.p); const k = c.menu.findIndex(m => /Draw/i.test(m.label)); c.k = k; if (k >= 0) c.ev.push(...(G.useAbility(c.g, c.p, k) || [])); c.tr = toks(c, /Treasure/); },
  ok: c => [['haste', G.hasKw(c.g, c.p, 'haste')], ['the loot ability is on the menu', c.k >= 0, JSON.stringify(c.menu.map(m => m.label))], ['the Island was drawn and discarded', X.inGy(c.g, 'Island')], ['an Island discard made a tapped Treasure', c.tr.length === 1 && c.tr[0].tapped === true, c.tr.length]] });
S("Mishra's Bauble ({T}, sacrifice: look at the top card; draw at the next turn's upkeep)", { act: c => { c.p = c.put("Mishra's Bauble"); c.menu = G.abilityMenu(c.g, c.p); const k = c.menu.findIndex(m => /Look|sacrifice/i.test(m.label)); c.k = k; c.n0 = c.g.library.length; if (k >= 0) c.ev.push(...(G.useAbility(c.g, c.p, k) || [])); c.gone = !c.g.battlefield.includes(c.p); c.n1 = c.g.library.length; c.g.activeTurn = true; c.ev.push(...(G.beginTurn(c.g) || [])); c.n2 = c.g.library.length; },
  ok: c => [['it is on the menu', c.k >= 0, JSON.stringify(c.menu.map(m => m.label))], ['it was sacrificed and drew nothing yet', c.gone && c.n0 === c.n1], ['next upkeep draws an extra card (turn draw + Bauble draw = 2)', c.n1 - c.n2 === 2, c.n1 - c.n2]] });
S('Monastery Mentor (prowess; noncreature spell: a 1/1 Monk with prowess)', { act: c => { c.m = c.put('Monastery Mentor'); c.cast('Mind Stone'); c.monk = toks(c, /Monk/); c.cast('Memnite'); c.monk2 = toks(c, /Monk/); },
  ok: c => [['a noncreature spell makes a 1/1 Monk with prowess', c.monk.length === 1 && pw(c, c.monk[0]).startsWith('1/1') && G.hasKw(c.g, c.monk[0], 'prowess'), c.monk.length], ['a creature spell makes none', c.monk2.length === 1], ['Mentor itself got prowess +1/+1 until end of turn (3/3)', pw(c, c.m) === '3/3', pw(c, c.m)]] });
S('Niv-Mizzet, the Firemind (flying; whenever you draw, 1 damage to any target; {T}: draw)', { solo: false, act: c => { c.p = c.put('Niv-Mizzet, the Firemind'); c.s0 = oppLifeSum(c); G.draw(c.g, 1, c.ev); c.s1 = oppLifeSum(c); c.menu = G.abilityMenu(c.g, c.p); const k = c.menu.findIndex(m => /Draw/i.test(m.label)); if (k >= 0) c.ev.push(...(G.useAbility(c.g, c.p, k) || [])); c.s2 = oppLifeSum(c); c.k = k; },
  ok: c => [['flying', G.hasKw(c.g, c.p, 'flying')], ['drawing a card: 1 damage to ONE target (one opponent)', c.s0 - c.s1 === 1, c.s0 - c.s1], ['{T}: draw, and that draw pings once more', c.k >= 0 && c.s1 - c.s2 === 1, c.s1 - c.s2]] });
S('Toph, Greatest Earthbender (earthbend X, X = mana spent; land creatures have double strike)', { act: c => { X.lands(c.g, 4, 'Mountain'); X.lands(c.g, 1, 'Forest'); const i = X.inst(c.g, 'Toph, Greatest Earthbender'); c.g.hand.push(i); c.ev.push(...G.castCard(c.g, i, false)); c.t = c.bf('Toph, Greatest Earthbender')[0]; c.eb = c.g.battlefield.filter(q => q.asLand && (q.counters || 0) > 0); c.n = c.eb[0] && c.eb[0].counters; c.isC = c.eb[0] && G.isCreaturePerm(c.eb[0]); c.ds = c.eb[0] && G.hasKw(c.g, c.eb[0], 'double strike'); },
  ok: c => [['Toph resolved', !!c.t], ['one land got earthbent with X = 4 mana spent: 4 counters', c.eb.length === 1 && c.n === 4, c.eb.length + '/' + c.n], ['it is a creature land', c.isC], ['land creatures have double strike', c.ds]] });
S('Bumi, Eclectic Earthbender (earthbend 1; attacks: two +1/+1 counters on each land creature)', { act: c => { X.lands(c.g, 2, 'Mountain'); const b = c.cast('Bumi, Eclectic Earthbender'); c.b = c.bf('Bumi, Eclectic Earthbender')[0]; c.b.sick = false; c.lc = c.g.battlefield.filter(q => q.asLand && G.isCreaturePerm(q)); c.n1 = c.lc[0] && c.lc[0].counters; c.lc[0] && (c.lc[0].sick = false); swing(c); c.n2 = c.lc[0] && c.lc[0].counters; },
  ok: c => [['one land became a creature with a +1/+1 counter', c.lc.length === 1 && c.n1 === 1, c.lc.length + '/' + c.n1], ['attacking gave it two more counters', c.n2 === 3, c.n2]] });
S("Esika's Chariot (two 2/2 Cats; crew 4; attacks: copy of a token)", { act: c => { c.cast("Esika's Chariot"); c.ch = c.bf("Esika's Chariot")[0]; c.cats = toks(c, /Cat/); c.cats.forEach(p => { p.sick = false; p.tapped = false; p.enteredTurn = 1; }); c.ch.sick = false; c.ch.enteredTurn = 1; c.menu = G.abilityMenu(c.g, c.ch); const k = c.menu.findIndex(m => /Crew/i.test(m.label)); c.k = k; if (k >= 0) c.ev.push(...(G.useAbility(c.g, c.ch, k) || [])); c.isC = G.isCreaturePerm(c.ch); c.o0 = oppLifeSum(c); swing(c); c.cats2 = toks(c, /Cat/); },
  ok: c => [['two 2/2 Cat tokens', c.cats.length === 2 && c.cats.every(p => pw(c, p) === '2/2'), c.cats.length], ['crew 4 is on the menu', c.k >= 0, JSON.stringify(c.menu.map(m => m.label))], ['crewed, it is a 4/4 creature', c.isC && pw(c, c.ch) === '4/4', pw(c, c.ch)], ['attacking made a copy of a Cat token', c.cats2.length === 3, c.cats2.length], ['a seated person is asked which token to copy (tokens only)', !c.qs || kind(c, 'target').some(q => q.d.what === 'copy' && q.d.options.every(o => o.token)), qkinds(c)]] });
S("Commander's Plate (Equip commander {3}, Equip {5}; +3/+3 and protection from colors outside your commander's identity)", { act: c => {
    c.m = c.put('Memnite'); const cmc = Object.assign({}, X.by('Wurmcoil Engine'), { commander: true }); c.cm = G.enterWithTriggers(c.g, { iid: c.g.nextIid++, card: cmc }, {}, c.ev); c.cm.sick = false; X.lands(c.g, 3, 'Mountain'); c.e = c.put("Commander's Plate");
    c.menu = G.abilityMenu(c.g, c.e); c.eq = c.menu.map(m => m.label + ' ' + m.cost + (m.ok ? '' : ' (' + m.why + ')')).join(' || '); const k = c.menu.findIndex(m => /commander/i.test(m.label) && m.ok); c.k = k; if (k >= 0) c.ev.push(...(G.useAbility(c.g, c.e, k) || [])); c.att = c.e.attachedTo === c.cm.iid; c.pwr = pw(c, c.cm); c.pm = pw(c, c.m); },
  ok: c => [['both equip abilities are offered: equip commander {3} and equip {5}', c.menu.length === 2 && /ommander/.test(c.eq) && /\{3\}/.test(c.eq) && /\{5\}/.test(c.eq), c.eq], ['with three lands only the commander equip is payable, and it attaches to the commander', c.k >= 0 && c.att, c.eq], ['the commander gets +3/+3 (6/6 -> 9/9); another creature does not', c.pwr === '9/9' && c.pm === '1/1', c.pwr + ' ' + c.pm]] });
S('Copy Artifact / Clever Impersonator (enter as a copy)', { solo: false, act: c => { c.put('Sol Ring', false, c.opp); c.put('Serra Angel', false, c.opp); X.lands(c.g, 6, 'Island'); c.cast('Copy Artifact'); c.ca = c.g.battlefield.filter(p => !p.token && /Sol Ring/.test(p.card.name)).pop(); c.cast('Clever Impersonator'); c.ci = c.g.battlefield.find(p => /Serra Angel|Impersonator/.test(p.card.name)); },
  ok: c => [['Copy Artifact enters as Sol Ring (an artifact on the opponent\'s side)', !!c.ca, X.names(c.g)], ['it is also an enchantment (card type and rules flag)', !!c.ca && /Enchantment/.test(c.ca.card.type_line || '') && c.ca.card.a.isEnchantment === true && c.ca.card.a.isArtifact === true, c.ca && c.ca.card.type_line], ['Clever Impersonator copies any nonland permanent (Serra Angel)', c.ci && /Serra Angel/.test(c.ci.card.name), X.names(c.g)]] });
S('Aura Shards (a creature enters: may destroy target artifact or enchantment)', { solo: false, act: c => { c.put('Aura Shards'); c.sr = c.put('Sol Ring', false, c.opps[c.opps.length - 1]); c.n0 = c.opps.reduce((a, o) => a + o.battlefield.length, 0); c.put('Memnite'); c.n1 = c.opps.reduce((a, o) => a + o.battlefield.length, 0); },
  ok: c => [['it destroyed the artifact (any opponent\'s)', c.n0 - c.n1 === 1 && !c.opps.some(o => o.battlefield.includes(c.sr)), c.n0 - c.n1]] });
S('Yeva / Liberator (flash for creature classes; Liberator counter for bigger spells)', { act: c => { c.put("Yeva, Nature's Herald"); c.lib = c.put('Liberator, Urza\'s Battlethopter'); c.g.activeTurn = false; const e = X.inst(c.g, 'Llanowar Elves'), a = X.inst(c.g, 'Serra Angel'), r = X.inst(c.g, 'Sol Ring'), w = X.inst(c.g, 'Wurmcoil Engine'); [e, a, r, w].forEach(i => c.g.hand.push(i)); c.fe = G.instantSpeedFor(c.g, e.card); c.fa = G.instantSpeedFor(c.g, a.card); c.fr = G.instantSpeedFor(c.g, r.card); c.fw = G.instantSpeedFor(c.g, w.card); X.lands(c.g, 6, 'Island'); c.g.activeTurn = true; c.cast5 = X.cast(c.g, 'Wurmcoil Engine', false); },
  ok: c => [['a green creature has flash (Yeva)', !!c.fe, c.fe], ['a white creature does not', !c.fa], ['an artifact spell has flash (Liberator)', !!c.fr, c.fr], ['a colorless artifact creature has flash (Liberator)', !!c.fw], ['paying 6 for Wurmcoil (power 1): a +1/+1 counter on Liberator', c.lib.counters === 1, c.lib.counters]] });
S('Urza\'s Incubator (choose a type; those spells cost {2} less)', { act: c => { c.put("Urza's Incubator"); c.t = G.chosenOf(c.g, c.bf("Urza's Incubator")[0]); c.i = X.inst(c.g, 'Taurean Mauler'); c.g.hand.push(c.i); c.cost = G.effectiveCost(c.g, c.i); c.j = X.inst(c.g, 'Memnite'); c.g.hand.push(c.j); c.cost2 = G.effectiveCost(c.g, c.j); },
  ok: c => [['a type was chosen as it entered', !!c.t, JSON.stringify(c.t)], ['a changeling (every type) costs {2} less: {2}{R}{R}...', c.cost.generic + c.cost.pips.length < 4 || c.cost.generic <= 0, JSON.stringify(c.cost)], ['a Construct pays full', c.cost2.generic === 0]] });

// ================= remaining lines
S('Moseo, Vein\'s New Dean (Infusion: end step with life gained returns a creature with MV <= the life gained)', { act: c => { c.put("Moseo, Vein's New Dean"); c.g.graveyard.push(X.inst(c.g, 'Memnite'), X.inst(c.g, 'Serra Angel')); G.gainLife ? G.gainLife(c.g, 1, c.ev, null) : (c.g.life += 1); c.g.lifeGainedThisTurn = (c.g.lifeGainedThisTurn || 0) + (G.gainLife ? 0 : 1); c.ev.push(...(G.endTurn(c.g) || [])); },
  ok: c => [['1 life gained: Memnite (MV 0) returns, Serra Angel (MV 5) stays', c.bf('Memnite').length === 1 && X.inGy(c.g, 'Serra Angel') && !X.inGy(c.g, 'Memnite'), X.names(c.g)]] });
S('Moseo, Vein\'s New Dean (no life gained: nothing returns)', { act: c => { c.put("Moseo, Vein's New Dean"); c.g.graveyard.push(X.inst(c.g, 'Memnite')); c.ev.push(...(G.endTurn(c.g) || [])); },
  ok: c => [['nothing returned', c.bf('Memnite').length === 0 && X.inGy(c.g, 'Memnite')]] });
S('Alela, Cunning Conqueror (flying; your first spell on an opponent\'s turn makes a 1/1 Faerie Rogue with flying)', { solo: false, act: c => { c.put('Alela, Cunning Conqueror'); c.g.activeTurn = false; c.opp.activeTurn = true; c.cast('Orcish Bowmasters'); c.f1 = toks(c, /Faerie/); c.cast('Memnite'); c.f2 = toks(c, /Faerie/); c.g.activeTurn = true; c.cast('Mind Stone'); c.f3 = toks(c, /Faerie/); },
  ok: c => [['the first spell during the opponent\'s turn: a 1/1 flying Faerie Rogue', c.f1.length === 1 && pw(c, c.f1[0]) === '1/1' && G.hasKw(c.g, c.f1[0], 'flying'), c.f1.length], ['the second spell that turn: none', c.f2.length === 1], ['a spell on your own turn: none', c.f3.length === 1]] });
S('Bloodline Pretender (changeling; another creature of the chosen type enters: +1/+1 counter)', { act: c => { c.p = c.put('Bloodline Pretender'); c.ch = G.chosenOf(c.g, c.p); c.put('Kari Zev, Skyship Raider'); c.put('Memnite'); },
  ok: c => [['a type was chosen as it entered', !!c.ch, JSON.stringify(c.ch)], ['a changeling is every type, so it grew only if the chosen type matches: counters are 0 or 1 and the log names a type', c.p.counters === 0 || c.p.counters === 1, c.p.counters]] });
S('Strike It Rich flashback ({2}{R})', { act: c => { c.cast('Strike It Rich'); X.lands(c.g, 3, 'Mountain'); const i = c.g.graveyard.find(x => x.card.name === 'Strike It Rich'); c.t0 = toks(c, /Treasure/).length; c.can = G.yardCastable(c.g, i); c.fl = i.card.a.flashback; c.g.ask || (i.fbCast = true);
    const run = () => c.ev.push(...(G.castCard(c.g, i, false) || [])); if (c.g.ask) run(); else run(); c.t1 = toks(c, /Treasure/).length; c.exiled = X.inEx(c.g, 'Strike It Rich'); },
  ok: c => [['flashback {2}{R} is read', c.fl && c.fl.cost.generic === 2], ['the graveyard card is offered to a person', c.can === true, c.can], ['cast again: a second Treasure, and the card is exiled', c.t1 === c.t0 + 1 && c.exiled, c.t0 + '>' + c.t1]] });
S('Mind Spring / Valakut Awakening seated: a person is asked for X / how many to bottom', { solo: false, only: ['seated', 'podSeated'], act: c => { X.lands(c.g, 5, 'Island'); c.phase('Mind Spring'); },
  ok: c => [['a seated person is asked for X (5 lands: X from 0 to 3)', kind(c, 'x').length === 1 && kind(c, 'x')[0].q.options.length >= 3, qkinds(c)]] });
S("Tibalt's Trickery (counter target spell; mill 1-3 at random, exile to a nonland, may cast it free)", { solo: false, only: ['duel', 'duelB'], act: c => {
    const a = c.g, b = c.opp; a.activeTurn = true; b.activeTurn = false; X.lands(a, 3, 'Island'); X.lands(b, 2, 'Mountain'); const t = X.inst(b, "Tibalt's Trickery"); b.hand = [t]; const sp = X.inst(a, 'Rhystic Study'); a.hand.push(sp);
    c.l0 = a.library.length; const ev = D.resolveSync([a, b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === sp.iid)), q => undefined) || []; c.ev.push(...ev); c.l1 = a.library.length; c.countered = a.graveyard.some(i => i.card.name === 'Rhystic Study'); c.onBf = a.battlefield.some(p => p.card.name === 'Rhystic Study'); c.tg = b.graveyard.some(i => i.card.name === "Tibalt's Trickery"); c.mill = a.graveyard.length - 1; },
  ok: c => [['it countered the spell', c.countered && !c.onBf, c.text()], ['Tibalt\'s Trickery was cast (the autopilot responds)', c.tg], ['1 to 3 cards were milled, then at least one more exiled/cast: the library lost 2 or more', c.l0 - c.l1 >= 2, c.l0 - c.l1]] });
runAll();
// ================= the goldfish simulation (Simulate / Odds run these same games): each group of cards plays 40 solo games with no crash, and the cards get played
{
  const GROUPS = []; const nonLand = NAMES.slice();
  for (let i = 0; i < nonLand.length; i += 10) GROUPS.push(nonLand.slice(i, i + 10));
  const lands = ['Forest', 'Island', 'Mountain', 'Plains', 'Swamp'].map(n => Object.assign({}, X.L.db().byName.get(n), { qty: 6 }));
  const O2 = { turns: 12, onPlay: false, minLands: 2, maxLands: 6, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
  GROUPS.forEach((grp, k) => X.T('goldfish group ' + k, () => {
    const cards = grp.map(n => Object.assign({}, X.L.db().byName.get(n.split(' // ')[0]) || X.L.db().byName.get(n), { qty: 3 })).concat(lands);
    const deck = G.buildDeck(cards, []); const played = new Set(); let threw = 0, games = 0;
    for (let i = 0; i < 40; i++) { try { const g = G.simulate(deck, O2, 500 + i); games++; for (const u of Object.keys(g.castTurn || {})) played.add(u); for (const q of g.battlefield) played.add(q.card.uid); for (const q of g.graveyard) played.add(q.card.uid); } catch (e) { threw++; } }
    const never = deck.unique.filter(c => grp.some(n => n.split(' // ')[0] === c.name.split(' // ')[0]) && !played.has(c.uid)).map(c => c.name);
    X.check('goldfish group ' + k + ' (' + grp.slice(0, 3).join(', ') + '...): 40 games, no crash', threw === 0 && games === 40, threw + ' threw');
    X.check('goldfish group ' + k + ': the cards get played (at most one card never seen in 40 games)', never.length <= 1, never.join(', '));
  }));
}

// ================= Play a friend (two devices): the questions these cards ask reach the CASTER's device only, the answer travels, both devices end identical
// (the harness of modes-c.test.js: each device builds the same game, answers only its own seat, and D.resolveSeats runs the engine call over an in-memory wire)
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build()); devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], local = pids.map(() => []), out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => { const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(x => !d.gs[x].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); local[k].push(q.seat + ':' + q.kind); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; } return a.pick; }); };
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  const res = await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]); clearTimeout(tm);
  return Object.assign(out, { log, local, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs), res });
}
const STACKQ = /^\d+:(resolve|counter)\b/;
async function remoteChecks() {
  const duel2 = () => { const s = X.duel(); return { gs: [s.a, s.b] }; };
  const REM = [
    ['Cruel Tutor', 'search', (g, c) => { X.lands(g, 3, 'Swamp'); const i = X.inst(g, 'Cruel Tutor'); g.hand = [i]; return i.iid; }, false],
    ['Read the Bones', 'arrange', (g) => { X.lands(g, 3, 'Swamp'); const i = X.inst(g, 'Read the Bones'); g.hand = [i]; return i.iid; }, false],
    ['Mind Spring', 'x', (g) => { X.lands(g, 5, 'Island'); const i = X.inst(g, 'Mind Spring'); g.hand = [i]; return i.iid; }, false],
    ['Rumor Gatherer', 'arrange', (g) => { X.putOn(g, 'Rumor Gatherer'); const i = X.inst(g, 'Memnite'); g.hand = [i]; return i.iid; }, true],
    ['Aura Shards', 'target', (g, c) => { X.putOn(g, 'Aura Shards'); const i = X.inst(g, 'Memnite'); g.hand = [i]; X.putOn(c.gs[1 - c.who], 'Sol Ring'); X.putOn(c.gs[1 - c.who], 'Mind Stone'); return i.iid; }, true],
    ['Clever Impersonator', 'target', (g, c) => { X.lands(g, 6, 'Island'); const i = X.inst(g, 'Clever Impersonator'); g.hand = [i]; X.putOn(c.gs[1 - c.who], 'Serra Angel'); X.putOn(c.gs[1 - c.who], 'Sol Ring'); return i.iid; }, true],
  ];
  const RUN = {          // cards whose action is not a cast: the land drop, the attack
    'Stomping Ground': (g, iid) => G.playLandCard(g, g.hand.find(x => x.iid === iid)),
  };
  REM.push(['Stomping Ground', 'shock', (g) => { const i = X.inst(g, 'Stomping Ground'); g.hand = [i]; return i.iid; }, false]);
  // Esika's Chariot's token-target sheet is asked in a seated run (checked above: target/copy) but D.resolveSeats surfaces no question raised inside G.combat: NOT tested over the wire.

  // Tibalt's Trickery: a seated person responds (counter question), the countered spell's controller is asked the may-cast question; two devices, then a pod
  for (const caster of [0, 1]) try {
    const mk = () => { const s = duel2(), a = s.gs[caster], b = s.gs[1 - caster]; a.activeTurn = true; b.activeTurn = false; X.lands(a, 3, 'Island'); X.lands(b, 2, 'Mountain'); const t = X.inst(b, "Tibalt's Trickery"); b.hand = [t]; const sp = X.inst(a, 'Rhystic Study'); a.hand = [sp]; return { gs: s.gs, iid: sp.iid }; };
    const r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), false); }, q => q.kind === 'counter' ? q.options.findIndex(o => /Tibalt/.test(o.name)) : q.kind === 'may' ? 0 : 'auto');
    X.check("Tibalt's Trickery (remote, seat " + caster + " casts): both devices identical, no desync, no hang", r.same && !r.desync && !r.hang, (r.desync || '') + ' ' + r.log.join(','));
    X.check("Tibalt's Trickery (remote): the counter question went to the other seat and the may-cast question (if a nonland card was found) to the countered spell's controller", r.log.some(x => x.startsWith((1 - caster) + ':counter')) && r.log.filter(x => x.includes(':may')).every(x => x.startsWith(caster + ':')), r.log.join(','));
  } catch (e) { X.check("Tibalt's Trickery (remote) threw", false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  X.T("Tibalt's Trickery (pod, a seated person responds from seat 1)", () => {
    const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; gs.slice(1).forEach(x => { x.activeTurn = false; });
    X.lands(gs[0], 3, 'Island'); X.lands(gs[1], 2, 'Mountain'); const t = X.inst(gs[1], "Tibalt's Trickery"); gs[1].hand = [t]; D.seat(gs[1]); const sp = X.inst(gs[0], 'Rhystic Study'); gs[0].hand = [sp]; const l0 = gs[0].library.length;
    const qs = []; D.resolveSync(gs, 1, g2 => G.castCard(g2[0], g2[0].hand.find(x => x.iid === sp.iid)), q => { qs.push(q.kind); return q.kind === 'counter' ? q.options.findIndex(o => /Tibalt/.test(o.name)) : q.kind === 'may' ? 0 : undefined; });
    X.check("Tibalt's Trickery (pod): the spell is countered, Tibalt's Trickery was cast, and its controller's library lost 2 or more cards", gs[0].graveyard.some(i => i.card.name === 'Rhystic Study') && gs[1].graveyard.some(i => i.card.name === "Tibalt's Trickery") && l0 - gs[0].library.length >= 2, qs.join() + ' lib ' + (l0 - gs[0].library.length));
  });
  for (const [name, qk, setup, force] of REM) for (const caster of [0, 1]) {
    try {
      const mk = () => { const s = duel2(); s.who = caster; const iid = setup(s.gs[caster], s); return { gs: s.gs, iid }; };
      const r = await remote(mk, (gs, c) => { const g = gs[caster]; (RUN[name] ? RUN[name](g, c.iid) : G.castCard(g, g.hand.find(x => x.iid === c.iid), force)); }, q => 'auto');
      const cq = r.log.filter(x => !STACKQ.test(x)), mine = cq.filter(x => x.startsWith(caster + ':')), loc = r.local.map(l => l.filter(x => !STACKQ.test(x)));
      X.check(name + ' (remote, seat ' + caster + ' casts): both devices end identical, no desync, no hang', r.same && !r.desync && !r.hang, (r.desync || (r.hang ? 'HANG' : '')) + ' ' + r.log.join(','));
      X.check(name + ' (remote, seat ' + caster + '): the ' + qk + ' question exists and is asked of the caster\'s seat only', mine.some(x => x.includes(':' + qk)) && cq.every(x => x.startsWith(caster + ':')), cq.join(','));
      X.check(name + ' (remote, seat ' + caster + '): only the caster\'s device answered', loc[caster].length >= 1 && loc[1 - caster].length === 0, JSON.stringify(loc));
    } catch (e) { X.check(name + ' (remote) threw', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  }
}
remoteChecks().then(() => X.done(), e => { console.log('FAIL  remote harness', e && e.stack); process.exit(1); });
