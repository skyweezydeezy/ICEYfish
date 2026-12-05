// A small battle scene under a progress bar while simulated games run (the user: "a fighting scene and animation going on the entire time").
// Flavour only: the bar stays the number. One call per run, right after the worker is made:
//   Battle.watch(worker, '#simProgress', 'dummy')   // your side against a training dummy (goldfish runs)
//   Battle.watch(worker, barEl, 'rival')             // two sides (Mirror match, Duel, Pod)
// The scene ends by itself when the worker sends its result or fails, and a new run on the same bar replaces it.
// It is CSS transforms only (nothing per game, no timers), pauses while the page is hidden, and stays off with reduced motion
// or with the Sound panel's "⚔️ Battle scene" switch (localStorage isf_battle = '0').
(function () {
  'use strict';
  const KEY = 'isf_battle';
  const live = new Map();          // bar element → { el, off }

  const enabled = () => {
    try { if (localStorage.getItem(KEY) === '0') return false; } catch (e) { /* storage blocked: on */ }
    return !(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  };

  // original figures: a little knight in the app's ice blue, a straw training dummy, and a rival knight in the warm accent
  const KNIGHT = (cls, crest) => `<svg class="bt-fig ${cls}" viewBox="0 0 40 40" aria-hidden="true">
    <g class="bt-body"><circle cx="17" cy="9" r="5"/>${crest}<path d="M12 15h10l2 13h-14z"/><path d="M13 28l-2 9M21 28l2 9" class="bt-line"/>
    <path d="M10 17c-5 1-6 9-1 11l3-2z" class="bt-shield"/></g>
    <g class="bt-arm"><path d="M22 18l6 2" class="bt-line"/><path d="M28 20l9-9" class="bt-blade"/><path d="M26 17l4 5" class="bt-line"/></g></svg>`;
  const HERO = KNIGHT('bt-hero', '<path d="M14 4l3-3 3 3" class="bt-line"/>');
  const RIVAL = KNIGHT('bt-rival', '<path d="M12 6l-3-4M22 6l3-4" class="bt-line"/>');
  const DUMMY = `<svg class="bt-fig bt-dummy" viewBox="0 0 40 40" aria-hidden="true"><path d="M20 22v18" class="bt-post"/><path d="M8 17h24" class="bt-post"/>
    <g class="bt-sack"><circle cx="20" cy="9" r="6"/><path d="M17 7l2 2m0-2l-2 2M21 7l2 2m0-2l-2 2" class="bt-eyes"/><path d="M14 15h12l-2 12h-8z"/></g></svg>`;

  function stop(bar) {
    const b = typeof bar === 'string' ? document.querySelector(bar) : bar, s = b && live.get(b);
    if (!s) return;
    live.delete(b); s.off(); s.el.remove();
  }

  function start(bar, kind) {
    const b = typeof bar === 'string' ? document.querySelector(bar) : bar;
    if (!b) return null;
    stop(b);
    if (!enabled()) return null;
    const el = document.createElement('div');
    el.className = 'battle bt-' + (kind === 'rival' ? 'rival-fight' : 'dummy-fight') + (document.hidden ? ' bt-paused' : '');
    el.setAttribute('aria-hidden', 'true');
    el.innerHTML = `<div class="bt-arena">${HERO}<span class="bt-spark"></span>${kind === 'rival' ? `<span class="bt-spark bt-spark-2"></span>${RIVAL}` : DUMMY}</div>`;
    const row = b.closest('.row') || b;           // beneath the bar's row, so the row's own layout is untouched
    row.insertAdjacentElement('afterend', el);
    live.set(b, { el, bar: b, off: () => {} });
    place(live.get(b));
    return el;
  }

  function watch(worker, bar, kind) {
    const b = typeof bar === 'string' ? document.querySelector(bar) : bar;
    const el = start(b, kind);
    if (!el || !worker || !worker.addEventListener) return;
    const onMsg = e => { if (e.data && typeof e.data === 'object' && 'result' in e.data) stop(b); };
    const onErr = () => stop(b);
    worker.addEventListener('message', onMsg); worker.addEventListener('error', onErr);
    live.get(b).off = () => { worker.removeEventListener('message', onMsg); worker.removeEventListener('error', onErr); };
  }

  // line the strip up under the bar itself (on a wide screen the bar can sit at the end of its row), kept inside the row
  function place(s) {
    s.el.style.marginLeft = '';
    const me = s.el.getBoundingClientRect(), bar = s.bar.getBoundingClientRect(), box = s.el.parentElement.getBoundingClientRect();
    if (!bar.width || !me.width) return;
    const room = box.right - parseFloat(getComputedStyle(s.el.parentElement).paddingRight || 0) - me.left;   // from the strip's own left edge to the end of its box
    const left = Math.max(0, Math.min(room - me.width, bar.left + bar.width / 2 - me.width / 2 - me.left));
    if (left > 1) s.el.style.marginLeft = left.toFixed(0) + 'px';
  }
  addEventListener('resize', () => { for (const s of live.values()) place(s); });

  document.addEventListener('visibilitychange', () => {
    for (const s of live.values()) s.el.classList.toggle('bt-paused', document.hidden);
  });

  const stopAll = () => { for (const b of [...live.keys()]) stop(b); };

  // The Policy lab's run (the owner, 2026-12-05: "an animation ... something being built in a lab"; then: no crane, "the little bottle with the bubbles"
  // and "the lines that are coloured and moving up" stay, add two more): a flask bubbles, a magnifying glass sweeps over three cards, a rack of
  // five test tubes fills as the run goes, and a tower of coloured lines goes up one block for each eighth of the whole run, so the scene shows how
  // far the run is. It lasts across the run's stages: Battle.lab(bar) starts it, .progress(p) (0..1) fills the tubes and raises the tower, .stop() ends it.
  // Same switch and reduced-motion rule; CSS only (no canvas, no timers).
  const FLASK = `<svg class="lb-flask" viewBox="0 0 30 40" aria-hidden="true"><path d="M11 3h8M12 3v11L4 34a3 3 0 0 0 3 4h16a3 3 0 0 0 3-4l-8-20V3" class="lb-glass"/>
    <path d="M7.5 27h15l3 7a2 2 0 0 1-2 3H6.5a2 2 0 0 1-2-3z" class="lb-liquid"/><circle class="lb-bub" cx="12" cy="31" r="1.6"/><circle class="lb-bub lb-bub-2" cx="17" cy="30" r="1.2"/><circle class="lb-bub lb-bub-3" cx="15" cy="32" r="1"/></svg>`;
  // three small cards with a magnifying glass sweeping across them
  const LOOK = `<svg class="lb-look" viewBox="0 0 52 40" aria-hidden="true"><rect x="3" y="12" width="12" height="17" rx="1.5" class="lb-card"/><rect x="19" y="12" width="12" height="17" rx="1.5" class="lb-card"/><rect x="35" y="12" width="12" height="17" rx="1.5" class="lb-card"/>
    <path d="M6 17h6M6 21h6M22 17h6M22 21h6M38 17h6M38 21h6" class="lb-text"/><g class="lb-lens"><circle cx="9" cy="14" r="6.5" class="lb-ring"/><path d="M13.7 18.7l7 7" class="lb-handle"/></g></svg>`;
  const TUBES = 5;
  // a rack of test tubes; each fills with the run (--f is how full it is, 0..1)
  const RACK = (() => { let t = ''; for (let i = 0; i < TUBES; i++) t += `<span class="lb-tube" style="--i:${i}"><span class="lb-fill"></span></span>`; return `<div class="lb-rack" aria-hidden="true">${t}</div>`; })();
  const BLOCKS = 8;
  function lab(bar) {
    const b = typeof bar === 'string' ? document.querySelector(bar) : bar;
    const none = { progress() {}, stop() {}, el: null };
    if (!b) return none;
    const el = start(b, 'lab'); if (!el) return none;
    el.className = 'battle bt-lab' + (document.hidden ? ' bt-paused' : '');
    let tower = ''; for (let i = 0; i < BLOCKS; i++) tower += `<span class="lb-block" style="--i:${i}"></span>`;
    el.innerHTML = `<div class="bt-arena lb-arena">${FLASK}${LOOK}${RACK}<div class="lb-tower">${tower}</div></div>`;
    const blocks = [...el.querySelectorAll('.lb-block')], fills = [...el.querySelectorAll('.lb-fill')];
    let shown = -1, shownF = -1;
    return {
      el,
      progress(p) {
        p = Math.max(0, Math.min(1, +p || 0));
        const f = Math.round(p * 100); if (f !== shownF) { shownF = f; fills.forEach((x, i) => x.style.setProperty('--f', Math.max(0, Math.min(1, p * TUBES - i)).toFixed(2))); }
        const n = Math.max(0, Math.min(BLOCKS, Math.floor(p * BLOCKS + 1e-9))); if (n === shown) return; shown = n; blocks.forEach((x, i) => x.classList.toggle('on', i < n));
      },
      stop() { if (live.get(b) && live.get(b).el === el) stop(b); }
    };
  }

  window.Battle = { watch, start, stop, stopAll, enabled, lab, KEY, running: () => live.size };
})();
