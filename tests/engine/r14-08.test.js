// R14-08: reveal / dig part 2. Inventory Management (effect 'reattachAll'), Risen Reef, Gathering Stone, Majestic Genesis (effect 'dig13': landBfElseCard n 1, chosenTypeHand, n 'cmdMv'), Lucid Dreams (draw X = card types in your graveyard), Sakura-Tribe Scout (tap: a land from your hand, with a seated 'may' sheet).
// None of these cards targets anything (no cast-time or resolution-time target); the seated question is the 'arrange' sheet (take / put) or a 'may'.
// Modes per card: Practice | Goldfish | Duel auto x2 | Duel seated | Pod | Pod seated | Remote. Each label starts with the card name and names its mode.
// Run: node tests/run.js r14-08
const NAMES = ['Risen Reef', 'Gathering Stone', 'Majestic Genesis', 'Lucid Dreams', 'Sakura-Tribe Scout', 'Xorn', 'Forest', 'Island', 'Swamp', 'Serra Angel', 'Memnite', 'Lightning Bolt', 'Counterspell', 'Sol Ring', 'Wurmcoil Engine', 'Llanowar Elves', 'Inventory Management', 'Bonesplitter', 'Lightning Greaves', 'Ethereal Armor', 'Mountain', 'Plains'];
const X = require('./ct51-lib.js')(NAMES);
const { G, D, check, T, inst, L } = X;
X.deck.tribe = 'Angel';          // Gathering Stone: "choose a creature type" (the autopilot's choice is the deck's type)
const find = n => { const c = L.db().byName.get(n); return Object.assign({}, c, { qty: 1 }); };
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const duel = X.duel, dumpEq = (a, b) => D.dump(a) === D.dump(b), cast = (g, n) => X.cast(g, n, true);
const same = (mk, play) => { const a = mk(), b = mk(); play(a, null); play(b, 'seat'); return [a, b]; };
const sides = f => [['a', 'b'], ['b', 'a']].forEach(([c, d]) => { const s = duel(); s[c].activeTurn = true; s[d].activeTurn = false; f(s[c], s[d], c); });
const nm = o => (o && o.card ? o.card.name : String(o));
const on = (g, n) => g.battlefield.some(p => p.card.name === n), inH = (g, n) => g.hand.some(i => i.card.name === n), inY = (g, n) => g.graveyard.some(i => i.card.name === n);
const cnt = (g, n) => g.battlefield.filter(p => p.card.name === n).length;
const lib = (g, ns) => { g.library = ns.map(n => inst(g, n)).concat(g.library.slice(0, 20)); };
const libTop = (g, k) => g.library.slice(0, k).map(nm).join();
const libBot = (g, k) => g.library.slice(-k).map(nm).sort().join();
const kinds = qs => qs.map(x => x.d.kind + (x.d.what ? ':' + x.d.what : '')).join();
const asked = (qs, kind, what) => qs.find(x => x.d.kind === kind && (!what || x.d.what === what));
const optN = q => q ? (q.d.options || []).map(nm).join() : '';
const putLands = (g, n, k) => { for (let i = 0; i < k; i++) X.putOn(g, n); };
const host = (g, n) => { const p = g.battlefield.find(x => x.card.name === n); if (!p || p.attachedTo == null) return null; const h = g.battlefield.find(x => x.iid === p.attachedTo); return h ? h.card.name : null; };
const tapped = (g, n) => g.battlefield.some(p => p.card.name === n && p.tapped);
// the answer functions of a seated person
const pick = names => d => (d.kind === 'arrange' ? names.map(n => (d.options || []).find(o => nm(o) === n)).filter(Boolean) : undefined);
const yes = v => d => (d.kind === 'may' ? v : d.kind === 'arrange' ? [] : undefined);
const FILL = ['Llanowar Elves', 'Sol Ring', 'Wurmcoil Engine'];

