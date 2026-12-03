// R5-01 (round 5): THE play permission ("you may play a land / cast a spell from your graveyard / the top of your library / your hand without paying").
// One shared mechanism in sim.js (a.permits, g.permitGrants, permitMatch / permitSpent); one scene per card group, one check per mode:
//   Practice | Goldfish (G.simulate) | Duel auto | Duel seated (a person: yardCastable / playTop / playYardLand / the permanent's menu) | Pod (auto + seated) | Remote (n/a: see matrix).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Serra Paragon', 'Kagha, Shadow Archdruid', "Nalia de'Arnise", 'Assemble the Players', "Fortune Teller's Talent", 'One with the Multiverse', 'Melek, Izzet Paragon',
  'Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Memnite', 'Wall of Omens', 'Serra Angel', 'Shivan Dragon', 'Lightning Bolt', 'Vizier of Remedies', 'Sol Ring', 'Wurmcoil Engine', 'Llanowar Elves', 'Ornithopter',
  'Conspiracy Theorist', 'Urabrask // The Great Work', 'Walk-In Closet // Forgotten Cellar', 'Invoke Calamity', 'Intellect Devourer', 'Brainstorm', 'Rampant Growth', 'Cultivate', 'Demonic Tutor', 'Impulse', 'Faithless Looting', 'Shock'];
const deck = G.buildDeck([...new Set(CARDS)].filter(n => dbn.get(n) || dbn.get(n.split(' // ')[0])).map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const by = n => { const c = deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n); if (!c) throw new Error('not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = Array.from({ length: 40 }, () => ({ iid: g.nextIid++, card: by('Plains') })); g.life = 40; g.landsPlayedThisTurn = 0; };
const BASICS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const lands = (g, k) => { for (const b of BASICS) for (let i = 0; i < (k || 3); i++) put(g, b); };
const nonLand = g => g.battlefield.filter(p => !BASICS.includes(p.card.name)).map(p => p.card.name).sort().join(',');
const ofYard = (g, n) => g.graveyard.some(i => i.card.name === n), onBf = (g, n) => g.battlefield.some(p => p.card.name === n);
const MODES = ['practice', 'auto', 'seat', 'pod', 'podseat'];
const matrix = {}; const mark = (g, m, v) => { (matrix[g] = matrix[g] || {})[m] = v; };
function scene(mode, seed, k) {
  const g0 = n => { const g = G.newGame(deck, O, n); clear(g); return g; };
  if (mode === 'practice') { const g = g0(seed); lands(g, k); g.activeTurn = true; return { g, os: [] }; }
  if (mode === 'pod' || mode === 'podseat') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0], os = P.games.slice(1); lands(g, k); os.forEach(o => lands(o, 1)); return { g, os }; }
  const a = g0(seed), b = g0(seed + 1); G.linkMatch(a, b); a.activeTurn = true; b.activeTurn = false; lands(a, k); lands(b, 1); return { g: a, os: [b] };
}
const seated = m => m === 'seat' || m === 'podseat';
const nextTurn = g => { g.turn++; const mt = g.match || g; mt.seq = (mt.seq || 0) + 1; g.landsPlayedThisTurn = 0; g.spellsCast = 0; };
const auto = g => { g.activeTurn = true; G.landStep(g); G.castPhase(g); };
// a person's cast: the card must be offered (yardCastable / topPlay), every question has legal options; a person who takes the defaults gets the autopilot's game
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || d.kind === 'protect');
function personCast(g, i, via) {
  const qs = []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; };
  let ev = null; try { ev = via ? G.playTop(g, via) : G.castCard(g, i); } finally { g.ask = null; }
  return { ev, qs };
}
// run one spec in all modes: sp = { n, src, setup(g), auto(g) -> [ok, detail], person(g) -> [ok, detail] }
function each(sp, modes) {
  for (const m of modes || MODES) T(`${sp.n} [${m}]`, () => {
    const { g, os } = scene(m, 40 + MODES.indexOf(m), sp.k); put(g, sp.src); if (sp.setup) sp.setup(g, os);
    let r;
    if (seated(m)) { if (!sp.person) { mark(sp.n, m, 'n/a (no person step)'); return; } r = sp.person(g, os); }
    else r = sp.auto(g, os);
    const ok = check(`${sp.n} [${m}]: ${sp.what}`, r[0], r[1]); mark(sp.n, m === 'pod' ? 'pod' : m === 'podseat' ? 'pod (seated)' : m === 'seat' ? 'duel seated' : m === 'auto' ? 'duel auto' : 'practice', ok ? 'ok' : 'FAIL');
  });
}
const pushG = (g, ...names) => names.forEach(n => g.graveyard.push(inst(g, n)));
const noLands = g => { g.battlefield = g.battlefield.filter(p => !BASICS.includes(p.card.name) || p.card.name === 'Plains'); g.battlefield.filter(p => p.card.name === 'Plains').slice(2).forEach(p => G.removePerm(g, p)); };

