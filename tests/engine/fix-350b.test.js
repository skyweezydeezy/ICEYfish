// FIX-350B (PR #350 Codex review, findings 1-4): each case reproduces the reported behaviour on a small board and checks the state.
// Method: tests/engine/ct51-lib.js. Run: node tests/run.js fix-350b
const X = require('./ct51-lib.js')(['Spellstutter Sprite', 'Hope-Ender Coatl', 'Torpor Orb', 'Force of Despair', 'Scrounging Bandar', 'Steel Dromedary', 'Hardened Scales', 'Falco Spara, Pactweaver', 'Memnite', 'Grave Titan']);
const { G, D, check, putOn, lands, T, duel, cast } = X;
const other = (p, k) => (p.other && p.other[k]) || 0;

// 1) Torpor Orb: Spellstutter Sprite's counter is an ENTERS trigger: the Sprite enters, nothing is countered.
//    Hope-Ender Coatl's counter is a CAST trigger ("When you cast this spell"): Torpor Orb does not stop it (Oracle text, MH3).
const sprites = (s, torpor) => { s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 5, 'Plains'); lands(s.b, 3, 'Island'); if (torpor) putOn(s.a, 'Torpor Orb'); for (let i = 0; i < 4; i++) putOn(s.b, 'Spellstutter Sprite'); s.b.hand.push(X.inst(s.b, 'Spellstutter Sprite')); };
T('Spellstutter Sprite: without Torpor Orb it counters Serra Angel (control)', () => {
  const s = duel(); sprites(s, false); cast(s.a, 'Serra Angel', true);
  check('Serra Angel countered (in the graveyard), the fifth Sprite entered', X.inGy(s.a, 'Serra Angel') && !s.a.battlefield.some(p => p.card.name === 'Serra Angel') && s.b.battlefield.filter(p => p.card.name === 'Spellstutter Sprite').length === 5, X.names(s.a) + ' / ' + X.names(s.b));
});
T('Spellstutter Sprite under Torpor Orb: its enters trigger does not happen, Serra Angel resolves', () => {
  const s = duel(); sprites(s, true); cast(s.a, 'Serra Angel', true);
  check('Serra Angel is on the battlefield, not in the graveyard', s.a.battlefield.some(p => p.card.name === 'Serra Angel') && !X.inGy(s.a, 'Serra Angel'), X.names(s.a) + ' / gy ' + s.a.graveyard.map(i => i.card.name));
});
T('Spellstutter Sprite under Torpor Orb, a seated person who takes the default: the same game', () => {
  const s = duel(); sprites(s, true); let asked = 0;
  X.seated(s.b, d => { if (d.kind === 'counter') asked++; return undefined; }, () => cast(s.a, 'Serra Angel', true));
  check('Serra Angel resolves', s.a.battlefield.some(p => p.card.name === 'Serra Angel'), 'asked ' + asked);
});
T('Hope-Ender Coatl under Torpor Orb: a cast trigger, it still counters (the finding does not hold for Coatl)', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 5, 'Plains'); lands(s.b, 3, 'Island'); putOn(s.a, 'Torpor Orb'); s.b.hand.push(X.inst(s.b, 'Hope-Ender Coatl'));
  check('Oracle: Coatl\'s counter is "When you cast this spell"', /When you cast this spell, counter target spell/.test(X.by('Hope-Ender Coatl').oracle_text));
  cast(s.a, 'Serra Angel', true);
  check('Serra Angel countered (no spare mana to pay {1})', X.inGy(s.a, 'Serra Angel') && !s.a.battlefield.some(p => p.card.name === 'Serra Angel'), X.names(s.a));
});

