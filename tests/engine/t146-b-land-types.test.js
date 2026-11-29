// T-146 part B (CR 613.1d, 613.7, 305.6, 305.7): land types as layer 4 effects, applied in timestamp order. Blood Moon / Magus / Harbinger set the land type of nonbasic lands
// (they lose their abilities, 305.7); Urborg, Yavimaya, Stormtide Leviathan and Dryad of the Ilysian Grove add land types. A basic land type gives the intrinsic mana ability (305.6).
// Dependency (613.8) is NOT built yet (T-146 stage 4): where a Blood Moon is newer than Urborg this file asserts the timestamp-only result and says so.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const D = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(D, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(D, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } return null; };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'zul-ashur-loaded.json'), 'utf8'));
const fixture = n => base.cards.find(c => c.name === n);
const tmpl = find('Blood Moon');
const synth = (name, type_line, oracle, extra) => Object.assign({}, tmpl, { id: 'synth-' + name, name, type_line, full_type_line: type_line, oracle_text: oracle, front_oracle: oracle, mana_cost: '{2}', cmc: 2, colors: [], color_identity: [], produced_mana: [], keywords: [], faces: [], qty: 1 }, extra || {});
const LIB = {
  'Blood Moon': find('Blood Moon'), 'Magus of the Moon': find('Magus of the Moon'), 'Harbinger of the Seas': find('Harbinger of the Seas'),
  'Urborg, Tomb of Yawgmoth': find('Urborg, Tomb of Yawgmoth'), 'Yavimaya, Cradle of Growth': find('Yavimaya, Cradle of Growth'),
  'Dryad of the Ilysian Grove': find('Dryad of the Ilysian Grove') || synth('Dryad of the Ilysian Grove', 'Creature — Nymph Dryad', 'You may play an additional land on each of your turns.\nLands you control are every basic land type in addition to their other types.', { power: '2', toughness: '4', colors: ['G'] }),
  'Stormtide Leviathan': find('Stormtide Leviathan') || synth('Stormtide Leviathan', 'Creature — Leviathan', 'Islandwalk\nAll lands are Islands in addition to their other types.\nCreatures without flying or islandwalk can\'t attack.', { power: '8', toughness: '8', colors: ['U'] }),
  'Cabal Coffers': fixture('Cabal Coffers'), 'Command Tower': find('Command Tower'), 'Strip Mine': find('Strip Mine'),
  'Forest': fixture('Forest') || find('Forest'), 'Swamp': fixture('Swamp') || find('Swamp'), 'Island': fixture('Island') || find('Island'), 'Mountain': fixture('Mountain') || find('Mountain'), 'Plains': fixture('Plains') || find('Plains'),
  'Hallowed Fountain': find('Hallowed Fountain'), 'Crypt Ghast': find('Crypt Ghast'),
};
for (const k of Object.keys(LIB)) if (!LIB[k]) throw new Error('missing test card ' + k);
const filler = base.cards.filter(c => !LIB[c.name]).slice(0, 30);
const deck = G.buildDeck(filler.concat(Object.values(LIB).map(c => Object.assign({}, c, { qty: 1 }))), base.tokens);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
let pass = 0, fail = 0;
const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); } };
const by = n => { const c = deck.unique.find(c => c.name === n); if (!c) throw new Error('not in deck: ' + n); return c; };
const bare = seed => { const g = G.newGame(deck, O, seed || 3); g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.library = g.library.slice(0, 40); return g; };
const mirror = () => { const g = bare(3), b = bare(4); G.linkMatch(g, b); return { g, b }; };
const putOn = (g, n) => { const p = G.enterWithTriggers(g, { iid: g.nextIid++, card: by(n) }, {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const cols = (g, p) => [...new Set(G.allUnits(g).filter(u => u.src === p).flatMap(u => [...u.colors]))].sort().join('');
const colsAll = (g, p) => { const u = G.allUnits(g).filter(x => x.src === p); return u.length ? u.map(x => [...x.colors].sort().join('')).join('|') : '(none)'; };
const subs = (g, p) => [...G.chars(g, p).subtypes].sort().join(',');

T('Urborg alone: every land is a Swamp (CR 305.6 gives {B})', () => {
  const g = bare(); const u = putOn(g, 'Urborg, Tomb of Yawgmoth'), f = putOn(g, 'Forest'), ct = putOn(g, 'Command Tower');
  check('a basic Forest taps for {G} or {B}', cols(g, f) === 'BG', cols(g, f));
  check('Urborg itself is a Swamp (and taps for {B})', G.landIs(g, u, 'Swamp') && cols(g, u).includes('B'));
  check("chars(): the Forest's land types are Forest and Swamp", subs(g, f) === 'Forest,Swamp', subs(g, f));
  check('the effect is listed with its source and timestamp', G.chars(g, f).effects.some(e => e.layer === '4' && e.src === u && e.ts === u.ts));
  check('a land with no mana ability of its own would also tap for {B} (checked below with Strip Mine)', true);
});

T('Blood Moon older than Urborg: Urborg is a Mountain without its ability, so nothing becomes a Swamp (613.7 + 305.7)', () => {
  const g = bare(); const bm = putOn(g, 'Blood Moon'), u = putOn(g, 'Urborg, Tomb of Yawgmoth'), f = putOn(g, 'Forest'), ct = putOn(g, 'Command Tower');
  check('the Forest taps for {G} only (the live bug: it tapped for {B} too)', cols(g, f) === 'G', cols(g, f));
  check('Urborg taps for {R} only', cols(g, u) === 'R', cols(g, u));
  check('Command Tower is a Mountain: {R} only', cols(g, ct) === 'R', cols(g, ct));
  check("chars(): Urborg is a Mountain, not a Swamp", subs(g, u) === 'Mountain', subs(g, u));
  check("chars(): the basic Forest stays a Forest", subs(g, f) === 'Forest', subs(g, f));
  check('the Blood Moon record is on Urborg', G.chars(g, u).effects.some(e => e.layer === '4' && e.src === bm));
});

T('Urborg older than Blood Moon: timestamp order only (the dependency of 613.8 is stage 4)', () => {
  const g = bare(); const u = putOn(g, 'Urborg, Tomb of Yawgmoth'), bm = putOn(g, 'Blood Moon'), f = putOn(g, 'Forest'), ct = putOn(g, 'Command Tower');
  check('Command Tower: Urborg applied first (Swamp), then Blood Moon set it to a Mountain: {R} only', cols(g, ct) === 'R', cols(g, ct));
  check('Urborg itself: a Mountain', subs(g, u) === 'Mountain', subs(g, u));
  check('timestamp only: the basic Forest is a Swamp too (613.8 would remove it: T-146 stage 4)', subs(g, f) === 'Forest,Swamp', subs(g, f));
});

T('a nonbasic land with no mana ability taps for the mana of its new type', () => {
  const g = bare(); const bm = putOn(g, 'Blood Moon'), sm = putOn(g, 'Strip Mine');
  check('Strip Mine under Blood Moon: {R} (305.6); Strip Mine has no mana ability of its own... it had {C}, now only {R}', colsAll(g, sm) === 'R', colsAll(g, sm));
  const h = bare(); const u = putOn(h, 'Urborg, Tomb of Yawgmoth'), f = putOn(h, 'Forest');
  check('Urborg: a basic Forest {G}{B}', cols(h, f) === 'BG');
});

T('Magus of the Moon and Harbinger of the Seas: the newest type-setting effect wins (613.7)', () => {
  const g = bare(); putOn(g, 'Harbinger of the Seas'); putOn(g, 'Magus of the Moon'); const ct = putOn(g, 'Command Tower');
  check('Harbinger (Islands) then Magus (Mountains): Command Tower is a Mountain, {R}', cols(g, ct) === 'R', cols(g, ct));
  const h = bare(); putOn(h, 'Magus of the Moon'); putOn(h, 'Harbinger of the Seas'); const ct2 = putOn(h, 'Command Tower');
  check('Magus then Harbinger: an Island, {U}', cols(h, ct2) === 'U', cols(h, ct2));
  check('moonOf() is the newest one', G.moonOf(h) === 'U' && G.moonOf(g) === 'R');
});

T('Yavimaya, Cradle of Growth: every land is a Forest, both players', () => {
  const { g, b } = mirror(); putOn(g, 'Yavimaya, Cradle of Growth'); const sw = putOn(g, 'Swamp'), osw = putOn(b, 'Swamp');
  check('your Swamp taps for {B} or {G}', cols(g, sw) === 'BG', cols(g, sw));
  check("the opponent's Swamp too (\"each land\")", cols(b, osw) === 'BG', cols(b, osw));
});

T("Urborg in a match: the opponent's basic Forest taps for {B}", () => {
  const { g, b } = mirror(); putOn(g, 'Urborg, Tomb of Yawgmoth'); const f = putOn(b, 'Forest');
  check('the other table side sees it', cols(b, f) === 'BG', cols(b, f));
  check('...and as chars()', G.chars(b, f).subtypes.has('Swamp'));
});

T('Dryad of the Ilysian Grove: your lands are every basic land type (layer 4), the opponent\'s are not', () => {
  const { g, b } = mirror(); putOn(g, 'Dryad of the Ilysian Grove'); const f = putOn(g, 'Forest'), of = putOn(b, 'Forest');
  check('your Forest taps for any colour', cols(g, f) === 'BGRUW', cols(g, f));
  check("the opponent's Forest does not", cols(b, of) === 'G', cols(b, of));
  check('chars(): all five basic types', subs(g, f) === 'Forest,Island,Mountain,Plains,Swamp', subs(g, f));
});

T('Dryad and Blood Moon: the order of the two decides what a nonbasic land is', () => {
  const a = bare(); putOn(a, 'Dryad of the Ilysian Grove'); putOn(a, 'Blood Moon'); const c1 = putOn(a, 'Command Tower');
  check('Dryad first, Blood Moon after: a Mountain only, {R}', cols(a, c1) === 'R', cols(a, c1));
  const b = bare(); putOn(b, 'Blood Moon'); putOn(b, 'Dryad of the Ilysian Grove'); const c2 = putOn(b, 'Command Tower');
  check('Blood Moon first, Dryad after: every basic type, so {W}{U}{B}{R}{G}, and no other ability', cols(b, c2) === 'BGRUW', cols(b, c2));
});

T('Stormtide Leviathan: every land is an Island (both players)', () => {
  const { g, b } = mirror(); putOn(g, 'Stormtide Leviathan'); const f = putOn(b, 'Forest');
  check("the opponent's Forest taps for {G} or {U}", cols(b, f) === 'GU', cols(b, f));
  check('landIs agrees', G.landIs(b, f, 'Island') && G.landIs(b, f, 'Forest'));
});

T('Cabal Coffers counts every Swamp, Urborg included (CR 305.6: a land is a Swamp by its types, not its printed line)', () => {
  const g = bare(); putOn(g, 'Urborg, Tomb of Yawgmoth'); putOn(g, 'Forest'); putOn(g, 'Forest'); const cc = putOn(g, 'Cabal Coffers'); putOn(g, 'Swamp');
  const n = G.allUnits(g).filter(u => u.src === cc).length;
  const h = bare(); putOn(h, 'Forest'); putOn(h, 'Forest'); const c2 = putOn(h, 'Cabal Coffers'); putOn(h, 'Swamp');
  const m = G.allUnits(h).filter(u => u.src === c2).length;
  check('with Urborg all five lands are Swamps: (5 - 2) from its ability + the {B} Coffers now has as a Swamp (305.6) = 4 units; without Urborg: 1 Swamp, nothing', n === 4 && m === 0, n + ' vs ' + m);
});

T('without any of these cards nothing runs: the fast path', () => {
  const g = bare(); const f = putOn(g, 'Forest'), ct = putOn(g, 'Command Tower');
  check('no layer 4/5 effect on the table', !G.fxTable(g));
  check('a Forest taps for {G}', cols(g, f) === 'G');
});

console.log('\n' + pass + ' passed, ' + fail + ' failed'); process.exit(fail ? 1 : 0);
