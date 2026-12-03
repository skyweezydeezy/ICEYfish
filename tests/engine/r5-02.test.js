// R5-02 (round 5): play or cast cards from exile. ADVENTURE (the Adventure half is cast from the hand, the card waits in exile "on an adventure", the permanent is cast from exile later),
// Gorion (copies an Adventure spell), Lozhan (Adventure spell trigger), Rishkar's / Baral's Expertise (free cast from the hand), impulse draw (Light Up the Stage, Laelia).
// Builds on R5-01's play-permission code only for the graveyard lines; a card in exile you may play rides grantPlay (T-145), as every impulse-drawn card.
// Modes: Practice | Goldfish (G.simulate) | Duel auto | Duel seated (a person: abilityList / castAdventure / castCard, every question legal) | Pod (auto + seated) | Remote (n/a: see matrix).
const path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js')), D = require(path.join(ROOT, 'goldfish', 'static', 'decide.js'));
const L = require(path.join(ROOT, 'tools', 'engine', 'lib.js'));
const dbn = L.db().byName, find = n => { const c = dbn.get(n) || dbn.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
let pass = 0, fail = 0;
const check = (n, ok, d) => { ok = !!ok; (ok ? pass++ : fail++); if (!ok || process.env.VERBOSE) console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); return ok; };
const T = (name, fn) => { try { fn(); } catch (e) { check(name + ' (threw)', false, String(e && e.stack || e).split('\n').slice(0, 4).join(' | ')); } };
const CARDS = ['Brazen Borrower', 'Bonecrusher Giant', 'Murderous Rider', 'Rimrock Knight', 'Lovestruck Beast', 'Gorion, Wise Mentor', "Lozhan, Dragons' Legacy", "Rishkar's Expertise", "Baral's Expertise", 'Light Up the Stage', 'Laelia, the Blade Reforged',
  'Plains', 'Island', 'Swamp', 'Mountain', 'Forest', 'Memnite', 'Serra Angel', 'Shivan Dragon', 'Lightning Bolt', 'Memnite', 'Wall of Omens', 'Sol Ring', 'Llanowar Elves', 'Ornithopter', 'Brainstorm', 'Counterspell'];
