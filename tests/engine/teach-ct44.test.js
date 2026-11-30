// CT44 (Teach: four cards that read 'ok' while their library search ignored a qualifier): Aang's Journey (kicked: a basic land AND a Shrine card), Ringsight (a card that
// shares a colour with a legendary creature you control), Iron Man, Titan of Innovation (mana value 1 plus the sacrificed artifact's), The Hunger Tide Rises IV
// (sacrifice any number of creatures; a creature card, library and/or graveyard, with mana value up to the number sacrificed). One shared legality rule (searchSpec / altsMatch /
// tutorLegal): the seated person's list shows only legal cards and the autopilot picks a legal best card. Each check was written to FAIL on the engine before this change.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const SETS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const real = {};
for (const f of fs.readdirSync(SETS)) { if (f === 'index.json') continue; for (const c of JSON.parse(fs.readFileSync(path.join(SETS, f), 'utf8')).cards) if (!c.ref && c.oracle_text !== undefined && !real[c.name]) real[c.name] = c; }
const get = n => { if (!real[n]) throw new Error('not in the database: ' + n); return Object.assign({ qty: 1 }, real[n]); };
const card = (name, type, text, extra) => Object.assign({ name, type_line: type, oracle_text: text, mana_cost: '', cmc: 0, colors: [], color_identity: [], keywords: [], qty: 1, rarity: 'common' }, extra || {});
const FOREST = card('Forest', 'Basic Land — Forest', '{T}: Add {G}.', { qty: 30, produced_mana: ['G'] });
const ISLAND = card('Island', 'Basic Land — Island', '{T}: Add {U}.', { qty: 30, produced_mana: ['U'] });
const DUAL = card('Test Dual', 'Land — Forest Island', '({T}: Add {G} or {U}.)', { produced_mana: ['G', 'U'] });
const SHRINE = card('Test Shrine', 'Legendary Enchantment — Shrine', 'At the beginning of your upkeep, you gain 1 life.', { mana_cost: '{1}{W}', cmc: 2, colors: ['W'] });
const SHRINE2 = card('Other Shrine', 'Legendary Enchantment — Shrine', 'At the beginning of your upkeep, you gain 1 life.', { mana_cost: '{R}', cmc: 1, colors: ['R'] });
const ART = (n, mv) => card(n, 'Artifact', '', { mana_cost: '{' + mv + '}', cmc: mv });
const CRE = (n, mv, cols, extra) => card(n, 'Creature — Bear', '', Object.assign({ mana_cost: '{' + mv + '}', cmc: mv, power: '2', toughness: '2', colors: cols || [] }, extra || {}));
const SPELL = (n, mv, cols) => card(n, 'Sorcery', 'Draw a card.', { mana_cost: '{' + mv + '}', cmc: mv, colors: cols });
const LEG_W = CRE('Legend W', 2, ['W'], { type_line: 'Legendary Creature — Human' });
const LEG_G = CRE('Legend G', 2, ['G'], { type_line: 'Legendary Creature — Elf' });
const NAMES = ["Aang's Journey", 'Ringsight', 'Iron Man, Titan of Innovation', 'The Hunger Tide Rises'];
const cards = NAMES.map(get).concat([FOREST, ISLAND, DUAL, SHRINE, SHRINE2, ART('Art1', 1), ART('Art2', 2), ART('Art3', 3), ART('Art0', 0), CRE('Bear0', 0), CRE('Bear1', 1), CRE('Bear2', 2), CRE('Bear3', 3, [], { power: '6', toughness: '6' }), CRE('Bear5', 5, [], { power: '7', toughness: '7' }), CRE('Fodder', 0, [], { power: '0', toughness: '1' }),
  CRE('Bear4', 4), CRE('Colorless Cre', 2), SPELL('W Spell', 2, ['W']), SPELL('R Spell', 2, ['R']), SPELL('G Spell', 2, ['G']), SPELL('Colorless Spell', 2, []), LEG_W, LEG_G]);
const deck = G.buildDeck(cards, []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40 };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const by = n => deck.unique.find(c => c.name === n);
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = []; return g; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const putOn = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const seated = (g, answer, play) => { const qs = []; g.ask = (gg, d) => { const q = D.question(gg, d); qs.push({ d, q }); return answer ? answer(d, q) : undefined; }; try { play(); } finally { g.ask = null; } return qs; };
const lib = (g, ...ns) => { for (const n of ns) g.library.push(inst(g, n)); };
const names = z => z.map(i => (i.card || i).name).sort().join(',');
const inHand = g => names(g.hand);