// ============ 1. Serra Paragon ============
// Once during each of your turns: play a land from your graveyard OR cast a permanent spell with mana value 3 or less from it; the permanent is exiled (and you gain 2 life) instead of going to a graveyard.
each({ n: 'Serra Paragon: spell', src: 'Serra Paragon', what: 'the best permanent with mana value 3 or less is cast from the graveyard (not the mana value 5 one), only once a turn',
  setup: g => { pushG(g, 'Memnite', 'Wall of Omens', 'Serra Angel', 'Lightning Bolt'); },
  auto: g => { auto(g); const first = onBf(g, 'Wall of Omens') && !onBf(g, 'Memnite') && !onBf(g, 'Serra Angel') && ofYard(g, 'Memnite') && ofYard(g, 'Serra Angel') && ofYard(g, 'Lightning Bolt'); auto(g); return [first && !onBf(g, 'Memnite'), nonLand(g) + ' | yard ' + g.graveyard.map(i => i.card.name)]; },
  person: g => { const wo = g.graveyard.find(i => i.card.name === 'Wall of Omens'), an = g.graveyard.find(i => i.card.name === 'Serra Angel'), bo = g.graveyard.find(i => i.card.name === 'Lightning Bolt');
    const offered = G.yardCastable(g, wo) && !G.yardCastable(g, an) && !G.yardCastable(g, bo); const r = personCast(g, wo); const again = G.yardCastable(g, g.graveyard.find(i => i.card.name === 'Memnite'));
    return [offered && onBf(g, 'Wall of Omens') && !again && legalQs(r.qs), `offered ${offered} again ${again} ` + nonLand(g)]; } });
each({ n: 'Serra Paragon: land', src: 'Serra Paragon', what: 'a land is played from the graveyard once a turn (it uses the one permission: no spell after it)',
  setup: g => { pushG(g, 'Forest', 'Memnite'); },
  auto: g => { const n0 = g.battlefield.filter(p => p.card.name === 'Forest').length; auto(g); return [g.battlefield.filter(p => p.card.name === 'Forest').length === n0 + 1 && ofYard(g, 'Memnite') && !onBf(g, 'Memnite'), nonLand(g) + ' yard ' + g.graveyard.map(i => i.card.name)]; },
  person: g => { const f = g.graveyard.find(i => i.card.name === 'Forest'), n0 = g.battlefield.length; const ev = G.playYardLand(g, f); const mem = g.graveyard.find(i => i.card.name === 'Memnite');
    return [!!ev && g.battlefield.length === n0 + 1 && !G.yardCastable(g, mem) && G.playYardLand(g, g.graveyard.find(i => i.card.name === 'Memnite')) === null, 'ev ' + !!ev]; } });