const CARDS = [
  {
    n: 'Inventory Management', desc: 'every unattached Equipment and plain Enchant-creature Aura I control is attached to my best creature; one already on my creature stays',
    setup: g => { const a = X.putOn(g, 'Serra Angel'), m = X.putOn(g, 'Memnite'), b = X.putOn(g, 'Bonesplitter'); b.attachedTo = m.iid; ['Lightning Greaves', 'Ethereal Armor'].forEach(n => { X.putOn(g, n).attachedTo = null; }); X.putOn(g, 'Plains'); X.putOn(g, 'Mountain'); return g; },
    play: g => cast(g, 'Inventory Management'),
    ok: g => host(g, 'Lightning Greaves') === 'Serra Angel' && host(g, 'Ethereal Armor') === 'Serra Angel' && host(g, 'Bonesplitter') === 'Memnite',
    alt: g => { g.battlefield = g.battlefield.filter(p => !['Serra Angel', 'Memnite'].includes(p.card.name)); }, altOk: g => host(g, 'Lightning Greaves') === null && host(g, 'Ethereal Armor') === null, altWhy: 'no creature I control: nothing is attached, no crash',
    q: { kind: 'target', what: 'equip', opts: 'Serra Angel,Memnite', pickNone: d => (d.kind === 'target' ? null : undefined), noneOk: g => host(g, 'Lightning Greaves') === null && host(g, 'Ethereal Armor') === null && host(g, 'Bonesplitter') === 'Memnite', pickAll: d => (d.kind === 'target' ? (d.options || []).find(o => nm(o) === 'Memnite') : undefined), allOk: g => host(g, 'Lightning Greaves') === 'Memnite' && host(g, 'Ethereal Armor') === 'Memnite' && host(g, 'Bonesplitter') === 'Memnite' },
    extra: () => {
      sides((p, q, k) => { CARDS[0].setup(p); const e = X.putOn(q, 'Bonesplitter'); e.attachedTo = null; cast(p, 'Inventory Management'); check(`Inventory Management Duel auto seat ${k}: the opponent's Equipment is not mine and is never attached`, e.attachedTo === null && !q.battlefield.some(x => x.attachedTo === p.battlefield[0].iid)); });
      const gs = pod(); CARDS[0].setup(gs[0]); const o = X.putOn(gs[2], 'Bonesplitter'); o.attachedTo = null; X.putOn(gs[2], 'Memnite'); cast(gs[0], 'Inventory Management');
      check('Inventory Management Pod: an Equipment under another player\'s control stays where it is', o.attachedTo === null);
    },
  },
  {
    n: 'Risen Reef', desc: 'a land on top goes onto the battlefield tapped; a nonland on top goes to my hand',
    setup: g => { putLands(g, 'Forest', 1); putLands(g, 'Island', 1); putLands(g, 'Swamp', 1); lib(g, ['Forest', 'Serra Angel', 'Memnite']); return g; },
    play: g => cast(g, 'Risen Reef'),
    ok: g => on(g, 'Forest') && g.battlefield.filter(p => p.card.name === 'Forest' && p.tapped).length === 2 && !inH(g, 'Forest') && g.hand.length === 0 && libTop(g, 2) === 'Serra Angel,Memnite',
    alt: g => lib(g, ['Serra Angel', 'Forest', 'Memnite']), altOk: g => inH(g, 'Serra Angel') && g.hand.length === 1 && libTop(g, 1) === 'Forest', altWhy: 'a nonland on top goes to the hand',
    q: { kind: 'arrange', what: 'put', opts: 'Forest', pickNone: yes('yes'), noneOk: g => inH(g, 'Forest') && cnt(g, 'Forest') === 1 && g.hand.length === 1, pickAll: pick(['Forest']), allOk: g => cnt(g, 'Forest') === 2 && !inH(g, 'Forest') },
    extra: () => {
      // another Elemental I control enters: the trigger runs again; an opponent's Elemental does not trigger it
      const g = X.bare(3); putLands(g, 'Island', 3); X.putOn(g, 'Risen Reef'); lib(g, ['Serra Angel', 'Memnite']); g.hand = []; X.putOn(g, 'Xorn');
      check('Risen Reef Practice: another Elemental entering under my control triggers it (a nonland top card goes to the hand)', inH(g, 'Serra Angel') && g.hand.length === 1, g.hand.map(nm).join());
      sides((p, q, k) => { X.putOn(p, 'Risen Reef'); lib(p, ['Serra Angel', 'Memnite']); p.hand = []; q.hand = []; lib(q, ['Forest']); X.putOn(q, 'Xorn'); check(`Risen Reef Duel auto seat ${k}: an Elemental entering under the OPPONENT's control does not trigger it (my hand and library are untouched)`, p.hand.length === 0 && libTop(p, 2) === 'Serra Angel,Memnite', p.hand.map(nm).join()); });
      const gs = pod(); X.putOn(gs[0], 'Risen Reef'); lib(gs[0], ['Serra Angel']); gs[0].hand = []; [1, 2, 3].forEach(i => { gs[i].hand = []; X.putOn(gs[i], 'Xorn'); });
      check('Risen Reef Pod: an Elemental entering under any of the three opponents\' control does not trigger it', gs[0].hand.length === 0 && libTop(gs[0], 1) === 'Serra Angel');
      const gs2 = pod(); X.putOn(gs2[2], 'Risen Reef'); lib(gs2[2], ['Serra Angel']); gs2[2].hand = []; X.putOn(gs2[2], 'Xorn');
      check('Risen Reef Pod: from seat 2, its own Elemental triggers its own library only', inH(gs2[2], 'Serra Angel') && gs2.filter((x, i) => i !== 2).every(x => x.hand.length === 0));
    },
  },
  {
    n: 'Gathering Stone', desc: 'a card of the chosen type (Angel) on top goes to my hand',
    setup: g => { putLands(g, 'Swamp', 4); lib(g, ['Serra Angel', 'Memnite', 'Forest']); return g; },
    play: g => cast(g, 'Gathering Stone'),
    ok: g => inH(g, 'Serra Angel') && g.hand.length === 1 && libTop(g, 1) === 'Memnite' && on(g, 'Gathering Stone'),
    alt: g => lib(g, ['Memnite', 'Serra Angel', 'Forest']), altOk: g => g.hand.length === 0 && (libTop(g, 1) === 'Memnite') !== inY(g, 'Memnite') && !inH(g, 'Memnite'), altWhy: 'a card not of the chosen type stays on top or goes to the graveyard, never to the hand',
    q: { kind: 'arrange', what: 'take', opts: 'Serra Angel', pickNone: yes('yes'), noneOk: g => !inH(g, 'Serra Angel') && inY(g, 'Serra Angel') && g.hand.length === 0, pickAll: pick(['Serra Angel']), allOk: g => inH(g, 'Serra Angel') && !inY(g, 'Serra Angel') },
    extra: () => {
      // the other three scenes: declined and left on top; a non-Angel; the upkeep trigger
      const g = X.bare(3); putLands(g, 'Swamp', 4); lib(g, ['Serra Angel', 'Memnite']); X.seated(g, yes('no'), () => cast(g, 'Gathering Stone'));
      check('Gathering Stone Duel seated (Practice table): declining the card and answering no to the graveyard leaves it on top', g.hand.length === 0 && libTop(g, 1) === 'Serra Angel' && !inY(g, 'Serra Angel'), libTop(g, 2));
      const h = X.bare(3); putLands(h, 'Swamp', 4); lib(h, ['Memnite', 'Forest']); const qs = X.seated(h, yes('yes'), () => cast(h, 'Gathering Stone'));
      check('Gathering Stone Duel seated: a card not of the chosen type asks only the graveyard question (kind may, no arrange sheet); yes puts it into the graveyard', !asked(qs, 'arrange') && !!asked(qs, 'may') && inY(h, 'Memnite') && h.hand.length === 0, kinds(qs));
      const u = X.bare(3); X.putOn(u, 'Gathering Stone'); u.hand = []; lib(u, ['Serra Angel', 'Memnite', 'Forest']); const hb = u.hand.length; G.beginTurn(u);
      check('Gathering Stone Practice: at the beginning of my upkeep it looks at the top card: an Angel goes to the hand (before the draw step)', inH(u, 'Serra Angel'), u.hand.map(nm).join() + ' | was ' + hb);
      sides((p, q, k) => { X.putOn(p, 'Gathering Stone'); p.hand = []; q.hand = []; lib(p, ['Serra Angel', 'Memnite']); const q0 = q.library.length; G.beginTurn(p); check(`Gathering Stone Duel auto seat ${k}: the upkeep trigger digs my library only`, inH(p, 'Serra Angel') && q.library.length === q0 && q.hand.length === 0, p.hand.map(nm).join()); });
    },
  },
  {
    n: 'Majestic Genesis', desc: 'X = the greatest mana value of my commander (6): the top six are revealed, every permanent among them enters, the rest go to the bottom',
    setup: g => { putLands(g, 'Forest', 8); const c = inst(g, 'Wurmcoil Engine'); c.card = Object.assign({}, c.card, { commander: true }); g.command = [c]; lib(g, ['Serra Angel', 'Island', 'Lightning Bolt', 'Memnite', 'Counterspell', 'Sol Ring', 'Llanowar Elves']); return g; },
    play: g => cast(g, 'Majestic Genesis'),
    ok: g => on(g, 'Serra Angel') && on(g, 'Island') && on(g, 'Memnite') && on(g, 'Sol Ring') && !on(g, 'Lightning Bolt') && !on(g, 'Llanowar Elves') && g.hand.length === 0 && libTop(g, 1) === 'Llanowar Elves' && libBot(g, 2) === 'Counterspell,Lightning Bolt',
    q: { kind: 'arrange', what: 'put', opts: 'Serra Angel,Island,Memnite,Sol Ring', pickNone: pick([]), noneOk: g => !on(g, 'Serra Angel') && !on(g, 'Sol Ring') && libBot(g, 6) === 'Counterspell,Island,Lightning Bolt,Memnite,Serra Angel,Sol Ring', pickAll: pick(['Serra Angel']), allOk: g => on(g, 'Serra Angel') && !on(g, 'Island') && !on(g, 'Memnite') && !on(g, 'Sol Ring') && libBot(g, 5) === 'Counterspell,Island,Lightning Bolt,Memnite,Sol Ring' },
    extra: () => {
      const g = X.bare(3); putLands(g, 'Forest', 8); lib(g, ['Serra Angel', 'Island']); const l0 = g.library.length; cast(g, 'Majestic Genesis');
      check('Majestic Genesis Practice: no commander means X = 0: nothing is revealed, nothing enters, the library is unchanged', !on(g, 'Serra Angel') && g.library.length === l0 && libTop(g, 2) === 'Serra Angel,Island');
      const b = X.bare(3); putLands(b, 'Forest', 8); const c = X.putOn(b, 'Wurmcoil Engine'); c.card = Object.assign({}, c.card, { commander: true }); lib(b, ['Serra Angel', 'Island', 'Lightning Bolt', 'Memnite', 'Counterspell', 'Sol Ring']); cast(b, 'Majestic Genesis');
      check('Majestic Genesis Practice: a commander on the battlefield counts too (X = 6)', on(b, 'Serra Angel') && on(b, 'Sol Ring'));
      const t = X.bare(3); putLands(t, 'Forest', 8); const m = inst(t, 'Memnite'); m.card = Object.assign({}, m.card, { commander: true }); t.command = [m]; lib(t, ['Serra Angel', 'Island', 'Sol Ring']); cast(t, 'Majestic Genesis');
      check('Majestic Genesis Practice: X is the commander\'s mana value (Memnite = 0): nothing is revealed', !on(t, 'Serra Angel') && libTop(t, 1) === 'Serra Angel');
    },
  },
  {
    n: 'Lucid Dreams', desc: 'draw one card per card type in my graveyard (instant, creature, land, artifact = 4; the spell itself is not counted)',
    setup: g => { putLands(g, 'Island', 5); g.graveyard = [inst(g, 'Lightning Bolt'), inst(g, 'Serra Angel'), inst(g, 'Forest'), inst(g, 'Memnite')]; lib(g, ['Sol Ring', 'Counterspell', 'Island', 'Wurmcoil Engine', 'Llanowar Elves']); return g; },
    play: g => cast(g, 'Lucid Dreams'),
    ok: g => g.hand.map(nm).join() === 'Sol Ring,Counterspell,Island,Wurmcoil Engine' && libTop(g, 1) === 'Llanowar Elves',
    alt: g => { g.graveyard = []; lib(g, ['Sol Ring', 'Counterspell']); }, altOk: g => g.hand.length === 0, altWhy: 'an empty graveyard draws nothing',
    q: null,
    extra: () => {
      const g = X.bare(3); putLands(g, 'Island', 5); g.graveyard = [inst(g, 'Serra Angel'), inst(g, 'Serra Angel')]; lib(g, ['Sol Ring', 'Counterspell']); cast(g, 'Lucid Dreams');
      check('Lucid Dreams Practice: two creatures in the graveyard are one card type: draw one', g.hand.map(nm).join() === 'Sol Ring', g.hand.map(nm).join());
      sides((p, q, k) => { putLands(p, 'Island', 5); p.graveyard = []; q.graveyard = [inst(q, 'Lightning Bolt'), inst(q, 'Serra Angel'), inst(q, 'Sol Ring')]; lib(p, ['Sol Ring', 'Counterspell']); p.hand = []; const ql = q.library.length; cast(p, 'Lucid Dreams'); check(`Lucid Dreams Duel auto seat ${k}: only MY graveyard counts (the opponent's three types do not): I draw nothing, their library is untouched`, p.hand.length === 0 && q.library.length === ql, p.hand.map(nm).join()); });
      const gs = pod(); putLands(gs[0], 'Island', 5); gs[0].graveyard = [inst(gs[0], 'Lightning Bolt')]; gs.slice(1).forEach(x => { x.graveyard = [inst(x, 'Serra Angel'), inst(x, 'Sol Ring'), inst(x, 'Forest')]; }); lib(gs[0], ['Sol Ring', 'Counterspell']); gs[0].hand = []; cast(gs[0], 'Lucid Dreams');
      check('Lucid Dreams Pod: the three opponents\' graveyards are not counted (one type in mine: one card)', gs[0].hand.length === 1, gs[0].hand.map(nm).join());
    },
  },
  {
    n: 'Sakura-Tribe Scout', desc: 'tap: a land card from my hand onto the battlefield (not the land drop)',
    setup: g => { X.putOn(g, 'Sakura-Tribe Scout'); g.hand = [inst(g, 'Forest'), inst(g, 'Island')]; return g; },
    play: g => G.useAbilities(g, []),
    ok: g => on(g, 'Forest') && !on(g, 'Island') && inH(g, 'Island') && g.hand.length === 1 && tapped(g, 'Sakura-Tribe Scout'),
    alt: g => { g.hand = [inst(g, 'Serra Angel')]; }, altOk: g => g.hand.length === 1 && !tapped(g, 'Sakura-Tribe Scout') && cnt(g, 'Sakura-Tribe Scout') === 1 && g.battlefield.length === 1, altWhy: 'no land in hand: nothing happens, the Scout stays untapped',
    q: { kind: 'may', what: undefined, opts: null, pickNone: yes('no'), noneOk: g => g.hand.length === 2 && !tapped(g, 'Sakura-Tribe Scout'), pickAll: yes('yes'), allOk: g => on(g, 'Forest') && tapped(g, 'Sakura-Tribe Scout') },
    extra: () => {
      const g = X.bare(3); X.putOn(g, 'Sakura-Tribe Scout'); g.hand = [inst(g, 'Forest')]; const qs = X.seated(g, yes('no'), () => { G.useAbilities(g, []); G.useAbilities(g, []); });
      check('Sakura-Tribe Scout Duel seated (Practice table): answering no asks once per turn, not again on the next ability pass', qs.filter(x => x.d.kind === 'may').length === 1 && g.hand.length === 1, kinds(qs));
      const s = X.bare(3); X.putOn(s, 'Sakura-Tribe Scout').sick = true; s.hand = [inst(s, 'Forest')]; G.useAbilities(s, []);
      check('Sakura-Tribe Scout Practice: a Scout that came in this turn is summoning sick and does not tap for it', on(s, 'Forest') === false && s.hand.length === 1);
    },
  },
];

