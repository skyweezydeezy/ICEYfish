// Teach ct47 (tap/untap queue, batch 2): the triggers, Saga chapters, loyalty abilities and activated abilities that tap or untap a target (Hammers of Moradin, Juvenile Mist Dragon,
// Oceanus Dragon, Merchant Raiders, Time of Ice, Lossarnach Captain, Court Street Denizen, Niblis of Frost, Junk Winder, Sharktocrab, Elder Deep-Fiend, Elite Scaleguard, Captain America's Shield,
// Conformer Shuriken, Karazikar, Fear of Sleep Paralysis, Kiora Bests the Sea God, Origin of Iron Man, Tamiyo, Tyvar, Kiora, Patriar's Seal, Manifold Key, Sonic Screwdriver, Magewright's Stone,
// Saryth, Deserted Temple, Aphetto Alchemist, Wirewood Lodge, Arbor Elf, Seeker of Skybreak, Rishadan Port, Ring of the Lucii, Solstice Zealot, Bespoke Battlewagon, Verity Circle, Thassa)
// and the Stasis fix: a skipped untap step does not use up a stun counter, a hold or Vorinclex's hold.
// Before: those lines read 'ok' / 'neutral' but nothing was built (the audit, tools/engine/tap-audit.js); now: fx tapMany / untapTargets (sim.js), taps through tapEvent, costs (life, energy) paid at activation.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
const idx = JSON.parse(fs.readFileSync(path.join(DS, 'index.json'), 'utf8')), store = {};
idx.sets.forEach(s => { store[s.code] = JSON.parse(fs.readFileSync(path.join(DS, (/^(con|prn|aux|nul|com\d|lpt\d)$/i.test(s.code) ? s.code + '_' : s.code) + '.json'), 'utf8')); });
const find = n => { for (const f of Object.values(store)) { const c = f.cards.find(x => x.name === n && !x.ref); if (c) return Object.assign({}, c, { qty: 1 }); } throw new Error('not in the database: ' + n); };
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const NAMES = ['Stasis', 'Merchant Raiders', 'Hammers of Moradin', 'Juvenile Mist Dragon', 'Oceanus Dragon', 'Time of Ice', 'Lossarnach Captain', 'Court Street Denizen', 'Niblis of Frost', 'Junk Winder', 'Sharktocrab', 'Elder Deep-Fiend',
  'Elite Scaleguard', 'Captain America\'s Shield', 'Conformer Shuriken', 'Karazikar, the Eye Tyrant', 'Fear of Sleep Paralysis', 'Kiora Bests the Sea God', 'Origin of Iron Man', 'Tamiyo, Field Researcher', 'Tyvar, Jubilant Brawler',
  'Kiora, Behemoth Beckoner', 'Patriar\'s Seal', 'Manifold Key', 'Sonic Screwdriver', 'Magewright\'s Stone', 'Saryth, the Viper\'s Fang', 'Deserted Temple', 'Aphetto Alchemist', 'Wirewood Lodge', 'Arbor Elf', 'Seeker of Skybreak',
  'Rishadan Port', 'Ring of the Lucii', 'Solstice Zealot', 'Bespoke Battlewagon', 'Verity Circle', 'Thassa, Deep-Dwelling', 'Serra Angel', 'Sylvan Caryatid', 'Wurmcoil Engine', 'Sol Ring', 'Llanowar Elves', 'Mountain', 'Island', 'Forest', 'Plains'];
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
const trig = (n, kind) => by(n).a.triggers.find(t => t.kinds.includes(kind));
const run = (g, fx, src, ev, subj) => G.applyEffects(g, fx, src, ev, subj || null);
// a match: a has the cards; b has an untapped Serra Angel, a Llanowar Elves, a hexproof Sylvan Caryatid and a Forest
const scene = () => {
  const a = bare(3), b = bare(4); G.linkMatch(a, b); [a, b].forEach(x => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); });
  const angel = putOn(b, 'Serra Angel'), bears = putOn(b, 'Llanowar Elves'), scout = putOn(b, 'Sylvan Caryatid'), forest = putOn(b, 'Forest');
  return { a, b, angel, bears, scout, forest };
};
const untapNext = (b, n) => { b.turn++; for (let i = 0; i < (n || 1); i++) G.untapStep(b, []); };
// use an ability of a permanent by its label (a person); `pick` answers the target question
const act = (g, perm, re, answer) => {
  const r = { idx: -1, ok: null, why: null, ev: null, asked: [] };
  seated(g, d => { r.asked.push(d.what || d.kind); return answer ? answer(d) : undefined; }, () => {
    const m = G.abilityMenu(g, perm); r.idx = m.findIndex(x => re.test(x.label)); if (r.idx >= 0) { r.ok = m[r.idx].ok !== false; r.why = m[r.idx].why; if (r.ok) r.ev = G.useAbility(g, perm, r.idx); }
  });
  return r;
};

