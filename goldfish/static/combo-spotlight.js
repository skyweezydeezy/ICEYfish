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
    return { winPly, kind: isCombo ? 'combo' : 'win', title, text: isCombo ? w.comboInfo.text : (note(/out of the game|wins/i) || '').replace(/^☠\s*/, ''), steps, cards, turn: w.turn, wins: isCombo ? '' : 'No combo was declared: these are the cards that cast, triggered and dealt damage on the winning turn.' };
  }

  // The overlay: step 0 = the cards together under the banner, steps 1..N = one card each. Resolves when the person plays it out, skips or closes.
  function show(o) {
    const p = o.plan, host = o.host || document.body, cardEl = o.cardEl;
    return new Promise(done => {
      let i = 0; const N = p.cards.length;
      const ov = document.createElement('div'); ov.className = 'cs-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', 'Combo spotlight');
      const finish = () => { document.removeEventListener('keydown', key, true); ov.remove(); done(); };
      function draw() {
        const cap = i === 0
          ? `<b>${esc(p.kind === 'combo' ? 'Combo: ' + p.cards.map(c => front(c.name)).join(' + ') : 'The winning turn')}</b><span>${esc(p.kind === 'combo' ? p.text : p.wins)}</span>${p.steps ? `<span class="cs-steps">${esc(p.steps)}</span>` : ''}`
          : (() => { const c = p.cards[i - 1]; return `<span class="cs-st">Step ${i} of ${N}</span><b>${esc(c.name)}</b>` + (c.oracle ? `<span class="cs-or">${esc(c.oracle)}</span>` : '') + (c.did ? `<span class="cs-did">${esc(c.did)}</span>` : ''); })();
        ov.querySelector('.cs-cap').innerHTML = cap;
        ov.querySelectorAll('.cs-slot').forEach((s, k) => { s.classList.toggle('now', i === k + 1); s.classList.toggle('dim', i > 0 && i !== k + 1); });
        ov.querySelector('.cs-dots').innerHTML = Array.from({ length: N + 1 }, (_, k) => `<i class="${k === i ? 'now' : k < i ? 'd' : ''}"></i>`).join('');
        ov.querySelector('.cs-back').disabled = i === 0;
        ov.querySelector('.cs-next').textContent = i === N ? '▶ Play it out' : 'Next ›';
      }
      function go(d) { if (d > 0 && i === N) return finish(); i = Math.max(0, Math.min(N, i + d)); draw(); }
      function key(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); finish(); } else if (e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); go(-1); } }
      ov.innerHTML = `<div class="cs-banner">🎞 ${esc(p.title)} · turn ${esc(p.turn)}</div><div class="cs-row">${p.cards.map((c, k) => `<div class="cs-slot"><span class="cs-n">${k + 1}</span><span class="cs-card"></span><span class="cs-role">${esc(c.role)}</span></div>`).join('')}</div>` +
        `<div class="cs-cap" aria-live="polite"></div><div class="cs-ctl"><button class="cs-back ghost" type="button">‹ Back</button><span class="cs-dots"></span><button class="cs-next primary" type="button">Next ›</button><button class="cs-skip ghost" type="button" title="Skip the explanation and watch the turn">Skip</button><button class="cs-close ghost" type="button" aria-label="Close">✕</button></div>`;
      ov.querySelectorAll('.cs-card').forEach((s, k) => { const c = p.cards[k].card; if (c && cardEl) s.appendChild(cardEl(c, { eager: true })); else s.textContent = p.cards[k].name; });
      ov.querySelector('.cs-back').onclick = () => go(-1); ov.querySelector('.cs-next').onclick = () => go(1);
      ov.querySelector('.cs-skip').onclick = finish; ov.querySelector('.cs-close').onclick = finish;
      document.addEventListener('keydown', key, true);
      host.appendChild(ov); draw();
    });
  }
  const api = { plan, show };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ISFSpot = api;
})(typeof self !== 'undefined' ? self : this);
