// review294: Codex findings on the v291 bundle (PR #294): Synod Artificer / artifact lands, Captivating Vampire / granted types, Aryel / mana left for the rest of the cost, Reconnaissance / shroud.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Seat of the Synod', 'Cryptolith Rite', 'Lightning Greaves', 'Devout Chaplain', 'Inalla, Archmage Ritualist', 'Aryel, Knight of Windgrace', 'Dwarven Bloodboiler', 'Captivating Vampire', 'Whirler Rogue', 'Wirewood Symbiote', 'Quirion Ranger', 'Earthcraft', 'Lost Jitte',
  'Koma, Cosmos Serpent', 'Synod Artificer', 'Nissa, Steward of Elements', 'Silvanus\'s Invoker', 'Hidden Strings', 'Ral Zarek', 'Octopus Umbra', 'Tiller Engine', 'Citadel Siege', 'Reconnaissance', 'Maze of Ith', 'Merrow Reejerey',
  'Forbidden Orchard', 'Sword of the Paruns', 'Mother of Runes', 'Snapcaster Mage', 'Knight Exemplar', 'Vampire Nighthawk', 'Cryptic Serpent', 'Merfolk Looter', 'Serra Angel', 'Sylvan Caryatid', 'Llanowar Elves', 'Wurmcoil Engine',
  'Sol Ring', 'Mind Stone', 'Disenchant', 'Mountain', 'Island', 'Forest', 'Plains', 'Swamp'];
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
const run = (g, fx, src, ev, subj) => G.applyEffects(g, fx, src, ev, subj || null);
const scene = () => {
  const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); });
  const angel = putOn(b, 'Serra Angel'), bears = putOn(b, 'Llanowar Elves'), scout = putOn(b, 'Sylvan Caryatid'), forest = putOn(b, 'Forest');
  return { a, b, angel, bears, scout, forest };
};
const untapNext = (b, n) => { b.turn++; for (let i = 0; i < (n || 1); i++) G.untapStep(b, []); };
const act = (g, perm, re, answer, on) => {
  const r = { idx: -1, ok: null, why: null, ev: null, asked: [], at: [] };
  seated(g, d => { r.asked.push(d.what || d.kind); if (on) on(d, r); return answer ? answer(d) : undefined; }, () => {
    const m = G.abilityMenu(g, perm); r.idx = m.findIndex(x => re.test(x.label)); if (r.idx >= 0) { r.ok = m[r.idx].ok !== false; r.why = m[r.idx].why; if (r.ok) { r.ev = G.useAbility(g, perm, r.idx); try { G.settle(g, r.ev); } catch (e) { /* nothing on the stack */ } } }
  });
  return r;
};
const menuWhy = (g, perm, re) => { let r = null; seated(g, null, () => { const m = G.abilityMenu(g, perm); const x = m.find(y => re.test(y.label)); r = x ? { ok: x.ok !== false, why: x.why } : null; }); return r; };