// 2) Force of Despair: "creatures that entered this turn" is this table turn, not the controller's own turn counter
T('Force of Despair on the other player\'s turn: my creature from my previous turn survives, theirs from this turn dies', () => {
  const s = duel(); const M = s.a.match; M.seq = 10; s.a.activeTurn = false; s.b.activeTurn = true; lands(s.a, 3, 'Swamp');
  const mine = putOn(s.a, 'Serra Angel'); mine.enteredTurn = s.a.turn; mine.enteredSeq = 9;          // entered on my turn, the table's previous turn
  const theirs = putOn(s.b, 'Memnite'); theirs.enteredTurn = s.b.turn; theirs.enteredSeq = 10;          // entered this turn
  const old = putOn(s.b, 'Llanowar Elves'); old.enteredTurn = s.b.turn - 1; old.enteredSeq = 8;
  cast(s.a, 'Force of Despair', true);
  check('my Serra Angel (entered last turn) is still here', s.a.battlefield.includes(mine));
  check('their Memnite (entered this turn) is destroyed', !s.b.battlefield.includes(theirs));
  check('their Llanowar Elves (an earlier turn) is still here', s.b.battlefield.includes(old));
});
T('Force of Despair in Practice (solo): this turn\'s creature dies, an older one stays', () => {
  const g = X.bare(5); g.activeTurn = true; g.seq = 7; lands(g, 3, 'Swamp');
  const nw = putOn(g, 'Memnite'); nw.enteredTurn = g.turn; nw.enteredSeq = 7; const ol = putOn(g, 'Serra Angel'); ol.enteredTurn = g.turn - 1; ol.enteredSeq = 6;
  cast(g, 'Force of Despair', true);
  check('the new Memnite died, the old Serra Angel stays', !g.battlefield.includes(nw) && g.battlefield.includes(ol));
});

// 3) Scrounging Bandar / Steel Dromedary: moved counters are put on the recipient: Hardened Scales adds one
const moveFx = n => X.by(n).a.triggers.find(t => t.fx.some(f => f.type === 'moveCounters')).fx;
T('Scrounging Bandar moves counters onto a creature: Hardened Scales applies on the recipient', () => {
  const g = X.bare(5); g.activeTurn = true; putOn(g, 'Hardened Scales'); const b = putOn(g, 'Scrounging Bandar'); b.counters = 3; const e = putOn(g, 'Serra Angel'); e.counters = 0;
  const ev = []; G.applyEffects(g, moveFx('Scrounging Bandar'), b, ev, null); const k = 3 - b.counters;
  check('some counters moved off the Bandar (the removal amount stays)', k >= 1, 'moved ' + k);
  check('the recipient got the moved counters plus one (Hardened Scales)', e.counters === k + 1, 'recipient ' + e.counters + ', moved ' + k);
});
T('Steel Dromedary moves a counter: Hardened Scales applies on the recipient', () => {
  const g = X.bare(5); g.activeTurn = true; putOn(g, 'Hardened Scales'); const b = putOn(g, 'Steel Dromedary'); b.counters = 2; const e = putOn(g, 'Serra Angel'); e.counters = 0;
  G.applyEffects(g, moveFx('Steel Dromedary'), b, [], null);
  check('one counter left the Dromedary, two arrived', b.counters === 1 && e.counters === 2, 'dromedary ' + b.counters + ', recipient ' + e.counters);
});
T('Scrounging Bandar, seated person who takes the default: the same result as the autopilot', () => {
  const g = X.bare(5); g.activeTurn = true; putOn(g, 'Hardened Scales'); const b = putOn(g, 'Scrounging Bandar'); b.counters = 3; const e = putOn(g, 'Serra Angel'); e.counters = 0;
  X.seated(g, null, () => G.applyEffects(g, moveFx('Scrounging Bandar'), b, [], null)); const k = 3 - b.counters;
  check('recipient = moved + 1', k >= 1 && e.counters === k + 1, 'recipient ' + e.counters + ', moved ' + k);
});