T('coverage: every line of the four cards reads ok', () => {
  for (const n of NAMES) { const a = by(n).a; check(`${n}: every line 'ok'`, a.coverage.length > 0 && a.coverage.every(r => r.status === 'ok'), a.coverage.map(r => r.status + ' ' + r.text.slice(0, 40)).join(' | ')); }
});

// ---------------- Aang's Journey ----------------
const aang = () => by("Aang's Journey").a.spellFx;
T("Aang's Journey, not kicked: one basic land (not a nonbasic, not a Shrine), and 2 life", () => {
  const g = bare(); lib(g, 'Test Dual', 'Test Shrine', 'Forest', 'Island'); g.lastCast = { kicked: false }; const life = g.life;
  G.applyEffects(g, aang(), null, [], null);
  check('exactly one basic land in hand', g.hand.length === 1 && /^(Forest|Island)$/.test(g.hand[0].card.name), inHand(g));
  check('no Shrine without the kicker', !g.hand.some(i => i.card.name === 'Test Shrine'));
  check('gained 2 life', g.life === life + 2, g.life - life);
});
T("Aang's Journey, kicked: a basic land AND a Shrine card (both, not two lands)", () => {
  const g = bare(); lib(g, 'Test Dual', 'Test Shrine', 'Forest', 'Island', 'Bear2'); g.lastCast = { kicked: true };
  G.applyEffects(g, aang(), null, [], null);
  check('kicked: one basic land and the Shrine', g.hand.length === 2 && g.hand.some(i => i.card.name === 'Test Shrine') && g.hand.some(i => /^(Forest|Island)$/.test(i.card.name)), inHand(g));
  check('the nonbasic land stays in the library', g.library.some(i => i.card.name === 'Test Dual'));
});
T("Aang's Journey, kicked: no Shrine in the library = still the land; no basic = still the Shrine", () => {
  let g = bare(); lib(g, 'Forest', 'Bear2'); g.lastCast = { kicked: true }; G.applyEffects(g, aang(), null, [], null);
  check('no Shrine: only the basic land', inHand(g) === 'Forest', inHand(g));
  g = bare(); lib(g, 'Test Dual', 'Test Shrine'); g.lastCast = { kicked: true }; G.applyEffects(g, aang(), null, [], null);
  check('no basic land: only the Shrine', inHand(g) === 'Test Shrine', inHand(g));
});
T("Aang's Journey: a person's lists show only basic lands, then only Shrines", () => {
  const g = bare(); lib(g, 'Test Dual', 'Test Shrine', 'Other Shrine', 'Forest', 'Island', 'Bear2'); g.lastCast = { kicked: true };
  const qs = seated(g, null, () => G.applyEffects(g, aang(), null, [], null)).filter(x => x.d.kind === 'search');
  const lists = qs.map(x => names(x.d.options));
  check('two choices were asked', qs.length === 2, lists.join(' / '));
  check('the land list: only basic lands', lists.some(l => l === 'Forest,Island'), lists.join(' / '));
  check('the Shrine list: only Shrines', lists.some(l => l === 'Other Shrine,Test Shrine'), lists.join(' / '));
});