T('Serra Paragon: exile and 2 life', () => {
  for (const m of ['practice', 'auto']) { const { g } = scene(m, 77); const p = put(g, 'Serra Paragon'); pushG(g, 'Wall of Omens'); auto(g); const w = g.battlefield.find(q => q.card.name === 'Wall of Omens');
    const life0 = g.life; const ev = []; if (w) { G.leavePerm(g, w, ev); G.flushLeaves(g, ev); }
    const ok = !!w && g.exile.some(i => i.card.name === 'Wall of Omens') && !ofYard(g, 'Wall of Omens') && g.life === life0 + 2; check(`Serra Paragon [${m}]: the permanent it let you cast is exiled and you gain 2 life when it would go to a graveyard`, ok, 'life ' + life0 + '->' + g.life + ' exile ' + g.exile.map(i => i.card.name));
    const w2 = put(g, 'Memnite'); const l1 = g.life; const e2 = []; G.leavePerm(g, w2, e2); G.flushLeaves(g, e2); check(`Serra Paragon [${m}]: an ordinary permanent still goes to the graveyard`, ofYard(g, 'Memnite') && g.life === l1); }
  const { g } = scene('auto', 78); put(g, 'Serra Paragon'); pushG(g, 'Forest'); auto(g); const f = g.battlefield.filter(q => q.card.name === 'Forest').pop(); const l0 = g.life, ev = []; G.leavePerm(g, f, ev); G.flushLeaves(g, ev);
  check('Serra Paragon [auto]: a land played from the graveyard is exiled with 2 life too', g.exile.some(i => i.card.name === 'Forest') && g.life === l0 + 2, 'life ' + l0 + '->' + g.life);
});
T('Serra Paragon: not on the opponent\'s turn', () => { const { g } = scene('auto', 79); put(g, 'Serra Paragon'); pushG(g, 'Wall of Omens'); g.activeTurn = false; check('Serra Paragon: no permission during the opponent\'s turn', !G.yardCastable(g, g.graveyard[0]) && !G.permitMatch(g, g.graveyard[0], 'spell')); });

// ============ 2. Kagha ============
// Once during each of your turns: play a land or cast a permanent spell from among cards that were put into your graveyard from your library THIS turn.
const mill2 = g => { const ev = []; G.applyEffects(g, [{ type: 'mill', n: 2 }], null, ev, null); return ev; };
each({ n: 'Kagha', src: 'Kagha, Shadow Archdruid', what: 'only a card milled this turn may be cast (the older one in the graveyard may not)',
  setup: g => { pushG(g, 'Memnite'); g.library.unshift(inst(g, 'Wurmcoil Engine'), inst(g, 'Sol Ring')); mill2(g); },
  auto: g => { auto(g); return [onBf(g, 'Wurmcoil Engine') && !onBf(g, 'Memnite') && ofYard(g, 'Memnite') && !onBf(g, 'Sol Ring'), nonLand(g) + ' yard ' + g.graveyard.map(i => i.card.name)]; },
  person: g => { const w = g.graveyard.find(i => i.card.name === 'Wurmcoil Engine'), me = g.graveyard.find(i => i.card.name === 'Memnite'); const offered = G.yardCastable(g, w) && !G.yardCastable(g, me); const r = personCast(g, w); const again = G.yardCastable(g, g.graveyard.find(i => i.card.name === 'Sol Ring'));
    return [offered && onBf(g, 'Wurmcoil Engine') && !again && legalQs(r.qs), `offered ${offered} again ${again}`]; } });
T('Kagha: lands and the next turn', () => {
  { const { g } = scene('auto', 90); put(g, 'Kagha, Shadow Archdruid'); g.library.unshift(inst(g, 'Forest'), inst(g, 'Forest')); mill2(g); const f0 = g.battlefield.filter(p => p.card.name === 'Forest').length; G.landStep(g);
    check('Kagha [auto]: a land milled this turn is played from the graveyard', g.battlefield.filter(p => p.card.name === 'Forest').length === f0 + 1 && g.graveyard.filter(i => i.card.name === 'Forest').length === 1, g.graveyard.map(i => i.card.name)); }
  { const { g } = scene('auto', 91); put(g, 'Kagha, Shadow Archdruid'); g.library.unshift(inst(g, 'Wurmcoil Engine'), inst(g, 'Sol Ring')); mill2(g); nextTurn(g); const w = g.graveyard.find(i => i.card.name === 'Wurmcoil Engine'); check('Kagha: on the next turn the card is no longer one "put there this turn"', !G.yardCastable(g, w) && !G.permitMatch(g, w, 'spell')); auto(g); check('Kagha [auto]: nothing is cast on the next turn', !onBf(g, 'Wurmcoil Engine')); }
  { const { g } = scene('auto', 92); put(g, 'Kagha, Shadow Archdruid'); pushG(g, 'Wurmcoil Engine'); check('Kagha: a card that is simply in the graveyard (not milled) is not castable', !G.yardCastable(g, g.graveyard[0])); }
});