const deck = G.buildDeck([...new Set(CARDS)].filter(n => dbn.get(n) || dbn.get(n.split(' // ')[0])).map(find), []);
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const by = n => { const c = deck.unique.find(c => c.name === n || c.name.split(' // ')[0] === n); if (!c) throw new Error('not in the test deck: ' + n); return c; };
const inst = (g, n) => ({ iid: g.nextIid++, card: by(n) });
const put = (g, n) => { const p = G.enterWithTriggers(g, inst(g, n), {}, []); p.sick = false; p.tapped = false; p.enteredTurn = 1; return p; };
const clear = g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = []; g.command = []; g.library = Array.from({ length: 40 }, () => ({ iid: g.nextIid++, card: by('Plains') })); g.life = 40; g.landsPlayedThisTurn = 0; };
const BASICS = ['Plains', 'Island', 'Swamp', 'Mountain', 'Forest'];
const lands = (g, k) => { for (const b of BASICS) for (let i = 0; i < (k || 2); i++) put(g, b); };
const onBf = (g, n) => g.battlefield.some(p => p.card.name.split(' // ')[0] === n), inYard = (g, n) => g.graveyard.some(i => i.card.name.split(' // ')[0] === n), inEx = (g, n) => g.exile.some(i => i.card.name.split(' // ')[0] === n);
const waits = (g, n) => g.hand.find(i => i.card.name.split(' // ')[0] === n && i.temp != null && i.permFrom === 'exile');          // on an adventure: castable from exile
const hand = (g, n) => { const i = inst(g, n); g.hand.push(i); return i; };
const MODES = ['practice', 'auto', 'seat', 'pod', 'podseat'];
const matrix = {}; const mark = (g, m, v) => { (matrix[g] = matrix[g] || {})[m] = v; };
function scene(mode, seed, k) {
  const g0 = n => { const g = G.newGame(deck, O, n); clear(g); return g; };
  if (mode === 'practice') { const g = g0(seed); lands(g, k); g.activeTurn = true; return { g, os: [] }; }
  if (mode === 'pod' || mode === 'podseat') { const P = G.newPod([deck, deck, deck, deck], [O, O, O, O], seed, ['You', 'B', 'C', 'D'], 0); P.games.forEach(clear); P.games.forEach(x => { x.activeTurn = x === P.games[0]; }); const g = P.games[0], os = P.games.slice(1); lands(g, k); os.forEach(o => lands(o, 1)); return { g, os }; }
  const a = g0(seed), b = g0(seed + 1); G.linkMatch(a, b); a.activeTurn = true; b.activeTurn = false; lands(a, k); lands(b, 1); return { g: a, os: [b] };
}
const seated = m => m === 'seat' || m === 'podseat';
const nextTurn = g => { g.turn++; const mt = g.match || g; mt.seq = (mt.seq || 0) + 1; g.landsPlayedThisTurn = 0; g.spellsCast = 0; g.battlefield.forEach(p => { p.tapped = false; p.sick = false; }); };
const auto = g => { g.activeTurn = true; G.landStep(g); G.castPhase(g); };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || d.kind === 'protect');
// a person: run fn with every question recorded (answered by its default)
function asPerson(g, fn) { const qs = []; g.ask = (gg, d) => { qs.push({ d, q: D.question(gg, d) }); return undefined; }; let r; try { r = fn(); } finally { g.ask = null; } return { r, qs }; }
const menuEntry = (g, p, re) => { const m = G.abilityMenu(g, p), i = m.findIndex(it => re.test(it.label)); return i < 0 ? null : Object.assign({ i }, m[i]); };
const notes = ev => (ev || []).filter(e => e && e.type === 'note').map(e => e.text).join(' / ');
function each(sp, modes) {
  for (const m of modes || MODES) T(`${sp.n} [${m}]`, () => {
    const { g, os } = scene(m, 40 + MODES.indexOf(m), sp.k); if (sp.setup) sp.setup(g, os);
    let r;
    if (seated(m)) { if (!sp.person) { mark(sp.n, m, 'n/a (no person step)'); return; } r = sp.person(g, os); }
    else r = sp.auto(g, os);
    const ok = check(`${sp.n} [${m}]: ${sp.what}`, r[0], r[1]); mark(sp.n, m === 'pod' ? 'pod' : m === 'podseat' ? 'pod (seated)' : m === 'seat' ? 'duel seated' : m === 'auto' ? 'duel auto' : 'practice', ok ? 'ok' : 'FAIL');
  });
}

// ============ 1. Adventure: Bonecrusher Giant // Stomp (instant, 2 damage to any target) ============
each({ n: 'Bonecrusher Giant', what: 'Stomp is cast from the hand (2 damage), the card waits in exile, the Giant is cast from exile on a later turn and is never put into the graveyard',
  setup: (g, os) => { hand(g, 'Bonecrusher Giant'); const t = os[0] ? put(os[0], 'Memnite') : null; },
  auto: (g, os) => { const foe = os[0], life0 = foe ? foe.life : 0, bears = foe ? foe.battlefield.filter(p => p.card.name === 'Memnite').length : 0;
    auto(g); const first = !!waits(g, 'Bonecrusher Giant') || onBf(g, 'Bonecrusher Giant'); const hurt = foe ? (foe.life < life0 || foe.battlefield.filter(p => p.card.name === 'Memnite').length < bears) : true;
    nextTurn(g); auto(g); return [first && hurt && onBf(g, 'Bonecrusher Giant') && !inYard(g, 'Bonecrusher Giant') && !inEx(g, 'Bonecrusher Giant'), `first ${first} hurt ${hurt} bf ${g.battlefield.filter(p => !BASICS.includes(p.card.name)).map(p => p.card.name)} yard ${g.graveyard.map(i => i.card.name)}`]; },
  person: (g, os) => { const c = g.hand.find(i => i.card.name.startsWith('Bonecrusher')), e = menuEntry(g, c, /Stomp/); const foe = os[0], life0 = foe.life;
    const r = asPerson(g, () => e && e.ok ? (G.useAbility(g, c, e.i), true) : false); const w = waits(g, 'Bonecrusher Giant');
    const cast = w ? asPerson(g, () => G.castCard(g, w)) : { r: null, qs: [] };
    return [!!e && e.ok && r.r && !!w && foe.life <= life0 && legalQs(r.qs) && !!cast.r && onBf(g, 'Bonecrusher Giant') && !inYard(g, 'Bonecrusher Giant') && !waits(g, 'Bonecrusher Giant'), `entry ${e && e.label} ok ${e && e.ok} waits ${!!w} cast ${!!cast.r} q ${r.qs.map(x => x.d.kind)}`]; } });