// ---------------- Ringsight ----------------
const ring = () => by('Ringsight').a.spellFx;
T('Ringsight: only a card that shares a colour with a legendary creature you control', () => {
  const g = bare(); putOn(g, 'Legend W'); lib(g, 'R Spell', 'G Spell', 'W Spell', 'Colorless Spell', 'Art1');
  const f = ring().find(x => x.type === 'tutor');
  check('the list is the white card only', names(G.tutorOptions(g, f)) === 'W Spell', names(G.tutorOptions(g, f)));
  G.applyEffects(g, ring(), null, [], null);
  check('the autopilot found the white card', inHand(g) === 'W Spell', inHand(g));
});
T('Ringsight: a nonlegendary creature or a colourless legend gives nothing to share', () => {
  const g = bare(); putOn(g, 'Bear1'); lib(g, 'R Spell', 'G Spell', 'W Spell', 'Colorless Spell'); const f = ring().find(x => x.type === 'tutor');
  check('no legendary creature: nothing is legal', G.tutorOptions(g, f).length === 0, names(G.tutorOptions(g, f)));
  G.applyEffects(g, ring(), null, [], null);
  check('...and the search finds nothing', g.hand.length === 0, inHand(g));
});
T('Ringsight: two legendary creatures: either colour', () => {
  const g = bare(); putOn(g, 'Legend W'); putOn(g, 'Legend G'); lib(g, 'R Spell', 'G Spell', 'W Spell', 'Colorless Spell');
  check('white and green cards, not red or colourless', names(G.tutorOptions(g, ring().find(x => x.type === 'tutor'))) === 'G Spell,W Spell');
});
T("Ringsight: a person's choice list shows only the legal cards", () => {
  const g = bare(); putOn(g, 'Legend G'); lib(g, 'R Spell', 'G Spell', 'W Spell', 'Colorless Spell');
  const qs = seated(g, null, () => G.applyEffects(g, ring(), null, [], null)).filter(x => x.d.kind === 'search');
  check('asked once, only the green card', qs.length <= 1 && qs.every(x => names(x.d.options) === 'G Spell'), qs.map(x => names(x.d.options)).join(' / '));
  check('the green card is in hand', inHand(g) === 'G Spell', inHand(g));
});

// ---------------- Iron Man ----------------
const ironFx = () => by('Iron Man, Titan of Innovation').a.triggers.find(t => t.fx.some(f => f.type === 'sacArtTutor' || f.type === 'token')).fx;
T('Iron Man: the Treasure is sacrificed and an artifact with mana value 1 comes in tapped', () => {
  const g = bare(); const iron = putOn(g, 'Iron Man, Titan of Innovation'); lib(g, 'Art0', 'Art2', 'Art3', 'Art1', 'Bear1');
  G.applyEffects(g, ironFx(), iron, [], null); G.flushLeaves(g, []);
  const arts = g.battlefield.filter(q => /^Art\d$/.test(q.card.name));
  check('exactly the mana value 1 artifact entered', arts.length === 1 && arts[0].card.name === 'Art1', arts.map(q => q.card.name).join());
  check('...tapped', arts.length && arts[0].tapped === true);
  check('the Treasure was sacrificed', !g.battlefield.some(q => q.card.name === 'Treasure'), g.battlefield.map(q => q.card.name).join());
});
T('Iron Man: no artifact with the right mana value = finds nothing (the Treasure is still gone)', () => {
  const g = bare(); const iron = putOn(g, 'Iron Man, Titan of Innovation'); lib(g, 'Art0', 'Art2', 'Art3', 'Bear1');
  G.applyEffects(g, ironFx(), iron, [], null); G.flushLeaves(g, []);
  check('no artifact came in', !g.battlefield.some(q => /^Art\d$/.test(q.card.name)), g.battlefield.map(q => q.card.name).join());
  check('the autopilot kept its Treasure (nothing to find: no sacrifice)', g.battlefield.some(q => q.card.name === 'Treasure'), g.battlefield.map(q => q.card.name).join());
});
T('Iron Man: a person sacrifices a mana value 2 artifact: the search is for mana value 3 only', () => {
  const g = bare(); const iron = putOn(g, 'Iron Man, Titan of Innovation'); const a2 = putOn(g, 'Art2'); lib(g, 'Art0', 'Art1', 'Art2', 'Art3', 'Bear3');
  const qs = seated(g, (d) => d.kind === 'sacrifice' ? a2 : undefined, () => { G.applyEffects(g, ironFx(), iron, [], null); G.flushLeaves(g, []); });
  const search = qs.find(x => x.d.kind === 'search'), sac = qs.find(x => x.d.kind === 'sacrifice');
  check('the sacrifice question lists the noncreature artifacts (Treasure and Art2), not Iron Man', !!sac && names(sac.d.options) === 'Art2,Treasure', sac && names(sac.d.options));
  check('the search list is only the mana value 3 artifact (not the creature)', !search || names(search.d.options) === 'Art3', search && names(search.d.options));
  check('Art3 entered, Art2 is gone', g.battlefield.some(q => q.card.name === 'Art3') && !g.battlefield.some(q => q.card.name === 'Art2'), g.battlefield.map(q => q.card.name).join());
});
T('Iron Man: a person may decline the sacrifice (nothing is searched)', () => {
  const g = bare(); const iron = putOn(g, 'Iron Man, Titan of Innovation'); lib(g, 'Art1');
  seated(g, (d) => d.kind === 'sacrifice' ? null : undefined, () => { G.applyEffects(g, ironFx(), iron, [], null); G.flushLeaves(g, []); });
  check('declined: the Treasure stays, Art1 stays in the library', g.battlefield.some(q => q.card.name === 'Treasure') && g.library.length === 1 && !g.battlefield.some(q => q.card.name === 'Art1'), g.battlefield.map(q => q.card.name).join());
});