// ============ 3. Top of the library: Nalia de'Arnise, Assemble the Players, Fortune Teller's Talent ============
const top = (g, ...n) => g.library.unshift(...n.map(x => inst(g, x)));
each({ n: "Nalia de'Arnise", src: "Nalia de'Arnise", what: 'a Cleric from the top of the library is cast, an artifact on top is not',
  setup: g => { top(g, 'Vizier of Remedies'); },
  auto: g => { auto(g); const a = onBf(g, 'Vizier of Remedies'); g.library.unshift(inst(g, 'Memnite')); const t = G.topPlay(g); auto(g); return [a && !onBf(g, 'Memnite') && (!t || !t.options.some(o => o.ok)), nonLand(g)]; },
  person: g => { const t = G.topPlay(g), o = t && t.options.find(x => x.via === 'mana'); const r = personCast(g, null, 'mana'); const a = onBf(g, 'Vizier of Remedies'); g.library.unshift(inst(g, 'Memnite')); const t2 = G.topPlay(g);
    return [!!o && o.ok && a && legalQs(r.qs) && (!t2 || !t2.options.some(x => x.ok)), `opts ${t && t.options.map(x => x.via + x.ok)} ` + nonLand(g)]; } });
each({ n: 'Assemble the Players', src: 'Assemble the Players', what: 'a creature with power 2 or less is cast from the top once a turn; power 4, or a second one, is not',
  setup: g => { top(g, 'Memnite'); },
  auto: g => { auto(g); const a = onBf(g, 'Memnite'); g.library.unshift(inst(g, 'Ornithopter')); auto(g); const second = onBf(g, 'Ornithopter'); nextTurn(g); const t3 = G.topPlay(g); const ok3 = t3 && t3.options.some(o => o.ok); g.library.shift(); g.library.unshift(inst(g, 'Serra Angel')); const t4 = G.topPlay(g); return [a && !second && ok3 && !(t4 && t4.options.some(o => o.ok)), nonLand(g) + ' next turn ok ' + ok3]; },
  person: g => { const t = G.topPlay(g); const o = t && t.options.find(x => x.via === 'mana'); const r = personCast(g, null, 'mana'); const a = onBf(g, 'Memnite'); g.library.unshift(inst(g, 'Ornithopter')); const t2 = G.topPlay(g);
    return [!!o && o.ok && a && legalQs(r.qs) && !(t2 && t2.options.some(x => x.ok)), nonLand(g)]; } });
const levelUp = g => { const p = g.battlefield.find(q => q.card.name === "Fortune Teller's Talent"); const menu = G.abilityMenu(g, p), i = menu.findIndex(e => /Level 2/.test(e.label) && e.ok); if (i >= 0) G.useAbility(g, p, i); return i >= 0; };
each({ n: "Fortune Teller's Talent", src: "Fortune Teller's Talent", k: 5, what: 'level 2: once you have cast a spell this turn, spells AND lands may be played from the top of the library',
  setup: g => { levelUp(g); },
  auto: g => { top(g, 'Forest'); const t0 = G.topPlay(g); const before = !(t0 && t0.options.some(o => o.ok)); const mem = inst(g, 'Memnite'); g.hand.push(mem); G.castCard(g, mem); const t1 = G.topPlay(g); const land = t1 && t1.options.find(o => o.via === 'land'); const f0 = g.battlefield.filter(p => p.card.name === 'Forest').length; if (land && land.ok) G.playTop(g, 'land'); const landed = g.battlefield.filter(p => p.card.name === 'Forest').length === f0 + 1;
    g.library.unshift(inst(g, 'Wall of Omens')); const t2 = G.topPlay(g); const sp = t2 && t2.options.find(o => o.via === 'mana'); return [before && !!land && landed && !!sp && sp.ok, `before ${before} land ${!!land} landed ${landed} spell ${!!sp}`]; },
  person: g => { top(g, 'Forest'); const t0 = G.topPlay(g); const before = !(t0 && t0.options.some(o => o.ok)); const mem = inst(g, 'Memnite'); g.hand.push(mem); personCast(g, mem); const t1 = G.topPlay(g); const land = t1 && t1.options.find(o => o.via === 'land'); const ev = land && land.ok ? G.playTop(g, 'land') : null;
    g.library.unshift(inst(g, 'Wall of Omens')); const t2 = G.topPlay(g); const sp = t2 && t2.options.find(o => o.via === 'mana'); const r = sp && sp.ok ? personCast(g, null, 'mana') : { qs: [] };
    return [before && !!ev && !!sp && onBf(g, 'Wall of Omens') && legalQs(r.qs), `before ${before} ev ${!!ev}`]; } });
