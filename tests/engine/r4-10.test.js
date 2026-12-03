// R4-10 (probe family 5: static abilities, Auras, Equipment). One scene per rule group; every check can fail.
// Groups: (S) conditional and counted statics ("as long as ...", "for each ...", "all Saprolings get ..."); (A) "When ~ enters, attach it to target [legendary] creature you control";
// (B) attach-to-self (Cloud, Ex-SOLDIER; Heavenly Blademaster). Modes: Practice (one game), Duel (a linked pair), Pod (four), a seated person, G.simulate.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Mountain', 'Island', 'Forest', 'Plains', 'Swamp', 'Serra Angel', 'Llanowar Elves', 'Sol Ring', 'Mind Stone', 'Worldwalker Helm', 'Rancor', 'Cleric Class', 'Dockside Extortionist', 'Boromir, Warden of the Tower',
  'Crash of Rhino Beetles', 'Tuvasa the Sunlit', 'Gray Harbor Merfolk', 'Foul Watcher', 'Vedalken Infiltrator', 'Cabal Initiate', "Necromancer's Familiar", 'Jor Kadeen, the Prevailer', 'Yavimaya Enchantress', 'Aura Gnarlid',
  'Majestic Myriarch', 'Verdeloth the Ancient', 'Thelonite Hermit', 'Chainer, Dementia Master', 'Raphael, Fiendish Savior', "Commander's Insignia", 'Prava of the Steel Legion', 'Javelin of Lightning',
  'Mjölnir, Storm Hammer', 'Mithril Coat', 'Silver Shroud Costume', 'Celestial Armor', "Pirate's Cutlass", 'Cloud, Ex-SOLDIER', 'Heavenly Blademaster', "Inventor's Axe", 'Maul of the Skyclaves', 'Embercleave', 'Hammer of Nazahn'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => { try { return find(n); } catch (e) { return null; } }).filter(Boolean));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const pu = (g, card, sick) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card }, {}, []); p.sick = !!sick; p.tapped = false; p.enteredTurn = sick ? g.turn : 1; return p; };
const putOn = (g, n) => pu(g, by(n));
const as = (n, tl, extra) => Object.assign({}, by(n), { type_line: tl }, /Legendary/.test(tl) ? { a: Object.assign({}, by(n).a, { isLegendary: true }) } : {}, extra || {});          // the same card as another creature type (a Saproling, a Nightmare, a commander...)
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Mountain'); };
const st = (g, p) => G.powerOf(g, p) + '/' + G.toughnessOf(g, p);
const inG = (g, n) => g.battlefield.find(q => q.card.name === n);
const gy = (g, ...ns) => { for (const n of ns) g.graveyard.push({ iid: g.nextIid++, card: typeof n === 'string' ? by(n) : n }); };

// ---- the table: you (seat 0) and nOpp opponents in one linked match
function table(nOpp) {
  const names = ['you', 'opp1', 'opp2', 'opp3'].slice(0, 1 + nOpp);
  const p = G.newPod(names.map(() => deck), names.map(() => O), 5, names, 0);
  p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); });
  return { p, a: p.games[0], foes: p.games.slice(1) };
}
const modes = [['Practice', () => ({ g: bare(), foes: [] })], ['Duel', () => { const t = table(1); return { g: t.a, foes: t.foes }; }], ['Pod', () => { const t = table(3); return { g: t.a, foes: t.foes }; }]];

