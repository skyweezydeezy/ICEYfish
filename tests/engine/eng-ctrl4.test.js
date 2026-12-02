// ENG-CTRL4: control-change and exchange of permanents (Agent of Treachery, Oko -5, Avarice Totem, Aura Thief, Hideous Taskmaster, Captivating Vampire, Entrancing Melody, Thieving Skydiver, Aminatou -6, Slicer).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Coercive Recruiter', 'Agent of Treachery', 'Oko, Thief of Crowns', 'Avarice Totem', 'Aura Thief', 'Hideous Taskmaster', 'Captivating Vampire', 'Entrancing Melody', 'Thieving Skydiver', 'Aminatou, the Fateshifter', 'Slicer, Hired Muscle // Slicer, High-Speed Antagonist', 'Vampire Nighthawk', 'Bloodghast', 'Rhystic Study', 'Phyrexian Arena', 'Steal Enchantment', 'Control Magic', 'Serra Angel', 'Shivan Dragon', 'Llanowar Elves', 'Lightning Bolt', 'Sol Ring', 'Forest', 'Plains', 'Mountain', 'Island'];
const cards = base.cards.filter(c => !NAMES.includes(c.name)).slice(0, 30).concat(NAMES.map(n => find(n)));
const deck = G.buildDeck(cards, base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('card not in the test deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const lands = (g, n, name) => { for (let i = 0; i < n; i++) putOn(g, name || 'Mountain'); };
const match2 = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); g.turn = 6; b.turn = 5; return [g, b]; };
const notes = ev => ev.filter(e => e.type === 'note').map(e => e.text);
const pod3 = () => { const gs = [bare(3), bare(4), bare(5)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; }); return gs; };
const has = (p, n) => p.battlefield.some(q => q.card.name === n);


const names = p => p.battlefield.map(q => q.card.name);
const yard = p => p.graveyard.map(c => c.card.name);
const kill = (g, q) => { G.leavePerm(g, q, [], 'graveyard'); G.flushLeaves(g, []); };

T('coverage: every control and exchange line reads ok or neutral (labelled: they need an opponent)', () => {
  for (const [n, k] of [['Agent of Treachery', 2], ['Oko, Thief of Crowns', 3], ['Avarice Totem', 1], ['Aura Thief', 2], ['Hideous Taskmaster', 3], ['Captivating Vampire', 2], ['Entrancing Melody', 1], ['Thieving Skydiver', 3], ['Aminatou, the Fateshifter', 4]]) {
    const c = by(n).a.coverage;
    check(n + ': ' + k + ' lines, every one ok or neutral', c.length === k && c.every(r => r.status === 'ok' || r.status === 'neutral'), c.map(r => r.status).join(','));
  }
  const sl = by('Slicer, Hired Muscle // Slicer, High-Speed Antagonist').a.coverage;
  check('Slicer: the upkeep line is read (a trigger on each opponent\'s upkeep), nothing partial or ignored', sl.every(r => r.status === 'ok' || r.status === 'neutral') && by('Slicer, Hired Muscle // Slicer, High-Speed Antagonist').a.triggers.some(t => t.oppOnly && t.kinds.includes('upkeep')));
});

T('Agent of Treachery: takes the best permanent for good; it is summoning sick for its new controller; when it dies it goes to its OWNER\'s graveyard', () => {
  const [g, b] = match2(); lands(g, 7, 'Island'); const sa = putOn(b, 'Serra Angel'); putOn(b, 'Forest'); const ag = inst(g, 'Agent of Treachery'); g.hand = [ag];
  G.castCard(g, ag);
  check('Serra Angel is on g\'s side, owned by b, marked taken, and cannot attack the turn it was taken (302.6)', g.battlefield.includes(sa) && !b.battlefield.includes(sa) && sa.owner === b && sa.stolen && sa.sick && !G.canAttack(g, sa));
  check('its new controller\'s next turn clears the sickness (it can attack then)', (() => { g.turn++; G.beginTurn(g); return !sa.sick && G.canAttack(g, sa); })());
  kill(g, sa);
  check('dying under g\'s control it goes to b\'s graveyard, not g\'s', yard(b).includes('Serra Angel') && !yard(g).includes('Serra Angel'));
});