for (const c of CARDS) T(c.n + ': ' + c.desc, () => {
  const g = c.setup(X.bare(3)); c.play(g);
  check(`${c.n} Practice: ${c.desc}`, c.ok(g), g.hand.map(nm).join() + ' | ' + g.graveyard.map(nm).join() + ' | ' + X.names(g) + ' | ' + libTop(g, 3));
  if (c.alt) { const a = c.setup(X.bare(3)); c.alt(a); c.play(a); check(`${c.n} Practice (other branch): ${c.altWhy}`, c.altOk(a), a.hand.map(nm).join() + ' | ' + a.graveyard.map(nm).join() + ' | ' + X.names(a) + ' | ' + libTop(a, 2)); }
  const e = c.setup(X.bare(3)); e.library = []; let thrown = null; try { c.play(e); } catch (er) { thrown = er; } check(`${c.n} Practice: an empty library is a no-op, no crash`, !thrown, thrown && String(thrown.stack).slice(0, 160));
  sides((p, q, k) => { c.setup(p); q.hand = []; const ql = q.library.length, qg = q.graveyard.length; c.play(p); check(`${c.n} Duel auto seat ${k}: ${c.desc}; the opponent's hand, library and graveyard are untouched`, c.ok(p) && q.hand.length === 0 && q.library.length === ql && q.graveyard.length === qg, p.hand.map(nm).join() + ' | ' + X.names(p)); });
  const mk = () => { const s = duel(); c.setup(s.a); return s; };
  const [p1, p2] = same(mk, (s, st) => { if (st) X.seated(s.a, null, () => c.play(s.a)); else c.play(s.a); });
  check(`${c.n} Duel seated taking every default: the same game as the autopilot, the result holds`, dumpEq([p1.a, p1.b], [p2.a, p2.b]) && c.ok(p2.a));
  if (c.q) {
    const t = mk(); const qs = X.seated(t.a, c.q.pickAll, () => c.play(t.a)), sh = asked(qs, c.q.kind, c.q.what);
    check(`${c.n} Duel seated: the '${c.q.kind}${c.q.what ? ':' + c.q.what : ''}' sheet is asked${c.q.opts ? ' and lists only ' + c.q.opts : ''}; taking it gives the card's result`, !!sh && (c.q.opts === null || optN(sh) === c.q.opts) && c.q.allOk(t.a), kinds(qs) + ' ' + optN(sh));
    const w = mk(); X.seated(w.a, c.q.pickNone, () => c.play(w.a));
    check(`${c.n} Duel seated: declining (Cancel / choosing none) is allowed and follows the card's rule`, c.q.noneOk(w.a), w.a.hand.map(nm).join() + ' | ' + X.names(w.a) + ' | ' + libBot(w.a, 6));
  } else check(`${c.n} Duel seated: no sheet is asked (nothing to choose)`, (() => { const t = mk(); const qs = X.seated(t.a, null, () => c.play(t.a)); return !qs.some(x => x.d.kind === 'arrange' || x.d.kind === 'may'); })());
  const mp = () => { const q = pod(); c.setup(q[0]); return q; };
  const gs = mp(), l0 = gs.slice(1).map(x => x.library.length + ':' + x.graveyard.length); c.play(gs[0]);
  check(`${c.n} Pod: the same result for me; the three opponents' libraries, hands and yards are untouched`, c.ok(gs[0]) && gs.slice(1).every((x, i) => x.library.length + ':' + x.graveyard.length === l0[i] && !x.hand.length), gs[0].hand.map(nm).join());
  const [a, b] = same(mp, (q, st) => { if (st) X.seated(q[0], null, () => c.play(q[0])); else c.play(q[0]); });
  check(`${c.n} Pod seated taking every default: the same game as the autopilot`, dumpEq(a, b));
  if (c.q) { const q = mp(); const qs = X.seated(q[0], c.q.pickAll, () => c.play(q[0])); check(`${c.n} Pod seated: seat 0 gets the sheet and the pick comes back; the other seats are untouched`, !!asked(qs, c.q.kind, c.q.what) && c.q.allOk(q[0]) && q.slice(1).every(x => !x.graveyard.length), kinds(qs)); }
  else check(`${c.n} Pod seated: n/a (no choice is asked); the default check above is the seated Pod run`, true);
  const q2 = pod(); q2[1].activeTurn = true; q2[0].activeTurn = false; c.setup(q2[1]); const l00 = q2[0].library.length; c.play(q2[1]);
  check(`${c.n} Pod: used from seat 1, its own cards are used and seat 0's library is untouched`, c.ok(q2[1]) && q2[0].library.length === l00 && !q2[0].graveyard.length);
  const d2 = G.buildDeck([find(c.n), find('Mountain'), find('Plains'), find('Forest'), find('Island'), find('Swamp'), find('Memnite'), find('Serra Angel'), find('Xorn')].map(x => Object.assign(x, { qty: x.name === c.n ? 6 : 8 })), []);
  let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 800 + sd); done++; } } catch (er) { err = er; }
  check(`${c.n} [goldfish]: 4 seeded goldfish games with 6 copies finish, no throw or hang`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  c.extra();
});

