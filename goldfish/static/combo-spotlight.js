/* Combo spotlight (T-148, step 1): when the Fastest-win Watch replay reaches the turn that wins, the replay pauses and the cards of the combo
   (or, when the win is not a combo, the cards that did the work) come to the foreground one by one, each with a caption. Skippable, never blocking.
   plan(G, decks, optsList, names, spec): runs the replay's own game headless (the same seed, so the same game) and reads what the winning turn did.
   show(opts): the overlay. Used by versus.js through window.ISFSpot; touches no engine behaviour. Works in Node for the pure part (plan). */
(function (root) {
  'use strict';
  const front = n => String(n).split(' // ')[0];
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const same = (a, b) => a === b || front(a) === front(b);
  // where the engine says a combo piece is: "the pieces are X (on the battlefield), Y (in the graveyard)" (its "Combo steps:" note)
  const PIECES = /([^,()]+?) \((on the battlefield|in the graveyard|in hand|in exile|in the command zone|in the library)\)/g;

  function plan(G, decks, optsList, names, spec) {
    let last = {};
    let pod;
    try {
      pod = G.playPod(decks, optsList, spec.seed >>> 0, names, spec.first, (g, ev) => {
        const t = last[g.pid]; if (t && t.turn === g.turn) t.ev.push(...ev); else last[g.pid] = { turn: g.turn, ev: ev.slice() };
      });
    } catch (e) { return null; }
    const m = pod.match, w = m.winner == null ? null : pod.games[m.winner]; if (!w || w.pid !== 0 || !last[w.pid]) return null;
    const ev = last[w.pid].ev, unique = decks[w.pid].unique || [], winPly = 2 * (m.round - 1) + m.order.indexOf(w);
    return build(w, ev, unique, winPly);
  }
  // the same reading, from the events of a winning turn and the winner's game: w = { winBy, comboInfo, turn }
  function build(w, ev, unique, winPly) {
    const cardOf = n => unique.find(c => same(c.name, n)) || null;
    const nameOf = x => x && x.card ? x.card.name : null;
    const cast = new Set(), acted = new Map(), dealt = new Map(), order = [];
    const seen = n => { if (n && !order.includes(n)) order.push(n); };
    for (const e of ev) {
      if (e.type === 'cast') { const n = nameOf(e.inst); if (n) { cast.add(n); seen(n); } }
      else if (e.type === 'activate' || e.type === 'trigger') { const n = nameOf(e.source) || nameOf(e.inst); if (n) { const a = acted.get(n) || { n: 0, text: '' }; a.n++; a.text = a.text || e.text || ''; acted.set(n, a); seen(n); } }
      else if (e.type === 'damage') { const n = nameOf(e.source); if (n) { dealt.set(n, (dealt.get(n) || 0) + (e.n || 0)); seen(n); } }
    }
    const note = (re) => (ev.filter(e => e.type === 'note' && re.test(e.text || '')).pop() || {}).text || '';
    const zones = new Map(), stepsNote = note(/^Combo steps: /).replace(/^Combo steps: /, '');
    stepsNote.replace(PIECES, (_, n, z) => { zones.set(n.replace(/^(the pieces are|,)\s*/, '').trim(), z); return ''; });
    const isCombo = !!(w.winBy && w.winBy.kind === 'combo' && w.comboInfo);
    let names2 = isCombo ? (w.comboInfo.cards || []).filter(n => cardOf(n)) : order.filter(n => cardOf(n) && !/^(Plains|Island|Swamp|Mountain|Forest)$/.test(n)).slice(0, 5);
    if (isCombo && names2.length < 2) names2 = order.filter(n => cardOf(n)).slice(0, 4);
    if (!names2.length) return null;
    const cards = names2.map(n => {
      const c = cardOf(n), z = [...zones].find(([k]) => same(k, n)), a = [...acted].find(([k]) => same(k, n)), d = [...dealt].find(([k]) => same(k, n));
      const did = [];
      if ([...cast].some(k => same(k, n))) did.push('cast on the winning turn');
      if (a) did.push(`triggered or activated ${a[1].n === 1 ? 'once' : a[1].n + ' times'}`);
      if (d && d[1]) did.push(`dealt ${d[1]} damage`);
      if (z) did.push(`ends the turn ${z[1]}`);
      const role = [...cast].some(k => same(k, n)) ? 'Cast' : a ? 'Triggers' : z && z[1] === 'on the battlefield' ? 'In play' : z && /command/.test(z[1]) ? 'Commander' : z ? 'In ' + z[1].replace(/^in (the )?/, '') : 'Part of it';
      return { name: n, card: c, role, did: did.length ? 'In this game: ' + did.join(', ') + '.' : '', oracle: c.front_oracle != null ? c.front_oracle : c.oracle_text || '' };
    });
    const steps = stepsNote && !/^the pieces are /.test(stepsNote) ? stepsNote : '';          // the engine's written steps, when the combo has them
    const title = isCombo ? (w.comboInfo.name || 'Combo') : 'The winning turn';
    return { winPly, unique, winKind: w.winBy && w.winBy.kind, kind: isCombo ? 'combo' : 'win', title, text: isCombo ? w.comboInfo.text : (note(/out of the game|wins/i) || '').replace(/^☠\s*/, ''), steps, cards, turn: w.turn, wins: isCombo ? '' : 'No combo was declared: these are the cards that cast, triggered and dealt damage on the winning turn.' };
  }

  // "How it works": the engine's own words only (combos.js summary text, the "Combo steps:" note); the detail folds behind the ⓘ.
  function how(p) {
    const head = p.kind === 'combo' ? p.text : p.wins, more = [p.kind === 'combo' ? p.steps : p.text].concat(p.cards.filter(c => c.did).map(c => front(c.name) + ' · ' + c.did.replace(/^In this game: /, ''))).filter(x => x && x !== head);
    return `<b>How ${p.kind === 'combo' ? 'the combo' : 'the win'} works</b><span>${esc(head)}</span>` + (more.length ? `<details class="cs-more"><summary title="More detail"><svg class="fa" data-icon="circle-info" aria-hidden="true"><use href="#fa-circle-info"></use></svg></summary>${more.map(m => `<span class="cs-steps">${esc(m)}</span>`).join('')}</details>` : '');
  }
  // The overlay: step 0 = the cards together under the banner, steps 1..N = one card each. Resolves when the person plays it out, skips or closes.
  function show(o) {
    const p = o.plan, host = o.host || document.body, cardEl = o.cardEl;
    return new Promise(done => {
      let i = 0; const N = p.cards.length, T = N + (o.how ? 1 : 0);
      const ov = document.createElement('div'); ov.className = 'cs-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Combo spotlight');
      const finish = () => { document.removeEventListener('keydown', key, true); ov.remove(); done(); };
      function draw() {
        const cap = o.how && i === T ? how(p)
          : i === 0
          ? `<b>${esc(p.kind === 'combo' ? 'Combo: ' + p.cards.map(c => front(c.name)).join(' + ') : 'The winning turn')}</b><span>${esc(p.kind === 'combo' ? p.text : p.wins)}</span>${p.steps ? `<span class="cs-steps">${esc(p.steps)}</span>` : ''}`
          : (() => { const c = p.cards[i - 1]; return `<span class="cs-st">Step ${i} of ${N}</span><b>${esc(c.name)}</b>` + (c.oracle ? `<span class="cs-or">${esc(c.oracle)}</span>` : '') + (c.did ? `<span class="cs-did">${esc(c.did)}</span>` : ''); })();
        ov.querySelector('.cs-cap').innerHTML = cap;
        ov.querySelectorAll('.cs-slot').forEach((s, k) => { s.classList.toggle('now', i === k + 1); s.classList.toggle('dim', i > 0 && i <= N && i !== k + 1); });
        ov.querySelector('.cs-dots').innerHTML = Array.from({ length: T + 1 }, (_, k) => `<i class="${k === i ? 'now' : k < i ? 'd' : ''}"></i>`).join('');
        ov.querySelector('.cs-back').disabled = i === 0;
        ov.querySelector('.cs-next').innerHTML = i === T ? (o.how ? 'Done' : '<svg class="fa" data-icon="play" aria-hidden="true"><use href="#fa-play"></use></svg> Play it out') : 'Next ›';
      }
      function go(d) { if (d > 0 && i === T) return finish(); i = Math.max(0, Math.min(T, i + d)); draw(); }
      function key(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); go(-1); } }
      ov.innerHTML = `<div class="cs-banner"><svg class="fa" data-icon="film" aria-hidden="true"><use href="#fa-film"></use></svg> ${esc(p.title)} · turn ${esc(p.turn)}</div><div class="cs-row">${p.cards.map((c, k) => `<div class="cs-slot"><span class="cs-n">${k + 1}</span><span class="cs-card"></span><span class="cs-role">${esc(c.role)}</span></div>`).join('')}</div>` +
        `<div class="cs-cap" aria-live="polite"></div><div class="cs-ctl"><button class="cs-back ghost" type="button">‹ Back</button><span class="cs-dots"></span><button class="cs-next primary" type="button">Next ›</button><button class="cs-skip ghost" type="button" title="Skip the explanation and watch the turn">Skip</button><button class="cs-close ghost" type="button" aria-label="Close"><svg class="fa" data-icon="xmark" aria-hidden="true"><use href="#fa-xmark"></use></svg></button></div>`;
      ov.querySelectorAll('.cs-card').forEach((s, k) => { const c = p.cards[k].card; if (c && cardEl) s.appendChild(cardEl(c, { eager: true })); else s.textContent = p.cards[k].name; });
      ov.querySelector('.cs-back').onclick = () => go(-1); ov.querySelector('.cs-next').onclick = () => go(1);
      ov.querySelector('.cs-skip').onclick = finish; ov.querySelector('.cs-close').onclick = finish;
      document.addEventListener('keydown', key, true);
      host.appendChild(ov); draw();
    });
  }
  // ---- Slow replay (T-148, step 2): the events of one turn step of the winning turn, one at a time, in a dock under the table.
  // caption(e): plain words from the engine's own event (card names, its note/ability text); null for bookkeeping events. Nothing is invented.
  const cardName = x => x && x.card ? x.card.name : (x && x.name) || '';
  function caption(e) {
    if (!e) return null;
    switch (e.type) {
      case 'draw': return { text: 'Draws a card.', card: cardName(e.inst) };
      case 'land': { const n = cardName(e.perm) || cardName(e.inst); return n ? { text: `Plays the land ${n}.`, card: n } : null; }
      case 'cast': { const n = cardName(e.inst) || cardName(e.perm); return n ? { text: `Casts ${n}${e.toGrave ? ' (it goes to the graveyard)' : ''}.`, card: n } : null; }
      case 'activate': case 'trigger': { const n = cardName(e.source) || cardName(e.inst); return n ? { text: `${n} ${e.type === 'trigger' ? 'triggers' : 'is activated'}${e.text ? ': ' + e.text : '.'}`, card: n } : null; }
      case 'mana': return e.n ? { text: `${cardName(e.source) || 'A source'} adds ${e.n} mana.`, card: cardName(e.source) } : null;
      case 'damage': { const n = cardName(e.source); return e.n ? { text: `${n || 'It'} deals ${e.n} damage.`, card: n } : null; }
      case 'combo': return e.name ? { text: `Combo assembled: ${e.name}${e.cards && e.cards.length ? ' (' + e.cards.join(' + ') + ')' : ''}.`, card: '' } : null;
      case 'note': return e.text ? { text: String(e.text).replace(/^☠\s*/, ''), card: cardName(e.source) } : null;
      default: return null;
    }
  }
  // T-148 step 4: a real game (Duel, Pod, Practice) won by a combo: its own winning turn can be watched again. g = the winner's game, ev = what that turn did.
  function fromEvents(g, ev) { try { return g && ev && ev.length ? build(g, ev, (g.deck && g.deck.unique) || [], 0) : null; } catch (e) { return null; } }
  function offerHtml(p, src) {
    if (!p || (typeof localStorage !== 'undefined' && localStorage.getItem('isf_spotlight') === '0')) return '';
    const combo = p.winKind === 'combo';
    if (!combo && !p.cards.length) return '';
    const list = p.cards.map(c => front(c.name)).join(', '), detail = combo ? (p.text || p.title) + (list ? ` (${list})` : '') : `The cards that dealt damage or did the work on the winning turn: ${list}.`;
    return `<span class="cs-offer"><span class="cs-ol">${combo ? 'Watch how it won' : 'Watch the win'}</span> <details class="cs-more"><summary title="More detail"><svg class="fa" data-icon="circle-info" aria-hidden="true"><use href="#fa-circle-info"></use></svg></summary><span class="cs-steps">${esc(detail)}</span></details> <button class="ghost cs-replay" type="button" data-src="${esc(src || '')}">Replay</button></span>`;
  }
  // the slow replay of the winning turn of that very game, with Explain on its dock
  function replayWin(g, ev, ctx) {
    const p = fromEvents(g, ev); if (!p) return Promise.resolve();
    return slow({ ev, unique: p.unique, cardEl: ctx.cardEl, cue: ctx.cue, scale: ctx.scale, frame: ctx.frame, end: ctx.end, explain: () => explain({ plan: p, cardEl: ctx.cardEl }) });
  }
  const steps = ev => (ev || []).map(e => { const c = caption(e); return c && Object.assign(c, { e }); }).filter(Boolean);
  const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // The slow replay of a winning turn is a deliberate slow-mo: every step with a card (cast, land, ability, trigger...) stays 7 s, a step without one 3.5 s.
  // Nothing changes that: not the 🐢…🐇 pace, not a saved setting (the old 0.6…3 s menu is gone). Step with Next / Prev to go faster.
  const STEP_SEC = 7, BARE_SEC = 3.5;
  // show a dock for the events `ev`; resolves when the person reaches the end, closes it, or Skip. o: { ev, cardEl, cue(e), scale(), frame(e, i, n), end() }
  function slow(o) {
    const list = steps(o.ev); if (!list.length) return Promise.resolve();
    const host = o.host || document.body, RM = reduced();
    let i = 0, play = !RM, timer = 0;
    return new Promise(done => {
      const el = document.createElement('div'); el.className = 'cs-sl'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', 'Slow replay');
      el.innerHTML = '<span class="cs-slc"></span><div class="cs-slt"><span class="cs-sln"></span><span class="cs-slx" aria-live="polite"></span><span class="cs-slo"></span></div>' +
        '<div class="cs-slb"><button class="cs-slp ghost" type="button" aria-label="Previous step">‹ Prev</button><button class="cs-slpl primary" type="button"></button><button class="cs-sln2 primary" type="button">Next ›</button>' +
        `<span class="cs-slsec" title="Slow motion: 7 seconds on every card, Next goes faster">7 s a card</span>${o.explain ? '<button class="cs-slex ghost" type="button" title="Explain the combo"><svg class="fa" data-icon="lightbulb" aria-hidden="true"><use href="#fa-lightbulb"></use></svg> Explain</button>' : ''}<button class="cs-slx2 ghost" type="button" aria-label="Close"><svg class="fa" data-icon="xmark" aria-hidden="true"><use href="#fa-xmark"></use></svg></button></div>`;
      const mark = n => { document.querySelectorAll('.cs-hl').forEach(x => x.classList.remove('cs-hl')); if (n) document.querySelectorAll('.vs-game .mtg, .table .mtg').forEach(m => { const c = m._card; if (c && same(c.name, n)) m.classList.add('cs-hl'); }); };
      const stop = () => { clearTimeout(timer); timer = 0; };
      const finish = () => { stop(); mark(null); document.removeEventListener('keydown', key, true); document.body.classList.remove('cs-slowing'); el.remove(); if (o.end) { try { o.end(); } catch (x) {} } done(); };          // o.end: the table goes back to the real (final) state
      const arm = () => { stop(); if (play && !RM) timer = setTimeout(() => document.querySelector('.cs-ov') ? arm() : go(1), (list[i].card ? STEP_SEC : BARE_SEC) * 1000); };
      function draw() {
        const s = list[i];
        el.querySelector('.cs-sln').textContent = `Step ${i + 1} of ${list.length}`; el.querySelector('.cs-slx').textContent = s.text;
        const c = el.querySelector('.cs-slc'); c.replaceChildren();
        const card = s.card && o.unique && o.unique.find(u => same(u.name, s.card));
        el.querySelector('.cs-slo').textContent = card ? (card.front_oracle != null ? card.front_oracle : card.oracle_text || '') : '';          // what the card says, under the engine's words for the step
        if (card && o.cardEl) c.appendChild(o.cardEl(card, { eager: true }));
        if (o.frame) { try { o.frame(s.e, i, list.length); } catch (x) {} }          // T-148 snapshots: the table as it stood after this event (frame is given by the page; none = the table stays as it is)
        mark(s.card); if (o.cue) { try { o.cue(s.e || o.ev[0]); } catch (e) {} }
        el.querySelector('.cs-slp').disabled = i === 0;
        const pl = el.querySelector('.cs-slpl'); pl.innerHTML = play ? '<svg class="fa" data-icon="pause" aria-hidden="true"><use href="#fa-pause"></use></svg> Pause' : '<svg class="fa" data-icon="play" aria-hidden="true"><use href="#fa-play"></use></svg> Play'; pl.hidden = RM; pl.setAttribute('aria-pressed', play);
        el.querySelector('.cs-sln2').textContent = i === list.length - 1 ? 'Done ›' : 'Next ›';
        arm();
      }
      function go(d) { if (d > 0 && i === list.length - 1) return finish(); i = Math.max(0, Math.min(list.length - 1, i + d)); draw(); }
      function key(e) {
        const k = e.key; if (!['Escape', 'ArrowRight', 'ArrowLeft', ' '].includes(k) || document.querySelector('.cs-ov')) return;
        if (e.target && /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName) && k === ' ') return;
        e.preventDefault(); e.stopPropagation();
        if (k === 'Escape') finish(); else if (k === 'ArrowRight') go(1); else if (k === 'ArrowLeft') go(-1); else if (!RM) { play = !play; draw(); }
      }
      el.querySelector('.cs-slp').onclick = () => go(-1); el.querySelector('.cs-sln2').onclick = () => go(1);
      el.querySelector('.cs-slpl').onclick = () => { play = !play; draw(); };
      el.querySelector('.cs-slx2').onclick = finish;
      const ex = el.querySelector('.cs-slex'); if (ex) ex.onclick = () => { play = false; draw(); o.explain(); };
      let sx = null; el.addEventListener('touchstart', e => { sx = e.touches[0].clientX; }, { passive: true });
      el.addEventListener('touchend', e => { if (sx == null) return; const dx = e.changedTouches[0].clientX - sx; sx = null; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); }, { passive: true });
      document.addEventListener('keydown', key, true);
      document.body.classList.add('cs-slowing'); host.appendChild(el); draw();
    });
  }
  const explain = o => show(Object.assign({}, o, { how: true }));
  const closeSlow = () => { const b = document.querySelector('.cs-slx2'); if (b) b.click(); };
  const api = { plan, show, slow, caption, steps, closeSlow, explain, fromEvents, offerHtml, replayWin };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ISFSpot = api;
})(typeof self !== 'undefined' ? self : this);
