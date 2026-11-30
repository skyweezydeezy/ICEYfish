/* On-screen effects for famous cards: a lightning strike for Lightning Bolt, a tornado for Cyclonic Rift, and ten more (Sol Ring, Rhystic
 * Study, Mana Drain, Swords to Plowshares, Demonic Tutor, Smothering Tithe, Counterspell, Brainstorm, Toxic Deluge, Wheel of Fortune).
 *
 * Purely cosmetic, like the sounds (card-sounds.js); the engine never sees any of this. An effect plays when its card is cast,
 * on the Practice table, Duel and Pod, the same moments its sound plays. Nothing plays while the app is out of sight, or while
 * a Duel or Pod game is run straight to the end.
 *
 * Gentle on the eyes: one soft flash, never repeated flashing. People who ask their device for reduced motion get the bolt
 * fading out with no flash at all.
 *
 * Adding a card: add an entry to FX below, named exactly as on the card (the front face of a two-faced card).
 */
(function () {
  'use strict';
  const reduce = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const NS = 'http://www.w3.org/2000/svg';
  const rnd = (a, b) => a + Math.random() * (b - a);

  // A jagged line from a to b: split each segment in two and push the middle sideways, a few times over.
  function jag(a, b, rough, depth) {
    let pts = [a, b];
    for (let d = 0; d < depth; d++) {
      const next = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i - 1], q = pts[i], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const nx = -(q[1] - p[1]) / (len || 1), ny = (q[0] - p[0]) / (len || 1), off = rnd(-1, 1) * len * rough;
        next.push([(p[0] + q[0]) / 2 + nx * off, (p[1] + q[1]) / 2 + ny * off], q);
      }
      pts = next;
    }
    return pts;
  }
  const d = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' L');

  // A bolt of lightning from the top of the screen, slanting down across it, with a couple of forks.
  function lightning() {
    const W = window.innerWidth, H = window.innerHeight;
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'fx-bolt'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<defs><filter id="fxGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="${Math.max(4, W / 160)}"/></filter></defs>`;
    const left = Math.random() < 0.5, x0 = W * (left ? rnd(0.12, 0.38) : rnd(0.62, 0.88)), x1 = W * (left ? rnd(0.58, 0.9) : rnd(0.1, 0.42));
    const main = jag([x0, -10], [x1, H * rnd(0.72, 0.92)], 0.22, 6);
    const paths = [main];
    for (let f = 0; f < 2; f++) {                            // forks: from somewhere along the bolt, shorter and fainter
      const at = main[Math.floor(main.length * rnd(0.25, 0.6))], ang = Math.atan2(main[main.length - 1][1] - at[1], main[main.length - 1][0] - at[0]) + rnd(-0.9, 0.9);
      const len = H * rnd(0.12, 0.25);
      paths.push(jag(at, [at[0] + Math.cos(ang) * len, at[1] + Math.abs(Math.sin(ang)) * len], 0.3, 4));
    }
    const width = Math.max(2, W / 450);
    paths.forEach((pts, i) => {
      const glow = document.createElementNS(NS, 'path'), core = document.createElementNS(NS, 'path');
      glow.setAttribute('d', d(pts)); glow.setAttribute('class', 'fx-glow'); glow.setAttribute('filter', 'url(#fxGlow)'); glow.setAttribute('stroke-width', width * (i ? 3 : 5));
      core.setAttribute('d', d(pts)); core.setAttribute('class', 'fx-core'); core.setAttribute('stroke-width', width * (i ? 0.8 : 1.6));
      svg.append(glow, core);
    });
    document.body.appendChild(svg);
    const done = () => svg.remove();
    if (reduce()) { svg.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' }).onfinish = done; return; }
    // the bolt races down, flickers once, and fades; the screen lights up once with it
    svg.querySelectorAll('path').forEach(p => {
      const L = p.getTotalLength(); p.style.strokeDasharray = L; p.animate([{ strokeDashoffset: L }, { strokeDashoffset: 0 }], { duration: 110, easing: 'ease-in', fill: 'backwards' });
    });
    svg.animate([{ opacity: 1 }, { opacity: 1, offset: 0.2 }, { opacity: 0.4, offset: 0.32 }, { opacity: 1, offset: 0.42 }, { opacity: 0 }], { duration: 750, easing: 'ease-out' }).onfinish = done;
    const flash = document.createElement('div'); flash.className = 'fx-flash';
    document.body.appendChild(flash);
    flash.animate([{ opacity: 0 }, { opacity: 1, offset: 0.06 }, { opacity: 0 }], { duration: 600, easing: 'ease-out' }).onfinish = () => flash.remove();
  }

  // A tornado over a part of the screen (rect): a swaying funnel of spinning rings with debris, sweeping across it.
  function tornado(r, ms) {
    const box = document.createElement('div'); box.className = 'fx-tornado';
    const w = Math.min(r.width * 0.42, r.height * 0.9, 340), hgt = Math.min(r.height * 0.98, w * 2.3);
    box.style.cssText = `left:${r.left}px;top:${r.top + r.height - hgt}px;width:${r.width}px;height:${hgt}px`;
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${w} ${hgt}`); svg.setAttribute('width', w); svg.setAttribute('height', hgt); svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', 'fx-funnel');
    // a misty funnel behind the rings: wide and soft at the top, a thin twisting tail at the ground
    const fy = t => hgt * (1 - t) * 0.94 + hgt * 0.03, fx = t => w * (0.06 + 0.44 * Math.pow(t, 1.35)) * 1.05, fs = t => Math.sin(t * 3.1) * w * 0.06;
    const side = s => Array.from({ length: 11 }, (_, i) => { const t = s > 0 ? i / 10 : 1 - i / 10; return `${(w / 2 + fs(t) + s * fx(t)).toFixed(1)} ${fy(t).toFixed(1)}`; }).join(' L');
    let rings = `<defs><linearGradient id="fxMist" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fb2c2" stop-opacity=".5"/><stop offset="1" stop-color="#6f8291" stop-opacity=".15"/></linearGradient>` +
      `<filter id="fxSoft"><feGaussianBlur stdDeviation="${(w / 40).toFixed(1)}"/></filter></defs>` +
      `<path d="M${side(1)} L${side(-1)} Z" fill="url(#fxMist)" filter="url(#fxSoft)" class="fx-mist"/>`;
    const N = 13;
    for (let i = 0; i < N; i++) {                            // rings: narrow at the ground, wide at the top
      const t = i / (N - 1), y = hgt * (1 - t) * 0.94 + hgt * 0.03, rx = w * (0.06 + 0.44 * Math.pow(t, 1.35)), ry = rx * 0.22, sway = Math.sin(t * 3.1) * w * 0.06;
      rings += `<ellipse cx="${w / 2 + sway}" cy="${y}" rx="${rx}" ry="${ry}" class="fx-ring" style="animation-duration:${(0.45 + t * 0.5).toFixed(2)}s;stroke-width:${(1.5 + t * 3).toFixed(1)}" stroke-dasharray="${(rx * 0.9).toFixed(0)} ${(rx * 0.5).toFixed(0)}"/>`;
    }
    for (let i = 0; i < 16; i++) {                           // debris whirling around the funnel
      const t = Math.random(), y = hgt * (1 - t) * 0.9, rx = w * (0.1 + 0.42 * t);
      rings += `<rect width="${4 + Math.random() * 6}" height="${2 + Math.random() * 3}" class="fx-debris" style="--rx:${rx.toFixed(0)}px;--y:${y.toFixed(0)}px;--c:${(w / 2).toFixed(0)}px;animation-duration:${(0.5 + Math.random() * 0.6).toFixed(2)}s;animation-delay:-${Math.random().toFixed(2)}s"/>`;
    }
    svg.innerHTML = rings; box.appendChild(svg); document.body.appendChild(box);
    const travel = r.width - w;
    svg.animate([{ transform: `translateX(${travel * 0.05}px)` }, { transform: `translateX(${travel * 0.55}px)`, offset: 0.45 }, { transform: `translateX(${travel * 0.3}px)`, offset: 0.7 }, { transform: `translateX(${travel * 0.9}px)` }], { duration: ms, easing: 'ease-in-out' });
    box.animate([{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }], { duration: ms }).onfinish = () => box.remove();
    return { centre: t => ({ x: r.left + travel * t + w / 2, y: r.top + r.height - hgt * 0.45 }) };
  }

  // Cyclonic Rift: a tornado over the opponents' side, and every card it returned flies up into the wind and into its owner's hand.
  // The game has already moved the cards when this runs, but the screen still shows them: the ones no longer on their owner's
  // battlefield are the ones that were returned. Each is copied where it stands and the copy is thrown; the real table redraws
  // underneath without them.
  function rift(ctx) {
    const ms = 2400;
    const V = window.__isfVersus, gm = ctx && ctx.mode && V && V[ctx.mode] && V[ctx.mode].game;
    const root = gm ? document.getElementById('tab-' + ctx.mode) : document.getElementById('tab-table');
    const area = root && (gm ? root.querySelector('.vs-opps') : root.querySelector('.table-main'));
    if (!area || !area.getClientRects().length) return;
    const flying = [];
    if (gm) for (const seat of root.querySelectorAll('.vs-seat.opp[data-pid]')) {
      const g = gm.games[+seat.dataset.pid]; if (!g) continue;
      const still = new Set(g.battlefield.map(p => p.iid)), hand = seat.querySelector('.vs-backs') || seat.querySelector('.vs-plate') || seat;
      for (const el of seat.querySelectorAll('.vs-pc[data-iid]')) if (!still.has(+el.dataset.iid) && el.getClientRects().length) flying.push({ el, hand });
    }
    const ghosts = flying.slice(0, 40).map(({ el, hand }) => {
      const r = el.getBoundingClientRect(), c = el.cloneNode(true);
      c.className += ' fx-ghost'; c.removeAttribute('data-iid');
      c.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
      document.body.appendChild(c);
      return { c, r, hand };
    });
    if (reduce()) { ghosts.forEach(({ c }) => c.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600 }).onfinish = () => c.remove()); return; }
    const tw = tornado(area.getBoundingClientRect(), ms);
    ghosts.forEach(({ c, r, hand }, i) => {
      const h = hand.getBoundingClientRect(), wind = tw.centre(0.35 + Math.random() * 0.3);
      const dx1 = wind.x - (r.left + r.width / 2) + (Math.random() - 0.5) * 80, dy1 = wind.y - (r.top + r.height / 2) - 40 - Math.random() * 60;
      const dx2 = h.left + h.width / 2 - (r.left + r.width / 2), dy2 = h.top + h.height / 2 - (r.top + r.height / 2);
      const spin = (Math.random() < 0.5 ? -1 : 1) * (540 + Math.random() * 360);
      c.animate([
        { transform: 'none', opacity: 1 },
        { transform: 'translate(0,-6px) rotate(-4deg)', opacity: 1, offset: 0.18 },                                     // the wind catches it
        { transform: `translate(${dx1}px,${dy1}px) rotate(${spin * 0.6}deg) scale(.75)`, opacity: 1, offset: 0.62 },   // swept into the funnel
        { transform: `translate(${dx2}px,${dy2}px) rotate(${spin}deg) scale(.12)`, opacity: 0.2 },                     // thrown into its owner's hand
      ], { duration: ms * 0.85, delay: 250 + i * 55, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'both' }).onfinish = () => c.remove();
    });
  }

  // ---- ten more full-screen card effects (T-UI-ANIM) ----
  // Each is drawn into a "stage" laid over the table of the tab it was cast on (Practice, Duel or Pod; the whole window if that tab or an
  // element in it is missing), from the element positions at that moment. They last about 1.8 to 2.4 seconds, ctx.short halves them and the
  // speed slider slows them up to 3x. None flashes the screen. With reduced motion the finished picture simply fades out (no movement).
  const tm = ctx => { const A = window.__isfApi; return (ctx && ctx.short ? 0.5 : 1) * Math.min(3, Math.max(1, A && A.slow ? A.slow() : 1)); };
  const vis = el => el && el.getClientRects().length && el.getBoundingClientRect().width > 8 ? el : null;
  function zone(ctx) {                                       // the part of the window the effect is drawn over
    const root = document.getElementById(ctx && ctx.mode && ctx.mode !== 'practice' ? 'tab-' + ctx.mode : 'tab-table');
    const b = vis(root) ? root.getBoundingClientRect() : { left: 0, top: 0, width: innerWidth, height: innerHeight };
    const l = Math.max(0, b.left), t = Math.max(0, b.top), rr = Math.min(innerWidth, b.left + b.width), bb = Math.min(innerHeight, b.top + b.height);
    return rr - l > 80 && bb - t > 80 ? { left: l, top: t, width: rr - l, height: bb - t, root } : { left: 0, top: 0, width: innerWidth, height: innerHeight, root: null };
  }
  const an = (el, frames, o) => reduce() || !el.animate ? null : el.animate(frames, Object.assign({ duration: 1000, easing: 'ease-out', fill: 'both' }, o));
  const box = (p, cls, css, html) => { const e = document.createElement('div'); e.className = cls; if (css) e.style.cssText = css; if (html) e.innerHTML = html; p.appendChild(e); return e; };
  const px = n => n.toFixed(1) + 'px';
  function fx(ctx, ms, cls, build) {
    const r = zone(ctx); ms *= tm(ctx);
    const s = document.createElement('div'); s.className = 'fx-stage ' + cls; s.setAttribute('aria-hidden', 'true');
    s.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
    document.body.appendChild(s);
    const end = () => s.remove(); setTimeout(end, ms + 1500);
    const o = { s, W: r.width, H: r.height, u: Math.min(r.width, r.height), ms, ctx,
      hand() {                                               // the middle of the player's hand, in stage coordinates
        const h = r.root && vis(r.root.querySelector(ctx && ctx.mode && ctx.mode !== 'practice' ? '.vs-hand' : '#zHand')), b = h && h.getBoundingClientRect();
        return b ? { x: b.left + b.width / 2 - r.left, y: b.top + b.height / 2 - r.top } : { x: r.width / 2, y: r.height * 0.92 };
      } };
    try { build(o); } catch (e) { end(); return; }
    const f = reduce() ? s.animate([{ opacity: 0.85 }, { opacity: 0 }], { duration: 700, easing: 'ease-out' }) : s.animate([{ opacity: 0 }, { opacity: 1, offset: 0.08 }, { opacity: 1, offset: 0.82 }, { opacity: 0 }], { duration: ms });
    f.onfinish = end;
  }
  const star = n => Array.from({ length: n }, (_, i) => i);

  // Sol Ring: a ring of amber light blooms at the centre and pulses outwards in rings, with sparks flying off.
  function solRing(o) {
    const cx = o.W / 2, cy = o.H * 0.56, R = o.u * 0.6;
    star(4).forEach(i => { const e = box(o.s, 'fx-sr-ring', `left:${px(cx - R)};top:${px(cy - R)};width:${px(R * 2)};height:${px(R * 2)}`);
      an(e, [{ transform: 'scale(.04)', opacity: 0 }, { opacity: 1, offset: 0.22 }, { transform: 'scale(1)', opacity: 0 }], { duration: o.ms * 0.7, delay: i * o.ms * 0.13, easing: 'cubic-bezier(.2,.7,.3,1)' }); });
    const c = box(o.s, 'fx-sr-core', `left:${px(cx - o.u * 0.06)};top:${px(cy - o.u * 0.06)};width:${px(o.u * 0.12)};height:${px(o.u * 0.12)}`);
    an(c, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: 0.2 }, { transform: 'scale(.8)', opacity: 0.9, offset: 0.6 }, { transform: 'scale(0)', opacity: 0 }], { duration: o.ms * 0.85 });
    star(16).forEach(() => { const a = rnd(0, 6.283), dist = R * rnd(0.45, 1.05), sp = box(o.s, 'fx-sr-spark', `left:${px(cx - 3)};top:${px(cy - 3)}`);
      an(sp, [{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${px(Math.cos(a) * dist)},${px(Math.sin(a) * dist)}) scale(.2)`, opacity: 0 }], { duration: o.ms * rnd(0.4, 0.6), delay: o.ms * rnd(0.08, 0.3) }); });
  }

  // Rhystic Study: a violet eye opens over the table, glances left and right, and a scanning line sweeps down the table.
  function rhystic(o) {
    const ew = Math.min(o.W * 0.7, o.u * 0.95, 440), eh = ew * 0.5;
    const e = box(o.s, 'fx-rs-eye', `left:${px(o.W / 2 - ew / 2)};top:${px(o.H * 0.4 - eh / 2)};width:${px(ew)};height:${px(eh)}`,
      `<svg viewBox="0 0 200 100" width="100%" height="100%"><defs><radialGradient id="fxIris"><stop offset="0" stop-color="#e6d7ff"/><stop offset=".55" stop-color="#8f6bff"/><stop offset="1" stop-color="#3b2a9a"/></radialGradient><clipPath id="fxLid"><path d="M8 50 Q100 -8 192 50 Q100 108 8 50 Z"/></clipPath></defs>` +
      `<path d="M8 50 Q100 -8 192 50 Q100 108 8 50 Z" fill="#0d0a22" stroke="#b79cff" stroke-width="3"/><g clip-path="url(#fxLid)"><g class="fx-rs-iris"><circle cx="100" cy="50" r="27" fill="url(#fxIris)"/><circle cx="100" cy="50" r="11" fill="#07041a"/><circle cx="92" cy="42" r="5" fill="#fff" opacity=".85"/></g></g></svg>`);
    an(e, [{ transform: 'scaleY(.04)', opacity: 0 }, { transform: 'scaleY(1)', opacity: 1, offset: 0.2 }, { transform: 'scaleY(1)', opacity: 1, offset: 0.7 }, { transform: 'scaleY(.04)', opacity: 0 }], { duration: o.ms * 0.92, easing: 'ease-in-out' });
    const iris = e.querySelector('.fx-rs-iris'); if (iris) an(iris, [{ transform: 'translateX(-26px)' }, { transform: 'translateX(26px)', offset: 0.5 }, { transform: 'translateX(0)' }], { duration: o.ms * 0.6, delay: o.ms * 0.2, easing: 'ease-in-out' });
    const sc = box(o.s, 'fx-rs-scan'); an(sc, [{ transform: 'translateY(-10%)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translateY(${px(o.H)})`, opacity: 0.9 }], { duration: o.ms * 0.45, delay: o.ms * 0.38, easing: 'ease-in-out' });
  }

  // Mana Drain: a violet whirlpool in the middle of the table; arms and motes of light spiral in and are swallowed, ending in one pulse.
  function drain(o) {
    const cx = o.W / 2, cy = o.H * 0.5, R = o.u * 0.5;
    let arms = ''; star(4).forEach(a => { const pts = star(36).map(i => { const t = i / 35, r = R * (1 - t * 0.95), an_ = a * 1.5708 + t * 8.5; return `${(R + Math.cos(an_) * r).toFixed(1)} ${(R + Math.sin(an_) * r).toFixed(1)}`; }); arms += `<path d="M${pts.join(' L')}" class="fx-md-arm" style="opacity:${0.95 - a * 0.12}"/>`; });
    const w = box(o.s, 'fx-md-whirl', `left:${px(cx - R)};top:${px(cy - R)};width:${px(R * 2)};height:${px(R * 2)}`, `<svg viewBox="0 0 ${R * 2} ${R * 2}" width="100%" height="100%">${arms}</svg>`);
    an(w, [{ transform: 'rotate(0) scale(.2)', opacity: 0 }, { transform: 'rotate(-200deg) scale(1)', opacity: 1, offset: 0.25 }, { transform: 'rotate(-640deg) scale(.95)', opacity: 1, offset: 0.7 }, { transform: 'rotate(-900deg) scale(.05)', opacity: 0 }], { duration: o.ms * 0.88, easing: 'ease-in' });
    star(26).forEach(() => { const a0 = rnd(0, 360), wr = box(o.s, 'fx-md-orbit', `left:${px(cx)};top:${px(cy)}`), m = box(wr, 'fx-md-mote'), d = o.ms * rnd(0.45, 0.65), dl = o.ms * rnd(0.05, 0.3);
      an(wr, [{ transform: `rotate(${a0}deg)` }, { transform: `rotate(${a0 + 560}deg)` }], { duration: d, delay: dl, easing: 'ease-in' });
      an(m, [{ transform: `translateX(${px(R * rnd(0.6, 1.05))}) scale(1)`, opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: 'translateX(0) scale(.2)', opacity: 0.2 }], { duration: d, delay: dl, easing: 'ease-in' }); });
    const p = box(o.s, 'fx-md-pulse', `left:${px(cx - o.u * 0.07)};top:${px(cy - o.u * 0.07)};width:${px(o.u * 0.14)};height:${px(o.u * 0.14)}`);
    an(p, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(0)', opacity: 0, offset: 0.62 }, { transform: 'scale(1)', opacity: 1, offset: 0.76 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: o.ms * 0.95 });
  }

  // Swords to Plowshares: a blade of white light drops from above, a column of light follows it, and feathers rise from the spot.
  function swords(o) {
    const cx = o.W / 2, tipY = o.H * 0.58, bh = Math.min(o.H * 0.55, o.u * 0.75), bw = bh * 0.22;
    const beam = box(o.s, 'fx-sw-beam', `left:${px(cx - o.u * 0.14)};top:0;width:${px(o.u * 0.28)};height:${px(tipY)}`);
    an(beam, [{ opacity: 0, transform: 'scaleX(.2)' }, { opacity: 0.9, transform: 'scaleX(1)', offset: 0.3 }, { opacity: 0.5, offset: 0.6 }, { opacity: 0, transform: 'scaleX(.6)' }], { duration: o.ms * 0.8, delay: o.ms * 0.12 });
    const bl = box(o.s, 'fx-sw-blade', `left:${px(cx - bw / 2)};top:${px(tipY - bh)};width:${px(bw)};height:${px(bh)}`,
      `<svg viewBox="0 0 44 200" width="100%" height="100%"><path d="M22 200 L33 150 L30 44 L14 44 L11 150 Z" fill="#f7fbff" stroke="#ffe9a8" stroke-width="2"/><path d="M22 192 L22 44" stroke="#b9d4ff" stroke-width="2"/><rect x="2" y="30" width="40" height="9" rx="3" fill="#ffd96a"/><rect x="18" y="4" width="8" height="28" rx="3" fill="#e2b84a"/></svg>`);
    an(bl, [{ transform: `translateY(${px(-tipY - bh)})`, opacity: 1 }, { transform: 'translateY(0)', opacity: 1, offset: 0.22 }, { transform: 'translateY(0)', opacity: 1, offset: 0.62 }, { transform: 'translateY(0)', opacity: 0 }], { duration: o.ms * 0.85, easing: 'cubic-bezier(.5,0,.9,.6)' });
    const rg = box(o.s, 'fx-sw-ring', `left:${px(cx - o.u * 0.2)};top:${px(tipY - o.u * 0.05)};width:${px(o.u * 0.4)};height:${px(o.u * 0.1)}`);
    an(rg, [{ transform: 'scale(.1)', opacity: 0 }, { transform: 'scale(.1)', opacity: 0, offset: 0.2 }, { transform: 'scale(.4)', opacity: 1, offset: 0.26 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: o.ms * 0.8 });
    star(18).forEach(() => { const f = box(o.s, 'fx-sw-feather', `left:${px(cx + rnd(-o.u * 0.12, o.u * 0.12))};top:${px(tipY)}`), rise = rnd(o.H * 0.25, o.H * 0.5), sw = rnd(-o.u * 0.12, o.u * 0.12), rot = rnd(-70, 70);
      an(f, [{ transform: 'translate(0,0) rotate(0) scale(.4)', opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: `translate(${px(sw)},${px(-rise * 0.55)}) rotate(${rot}deg) scale(1)`, opacity: 1, offset: 0.55 }, { transform: `translate(${px(-sw * 0.6)},${px(-rise)}) rotate(${-rot}deg) scale(.8)`, opacity: 0 }], { duration: o.ms * rnd(0.5, 0.65), delay: o.ms * rnd(0.22, 0.45), easing: 'ease-out' }); });
  }

  // Demonic Tutor: a crimson portal with a turning pentagram opens, a card rises out of it and flies to your hand, and it closes.
  function tutor(o) {
    const cx = o.W / 2, cy = o.H * 0.5, P = o.u * 0.55, h = o.hand();
    const sp = star(5).map(i => { const a = -1.5708 + i * 2.5133; return `${(100 + Math.cos(a) * 84).toFixed(1)},${(100 + Math.sin(a) * 84).toFixed(1)}`; }).join(' ');
    const p = box(o.s, 'fx-dt-portal', `left:${px(cx - P / 2)};top:${px(cy - P / 2)};width:${px(P)};height:${px(P)}`,
      `<svg viewBox="0 0 200 200" width="100%" height="100%"><defs><radialGradient id="fxPortal"><stop offset="0" stop-color="#050005"/><stop offset=".6" stop-color="#2a0010"/><stop offset=".92" stop-color="#b3122f"/><stop offset="1" stop-color="#ff4a3a" stop-opacity=".1"/></radialGradient></defs>` +
      `<circle cx="100" cy="100" r="96" fill="url(#fxPortal)"/><g class="fx-dt-rune"><circle cx="100" cy="100" r="90" fill="none" stroke="#ff6a52" stroke-width="2.5" stroke-dasharray="14 7"/><polygon points="${sp}" fill="none" stroke="#ff8f7a" stroke-width="2" stroke-linejoin="round" transform="" /></g></svg>`);
    an(p, [{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1)', opacity: 1, offset: 0.22 }, { transform: 'scale(1)', opacity: 1, offset: 0.72 }, { transform: 'scale(0)', opacity: 0 }], { duration: o.ms * 0.92, easing: 'cubic-bezier(.3,.8,.4,1)' });
    const g = p.querySelector('.fx-dt-rune'); if (g) an(g, [{ transform: 'rotate(0)' }, { transform: 'rotate(260deg)' }], { duration: o.ms * 0.9, easing: 'linear' });
    const cw = o.u * 0.13, c = box(o.s, 'fx-dt-card', `left:${px(cx - cw / 2)};top:${px(cy - cw * 0.7)};width:${px(cw)};height:${px(cw * 1.4)}`);
    an(c, [{ transform: 'translate(0,0) scale(.2) rotate(0)', opacity: 0 }, { transform: `translate(0,${px(-P * 0.32)}) scale(1) rotate(-6deg)`, opacity: 1, offset: 0.3 }, { transform: `translate(0,${px(-P * 0.34)}) scale(1) rotate(-6deg)`, opacity: 1, offset: 0.42 }, { transform: `translate(${px(h.x - cx)},${px(h.y - cy)}) scale(.55) rotate(8deg)`, opacity: 0.25 }], { duration: o.ms * 0.85, delay: o.ms * 0.12, easing: 'ease-in-out' });
    star(12).forEach(() => { const e = box(o.s, 'fx-dt-ember', `left:${px(cx + rnd(-P * 0.35, P * 0.35))};top:${px(cy + rnd(-P * 0.1, P * 0.2))}`);
      an(e, [{ transform: 'translateY(0) scale(1)', opacity: 0 }, { opacity: 1, offset: 0.2 }, { transform: `translateY(${px(-rnd(P * 0.3, P * 0.7))}) scale(.3)`, opacity: 0 }], { duration: o.ms * rnd(0.3, 0.5), delay: o.ms * rnd(0.2, 0.55) }); });
  }

  // Smothering Tithe: a shower of gold coins pours down the table, spinning, and bounces where it lands.
  function tithe(o) {
    const cs = Math.max(16, Math.min(32, o.u * 0.05));
    star(30).forEach(() => { const x = rnd(0.04, 0.96) * o.W - cs / 2, land = o.H * rnd(0.72, 0.94), e = box(o.s, 'fx-tt-coin', `left:${px(x)};top:${px(land - cs)};width:${px(cs)};height:${px(cs)}`, '<i></i>');
      const d = o.ms * rnd(0.4, 0.5), dl = o.ms * rnd(0, 0.4), hop = o.H * 0.07;
      an(e, [{ transform: `translateY(${px(-land - cs)}) rotate(${rnd(-30, 30)}deg)`, opacity: 1 }, { transform: 'translateY(0)', opacity: 1, offset: 0.62, easing: 'ease-out' }, { transform: `translateY(${px(-hop)})`, opacity: 1, offset: 0.8, easing: 'ease-in' }, { transform: 'translateY(0)', opacity: 1 }], { duration: d, delay: dl, easing: 'cubic-bezier(.5,0,.9,.6)' });
      const i = e.firstChild; an(i, [{ transform: 'scaleX(1)' }, { transform: 'scaleX(.12)', offset: 0.25 }, { transform: 'scaleX(1)', offset: 0.5 }, { transform: 'scaleX(.12)', offset: 0.75 }, { transform: 'scaleX(1)' }], { duration: d, delay: dl, easing: 'linear' }); });
  }

  // Counterspell: a blue sigil slams shut around the spell, which cracks and bursts into glass shards that fly out.
  function counter(o) {
    const cx = o.W / 2, cy = o.H * 0.48, S = o.u * 0.62, cw = o.u * 0.17;
    const sg = box(o.s, 'fx-cs-sigil', `left:${px(cx - S / 2)};top:${px(cy - S / 2)};width:${px(S)};height:${px(S)}`,
      `<svg viewBox="0 0 200 200" width="100%" height="100%"><circle cx="100" cy="100" r="94" fill="none" stroke="#6fd3ff" stroke-width="4"/><circle cx="100" cy="100" r="76" fill="none" stroke="#a8e6ff" stroke-width="2" stroke-dasharray="3 7"/><polygon points="100,34 157,67 157,133 100,166 43,133 43,67" fill="rgba(80,170,255,.12)" stroke="#8fdcff" stroke-width="3" stroke-linejoin="round"/><path d="M100 54 L140 124 L60 124 Z M100 146 L60 76 L140 76 Z" fill="none" stroke="#d2f2ff" stroke-width="2"/></svg>`);
    an(sg, [{ transform: 'scale(2.3) rotate(-70deg)', opacity: 0 }, { transform: 'scale(1) rotate(0)', opacity: 1, offset: 0.2 }, { transform: 'scale(1) rotate(0)', opacity: 1, offset: 0.6 }, { transform: 'scale(.82) rotate(20deg)', opacity: 0 }], { duration: o.ms * 0.9, easing: 'cubic-bezier(.6,0,.2,1)' });
    const card = box(o.s, 'fx-cs-card', `left:${px(cx - cw / 2)};top:${px(cy - cw * 0.7)};width:${px(cw)};height:${px(cw * 1.4)}`);
    an(card, [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'scale(1)', offset: 0.35 }, { opacity: 1, transform: 'scale(1) translateX(2px)', offset: 0.4 }, { opacity: 1, transform: 'scale(1) translateX(-2px)', offset: 0.44 }, { opacity: 0, transform: 'scale(1)', offset: 0.45 }, { opacity: 0 }], { duration: o.ms * 0.9 });
    star(16).forEach(i => { const a = i / 16 * 6.283 + rnd(-0.2, 0.2), dist = o.u * rnd(0.22, 0.5), sz = cw * rnd(0.22, 0.45), e = box(o.s, 'fx-cs-shard', `left:${px(cx - sz / 2)};top:${px(cy - sz / 2)};width:${px(sz)};height:${px(sz)}`);
      an(e, [{ transform: 'translate(0,0) rotate(0) scale(1)', opacity: 0 }, { opacity: 1, offset: 0.01 }, { transform: `translate(${px(Math.cos(a) * dist)},${px(Math.sin(a) * dist)}) rotate(${rnd(-300, 300)}deg) scale(.4)`, opacity: 0 }], { duration: o.ms * 0.45, delay: o.ms * 0.4, easing: 'cubic-bezier(.1,.7,.3,1)' }); });
  }

  // Brainstorm: three cards shoot out of your hand into a fan above, hang there in a halo of thought, and are drawn back.
  function brain(o) {
    const h = o.hand(), cw = Math.max(40, Math.min(o.u * 0.16, 110)), fy = o.H * 0.34;
    star(3).forEach(i => { const k = i - 1, x = o.W / 2 + k * cw * 1.45, y = fy + Math.abs(k) * cw * 0.2, c = box(o.s, 'fx-bs-card', `left:${px(x - cw / 2)};top:${px(y - cw * 0.7)};width:${px(cw)};height:${px(cw * 1.4)}`);
      const a = `translate(${px(h.x - x)},${px(h.y - y)}) scale(.3) rotate(0)`, up = `translate(0,0) scale(1) rotate(${k * 14}deg)`, bob = `translate(0,${px(-cw * 0.07)}) scale(1) rotate(${k * 14}deg)`;
      an(c, [{ transform: a, opacity: 0 }, { transform: up, opacity: 1, offset: 0.32 }, { transform: bob, opacity: 1, offset: 0.52 }, { transform: up, opacity: 1, offset: 0.68 }, { transform: a, opacity: 0.2 }], { duration: o.ms * 0.88, delay: i * o.ms * 0.05, easing: 'ease-in-out' }); });
    star(14).forEach(i => { const a = i / 14 * 6.283, r0 = cw * rnd(1.3, 2.2), e = box(o.s, 'fx-bs-dot', `left:${px(o.W / 2)};top:${px(fy)}`);
      an(e, [{ transform: 'translate(0,0) scale(.3)', opacity: 0 }, { opacity: 0.9, offset: 0.4 }, { transform: `translate(${px(Math.cos(a) * r0)},${px(Math.sin(a) * r0 * 0.6)}) scale(1)`, opacity: 0 }], { duration: o.ms * 0.35, delay: o.ms * rnd(0.3, 0.5) }); });
  }

  // Toxic Deluge: a wall of sickly green sludge sweeps across the table with a bright toxic edge, bubbling, skulls drifting up in its wake.
  function deluge(o) {
    const wv = box(o.s, 'fx-td-wave', `left:${px(-o.W * 1.1)};top:-4%;width:${px(o.W * 1.3)};height:108%`);
    an(wv, [{ transform: 'translateX(0) skewX(0)' }, { transform: `translateX(${px(o.W * 1.6)}) skewX(-5deg)`, offset: 0.55 }, { transform: `translateX(${px(o.W * 2.4)}) skewX(0)` }], { duration: o.ms * 0.75, easing: 'ease-in-out' });
    star(24).forEach(() => { const x = rnd(0.02, 0.98) * o.W, y = rnd(0.35, 0.95) * o.H, sz = rnd(6, 16), e = box(o.s, 'fx-td-bub', `left:${px(x)};top:${px(y)};width:${px(sz)};height:${px(sz)}`);
      an(e, [{ transform: 'translateY(0) scale(.3)', opacity: 0 }, { opacity: 0.9, offset: 0.25 }, { transform: `translateY(${px(-o.H * rnd(0.12, 0.3))}) scale(1)`, opacity: 0 }], { duration: o.ms * 0.4, delay: o.ms * (0.08 + 0.5 * x / o.W) }); });
    star(5).forEach(i => { const x = (0.12 + i * 0.19) * o.W, e = box(o.s, 'fx-td-skull', `left:${px(x)};top:${px(o.H * rnd(0.55, 0.8))};font-size:${px(o.u * 0.07)}`); e.textContent = '☠︎';
      an(e, [{ transform: 'translateY(0) scale(.6)', opacity: 0 }, { opacity: 0.85, offset: 0.3 }, { transform: `translateY(${px(-o.H * 0.25)}) scale(1.1)`, opacity: 0 }], { duration: o.ms * 0.5, delay: o.ms * (0.2 + 0.5 * x / o.W) }); });
  }

  // Wheel of Fortune: a flaming wheel of cards spins up in the middle of the table, then hurls its cards out as it burns away.
  function wheel(o) {
    const cx = o.W / 2, cy = o.H * 0.5, D = o.u * 0.62;
    let sp = '', cds = ''; star(8).forEach(i => { sp += `<line x1="100" y1="100" x2="100" y2="14" stroke="#ffb347" stroke-width="3" transform="rotate(${i * 45} 100 100)"/>`; cds += `<rect x="90" y="2" width="20" height="28" rx="3" fill="#fff1d0" stroke="#ff7a1a" stroke-width="2.5" transform="rotate(${i * 45} 100 100)"/>`; });
    const w = box(o.s, 'fx-wf-wheel', `left:${px(cx - D / 2)};top:${px(cy - D / 2)};width:${px(D)};height:${px(D)}`,
      `<svg viewBox="0 0 200 200" width="100%" height="100%"><circle cx="100" cy="100" r="80" fill="rgba(255,90,20,.12)" stroke="#ff8a1f" stroke-width="6"/>${sp}${cds}<circle cx="100" cy="100" r="15" fill="#ffd27a" stroke="#ff6a1a" stroke-width="4"/></svg>`);
    an(w, [{ transform: 'rotate(0) scale(.15)', opacity: 0 }, { transform: 'rotate(240deg) scale(1)', opacity: 1, offset: 0.25 }, { transform: 'rotate(900deg) scale(1)', opacity: 1, offset: 0.7 }, { transform: 'rotate(1080deg) scale(1.3)', opacity: 0 }], { duration: o.ms * 0.9, easing: 'cubic-bezier(.4,0,.5,1)' });
    star(6).forEach(i => { const a = i / 6 * 6.283 + rnd(-0.3, 0.3), dist = o.u * rnd(0.5, 0.8), cw = D * 0.11, e = box(o.s, 'fx-wf-card', `left:${px(cx - cw / 2)};top:${px(cy - cw * 0.7)};width:${px(cw)};height:${px(cw * 1.4)}`);
      an(e, [{ transform: 'translate(0,0) rotate(0) scale(.6)', opacity: 0 }, { transform: `translate(${px(Math.cos(a) * D * 0.4)},${px(Math.sin(a) * D * 0.4)}) rotate(0) scale(1)`, opacity: 1, offset: 0.08 }, { transform: `translate(${px(Math.cos(a) * dist)},${px(Math.sin(a) * dist)}) rotate(${rnd(-540, 540)}deg) scale(.7)`, opacity: 0 }], { duration: o.ms * 0.4, delay: o.ms * 0.55 }); });
  }
  const stg = (ms, cls, f) => ctx => fx(ctx, ms, cls, f);

  const FX = {
    'Lightning Bolt': lightning,
    'Cyclonic Rift': rift,
    'Sol Ring': stg(1900, 'fx-solring', solRing),
    'Rhystic Study': stg(2200, 'fx-rhystic', rhystic),
    'Mana Drain': stg(2200, 'fx-drain', drain),
    'Swords to Plowshares': stg(2300, 'fx-swords', swords),
    'Demonic Tutor': stg(2400, 'fx-tutor', tutor),
    'Smothering Tithe': stg(2000, 'fx-tithe', tithe),
    'Counterspell': stg(1900, 'fx-counter', counter),
    'Brainstorm': stg(2200, 'fx-brain', brain),
    'Toxic Deluge': stg(2400, 'fx-deluge', deluge),
    'Wheel of Fortune': stg(2400, 'fx-wheel', wheel),
  };
  const key = n => String(n || '').split(' // ')[0].trim().toLowerCase();
  const BY = {}; for (const n of Object.keys(FX)) BY[key(n)] = FX[n];
  const played = [];                                         // names of the effects played, newest last (for automated UI tests)
  let last = 0;

  // ctx: where it happens. { mode: 'duel' | 'pod' } on those tabs; nothing on the Practice table.
  function play(name, ctx) {
    const fn = BY[key(name)]; if (!fn) return false;
    played.push(name); if (played.length > 30) played.shift();
    if (document.hidden || (ctx && ctx.skip) || performance.now() - last < 500) return true;   // one at a time: two effects at once is just noise
    last = performance.now();
    try { fn(ctx); } catch (e) { /* a broken effect never stops the game */ }
    return true;
  }
  // T-150, Demonic Consultation: the game has already moved every card, so the screen replays it, one card at a time: a chip names the
  // card that was named, each exiled or revealed card is shown large (the exile count ticking up), and the named card lands in hand
  // with a highlight. Cosmetic only (pointer-events none). Skipped with reduced motion, while the app is out of sight and while a
  // game is run or replayed at full speed (ctx.skip); ctx.short (the table's Fast box) halves it; the speed slider slows it up to 3x.
  const revealed = [];                                       // the steps shown, newest last (for automated UI tests)
  let revealRun = 0;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function consultReveal(list, ctx) {
    if (reduce() || document.hidden || (ctx && ctx.skip)) return false;
    const A = window.__isfApi, run = ++revealRun;
    document.querySelectorAll('.fx-consult').forEach(n => n.remove());
    const named = list.find(e => e.phase === 'name'), cards = list.filter(e => e.inst && e.phase !== 'name'), found = list.find(e => e.phase === 'find');
    const root = (ctx && ctx.mode && document.getElementById('tab-' + ctx.mode)) || document.getElementById('tab-table') || document.body;
    const box = document.createElement('div'); box.className = 'fx-consult'; box.setAttribute('aria-hidden', 'true');
    const chip = document.createElement('div'); chip.className = 'fx-consult-chip';
    chip.textContent = named && named.name ? `Naming: ${named.name}` : 'Naming: a card that is not in the library';
    const stage = document.createElement('div'); stage.className = 'fx-consult-stage';
    const count = document.createElement('div'); count.className = 'fx-consult-count'; count.textContent = 'Exiled: 0';
    box.append(chip, stage, count); document.body.appendChild(box);
    revealed.push({ phase: 'name', name: named && named.name }); if (revealed.length > 80) revealed.shift();
    const slowF = Math.min(3, Math.max(1, A && A.slow ? A.slow() : 1)), base = (ctx && ctx.short ? 0.5 : 1) * slowF;
    const step = Math.max(150, Math.min(750, 10000 / Math.max(1, cards.length))) * base;
    const tile = inst => { const c = inst.card; let el = null; try { if (A && A.cardEl) el = A.cardEl(c, { eager: true }); } catch (e) { el = null; } if (!el) { el = document.createElement('div'); el.className = 'mtg'; el.textContent = c.name; } return el; };
    await sleep(350 * base);
    let exiled = 0;
    for (const e of cards) {
      if (run !== revealRun) return true;
      const isFind = e.phase === 'find';
      stage.replaceChildren(); const el = tile(e.inst); el.classList.add('fx-consult-card'); if (isFind) el.classList.add('fx-found'); stage.appendChild(el);
      el.animate([{ opacity: 0, transform: 'translateY(10px) scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: Math.min(180, step * 0.4), easing: 'ease-out' });
      if (!isFind) { exiled++; count.textContent = `Exiled: ${exiled}`; } else count.textContent = `Exiled: ${exiled}, found it`;
      revealed.push({ phase: e.phase, name: e.inst.card.name }); if (revealed.length > 80) revealed.shift();
      await sleep(isFind ? step * 1.8 : step);
    }
    if (run !== revealRun) return true;
    if (found) {                                             // the named card lands in hand: a highlight on it there
      const hand = root.querySelector(`[data-iid="${found.inst.iid}"]`);
      if (hand && hand.getClientRects().length) { hand.classList.add('fx-found-hand'); setTimeout(() => hand.classList.remove('fx-found-hand'), 2000 * base); }
    }
    box.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }).onfinish = () => box.remove();
    return true;
  }
  // T-151: the steps of a key interaction on the table: the card that causes it glows, and each loyalty badge or poison badge ticks from its old
  // value to its new one, in the order of the log (engine events 'explain': planeswalker entry and loyalty cost, proliferate, poison, the poison loss).
  // The game has already moved; this replays it. Cosmetic only. Skipped with reduced motion, while hidden and while a game runs at full speed (ctx.skip);
  // ctx.short halves the pauses and the speed slider slows them. The log carries the same lines whatever happens here.
  const ticked = [];                                         // the cues shown, newest last (for automated UI tests)
  let cueRun = 0;
  async function explainCues(list, ctx) {
    if (reduce() || document.hidden || (ctx && ctx.skip)) return false;
    const run = ++cueRun, A = window.__isfApi;
    const root = (ctx && ctx.mode && document.getElementById('tab-' + ctx.mode)) || document.getElementById('tab-table') || document.body;
    const slowF = Math.min(3, Math.max(1, A && A.slow ? A.slow() : 1)), base = (ctx && ctx.short ? 0.5 : 1) * slowF, T = ms => sleep(ms * base);
    const card = iid => iid == null ? null : root.querySelector(`[data-iid="${iid}"]`) || document.querySelector(`.table [data-iid="${iid}"]`);
    const glow = iid => { const el = card(iid); if (el && el.getClientRects().length) { el.classList.add('fx-src'); setTimeout(() => el.classList.remove('fx-src'), 1100 * base); } return !!el; };
    const note = (kind, from, to, what) => { ticked.push({ kind, from, to, what }); if (ticked.length > 80) ticked.shift(); };
    const tickEl = async (el, fmt, from, to) => {
      if (!el || !el.getClientRects().length) return;
      const dir = to >= from ? 1 : -1, n = Math.abs(to - from), pause = Math.max(90, Math.min(260, 900 / Math.max(1, n)));
      el.classList.add('fx-tick'); let v = from; el.textContent = fmt(v);
      while (v !== to && run === cueRun) { await T(pause); v += dir; el.textContent = fmt(v); }
      await T(240); el.classList.remove('fx-tick');
    };
    const loyEl = iid => { const c = card(iid); return c && c.querySelector('.loyalty'); };
    const poisonEl = pid => { const pl = pid != null && root.querySelector(`.vs-plate[data-pid="${pid}"] .vs-ps`); return pl || root.querySelector('#hPoison') || document.getElementById('hPoison'); };
    const pFmt = el => (el && el.id === 'hPoison' ? v => v + ' / 10' : v => '☠ ' + v + '/10');
    await T(150);
    for (const e of list) {
      if (run !== cueRun) return true;
      if (e.phase === 'pwEnter' || e.phase === 'pwCost') {
        const iid = e.perm && e.perm.iid; (e.byIids || []).forEach(glow); if (e.byIids && e.byIids.length) await T(350);
        await tickEl(loyEl(iid), v => '◆ ' + v, e.from, e.to); note('loyalty', e.from, e.to, e.perm && e.perm.card && e.perm.card.name);
      } else if (e.phase === 'prolif') {
        if (e.source) glow(e.source.iid); (e.byIids || []).forEach(glow); await T(450);
        for (const it of e.items || []) {
          if (run !== cueRun) return true;
          if (it.kind === 'poison') { const pe = poisonEl(it.pid); await tickEl(pe, pFmt(pe), it.from, it.to); note('poison', it.from, it.to, it.who); }
          else if (it.kind === 'loyalty') { await tickEl(loyEl(it.perm.iid), v => '◆ ' + v, it.from, it.to); note('loyalty', it.from, it.to, it.perm.card.name); }
          else { glow(it.perm.iid); await T(250); note(it.kind, it.from, it.to, it.perm.card.name); }
        }
      } else if (e.phase === 'poison' && !e.grouped) {
        if (e.source) glow(e.source.iid); const pe = poisonEl(e.victimPid); await tickEl(pe, pFmt(pe), e.from, e.to); note('poison', e.from, e.to, e.text);
      } else if (e.phase === 'poisonLoss') {
        const pl = e.victimPid != null && root.querySelector(`.vs-plate[data-pid="${e.victimPid}"]`); if (pl) { pl.classList.add('fx-lose'); setTimeout(() => pl.classList.remove('fx-lose'), 2200 * base); }
        note('loss', 10, 10, e.text); await T(400);
      }
    }
    return true;
  }
  // a batch of engine events: play the effect of the first card cast that has one
  function events(ev, ctx) {
    const cs = (ev || []).filter(e => e && e.type === 'consult');
    const xs = (ev || []).filter(e => e && e.type === 'explain');
    if (xs.length) { explainCues(xs, ctx).catch(() => {}); }          // T-151
    if (cs.length) { consultReveal(cs, ctx).catch(() => document.querySelectorAll('.fx-consult').forEach(n => n.remove())); }
    for (const e of ev || []) if (e && e.type === 'cast' && e.inst && e.inst.card && play(e.inst.card.name, ctx)) return;
  }
  window.__isfFx = { play, events, played, revealed, ticked, cards: () => Object.keys(FX) };
})();