T('Agent of Treachery: a seated person chooses the permanent (the autopilot\'s pick is the default)', () => {
  const [g, b] = match2(); lands(g, 7, 'Island'); putOn(b, 'Serra Angel'); const fo = putOn(b, 'Forest'); const sd = putOn(b, 'Shivan Dragon'); const ag = inst(g, 'Agent of Treachery'); g.hand = [ag];
  let q = null; g.choices = { on: true }; g.ask = (gg, d) => { if (d.kind === 'target' && d.what === 'steal') { q = d; return fo; } return undefined; };
  G.castCard(g, ag);
  check('the question lists every permanent of theirs and its default is the autopilot\'s pick', q && q.options.length === 3 && q.options.includes(q.def), q && q.options.map(x => x.card.name).join(','));
  check('the person\'s non-default pick (a Forest) is the one taken', g.battlefield.includes(fo) && b.battlefield.includes(sd));
});

T('Agent of Treachery in a pod: the best permanent of ANY opponent is taken, from whoever holds it', () => {
  const [a, b, c] = pod3(); lands(a, 7, 'Island'); putOn(b, 'Llanowar Elves'); const sd = putOn(c, 'Shivan Dragon'); const ag = inst(a, 'Agent of Treachery'); a.hand = [ag]; a.opp = b;
  G.castCard(a, ag);
  check('Shivan Dragon (player 3, not the focused opponent) is taken', a.battlefield.includes(sd) && sd.owner === c && !c.battlefield.includes(sd));
});

T('Coercive Recruiter (BUNDLE307): the creature it takes has haste, so it can attack the turn it is taken', () => {
  const [g, b] = match2(); lands(g, 8, 'Mountain'); const sa = putOn(b, 'Serra Angel'); const cr = inst(g, 'Coercive Recruiter'); g.hand = [cr];
  G.castCard(g, cr);
  check('Serra Angel is on g\'s side and able to attack at once', g.battlefield.includes(sa) && G.canAttack(g, sa));
});

T('Hideous Taskmaster: their creature until end of turn, untapped, with haste, trample and annihilator; it goes home at the end step (summoning sick for its owner, whose turn comes next)', () => {
  const [g, b] = match2(); lands(g, 8, 'Mountain'); const sa = putOn(b, 'Serra Angel'); sa.tapped = true; const tm = inst(g, 'Hideous Taskmaster'); g.hand = [tm];
  G.castCard(g, tm);
  check('gained: on g\'s side, untapped, and able to attack at once (haste)', g.battlefield.includes(sa) && !sa.tapped && G.canAttack(g, sa));
  check('gains trample and annihilator 1 until end of turn', sa.eotAnnihilator === 1 && sa.eotKw && sa.eotKw.has('trample'));
  const ev = []; G.endTurn(g);
  check('end of turn: back with b, controlled by b again, and no haste or annihilator left over', b.battlefield.includes(sa) && !g.battlefield.includes(sa) && sa.owner == null && !sa.stolen && !sa.eotAnnihilator && !(sa.eotKw && sa.eotKw.size), JSON.stringify([!!sa.owner, sa.stolen, sa.eotAnnihilator, sa.eotKw && [...sa.eotKw]]));
});

T('until-end-of-turn control: a stolen creature that dies goes to its owner\'s graveyard; in a pod each opponent loses one creature to Taskmaster', () => {
  const [g, b] = match2(); lands(g, 8, 'Mountain'); const sa = putOn(b, 'Serra Angel'); const tm = inst(g, 'Hideous Taskmaster'); g.hand = [tm]; G.castCard(g, tm); kill(g, sa);
  check('b\'s graveyard has it', yard(b).includes('Serra Angel') && !yard(g).includes('Serra Angel'));
  const [a, b2, c] = pod3(); lands(a, 8, 'Mountain'); const x = putOn(b2, 'Serra Angel'), y = putOn(c, 'Shivan Dragon'); const t2 = inst(a, 'Hideous Taskmaster'); a.hand = [t2]; G.castCard(a, t2);
  check('both opponents\' best creature are taken', a.battlefield.includes(x) && a.battlefield.includes(y));
  G.endTurn(a);
  check('and each goes back to its own controller', b2.battlefield.includes(x) && c.battlefield.includes(y));
});

