/* ICEYfish - Mini games: the tab that holds the Puzzles (puzzle.js), the Ladder and the Tournament.
   Both new games put your loaded deck against the built-in decks, ordered by their rating (decks/ratings.json, tools/rate-decks.js: every built-in
   deck played every other one head to head in the Commander Duel, and a Bradley-Terry fit gives each one number, 1500 = the average deck).
   - Ladder: ten rungs, from the lowest-rated built-in deck to the highest (the King of the Hill). Win a game to climb; a game with no winner is played
     again; two lost games end the run.
   - Tournament: a single-elimination bracket of 8, 16, 32 or 64 decks, seeded by rating, every match best of three (lose two games and you are out).
     Your games are played on the 1v1 table (versus.js V.play); the matches between built-in decks are played by the engine, game by game, with the
     same Duel rules the decks were rated with.
   Saved in localStorage: "isf_ladder" and "isf_cup" (deck files, names and results only), "isf_mg" (the view last open). */
(function () {
  'use strict';
  const G = window.Goldfish, A = window.__isfApi;
  if (!G || !A) return;
  const { esc } = A;
  const $ = s => document.querySelector(s);
  const RUNGS = 25, LIVES = 2, SIZES = [8, 16, 32, 64];
  // The Duel the ratings were played with (tools/lib/fastest.js DUEL_OPTS): a simulated match between two built-in decks uses exactly these rules.
  const DUEL_OPTS = { turns: 25, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, startLife: 40, prioritizeCommander: true, idealLandRatio: 0.42, noMaxHand: false, turnTimer: false, bookCombos: [] };
  const store = {
    get: k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch (e) { return null; } },
    set: (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* blocked */ } },
  };
  const short = n => String(n).replace(/\s*\([^)]*\)\s*$/, '');
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // ---- the tab's three views ------------------------------------------------------------------------------------------------------------
  const views = { puzzle: null, ladder: renderLadder, cup: renderCup };
  function pick(v) {
    if (!(v in views)) v = 'puzzle';
    document.querySelectorAll('#tab-puzzle .mg-pick').forEach(b => { const on = b.dataset.mg === v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    document.querySelectorAll('#tab-puzzle .mg-view').forEach(e => { e.hidden = e.id !== 'mg-' + v; });
    try { localStorage.setItem('isf_mg', v); } catch (e) { /* blocked */ }
    if (views[v]) views[v]().catch(e => { const el = $('#mg-' + v); if (el) el.innerHTML = `<div class="mg-body"><p class="pz-err">Could not open: ${esc(e.message || String(e))}</p></div>`; });
  }
  document.querySelectorAll('#tab-puzzle .mg-pick').forEach(b => b.addEventListener('click', () => pick(b.dataset.mg)));
  const shown = () => { try { return localStorage.getItem('isf_mg') || 'puzzle'; } catch (e) { return 'puzzle'; } };
  new MutationObserver(() => { if (document.body.dataset.view === 'puzzle') pick(shown()); }).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });

  // ---- the ratings and the decks ----------------------------------------------------------------------------------------------------------
  let RATINGS = null;
  const ratings = () => RATINGS || (RATINGS = fetch('decks/ratings.json').then(r => { if (!r.ok) throw new Error('decks/ratings.json: ' + r.status); return r.json(); }).catch(e => { RATINGS = null; throw e; }));
  async function rated() {          // the built-in decks with a rating, lowest first; your own deck (the same commanders) is left out
    const [r] = await Promise.all([ratings(), A.ready]);
    const mine = myCommanders();
    return A.builtins().filter(b => r.decks[b.file]).map(b => Object.assign({ rating: r.decks[b.file].rating, rank: r.decks[b.file].rank, record: r.decks[b.file] }, b))
      .filter(b => !mine || (b.commanders || []).slice().sort().join('|') !== mine).sort((a, b) => a.rating - b.rating);
  }
  const myCommanders = () => { const c = (A.S.cards || []).filter(x => x.commander).map(x => x.name).sort(); return c.length ? c.join('|') : ''; };
  const myDeckName = () => { const c = (A.S.cards || []).filter(x => x.commander).map(x => x.name.split(',')[0]); return c.length ? c.join(' + ') : 'Your deck'; };
  const haveDeck = () => !!(A.S.cards && A.S.cards.length);
  const needDeck = el => { el.innerHTML = `<div class="mg-body"><p class="hint">Load your deck on the <a href="#" data-goto="deck">Build</a> tab first. It plays every game of the Ladder and the Tournament.</p></div>`; };
  const ratingChip = b => `<span class="mg-rt" title="Rating from the built-in round robin: ${b.record.wins} wins, ${b.record.losses} losses, ${b.record.draws} no winner in ${b.record.games} games">${b.rating}</span>`;
  const brChip = b => b.bracket ? `<span class="mg-br" title="Commander Bracket">B${b.bracket}</span>` : '';

  // a built-in deck, ready for the engine (cached): the same loading as an opponent on the 1v1 table
  const decks = new Map();
  async function engineDeck(file) {
    if (decks.has(file)) return decks.get(file);
    const b = A.builtinByValue('builtin:' + file); if (!b) throw new Error('not a built-in deck: ' + file);
    await window.Source.init();
    const r = await window.Source.loadDeck(await A.builtinText(b));
    const cards = A.markCommander(r.cards), policy = A.withPlan(b.policy || {}, b);
    const d = { name: short(b.name), policy, deck: G.buildDeck(cards, r.tokens || [], policy && policy.tribe) };
    decks.set(file, d); return d;
  }
  // one game between two built-in decks, played by the engine with the Duel rules: 0 (a wins), 1 (b wins) or null (no winner)
  async function simGame(fa, fb, seed, first) {
    const [a, b] = [await engineDeck(fa), await engineDeck(fb)];
    const optsList = [a, b].map(x => Object.assign({}, DUEL_OPTS, { policy: x.policy || {} }));
    try { const pod = G.playPod([a.deck, b.deck], optsList, seed >>> 0, [a.name, b.name], first); return pod.match.winner == null ? null : pod.match.winner; } catch (e) { console.error(e); return null; }
  }
  const rnd = () => (Math.random() * 0x7fffffff) >>> 0;
  const runId = () => Date.now().toString(36) + '-' + rnd().toString(36);          // each Ladder run and Tournament has its own id: a result or a simulated match of an abandoned one is dropped

  // a game of yours on the 1v1 table; back: the button on the game-over panel; done(result): 'win' | 'loss' | 'draw'
  function playMine(file, seat, back, done) {
    return window.__isfVersus.play('duel', { opp: 'builtin:' + file, seat, back, done, leave: () => { A.showTab('puzzle'); pick(shown()); } });
  }
  const seatSel = cls => `<label class="mg-seat">Your seat <select class="${cls}"><option value="human">I play my deck</option><option value="auto">Autopilot plays my deck</option></select></label>`;

  // ---- Ladder ----------------------------------------------------------------------------------------------------------------------------
  // Up to 25 rungs: rung 1 is always the lowest-rated deck, the last the highest (the King of the Hill). The 23 between are drawn from bands spread over the ratings, so
  // difficulty rises overall but not in strict order: each pick may come from a neighbouring band, and favours variety (a different colour identity and Commander
  // Bracket from the two rungs before it). With 25 decks or fewer, every deck is a rung. rand: for the tests.
  function rungsOf(list, rand) {
    rand = rand || Math.random; const n = list.length;
    if (n <= RUNGS) return list.slice();
    const out = [list[0]], used = new Set([0, n - 1]), mids = RUNGS - 2, span = (n - 2) / mids, pad = Math.max(1, Math.ceil(span / 2));
    for (let k = 0; k < mids; k++) {
      const lo = 1 + Math.floor(k * span), hi = Math.max(lo, Math.ceil(1 + (k + 1) * span) - 1), mid = (lo + hi) / 2;
      let best = -1, bestScore = Infinity;
      for (let i = Math.max(1, lo - pad); i <= Math.min(n - 2, hi + pad); i++) {
        if (used.has(i)) continue;
        const d = list[i];
        let sim = 0; out.slice(-2).forEach((q, j) => { if (q.colors && q.colors === d.colors) sim += j ? 2 : 3; if (q.bracket && q.bracket === d.bracket) sim += 1; });
        const score = sim + Math.abs(i - mid) / span + rand() * 1.5;
        if (score < bestScore) { bestScore = score; best = i; }
      }
      if (best < 0) for (let i = 1; i <= n - 2; i++) if (!used.has(i)) { best = i; break; }
      used.add(best); out.push(list[best]);
    }
    out.push(list[n - 1]); return out;
  }
  // Runs belong to the commander (the key is the sorted commander names, so edits to the rest of the deck keep the run): one run per commander, kept together.
  const ladders = () => { let t = store.get('isf_ladder'); if (t && Array.isArray(t.rungs)) t = { byCmdr: { [t.deck || '']: t } }; return t && t.byCmdr ? t : { byCmdr: {} }; };          // an old single saved run moves under its own commander
  const getRun = key => ladders().byCmdr[key] || null;
  function putRun(key, L) { const t = ladders(); if (L) t.byCmdr[key] = L; else delete t.byCmdr[key]; store.set('isf_ladder', Object.keys(t.byCmdr).length ? t : null); }
  let allRungs = false;          // the long list of rungs is folded to the current one and its neighbours until you ask
  const rungFold = (n, near) => { const far = i => !near.includes(i) && i !== n - 1; return { far, btn: n > 4 ? `<button type="button" class="ghost mg-l-all" aria-expanded="${allRungs}">${allRungs ? 'Fold the list' : 'Show all ' + n + ' rungs'}</button>` : '', hide: i => !allRungs && n > 4 && far(i) }; };
  async function renderLadder() {
    const el = $('#mg-ladder'); if (!el) return;
    if (!haveDeck()) return needDeck(el);
    const list = await rated(), me = myDeckName();
    const key = myCommanders();
    let L = getRun(key);
    if (!L || !Array.isArray(L.rungs)) L = null;
    const best = (store.get('isf_ladder_best') || {})[key] || 0;
    if (!L) {
      const pre = rungsOf(list), F = rungFold(pre.length, [0, 1]);
      el.innerHTML = `<div class="mg-body">
        <div class="pz-head"><h2>Ladder</h2></div>
        <p class="hint">Climb ${pre.length} built-in decks, from the lowest-rated to the highest: the King of the Hill. The rungs between are a mix of decks, easy to hard overall. Win a game to move up a rung. A game with no winner is played again. Two lost games end the run. Each commander keeps its own run: switch decks and come back, and it is where you left it; changes to the rest of the deck do not touch it.</p>
        <div class="pz-score"><span>Your deck <b>${esc(me)}</b></span><span>Best run <b>${best ? 'rung ' + best : '—'}</b></span></div>
        <ol class="mg-rungs">${pre.map((b, i) => `<li class="mg-rung"${F.hide(i) ? ' hidden' : ''}><span class="mg-no">${i + 1}</span><span class="mg-nm">${esc(short(b.name))}</span>${brChip(b)}${ratingChip(b)}</li>`).join('')}</ol>${F.btn}
        <div class="row wrap">${seatSel('mg-l-seat')}<button type="button" class="primary mg-l-start">Start the climb</button></div></div>`;
      const all0 = el.querySelector('.mg-l-all'); if (all0) all0.onclick = () => { allRungs = !allRungs; renderLadder(); };
      el.querySelector('.mg-l-start').onclick = () => { putRun(key, { id: runId(), deck: key, rungs: pre.map(b => b.file), at: 0, lives: LIVES, log: [], seat: el.querySelector('.mg-l-seat').value }); renderLadder(); };          // the rungs previewed are the run's rungs, fixed from now on
      return;
    }
    const byFile = new Map(list.map(b => [b.file, b])), rungs = L.rungs.map(f => byFile.get(f) || { file: f, name: f, rating: '—', record: { wins: 0, losses: 0, draws: 0, games: 0 } });
    const over = L.lives <= 0, king = L.at >= rungs.length, F = rungFold(rungs.length, [L.at - 1, L.at, L.at + 1]);
    const lives = '<span class="mg-lives" title="Lost games left">' + '♥'.repeat(Math.max(0, L.lives)) + '<span class="mg-lost">' + '♡'.repeat(LIVES - Math.max(0, L.lives)) + '</span></span>';
    const status = king ? `<div class="pz-banner win mg-banner"><b>👑 King of the Hill!</b> You beat all ${rungs.length} rungs with ${esc(me)}.</div>`
      : over ? `<div class="pz-banner lose mg-banner"><b>Run over on rung ${L.at + 1}.</b> ${esc(short(rungs[L.at].name))} stopped the climb.</div>` : '';
    el.innerHTML = `<div class="mg-body">
      <div class="pz-head"><h2>Ladder</h2><button type="button" class="ghost mg-l-new">${king || over ? 'New run' : 'Give up'}</button></div>
      <div class="pz-score" role="status"><span>Your deck <b>${esc(me)}</b></span><span>Rung <b>${Math.min(L.at + 1, rungs.length)}</b> of ${rungs.length}</span><span>${lives}</span><span>Best <b>${best ? 'rung ' + best : '—'}</b></span></div>
      ${status}
      <ol class="mg-rungs">${rungs.map((b, i) => { const res = L.log.filter(x => x.rung === i).map(x => x.r === 'win' ? '<span class="mg-w" title="Won">W</span>' : x.r === 'loss' ? '<span class="mg-l" title="Lost">L</span>' : '<span class="mg-d" title="No winner">D</span>').join('');
        const cls = i < L.at ? ' done' : i === L.at && !over && !king ? ' now' : '';
        return `<li class="mg-rung${cls}"${F.hide(i) ? ' hidden' : ''}><span class="mg-no">${i < L.at ? '✓' : i + 1}</span><span class="mg-nm">${esc(short(b.name))}</span>${res}${brChip(b)}${ratingChip(b)}</li>`; }).join('')}</ol>${F.btn}
      ${over || king ? '' : `<div class="row wrap">${seatSel('mg-l-seat')}<button type="button" class="primary mg-l-play">Play rung ${L.at + 1}: ${esc(short(rungs[L.at].name))}</button></div>`}
      ${L.note ? `<p class="hint">${esc(L.note)}</p>` : ''}</div>`;
    el.querySelector('.mg-l-new').onclick = () => { putRun(key, null); renderLadder(); };          // only this commander's run
    const all1 = el.querySelector('.mg-l-all'); if (all1) all1.onclick = () => { allRungs = !allRungs; renderLadder(); };
    const seat = el.querySelector('.mg-l-seat'); if (seat) seat.value = L.seat || 'human';
    const play = el.querySelector('.mg-l-play');
    if (play) play.onclick = () => {
      L.seat = seat.value; putRun(key, L);
      const rung = L.at, file = L.rungs[rung], id = L.id;
      playMine(file, L.seat, 'Back to the Ladder', r => ladderResult(key, id, rung, file, r)).catch(e => { L.note = 'Could not start: ' + (e.message || e); putRun(key, L); renderLadder(); });
    };
  }
  function ladderResult(key, id, rung, file, r) {
    const L = getRun(key); if (!L || L.id !== id || L.at !== rung || L.rungs[rung] !== file || L.lives <= 0) return;
    L.log.push({ rung, r }); L.note = '';
    if (r === 'win') L.at++;
    else if (r === 'loss') L.lives--;
    else L.note = 'No winner: that rung is played again.';
    const bestAll = store.get('isf_ladder_best') || {}, reached = L.at >= L.rungs.length ? L.rungs.length : L.at;
    if (reached > (bestAll[L.deck] || 0)) { bestAll[L.deck] = reached; store.set('isf_ladder_best', bestAll); }
    putRun(key, L);
    renderLadder().catch(() => {});
  }

  // ---- Tournament --------------------------------------------------------------------------------------------------------------------------
  // Standard seeding: seed 1 meets the lowest seed, and seeds 1 and 2 can only meet in the final.
  function seedOrder(n) { let o = [1]; while (o.length < n) { const m = o.length * 2 + 1; o = o.flatMap(s => [s, m - s]); } return o; }
  const roundName = (size, r) => { const left = size >> r; return left === 2 ? 'Final' : left === 4 ? 'Semifinals' : left === 8 ? 'Quarterfinals' : 'Round of ' + left; };
  const need = bo => Math.floor(bo / 2) + 1;
  function newCup(list, size, bestOf, field, seat, format) {
    const dbl = format === 'double'; if (dbl) bestOf = 1;
    const pool = list.slice();
    let chosen;
    if (field === 'top') chosen = pool.slice(-(size - 1));
    else { chosen = []; while (chosen.length < size - 1 && pool.length) chosen.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]); }
    // you are seeded at the field's middle rating (an unrated deck is an average deck); the built-in decks by their rating
    const mid = chosen.map(b => b.rating).sort((a, b) => a - b)[Math.floor((chosen.length - 1) / 2)] || 1500;
    const entrants = chosen.map(b => ({ file: b.file, name: short(b.name), rating: b.rating, bracket: b.bracket })).concat([{ you: true, name: myDeckName(), rating: mid }])
      .sort((a, b) => b.rating - a.rating || (a.you ? -1 : 1));
    const order = seedOrder(size), first = [];
    for (let i = 0; i < size; i += 2) first.push({ a: order[i] - 1, b: order[i + 1] - 1, wa: 0, wb: 0, games: [], winner: null });
    const T = { id: runId(), deck: myCommanders(), size, bestOf, field, seat, entrants, rounds: [first], round: 0, format: dbl ? 'double' : 'single' };
    if (dbl) T.kinds = ['W'];          // what each stage is: W winners round, LP losers round pairing the survivors, LD losers round meeting the ones dropped from the winners bracket, GF grand final, GF2 its reset
    return T;
  }
  const youIdx = T => T.entrants.findIndex(e => e.you);
  const myMatch = T => (T.rounds[T.round] || []).find(m => m.winner == null && (m.a === youIdx(T) || m.b === youIdx(T)));
  const isDouble = T => T.format === 'double' && Array.isArray(T.kinds);          // an old saved tournament has no format: single elimination
  const lives = T => isDouble(T) ? 2 : 1;          // matches you may lose before you are out
  const outStage = T => { const y = youIdx(T); let n = 0; for (let i = 0; i < T.rounds.length; i++) for (const m of T.rounds[i]) if ((m.a === y || m.b === y) && m.winner != null && m.winner !== y && ++n >= lives(T)) return i; return -1; };
  const alive = T => outStage(T) < 0;
  const champion = T => {
    const last = T.rounds[T.rounds.length - 1]; if (!last || last.length !== 1 || last[0].winner == null) return null;
    if (!isDouble(T)) return last[0].winner;
    const k = T.kinds[T.kinds.length - 1];
    return k === 'GF2' || (k === 'GF' && last[0].winner === last[0].a) ? last[0].winner : null;          // the losers-bracket deck winning the grand final plays one more (the reset)
  };
  // double elimination: the plan of stages for a bracket of 2^k decks (one bracket round per stage)
  function cupPlan(size) { const k = Math.round(Math.log2(size)), p = ['W', 'LP']; for (let r = 2; r <= k; r++) { p.push('W', 'LD'); if (r < k) p.push('LP'); } p.push('GF'); return p; }
  function stageName(T, i) {
    if (!isDouble(T)) return roundName(T.size, i);
    const k = T.kinds[i]; if (k === 'GF') return 'Grand final'; if (k === 'GF2') return 'Grand final reset';
    const w = k === 'W', n = T.kinds.slice(0, i + 1).filter(x => (x === 'W') === w && x !== 'GF' && x !== 'GF2').length, tot = Math.round(Math.log2(T.size)) * (w ? 1 : 2) - (w ? 0 : 2);
    return (w ? 'Winners ' : 'Losers ') + (n === tot ? 'final' : 'round ' + n);
  }
  function nextDouble(T) {
    const r = T.rounds[T.round], K = T.kinds; if (r.some(m => m.winner == null)) return false;
    const last = K[K.length - 1]; if (last === 'GF2') return false;
    const mk = (a, b) => ({ a, b, wa: 0, wb: 0, games: [], winner: null }), pairs = l => { const o = []; for (let i = 0; i + 1 < l.length; i += 2) o.push(mk(l[i], l[i + 1])); return o; };
    let nk, nx;
    if (last === 'GF') { const m = r[0]; if (m.winner === m.a) return false; nk = 'GF2'; nx = [mk(m.a, m.b)]; }
    else {
      nk = cupPlan(T.size)[K.length];
      const win = i => T.rounds[i].map(m => m.winner), lose = i => T.rounds[i].map(m => m.winner === m.a ? m.b : m.a);
      const lw = K.lastIndexOf('W'), ll = Math.max(K.lastIndexOf('LP'), K.lastIndexOf('LD'));
      if (nk === 'W') nx = pairs(win(lw));
      else if (nk === 'LP') nx = pairs(ll < 0 ? lose(lw) : win(ll));
      else if (nk === 'LD') { const lb = win(ll), dr = lose(lw).reverse(); nx = lb.map((x, i) => mk(x, dr[i])); }          // reversed, so a deck does not meet again the one it just played
      else nx = [mk(win(lw)[0], win(ll)[0])];
    }
    T.rounds.push(nx); K.push(nk); T.round++; return true;
  }
  function score(T, m, w) { if (w === m.a) m.wa++; else if (w === m.b) m.wb++; m.games.push(w == null ? 'd' : w === m.a ? 'a' : 'b'); const k = need(T.bestOf); if (m.wa >= k) m.winner = m.a; else if (m.wb >= k) m.winner = m.b; }
  function nextRound(T) {          // every match of the round is decided: pair the winners
    if (isDouble(T)) return nextDouble(T);
    const r = T.rounds[T.round]; if (r.some(m => m.winner == null) || r.length === 1) return false;
    const nx = []; for (let i = 0; i < r.length; i += 2) nx.push({ a: r[i].winner, b: r[i + 1].winner, wa: 0, wb: 0, games: [], winner: null });
    T.rounds.push(nx); T.round++; return true;
  }
  let simming = false;
  // play every match of the round that is between two built-in decks, game by game (a game with no winner is played again, up to 5 tries;
  // then the higher seed goes through, as a tiebreak), and show the progress
  const current = T => { const c = store.get('isf_cup'); return !!c && c.id === T.id; };          // the tournament being simulated is still the one saved (not given up, not replaced)
  async function simRound(T, say) {
    const r = T.rounds[T.round], todo = r.filter(m => m.winner == null && !T.entrants[m.a].you && !T.entrants[m.b].you);
    let n = 0;
    for (const m of todo) {
      const A1 = T.entrants[m.a], B1 = T.entrants[m.b];
      if (!current(T)) return false;
      say(`${stageName(T, T.round)}: ${A1.name} vs ${B1.name} (${++n} of ${todo.length})…`);
      let draws = 0;
      while (m.winner == null) {
        const w = await simGame(A1.file, B1.file, rnd(), m.games.length % 2);
        if (w == null) { m.games.push('d'); if (++draws >= 5) { m.winner = Math.min(m.a, m.b); m.tiebreak = true; } }
        else score(T, m, w === 0 ? m.a : m.b);
        await sleep(0);
        if (!current(T)) return false;
      }
      store.set('isf_cup', T);
    }
    return true;
  }
  async function advance(T, say) {          // simulate what is left of the round; if you are out, the whole bracket to the end
    if (simming) return; simming = true;
    try {
      for (;;) {
        if (!(await simRound(T, say))) return false;
        if (myMatch(T)) break;
        if (!nextRound(T)) break;
        store.set('isf_cup', T);
        if (myMatch(T)) { if (!(await simRound(T, say))) return false; break; }
      }
      return true;
    } finally { simming = false; }
  }
  const nameOf = (T, i) => (T.entrants[i] || {}).name || '—';
  function matchHtml(T, m) {
    const y = youIdx(T), you = m.a === y || m.b === y, side = (i, w) => `<div class="mg-side${m.winner === i ? ' won' : m.winner != null ? ' out' : ''}${i === y ? ' you' : ''}"><span class="mg-seed">${i + 1}</span><span class="mg-nm">${esc(nameOf(T, i))}</span><b class="mg-sc">${w}</b></div>`;
    return `<div class="mg-match${you ? ' mine' : ''}"${m.tiebreak ? ' title="Five games with no winner: the higher seed goes through"' : ''}>${side(m.a, m.wa)}${side(m.b, m.wb)}</div>`;
  }
  async function renderCup() {
    const el = $('#mg-cup'); if (!el) return;
    if (!haveDeck()) return needDeck(el);
    const list = await rated();
    let T = store.get('isf_cup'); if (T && (T.deck !== myCommanders() || !Array.isArray(T.rounds))) T = null;
    if (!T) {
      const max = SIZES.filter(s => s - 1 <= list.length);
      el.innerHTML = `<div class="mg-body">
        <div class="pz-head"><h2>Tournament</h2></div>
        <p class="hint">Seeded by rating. Single elimination: every match is best of three, lose one match and you are out. Double elimination: a winners bracket and a losers bracket, each match a single game, and a deck is out after losing two matches; the winners-bracket champion meets the losers-bracket champion in the grand final, and if the losers-bracket deck wins it they play once more (the reset). The matches between built-in decks are played by the engine, with the same Duel rules the ratings come from.</p>
        <div class="row wrap"><label>Decks <select class="mg-c-size">${max.map(s => `<option value="${s}"${s === 16 ? ' selected' : ''}>${s}</option>`).join('')}</select></label>
          <label>Format <select class="mg-c-fmt"><option value="single">Single elimination, best of three</option><option value="double">Double elimination, single games</option></select></label>
          <label>Field <select class="mg-c-field"><option value="random">Random built-in decks</option><option value="top">The highest-rated decks</option></select></label>
          ${seatSel('mg-c-seat')}<button type="button" class="primary mg-c-start">Draw the bracket</button></div></div>`;
      el.querySelector('.mg-c-start').onclick = () => { store.set('isf_cup', newCup(list, +el.querySelector('.mg-c-size').value, 3, el.querySelector('.mg-c-field').value, el.querySelector('.mg-c-seat').value, el.querySelector('.mg-c-fmt').value)); renderCup(); };
      return;
    }
    const y = youIdx(T), mine = myMatch(T), ch = champion(T), out = !alive(T);
    const pending = T.rounds[T.round].some(m => m.winner == null && m !== mine);
    const head = ch != null ? (ch === y ? `<div class="pz-banner win mg-banner"><b>🏆 Champion!</b> ${esc(nameOf(T, y))} won the ${T.size}-deck tournament.</div>` : `<div class="pz-banner ${out ? 'lose' : 'win'} mg-banner"><b>${esc(nameOf(T, ch))} won the tournament.</b></div>`)
      : out ? `<div class="pz-banner lose mg-banner"><b>You are out in the ${stageName(T, outStage(T))}.</b> The bracket can play on to its champion.</div>` : '';
    const opp = mine ? (mine.a === y ? mine.b : mine.a) : null, gameNo = mine ? mine.games.length + 1 : 0;
    const act = ch != null ? '' : mine ? (pending ? `<button type="button" class="primary mg-c-sim">Play the other matches of the ${stageName(T, T.round)}</button>` : `${seatSel('mg-c-seat')}<button type="button" class="primary mg-c-play">Play game ${gameNo} vs ${esc(nameOf(T, opp))} (${mine.a === y ? mine.wa : mine.wb}–${mine.a === y ? mine.wb : mine.wa})</button>`)
      : `<button type="button" class="primary mg-c-sim">${out ? 'Play the bracket to the end' : 'Play the other matches'}</button>`;
    el.innerHTML = `<div class="mg-body">
      <div class="pz-head"><h2>Tournament</h2><button type="button" class="ghost mg-c-new">${ch != null || out ? 'New tournament' : 'Give up'}</button></div>
      <div class="pz-score" role="status"><span>Your deck <b>${esc(nameOf(T, y))}</b>, seed ${y + 1} of ${T.size}</span><span>${esc(ch != null ? 'Finished' : stageName(T, T.round))}</span><span>${isDouble(T) ? 'Double elimination' : 'Best of ' + T.bestOf}</span></div>
      ${head}<div class="row wrap mg-act">${act}</div><p class="hint mg-say" role="status"></p>
      <div class="mg-bracket">${T.rounds.map((r, i) => `<details class="mg-round"${i === T.rounds.length - 1 || r.some(m => m.a === y || m.b === y) && i === T.round ? ' open' : ''}><summary><b>${stageName(T, i)}</b><span class="pz-n">${r.filter(m => m.winner != null).length}/${r.length}</span></summary><div class="mg-matches">${r.map(m => matchHtml(T, m)).join('')}</div></details>`).join('')}</div></div>`;
    const say = t => { const s = el.querySelector('.mg-say'); if (s) s.textContent = t; };
    el.querySelector('.mg-c-new').onclick = () => { store.set('isf_cup', null); renderCup(); };
    const seat = el.querySelector('.mg-c-seat'); if (seat) seat.value = T.seat || 'human';
    const sim = el.querySelector('.mg-c-sim');
    if (sim) sim.onclick = async () => {
      sim.disabled = true;
      let ok;
      try { ok = mine ? await simRound(T, say) : await advance(T, say); }
      catch (e) { say('Could not play the matches: ' + (e.message || e)); return; }
      if (!ok || !current(T)) return;          // given up or replaced while the matches were played: nothing of it is kept
      store.set('isf_cup', T); renderCup();
    };
    const play = el.querySelector('.mg-c-play');
    if (play) play.onclick = () => {
      T.seat = seat.value; store.set('isf_cup', T);
      const rIdx = T.round, mIdx = T.rounds[rIdx].indexOf(mine), file = T.entrants[opp].file, id = T.id;
      playMine(file, T.seat, 'Back to the Tournament', r => cupResult(id, rIdx, mIdx, r)).catch(e => say('Could not start: ' + (e.message || e)));
    };
  }
  function cupResult(id, rIdx, mIdx, r) {
    const T = store.get('isf_cup'); if (!T || T.id !== id || !T.rounds[rIdx]) return;
    const m = T.rounds[rIdx][mIdx], y = youIdx(T); if (!m || m.winner != null || (m.a !== y && m.b !== y)) return;
    if (r === 'draw') m.games.push('d');          // no winner: the game does not count, the match goes on
    else score(T, m, r === 'win' ? y : m.a === y ? m.b : m.a);
    if (m.winner != null && T.rounds[rIdx].every(x => x.winner != null)) nextRound(T);
    store.set('isf_cup', T);
    renderCup().catch(() => {});
  }

  window.ISFGames = { pick, rated, seedOrder, rungsOf, ladders, getRun, putRun, newCup, nextRound, score, champion, myMatch, alive, stageName, simGame, ratings };          // for the tests
  if (document.body.dataset.view === 'puzzle') pick(shown());
})();