// ---- the open bug: a skipped untap step (Stasis) must not consume a stun counter, a hold or Vorinclex's hold ----
T('Stasis: a skipped untap step does not use up a stun counter, "next untap step" or the Vorinclex hold; the step that runs does', () => {
  const s = scene(); const st = putOn(s.a, 'Stasis');
  s.angel.tapped = true; s.angel.stun = 1; s.bears.tapped = true; s.bears.holdNext = true; s.scout.tapped = true; s.scout.vorSkip = true; s.b.noLandUntap = true;
  untapNext(s.b);
  check('with Stasis: the stun counter is still there', s.angel.stun === 1, s.angel.stun);
  check('with Stasis: "doesn\'t untap during its next untap step" is still pending', s.bears.holdNext === true);
  check('with Stasis: the Vorinclex hold is still pending', s.scout.vorSkip === true);
  check('with Stasis: nothing untapped', s.angel.tapped && s.bears.tapped && s.scout.tapped);
  s.a.battlefield.splice(s.a.battlefield.indexOf(st), 1); G.touch && G.touch(s.a);
  s.b.noLandUntap = false; untapNext(s.b);
  check('without Stasis: the counter is removed instead of untapping', s.angel.stun === 0 && s.angel.tapped, s.angel.stun + '/' + s.angel.tapped);
  check('without Stasis: the hold is used up, it stays tapped this step', s.bears.holdNext === false && s.bears.tapped);
  check('without Stasis: the Vorinclex hold is used up, it stays tapped this step', !s.scout.vorSkip && s.scout.tapped);
  untapNext(s.b);
  check('the step after that they all untap', !s.angel.tapped && !s.bears.tapped && !s.scout.tapped);
});

// ---- coverage: the lines read ok / neutral and were built ----
T('every tap / untap line of the batch is built (a trigger, ability or chapter with effects)', () => {
  const fxOf = n => { const a = by(n).a; return JSON.stringify([a.triggers, a.activated, a.pwAbilities, a.saga && a.saga.chapters]); };
  const need = { 'Merchant Raiders': 'tapMany', 'Hammers of Moradin': 'tapMany', 'Juvenile Mist Dragon': 'tapMany', 'Oceanus Dragon': 'tapMany', 'Time of Ice': 'tapMany', 'Lossarnach Captain': 'tapMany', 'Court Street Denizen': 'tapMany',
    'Niblis of Frost': 'tapMany', 'Junk Winder': 'tapMany', 'Sharktocrab': 'tapMany', 'Elder Deep-Fiend': 'tapMany', 'Elite Scaleguard': 'tapMany', 'Captain America\'s Shield': 'tapMany', 'Conformer Shuriken': 'tapMany',
    'Karazikar, the Eye Tyrant': 'tapMany', 'Fear of Sleep Paralysis': 'tapMany', 'Kiora Bests the Sea God': 'tapMany', 'Origin of Iron Man': 'tapMany', 'Tamiyo, Field Researcher': 'tapMany', 'Tyvar, Jubilant Brawler': 'untapTargets',
    'Kiora, Behemoth Beckoner': 'untapTargets', 'Patriar\'s Seal': 'untapTargets', 'Manifold Key': 'untapTargets', 'Sonic Screwdriver': 'untapTargets', 'Magewright\'s Stone': 'untapTargets', 'Saryth, the Viper\'s Fang': 'untapTargets',
    'Deserted Temple': 'untapTargets', 'Aphetto Alchemist': 'untapTargets', 'Wirewood Lodge': 'untapTargets', 'Arbor Elf': 'untapTargets', 'Seeker of Skybreak': 'untapTargets', 'Rishadan Port': 'tapMany', 'Ring of the Lucii': 'tapMany',
    'Solstice Zealot': 'tapMany', 'Bespoke Battlewagon': 'tapMany', 'Verity Circle': 'tapMany', 'Thassa, Deep-Dwelling': 'tapMany' };
  for (const [n, t] of Object.entries(need)) check(n + ': built (' + t + ')', fxOf(n).includes('"type":"' + t + '"'));
  for (const n of Object.keys(need)) { const rows = by(n).a.coverage.filter(r => /\b(?:un)?tap/i.test(r.text) && !/^\{t\}: add/i.test(r.text)); check(n + ': its tap lines are ok or neutral, none ignored/partial', rows.every(r => r.status === 'ok' || r.status === 'neutral'), rows.map(r => r.status).join()); }
});