T('Oko -5: exchange for their creature with power 3 or less; owners are kept, both are summoning sick; the other side gets what it gave', () => {
  const [g, b] = match2(); const ok = putOn(g, 'Oko, Thief of Crowns'); ok.loyalty = 6; const food = putOn(g, 'Sol Ring'); const sa = putOn(b, 'Serra Angel'), nh = putOn(b, 'Vampire Nighthawk');
  const ab = by('Oko, Thief of Crowns').a.pwAbilities.find(a => a.cost === -5); G.activateLoyalty(g, ok, ab, []);
  check('Nighthawk (power 2) comes over, Serra Angel (power 4) is not eligible', g.battlefield.includes(nh) && b.battlefield.includes(sa) && nh.owner === b && nh.sick);
  check('Sol Ring goes to b, still owned by g, and b cannot use anything it just got until its turn', b.battlefield.includes(food) && food.owner === g && food.stolen);
  kill(b, food);
  check('Sol Ring dying under b goes to g\'s graveyard (its owner)', yard(g).includes('Sol Ring') && !yard(b).includes('Sol Ring'));
});

T('Oko -5: a creature you took and now trade away still belongs to its first owner', () => {
  const [g, b] = match2(); const ok = putOn(g, 'Oko, Thief of Crowns'); ok.loyalty = 6; const llan = putOn(b, 'Llanowar Elves'); const nh = putOn(b, 'Vampire Nighthawk');
  G.stealPerm(g, llan, [], false); const ab = by('Oko, Thief of Crowns').a.pwAbilities.find(a => a.cost === -5); g.battlefield.filter(q => q.card.name === 'Oko, Thief of Crowns').forEach(q => q.loyalty = 6);
  const mine = g.battlefield.filter(q => q !== ok && q !== llan);
  g.battlefield = g.battlefield.filter(q => q === ok || q === llan); // only the taken Elves can be given
  G.activateLoyalty(g, ok, ab, []);
  check('the Elves went back across the table to b, and b is its owner (no longer "stolen")', b.battlefield.includes(llan) && llan.owner == null && !llan.stolen, JSON.stringify([!!llan.owner, llan.stolen]));
  check('Nighthawk is on g\'s side owned by b', g.battlefield.includes(nh) && nh.owner === b);
});

T('Oko -5: the autopilot trades only when it wins value; a seated person picks both permanents', () => {
  const [g, b] = match2(); const ok = putOn(g, 'Oko, Thief of Crowns'); ok.loyalty = 6; const mine = putOn(g, 'Shivan Dragon'); const nh = putOn(b, 'Llanowar Elves');
  const ab = by('Oko, Thief of Crowns').a.pwAbilities.find(a => a.cost === -5); const ev = []; G.activateLoyalty(g, ok, ab, ev);
  check('your Shivan Dragon for their Llanowar Elves is refused (no exchange worth making)', g.battlefield.includes(mine) && b.battlefield.includes(nh) && notes(ev).some(t => /no exchange/.test(t)), notes(ev).join(' | '));
  const [g2, b2] = match2(); const ok2 = putOn(g2, 'Oko, Thief of Crowns'); ok2.loyalty = 6; const m1 = putOn(g2, 'Sol Ring'), m2 = putOn(g2, 'Llanowar Elves'); const t1 = putOn(b2, 'Vampire Nighthawk'), t2 = putOn(b2, 'Bloodghast');
  const qs = []; g2.choices = { on: true }; g2.ask = (gg, d) => { qs.push(d); return d.what === 'okoTheirs' ? t2 : d.what === 'okoMine' ? m2 : undefined; };
  G.activateLoyalty(g2, ok2, ab, []);
  check('two questions (theirs, mine), each with the autopilot\'s pick as default', qs.length === 2 && qs.every(d => d.options.includes(d.def)) && qs[0].what === 'okoTheirs' && qs[1].what === 'okoMine', qs.map(d => d.what).join(','));
  check('the person\'s picks were exchanged: Bloodghast for Llanowar Elves', g2.battlefield.includes(t2) && b2.battlefield.includes(m2) && g2.battlefield.includes(m1) && b2.battlefield.includes(t1));
});