const turnOf = (a, b) => { a.activeTurn = true; b.activeTurn = false; };
T('1 Synod Artificer: a noncreature artifact LAND (Seat of the Synod) is a legal target to tap and untap', () => {
  const s = scene(); const sa = putOn(s.a, 'Synod Artificer'); const seat = putOn(s.b, 'Seat of the Synod'); for (let i = 0; i < 3; i++) putOn(s.a, 'Island'); let off = null;
  const w = menuWhy(s.a, sa, /Tap X target noncreature artifacts/);
  check('tap: listed and usable with only an artifact land as the target', !!w && w.ok, w && w.why);
  act(s.a, sa, /Tap X target noncreature artifacts/, d => { if (d.kind === 'x') return 1; if (d.what === 'tapMany') { off = d.options.slice(); return [seat]; } });
  check('tap: Seat of the Synod is tapped', seat.tapped, off && off.map(q => q.card.name).join());
  const t = scene(); const sb = putOn(t.a, 'Synod Artificer'); const seat2 = putOn(t.a, 'Seat of the Synod', true); for (let i = 0; i < 3; i++) putOn(t.a, 'Island');
  const r = act(t.a, sb, /Untap X target noncreature artifacts/, d => { if (d.kind === 'x') return 1; if (d.what === 'untapTargets') return [seat2]; });
  check('untap: the artifact land is untapped', r.ok && !seat2.tapped, r.why);
});
T('2 Captivating Vampire: a stolen creature that became a Vampire pays later Vampire tap costs', () => {
  const s = scene(); const cv = putOn(s.a, 'Captivating Vampire'); [1, 2, 3].forEach(() => putOn(s.a, 'Vampire Nighthawk')); const ang = putOn(s.a, 'Serra Angel'); ang.addTypes = ['Vampire'];
  const w = menuWhy(s.a, cv, /Gain control of target creature/);
  check('usable with Captivating Vampire + 3 Nighthawks + a stolen (Vampire) Angel', !!w && w.ok, w && w.why);
  let tapped = null; act(s.a, cv, /Gain control of target creature/, d => { if (d.kind === 'target' && d.what !== 'tapCost') { tapped = ang.tapped; return s.angel; } if (d.what === 'tapCost') return undefined; });
  check('the stolen Angel was tapped as part of the five', tapped === true || ang.tapped, String(tapped));
});
T('3 Aryel: X cannot use up the mana the rest of the cost needs; a failed payment never resolves the effect', () => {
  const s = scene(); const ar = putOn(s.a, 'Aryel, Knight of Windgrace'); const kn = putOn(s.a, 'Knight Exemplar'); putOn(s.a, 'Cryptolith Rite'); const el = putOn(s.b, 'Llanowar Elves'); s.b.battlefield = s.b.battlefield.filter(q => q === el);
  const r = act(s.a, ar, /Destroy target creature with power X or less/, d => { if (d.kind === 'x' || d.what === 'amount') return 1; if (d.kind === 'target' && d.what !== 'tapCost') return el; if (d.what === 'tapCost') return [kn]; });
  check('Llanowar Elves survives (the {B} could not be paid with X = 1)', s.b.battlefield.includes(el), JSON.stringify({ idx: r.idx, ok: r.ok, why: r.why }) + ' kn.tapped=' + kn.tapped);
  const t = scene(); const ar2 = putOn(t.a, 'Aryel, Knight of Windgrace'); const kn2 = putOn(t.a, 'Knight Exemplar'); putOn(t.a, 'Swamp'); const el2 = putOn(t.b, 'Llanowar Elves'); t.b.battlefield = [el2];
  act(t.a, ar2, /Destroy target creature with power X or less/, d => { if (d.kind === 'x' || d.what === 'amount') return 1; if (d.kind === 'target' && d.what !== 'tapCost') return el2; if (d.what === 'tapCost') return [kn2]; });
  check('with a Swamp for the {B}, X = 1 still works', !t.b.battlefield.includes(el2) && kn2.tapped);
});
T('4 Reconnaissance: a shrouded attacker (Lightning Greaves) is not offered and is not withdrawn', () => {
  const a = bare(3), b = bare(4); G.linkMatch(a, b); turnOf(a, b); putOn(a, 'Reconnaissance'); const an = putOn(a, 'Serra Angel', true), gr = putOn(a, 'Lightning Greaves'); gr.attachedTo = an.iid; G.touch && G.touch(a); const el = putOn(a, 'Llanowar Elves', true); putOn(b, 'Serra Angel'); let off = null;
  seated(a, d => { if (d.what === 'recon') { off = d.options.slice(); return [an, el]; } }, () => { G.resolveCombatVs(a, [an, el], []); });
  check('Serra Angel (shroud) is not offered', !!off && !off.includes(an) && off.includes(el), off && off.map(q => q.card.name).join());
  check('and its tapped state is unchanged (it was not withdrawn from combat)', an.tapped && !an.outOfCombat, an.tapped + ' ' + an.outOfCombat);
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