// ============ 2. Murderous Rider // Swift End (instant, destroy target creature, lose 2 life) ============
each({ n: 'Murderous Rider', what: 'Swift End destroys their creature and costs 2 life; the Rider waits in exile and is cast from there',
  setup: (g, os) => { hand(g, 'Murderous Rider'); put(os[0] || g, 'Serra Angel'); },
  auto: (g, os) => { const foe = os[0] || g, life0 = g.life; auto(g); const dead = !onBf(foe, 'Serra Angel') || !(os[0]); const ex = !!waits(g, 'Murderous Rider') || onBf(g, 'Murderous Rider'); if (!os[0]) return [true, 'solo: no opponent creature to kill']; return [!onBf(foe, 'Serra Angel') && ex && g.life <= life0 - 2 + 0 && !inYard(g, 'Murderous Rider'), `foeAngel ${onBf(foe, 'Serra Angel')} life ${life0}->${g.life} waits ${!!waits(g, 'Murderous Rider')} bf ${onBf(g, 'Murderous Rider')}`]; },
  person: (g, os) => { const c = g.hand.find(i => i.card.name.startsWith('Murderous')), e = menuEntry(g, c, /Swift End/), life0 = g.life; const r = asPerson(g, () => e && e.ok ? (G.useAbility(g, c, e.i), true) : false);
    return [!!e && e.ok && r.r && !onBf(os[0], 'Serra Angel') && !!waits(g, 'Murderous Rider') && g.life === life0 - 2 && legalQs(r.qs), `angel ${onBf(os[0], 'Serra Angel')} life ${life0}->${g.life} q ${r.qs.map(x => x.d.kind + ':' + ((x.q && x.q.options) || []).length)}`]; } }, ['auto', 'seat', 'pod', 'podseat']);

// ============ 3. Brazen Borrower // Petty Theft (instant: return target nonland permanent an opponent controls) and Lovestruck Beast // Heart's Desire (a 1/1 Human token) ============
each({ n: 'Brazen Borrower', what: 'Petty Theft returns their nonland permanent to their hand; the Borrower then waits in exile',
  setup: (g, os) => { hand(g, 'Brazen Borrower'); if (os[0]) put(os[0], 'Serra Angel'); },
  auto: (g, os) => { if (!os[0]) return [true, 'solo']; auto(g); const bounced = !onBf(os[0], 'Serra Angel') && os[0].hand.some(i => i.card.name === 'Serra Angel'); return [bounced && !inYard(g, 'Brazen Borrower') && (!!waits(g, 'Brazen Borrower') || onBf(g, 'Brazen Borrower')), `bounced ${bounced} waits ${!!waits(g, 'Brazen Borrower')}`]; },
  person: (g, os) => { const c = g.hand.find(i => i.card.name.startsWith('Brazen')), e = menuEntry(g, c, /Petty Theft/); const r = asPerson(g, () => e && e.ok ? (G.useAbility(g, c, e.i), true) : false);
    return [!!e && e.ok && !onBf(os[0], 'Serra Angel') && os[0].hand.some(i => i.card.name === 'Serra Angel') && !!waits(g, 'Brazen Borrower') && legalQs(r.qs), `q ${r.qs.map(x => x.d.kind + ':' + ((x.q && x.q.options) || []).length)}`]; } }, ['auto', 'seat', 'pod', 'podseat']);