// 4) keyword counters are counted once: paying Falco Spara's cost with a flying counter removes it and the flying
T('Falco Spara: a flying counter is one counter; removing it as the cost takes the flying away', () => {
  const g = X.bare(3); g.library = []; const f = putOn(g, 'Falco Spara, Pactweaver'); f.other = {}; const e = putOn(g, 'Llanowar Elves'); lands(g, 2, 'Forest');
  G.addCounters(g, e, 'flying', 1, []);
  check('setup: the Elves have one flying counter and fly', other(e, 'flying') === 1 && G.hasKw(g, e, 'flying'));
  g.library.push(X.inst(g, 'Memnite'), X.inst(g, 'Memnite'));
  const qs = X.seated(g, null, () => { G.playTop(g, 'counter'); G.flushLeaves(g, []); });
  check('no "which kind of counter" question (only one kind is there)', !qs.some(q => q.d.kind === 'counterKind'), qs.map(q => q.d.kind + ':' + (q.d.what || '')).join(' '));
  check('a Memnite was cast', g.battlefield.some(p => p.card.name === 'Memnite'));
  check('the flying counter is gone (count 0) and the Elves no longer fly', other(e, 'flying') === 0 && !G.hasKw(g, e, 'flying'), 'other ' + JSON.stringify(e.other) + ' kw ' + [...(e.kwCounters || [])]);
  const tp = G.topPlay(g), opt = tp && tp.options.find(o => o.via === 'counter');
  check('no counter is left to pay with', !(opt && opt.ok), JSON.stringify(opt));
});
T('two flying counters: removing one keeps the flying, removing both takes it away', () => {
  const g = X.bare(3); g.library = []; const f = putOn(g, 'Falco Spara, Pactweaver'); f.other = {}; const e = putOn(g, 'Llanowar Elves'); lands(g, 4, 'Forest');
  G.addCounters(g, e, 'flying', 2, []);
  g.library.push(X.inst(g, 'Memnite'), X.inst(g, 'Memnite'), X.inst(g, 'Memnite'));
  X.seated(g, null, () => { G.playTop(g, 'counter'); G.flushLeaves(g, []); });
  check('one removed: one flying counter left, still flies', other(e, 'flying') === 1 && G.hasKw(g, e, 'flying'), JSON.stringify(e.other));
  X.seated(g, null, () => { G.playTop(g, 'counter'); G.flushLeaves(g, []); });
  check('both removed: no flying', other(e, 'flying') === 0 && !G.hasKw(g, e, 'flying'), JSON.stringify(e.other));
  const tp = G.topPlay(g), opt = tp && tp.options.find(o => o.via === 'counter');
  check('nothing left to pay with', !(opt && opt.ok));
});

// Pod (4 players)
const pod4 = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
T('Pod: Spellstutter Sprite (the next seat) under the caster\'s Torpor Orb: the spell resolves; without the Orb it is countered', () => {
  for (const torpor of [false, true]) {
    const gs = pod4(); lands(gs[0], 5, 'Plains'); if (torpor) putOn(gs[0], 'Torpor Orb'); lands(gs[1], 3, 'Island'); for (let i = 0; i < 4; i++) putOn(gs[1], 'Spellstutter Sprite'); gs[1].hand.push(X.inst(gs[1], 'Spellstutter Sprite'));
    cast(gs[0], 'Serra Angel', true);
    const res = gs[0].battlefield.some(p => p.card.name === 'Serra Angel');
    check(torpor ? 'with Torpor Orb: Serra Angel resolves' : 'without: Serra Angel is countered by the next seat', torpor ? res : !res && X.inGy(gs[0], 'Serra Angel'), X.names(gs[0]) + ' / ' + X.names(gs[1]));
  }
});
T('Pod: Force of Despair on the second seat\'s turn: only creatures that entered this table turn die, on every board', () => {
  const gs = pod4(); const M = gs[0].match; M.seq = 20; gs.forEach((x, i) => { x.activeTurn = i === 1; }); lands(gs[0], 3, 'Swamp');
  const now = [], before = [];
  gs.forEach((x, i) => { const a = putOn(x, 'Memnite'); a.enteredTurn = x.turn; a.enteredSeq = 20; now.push(a); const b = putOn(x, 'Serra Angel'); b.enteredTurn = x.turn; b.enteredSeq = 20 - 1 - i; before.push(b); });          // same per-player turn number, an earlier table turn
  cast(gs[0], 'Force of Despair', true);
  check('every Memnite (entered this table turn) died', now.every((p, i) => !gs[i].battlefield.includes(p)));
  check('every Serra Angel (entered on an earlier table turn, same per-player turn number) survived', before.every((p, i) => gs[i].battlefield.includes(p)), before.map((p, i) => gs[i].battlefield.includes(p)).join());
});

T('Pod: Torpor Orb on any seat stops every creature\'s enters trigger (Grave Titan makes no Zombies on seats 1-3)', () => {
  for (const seat of [1, 2, 3]) { const gs = pod4(); putOn(gs[0], 'Torpor Orb'); putOn(gs[seat], 'Grave Titan'); check('seat ' + seat + ': no Zombie tokens', gs[seat].battlefield.filter(p => p.token).length === 0); }
  { const gs = pod4(); putOn(gs[2], 'Grave Titan'); check('control, no Orb: two Zombies', gs[2].battlefield.filter(p => p.token).length === 2); }
});

X.done();