// ---------------- The Hunger Tide Rises ----------------
const hunger = () => by('The Hunger Tide Rises').a.saga.chapters.find(c => c.n === 4).fx;
T('Hunger Tide IV, autopilot: sacrifices its cheap tokens (and the Insect) for a better creature up to that many (library or graveyard)', () => {
  const g = bare(); const saga = putOn(g, 'The Hunger Tide Rises');
  for (let k = 0; k < 3; k++) { const p = putOn(g, 'Fodder'); p.token = true; }
  lib(g, 'Bear5', 'Bear3', 'Bear1', 'Forest'); g.graveyard.push(inst(g, 'Bear2'));
  G.applyEffects(g, hunger(), saga, [], null); G.flushLeaves(g, []);
  const bf = g.battlefield.map(q => q.card.name + (q.token ? '*' : '')).join();
  check('a mana value 4 or less creature (the Bear3, not the 5) entered', g.battlefield.some(q => q.card.name === 'Bear3' && !q.token) && !g.battlefield.some(q => q.card.name === 'Bear5'), bf);
  check('the three Fodder tokens were sacrificed', !g.battlefield.some(q => q.card.name === 'Fodder'), bf);
});
T('Hunger Tide IV: a person chooses how many to sacrifice, and the list is exactly the legal cards (library and graveyard)', () => {
  const g = bare(); const saga = putOn(g, 'The Hunger Tide Rises'); const c = [putOn(g, 'Bear1'), putOn(g, 'Bear2')];
  lib(g, 'Bear5', 'Bear3', 'Bear1', 'Bear0', 'Forest'); g.graveyard.push(inst(g, 'Bear2'));
  const qs = seated(g, (d) => d.kind === 'target' ? [c[0], c[1]] : undefined, () => { G.applyEffects(g, hunger(), saga, [], null); G.flushLeaves(g, []); });
  const sac = qs.find(x => x.d.kind === 'target'), search = qs.find(x => x.d.kind === 'search');
  check('the sacrifice question is a multi-choice with the creatures', !!sac && sac.d.multi && names(sac.d.options) === 'Bear1,Bear2,Insect', sac && names(sac.d.options));
  check('two sacrificed: the list is mana value 2 or less, library AND graveyard (the two just sacrificed are in the graveyard now too; the mana value 3 and 5 are not)', !!search && names(search.d.options) === 'Bear0,Bear1,Bear1,Bear2,Bear2', search && names(search.d.options));
  check('the two creatures are gone', !g.battlefield.includes(c[0]) && !g.battlefield.includes(c[1]));
});
T('Hunger Tide IV: a person sacrifices none: only mana value 0 is legal; none legal = finds nothing', () => {
  let g = bare(); let saga = putOn(g, 'The Hunger Tide Rises'); lib(g, 'Bear0', 'Bear1', 'Bear5');
  let qs = seated(g, (d) => d.kind === 'target' ? [] : undefined, () => { G.applyEffects(g, hunger(), saga, [], null); G.flushLeaves(g, []); });
  const s = qs.find(x => x.d.kind === 'search');
  check('nothing sacrificed: only the mana value 0 creature is offered', !s || names(s.d.options) === 'Bear0', s && names(s.d.options));
  g = bare(); saga = putOn(g, 'The Hunger Tide Rises'); putOn(g, 'Bear2'); lib(g, 'Bear5', 'Bear4', 'Forest'); const n0 = g.library.length;
  G.applyEffects(g, hunger(), saga, [], null); G.flushLeaves(g, []);
  check('no creature card with mana value up to the count: nothing enters, the library keeps its cards', g.library.length === n0 && !g.battlefield.some(q => /Bear[45]/.test(q.card.name)), g.battlefield.map(q => q.card.name).join());
});

console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