// ---- S: statics that switch on a condition or count something. Each row: off (P/T before), on (P/T after the setup)
const S = [
  ['Crash of Rhino Beetles', g => lands(g, 9), '5/5', g => lands(g, 1), '15/15'],
  ['Tuvasa the Sunlit', g => {}, '1/1', g => { putOn(g, "Commander's Insignia"); putOn(g, 'Cleric Class'); }, '3/3'],
  ['Gray Harbor Merfolk', g => putOn(g, 'Serra Angel'), '0/3', g => pu(g, as('Serra Angel', 'Legendary Creature — Angel', { commander: true })), '2/3'],
  ['Foul Watcher', g => gy(g, 'Serra Angel', 'Mountain', 'Sol Ring'), '1/2', g => gy(g, "Commander's Insignia"), '2/2'],
  ['Vedalken Infiltrator', g => { putOn(g, 'Sol Ring'); putOn(g, 'Mind Stone'); }, '1/3', g => putOn(g, 'Worldwalker Helm'), '2/3'],
  ['Cabal Initiate', g => gy(g, 'Mountain', 'Mountain', 'Mountain', 'Mountain', 'Mountain', 'Mountain'), '2/1', g => gy(g, 'Mountain'), '3/3'],
  ['Jor Kadeen, the Prevailer', g => { putOn(g, 'Sol Ring'); putOn(g, 'Mind Stone'); }, '5/4', g => putOn(g, 'Worldwalker Helm'), '8/4'],
  ['Yavimaya Enchantress', g => {}, '2/2', g => { putOn(g, "Commander's Insignia"); putOn(g, 'Cleric Class'); }, '4/4'],
  ['Aura Gnarlid', g => {}, '2/2', g => { putOn(g, 'Rancor'); }, '5/3']  /* Rancor itself adds +2/+0 and trample */,
  ['Majestic Myriarch', g => {}, '2/2', g => { putOn(g, 'Serra Angel'); putOn(g, 'Llanowar Elves'); }, '6/6'],
];
for (const [mode, mk] of modes) T('S ' + mode, () => {
  for (const [n, offSetup, off, onSetup, on] of S) {
    const { g } = mk(); const p = putOn(g, n); offSetup(g);
    const a = st(g, p); check(`${n} (${mode}): ${off} while its condition is off`, a === off, a);
    onSetup(g); const b = st(g, p); check(`${n} (${mode}): ${on} once it is on`, b === on, b);
    check(`${n} (${mode}): the Deck tab reads every line (no ignored/partial line)`, !(by(n).a.coverage || []).some(c => c.status === 'ignored'), (by(n).a.coverage || []).filter(c => c.status === 'ignored').map(c => c.text).join(' / '));
  }
});
T("Necromancer's Familiar: lifelink with an empty hand only", () => {
  for (const [mode, mk] of modes) { const { g } = mk(); const p = putOn(g, "Necromancer's Familiar"); g.hand = [{ iid: g.nextIid++, card: by('Mountain') }]; const a = G.hasKw(g, p, 'lifelink'); g.hand = []; const b = G.hasKw(g, p, 'lifelink'); check(`Necromancer's Familiar (${mode}): lifelink only at hellbent`, !a && b, a + ' / ' + b); }
});
T("Commander's Insignia: +1/+1 for each time the commander was cast from the command zone", () => {
  for (const [mode, mk] of modes) { const { g } = mk(); putOn(g, "Commander's Insignia"); const e = putOn(g, 'Llanowar Elves'); const a = st(g, e); g.cmdrCasts = { 1: 2, 2: 1 }; const b = st(g, e); check(`Commander's Insignia (${mode}): ${a} then ${b} after 3 casts`, a === '1/1' && b === '4/4', a + ' ' + b); }
});
T('Prava of the Steel Legion: tokens +1/+4 during your turn only', () => {
  for (const [mode, mk] of modes) { const { g } = mk(); putOn(g, 'Prava of the Steel Legion'); const tk = pu(g, as('Llanowar Elves', 'Token Creature — Elf')); tk.token = true; const e = putOn(g, 'Llanowar Elves'); g.activeTurn = true; const a = st(g, tk), a2 = st(g, e); g.activeTurn = false; const b = st(g, tk); check(`Prava (${mode}): token ${a} on your turn, ${b} off it; a nontoken stays ${a2}`, a === '2/5' && b === '1/1' && a2 === '1/1', a + ' ' + b + ' ' + a2); }
});
T('Raphael, Fiendish Savior: other Devils/Imps +1/+1 and lifelink, not other creatures, not itself', () => {
  for (const [mode, mk] of modes) { const { g, foes } = mk(); const r = putOn(g, 'Raphael, Fiendish Savior'); const imp = pu(g, as('Llanowar Elves', 'Creature — Imp')), el = putOn(g, 'Llanowar Elves'); const rs = st(g, r);
    check(`Raphael (${mode}): an Imp is 2/2 with lifelink, an Elf 1/1 without, Raphael stays 4/4`, st(g, imp) === '2/2' && G.hasKw(g, imp, 'lifelink') && st(g, el) === '1/1' && !G.hasKw(g, el, 'lifelink') && rs === '4/4' && !G.hasKw(g, r, 'lifelink'), st(g, imp) + ' ' + st(g, el) + ' ' + rs);
    if (foes.length) { const fi = pu(foes[0], as('Llanowar Elves', 'Creature — Imp')); check(`Raphael (${mode}): "you control" - an opponent's Imp gets nothing`, st(foes[0], fi) === '1/1', st(foes[0], fi)); } }
});
// "All Nightmares" / "All Saprolings" / "Saproling creatures and other Treefolk": every side of the table
const ALL = [['Chainer, Dementia Master', 'Creature — Nightmare', 'Chainer', '3/3', 'Elf'], ['Thelonite Hermit', 'Creature — Saproling', 'Hermit', '1/1', 'Elf'], ['Verdeloth the Ancient', 'Creature — Saproling', 'Verdeloth', '4/7', 'Treefolk']];
for (const [mode, mk] of modes) T('all-sides ' + mode, () => {
  for (const [n, tl, short, self] of ALL) {
    const { g, foes } = mk(); const lord = putOn(g, n); const own = pu(g, as('Llanowar Elves', tl)), el = putOn(g, 'Llanowar Elves');
    const lordSt = st(g, lord);
    check(`${n} (${mode}): your ${tl.split('— ')[1]} is 2/2, an ordinary Elf 1/1`, st(g, own) === '2/2' && st(g, el) === '1/1', st(g, own) + ' ' + st(g, el));
    if (n === 'Verdeloth the Ancient') { const tf = pu(g, as('Llanowar Elves', 'Creature — Treefolk')); check(`${n} (${mode}): another Treefolk gets +1/+1, Verdeloth itself does not (stays ${self === 'Treefolk' ? '4/7' : lordSt})`, st(g, tf) === '2/2' && lordSt === '4/7', st(g, tf) + ' ' + lordSt); }
    for (let i = 0; i < foes.length; i++) { const f = pu(foes[i], as('Llanowar Elves', tl)); check(`${n} (${mode}): the ${tl.split('— ')[1]} of opponent ${i + 1} gets it too ("all")`, st(foes[i], f) === '2/2', st(foes[i], f)); }
    if (foes.length) { const lord2 = putOn(foes[0], n), mine = st(g, own); check(`${n} (${mode}): an opponent's copy adds to my ${tl.split('— ')[1]} as well (+2 total, not more)`, mine === '3/3', mine); }
  }
});
T('Kudo-style leak check: a lord leaves, the buff goes with it', () => {
  const t = table(1); const lord = putOn(t.a, 'Chainer, Dementia Master'); const f = pu(t.foes[0], as('Llanowar Elves', 'Creature — Nightmare')); const a = st(t.foes[0], f);
  t.a.battlefield.splice(t.a.battlefield.indexOf(lord), 1); t.a.bfVer = (t.a.bfVer || 0) + 1; const b = st(t.foes[0], f);
  check('Chainer (Duel): the opponent\'s Nightmare is 2/2 while Chainer is out, 1/1 after it leaves', a === '2/2' && b === '1/1', a + ' ' + b);
});