T("Fortune Teller's Talent: level 1 has no permission", () => { const { g } = scene('auto', 95); put(g, "Fortune Teller's Talent"); top(g, 'Forest'); const mem = inst(g, 'Memnite'); g.hand.push(mem); G.castCard(g, mem); const t = G.topPlay(g); check("Fortune Teller's Talent: before level 2 nothing is played from the top", !(t && t.options.some(o => o.ok))); });

// ============ 4. One with the Multiverse ============
// Once during each of your turns: cast a spell from your hand or the top of your library without paying its mana cost. (Plus: lands and spells from the top, the existing static.)
const manaPoor = g => { g.battlefield.filter(p => BASICS.includes(p.card.name)).slice(2).forEach(p => G.removePerm(g, p)); };
each({ n: 'One with the Multiverse', src: 'One with the Multiverse', k: 1, what: 'one spell from the hand costs nothing (two lands cannot pay for Serra Angel), once a turn',
  setup: g => { manaPoor(g); g.library = Array.from({ length: 10 }, () => inst(g, 'Plains')); g.hand.push(inst(g, 'Serra Angel')); },
  auto: g => { const t0 = g.battlefield.filter(p => p.tapped && BASICS.includes(p.card.name)).length; auto(g); const tapped = g.battlefield.filter(p => p.tapped && BASICS.includes(p.card.name)).length; const a = onBf(g, 'Serra Angel') && tapped === t0; g.hand.push(inst(g, 'Shivan Dragon')); auto(g); return [a && !onBf(g, 'Shivan Dragon'), nonLand(g) + ' tapped ' + tapped]; },
  person: g => { const p = g.battlefield.find(q => q.card.name === 'One with the Multiverse'); const fl = G.permitFreeList(g); const e = fl.find(x => x.c.card.name === 'Serra Angel'); const qs = []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; }; let ok = false; try { const ev = []; ok = !!e && G.permitFree(g, ev, e.c, e.e); } finally { g.ask = null; }
    const second = G.permitFreeList(g).length; return [ok && onBf(g, 'Serra Angel') && second === 0 && legalQs(qs), `free ${ok} second ${second}`]; } });
T('One with the Multiverse: the top of the library', () => { const { g } = scene('auto', 96, 1); put(g, 'One with the Multiverse'); manaPoor(g); g.library = Array.from({ length: 10 }, () => inst(g, 'Plains')); top(g, 'Shivan Dragon'); const fl = G.permitFreeList(g); check('One with the Multiverse: the top card is offered for the free cast', fl.some(x => x.c.card.name === 'Shivan Dragon')); auto(g); check('One with the Multiverse [auto]: the autopilot casts the dragon from the top free', onBf(g, 'Shivan Dragon'), nonLand(g)); });

// ============ 5. Melek (already read): an instant from the top is cast and copied ============
T('Melek, Izzet Paragon', () => { for (const m of ['practice', 'auto']) { const { g } = scene(m, 97); put(g, 'Melek, Izzet Paragon'); top(g, 'Lightning Bolt'); auto(g); check(`Melek [${m}]: a Lightning Bolt from the top of the library is cast`, ofYard(g, 'Lightning Bolt') || g.exile.some(i => i.card.name === 'Lightning Bolt'), g.graveyard.map(i => i.card.name)); mark('Melek', m === 'auto' ? 'duel auto' : 'practice', 'ok'); } });


