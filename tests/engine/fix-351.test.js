// FIX-351 (Codex finding on PR #351): the enters-trigger counters (Mystic Snake, Spellstutter Sprite; Aven Interrupter's exile) must act however the
// creature enters while a spell waits on the stack, not only when it is the counterspell tryCounter0 casts. Oracle:
//   Mystic Snake: "When this creature enters, counter target spell."  Spellstutter Sprite: "... counter target spell with mana value X or less, where X is
//   the number of Faeries you control."  Aven Interrupter: "When this creature enters, exile target spell. It becomes plotted."
//   Ephemerate: "Exile target creature you control, then return it to the battlefield under its owner's control." (the creature enters again: its trigger fires)
// Bug: a Snake blinked with Ephemerate in response to Wrath of God logged "Mystic Snake: counters Wrath of God" and Wrath still resolved.
// Checks: the blinked Snake / Sprite really counters; Aven exiles and plots; Torpor Orb still stops it; a spell that can't be countered is untouched; no
// pending spell (own main phase, Reanimate) = nothing countered, nothing claimed. Modes: Practice | Goldfish | Duel auto | Duel seated | Pod | Remote.
// Run: node tests/run.js fix-351
const X = require('./ct51-lib.js')(['Mystic Snake', 'Spellstutter Sprite', 'Aven Interrupter', 'Ephemerate', 'Wrath of God', 'Supreme Verdict', 'Torpor Orb', 'Faerie Seer', 'Reanimate', 'Serra Angel']);
const { G, D, check, putOn, lands, T, duel, cast, inst } = X;
const isOn = (g, n) => g.battlefield.some(p => p.card.name === n);
const said = (ev, re) => ev.some(e => re.test(e.text || ''));
const scene = () => { const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 6, 'Plains'); lands(s.b, 2, 'Plains'); return s; };
// the responder (seated) blinks its creature `who` with Ephemerate in response to `spell`
function blink(s, who, spell, seat) {
  const p = seat || s.b, cr = putOn(p, who), ang = putOn(p, 'Serra Angel'), e = inst(p, 'Ephemerate'); p.hand.push(e); let asked = false, r = null;
  X.seated(p, d => {
    if (d.kind === 'counter' && !asked) { asked = true; return d.options.find(o => o.c === e) || null; }
    if (d.kind === 'counter') return null;
    if (d.kind === 'target' && (d.options || []).includes(cr)) return cr;
    return undefined;
  }, () => { r = cast(s.a, spell, true); });
  return { cr, ang, ev: r.ev, asked };
}