// ---- the Equipment's own bonus "during your turn" (Javelin of Lightning)
T('Javelin of Lightning: +2/+0 and first strike during your turn only', () => {
  for (const [mode, mk] of modes) { const { g } = mk(); lands(g, 8); const e = putOn(g, 'Serra Angel'); const j = putOn(g, 'Javelin of Lightning'); j.attachedTo = e.iid; g.bfVer = (g.bfVer || 0) + 1;
    g.activeTurn = true; const a = st(g, e), fa = G.hasKw(g, e, 'first strike'); g.activeTurn = false; const b = st(g, e), fb = G.hasKw(g, e, 'first strike');
    check(`Javelin (${mode}): ${a} with first strike on your turn, ${b} without on the other player's`, a === '6/4' && fa && b === '4/4' && !fb, `${a} ${fa} ${b} ${fb}`); }
});

// ---- A: "When ~ enters, attach it to target [legendary] creature you control" (+ "That creature gains ... until end of turn")
const hand = (g, n) => { const i = { iid: g.nextIid++, card: by(n) }; g.hand.push(i); return i; };
const mana = (g, n) => { for (const c of 'WUBRGWUBRGWUBRG'.slice(0, n || 15).split('')) g.floating.push({ src: null, colors: new Set([c]), floating: true }); };
function cast(t, i, seated, answer) {
  const qs = []; const run = gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid));
  if (!seated) { run(t.p.games); return qs; }
  D.seat(t.a); D.resolveSync(t.p.games, 0, run, q => { qs.push(q); if (q.kind === 'resolve' || q.kind === 'counter') return 'none'; return answer ? answer(q, qs.length) : 'auto'; }); return qs;
}
const hostOf = (g, n) => { const e = inG(g, n), h = e && g.battlefield.find(q => q.iid === e.attachedTo); return h ? h.card.name : null; };
const ATT = [['Mjölnir, Storm Hammer', 'Boromir, Warden of the Tower', true], ['Mithril Coat', 'Boromir, Warden of the Tower', true], ["Pirate's Cutlass", 'Dockside Extortionist', false],
  ['Silver Shroud Costume', 'Serra Angel', false], ['Celestial Armor', 'Serra Angel', false]];
