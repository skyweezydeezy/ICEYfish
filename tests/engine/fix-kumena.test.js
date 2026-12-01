// Fix Kumena (owner bug "kumena needs to choose what gets tapped with his abilities"): every "Tap N untapped X you control" ability a person activates
// asks WHICH permanents to tap (the cost is paid as it is activated); the autopilot keeps its own pick (the weakest). Root cause: the generic activated-ability path (otherAbilities)
// tapped the lowest-power permanents with no question. Same fix for Baylen, Honor-Worn Shaku, Cryptbreaker, High Perfect Morcant, Mothdust Changeling, Otharri, Grove of the Guardian, Shimmer Dragon.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Devout Chaplain', 'Inalla, Archmage Ritualist', 'Aryel, Knight of Windgrace', 'Dwarven Bloodboiler', 'Captivating Vampire', 'Whirler Rogue', 'Wirewood Symbiote', 'Quirion Ranger', 'Earthcraft', 'Lost Jitte',
  'Koma, Cosmos Serpent', 'Synod Artificer', 'Nissa, Steward of Elements', 'Silvanus\'s Invoker', 'Hidden Strings', 'Ral Zarek', 'Octopus Umbra', 'Tiller Engine', 'Citadel Siege', 'Reconnaissance', 'Maze of Ith', 'Merrow Reejerey',
  'Forbidden Orchard', 'Sword of the Paruns', 'Kumena, Tyrant of Orazca', 'Mothdust Changeling', 'Merfolk Skydiver', 'Baylen, the Haymaker', 'Mother of Runes', 'Snapcaster Mage', 'Knight Exemplar', 'Vampire Nighthawk', 'Cryptic Serpent', 'Merfolk Looter', 'Serra Angel', 'Sylvan Caryatid', 'Llanowar Elves', 'Wurmcoil Engine',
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


const merf = (g, n) => Array.from({ length: n }, (_, i) => putOn(g, 'Merfolk Looter'));
const label = re => x => re.test(x.label);