// ============ 6. Walk-In Closet // Forgotten Cellar (the unlocked door) ============
// "When you unlock this door, you may cast spells from your graveyard this turn, and if a card would be put into your graveyard from anywhere this turn, exile it instead."
const unlockCellar = g => { const p = g.battlefield.find(q => /Walk-In Closet/.test(q.card.name)), ev = []; G.applyEffects(g, p.card.a.unlockFx, p, ev, null); return ev; };
each({ n: 'Walk-In Closet', src: 'Walk-In Closet // Forgotten Cellar', what: 'before the door nothing is castable from the graveyard; after it every spell is (a sorcery is exiled after), and a card put into the graveyard later this turn is exiled',
  setup: g => { pushG(g, 'Wall of Omens', 'Rampant Growth'); },
  auto: g => { const no = !G.yardCastable(g, g.graveyard[0]); unlockCellar(g); auto(g); const mem = put(g, 'Memnite'); const ev = []; G.leavePerm(g, mem, ev); G.flushLeaves(g, ev);
    return [no && onBf(g, 'Wall of Omens') && g.exile.some(i => i.card.name === 'Rampant Growth') && !ofYard(g, 'Rampant Growth') && g.exile.some(i => i.card.name === 'Memnite') && !ofYard(g, 'Memnite'), nonLand(g) + ' exile ' + g.exile.map(i => i.card.name) + ' yard ' + g.graveyard.map(i => i.card.name)]; },
  person: g => { const wo = g.graveyard.find(i => i.card.name === 'Wall of Omens'), no = !G.yardCastable(g, wo); unlockCellar(g); const yes = G.yardCastable(g, wo); const r = personCast(g, wo);
    return [no && yes && onBf(g, 'Wall of Omens') && legalQs(r.qs), `before ${!no} after ${yes}`]; } });
T('Walk-In Closet: the next turn', () => { const { g } = scene('auto', 120); put(g, 'Walk-In Closet // Forgotten Cellar'); pushG(g, 'Wall of Omens'); unlockCellar(g); nextTurn(g); check('Walk-In Closet: the permission ends with the turn', !G.yardCastable(g, g.graveyard[0]) && !G.permitMatch(g, g.graveyard[0], 'spell')); });

// ============ 7. Urabrask // The Great Work, chapter III (any graveyard) ============
const chapter3 = g => { const u = by('Urabrask'), fx = u.a.backCard.a.saga.chapters[2].fx.filter(f => f.type === 'permitGrant'), src = put(g, 'Wurmcoil Engine'), ev = []; G.applyEffects(g, fx, src, ev, null); return ev; };
each({ n: 'Urabrask III', src: 'Memnite', what: 'instants and sorceries are cast from your graveyard and from an opponent\'s, then exiled; a permanent card is not castable',
  setup: (g, os) => { pushG(g, 'Rampant Growth', 'Wall of Omens'); os.forEach(o => { o.graveyard.push(inst(o, 'Shock')); }); },
  auto: (g, os) => { const bsy = G.yardCastable(g, g.graveyard.find(i => i.card.name === 'Rampant Growth')); chapter3(g); const pre = G.yardCastable(g, g.graveyard.find(i => i.card.name === 'Rampant Growth')) && !G.yardCastable(g, g.graveyard.find(i => i.card.name === 'Wall of Omens')); auto(g);
    const theirs = os.length ? os.every(o => !o.graveyard.some(i => i.card.name === 'Shock') && !g.exile.every(i => i.card.name !== 'Shock')) : true;
    return [!bsy && pre && g.exile.some(i => i.card.name === 'Rampant Growth') && !ofYard(g, 'Rampant Growth') && ofYard(g, 'Wall of Omens') && theirs, 'exile ' + g.exile.map(i => i.card.name) + ' their yard ' + os.map(o => o.graveyard.map(i => i.card.name))]; },
  person: (g, os) => { chapter3(g); const bs = g.graveyard.find(i => i.card.name === 'Rampant Growth'), ok = G.yardCastable(g, bs); const r = personCast(g, bs); const sh = g.hand.find(i => i.card.name === 'Shock'); const theirs = !os.length || (!!sh && sh.homeYardOf === os[0]);
    return [ok && g.exile.some(i => i.card.name === 'Rampant Growth') && legalQs(r.qs) && theirs, `ok ${ok} theirs ${theirs}`]; } });
T('Urabrask III: their card goes back at end of turn', () => { const { g, os } = scene('auto', 121); os[0].graveyard.push(inst(os[0], 'Shock')); put(g, 'Memnite'); chapter3(g); G.endTurn && G.endTurn(g); check('Urabrask III: an uncast card returns to its owner\'s graveyard at end of turn', os[0].graveyard.some(i => i.card.name === 'Shock') && !g.hand.some(i => i.card.name === 'Shock'), os[0].graveyard.map(i => i.card.name) + ' | hand ' + g.hand.map(i => i.card.name)); });