// ---- triggers ----
T('Hammers of Moradin (a person): for each opponent, up to one target creature they control; hexproof is not offered; the pick is tapped; the log says so', () => {
  const { a, b, angel, bears, scout } = scene(); const h = putOn(a, 'Hammers of Moradin'); let off = null; const ev = [];
  seated(a, d => { if (d.what === 'tapMany') { off = d.options.slice(); return [bears]; } }, () => { run(a, trig('Hammers of Moradin', 'attack').fx, h, ev); });
  check('offered: Angel and Elves only', off && off.includes(angel) && off.includes(bears) && !off.includes(scout) && off.every(q => b.battlefield.includes(q)), off && off.map(q => q.card.name).join());
  check('Llanowar Elves is tapped, Serra Angel is not', bears.tapped && !angel.tapped);
  check('log', texts(ev).some(t => t === 'Hammers of Moradin: tapped Llanowar Elves'), texts(ev).join(' | '));
  const x = scene(); run(x.a, trig('Hammers of Moradin', 'attack').fx, putOn(x.a, 'Hammers of Moradin'), []);
  check('the autopilot taps their best creature (Serra Angel)', x.angel.tapped && !x.bears.tapped && !x.scout.tapped);
  const y = scene(); seated(y.a, null, () => { run(y.a, trig('Hammers of Moradin', 'attack').fx, putOn(y.a, 'Hammers of Moradin'), []); });
  check('a person taking every default = the autopilot', y.angel.tapped === x.angel.tapped && y.bears.tapped === x.bears.tapped && y.scout.tapped === x.scout.tapped);
  const z = bare(5); run(z, trig('Hammers of Moradin', 'attack').fx, putOn(z, 'Hammers of Moradin'), []);
  check('a goldfish: nothing of its own is tapped', !z.battlefield.some(q => q.tapped));
});
T('Juvenile Mist Dragon: taps up to one creature of each opponent, which does not untap during its controller\'s next untap step', () => {
  const { a, b, angel } = scene(); const d = putOn(a, 'Juvenile Mist Dragon'); run(a, trig('Juvenile Mist Dragon', 'etb').fx, d, []);
  check('Serra Angel tapped with a hold', angel.tapped && angel.holdNext === true);
  untapNext(b); check('first untap step: still tapped', angel.tapped);
  untapNext(b); check('the next one: untaps', !angel.tapped);
});
T('Oceanus Dragon: taps a creature an opponent controls and goads it', () => {
  const { a, angel } = scene(); const ev = []; putOn(a, 'Oceanus Dragon', false, ev);
  check('Serra Angel tapped and goaded', angel.tapped && angel.goaded != null, angel.goaded);
  check('log', texts(ev).some(t => t === 'Oceanus Dragon: tapped Serra Angel, goaded'), texts(ev).join(' | '));
});
T('Merchant Raiders: itself or another Pirate entering; the tapped creature stays tapped for as long as you control it', () => {
  const { a, b, angel } = scene(); const ts = by('Merchant Raiders').a.triggers;
  check('two triggers: itself (etb) and another Pirate (permEtb, filter pirate)', ts.some(t => t.kinds.includes('etb')) && ts.some(t => t.kinds.includes('permEtb') && t.filter === 'pirate' && t.other), JSON.stringify(ts.map(t => [t.kinds, t.filter])));
  const ev = []; const mr = putOn(a, 'Merchant Raiders', false, ev);
  check('entering: Serra Angel tapped and held by Merchant Raiders', angel.tapped && angel.holdBy && angel.holdBy.src === mr, texts(ev).join(' | '));
  untapNext(b, 2); check('it stays tapped through their untap steps', angel.tapped);
  a.battlefield.splice(a.battlefield.indexOf(mr), 1); untapNext(b); check('once the Raiders are gone it untaps', !angel.tapped);
});
T('Time of Ice: I taps a creature that stays tapped for as long as you control the Saga', () => {
  const { a, b, angel } = scene(); const ev = []; const sg = G.enterWithTriggers(a, inst(a, 'Time of Ice'), {}, ev);
  check('I: Serra Angel tapped and held by the Saga', angel.tapped && angel.holdBy && angel.holdBy.src === sg, texts(ev).join(' | '));
  untapNext(b, 2); check('still tapped two untap steps later', angel.tapped);
  a.battlefield.splice(a.battlefield.indexOf(sg), 1); untapNext(b); check('the Saga is gone: it untaps', !angel.tapped);
});
T('Origin of Iron Man I: up to one creature, held while the Saga remains', () => {
  const { a, b, angel } = scene(); const sg = G.enterWithTriggers(a, inst(a, 'Origin of Iron Man'), {}, []);
  check('tapped and held', angel.tapped && angel.holdBy && angel.holdBy.src === sg);
});
T('Lossarnach Captain / Court Street Denizen: tap target creature an opponent controls (a person picks; hexproof not offered)', () => {
  for (const [n, kind] of [['Lossarnach Captain', 'etb'], ['Court Street Denizen', 'permEtb']]) {
    const { a, angel, bears, scout } = scene(); let off = null;
    seated(a, d => { if (d.what === 'tapMany') { off = d.options.slice(); return [bears]; } }, () => { run(a, trig(n, kind).fx, putOn(a, n), []); });
    check(n + ': offered Angel and Elves, not the hexproof creature', off && off.includes(angel) && off.includes(bears) && !off.includes(scout));
    check(n + ': the pick is tapped', bears.tapped && !angel.tapped);
  }
  check('Lossarnach Captain also triggers for another Human', by('Lossarnach Captain').a.triggers.some(t => t.kinds.includes('permEtb') && t.filter === 'human'));
  check('Court Street Denizen: another white creature', by('Court Street Denizen').a.triggers.some(t => t.kinds.includes('permEtb') && /white/.test(t.filter) && t.other));
});
T('Niblis of Frost / Sharktocrab / Junk Winder: tap and hold for their controller\'s next untap step', () => {
  for (const [n, kind, what] of [['Niblis of Frost', 'cast', 'creature'], ['Sharktocrab', 'countersPut', 'creature'], ['Junk Winder', 'tokenEnter', 'nonland']]) {
    const { a, b, angel, forest } = scene(); run(a, trig(n, kind).fx, putOn(a, n), []);
    check(n + ': tapped and held', (angel.tapped && angel.holdNext === true) || (what === 'nonland' && b.battlefield.some(q => q.tapped && q.holdNext && !q.asLand)), b.battlefield.map(q => q.card.name + ':' + q.tapped).join());
    check(n + ': the Forest (a land) is not touched' , n !== 'Junk Winder' || !forest.tapped);
    const t = b.battlefield.find(q => q.tapped); untapNext(b); check(n + ': stays tapped through the next step', t && t.tapped); untapNext(b); check(n + ': untaps after', t && !t.tapped);
  }
  check('Niblis of Frost: instant or sorcery', /instant or sorcery/.test(trig('Niblis of Frost', 'cast').filter), trig('Niblis of Frost', 'cast').filter);
  check('Sharktocrab: only its own counters', trig('Sharktocrab', 'countersPut').selfOnly === true);
});
T('Elder Deep-Fiend: when you cast it, tap up to four target permanents (a person chooses up to four, the autopilot the ones worth it)', () => {
  const { a, b, angel, bears, scout, forest } = scene(); let off = null;
  const t = trig('Elder Deep-Fiend', 'selfcast');
  check('built as a cast trigger with tapMany n4', t && t.fx[0].type === 'tapMany' && t.fx[0].n === 4 && t.fx[0].upTo === true);
  seated(a, d => { if (d.what === 'tapMany') { off = d.options.slice(); return [bears, forest]; } }, () => { run(a, t.fx, null, []); });
  check('a person: offered permanents, picked two', off && off.includes(angel) && !off.includes(scout), off && off.length);
  check('the two picks are tapped, the others not', bears.tapped && forest.tapped && !angel.tapped);
  const x = scene(); run(x.a, t.fx, null, []);
  check('the autopilot taps the creatures worth tapping, never its own', x.angel.tapped && !x.a.battlefield.some(q => q.tapped));
});
T('Elite Scaleguard: only a creature with a +1/+1 counter attacking triggers it (counterAtk); taps a creature the defending player controls', () => {
  const t = trig('Elite Scaleguard', 'attackAny'); check('attackAny with counterAtk', t && t.counterAtk === true && t.fx[0].defending === true, JSON.stringify(t));
  const { a, angel } = scene(); run(a, t.fx, putOn(a, 'Elite Scaleguard'), []); check('Serra Angel tapped', angel.tapped);
});
T('Captain America\'s Shield / Conformer Shuriken: tap a defending creature; Shuriken gives +1/+1 counters equal to the power difference', () => {
  const s = scene(); run(s.a, trig('Captain America\'s Shield', 'equippedAttack').fx, putOn(s.a, 'Captain America\'s Shield'), []);
  check('Shield: Serra Angel tapped', s.angel.tapped);
  const w = scene(); const sh = putOn(w.a, 'Conformer Shuriken'), wc = putOn(w.a, 'Llanowar Elves'); const ev = []; const p0 = G.powerOf ? G.powerOf(w.a, wc) : 1;
  run(w.a, trig('Conformer Shuriken', 'equippedAttack').fx, sh, ev, wc);
  check('Shuriken: Serra Angel (4 power) tapped; the 1/1 carrier got 3 counters', w.angel.tapped && wc.counters === 3, wc.counters);
  check('log names the tap', texts(ev).some(t => /^Conformer Shuriken: tapped Serra Angel/.test(t)), texts(ev).join(' | '));
});
T('Karazikar: tap target creature that player controls and goad it, once when you attack', () => {
  const t = trig('Karazikar, the Eye Tyrant', 'attackAny'); check('attackAny, once', t && t.once === true && t.fx[0].goad === true);
  const { a, angel } = scene(); run(a, t.fx, putOn(a, 'Karazikar, the Eye Tyrant'), []); check('Serra Angel tapped and goaded', angel.tapped && angel.goaded != null);
});
T('Fear of Sleep Paralysis: itself or another enchantment you control enters: tap up to one creature with a stun counter; their stun counters are never removed', () => {
  const ts = by('Fear of Sleep Paralysis').a.triggers;
  check('etb and permEtb (enchantment)', ts.some(t => t.kinds.includes('etb')) && ts.some(t => t.kinds.includes('permEtb') && t.filter === 'enchantment'));
  const { a, b, angel } = scene(); const ev = []; const f = putOn(a, 'Fear of Sleep Paralysis', false, ev);
  check('entering: Serra Angel tapped with a stun counter', angel.tapped && angel.stun === 1, texts(ev).join(' | '));
  untapNext(b, 3); check('with Fear on the battlefield the stun counter stays and so does the creature', angel.tapped && angel.stun === 1, angel.stun + '/' + angel.tapped);
  a.battlefield.splice(a.battlefield.indexOf(f), 1); untapNext(b); check('without Fear the counter is removed at the next step', angel.stun === 0 && angel.tapped); untapNext(b); check('then it untaps', !angel.tapped);
});
T('Kiora Bests the Sea God II: taps all nonland permanents of the target opponent, they do not untap during their next untap step (lands are left alone)', () => {
  const { a, b, angel, bears, scout, forest } = scene(); const sg = G.enterWithTriggers(a, inst(a, 'Kiora Bests the Sea God'), {}, []); const ev = []; sg.lore = 1; G.sagaAdvance(a, sg, ev);
  check('creatures tapped (even the hexproof one: the target is the opponent)', angel.tapped && bears.tapped && scout.tapped && !forest.tapped, [angel, bears, scout, forest].map(q => q.tapped).join());
  untapNext(b); check('stay tapped through the next untap step', angel.tapped && bears.tapped && scout.tapped);
  untapNext(b); check('then untap', !angel.tapped && !bears.tapped && !scout.tapped);
});
T('Tamiyo -2 / Tyvar +1 / Kiora -1: loyalty abilities are built', () => {
  const t = by('Tamiyo, Field Researcher').a.pwAbilities.find(x => x.fx.some(f => f.type === 'tapMany'));
  check('Tamiyo -2: up to two nonland permanents, held', t && t.fx[0].n === 2 && t.fx[0].upTo && t.fx[0].what === 'nonland' && t.fx[0].hold === 'next', JSON.stringify(t && t.fx));
  const s = scene(); const sol = putOn(s.a, 'Sol Ring', true); const ky = by('Kiora, Behemoth Beckoner').a.pwAbilities.find(x => x.fx.some(f => f.type === 'untapTargets'));
  seated(s.a, d => d.what === 'untapTargets' ? [sol] : undefined, () => { run(s.a, ky.fx, null, []); }); check('Kiora -1: untapped Sol Ring (a person chose it)', !sol.tapped);
  const ty = by('Tyvar, Jubilant Brawler').a.pwAbilities.find(x => x.fx.some(f => f.type === 'untapTargets'));
  const tp = scene(); const el = putOn(tp.a, 'Llanowar Elves', true); run(tp.a, ty.fx, null, []); check('Tyvar +1 (the autopilot): untaps the tapped creature', !el.tapped);
  const tq = scene(); const el2 = putOn(tq.a, 'Llanowar Elves', true); seated(tq.a, d => d.what === 'untapTargets' ? [] : undefined, () => { run(tq.a, ty.fx, null, []); }); check('Tyvar +1 (a person): "up to one", choosing none is allowed', el2.tapped);
});