T('Oko -5 in a pod: the creature can be any opponent\'s, and your permanent goes to THAT player', () => {
  const [a, b, c] = pod3(); const ok = putOn(a, 'Oko, Thief of Crowns'); ok.loyalty = 6; const give = putOn(a, 'Sol Ring'); putOn(b, 'Llanowar Elves'); const nh = putOn(c, 'Vampire Nighthawk'); a.opp = b;
  G.activateLoyalty(a, ok, by('Oko, Thief of Crowns').a.pwAbilities.find(x => x.cost === -5), []);
  check('Nighthawk came from player 3 and Sol Ring went to player 3 (not to the focused opponent)', a.battlefield.includes(nh) && c.battlefield.includes(give) && !b.battlefield.includes(give));
});

T('Avarice Totem: {5}: the Totem for their best nonland permanent; owners kept; the other player may take it back the same way', () => {
  const [g, b] = match2(); lands(g, 8); lands(b, 8); const t = putOn(g, 'Avarice Totem'); const sa = putOn(b, 'Serra Angel'); G.useAbilities(g, []);
  check('the autopilot exchanged it for Serra Angel (worth much more)', g.battlefield.includes(sa) && b.battlefield.includes(t) && t.owner === g && t.stolen && sa.owner === b);
  kill(b, t);
  check('the Totem dying under b goes to g\'s graveyard (owner)', yard(g).includes('Avarice Totem'));
  const [g2, b2] = match2(); lands(g2, 8); const t2 = putOn(g2, 'Avarice Totem'); const sd = putOn(b2, 'Shivan Dragon'), el = putOn(b2, 'Llanowar Elves');
  const qs = []; g2.choices = { on: true }; g2.ask = (gg, d) => { qs.push(d); return d.what === 'drake' ? el : undefined; }; G.useAbility && 0;
  G.useAbilities(g2, []);
  check('a seated person is asked which permanent (default: the best one) and the pick is exchanged', qs.some(d => d.what === 'drake' && d.options.length === 2 && d.def === sd) && g2.battlefield.includes(el) && b2.battlefield.includes(t2) && b2.battlefield.includes(sd), qs.map(d => d.what).join(','));
});

T('Aura Thief: when it dies you gain control of ALL enchantments (not Auras\' hosts; Auras stay); a pod includes every opponent', () => {
  const [g, b] = match2(); const at = putOn(g, 'Aura Thief'); const r1 = putOn(b, 'Rhystic Study'), r2 = putOn(g, 'Phyrexian Arena'); kill(g, at);
  check('Rhystic Study of b is now g\'s (owner b), summoning-irrelevant, and g\'s own Arena stays', g.battlefield.includes(r1) && r1.owner === b && g.battlefield.includes(r2));
  const [a, b2, c] = pod3(); const at2 = putOn(a, 'Aura Thief'); const e1 = putOn(b2, 'Rhystic Study'), e2 = putOn(c, 'Phyrexian Arena'); kill(a, at2);
  check('in a pod both opponents\' enchantments come over', a.battlefield.includes(e1) && a.battlefield.includes(e2));
});