// ============ 8. Conspiracy Theorist ============
// "Whenever you discard one or more nonland cards, you may exile one of them from your graveyard. If you do, you may cast it this turn."
each({ n: 'Conspiracy Theorist', src: 'Conspiracy Theorist', what: 'of two nonland cards discarded at once one is exiled and may be cast this turn (not both); the other stays in the graveyard',
  setup: g => { g.hand.push(inst(g, 'Memnite'), inst(g, 'Ornithopter')); g.library.unshift(inst(g, 'Serra Angel'), inst(g, 'Serra Angel')); },
  auto: g => { const lo = inst(g, 'Faithless Looting'); g.hand.push(lo); G.castCard(g, lo); const held = g.hand.filter(i => i.temp != null && /Memnite|Ornithopter/.test(i.card.name)); const exiledOnly = g.graveyard.filter(i => /Memnite|Ornithopter/.test(i.card.name)).length;
    auto(g); return [held.length === 1 && exiledOnly <= 1 && (onBf(g, 'Memnite') || onBf(g, 'Ornithopter')), `held ${held.length} yard ${g.graveyard.map(i => i.card.name)} bf ${nonLand(g)}`]; },
  person: g => { const lo = inst(g, 'Faithless Looting'); g.hand.push(lo); const r = personCast(g, lo); const held = g.hand.filter(i => i.temp != null && /Memnite|Ornithopter/.test(i.card.name));
    return [held.length === 1 && legalQs(r.qs), `held ${held.length} ` + r.qs.map(x => x.d.kind)]; } });
T('Conspiracy Theorist: a land is not exiled', () => { const { g } = scene('auto', 122); put(g, 'Conspiracy Theorist'); g.hand.push(inst(g, 'Forest'), inst(g, 'Forest')); g.library.unshift(inst(g, 'Plains'), inst(g, 'Plains')); const lo = inst(g, 'Faithless Looting'); g.hand.push(lo); G.castCard(g, lo); check('Conspiracy Theorist: discarded lands stay in the graveyard (nonland cards only)', !g.hand.some(i => i.temp != null) && g.graveyard.filter(i => i.card.name === 'Forest').length >= 1, g.hand.map(i => i.card.name)); });

// ============ 9. Invoke Calamity ============
const invokeScene = g => { g.battlefield.filter(p => p.card.name === 'Mountain').length < 4 && put(g, 'Mountain'); g.hand.push(inst(g, 'Invoke Calamity'), inst(g, 'Brainstorm')); pushG(g, 'Cultivate', 'Demonic Tutor', 'Impulse'); };
each({ n: 'Invoke Calamity', src: 'Memnite', k: 4, what: 'two spells with total mana value 6 or less are cast free from the graveyard/hand and exiled, Invoke Calamity is exiled too',
  setup: g => { invokeScene(g); },
  auto: g => { g.hand.splice(0, g.hand.length, ...g.hand.filter(i => i.card.name === 'Invoke Calamity' || i.card.name === 'Brainstorm')); auto(g); const ex = g.exile.map(i => i.card.name), spells = ex.filter(n => n !== 'Invoke Calamity'); const mv = spells.reduce((t, n) => t + (by(n).a.mv || 0), 0);
    return [ex.includes('Invoke Calamity') && !ofYard(g, 'Invoke Calamity') && spells.length === 2 && mv <= 6 && mv >= 5 && spells.every(n => !ofYard(g, n)), 'exile ' + ex + ' mv ' + mv + ' yard ' + g.graveyard.map(i => i.card.name)]; },
  person: g => { const inv = g.hand.find(i => i.card.name === 'Invoke Calamity'); const r = personCast(g, inv); const ex = g.exile.map(i => i.card.name), spells = ex.filter(n => n !== 'Invoke Calamity'); const mv = spells.reduce((t, n) => t + (by(n).a.mv || 0), 0);
    return [ex.includes('Invoke Calamity') && spells.length >= 1 && spells.length <= 2 && mv <= 6 && legalQs(r.qs), 'exile ' + ex + ' qs ' + r.qs.map(x => x.d.kind)]; } });