for (const nOpp of [1, 3]) T('attach on enter, Duel/Pod (autopilot)', () => {
  for (const [n, host, legendOnly] of ATT) {
    const t = table(nOpp); for (const x of ['Llanowar Elves', 'Serra Angel', 'Boromir, Warden of the Tower', 'Dockside Extortionist']) putOn(t.a, x);   // the biggest creature (Serra Angel) is not legal for Mjölnir / the Coat / the Cutlass
    mana(t.a, 15); lands(t.a, 8); const i = hand(t.a, n); cast(t, i, false);
    const h = hostOf(t.a, n); check(`${n} (${nOpp === 1 ? 'Duel' : 'Pod'} auto): attaches to ${host}${legendOnly || n === "Pirate's Cutlass" ? ' (the only legal one, not the biggest creature)' : ''}`, h === host, String(h));
    if (n === 'Silver Shroud Costume') check(`${n} (${nOpp === 1 ? 'Duel' : 'Pod'}): ${host} gains shroud until end of turn`, G.hasKw(t.a, inG(t.a, host), 'shroud'));
    if (n === 'Celestial Armor') check(`${n} (${nOpp === 1 ? 'Duel' : 'Pod'}): ${host} gains hexproof and indestructible until end of turn`, G.hasKw(t.a, inG(t.a, host), 'hexproof') && G.hasKw(t.a, inG(t.a, host), 'indestructible'));
  }
});
T('attach on enter, a seated person: only legal choices; every default equals the autopilot', () => {
  for (const [n, host, legendOnly] of ATT) {
    const mk = () => { const t = table(1); for (const x of ['Llanowar Elves', 'Serra Angel', 'Boromir, Warden of the Tower', 'Dockside Extortionist']) putOn(t.a, x); pu(t.a, as('Llanowar Elves', 'Legendary Creature — Elf Pirate')); mana(t.a, 15); lands(t.a, 8); return t; };   // a second legal host, so the person is asked
    const A = mk(), iA = hand(A.a, n); cast(A, iA, false);
    const B = mk(), iB = hand(B.a, n); const qs = cast(B, iB, true);
    const q = qs.find(x => x.kind === 'target' && x.what === 'equip');
    check(`${n} (seated): takes every default and plays the autopilot's game (attached to ${hostOf(A.a, n)})`, hostOf(B.a, n) === hostOf(A.a, n) && hostOf(B.a, n) === host, hostOf(B.a, n));
    const narrow = legendOnly || n === "Pirate's Cutlass";
    if (narrow) check(`${n} (seated): the sheet offers only the ${legendOnly ? 'legendary' : 'Pirate'} creatures (2), not Serra Angel or the plain Elf`, !!q && q.options.length === 2 && q.options.every(o => legendOnly ? o.card.a.isLegendary : /Pirate/.test(o.card.type_line)), q ? q.options.map(o => o.card.name + ':' + o.card.type_line).join(',') : 'no question asked');
    else check(`${n} (seated): the sheet offers every creature you control`, !!q && q.options.length === 5, q ? String(q.options.length) : 'no question asked');
    const C = mk(), iC = hand(C.a, n); cast(C, iC, true, q2 => { if (q2.kind === 'target' && q2.what === 'equip') { const ps = (q2.options || []).map((o, k) => ({ k, pw: (/Elf Pirate/.test(o.card.type_line) ? 0 : 1) + (o.card.name === 'Llanowar Elves' ? 0 : 1) })); return ps.sort((x, y) => x.pw - y.pw)[0].k; } return 'auto'; });
    const e = inG(C.a, n), h = e && C.a.battlefield.find(x => x.iid === e.attachedTo);
    check(`${n} (seated): choosing the smallest legal creature attaches it there, not the default`, !!h && h.card.name === 'Llanowar Elves' && (!narrow || /Elf Pirate/.test(h.card.type_line)), h ? h.card.name + ' ' + h.card.type_line : 'unattached');
  }
});
T('attach on enter: no legal creature, the Equipment stays unattached (no wrong host)', () => {
  for (const n of ['Mjölnir, Storm Hammer', 'Mithril Coat', "Pirate's Cutlass"]) { const g = bare(); putOn(g, 'Serra Angel'); mana(g, 15); lands(g, 8); const i = hand(g, n); G.castCard(g, i); check(`${n} (Practice): with only a non-legendary / non-Pirate Serra Angel it attaches to nothing`, !!inG(g, n) && hostOf(g, n) === null, String(hostOf(g, n))); }
});