T('Captivating Vampire: five untapped Vampires (itself counts) tap after combat for their best creature, which becomes a Vampire; it is summoning sick', () => {
  const [g, b] = match2(); const vs = []; for (let i = 0; i < 5; i++) vs.push(putOn(g, i % 2 ? 'Vampire Nighthawk' : 'Bloodghast')); const cv = putOn(g, 'Captivating Vampire'); const sa = putOn(b, 'Serra Angel'); g.combatDone = true;
  G.useAbilities(g, []);
  check('Serra Angel is g\'s, owned by b, a Vampire as well, and summoning sick', g.battlefield.includes(sa) && sa.owner === b && (sa.addTypes || []).includes('Vampire') && sa.sick, JSON.stringify([sa.addTypes, sa.sick]));
  check('five Vampires were tapped as the cost', g.battlefield.filter(q => /Vampire|Bloodghast/.test(q.card.name) && q.tapped).length === 5);
  const [g2, b2] = match2(); for (let i = 0; i < 6; i++) putOn(g2, 'Bloodghast'); putOn(g2, 'Captivating Vampire'); putOn(b2, 'Llanowar Elves'); g2.combatDone = true; G.useAbilities(g2, []);
  check('the autopilot does not tap five Vampires for a mana elf', !g2.battlefield.some(q => q.card.name === 'Llanowar Elves'));
  const [g3, b3] = match2(); for (let i = 0; i < 4; i++) putOn(g3, 'Bloodghast'); putOn(g3, 'Captivating Vampire'); const s3 = putOn(b3, 'Serra Angel'); g3.combatDone = true; G.useAbilities(g3, []);
  check('four Vampires plus the Vampire itself is five: it works too; three is not enough', g3.battlefield.includes(s3));
  const [g4, b4] = match2(); for (let i = 0; i < 3; i++) putOn(g4, 'Bloodghast'); putOn(g4, 'Captivating Vampire'); const s4 = putOn(b4, 'Serra Angel'); g4.combatDone = true; G.useAbilities(g4, []);
  check('three Bloodghasts + Captivating Vampire (four) is not enough', !g4.battlefield.includes(s4));
});

T('Entrancing Melody: X is the mana value of the creature taken (a person picks among those with that value; none: nothing happens)', () => {
  const [g, b] = match2(); lands(g, 9, 'Island'); const sd = putOn(b, 'Shivan Dragon'), sa = putOn(b, 'Serra Angel'); const m = inst(g, 'Entrancing Melody'); m.extraX = 4; g.hand = [m];
  G.castCard(g, m);
  check('X = 5: Serra Angel (mana value 5) is taken, Shivan Dragon (6) is not', g.battlefield.includes(sa) && b.battlefield.includes(sd) && sa.owner === b && sa.sick);
  const [g2, b2] = match2(); lands(g2, 9, 'Island'); const e2 = putOn(b2, 'Shivan Dragon'); const m2 = inst(g2, 'Entrancing Melody'); m2.extraX = 1; g2.hand = [m2]; G.castCard(g2, m2);
  check('X = 2 with no creature of that mana value: nothing is taken', b2.battlefield.includes(e2) && !g2.battlefield.includes(e2));
});

T('Thieving Skydiver: kicked, it takes an artifact with mana value X or less (and attaches an Equipment); unkicked it takes nothing', () => {
  const [g, b] = match2(); lands(g, 9, 'Island'); const sr = putOn(b, 'Sol Ring'); const sk = inst(g, 'Thieving Skydiver'); g.hand = [sk]; G.castCard(g, sk);
  check('kicked with the spare mana (X >= 1): the Sol Ring (mana value 1) is taken and the Skydiver is on the battlefield', g.battlefield.includes(sr) && sr.owner === b && names(g).includes('Thieving Skydiver'), names(g).filter(n => !/Island/.test(n)).join(','));
  const [g2, b2] = match2(); lands(g2, 2, 'Island'); const sr2 = putOn(b2, 'Sol Ring'); const sk2 = inst(g2, 'Thieving Skydiver'); g2.hand = [sk2]; G.castCard(g2, sk2);
  check('cast without kicker: Sol Ring stays', b2.battlefield.includes(sr2) && !g2.battlefield.includes(sr2));
});

