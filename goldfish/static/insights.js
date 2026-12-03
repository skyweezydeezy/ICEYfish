/* ICEYfish - Game insights: live numbers for the Practice table (desktop only).
   Part 1 (works in Node too, tests/engine/insights.test.js): what the library holds, the odds of the next draws, the combos still within reach, and a forward
   simulation of the current position. Part 2 (the page only): the panel in the free bottom-right corner of the table.

   Accuracy rules:
   - The library is used as counts (how many lands, how many copies of a card), never in its order: the cards on top are unknown. The forward simulation puts
     the library in a canonical order (by card id) and shuffles it with a fresh seed, so it gives the same numbers whatever order the real library is in.
   - The odds reuse the Odds tab's functions: Goldfish.hyperAtLeast (one kind of card) and Combos.allSeen / Combos.anySeen (a whole combo).
   - The forward simulation plays a COPY of the game (remember.js packs and unpacks it) with the autopilot. The real game, its random generator and its
     library are never touched. */
(function (root) {
  'use strict';
  const req = n => { try { return typeof require !== 'undefined' ? require(n) : null; } catch (e) { return null; } };
  const lib = () => ({ G: root.Goldfish || req('./sim.js'), C: root.Combos || req('./combos.js'), R: root.__isfRemember || req('./remember.js') });
  const front = n => String(n).split(' // ')[0];
  const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  // ---------- Part 1: the numbers ----------
  // What the library holds, as counts. Nothing here depends on the order of g.library.
  function libraryFacts(g) {
    const byName = new Map(); let lands = 0, creatures = 0;
    for (const i of g.library) {
      const a = i.card.a || {};
      if (a.isLand) lands++; else if (a.isCreature) creatures++;
      const n = front(i.card.name); byName.set(n, (byName.get(n) || 0) + 1);
    }
    const N = g.library.length, total = g.deck && g.deck.library ? g.deck.library.length : N;
    return { N, lands, creatures, other: N - lands - creatures, byName, seen: Math.max(0, total - N), total };
  }
  const isLandPerm = p => !!p.asLand;
  // lands next turn: the lands on the battlefield, the land still to be played this turn (if the drop is unused and a land is in hand), and the drop for next
  // turn: a spare land in hand makes it certain, otherwise it is the chance the next draw is a land
  function landsNext(g, f) {
    const G = lib().G, onField = g.battlefield.filter(isLandPerm).length;
    const inHand = g.hand.filter(i => i.card.a && i.card.a.isLand).length;
    const used = !!(g.landsPlayedThisTurn || g.landThisTurn), now = used ? 0 : Math.min(1, inHand), spare = inHand - now;
    const pDraw = f.N ? G.hyperAtLeast(f.N, f.lands, 1, 1) : 0, sure = spare >= 1;
    return { onField, inHand, sure, pDraw, expected: onField + now + (sure ? 1 : pDraw) };
  }
  // Which combos of the deck are within reach. combos: Combos.find(...).included rows. A card counts as in place when it is in the hand, on the battlefield or in
  // the command zone; a card in the graveyard or exile cannot be drawn (library copies 0), so a combo missing one is out of reach by natural draws.
  function comboStatus(g, combos, f) {
    const { C } = lib(), have = new Set();
    for (const z of [g.hand, g.command]) for (const i of z) have.add(front(i.card.name));
    for (const p of g.battlefield) have.add(front(p.card.name));
    const rows = [];
    for (const c of combos || []) {
      const missing = [], placed = [];
      for (const n of c.cards) { const fn = front(n); if (have.has(fn)) placed.push(n); else if (!missing.includes(n)) missing.push(n); }
      const qs = missing.map(n => f.byName.get(front(n)) || 0);
      rows.push({ combo: c, group: C.groupOf(c), placed, missing, qs, reachable: qs.every(q => q > 0), ready: missing.length === 0 });
    }
    return rows;
  }
  // the numbers of a set of combo rows: the odds of completing one with the next draws (ns = draws), and the chance a draw is one of their missing pieces
  function comboOdds(g, rows, f, ns) {
    const { G, C } = lib(), live = rows.filter(r => r.reachable);
    const ready = live.filter(r => r.ready).length;
    const pieces = new Map(); for (const r of live) r.missing.forEach((n, i) => pieces.set(front(n), r.qs[i]));
    const K = [...pieces.values()].reduce((a, b) => a + b, 0);
    const piece = ns.map(n => (f.N && K ? G.hyperAtLeast(f.N, K, Math.min(n, f.N), 1) : 0));
    const sets = live.map(r => r.missing.map(front));
    const any = live.length ? C.anySeen(f.N, sets, n => pieces.get(n) || 1, ns, { maxExact: 14, samples: 20000, seed: 7 }) : { p: ns.map(() => 0), exact: true, err: ns.map(() => 0) };
    const best = live.filter(r => !r.ready).sort((a, b) => a.missing.length - b.missing.length || b.combo.popularity - a.combo.popularity)[0] || null;
    return { combos: rows.length, live: live.length, ready, K, piece, complete: any.p, exact: any.exact, err: any.err, closest: best };
  }

  // ---------- the forward simulation ----------
  // finish the turn the game is in with the autopilot (the same steps as the Autopilot turn button: land, spells and abilities, combat, second main, end step)
  function finishTurn(g) {
    const G = lib().G;
    if (g.turn === 0) return;
    if (!g.turnDone) {
      if (!g.landThisTurn && !g.landsPlayedThisTurn) G.landStep(g);
      G.comboLines(g, []);
      G.castPhase(g);
      G.comboLines(g, []);
      if (!G.matchOver(g) && g.killTurn == null) { if (!g.combatDone) G.combat(g); }
      if (!G.matchOver(g) && g.killTurn == null) G.postCombat(g);
    }
    if (g.endedTurn !== g.turn) G.endTurn(g);          // a replayed sample (Simulate -> Practice) was ended by playTurn already: its end step must not run twice
  }
  // one sample: a copy of the game with the unknown library shuffled with this seed; play the rest of this turn and `horizon` more turns; the turn it died on, or null
  function sampleOnce(data, deck, seed, horizon) {
    const { G, R } = lib();
    const g = R.unpackGame(data, deck, G.mulberry32).g;
    g.rnd = G.mulberry32(seed >>> 0);
    g.library.sort((a, b) => a.iid - b.iid);          // a canonical order, so the real order is never read
    G.shuffle(g.library, g.rnd);
    const t0 = g.turn;
    if (g.killTurn == null) finishTurn(g);
    for (let t = 0; t < horizon && g.killTurn == null; t++) { G.playTurn(g); for (let k = 0; g.extraTurns > 0 && k < 6 && g.killTurn == null; k++) { g.extraTurns--; G.playTurn(g); } }
    return { kill: g.killTurn, from: t0 };
  }
  // an incremental run: step(ms) plays samples for about ms milliseconds; cancel() stops it. o: { samples, horizon, seed }
  function forward(g, o) {
    o = o || {};
    const { R } = lib(), deck = g.deck, n = o.samples || 160, horizon = o.horizon || 4, seed = (o.seed == null ? 12345 : o.seed) >>> 0;
    const data = R.packGame({ g }, deck);
    const run = { n, horizon, turn: g.turn, kills: [], errors: 0, done: false, cancelled: false, firstError: null,
      step(ms) {
        const t0 = now();
        while (!run.done && !run.cancelled && (ms == null || now() - t0 < ms)) {
          const i = run.kills.length + run.errors;
          try { run.kills.push(sampleOnce(data, deck, (seed + i * 7919) >>> 0, horizon).kill); } catch (e) { run.errors++; if (!run.firstError) run.firstError = String(e && e.stack || e); }
          if (run.kills.length + run.errors >= n) run.done = true;
        }
        return run;
      },
      cancel() { run.cancelled = true; } };
    return run;
  }
  const forwardSync = (g, o) => forward(g, o).step(null);
  // what the samples say. kills: the turn each one died on (null: not within the horizon).
  function killSummary(kills, turn, horizon) {
    const n = kills.length, last = turn + horizon, out = { n, turn, horizon, byTurn: [], none: 0, median: null, p10: null, p90: null };
    if (!n) return Object.assign(out, { pThis: 0, pNext: 0, errThis: 0, errNext: 0 });
    const share = t => kills.filter(k => k != null && k <= t).length / n, margin = p => 1.96 * Math.sqrt(p * (1 - p) / n);
    for (let t = turn; t <= last; t++) out.byTurn.push({ turn: t, p: kills.filter(k => k === t).length / n, cum: share(t) });
    out.none = kills.filter(k => k == null || k > last).length / n;
    out.pThis = share(turn); out.pNext = share(turn + 1); out.errThis = margin(out.pThis); out.errNext = margin(out.pNext);
    const at = q => { for (const b of out.byTurn) if (b.cum >= q) return b.turn; return null; };
    out.median = at(0.5); out.p10 = at(0.1); out.p90 = at(0.9);
    return out;
  }
  // the median kill turn of the Simulate tab's run (res.kill[t - 1] = the share killed on turn t; the last entry = never), or null
  function deckMedian(res) {
    if (!res || !res.kill) return null;
    let acc = 0; for (let t = 1; t < res.kill.length; t++) { acc += res.kill[t - 1]; if (acc >= 0.5) return t; }
    return null;
  }
  // a line of what the game has done so far: damage dealt to the opponent at the end of each turn, then now
  function damageTrend(g) {
    const out = (g.turns || []).map(t => t.damage || 0); out.push(g.damage || 0); return out;
  }
  function quick(g, combos) {
    const f = libraryFacts(g), ln = landsNext(g, f), rows = comboStatus(g, combos, f);
    const fin = rows.filter(r => r.group === 'win' || r.group === 'damage'), focus = fin.length ? fin : rows;
    return { turn: g.turn, f, land: ln, finisher: !!fin.length, combo: rows.length ? comboOdds(g, focus, f, [1, 2]) : null,
      oppLeft: Math.max(0, g.opts.oppLife - g.damage), damage: g.damage, trend: damageTrend(g), killed: g.killTurn != null ? g.killTurn : null };
  }

  // what the forecast depends on: a signature of every permanent (counters, summoning sickness, loyalty, attachments, tapped ... every own field except the card itself),
  // so a card-menu change (add a counter, attach an equipment) re-runs the simulation, not only a change in which permanents exist
  const permSig = p => Object.keys(p).filter(k => k !== 'card').map(k => {
    const v = p[k]; if (v == null || typeof v === 'function') return '';
    if (typeof v !== 'object') return k + '=' + v;
    if (v.iid != null) return k + '=#' + v.iid;
    try { return k + '=' + JSON.stringify(v, (kk, x) => (kk !== '' && x && typeof x === 'object' && x.iid != null ? '#' + x.iid : x)); } catch (e) { return k + '=?'; }
  }).join(',');
  function keyOf(g) {
    return [g.turn, g.damage, g.life, g.killTurn, g.library.length, g.hand.map(i => i.iid).join(','), g.battlefield.map(permSig).join(';'), g.graveyard.length, g.exile.length, g.landsPlayedThisTurn, !!g.turnDone, g.endedTurn].join('|');
  }

  const api = { keyOf, permSig, libraryFacts, landsNext, comboStatus, comboOdds, finishTurn, sampleOnce, forward, forwardSync, killSummary, deckMedian, damageTrend, quick };
  root.Insights = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;

  // ---------- Part 2: the panel (the page only) ----------
  if (typeof document === 'undefined') return;
  const MQ = '(min-width: 1100px) and (pointer: fine)';
  const $ = s => document.querySelector(s);
  let panel = null, comboCache = null, lastKey = '', run = null, timer = 0, tickT = 0, shown = false, q = null, sum = null, open = false;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const pct = p => (p >= 0.995 ? '100%' : p > 0 && p < 0.005 ? '<1%' : Math.round(p * 100) + '%');
  const desktop = () => window.matchMedia && window.matchMedia(MQ).matches && !document.body.classList.contains('tfocus');
  const state = () => window.__isf;

  // the deck's known combos (Commander Spellbook snapshot), looked up once per deck
  async function combosFor(deck) {
    if (comboCache && comboCache.deck === deck) return comboCache.rows;
    const A = window.__isfApi; let rows = [];
    try { const db = A && A.comboDb ? await A.comboDb() : null; if (db && window.Combos) rows = window.Combos.find(db, deck.unique.map(c => c.name), A.deckIdentity(deck)).included; } catch (e) { rows = []; }
    comboCache = { deck, rows }; return rows;
  }

  function build() {
    if (panel) return panel;
    const tm = $('.table-main'); if (!tm) return null;
    panel = document.createElement('aside'); panel.id = 'insights'; panel.className = 'insights'; panel.setAttribute('aria-label', 'Game insights'); panel.hidden = true;
    panel.innerHTML = '<div class="ins-head"><b>Game insights</b><span class="ins-sub"></span><button type="button" class="ins-i" aria-expanded="false" title="How each number is worked out"><svg class="fa" data-icon="circle-info" aria-hidden="true"><use href="#fa-circle-info"></use></svg></button></div>'
      + '<div class="ins-rows"></div><div class="ins-chart"></div><div class="ins-fold" hidden></div>';
    tm.appendChild(panel);
    panel.querySelector('.ins-i').addEventListener('click', () => { open = !open; panel.querySelector('.ins-i').setAttribute('aria-expanded', open ? 'true' : 'false'); panel.classList.toggle('ins-open', open); paint(); });
    return panel;
  }

  // the free rectangle, in the bottom-right of the table: either right of the hand (as far down as the table goes), or, when the hand takes the width, just above
  // the hand. Either one grows upward over battlefield rows while their cards stop left of it; the largest one that leaves room is used.
  function place() {
    const tm = $('.table-main'), hz = $('#zHand'); if (!panel || !tm || !hz) return false;
    const mr = tm.getBoundingClientRect(), hr = hz.getBoundingClientRect(), cards = [...hz.querySelectorAll('.mtg')].map(e => e.getBoundingClientRect());
    const handRight = cards.length ? Math.max(...cards.map(c => c.right)) : hr.left + hr.width * 0.3, right = mr.right - 6, minLeft = mr.left + mr.width * 0.4, MAXH = 250, MAXW = 330;
    const rows = ['zLands', 'zOther', 'zCreatures'].map(id => { const r = document.getElementById(id); if (!r) return null; const rr = r.getBoundingClientRect(), k = [...r.querySelectorAll('.mtg')].map(e => e.getBoundingClientRect()); return { top: rr.top, right: k.length ? Math.max(...k.map(x => x.right)) + 10 : 0 }; }).filter(Boolean);
    let best = null;
    const tryRect = (left0, bottom, top0, k, beside) => {
      let left = Math.max(left0, minLeft), top = top0;
      for (let j = 0; j < k; j++) { left = Math.max(left, rows[j].right); top = rows[j].top; }
      top = Math.max(top, bottom - MAXH);
      const w = Math.min(MAXW, right - left), h = bottom - top;
      if (w < 130 || h < 96) return;
      const score = w * h * (beside ? 1.2 : 1); if (!best || score > best.score) best = { left: right - w, top, w, h, score };
    };
    for (let k = 0; k <= rows.length; k++) {
      tryRect(handRight + 10, mr.bottom - 6, Math.min(hr.top, mr.bottom - 8), k, true);          // beside the hand
      if (k) tryRect(minLeft, hr.top - 6, hr.top - 6, k);                                    // above the hand
    }
    if (!best) return false;
    panel.style.left = Math.round(best.left - mr.left) + 'px'; panel.style.top = Math.round(best.top - mr.top) + 'px'; panel.style.width = Math.round(best.w) + 'px'; panel.style.height = Math.round(best.h) + 'px';
    panel.classList.toggle('ins-compact', !(best.w >= 230 && best.h >= 190));
    return true;
  }

  function row(label, value, sub, hot, pr) { return `<div class="ins-row${hot ? ' hot' : ''}" data-p="${pr || 1}"><span class="ins-l">${label}</span><span class="ins-v">${value}</span>${sub ? `<span class="ins-s">${sub}</span>` : ''}</div>`; }
  function chart() {
    if (!sum || !sum.n || panel.classList.contains('ins-compact')) return '';
    const bars = sum.byTurn.concat([{ turn: 'later', p: sum.none }]), mx = Math.max(0.05, ...bars.map(b => b.p)), W = 100 / bars.length;
    const dm = state() && state().sim ? Insights.deckMedian(state().sim) : null;
    const cols = bars.map(b => `<span class="ins-col${b.turn === sum.turn + 1 ? ' nxt' : ''}" title="${b.turn === 'later' ? 'later than shown' : 'turn ' + b.turn}: ${pct(b.p)}"><i style="height:${Math.max(b.p > 0 ? 2 : 0, Math.round(b.p / mx * 100))}%"></i><em>${b.turn === 'later' ? '…' : b.turn}</em></span>`).join('');
    const sp = q && q.trend.length > 1 ? (() => { const t = q.trend, m = Math.max(1, ...t, q.damage + q.oppLeft), pts = t.map((v, i) => `${(i / (t.length - 1) * 100).toFixed(1)},${(22 - v / m * 20).toFixed(1)}`).join(' ');
      return `<svg class="ins-spark" data-p="6" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}"/></svg><span class="ins-cap" data-p="6">damage so far, by turn</span>`; })() : '';
    return `<div class="ins-bars" data-p="5" role="img" aria-label="Chance to die on each turn">${cols}</div><span class="ins-cap" data-p="5">chance the goldfish dies on each turn${dm ? ` · deck median T${dm}` : ''}</span>${sp}`;
  }

  function paint() {
    if (!panel || !q) return;
    const g = state().game; if (!g) return;
    const rows = [], compact = panel.classList.contains('ins-compact'), c = q.combo;
    panel.querySelector('.ins-sub').textContent = `turn ${q.turn}`;
    if (q.killed != null) rows.push(row('Goldfish', 'dead', `on turn ${q.killed}`));
    else {
      const k = sum && sum.n ? sum : null;
      const m = k && k.errNext >= 0.005 ? `±${Math.round(k.errNext * 100)} · ` : '';
      rows.push(row('Kill by next turn', k ? pct(k.pNext) : '…', k ? `${m}this turn ${pct(k.pThis)} · ${k.n}${run && !run.done ? '/' + run.n : ''} games` : 'working it out…', k && k.pNext >= 0.5));
      if (k) rows.push(row('Kill turn', k.median != null ? 'T' + k.median : `after T${k.turn + k.horizon}`, k.p10 != null || k.p90 != null ? `10–90%: ${k.p10 != null ? 'T' + k.p10 : '—'} to ${k.p90 != null ? 'T' + k.p90 : 'later'}` : ''));
    }
    rows.push(row('Next draw is a land', pct(q.f.N ? q.f.lands / q.f.N : 0), `${q.f.lands} in ${q.f.N} cards`));
    if (c && c.live) {
      const word = q.finisher ? 'finisher' : 'combo';
      rows.push(row(`Next draw: ${word} piece`, pct(c.piece[0]), `${c.K} card${c.K === 1 ? '' : 's'} left`));
      rows.push(row(`${word[0].toUpperCase() + word.slice(1)} done by next turn`, c.ready ? 'ready' : pct(c.complete[0]), c.ready ? `${c.ready} assembled` : `2 turns: ${pct(c.complete[1])}${c.exact ? '' : ' ±' + Math.round(c.err[1] * 100)}`));
    }
    if (!compact) {
      rows.push(row('Lands next turn', q.land.expected.toFixed(1), q.land.sure ? 'land drop in hand' : `${pct(q.land.pDraw)} to draw one`, false, 4));
      rows.push(row('Library', `${q.f.N}`, `${q.f.lands} lands · ${q.f.creatures} creatures · ${q.f.other} other`, false, 7));
      rows.push(row('Seen so far', `${q.f.seen}`, `of ${q.f.total} cards`, false, 8));
    }
    panel.querySelector('.ins-rows').innerHTML = rows.join('');
    panel.querySelector('.ins-chart').innerHTML = chart();
    const fold = panel.querySelector('.ins-fold'); fold.hidden = !open;
    if (open) fold.innerHTML = '<ul>'
      + '<li><b>Kill by next turn</b>: the autopilot plays a copy of this exact position forward (the rest of this turn and the next turns); the library is unknown, so it is shuffled fresh for each copy and the real next cards are never read. The share of copies where the goldfish is dead by the end of next turn' + (sum ? ` (${sum.n} copies; ± is the 95% margin)` : '') + '. It plays as the autopilot does, not as you would.</li>'
      + '<li><b>Kill turn</b>: the median of those copies, with the 10th and 90th percentile; "later" means past the turns simulated.</li>'
      + '<li><b>Next draw is a land</b>: lands left in the library ÷ cards left (hypergeometric, the same function as the Odds tab).</li>'
      + '<li><b>Combo / finisher piece</b>: cards left in the library that are a missing piece of a known Commander Spellbook combo of this deck (a finisher wins or drains; if there is none, any combo). Cards in hand, on the battlefield and in the command zone count as in place; cards in the graveyard or exile cannot be drawn.</li>'
      + '<li><b>Done by next turn</b>: the chance every missing piece of at least one such combo is drawn within the next 1 (or 2) draws. Natural draws only; mana, timing and tutors are not counted.</li>'
      + '<li><b>Lands next turn</b>: lands on the battlefield, plus a land drop if one waits in hand, else the chance the next draw is a land. Mana rocks and ramp are not counted.</li></ul>';
    if (!open) fit();
  }

  // the panel never scrolls or cuts a line: what does not fit is left out, the least important first (data-p: 1 = always shown)
  function fit() {
    const els = () => [...panel.querySelectorAll('[data-p]')].filter(e => +e.dataset.p >= 4);
    for (let n = 0; n < 12 && panel.scrollHeight > panel.clientHeight + 1; n++) { const l = els().sort((a, b) => b.dataset.p - a.dataset.p)[0]; if (!l) break; const p = l.dataset.p; panel.querySelectorAll(`[data-p="${p}"]`).forEach(e => e.remove()); }
  }
  function cancel() { clearTimeout(timer); clearTimeout(tickT); if (run) run.cancel(); run = null; }
  async function refresh(g, gen) {
    const rows = await combosFor(g.deck); if (gen !== curGen || state().game !== g) return;
    try { q = quick(g, rows); } catch (e) { console.error('insights', e); return; }
    sum = null; place(); paint();
    if (g.killTurn != null) return;
    try { run = forward(g, { samples: 160, horizon: 4, seed: (Math.random() * 4294967296) >>> 0 }); } catch (e) { console.error('insights', e); return; }
    const mine = run, tick = () => {
      if (run !== mine || gen !== curGen) return;
      mine.step(10); sum = killSummary(mine.kills, mine.turn, mine.horizon); paint();
      if (!mine.done) tickT = setTimeout(tick, 16); else if (mine.errors) console.warn('insights: ' + mine.errors + ' samples failed: ' + mine.firstError);
    };
    tickT = setTimeout(tick, 0);
  }
  let curGen = 0;
  function onRender(g) {
    try {
      if (!desktop() || !g) { if (panel) panel.hidden = true; cancel(); lastKey = ''; return; }
      if (!build()) return;
      const fits = place(); panel.hidden = !fits;
      if (!fits) { cancel(); lastKey = ''; return; }
      const key = keyOf(g) + '|' + (panel.classList.contains('ins-compact') ? 'c' : 'f');
      if (key === lastKey) return;
      lastKey = key; cancel(); const gen = ++curGen;
      timer = setTimeout(() => refresh(g, gen), 350);          // after the move settles; every further render cancels this
    } catch (e) { console.error('insights', e); }
  }
  api.onRender = onRender;
  window.addEventListener('resize', () => { if (panel && state() && state().game) { lastKey = ''; onRender(state().game); } });
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('[data-tab]') && panel) { lastKey = ''; setTimeout(() => state().game && onRender(state().game), 80); } });
})(typeof self !== 'undefined' ? self : this);