// ---- activated abilities ----
T('untap abilities: Patriar\'s Seal (legendary creature you control), Manifold Key / Sonic Screwdriver (another artifact), Saryth (another creature or land you control)', () => {
  const s = scene(); const seal = putOn(s.a, 'Patriar\'s Seal'), sarg = putOn(s.a, 'Saryth, the Viper\'s Fang', true), ely = putOn(s.a, 'Llanowar Elves', true), lg = putOn(s.a, 'Karazikar, the Eye Tyrant', true); putOn(s.a, 'Plains'); putOn(s.a, 'Plains');
  let off = null; const r = act(s.a, seal, /Untap target legendary creature/, d => { if (d.what === 'untapTargets') { off = d.options.slice(); return [lg]; } });
  check('Patriar\'s Seal is listed', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
  check('only legendary creatures you control are offered', off && off.includes(lg) && off.includes(sarg) && !off.includes(ely) && off.every(q => s.a.battlefield.includes(q)), off && off.map(q => q.card.name).join());
  check('Karazikar untapped, Patriar\'s Seal tapped as the cost', !lg.tapped && seal.tapped);
  const k = scene(); const key = putOn(k.a, 'Manifold Key'), sol = putOn(k.a, 'Sol Ring', true); putOn(k.a, 'Wurmcoil Engine', true); putOn(k.a, 'Island'); putOn(k.a, 'Island'); let off2 = null;
  const r2 = act(k.a, key, /Untap another target artifact/, d => { if (d.what === 'untapTargets') { off2 = d.options.slice(); return [sol]; } });
  check('Manifold Key: another target artifact (not itself)', r2.ok && off2 && off2.includes(sol) && !off2.includes(key), off2 && off2.map(q => q.card.name).join());
  const sy = scene(); const sa = putOn(sy.a, 'Saryth, the Viper\'s Fang'), pl = putOn(sy.a, 'Plains', true), el3 = putOn(sy.a, 'Llanowar Elves', true); putOn(sy.a, 'Island'); putOn(sy.a, 'Island'); let off3 = null;
  const r3 = act(sy.a, sa, /Untap another target creature or land you control/, d => { if (d.what === 'untapTargets') { off3 = d.options.slice(); return [pl]; } });
  check('Saryth: your creatures and lands only, not itself, not theirs', r3.ok && off3 && off3.includes(pl) && off3.includes(el3) && !off3.includes(sa) && off3.every(q => sy.a.battlefield.includes(q)), off3 && off3.map(q => q.card.name).join());
  check('Saryth untapped the Plains', !pl.tapped);
});
T('Magewright\'s Stone / Aphetto Alchemist / Seeker of Skybreak / Deserted Temple / Arbor Elf / Wirewood Lodge: the kind of target is respected', () => {
  const cases = [['Magewright\'s Stone', /Untap target creature that has an activated ability/, p => p.card.name === 'Llanowar Elves', p => p.card.name === 'Serra Angel'],
    ['Aphetto Alchemist', /Untap target artifact or creature/, p => p.card.name === 'Sol Ring', p => p.card.name === 'Forest'],
    ['Seeker of Skybreak', /Untap target creature/, p => p.card.name === 'Llanowar Elves', p => p.card.name === 'Forest'],
    ['Deserted Temple', /Untap target land/, p => p.card.name === 'Forest', p => p.card.name === 'Llanowar Elves'],
    ['Arbor Elf', /Untap target Forest/, p => p.card.name === 'Forest', p => p.card.name === 'Plains'],
    ['Wirewood Lodge', /Untap target Elf/, p => p.card.name === 'Llanowar Elves', p => p.card.name === 'Serra Angel']];
  for (const [n, re, should, shouldNot] of cases) {
    const s = scene(); const src = putOn(s.a, n); for (let i = 0; i < 3; i++) putOn(s.a, 'Forest'); putOn(s.a, 'Plains'); const el = putOn(s.a, 'Llanowar Elves', true), sr = putOn(s.a, 'Serra Angel', true), so = putOn(s.a, 'Sol Ring', true); let off = null;
    s.a.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = false; });
    const r = act(s.a, src, re, d => { if (d.what === 'untapTargets') { off = d.options.slice(); return [off[0]]; } });
    check(n + ': listed and usable', r.idx >= 0 && r.ok, r.idx + ' ' + r.why);
    check(n + ': offered what it names, nothing else', off && off.some(should) && !off.some(shouldNot), off && off.map(q => q.card.name).join());
  }
});
T('Rishadan Port: {1},{T}: tap target land (their Forest); the autopilot\'s own Port routine is unchanged (portTap)', () => {
  const s = scene(); const pt = putOn(s.a, 'Rishadan Port'); putOn(s.a, 'Island'); let off = null; const ev = [];
  const r = act(s.a, pt, /Tap target land/, d => { if (d.what === 'tapMany') { off = d.options.slice(); return [s.forest]; } });
  check('listed, usable, only lands offered', r.ok && off && off.every(q => q.asLand) && off.includes(s.forest), off && off.map(q => q.card.name).join());
  check('their Forest is tapped, the Port is tapped (cost), the log says so', s.forest.tapped && pt.tapped && texts(r.ev || []).some(t => /Rishadan Port: tapped Forest/.test(t)), texts(r.ev || []).join(' | '));
  check('the autopilot flag is still there', !!by('Rishadan Port').a.portTap);
});
T('Ring of the Lucii / Solstice Zealot / Bespoke Battlewagon: life and energy are paid when the ability is activated (before the target is chosen), and the ability needs them', () => {
  const s = scene(); const ring = putOn(s.a, 'Ring of the Lucii'); putOn(s.a, 'Island'); putOn(s.a, 'Island'); const life0 = s.a.life; let lifeAtPick = null, off = null;
  const r = act(s.a, ring, /Tap target nonland permanent/, d => { if (d.what === 'tapMany') { lifeAtPick = s.a.life; off = d.options.slice(); return [s.angel]; } });
  check('Ring: usable', r.ok, r.why);
  check('Ring: 1 life was already paid when the target was chosen', lifeAtPick === life0 - 1 && s.a.life === life0 - 1, lifeAtPick + '/' + s.a.life + ' from ' + life0);
  check('Ring: nonland permanents only (the Forest is not offered)', off && !off.some(q => q.asLand) && off.includes(s.angel));
  check('Ring: Serra Angel tapped, the log says the life was paid', s.angel.tapped && texts(r.ev || []).some(t => /Ring of the Lucii: paid 1 life as the cost/.test(t)), texts(r.ev || []).join(' | '));
  for (const [n, e] of [['Solstice Zealot', 1], ['Bespoke Battlewagon', 2]]) {
    const x = scene(); const z = putOn(x.a, n); x.a.energy = e - 1; const r0 = act(x.a, z, /Tap target creature/, null);
    check(n + ': not usable without ' + e + ' energy', r0.idx >= 0 && r0.ok === false, r0.ok + ' ' + r0.why);
    x.a.energy = e + 1; const r1 = act(x.a, z, /Tap target creature/, d => d.what === 'tapMany' ? [x.angel] : undefined);
    check(n + ': with energy it taps the creature and pays ' + e, r1.ok && x.angel.tapped && x.a.energy === 1, x.a.energy);
  }
});
T('Verity Circle: tap target creature without flying; Thassa: another target creature', () => {
  const s = scene(); putOn(s.b, 'Llanowar Elves'); const vc = putOn(s.a, 'Verity Circle'); for (let i = 0; i < 5; i++) putOn(s.a, 'Island'); let off = null;
  const r = act(s.a, vc, /Tap target creature without flying/, d => { if (d.what === 'tapMany') { off = d.options.slice(); return [s.bears]; } });
  check('Serra Angel (flying) is not offered, Elves are', r.ok && off && off.includes(s.bears) && !off.includes(s.angel), off && off.map(q => q.card.name).join());
  check('Llanowar Elves tapped', s.bears.tapped);
  const t = scene(); const th = putOn(t.a, 'Thassa, Deep-Dwelling'); for (let i = 0; i < 4; i++) putOn(t.a, 'Island'); putOn(t.a, 'Island'); let off2 = null;
  const r2 = act(t.a, th, /Tap another target creature/, d => { if (d.what === 'tapMany') { off2 = d.options.slice(); return [t.angel]; } });
  check('Thassa: another creature, never itself', r2.ok && off2 && !off2.includes(th) && off2.includes(t.angel), off2 && off2.map(q => q.card.name).join());
  check('Serra Angel tapped', t.angel.tapped);
});
T('a tapped permanent is not tapped twice by a tap ability (no second tap event)', () => {
  const s = scene(); s.angel.tapped = true; const t = by('Hammers of Moradin').a.triggers.find(x => x.kinds.includes('attack')); const ev = [];
  seated(s.a, d => d.what === 'tapMany' ? [s.angel] : undefined, () => { run(s.a, t.fx, putOn(s.a, 'Hammers of Moradin'), ev); });
  check('the log says it was already tapped', texts(ev).some(x => /Serra Angel was already tapped/.test(x)), texts(ev).join(' | '));
});
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