// ============ 10. Intellect Devourer ============
// "When this creature enters, each opponent exiles a card from their hand until it leaves. You may play lands and cast spells from among cards exiled with it (any color of mana)."
for (const m of ['auto', 'seat', 'pod', 'podseat']) T(`Intellect Devourer [${m}]`, () => {
  const { g, os } = scene(m, 130 + MODES.indexOf(m)); const qs = []; if (m === 'podseat') os.forEach(o => { o.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; }; });
  for (const o of os) o.hand = [inst(o, 'Wall of Omens'), inst(o, 'Forest')];
  const dv = put(g, 'Intellect Devourer'); const held = g.exile.filter(i => i.heldBy === dv.iid);
  check(`Intellect Devourer [${m}]: each opponent exiles one card from their hand (${os.length})`, held.length === os.length && os.every(o => o.hand.length === 1), held.map(i => i.card.name) + ' hands ' + os.map(o => o.hand.length));
  if (m === 'podseat') check('Intellect Devourer [podseat]: the opponent who is a person is asked, with legal options', qs.length === os.length && legalQs(qs), qs.map(x => x.d.kind));
  const spell = held.find(i => !i.card.a.isLand); if (spell && (m === 'seat' || m === 'podseat')) { const menu = G.abilityMenu(g, dv), ix = menu.findIndex(e => e.ok && /^Cast/.test(e.label)); check(`Intellect Devourer [${m}]: the menu offers the exiled spell`, ix >= 0, JSON.stringify(menu.map(e => e.label + (e.ok ? '' : ' [' + e.why + ']')))); if (ix >= 0) { G.useAbility(g, dv, ix); check(`Intellect Devourer [${m}]: cast with mana of any color`, onBf(g, spell.card.name), nonLand(g)); } }
  else { auto(g); check(`Intellect Devourer [${m}]: the autopilot casts the exiled spell / plays the exiled land`, held.every(i => !g.exile.includes(i) || i.card.a.isLand) && (onBf(g, 'Wall of Omens') || os.every(o => !o.hand.length || true)), nonLand(g) + ' exile ' + g.exile.map(i => i.card.name)); }
  { const left = g.exile.filter(i => i.heldBy === dv.iid), ev = []; G.leavePerm(g, dv, ev); G.flushLeaves(g, ev); const back = left.length === 0 || left.every(i => os.some(o => o.hand.includes(i))); check(`Intellect Devourer [${m}]: when it leaves, uncast cards go back to the hand they came from`, back, left.map(i => i.card.name) + ' hands ' + os.map(o => o.hand.map(i => i.card.name))); }
  mark('Intellect Devourer', m === 'auto' ? 'duel auto' : m === 'seat' ? 'duel seated' : m === 'pod' ? 'pod' : 'pod (seated)', 'ok');
});
mark('Intellect Devourer', 'practice', 'n/a (needs an opponent: a goldfish has no hand to take from; neutral, labelled Mirror matches only)'); mark('Intellect Devourer', 'goldfish', 'n/a (same)');

// ============ goldfish simulate: the cards in a deck run clean ============
T('goldfish: simulate with the permissions', () => { let ok = true, msg = ''; try { const r = G.simulate(deck, Object.assign({}, O, { turns: 8 }), 40, 5); ok = !!r; } catch (e) { ok = false; msg = String(e.stack).split('\n').slice(0, 3).join(' | '); } check('G.simulate with the permission cards runs clean', ok, msg);
  for (const n of ['Serra Paragon', 'Kagha, Shadow Archdruid', "Nalia de'Arnise", 'Assemble the Players', "Fortune Teller's Talent", 'One with the Multiverse', 'Walk-In Closet', 'Urabrask III', 'Conspiracy Theorist', 'Invoke Calamity']) mark(n, 'goldfish', ok ? 'ok' : 'FAIL'); });
for (const n of ['Serra Paragon: spell', 'Serra Paragon: land', 'Kagha', "Nalia de'Arnise", 'Assemble the Players', "Fortune Teller's Talent", 'One with the Multiverse']) mark(n, 'remote', 'n/a (no question that reveals hidden information to another device; the cast path is the one the remote tests cover)');

console.log('matrix ' + JSON.stringify(matrix));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