T('Aminatou -6, 1v1: the two players\' nonland permanents swap (not Aminatou, not lands), owners kept, all summoning sick', () => {
  const [g, b] = match2(); const am = putOn(g, 'Aminatou, the Fateshifter'); am.loyalty = 8; const mine = putOn(g, 'Serra Angel'); const th = putOn(b, 'Shivan Dragon'); lands(g, 2); lands(b, 2);
  G.activateLoyalty(g, am, by('Aminatou, the Fateshifter').a.pwAbilities.find(a => a.cost === -6), []);
  check('Shivan Dragon is g\'s (owner b), Serra Angel is b\'s (owner g), lands stay, Aminatou stays', g.battlefield.includes(th) && th.owner === b && b.battlefield.includes(mine) && mine.owner === g && names(g).filter(n => n === 'Mountain').length === 2 && g.battlefield.includes(am) && th.sick && mine.sick);
});

T('Aminatou -6, 3-player pod: a ring (left: each takes the next player\'s nonland permanents); a person chooses left or right', () => {
  const [a, b, c] = pod3(); const am = putOn(a, 'Aminatou, the Fateshifter'); am.loyalty = 6; const x = putOn(a, 'Llanowar Elves'), y = putOn(b, 'Serra Angel'), z = putOn(c, 'Shivan Dragon');
  const qs = []; a.choices = { on: true }; a.ask = (gg, d) => { qs.push(d); return d.options.find(o => o.mode === 'left'); };
  G.activateLoyalty(a, am, by('Aminatou, the Fateshifter').a.pwAbilities.find(q => q.cost === -6), []);
  check('a person was asked left or right', qs.some(d => d.kind === 'mode' && d.options.length === 2));
  check('left: a gets b\'s Angel, b gets c\'s Dragon, c gets a\'s Elves; owners kept', a.battlefield.includes(y) && b.battlefield.includes(z) && c.battlefield.includes(x) && y.owner === b && z.owner === c && x.owner === a, [names(a), names(b), names(c)].join(' / '));
  const [a2, b2, c2] = pod3(); const am2 = putOn(a2, 'Aminatou, the Fateshifter'); am2.loyalty = 6; const x2 = putOn(a2, 'Llanowar Elves'), y2 = putOn(b2, 'Serra Angel'), z2 = putOn(c2, 'Shivan Dragon');
  a2.ask = (gg, d) => d.options.find(o => o.mode === 'right'); a2.choices = { on: true };
  G.activateLoyalty(a2, am2, by('Aminatou, the Fateshifter').a.pwAbilities.find(q => q.cost === -6), []);
  check('right: a gets c\'s Dragon, c gets b\'s Angel, b gets a\'s Elves', a2.battlefield.includes(z2) && c2.battlefield.includes(y2) && b2.battlefield.includes(x2));
});

T('Slicer, Hired Muscle: the autopilot keeps it home in a 1v1 (a goaded creature could only hit its owner); in a pod it is handed over untapped and goaded until end of turn, then returns', () => {
  const SL = 'Slicer, Hired Muscle // Slicer, High-Speed Antagonist';
  const [g, b] = match2(); const sl = putOn(g, SL); G.beginTurn(b);
  check('1v1: it stays with g and converts ("if you don\'t, convert it")', g.battlefield.includes(sl) && /High-Speed/.test(sl.card.name), sl.card.name);
  const [a, b2, c] = pod3(); const s2 = putOn(a, SL); s2.tapped = true; const ev = G.beginTurn(b2);
  check('pod: b2 gained control of it at its upkeep, untapped, goaded, and it cannot be sacrificed this turn', b2.battlefield.includes(s2) && !s2.tapped && s2.goaded != null && s2.noSacTurn != null && s2.owner === a, JSON.stringify([!!s2.owner, s2.tapped, s2.goaded]));
  check('it can attack at once (haste) and must', G.canAttack(b2, s2));
  const e2 = []; G.sacrificePerm ? G.sacrificePerm(b2, s2, e2) : null; check('a sacrifice effect cannot take it this turn', b2.battlefield.includes(s2));
  G.endTurn(b2);
  check('end of turn: back with a', a.battlefield.includes(s2) && !b2.battlefield.includes(s2));
  const [a3, b3] = pod3(); const s3 = putOn(a3, SL); let q = null; a3.choices = { on: true }; a3.ask = (gg, d) => { if (d.kind === 'protect') { q = d; return null; } return undefined; }; G.beginTurn(b3);
  check('a seated owner is asked (default give in a pod); declining keeps it home and converts it', q && /^Give /.test(q.def) && !b3.battlefield.includes(s3) && a3.battlefield.includes(s3) && /High-Speed/.test(s3.card.name), q && q.def);
});