// ---- B: attach to itself
T('Cloud, Ex-SOLDIER: attaches up to one Equipment you control to itself on entering', () => {
  for (const [mode, mk] of modes) { const { g } = mk(); mana(g, 15); lands(g, 8); const sw = putOn(g, 'Maul of the Skyclaves'); const e = putOn(g, 'Serra Angel'); sw.attachedTo = e.iid; const j = putOn(g, 'Embercleave'); const c = hand(g, 'Cloud, Ex-SOLDIER'); G.castCard(g, c);
    const cl = inG(g, 'Cloud, Ex-SOLDIER'); const att = g.battlefield.filter(q => q.attachedTo === cl.iid).map(q => q.card.name);
    check(`Cloud (${mode}): exactly one Equipment ends up on Cloud (${att.join(',') || 'none'})`, att.length === 1 && /Maul|Embercleave/.test(att[0]), att.join(',')); }
});
T('Heavenly Blademaster: attaches Equipment to itself and other creatures get +1/+1 for each attached', () => {
  for (const [mode, mk] of modes) { const { g } = mk(); mana(g, 15); lands(g, 8); const e = putOn(g, 'Llanowar Elves'); const m = putOn(g, 'Maul of the Skyclaves'), n2 = putOn(g, "Inventor's Axe"); const c = hand(g, 'Heavenly Blademaster'); G.castCard(g, c);
    const hb = inG(g, 'Heavenly Blademaster'); const att = g.battlefield.filter(q => q.attachedTo === hb.iid).length;
    check(`Heavenly Blademaster (${mode}): both Equipment move onto it (${att}), and Llanowar Elves is ${2 + att - 1}/${2 + att - 1} with +${att}/+${att} (${st(g, e)})`, att === 2 && st(g, e) === '3/3', `${att} ${st(g, e)}`); }
});

// ---- Play a friend (remote): two devices build the same game and exchange only answers; the attach question reaches the seat that owns the Equipment and both copies end identical
T('remote: two devices, the same answers, the same board after Mjölnir / Silver Shroud Costume enters', () => {
  for (const n of ['Mjölnir, Storm Hammer', 'Silver Shroud Costume']) {
    const mk = () => { const t = table(1); for (const x of ['Llanowar Elves', 'Serra Angel', 'Boromir, Warden of the Tower']) putOn(t.a, x); pu(t.a, as('Llanowar Elves', 'Legendary Creature — Elf')); mana(t.a, 15); lands(t.a, 8); const i = hand(t.a, n); D.seat(t.a); D.seat(t.foes[0]); return { t, i }; };
    const A = mk(), B = mk(), sent = [], asked = [];
    D.resolveSync(A.t.p.games, 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === A.i.iid)), q => { asked.push(q.kind + ':' + q.seat); const p = q.kind === 'target' && q.what === 'equip' ? q.options.length - 1 : q.kind === 'resolve' || q.kind === 'counter' ? 'none' : 'auto'; sent.push(p); return p; });
    D.resolveSync(B.t.p.games, 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === B.i.iid)), () => sent.shift());
    check(`${n}: the target question went to seat 0 only and the two devices end identical`, asked.includes('target:0') && !asked.some(a => /target:1/.test(a)) && D.dump(A.t.p.games) === D.dump(B.t.p.games), asked.join(','));
  }
});

// ---- goldfish: the autopilot plays whole games with these cards in the deck (no crash, no hang)
T('goldfish simulate', () => { let ok = true, msg = ''; try { G.simulate(deck, Object.assign({}, O, { turns: 8 }), 60, 5); } catch (e) { ok = false; msg = String(e.stack).split('\n').slice(0, 3).join(' | '); } check('sixty simulated games with the family-5 cards run clean', ok, msg); });
T('Duel autopilot over whole games', () => { let ok = true, msg = ''; try { for (let s = 0; s < 4; s++) { const p = G.newPod([deck, deck], [O, O], 40 + s, ['a', 'b'], 0, [0, 1]); p.games.forEach(g => G.keepOpening(g, [])); for (let k = 0; k < 20 && p.match.winner == null; k++) for (const pid of [0, 1]) { if (p.match.winner != null) break; D.resolveSync(p.games, pid, gs => D.playPlan(gs, pid), q => 'auto'); } } } catch (e) { ok = false; msg = String(e.stack).split('\n').slice(0, 3).join(' | '); } check('four autopilot-vs-autopilot Duels with the family-5 cards run clean', ok, msg); });

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