// ---------------- Duel seated (where the bug lives: a person answers with a blink)
T('Duel seated: Mystic Snake blinked with Ephemerate in response to Wrath of God counters it (graveyard); Snake and Angel live', () => {
  const s = scene(); const r = blink(s, 'Mystic Snake', 'Wrath of God');
  check('Wrath of God countered: in its owner\'s graveyard, the board survives', X.inGy(s.a, 'Wrath of God') && s.b.battlefield.includes(r.ang) && isOn(s.b, 'Mystic Snake'), X.names(s.b) + ' / ' + r.ev.map(e => e.text).join('|'));
  check('the log says the Snake counters it, and does not say creatures were destroyed', said(r.ev, /Mystic Snake: counters Wrath of God/) && !said(r.ev, /loses \d+ creature|Destroyed [1-9]/), r.ev.map(e => e.text).join('|'));
});
T('Duel seated: Spellstutter Sprite blinked with four Faeries counters Wrath (mv 4); with none it does not and the log claims nothing', () => {
  for (const n of [3, 0]) {
    const s = scene(); for (let i = 0; i < n; i++) putOn(s.b, 'Faerie Seer'); const r = blink(s, 'Spellstutter Sprite', 'Wrath of God');
    if (n) check('3 Seers + Sprite (X 4): Wrath countered, the Angel lives', X.inGy(s.a, 'Wrath of God') && s.b.battlefield.includes(r.ang) && said(r.ev, /counters Wrath of God/), X.names(s.b));
    else check('X 1: Wrath resolves, no counter claimed', !s.b.battlefield.includes(r.ang) && !said(r.ev, /counters Wrath of God/), r.ev.map(e => e.text).join('|'));
  }
});
T('Duel seated: Aven Interrupter blinked exiles Wrath and plots it (not the graveyard)', () => {
  const s = scene(); const r = blink(s, 'Aven Interrupter', 'Wrath of God');
  const w = s.a.exile.find(i => i.card.name === 'Wrath of God');
  check('Wrath exiled and plotted, the Angel lives', !!w && w.plottedTurn != null && !X.inGy(s.a, 'Wrath of God') && s.b.battlefield.includes(r.ang), X.names(s.b));
});
T('Duel seated: Torpor Orb stops the blinked Snake\'s trigger: no counter claimed, Wrath resolves', () => {
  const s = scene(); putOn(s.a, 'Torpor Orb'); const r = blink(s, 'Mystic Snake', 'Wrath of God');
  check('Wrath resolves (the Angel dies), no "counters" note', !s.b.battlefield.includes(r.ang) && X.inGy(s.a, 'Wrath of God') && !said(r.ev, /counters Wrath/), r.ev.map(e => e.text).join('|'));
});
T('Duel seated: Supreme Verdict (can\'t be countered): the blinked Snake does not counter it and the log does not claim it', () => {
  const s = scene(); const r = blink(s, 'Mystic Snake', 'Supreme Verdict');
  check('Verdict resolves, no "counters" note', !s.b.battlefield.includes(r.ang) && !said(r.ev, /counters Supreme Verdict/), r.ev.map(e => e.text).join('|'));
});
T('Duel seated: after the blink countered Wrath, the person is not asked again for the same spell', () => {
  const s = scene(); const p = s.b, cr = putOn(p, 'Mystic Snake'), e = inst(p, 'Ephemerate'); p.hand.push(e); let n = 0;
  X.seated(p, d => { if (d.kind === 'counter') { n++; return n === 1 ? d.options.find(o => o.c === e) : null; } if (d.kind === 'target' && (d.options || []).includes(cr)) return cr; return undefined; }, () => cast(s.a, 'Wrath of God', true));
  check('one counter question only', n === 1, n);
});

// ---------------- the reverse: no spell on the stack
T('Practice: Reanimate Mystic Snake on your own main phase: it enters, nothing is countered, no counter claimed', () => {
  const g = X.bare(); g.activeTurn = true; lands(g, 2, 'Swamp'); g.graveyard.push(inst(g, 'Mystic Snake'));
  const r = cast(g, 'Reanimate', true);
  check('the Snake is on the battlefield and nothing says "counters"', isOn(g, 'Mystic Snake') && !said(r.ev, /counters/), X.names(g) + ' / ' + r.ev.map(e => e.text).join('|'));
});
T('Duel auto: Ephemerate on your own Snake in your main phase (no spell pending) counters nothing and claims nothing', () => {
  const s = duel(); s.b.activeTurn = true; s.a.activeTurn = false; lands(s.b, 1, 'Plains'); putOn(s.b, 'Mystic Snake'); const r = cast(s.b, 'Ephemerate', true);
  check('the Snake is back, no "counters" note', isOn(s.b, 'Mystic Snake') && !said(r.ev, /counters/), r.ev.map(e => e.text).join('|'));
});

// ---------------- Duel auto: the autopilot does not blink in response; its Snake from hand still counters
T('Duel auto: the autopilot casts Mystic Snake from hand in answer to Wrath: countered, one "counters" note', () => {
  const s = scene(); lands(s.b, 2, 'Forest'); lands(s.b, 2, 'Island'); s.b.hand.push(inst(s.b, 'Mystic Snake')); const ang = putOn(s.b, 'Serra Angel');
  const r = cast(s.a, 'Wrath of God', true);
  check('Wrath in the graveyard, Angel and Snake on the battlefield', X.inGy(s.a, 'Wrath of God') && s.b.battlefield.includes(ang) && isOn(s.b, 'Mystic Snake'), X.names(s.b));
});
T('Duel auto: the autopilot holding Ephemerate and a Snake on the battlefield: Wrath resolves as before (it does not blink in response)', () => {
  const s = scene(); putOn(s.b, 'Mystic Snake'); s.b.hand.push(inst(s.b, 'Ephemerate')); const r = cast(s.a, 'Wrath of God', true);
  check('no counter claimed and Wrath resolved', !said(r.ev, /counters Wrath/) && !isOn(s.b, 'Mystic Snake'), r.ev.map(e => e.text).join('|'));
});

