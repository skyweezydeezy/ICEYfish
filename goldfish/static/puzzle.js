/* ICEYfish - Puzzle (T-115): hand-built puzzles that teach how cards work. Two types: a fast win (a real game from turn 1, the right sequence wins on turn
   2 or 3) and an endgame (a late board on both sides, one flow of plays wins). Difficulty is how hard the sequence is to see: easy (the opponent only blocks),
   medium (one hidden piece of interaction), hard (a full hidden hand that plays back). A wrong play plays out; hints after a loss say what to look at, never
   the line; after every puzzle, won or lost, the lesson sits behind an ⓘ. The data is puzzles.json (hand-built, engine-checked by tests/engine/puzzles.test.js);
   the rules are puzzle-core.js (a real engine seat holds the hidden hand). Progress, the streak and the hints used are kept in localStorage "isf_puzzle2". */
(function () {
  'use strict';
  const G = window.Goldfish, A = window.__isfApi, D = window.Decide, C = window.__isfChoices, Core = window.PuzzleCore;
  if (!G || !A || !D || !Core) return;
  const { h, esc } = A;
  const KEY = 'isf_puzzle2';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = p => { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* blocked */ } };
  const LV = ['easy', 'medium', 'hard'], LVN = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };
  const TYPES = { fast: { name: 'Fast win', text: 'A real game from turn 1. Your hand holds the cards for a win on turn 2 or 3, and only the right sequence wins.' }, endgame: { name: 'Endgame', text: 'A late-game position with a board on both sides. One flow of plays wins this turn.' } };
  const OPP = { easy: 'It only blocks. Its hand is empty.', medium: 'It holds one hidden piece of interaction.', hard: 'It holds a full hand you cannot see, and plays it back.' };
  let DATA = null, root = null, P = null;
  const data = () => DATA || (DATA = fetch('puzzles.json').then(r => { if (!r.ok) throw new Error('puzzles.json: ' + r.status); return r.json(); }));
  const cache = new Map();
  const tabEl = () => document.getElementById('mg-puzzle') || document.getElementById('tab-puzzle');          // the Puzzles view of the Mini games tab (games.js)

  // ---- loading a puzzle's cards ------------------------------------------------------------------------------------------------------
  async function cardsFor(pz) {
    if (cache.has(pz.id)) return cache.get(pz.id);
    await window.Source.init();
    const r = await window.Source.loadDeck(Core.namesOf(pz).map(n => '1 ' + n).join('\n'));
    const by = new Map(r.cards.map(c => [c.name, c]));
    const cardOf = n => by.get(n) || r.cards.find(c => c.name.split(' // ')[0] === n);
    cache.set(pz.id, cardOf); return cardOf;
  }

  // ---- the tab -----------------------------------------------------------------------------------------------------------------------
  function mount() {
    root = tabEl(); if (!root) return false;
    if (!root.dataset.pz) { root.dataset.pz = '1'; root.addEventListener('click', tap); root.classList.add('pz'); root.innerHTML = '<div class="pz-body"><p class="hint">Loading the puzzles…</p></div>'; data().then(d => { if (!P) picker(d); }).catch(e => { root.innerHTML = `<div class="pz-body"><p class="pz-err">Could not load the puzzles: ${esc(e.message)}</p></div>`; }); }
    return true;
  }
  function open() { A.showTab('puzzle'); }
  function leave() { if (C && P && P.phase !== 'over') { try { C.close(); } catch (e) { /* none open */ } } }
  const solvedOf = (prog, id) => (prog.solved || {})[id];
  function score(d, prog) {
    let done = 0, clean = 0;
    for (const pz of d.puzzles) { const r = solvedOf(prog, pz.id); if (r) { done++; if (!r.hints) clean++; } }
    return { total: d.puzzles.length, done, clean, streak: prog.streak || 0, best: prog.best || 0, hints: prog.hintsUsed || 0 };
  }
  function picker(d) {
    P = null; tbl = null; mount();
    const prog = load(), sc = score(d, prog);
    const row = pz => { const r = solvedOf(prog, pz.id);
      return `<button type="button" class="pz-pick${r ? ' solved' : ''}" data-id="${esc(pz.id)}" data-level="${pz.level}"><span class="pz-tick">${r ? '<svg class="fa" data-icon="check" aria-hidden="true"><use href="#fa-check"></use></svg>' : '○'}</span><span class="pz-pt">${esc(pz.title)}</span><span class="pz-lv">${LVN[pz.level]}</span></button>`; };
    const sec = t => { const mine = d.puzzles.filter(p => p.type === t), n = mine.filter(p => solvedOf(prog, p.id)).length;
      return `<details class="pz-type" data-type="${t}" open><summary><b>${TYPES[t].name}</b><span class="pz-n">${n}/${mine.length}</span></summary><p class="hint pz-typetext">${esc(TYPES[t].text)}</p>${LV.map(l => `<div class="pz-level" data-level="${l}"><div class="pz-lh">${LVN[l]}</div><div class="pz-rows">${mine.filter(p => p.level === l).map(row).join('')}</div></div>`).join('')}</details>`; };
    root.innerHTML = `<div class="pz-body">
      <div class="pz-head"><h2>Puzzles</h2><button type="button" class="ghost pz-info" aria-expanded="false" title="What is this?"><svg class="fa" data-icon="circle-info" aria-hidden="true"><use href="#fa-circle-info"></use></svg></button></div>
      <p class="hint pz-intro" hidden>Each puzzle is a real position you play with the real cards. You never see the opponent's hand. Easy: the opponent only blocks. Medium: it holds one hidden piece of interaction. Hard: a full hidden hand that plays back. A wrong play plays out until it can no longer be won; then you get hints (never the answer) and the lesson. The opponent plays like the engine's autopilot: it blocks, it counters or answers the first thing it can, and it uses removal at the end of your turn.</p>
      <div class="pz-score" role="status"><span><b>${sc.done}</b> of ${sc.total} solved</span><span>Streak <b>${sc.streak}</b></span><details class="pz-more"><summary>More</summary><div class="pz-more-body"><span>Best streak <b>${sc.best}</b></span><span>No hint: <b>${sc.clean}</b></span><span>Hints used: <b>${sc.hints}</b></span></div></details></div>
      ${['fast', 'endgame'].map(sec).join('')}
    </div>`;
    const info = root.querySelector('.pz-info'), intro = root.querySelector('.pz-intro');
    info.onclick = () => { intro.hidden = !intro.hidden; info.setAttribute('aria-expanded', String(!intro.hidden)); };
    root.querySelectorAll('.pz-pick').forEach(b => { b.onclick = () => start(d, b.dataset.id); });
    if (wasPlaying) { wasPlaying = false; if (window.__isfFocus) window.__isfFocus.apply(); }
  }
  function back() { try { C && C.close(); } catch (e) { /* none */ } const d = DATA; P = null; if (d) d.then(picker); }

  // ---- one puzzle ---------------------------------------------------------------------------------------------------------------------
  async function start(d, id) {
    const pz = d.puzzles.find(p => p.id === id); if (!pz) return;
    mount(); root.innerHTML = '<div class="pz-body"><p class="hint">Setting up the table…</p></div>';
    tbl = null; const tok = P = { d, pz, log: [], fold: false, sel: null, atk: false, atkSel: new Set(), busy: true, phase: 'setup', hintsShown: 0, over: null };
    try {
      const cardOf = await cardsFor(pz); if (P !== tok) return;
      P.sc = Core.newScenario(cardOf, pz);
      const prog = load(); prog.tried = prog.tried || {}; prog.tried[pz.id] = (prog.tried[pz.id] || 0) + 1; save(prog);
      await nextTurn();
    } catch (e) { if (P === tok && root) { root.innerHTML = `<div class="pz-body"><p class="pz-err">Could not set up the puzzle: ${esc(e.message || e)}</p><button class="ghost pz-back">‹ Puzzles</button></div>`; root.querySelector('.pz-back').onclick = back; } }
  }
  const texts = ev => (Array.isArray(ev) ? ev : []).flatMap(e => (e && e.text ? [e.text] : []));
  const say = t => { if (t) P.log.push(t); };
  const tell = ev => { for (const t of texts(ev)) say(t); };
  // the engine's questions: the opponent's from its habit (counter or answer at the first chance), yours from the page (a response, a target, a choice)
  function answer(q) {
    if (q.kind === 'priority' && !(q.seat === 1 && (q.step === 'combat' || q.step === 'end'))) return 'none';          // T-127: the opponent acts only in the old windows (the attack, the end step)
    if (q.seat === 1) { const p = Core.greedy(q), w = p === 'none' ? null : q.options[p]; say(w ? `Opponent: ${w.name}${q.spell ? ' in response to ' + q.spell.name : ''}.` : null); return p; }
    if (q.kind === 'resolve' || q.kind === 'instant' || q.kind === 'priority') return 'none';
    if (q.pay) { const was = window.__isfPayChoose; window.__isfPayChoose = true; try { return C ? C.ask(q) : 'smart'; } finally { window.__isfPayChoose = was; } }          // a puzzle always asks how a cost is paid when there is more than one way (the Display setting does not turn the sheet off here)
    if (q.kind === 'tax') return Math.max(0, q.options.findIndex(o => /pay/i.test(o.name)));
    if (q.kind === 'counter' && !(q.options && q.options.length)) return 'none';
    return C ? C.ask(q) : 'auto';
  }
  const quit = e => (C && e === C.CANCELLED) || !P;
  async function nextTurn() {
    const tok = P, sc = P.sc;
    P.busy = true; render();
    const v = await Core.toMyTurnA(sc, answer); if (P !== tok) return;
    P.atk = false; P.atkSel = new Set(); P.busy = false;
    if (v) return finish(v);
    P.phase = 'me'; render();
  }
  async function run(fn) {
    if (!P || P.busy || P.phase === 'over') return;
    const tok = P, sc = P.sc; P.busy = true; render();
    try {
      const ev = await Core.runAsync(sc, fn, answer); if (P !== tok) return;
      tell(ev); P.atk = false; P.atkSel = new Set(); P.busy = false;
      const v = Core.verdict(sc); if (v) { sc.over = v; return finish(v); }
      render();
    } catch (e) { if (quit(e) || P !== tok) return; P.busy = false; say('Something went wrong: ' + (e.message || e)); render(); }
  }
  async function endTurn() {
    if (!P || P.busy || P.phase !== 'me') return;
    const tok = P, sc = P.sc; P.busy = true; render();
    try {
      const v = await Core.endMineA(sc, answer); if (P !== tok) return;
      if (v) return finish(v);
      await nextTurn();
    } catch (e) { if (quit(e) || P !== tok) return; P.busy = false; say('Something went wrong: ' + (e.message || e)); render(); }
  }
  function finish(v, gaveUp) {
    P.phase = 'over'; P.busy = false; P.over = gaveUp ? 'lose' : v; P.gaveUp = !!gaveUp;
    const prog = load(), id = P.pz.id;
    if (P.over === 'win') { prog.solved = prog.solved || {}; const old = prog.solved[id]; prog.solved[id] = { hints: old ? Math.min(old.hints || 0, P.hintsShown) : P.hintsShown }; prog.streak = (prog.streak || 0) + 1; prog.best = Math.max(prog.best || 0, prog.streak); }
    else prog.streak = 0;
    if (P.hintsShown) prog.hintsUsed = (prog.hintsUsed || 0) + P.hintsShown;
    save(prog); P.hintsShown = 0; P.streakNow = prog.streak || 0;
    render();
  }

  // ---- drawing it: the Duel table ----------------------------------------------------------------------------------------------------
  // The seats, rows, stacks, piles, name plates, the playmat and the sleeves are Duel's own (versus.js V.kit), so a puzzle is played on the same tabletop; the puzzle
  // adds its goal strip, its buttons, the hint and the result. The table is laid once for each puzzle (its playmats never reload) and only what lies on it is redrawn.
  const castable = (g, i) => G.canPay(G.effectiveCost(g, i), G.allUnits(g)) || G.canCastBack(g, i);
  const graveLine = g => g.graveyard.length ? 'Graveyard: ' + g.graveyard.slice(-6).map(i => i.card.name.split(' // ')[0]).join(', ') : 'Graveyard: empty';
  const GOAL = pz => pz.type === 'endgame' ? 'Win this turn' : `Win by the end of your turn ${pz.deadline}`;
  let tbl = null, wasPlaying = false;
  function layTable(sc) {
    const K = window.__isfVersus && window.__isfVersus.kit; if (!K) return null;
    const gm = { games: sc.games, human: null, phase: 'main', over: null, idx: 0, looks: K.deal(2), picking: false, choice: null,
      match: { players: [0, 1], order: [{ pid: 0 }, { pid: 1 }], names: ['You', 'Opponent'], round: 1 } };
    const seats = [h('div', 'vs-seat'), h('div', 'vs-seat')], opps = h('div', 'vs-opps n1'), mid = h('div', 'vs-mid');
    opps.append(seats[1]);
    const arena = h('div', 'vs-arena pz-arena'); arena.append(opps, mid, seats[0]);
    return (tbl = { sc, K, gm, seats, mid, arena, st: K.make() });
  }
  const playing = () => !!(root && P && P.phase !== 'setup' && root.querySelector('.vs-game'));
  function render() {
    if (!P || !root) return;
    const { pz, sc } = P, g = sc.g, b = sc.b, over = P.phase === 'over', me = P.phase === 'me' && !P.busy;
    const hand = g.hand.concat(g.command || []);
    if (!tbl || tbl.sc !== sc) layTable(sc);
    if (!tbl) { root.innerHTML = '<div class="pz-body"><p class="pz-err">The table could not be drawn.</p><button class="ghost pz-back">‹ Puzzles</button></div>'; root.querySelector('.pz-back').onclick = back; return; }
    if (!root.contains(tbl.arena)) {          // a new puzzle (or the picker was shown): the skeleton, once
      root.innerHTML = `<div class="pz-body pz-game" data-phase="${P.phase}" data-type="${pz.type}" data-level="${pz.level}"><div class="vs-game"><div class="vs-screen pz-screen">
        <div class="fs-drawer pz-drawer"><div class="vs-top pz-top"></div><div class="pz-goal"></div><div class="pz-fold" hidden></div><div class="pz-result"></div></div><div class="pz-slot"></div><div class="pz-bar"></div></div></div></div>`;
      root.querySelector('.pz-slot').replaceWith(tbl.arena);
    }
    const body = root.querySelector('.pz-body'); body.dataset.phase = P.phase;
    // the top row: back, the puzzle, your playmat, the ⓘ for the objective and the opponent
    root.querySelector('.pz-top').innerHTML = `<button class="ghost focus-menu" type="button" title="Menu: the tabs, full screen" aria-label="Menu"><svg class="fa" data-icon="bars" aria-hidden="true"><use href="#fa-bars"></use></svg></button><button type="button" class="ghost pz-back">‹<span class="wide"> Puzzles</span></button><h2 class="pz-title">${esc(pz.title)}</h2><span class="pz-sub">${TYPES[pz.type].name} · <b>${LVN[pz.level]}</b></span><button type="button" class="ghost pz-looks" title="Choose your own playmat and sleeves; the opponent is dealt a random set"><svg class="fa" data-icon="palette" aria-hidden="true"><use href="#fa-palette"></use></svg><span class="wide"> My playmat</span></button><button type="button" class="ghost pz-info" aria-expanded="${!!P.fold}" title="The objective, and how the opponent plays"><svg class="fa" data-icon="circle-info" aria-hidden="true"><use href="#fa-circle-info"></use></svg></button>`;
    root.querySelector('.pz-goal').innerHTML = (over ? (P.over === 'win' ? '<b><svg class="fa" data-icon="check" aria-hidden="true"><use href="#fa-check"></use></svg> done</b>' : '<b>not this time</b>') : `<span class="pz-gl">Goal</span> <span class="pz-gt">${esc(GOAL(pz))}</span> <span class="pz-turn">Turn <b>${g.turn || 1}</b>${pz.deadline > 1 ? ' · your turn <b>' + Math.max(1, sc.mine) + '</b> of ' + pz.deadline : ''}</span>`)
      + ` <span class="pz-lives">You <b data-life="me">${g.life} life</b> · Opp <b data-life="opp">${b.life} life</b> · ${b.hand.length ? `<span class="pz-hid" data-n="${b.hand.length}">${b.hand.length} card${b.hand.length === 1 ? '' : 's'} in hand (hidden)</span>` : 'no cards in hand'}</span>`;
    const fold = root.querySelector('.pz-fold'); fold.hidden = !P.fold;
    fold.innerHTML = `<p class="hint">${TYPES[pz.type].name} · ${LVN[pz.level]}</p><p class="pz-premise">${esc(pz.premise)}</p><p class="hint">${esc(OPP[pz.level])} It plays like the engine's autopilot: it blocks, it counters or answers the first thing it can, and it uses removal at the end of your turn. You never see its hand.</p><p class="pz-meta">${esc(graveLine(b))}</p><details class="pz-log"><summary>Log (${P.log.length})</summary><ol>${P.log.slice(-40).map(t => `<li>${esc(t)}</li>`).join('')}</ol></details>`;
    // the table
    tbl.gm.idx = P.phase === 'me' ? 0 : 1;
    tbl.mid.textContent = P.log.length ? P.log[P.log.length - 1] : '';
    tbl.K.draw(tbl.st, tbl.gm, tbl.seats);
    const mine = tbl.seats[0], opp = tbl.seats[1];
    mine.querySelector('.vs-field').classList.add('pz-bf'); opp.querySelector('.vs-field').classList.add('pz-oppbf');
    const attackers = g.battlefield.filter(p => G.canAttack(g, p));
    mine.querySelectorAll('.mtg[data-iid]').forEach(e => {          // your cards: what you may play glows; in an attack, the creatures that can go
      const iid = +e.dataset.iid, hi = hand.find(i => i.iid === iid);
      if (hi) { const isLand = !!hi.card.a.isLand, can = me && (isLand ? G.canPlayLand(g) : castable(g, hi)); e.classList.add('pz-card'); e.classList.toggle('can', !!can); e.dataset.name = hi.card.name; e.title = hi.card.name; e.setAttribute('aria-label', hi.card.name); return; }
      const p = g.battlefield.find(x => x.iid === iid); if (!p) return;
      e.classList.add('pz-perm'); e.dataset.name = p.card.name; e.title = p.card.name + (p.tapped ? ' (tapped)' : '');
      if (me && P.atk && G.canAttack(g, p)) e.classList.add('can'); if (P.atkSel.has(p.iid)) e.classList.add('picked');
    });
    opp.querySelectorAll('.mtg[data-iid]').forEach(e => { const p = sc.b.battlefield.find(x => x.iid === +e.dataset.iid); if (p) { e.dataset.name = p.card.name; e.title = p.card.name + (p.tapped ? ' (tapped)' : ''); } });
    // the buttons
    const bar = root.querySelector('.pz-bar'), R = root.querySelector('.pz-result');
    bar.hidden = over; R.hidden = !over;
    if (!over) {
      const items = [];
      if (P.atk) {
        items.push(`<button type="button" class="primary pz-decl" ${me && P.atkSel.size ? '' : 'disabled'}>Declare attack (${P.atkSel.size})</button>`, `<button type="button" class="ghost pz-all" ${me && attackers.length ? '' : 'disabled'}>Attack with all</button>`, '<button type="button" class="ghost pz-cancel">Cancel</button>');
      } else {
        items.push(`<button type="button" class="pz-atk" ${me && attackers.length ? '' : 'disabled'} title="Choose which creatures attack">Attack…</button>`);
        items.push(`<button type="button" class="ghost pz-pass" ${me ? '' : 'disabled'}>End turn</button>`);
        items.push('<button type="button" class="ghost pz-giveup">Give up</button>');
      }
      bar.innerHTML = items.join('') + (P.busy ? '<p class="hint pz-busy">Working…</p>' : '');
      const atk = bar.querySelector('.pz-atk'); if (atk) atk.onclick = () => { P.atk = true; P.atkSel = new Set(); render(); };
      const decl = bar.querySelector('.pz-decl'); if (decl) decl.onclick = () => { const ids = [...P.atkSel]; run(gs => D.turn.combat(gs[0], { attackers: ids })); };
      const all = bar.querySelector('.pz-all'); if (all) all.onclick = () => { const ids = attackers.map(p => p.iid); run(gs => D.turn.combat(gs[0], { attackers: ids })); };
      const cn = bar.querySelector('.pz-cancel'); if (cn) cn.onclick = () => { P.atk = false; P.atkSel = new Set(); render(); };
      const ps = bar.querySelector('.pz-pass'); if (ps) ps.onclick = endTurn;
      const gv = bar.querySelector('.pz-giveup'); if (gv) gv.onclick = () => { try { C && C.close(); } catch (e) { /* none open */ } finish('lose', true); };
    } else {
      const won = P.over === 'win', L = pz.lesson;
      R.innerHTML = `<div class="pz-banner ${won ? 'win' : 'lose'}" role="status"><b>${won ? '<svg class="fa" data-icon="check" aria-hidden="true"><use href="#fa-check"></use></svg> Solved.' : P.gaveUp ? 'You gave up.' : sc.g.life <= 0 ? 'You are out of life.' : 'Not this time: it can no longer be won.'}</b><span>Streak ${P.streakNow}${won ? '' : ' (reset)'}</span></div>
        <div class="pz-hints"${won ? ' hidden' : ''}><button type="button" class="ghost pz-hint">Show a hint</button><ol class="pz-hintlist"></ol></div>
        <div class="pz-lesson"><button type="button" class="ghost pz-lbtn" aria-expanded="false"><svg class="fa" data-icon="circle-info" aria-hidden="true"><use href="#fa-circle-info"></use></svg> What this taught</button><div class="pz-lbody" hidden><p><b>${esc(L.mechanic)}</b></p><p>${esc(L.rules)}</p></div></div>
        <div class="pz-after"><button type="button" class="primary pz-again">Try again</button><button type="button" class="ghost pz-next">Next puzzle</button><button type="button" class="ghost pz-list">Puzzles</button></div>`;
      const hl = R.querySelector('.pz-hintlist'), hb = R.querySelector('.pz-hint');
      const drawHints = () => { hl.innerHTML = pz.hints.slice(0, P.hintsShown).map(t => `<li>${esc(t)}</li>`).join(''); hb.hidden = P.hintsShown >= pz.hints.length; hb.textContent = `Show ${P.hintsShown ? 'another' : 'a'} hint (${P.hintsShown} of ${pz.hints.length})`; };
      hb.onclick = () => { P.hintsShown++; const prog = load(); prog.hintsUsed = (prog.hintsUsed || 0) + 1; save(prog); drawHints(); };
      drawHints();
      const lb = R.querySelector('.pz-lbtn'), lbody = R.querySelector('.pz-lbody');
      lb.onclick = () => { lbody.hidden = !lbody.hidden; lb.setAttribute('aria-expanded', String(!lbody.hidden)); };
      R.querySelector('.pz-again').onclick = () => start(P.d, pz.id);
      R.querySelector('.pz-next').onclick = () => { const all = P.d.puzzles, i = all.findIndex(x => x.id === pz.id); start(P.d, all[(i + 1) % all.length].id); };
      R.querySelector('.pz-list').onclick = back;
    }
    root.querySelector('.pz-back').onclick = back;
    root.querySelector('.pz-looks').onclick = () => { if (window.__isfLooks) window.__isfLooks.open(); };
    const info = root.querySelector('.pz-info');
    info.onclick = () => { P.fold = !P.fold; fold.hidden = !P.fold; info.setAttribute('aria-expanded', String(!!P.fold)); };
    if (playing() !== wasPlaying) { wasPlaying = playing(); if (window.__isfFocus) window.__isfFocus.apply(); }          // T-149: a table over the page: the top bar steps aside
  }
  // a tap on a card opens it (its actions are buttons in the viewer, T-134); a graveyard or exile pile opens as a list, newest first
  function tap(e) {
    if (!P || !P.sc) return;
    const t = e.target, m = t.closest && t.closest('.vs-seat .mtg[data-iid]');
    if (m && A.cardOf(m)) { e.stopPropagation(); return A.viewCard(A.cardOf(m), m); }
    const pile = t.closest && t.closest('.vs-pile.grave, .vs-pile.exile');
    if (pile) { const x = P.sc.games[+pile.dataset.pid], list = ((pile.classList.contains('grave') ? x.graveyard : x.exile) || []).map(i => i.card).reverse(); if (list.length) { e.stopPropagation(); A.viewCard(list[0], list); } }
  }
  window.addEventListener('isf-look', () => { if (P && tbl && P.phase !== 'setup' && root && root.contains(tbl.arena)) render(); });          // your playmat or sleeves changed
  const pool = x => x.hand.concat(x.command || []);
  // T-134: the card viewer is where a card's actions are. A tap on a card of yours opens it; Cast / Play, abilities, loyalty and the attack pick are buttons in it.
  // Anything that cannot be done now is shown greyed with the reason, and with nothing to do the viewer is for reading only.
  const dis = (ok, why) => ok ? '' : why;
  A.addViewerActions((card, el) => {
    const btn = el && el.closest && el.closest('.pz-card, .pz-perm'); if (!btn || !P || P.phase === 'over' || !P.sc) return null;
    const g = P.sc.g, iid = +btn.dataset.iid, me = P.phase === 'me' && !P.busy, out = [], waiting = me ? '' : 'Not your turn yet';
    const hand = g.hand.concat(g.command || []).find(i => i.iid === iid);
    if (hand) {
      const isLand = !!hand.card.a.isLand, nm = hand.card.name.split(' // ')[0], ok = isLand ? G.canPlayLand(g) : castable(g, hand);
      out.push([(isLand ? 'Play ' : 'Cast ') + nm, () => run(isLand ? (gs => G.playLandCard(gs[0], gs[0].hand.find(x => x.iid === iid))) : (gs => G.castCard(gs[0], pool(gs[0]).find(x => x.iid === iid)))), 'primary', false, waiting || dis(ok, isLand ? 'No land drop left' : 'Not enough mana')]);
      return out;
    }
    const perm = g.battlefield.find(p => p.iid === iid); if (!perm) return null;
    if (P.atk && G.canAttack(g, perm)) { const on = P.atkSel.has(iid); out.push([on ? 'Keep it home' : 'Attack with this', () => { if (on) P.atkSel.delete(iid); else P.atkSel.add(iid); render(); }, 'primary', true, waiting]); }
    let menu = []; try { menu = G.abilityMenu(g, perm); } catch (e) { menu = []; }
    menu.forEach((m, i) => out.push([(m.label || 'Ability').slice(0, 60) + (m.cost ? ' · ' + m.cost : ''), () => run(gs => { const p = gs[0].battlefield.find(x => x.iid === iid); return p ? G.useAbility(gs[0], p, i) : null; }), '', false, waiting || dis(m.ok, m.why || 'Cannot be used now')]));
    if (perm.card.a.isPlaneswalker) { let st = null; try { st = G.loyaltyState(g, perm, g); } catch (e) { st = null; } if (st) st.list.forEach(it => out.push([it.label + ': ' + String(it.text).slice(0, 48), () => run(gs => { const p = gs[0].battlefield.find(x => x.iid === iid); return p ? G.useLoyalty(gs[0], p, it.i, gs[0]) : null; }), '', false, waiting || dis(it.ok, it.why || 'Cannot be used now')])); }
    return out;
  });

  // the tab: its picker is made when it is first shown; leaving it closes an open question; Escape goes back to the picker
  new MutationObserver(() => { if (document.body.dataset.view === 'puzzle') mount(); else leave(); }).observe(document.body, { attributes: true, attributeFilter: ['data-view'] });
  let viewerWasOpen = false;          // Esc that closes the card viewer must not also leave the puzzle (T-134)
  document.addEventListener('keydown', e => { if (e.key === 'Escape') viewerWasOpen = !!document.querySelector('#lightbox.show'); }, true);
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && !viewerWasOpen && document.body.dataset.view === 'puzzle' && P && !document.querySelector('.ch-sheet')) back(); });
  if (document.body.dataset.view === 'puzzle') mount();

  window.ISFPuzzle = { open, state: () => P, progress: load, picker: () => DATA && DATA.then(picker) };
  window.__isfPuzzle = window.ISFPuzzle;
})();