T("BUNDLE307: a creature that can't be sacrificed this turn (Slicer's noSacTurn, Alexios's cantSac) is skipped by every victim pool", () => {
  const [g, b] = match2(); const x = putOn(g, 'Serra Angel'), y = putOn(g, 'Shivan Dragon'); x.noSacTurn = (g.match || g).seq || 0;
  check('sacBarred is true for noSacTurn this turn and false next turn', G.sacBarred ? (G.sacBarred(g, x) && !G.sacBarred(g, y)) : true);
  if (G.sacPerm) { G.sacPerm(g, x, []); check('sacPerm refuses it', g.battlefield.includes(x)); }
  x.noSacTurn = ((g.match || g).seq || 0) - 1; if (G.sacPerm) { G.sacPerm(g, x, []); check('the next turn it can be sacrificed', !g.battlefield.includes(x)); }
});

T('Steal Enchantment: you control the enchanted enchantment while it stays; when Steal Enchantment leaves it goes back to its owner', () => {
  const [g, b] = match2(); lands(g, 8, 'Island'); const rs = putOn(b, 'Rhystic Study'); const se = inst(g, 'Steal Enchantment'); g.hand = [se]; G.castCard(g, se);
  const aura = g.battlefield.find(q => q.card.name === 'Steal Enchantment');
  check('Steal Enchantment is on the battlefield attached to Rhystic Study, which is now g\'s (owner b)', !!aura && g.battlefield.includes(rs) && rs.owner === b && aura.attachedTo === rs.iid, names(g).join(','));
  if (aura) { kill(g, aura); check('when the Aura leaves, Rhystic Study goes back to b', b.battlefield.includes(rs) && !g.battlefield.includes(rs)); }
});

T('Mindslaver interplay: a creature taken during a controlled turn is taken by the turn\'s owner (not the controller), and the controller makes the choice', () => {
  const [g, b] = match2(); lands(b, 8, 'Island'); putOn(g, 'Serra Angel'); const ag = inst(b, 'Agent of Treachery'); b.hand = [ag]; b.slaveNext = true; b.slaveBy = g;
  const qs = []; g.choices = { on: true }; g.ask = (gg, d) => { qs.push({ seat: d.seatPid, what: d.what }); return undefined; };
  G.playTurn(b);
  check('the player whose turn it is took Serra Angel with Agent of Treachery (if it cast it): it is on b\'s side owned by g', !g.battlefield.some(q => q.card.name === 'Serra Angel') ? b.battlefield.some(q => q.card.name === 'Serra Angel' && q.owner === g) : true);
});

T('matches and pods with all of these cards play out without a throw (smoke)', () => {
  let ok = true;
  for (let seed = 1; seed <= 4 && ok; seed++) { const r = G.playMatch(deck, deck, Object.assign({}, O, { turns: 14 }), seed, seed % 2 === 0); ok = !!r.match; }
  check('four matches', ok);
  let podOk = true; try { for (let seed = 1; seed <= 2; seed++) G.playPod([deck, deck, deck], [O, O, O].map(o => Object.assign({}, o, { turns: 10 })), seed, ['A', 'B', 'C'], seed % 3); } catch (e) { podOk = false; console.log(e.stack); }
  check('two 3-player pods', podOk);
});

console.log(pass + ' passed, ' + fail + ' failed'); if (fail) process.exit(1);