T('Duel / Pod seeded runs: the cards in the deck finish', () => {
  let ok = true, why = '';
  try { const o = { turns: 12, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }; G.playPod([X.deck, X.deck, X.deck, X.deck], [o, o, o, o], 5, ['a', 'b', 'c', 'd'], 0); G.playPod([X.deck, X.deck], [o, o], 6, ['a', 'b'], 0); } catch (e) { ok = false; why = String(e.stack).split('\n').slice(0, 3).join(' | '); }
  check('Pod and Duel auto seeded runs: no error', ok, why);
});

async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = {}, waiting = {}, log = [], out = { desync: null, hang: false };
  const own = k => (k === 0 ? [pids[0]] : pids.slice(1)); const give = (seat, a) => { wire[seat] = wire[seat] || []; if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => (wire[seat] = wire[seat] || []).length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async q => {
    if (k === 0) log.push(q.seat + ':' + q.kind);
    if (own(k).includes(q.seat)) { const pick = answer(q); give(q.seat, { sig: q.sig, pick }); return pick; }
    const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || q.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
(async () => {
  // two legal answers per seat: the sheet is multi (index list) or a 'may' (0 = yes, 1 = no; a non-multi answer is an index, not [index])
  for (const c of CARDS) {
    const mk = () => { const q = pod(); c.setup(q[0]); return { gs: q }; };
    const variants = c.q ? (c.q.kind === 'may' ? [['yes', q => (q.options ? 0 : 'auto')], ['no', q => (q.options ? 1 : 'auto')]] : [['last option', q => (q.options ? (q.multi ? [q.options.length - 1] : q.options.length - 1) : 'auto')], ['none or first', q => (q.options ? (q.multi ? [] : 0) : 'auto')]]) : [['default', q => (q.options ? (q.multi ? [q.options.length - 1] : 0) : 'auto')]];
    for (const [vn, ans0] of variants) {
      const ans = q => (q.kind === 'tribe' ? Math.max(0, (q.options || []).findIndex(o => nm(o) === 'Angel')) : ans0(q));          // Gathering Stone asks the creature type first: choose Angel, then the sheet follows

      try {
        const r = await remote(mk, gs => c.play(gs[0]), ans, [0, 1]);
        if (c.q) check(`${c.n} Remote (${vn}): the question reached seat 0's device only (per-device log has '0:${c.q.kind}')`, new RegExp('0:' + c.q.kind).test(r.log.join(' ')) && !new RegExp('[123]:' + c.q.kind).test(r.log.join(' ')), r.log.join(' '));
        else check(`${c.n} Remote: n/a (no question: the card only draws, no sheet); both devices play the same cast`, !r.log.some(l => /arrange|may/.test(l)));
        check(`${c.n} Remote (${vn}): both devices end identical, no desync or hang`, r.same && !r.desync && !r.hang, r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      } catch (e) { check(c.n + ' remote (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
    }
  }
  // R17-04: Sakura-Tribe Scout at seat 1 (a foe can play it): seat 1 answers the 'may' both ways, the question reaches seat 1's device ('1:may')
  for (const c of CARDS.filter(x => x.n === 'Sakura-Tribe Scout')) {
    const mk = () => { const q = pod(); q[0].activeTurn = false; q[1].activeTurn = true; c.setup(q[1]); return { gs: q }; };
    for (const [vn, a] of [['yes', 0], ['no', 1]]) {
      try {
        const r = await remote(mk, gs => c.play(gs[1]), q => (q.options ? a : 'auto'), [0, 1]);
        check(`${c.n} Remote s1 (${vn}): the question reached seat 1's device (per-device log has '1:${c.q.kind}')`, new RegExp('1:' + c.q.kind).test(r.log.join(' ')) && !new RegExp('[023]:' + c.q.kind).test(r.log.join(' ')), r.log.join(' '));
        check(`${c.n} Remote s1 (${vn}): both devices end identical and seat 1's answer holds (${vn === 'yes' ? 'Forest in play, Island in hand' : 'both lands still in hand'})`, r.same && !r.desync && !r.hang && r.devs.every(d => (vn === 'yes' ? on(d.gs[1], 'Forest') && inH(d.gs[1], 'Island') : !on(d.gs[1], 'Forest') && inH(d.gs[1], 'Forest') && inH(d.gs[1], 'Island'))), r.log.join(' ') + (r.desync || '') + (r.hang ? ' HANG' : ''));
      } catch (e) { check(c.n + ' remote s1 (threw)', false, String(e.stack).split('\n').slice(0, 3).join(' | ')); }
    }
  }
  X.done();
})();