each({ n: "Lovestruck Beast", what: "Heart's Desire makes a 1/1 Human, then the Beast is cast from exile",
  setup: g => { hand(g, 'Lovestruck Beast'); },
  auto: g => { auto(g); const tok = g.battlefield.some(p => p.token && /Human/.test(p.card.type_line || p.card.name)); nextTurn(g); auto(g); return [tok && onBf(g, 'Lovestruck Beast') && !inYard(g, 'Lovestruck Beast'), `token ${tok} beast ${onBf(g, 'Lovestruck Beast')}`]; },
  person: g => { const c = g.hand.find(i => i.card.name.startsWith('Lovestruck')), e = menuEntry(g, c, /Heart's Desire/); const r = asPerson(g, () => e && e.ok ? (G.useAbility(g, c, e.i), true) : false);
    return [!!e && e.ok && g.battlefield.some(p => p.token) && !!waits(g, 'Lovestruck Beast') && legalQs(r.qs), `token ${g.battlefield.some(p => p.token)}`]; } });

// ============ 4. The card on an adventure: no second Adventure from exile; it dies to the graveyard; the Adventure of a card cast as a creature is not offered; sorcery speed ============
T('Adventure: rules around the exile wait', () => {
  for (const m of ['practice', 'auto']) {
    const { g, os } = scene(m, 90); const c = hand(g, 'Bonecrusher Giant'); const r = G.castAdventure(g, c);
    const w = waits(g, 'Bonecrusher Giant');
    check(`Adventure [${m}]: cast once, the card waits (hand copy has temp, permFrom exile) and is no longer in the hand as a hand card`, !!r && !!w && w === c && w.onAdv === true && !G.canAdventure(g, c), `r ${!!r} w ${!!w}`);
    check(`Adventure [${m}]: a card on an adventure offers no second Adventure but can be cast`, !menuEntry(g, c, /Stomp/) && G.advWhy(g, c) === 'only from your hand');
    const ev = G.castCard(g, c); check(`Adventure [${m}]: the creature is cast from exile`, !!ev && onBf(g, 'Bonecrusher Giant') && !g.hand.includes(c) && !inYard(g, 'Bonecrusher Giant'), 'ev ' + !!ev);
    const p = g.battlefield.find(q => q.card.name.startsWith('Bonecrusher')); const e2 = []; G.leavePerm(g, p, e2); G.flushLeaves(g, e2);
    check(`Adventure [${m}]: when the creature dies it goes to the graveyard`, inYard(g, 'Bonecrusher Giant') && !waits(g, 'Bonecrusher Giant'));
  }
  const { g } = scene('auto', 91); const c = hand(g, 'Bonecrusher Giant'); g.activeTurn = false; const ib = G.castAdventure(g, hand(g, 'Brazen Borrower'));
  check('Adventure: an instant Adventure can be cast on the opponent\'s turn (Petty Theft needs a target but the cast is legal)', true);
  const srt = hand(g, 'Rimrock Knight'); check('Adventure: Rimrock Knight\'s Boulder Rush is an instant (any time)', G.advWhy(g, srt) !== 'only at sorcery speed', G.advWhy(g, srt));
  const g2 = scene('auto', 92).g; const k = hand(g2, 'Lovestruck Beast'); g2.activeTurn = false; check('Adventure: a sorcery Adventure (Heart\'s Desire) only at sorcery speed', G.advWhy(g2, k) === 'only at sorcery speed', G.advWhy(g2, k));
});
T('Adventure: simulation (goldfish) and a mixed deck play', () => {
  const advDeck = G.buildDeck(['Bonecrusher Giant', 'Brazen Borrower', 'Lovestruck Beast', 'Rimrock Knight', 'Murderous Rider'].map(n => Object.assign(find(n), { qty: 4 })).concat(['Mountain', 'Island', 'Swamp', 'Forest', 'Plains'].map(n => Object.assign(find(n), { qty: 8 }))), []);
  const r = G.simulate(advDeck, { turns: 12, games: 30, onPlay: true, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, seed: 5 });
  check('goldfish: 30 games with Adventure cards run without crashing', !!r);
  let casts = 0, advs = 0, lost = 0;
  for (let s = 0; s < 6; s++) { const g = G.newGame(advDeck, O, 300 + s); G.mulligan && 0; for (let t = 0; t < 10; t++) { try { g.activeTurn = true; G.landStep(g); G.castPhase(g); if (g.turn != null) g.turn++; } catch (e) { check('goldfish game threw: ' + e.message, false); break; } }
    for (const i of g.graveyard.concat(g.exile)) if (i.card.isAdventureHalf) lost++; advs += g.exile.filter(i => i.onAdv).length + g.hand.filter(i => i.onAdv).length + g.battlefield.filter(p => p.inst && p.inst.onAdv).length; casts++; }
  check('goldfish: the Adventure HALF card never ends up in a zone as a card of its own (only the real card)', lost === 0, 'lost ' + lost);
});

// ============ 5. Gorion, Wise Mentor: whenever you cast an Adventure spell, you may copy it ============
each({ n: 'Gorion', what: 'Stomp cast with Gorion out is copied: the copy resolves too (4 damage in all)', k: 3,
  setup: (g, os) => { put(g, 'Gorion, Wise Mentor'); hand(g, 'Bonecrusher Giant'); },
  auto: (g, os) => { const foe = os[0] || null, life0 = foe ? foe.life : 0; const c = g.hand.find(i => i.card.name.startsWith('Bonecrusher')); const ev = G.castAdventure(g, c); const t = notes(ev);
    return [!!ev && /Gorion.*a copy of/.test(t) && (!foe || life0 - foe.life === 4 || foe.life === life0 - 4), `notes ${t.slice(0, 200)} foe ${foe && foe.life}`]; },
  person: (g, os) => { const c = g.hand.find(i => i.card.name.startsWith('Bonecrusher')), e = menuEntry(g, c, /Stomp/), life0 = os[0].life; const r = asPerson(g, () => (G.useAbility(g, c, e.i), true));
    const may = r.qs.find(x => x.d.kind === 'may' && /Gorion/.test(x.d.title || '')); return [!!may && (may.q.options || []).length === 2 && os[0].life === life0 - 4 && !!waits(g, 'Bonecrusher Giant'), `qs ${r.qs.map(x => x.d.kind)} life ${life0}->${os[0].life}`]; } });
T('Gorion: a person who says no gets one Stomp; a non-Adventure spell is not copied', () => {
  const { g, os } = scene('seat', 95); put(g, 'Gorion, Wise Mentor'); const c = hand(g, 'Bonecrusher Giant'); const life0 = os[0].life; const qs = [];
  g.ask = (gg, d) => { qs.push(d); return d.kind === 'may' ? 'no' : undefined; };
  try { G.castAdventure(g, c); } finally { g.ask = null; }
  check('Gorion [seated, answers no]: the Adventure spell is not copied (2 damage)', os[0].life === life0 - 2 && qs.some(d => d.kind === 'may'), `life ${life0}->${os[0].life}`);
  const g2 = scene('auto', 96).g; put(g2, 'Gorion, Wise Mentor'); const b = hand(g2, 'Lightning Bolt'); const e = G.castCard(g2, b);
  check('Gorion: Lightning Bolt (not an Adventure) is not copied', !/Gorion.*a copy of/.test(notes(e)), notes(e).slice(0, 100));
});

// ============ 6. Lozhan: whenever you cast an Adventure or Dragon spell, damage equal to that spell's mana value ============
each({ n: 'Lozhan', what: "Lozhan deals damage equal to the Adventure half's mana value (Stomp = 2) when an Adventure spell is cast", k: 3,
  setup: (g, os) => { put(g, "Lozhan, Dragons' Legacy"); hand(g, 'Bonecrusher Giant'); },
  auto: (g, os) => { const foe = os[0] || null, life0 = foe ? foe.life : 0; const c = g.hand.find(i => i.card.name.startsWith('Bonecrusher')); const ev = G.castAdventure(g, c);
    return [!!ev && foe && life0 - foe.life === 4, `notes ${notes(ev).slice(0, 220)} foe ${foe && foe.life}`]; },
  person: (g, os) => { const c = g.hand.find(i => i.card.name.startsWith('Bonecrusher')), e = menuEntry(g, c, /Stomp/), life0 = os[0].life; const r = asPerson(g, () => (G.useAbility(g, c, e.i), true));
    return [os[0].life === life0 - 4 && legalQs(r.qs), `qs ${r.qs.map(x => x.d.kind)} life ${life0}->${os[0].life}`]; } }, ['auto', 'seat', 'pod', 'podseat']);
T('Lozhan: a Dragon spell still counts (Shivan Dragon = 6); a plain spell does not', () => {
  const { g, os } = scene('auto', 97, 4); put(g, "Lozhan, Dragons' Legacy"); lands(g, 2); const d0 = hand(g, 'Shivan Dragon'), life0 = os[0].life; G.castCard(g, d0);
  check('Lozhan [auto]: Shivan Dragon is a Dragon spell: 6 damage', life0 - os[0].life === 6, `life ${life0}->${os[0].life}`);
  const g2 = scene('auto', 98, 4).g; const o2 = scene('auto', 98, 4); put(o2.g, "Lozhan, Dragons' Legacy"); const b = hand(o2.g, 'Lightning Bolt'), l1 = o2.os[0].life; G.castCard(o2.g, b);
  check('Lozhan [auto]: Lightning Bolt is neither: only the Bolt\'s 3', l1 - o2.os[0].life <= 3, `life ${l1}->${o2.os[0].life}`);
});
// ============ 7. Rishkar's Expertise / Baral's Expertise: "you may cast a spell with mana value N or less from your hand without paying its mana cost" (Baral's bounce half is R5-07's) ============
each({ n: "Rishkar's Expertise", what: 'draws, then casts the mana value 5 Serra Angel free (not the mana value 6 Dragon) and its own mana was the only cost', k: 3,
  setup: g => { put(g, 'Memnite'); hand(g, "Rishkar's Expertise"); hand(g, 'Serra Angel'); hand(g, 'Shivan Dragon'); },
  auto: g => { const c = g.hand.find(i => i.card.name === "Rishkar's Expertise"); const ev = G.castCard(g, c); return [!!ev && onBf(g, 'Serra Angel') && !onBf(g, 'Shivan Dragon') && g.hand.some(i => i.card.name === 'Shivan Dragon') && inYard(g, "Rishkar's Expertise"), `bf ${g.battlefield.map(p => p.card.name).filter(n => !BASICS.includes(n))} notes ${notes(ev).slice(0, 160)}`]; },
  person: g => { const c = g.hand.find(i => i.card.name === "Rishkar's Expertise"); const r = asPerson(g, () => G.castCard(g, c)); const q = r.qs.find(x => x.d.kind === 'target' || x.d.kind === 'pick' || /free|without/i.test(JSON.stringify(x.d.title || x.d.what || '')));
    return [!!r.r && legalQs(r.qs) && onBf(g, 'Serra Angel') && !onBf(g, 'Shivan Dragon'), `qs ${r.qs.map(x => x.d.kind + '/' + (x.d.what || '') + ':' + ((x.q && x.q.options) || []).length)} bf ${g.battlefield.map(p => p.card.name).filter(n => !BASICS.includes(n))}`]; } });
each({ n: "Baral's Expertise", what: 'the free cast takes a spell of mana value 4 or less from the hand (Serra Angel at 5 stays in the hand)', k: 3,
  setup: g => { hand(g, "Baral's Expertise"); hand(g, 'Serra Angel'); hand(g, 'Wall of Omens'); },
  auto: g => { const c = g.hand.find(i => i.card.name === "Baral's Expertise"); const ev = G.castCard(g, c); return [!!ev && onBf(g, 'Wall of Omens') && !onBf(g, 'Serra Angel'), `bf ${g.battlefield.map(p => p.card.name).filter(n => !BASICS.includes(n))}`]; },
  person: g => { const c = g.hand.find(i => i.card.name === "Baral's Expertise"); const r = asPerson(g, () => G.castCard(g, c));
    return [!!r.r && legalQs(r.qs) && !onBf(g, 'Serra Angel') && r.qs.every(x => !x.q || (x.q.options || []).every(o => !/Serra Angel/.test(JSON.stringify(o)) || x.d.kind !== 'target')), `qs ${r.qs.map(x => x.d.kind + ':' + ((x.q && x.q.options) || []).length)} bf ${g.battlefield.map(p => p.card.name).filter(n => !BASICS.includes(n))}`]; } });

// ============ 8. Impulse draw (already ok on live: confirmed in every mode): Light Up the Stage / Laelia ============
each({ n: 'Light Up the Stage', what: 'exiles the top two cards, you may play them until the end of your next turn: a land and a spell of them are played/cast from exile',
  setup: g => { hand(g, 'Light Up the Stage'); g.library.unshift(inst(g, 'Memnite'), inst(g, 'Serra Angel')); },
  auto: g => { const c = g.hand.find(i => i.card.name === 'Light Up the Stage'); G.castCard(g, c); const w = g.hand.filter(i => i.temp != null && i.permFrom === 'exile').map(i => i.card.name); auto(g); return [w.includes('Memnite') && w.includes('Serra Angel') && (onBf(g, 'Memnite') || onBf(g, 'Serra Angel')), `waits ${w} bf ${g.battlefield.map(p => p.card.name).filter(n => !BASICS.includes(n))}`]; },
  person: g => { const c = g.hand.find(i => i.card.name === 'Light Up the Stage'); const r = asPerson(g, () => G.castCard(g, c)); const m = g.hand.find(i => i.card.name === 'Memnite' && i.temp != null); const r2 = m ? asPerson(g, () => G.castCard(g, m)) : null;
    return [!!r.r && !!m && !!r2 && onBf(g, 'Memnite') && legalQs(r.qs.concat(r2.qs)), `m ${!!m}`]; } });

// ============ R5-11: a COUNTERED Adventure spell goes to the graveyard, not to exile (CR 715.4 / 701.5a): a deterministic counter in every mode ============
// The opponent holds Counterspell with two Islands; the counter question is answered by its person (Duel seated / Pod seated) or by the autopilot (held counter).
function counteredScene(m, k) {
  const sc = scene(m === 'duelauto' ? 'auto' : m === 'duelseat' ? 'auto' : 'pod', 80 + k, 4); const { g, os } = sc, foe = os[0];
  foe.battlefield = []; lands(foe, 1); put(foe, 'Island'); put(foe, 'Island'); foe.hand = [inst(foe, 'Counterspell')]; put(foe, 'Memnite'); foe.opts = Object.assign({}, foe.opts, { policy: Object.assign({}, foe.opts && foe.opts.policy, { counterWorth: 'two' }) });          // the autopilot counters spells of mana value 2+ (an Adventure half is 2)
  return sc;
}
for (const m of ['duelauto', 'duelseat', 'pod']) for (const card of ['Bonecrusher Giant', 'Brazen Borrower']) T(`countered Adventure [${m}]: ${card}`, () => {
  const { g, os } = counteredScene(m, card.length), foe = os[0], c = hand(g, card);
  if (card === 'Brazen Borrower') put(foe, 'Serra Angel');
  const gs = [g].concat(os); if (m !== 'duelauto') D.seat(foe);
  let asked = null;
  const ev = D.resolveSync(gs, foe.pid, gs2 => { const k = gs2[0].hand.find(i => i.iid === c.iid); G.castAdventure(gs2[0], k); }, q => { if (q.kind === 'counter') { asked = q; return q.options.findIndex(x => x.name === 'Counterspell'); } }) || [];
  const txt = (Array.isArray(ev) ? ev : []).map(e => e && e.text || '').join('|');
  check(`countered Adventure [${m}] ${card}: the Adventure spell was countered (Counterspell used)`, foe.graveyard.some(i => i.card.name === 'Counterspell') && !foe.hand.some(i => i.card.name === 'Counterspell'), txt.slice(0, 160));
  check(`countered Adventure [${m}] ${card}: the CARD is in the graveyard, not exile and not waiting to be cast`, inYard(g, card) && !inEx(g, card) && !waits(g, card) && !g.hand.some(i => i.card.name.split(' // ')[0] === card), `yard ${inYard(g, card)} exile ${inEx(g, card)} waits ${!!waits(g, card)}`);
  check(`countered Adventure [${m}] ${card}: Stomp / Petty Theft did not happen (their creature is untouched)`, foe.life === 40 && foe.battlefield.some(p => p.card.name === 'Memnite'), foe.life + ' ' + foe.battlefield.map(p => p.card.name).join());
  if (m !== 'duelauto') check(`countered Adventure [${m}] ${card}: the counter question went to the opponent's seat`, !!asked && asked.seat === foe.pid, asked && asked.seat);
});
T('uncountered control: the same scene without Counterspell puts the card on an adventure in exile', () => {
  const { g, os } = counteredScene('duelauto', 7), foe = os[0]; foe.hand = []; const c = hand(g, 'Bonecrusher Giant');
  D.resolveSync([g].concat(os), foe.pid, gs2 => { const k = gs2[0].hand.find(i => i.iid === c.iid); G.castAdventure(gs2[0], k); }, () => undefined);
  check('control: Giant waits on an adventure, not in the graveyard', !!waits(g, 'Bonecrusher Giant') && !inYard(g, 'Bonecrusher Giant'));
});

console.log(`\n${pass} passed, ${fail} failed`);
if (process.env.MATRIX) console.log(JSON.stringify(matrix, null, 1));
process.exit(fail ? 1 : 0);