// ---------------- Goldfish: the decks with these cards play out
T('Goldfish / matches: a deck of these cards plays seeded games and matches to the end', () => {
  const O = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }; let ok = true, why = '';
  try { for (let s = 1; s <= 4; s++) G.simulate(X.deck, O, s); for (let s = 1; s <= 4; s++) G.playMatch(X.deck, X.deck, O, s, s % 2 === 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 2).join('|'); }
  check('no engine error', ok, why);
});

// ---------------- Pod
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); }); gs[0].activeTurn = true; lands(gs[0], 6, 'Plains'); return gs; };
T('Pod seated: the far seat (not the next opponent) blinks its Snake in response to Wrath: countered, every board survives', () => {
  const gs = pod(), a = gs[0], far = gs.find(x => x !== a && x !== a.opp); lands(far, 2, 'Plains'); const others = gs.filter(x => x !== a && x !== far).map(x => putOn(x, 'Serra Angel'));
  const r = blink({ a }, 'Mystic Snake', 'Wrath of God', far);
  check('Wrath countered: the far seat\'s Angel and Snake and the other seats\' Angels live', X.inGy(a, 'Wrath of God') && far.battlefield.includes(r.ang) && isOn(far, 'Mystic Snake') && others.every(q => gs.some(x => x.battlefield.includes(q))), r.ev.map(e => e.text).join('|'));
});
T('Pod seated: Torpor Orb on a third seat stops the blinked Snake: Wrath resolves, no counter claimed', () => {
  const gs = pod(), a = gs[0], far = gs.find(x => x !== a && x !== a.opp), third = gs.find(x => x !== a && x !== far); lands(far, 2, 'Plains'); putOn(third, 'Torpor Orb');
  const r = blink({ a }, 'Mystic Snake', 'Wrath of God', far);
  check('Wrath resolves, no "counters" note', !far.battlefield.includes(r.ang) && !said(r.ev, /counters Wrath/), r.ev.map(e => e.text).join('|'));
});

// ---------------- Remote (Play a friend): the blink answer is asked on the responder's device; both devices end the same, Wrath countered
async function remote(build, run, answer) {
  const pids = [0, 1], devs = pids.map(() => build()); devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (q.seat === k) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  try {
    let n = 0;
    const mk = () => { const s = scene(); putOn(s.b, 'Mystic Snake'); putOn(s.b, 'Serra Angel'); s.b.hand.push(inst(s.b, 'Ephemerate')); s.a.hand.push(inst(s.a, 'Wrath of God')); return { gs: [s.a, s.b] }; };
    const r = await remote(mk, gs => { G.castCard(gs[0], gs[0].hand.find(i => i.card.name === 'Wrath of God'), true); },
      q => { if (q.kind === 'counter' && q.seat === 1) { if (n++) return 'none'; const i = (q.options || []).findIndex(o => /Ephemerate/.test(o.name || o.label || '')); return i >= 0 ? i : 'auto'; }
        if (q.kind === 'target' && q.seat === 1) { const i = (q.options || []).findIndex(o => /Mystic Snake/.test(o.name || o.label || '')); return i >= 0 ? i : 'auto'; } return 'auto'; });
    const g = r.devs[0].gs;
    check('Remote: the counter question is on seat 1, both devices identical, no desync/hang', r.log.includes('1:counter') && r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
    check('Remote: the blinked Snake countered Wrath on both devices (Angel lives)', X.inGy(g[0], 'Wrath of God') && isOn(g[1], 'Serra Angel') && isOn(g[1], 'Mystic Snake'), X.names(g[1]));
  } catch (e) { check('remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
  X.done();
})();