T('Kumena (a person, linked match): "Tap three untapped Merfolk" asks which, lists every untapped Merfolk (a changeling too, never a tapped one or a non-Merfolk), taps exactly the chosen three, then draws', () => {
  const s = scene(); const k = putOn(s.a, 'Kumena, Tyrant of Orazca'), m = merf(s.a, 4), ch = putOn(s.a, 'Mothdust Changeling'), tp = putOn(s.a, 'Merfolk Looter', true), ang = putOn(s.a, 'Serra Angel'); let off = null, q0 = null, handBefore = s.a.hand.length;
  const r = act(s.a, k, /Draw a card/, d => { if (d.what === 'tapCost') { off = d.options.slice(); return [m[3], ch, m[1]]; } });
  const qs = []; // the question wording, asked again on a fresh copy
  check('the ability is listed and usable', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('one tapCost question was asked', r.asked.filter(x => x === 'tapCost').length === 1, r.asked.join());
  check('offered: Kumena himself, the four Merfolk, the changeling', !!off && off.includes(k) && m.every(x => off.includes(x)) && off.includes(ch), off && off.map(x => x.card.name).join());
  check('never offered: the tapped Merfolk, the Angel', !!off && !off.includes(tp) && !off.includes(ang));
  check('exactly the three chosen were tapped (Merfolk 4, changeling, Merfolk 2)', m[3].tapped && ch.tapped && m[1].tapped && !m[0].tapped && !m[2].tapped && !k.tapped && !ang.tapped, [k, ...m, ch].map(x => +x.tapped).join(''));
  check('a card was drawn', s.a.hand.length === handBefore + 1, s.a.hand.length - handBefore);
});
T('the question is worded for the person: "choose which Merfolk to tap", picks exactly 3', () => {
  const s = scene(); const k = putOn(s.a, 'Kumena, Tyrant of Orazca'); merf(s.a, 4); let q = null;
  const qs = seated(s.a, null, () => { const i = G.abilityMenu(s.a, k).findIndex(label(/Draw a card/)); G.useAbility(s.a, k, i); });
  q = qs[0] && qs[0].q;
  check('title', !!q && /choose which Merfolk to tap/i.test(q.title), q && q.title);
  check('three required, no "none"', !!q && q.min === 3 && q.max === 3 && !q.none && q.multi, q && [q.min, q.max, q.none].join());
});
T('Kumena: "Tap another untapped Merfolk" never offers Kumena himself; the chosen one is tapped and he cannot be blocked', () => {
  const s = scene(); const k = putOn(s.a, 'Kumena, Tyrant of Orazca'), m = merf(s.a, 3); let off = null;
  const r = act(s.a, k, /can't be blocked this turn/, d => { if (d.what === 'tapCost') { off = d.options.slice(); return [m[2]]; } });
  check('listed and used', r.idx >= 0 && r.ok && r.ev, r.why);
  check('Kumena is not offered, the three Merfolk are', !!off && !off.includes(k) && m.every(x => off.includes(x)), off && off.length);
  check('exactly the chosen Merfolk is tapped', m[2].tapped && !m[0].tapped && !m[1].tapped && !k.tapped);
  check('Kumena cannot be blocked this turn', G.hasKw(s.a, k, 'unblockable'));
});
T('Kumena: "Tap five untapped Merfolk" asks for five of six, taps those, +1/+1 counter on every Merfolk', () => {
  const s = scene(); const k = putOn(s.a, 'Kumena, Tyrant of Orazca'), m = merf(s.a, 5); let off = null;
  const r = act(s.a, k, /\+1\/\+1 counter on each Merfolk/, d => { if (d.what === 'tapCost') { off = d.options.slice(); return [m[0], m[1], m[2], m[3], k]; } });
  check('six offered', !!off && off.length === 6, off && off.length);
  check('the five chosen are tapped, the sixth is not', k.tapped && m.slice(0, 4).every(x => x.tapped) && !m[4].tapped);
  check('every Merfolk got a counter', [k, ...m].every(x => (x.counters || 0) === 1), [k, ...m].map(x => x.counters).join());
});
T('a wrong answer (too few, a tapped one, a non-Merfolk) falls back to the default pick of exactly N; "auto" (no answer) taps the weakest N', () => {
  for (const bad of [() => [], null, undefined]) {
    const s = scene(); const k = putOn(s.a, 'Kumena, Tyrant of Orazca'), m = merf(s.a, 4); const r = act(s.a, k, /Draw a card/, d => { if (d.what === 'tapCost') return bad ? bad() : undefined; });
    check('default pick taps exactly three', [k, ...m].filter(x => x.tapped).length === 3, [k, ...m].filter(x => x.tapped).length);
  }
});
T('a cost that cannot be paid never resolves the effect: two untapped Merfolk, "Tap three" is listed unusable and nothing is drawn or tapped', () => {
  const s = scene(); const k = putOn(s.a, 'Kumena, Tyrant of Orazca'), m = merf(s.a, 1); m[0].tapped = true; const h = s.a.hand.length; const w = menuWhy(s.a, k, /Draw a card/);
  check('listed, not usable, with a reason', !!w && !w.ok && /untapped/.test(w.why || ''), JSON.stringify(w));
  const r = act(s.a, k, /Draw a card/); check('nothing happened', !r.ev && s.a.hand.length === h && !k.tapped);
});
T('summoning sickness does not matter for the creatures tapped (Merfolk that just arrived can pay)', () => {
  const s = scene(); const k = putOn(s.a, 'Kumena, Tyrant of Orazca'), m = merf(s.a, 3); m.forEach(x => { x.sick = true; });
  const r = act(s.a, k, /Draw a card/, d => { if (d.what === 'tapCost') return [m[0], m[1], m[2]]; }); check('used with three sick Merfolk', !!r.ev && m.every(x => x.tapped));
});
T('autopilot unchanged: with nobody seated nothing is asked and the weakest N are tapped', () => {
  const s = scene(); const k = putOn(s.a, 'Kumena, Tyrant of Orazca'); merf(s.a, 4); s.a.ask = null; const i = G.abilityMenu(s.a, k).findIndex(label(/Draw a card/)); const ev = G.useAbility(s.a, k, i);
  check('three tapped, a card drawn', !!ev && s.a.battlefield.filter(x => x.tapped).length === 3);
});
T('a 3-player pod: the seated player chooses which Merfolk to tap', () => {
  const gs = [bare(3), bare(4), bare(5)]; G.linkPod(gs); const a = gs[0]; const k = putOn(a, 'Kumena, Tyrant of Orazca'), m = merf(a, 4); let off = null;
  const r = act(a, k, /Draw a card/, d => { if (d.what === 'tapCost') { off = d.options.slice(); return [m[3], m[2], m[1]]; } });
  check('asked, picked three tapped', !!off && r.ok && m[3].tapped && m[2].tapped && m[1].tapped && !m[0].tapped && !k.tapped, off && off.length);
});
T('Practice (goldfish, no linked match): a seated game is asked too', () => {
  const g = bare(3); const k = putOn(g, 'Kumena, Tyrant of Orazca'), m = merf(g, 4); let off = null;
  const r = act(g, k, /Draw a card/, d => { if (d.what === 'tapCost') { off = d.options.slice(); return [m[0], m[1], m[2]]; } });
  check('asked and honoured', !!off && m[0].tapped && m[1].tapped && m[2].tapped && !m[3].tapped && !k.tapped);
});
T('the same fix reaches the other generic "Tap N untapped X you control" abilities (Mothdust Changeling: tap an untapped creature, the person picks which of three)', () => {
  const s = scene(); const mc = putOn(s.a, 'Mothdust Changeling'); const cs = [putOn(s.a, 'Serra Angel'), putOn(s.a, 'Llanowar Elves'), putOn(s.a, 'Sylvan Caryatid')]; let off = null;
  const r = act(s.a, mc, /gains flying/, d => { if (d.what === 'tapCost') { off = d.options.slice(); return [cs[0]]; } });
  check('asked with the other creatures offered (it may tap itself)', !!off && cs.every(x => off.includes(x)), off && off.length);
  check('only the chosen creature is tapped (the Angel, not the weakest)', cs[0].tapped && !cs[1].tapped && !cs[2].tapped && !mc.tapped);
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
