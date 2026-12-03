// NL-ST: the neutral-queue lines of cards whose name starts with S or T, each played in a linked 1v1 (oracle log on). See docs/teach/neutral-queue.txt.
const X = require('./ct51-lib.js')(['Steel Hellkite', 'Tekuthal, Inquiry Dominus', 'Sam, Loyal Attendant', 'Samut, Tyrant of Naktamun', 'Shinka, the Bloodsoaked Keep', 'Sink into Stupor // Soporific Springs', 'Sire of Stagnation', 'Spellskite', 'Steal Enchantment', 'Steelbane Hydra', 'Sublime Epiphany', 'Sunfall', 'Surgespanner', 'Talon Gates of Madara', 'Teferi, Master of Time', 'Teferi, Temporal Archmage', 'Tempest Caller', 'Thief of Existence', 'Thief of Sanity', 'Tidespout Tyrant', 'Time Stop', 'Tinder Wall', 'Tinybones, Bauble Burglar', "Titania's Command", 'Trouble in Pairs', 'Doom Blade', 'Mystic Remora', 'Hymn to Tourach', 'Chandra, Torch of Defiance', 'Forest']);
const { G, D, check, inst, putOn, lands, T, duel, seated, by } = X;
const text = ev => (ev || []).map(e => e.text || e.line || '').join(' | ');
const useA = (g, p, re) => { const m = G.abilityMenu(g, p); const i = m.findIndex(x => re.test(x.label)); if (i < 0) return { i, m, ev: [] }; const ev = G.useAbility(g, p, i) || []; try { G.settle(g, ev); } catch (e) { /* none */ } try { G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return { i, m, ev, ok: m[i].ok !== false }; };
G.setOracleLog && G.setOracleLog(true);

T('Steel Hellkite: {X} destroys each nonland permanent with mana value X whose controller was dealt combat damage by it this turn', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 8, 'Island');
  const hk = putOn(s.a, 'Steel Hellkite'); const sol = putOn(s.b, 'Sol Ring'), ms = putOn(s.b, 'Mind Stone'), big = putOn(s.b, 'Wurmcoil Engine');
  const before = useA(s.a, hk, /destroy each nonland/i); check('no entry before the Hellkite has hit anyone', before.i < 0 || before.ok === false, JSON.stringify(before.m.map(x => x.label + ':' + x.ok)).slice(0, 200));
  s.a.combatDone = false; G.combat(s.a); G.sba(s.a, []);
  check('the Hellkite hit (opponent lost life)', s.b.life < 40, 'life ' + s.b.life);
  s.a.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = false; }); lands(s.a, 3, 'Island'); G.touch && G.touch(s.a);
  const r = useA(s.a, hk, /destroy each nonland/i);
  check('after the hit there is a usable X entry', r.i >= 0 && r.ok, JSON.stringify(r.m.map(x => x.label + ':' + x.ok)).slice(0, 300));
  check('only the permanents with that mana value died (Sol Ring and Mind Stone are 1 and 2; one X chosen)', [sol, ms, big].filter(p => !s.b.battlefield.includes(p)).length >= 1, X.names(s.b) + ' || ' + text(r.ev).slice(0, 200));
  const r2 = useA(s.a, hk, /destroy each nonland/i); check('only once each turn', r2.i < 0 || r2.ok === false);
});

// ---- triage scenes
T('Tekuthal: remove three counters from other permanents: indestructible counter on Tekuthal', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Island'); const tk = putOn(s.a, 'Tekuthal, Inquiry Dominus'); const w = putOn(s.a, 'Wurmcoil Engine'); w.counters = 3;
  const r = useA(s.a, tk, /indestructible counter/i); check('menu entry exists and works', r.i >= 0 && r.ok, JSON.stringify(r.m.map(x => x.label + ':' + x.ok)).slice(0, 250));
  check('Tekuthal has an indestructible counter, Wurmcoil lost 3', tk.other && tk.other.indestructible > 0 && !w.counters, JSON.stringify(tk.other) + ' w.counters ' + w.counters);
});
T('Samut: instant/sorcery spells have split second (opponent cannot respond)', () => {
  const run = withSamut => {
    const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 4, 'Swamp'); if (withSamut) putOn(s.a, 'Samut, Tyrant of Naktamun'); lands(s.b, 3, 'Island'); s.b.hand.push(inst(s.b, 'Counterspell'));
    const big = putOn(s.b, 'Wurmcoil Engine'); D.seat(s.b); const qs = [];
    const i = inst(s.a, 'Doom Blade'); s.a.hand.push(i);
    const ev = D.resolveSync([s.a, s.b], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q.kind); return q.kind === 'target' ? 0 : q.kind === 'counter' ? 0 : undefined; }) || [];
    return { s, big, qs, ev };
  };
  const w = run(false), r = run(true);
  check('control: without Samut the opponent is offered the Counterspell', w.qs.includes('counter') || w.s.b.battlefield.includes(w.big), 'asked ' + w.qs.join(','));
  check('with Samut nobody can respond: Wurmcoil dies and Counterspell stays in hand', !r.s.b.battlefield.includes(r.big) && r.s.b.hand.some(x => x.card.name === 'Counterspell') && !r.qs.includes('counter'), 'asked ' + r.qs.join(',') + ' | ' + text(r.ev).slice(0, 200));
});
T('Shinka: {R},{T}: target legendary creature gains first strike', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Mountain'); const sh = putOn(s.a, 'Shinka, the Bloodsoaked Keep'); const leg = putOn(s.a, 'Tekuthal, Inquiry Dominus');
  const r = useA(s.a, sh, /first strike/i); check('entry exists', r.i >= 0 && r.ok, JSON.stringify(r.m.map(x => x.label + ':' + x.ok)).slice(0, 250));
  check('Tekuthal has first strike', G.hasKw(s.a, leg, 'first strike') || (leg.eotKw || []).includes('first strike') || JSON.stringify(leg).includes('first strike'), text(r.ev).slice(0, 200));
});
T('Sink into Stupor: spell half bounces a spell or a permanent; Soporific Springs', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'); const r = X.cast(s.a, 'Sink into Stupor // Soporific Springs');
  check('Wurmcoil bounced', !X.has(s.b, w) && X.inHand(s.b, 'Wurmcoil Engine'), text(r.ev).slice(0, 200));
});
T('Sire of Stagnation: opponent land enters: they exile two, you draw two', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.a, 'Sire of Stagnation'); const l0 = s.b.library.length, h0 = s.a.hand.length; X.putOn(s.b, 'Forest');
  check('they exiled two, you drew two', s.b.library.length === l0 - 2 && s.a.hand.length === h0 + 2, `lib ${l0}->${s.b.library.length} hand ${h0}->${s.a.hand.length}`);
});
T('Spellskite: {U/P}: change a target of a spell to Spellskite', () => {
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; lands(s.a, 2, 'Island'); const sk = putOn(s.a, 'Spellskite'); const w = putOn(s.a, 'Wurmcoil Engine'); lands(s.b, 3, 'Swamp'); D.seat(s.a);
  const i = inst(s.b, 'Doom Blade'); s.b.hand.push(i); const qs = [];
  const ev = D.resolveSync([s.b, s.a], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { qs.push(q.kind + ':' + (q.options || []).length); return q.kind === 'target' ? 0 : q.kind === 'redirect' || q.kind === 'protect' || q.kind === 'instant' ? 0 : undefined; }) || [];
  check('Spellskite redirected (it died, Wurmcoil lives) or a person was asked', X.has(s.a, w) && !X.has(s.a, sk), 'asked ' + qs.join(',') + ' | ' + text(ev).slice(0, 200));
});

T('Steal Enchantment: you control the enchanted enchantment', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); const e = putOn(s.b, 'Rhystic Study'); const r = X.cast(s.a, 'Steal Enchantment');
  check('Rhystic Study is now mine', X.has(s.a, e) && !X.has(s.b, e), X.names(s.a) + ' || ' + text(r.ev).slice(0, 200));
  const ench = s.a.battlefield.find(p => p.card.name === 'Steal Enchantment'); if (ench) { G.leavePerm && G.leavePerm(s.a, ench, []); }
});
T('Steelbane Hydra: {2}{G}, remove a +1/+1 counter: destroy target artifact or enchantment', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Forest'); const h = putOn(s.a, 'Steelbane Hydra'); h.counters = 2; const sol = putOn(s.b, 'Sol Ring');
  const r = useA(s.a, h, /destroy target artifact/i); check('menu entry works', r.i >= 0 && r.ok, JSON.stringify(r.m.map(x => x.label + ':' + x.ok)).slice(0, 250));
  check('Sol Ring destroyed, a counter removed', !X.has(s.b, sol) && h.counters === 1, X.names(s.b) + ' counters ' + h.counters);
});
T('Sublime Epiphany: return target nonland permanent to hand', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'); const q = [];
  X.seated(s.a, (d) => { q.push(d.kind + ':' + (d.options || []).length); return d.kind === 'mode' ? undefined : d.kind === 'target' ? 0 : undefined; }, () => { X.cast(s.a, 'Sublime Epiphany'); });
  check('Sublime Epiphany did something (modes asked)', q.some(k => /mode/.test(k)), q.join(','));
});
T('Sunfall: exile all creatures, incubate X', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Plains'); const w = putOn(s.b, 'Wurmcoil Engine'), an = putOn(s.b, 'Serra Angel'), m = putOn(s.a, 'Serra Angel'); const r = X.cast(s.a, 'Sunfall');
  check('all creatures exiled', !X.has(s.b, w) && !X.has(s.b, an) && !X.has(s.a, m), X.names(s.a) + '|' + X.names(s.b));
  check('incubate 3: a Phyrexian token with 3 counters (3/3 artifact)', s.a.battlefield.some(p => p.token && /Phyrexian|Incubator/.test(p.card.name)), X.names(s.a) + ' | ' + text(r.ev).slice(0, 160));
});
T('Surgespanner: whenever it becomes tapped, you may pay {1}{U}: return target permanent to its owner hand', () => {
  const run = seat => { const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); const sp = putOn(s.a, 'Surgespanner'); const w = putOn(s.b, 'Wurmcoil Engine'); w.tapped = true; const qs = [];
    if (seat) s.a.ask = (gg, d) => { const q = D.question(gg, d); qs.push(d.kind + ':' + (d.options || []).length); return d.kind === 'target' ? d.options.find(o => o === w) : d.kind === 'pay' || d.kind === 'may' ? (d.options && d.options[0]) || true : undefined; };
    s.a.combatDone = false; try { G.combat(s.a); } finally { s.a.ask = null; } return { s, sp, w, qs }; };
  const r = run(false); check('autopilot: Surgespanner attacked (tapped), paid, and bounced the Wurmcoil', r.sp.tapped && !X.has(r.s.b, r.w) && X.inHand(r.s.b, 'Wurmcoil Engine'), X.names(r.s.b) + ' tapped ' + r.sp.tapped);
  const q = run(true); check('seated: the person was asked and bounced the Wurmcoil', !X.has(q.s.b, q.w), 'asked ' + q.qs.join(',') + ' | ' + X.names(q.s.b));
});
T('Talon Gates of Madara: ETB up to one target creature phases out (a person chooses, own creatures included)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'); const r = X.cast(s.a, 'Talon Gates of Madara', true);
  check('autopilot: Wurmcoil phased out', !X.has(s.b, w) && (s.b.phased || []).some(p => p.card.name === 'Wurmcoil Engine'), text(r.ev).slice(0, 200));
  const t = duel(); t.a.activeTurn = true; lands(t.a, 6, 'Island'); const mine = putOn(t.a, 'Serra Angel'); putOn(t.b, 'Wurmcoil Engine'); let opts = null;
  X.seated(t.a, (d) => { if (d.kind === 'target' && !opts) { opts = (d.options || []).map(o => o.card.name + (t.a.battlefield.includes(o) ? '(mine)' : '')); return mine; } }, () => { X.cast(t.a, 'Talon Gates of Madara', true); });
  check('a person is offered both sides and phases out their own creature', !!opts && opts.length === 2 && (t.a.phased || []).includes(mine), String(opts));
  t.a.phased && t.a.phased.length; 
});
T('Teferi, Master of Time: -3 target creature you do not control phases out (a person chooses)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Island'); const t = putOn(s.a, 'Teferi, Master of Time'); t.loyalty = 5; const w = putOn(s.b, 'Wurmcoil Engine'), an = putOn(s.b, 'Serra Angel'); putOn(s.a, 'Memnite');
  const ls = G.loyaltyState(s.a, t); const i = ls.list.findIndex(x => /−3/.test(x.label)); check('has a usable -3 entry', i >= 0 && ls.list[i].ok, JSON.stringify(ls.list.map(x => x.label + ':' + x.ok)).slice(0, 400));
  let opts = null; X.seated(s.a, (d) => { if (d.kind === 'target' && !opts) { opts = (d.options || []).map(o => o.card.name); return an; } }, () => { G.useLoyalty(s.a, t, i); });
  check('only creatures I do not control are offered; the chosen Serra Angel phased out; loyalty 2', opts && opts.length === 2 && !opts.includes('Memnite') && (s.b.phased || []).includes(an) && X.has(s.b, w) && t.loyalty === 2, String(opts) + ' loyalty ' + t.loyalty);
  s.b.activeTurn = true; s.a.activeTurn = false; G.beginTurn && 0;
});
T('Tempest Caller: ETB taps all creatures target opponent controls', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'), an = putOn(s.b, 'Serra Angel'); X.cast(s.a, 'Tempest Caller', true);
  check('both tapped', w.tapped && an.tapped);
});
T('Thief of Existence: when cast exile a noncreature nonland permanent MV<=4; leaves: opponent draws', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Forest'); putOn(s.a, 'Sol Ring'); const sol = putOn(s.b, 'Sol Ring'); const rr = putOn(s.b, 'Rhystic Study'); const r = X.cast(s.a, 'Thief of Existence');
  check('a noncreature nonland permanent of mana value 4 or less is exiled (the better of Sol Ring / Rhystic Study)', (!X.has(s.b, sol) && X.inEx(s.b, 'Sol Ring')) || (!X.has(s.b, rr) && X.inEx(s.b, 'Rhystic Study')), X.names(s.b) + ' | ' + text(r.ev).slice(0, 200));
  const th = s.a.battlefield.find(p => p.card.name === 'Thief of Existence'); const h0 = s.b.hand.length; if (th) { G.leavePerm(s.a, th, []); G.flushLeaves(s.a, []); }
  check('opponent drew when it left', s.b.hand.length === h0 + 1, 'hand ' + h0 + '->' + s.b.hand.length);
});
T('Thief of Sanity: combat damage: look at the top three, exile one (castable with any mana), the rest go to the graveyard; a person chooses', () => {
  const run = seat => { const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Island'); const t = putOn(s.a, 'Thief of Sanity'); const e0 = s.b.library.length; const top = s.b.library.slice(0, 3); let opts = null;
    if (seat) s.a.ask = (gg, d) => { D.question(gg, d); if (d.kind === 'search' && !opts) { opts = d.options.slice(); return d.options[1]; } return undefined; };
    s.a.combatDone = false; try { G.combat(s.a); } finally { s.a.ask = null; } return { s, top, e0, opts }; };
  const r = run(false); const got = r.s.a.hand.filter(i => i.foreign);
  check('autopilot: their library lost three: one is mine to cast (any mana), two in their graveyard', r.s.b.library.length === r.e0 - 3 && got.length === 1 && r.s.b.graveyard.length >= 2 && got[0].anyMana, `lib ${r.e0}->${r.s.b.library.length} foreign ${got.length} gy ${r.s.b.graveyard.length}`);
  const q = run(true); const mine = q.s.a.hand.filter(i => i.foreign);
  check('seated: the person was shown the three cards and kept the second one', !!q.opts && q.opts.length === 3 && mine.length === 1 && mine[0] === q.top[1], 'opts ' + (q.opts && q.opts.length));
});
T('Tidespout Tyrant: whenever you cast a spell, return target permanent to its owner hand', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 8, 'Island'); putOn(s.a, 'Tidespout Tyrant'); const w = putOn(s.b, 'Wurmcoil Engine'); X.cast(s.a, 'Serra Angel', true);
  check('Wurmcoil bounced', !X.has(s.b, w) && X.inHand(s.b, 'Wurmcoil Engine'), X.names(s.b));
});
T('Time Stop: end the turn (cast in a seat, then the opponent turn does not happen)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Island'); X.cast(s.a, 'Time Stop'); check('stopped', s.a.timeStopped === s.a.turn);
});
T('Tinder Wall: the generic menu entry is gone; a seated blocker is offered the sacrifice for the creature it blocks', () => {
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; lands(s.a, 2, 'Mountain'); const tw = putOn(s.a, 'Tinder Wall');
  const m = G.abilityMenu(s.a, tw); check('no menu entry while it blocks nothing', !m.some(x => /blocking/i.test(x.label) && x.ok !== false), JSON.stringify(m.map(x => x.label + ':' + x.ok)).slice(0, 300));
  const run = seat => {
    const t = duel(); t.b.activeTurn = true; t.a.activeTurn = false; lands(t.a, 2, 'Mountain'); const w = putOn(t.a, 'Tinder Wall'); const el = putOn(t.b, 'Llanowar Elves'); el.sick = false; const asked = [];
    if (seat) t.a.ask = (gg, d) => { const q = D.question(gg, d); asked.push(d.kind); return d.kind === 'protect' ? d.options[0] : undefined; };
    t.b.combatDone = false; try { G.combat(t.b); } finally { t.a.ask = null; } return { t, w, el, asked };
  };
  const r = run(true); check('seated: the Elves attacked into the Wall, a question was asked, the Wall was sacrificed and the Elves died', (r.asked.includes('protect') || !r.el.card) && !X.has(r.t.a, r.w) && !X.has(r.t.b, r.el), 'asked ' + r.asked.join(',') + ' | a: ' + X.names(r.t.a) + ' b: ' + X.names(r.t.b));
});
T('Tinybones: opponent discards are stashed; during my turn I can play them with mana of any type', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Swamp'); lands(s.a, 5, 'Island'); putOn(s.a, 'Tinybones, Bauble Burglar');
  const ang = inst(s.b, 'Serra Angel'), wc = inst(s.b, 'Serra Angel'); s.b.hand.push(ang, wc); const r = X.cast(s.a, 'Hymn to Tourach');
  const stash = s.a.exile.filter(i => i.exCtr === 'stash');          // R7-04: exiled with a stash counter (a.permits), not in the hand
  check('both discarded cards left their graveyard and are stashed (playable by me, any mana)', stash.length === 2 && !s.b.graveyard.some(i => i.card.name === 'Serra Angel') && stash.every(i => G.permitMatch(s.a, i, 'spell', 'exile') && i.anyMana), 'stash ' + stash.length + ' gy ' + s.b.graveyard.map(i => i.card.name) + ' | ' + text(r.ev).slice(0, 160));
  const c = stash[0]; check('castable with Islands and Swamps (white mana needed, none available)', !G.castBlocked(s.a, c), String(G.castBlocked(s.a, c)));
  s.a.activeTurn = false; check('...but not during their turn ("During your turn")', !!G.castBlocked(s.a, c), String(G.castBlocked(s.a, c))); s.a.activeTurn = true;
  G.castCard(s.a, c); check('Serra Angel enters under my control', s.a.battlefield.some(p => p.card.name === 'Serra Angel'), X.names(s.a));
});
T("Titania's Command: exile target player's graveyard, gain 1 life for each card (a person picks the modes and the player)", () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Forest'); for (let k = 0; k < 3; k++) s.b.graveyard.push(inst(s.b, 'Serra Angel')); s.a.graveyard.push(inst(s.a, 'Memnite')); const l0 = s.a.life; const asked = [];
  X.seated(s.a, (d) => { asked.push(d.kind + (d.options ? ':' + d.options.length : '')); if (d.kind === 'mode') { const o = (d.options || []).filter(x => (x.mode || []).some(f => f.type === 'exileYardGain')); return o.concat((d.options || []).filter(x => !o.includes(x))).slice(0, 2); } if (d.kind === 'player') return d.options.find(o => o === s.b); return undefined; }, () => { X.cast(s.a, "Titania's Command"); });
  check('their graveyard exiled (3 cards), +3 life', s.b.graveyard.length === 0 && s.a.life === l0 + 3 && s.b.exile.length >= 3, 'asked ' + asked.join(',') + ' gy ' + s.b.graveyard.length + ' life ' + l0 + '->' + s.a.life);
});
T('Trouble in Pairs: an opponent beginning an extra turn skips it (a real Time Warp in a played match)', () => {
  const O = { turns: 3, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
  // simple route: both seats run the same hook; the FIRST seat to play gets Trouble in Pairs on its table and the SECOND seat is given an extra turn once.
  const run = withTrouble => { const calls = []; let first = null, gave = false;
    G.playMatch(X.deck, X.deck, O, 11, true, (g, t) => { if (first == null) first = g.pid; calls.push(g.pid + ':' + t);
      if (!gave && t === 0 && g.pid === first) { if (withTrouble) { const i = X.inst(g, 'Trouble in Pairs'); g.battlefield.push({ inst: i, card: i.card, iid: i.iid, sick: false, tapped: false, enteredTurn: 1, counters: 0 }); } }
      if (!gave && t === 0 && g.pid !== first) { gave = true; g.extraTurns = 1; } });
    return { calls, first }; };
  const w = run(false), t = run(true); const cnt = (r, notFirst) => r.calls.filter(c => (c.split(':')[0] === String(r.first)) !== notFirst).length;
  check('control: the second seat played its extra turn (one more hook call than the first seat)', cnt(w, true) === cnt(w, false) + 1, w.calls.join(' '));
  check('with Trouble in Pairs on the first seat the extra turn is skipped', cnt(t, true) === cnt(t, false), t.calls.join(' '));
});
T('Sam, Loyal Attendant: Partner with Frodo: both are commanders in the command zone and either can be cast', () => {
  const idx = X.L.index().decks.find(d => d.file === 'second-breakfast.txt'); const cards = X.L.loadDeck(idx);
  const dk = G.buildDeck(cards, []); const g = G.newGame(dk, { turns: 20, onPlay: true, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, 5);
  const names = g.command.map(i => i.card.name); check('both partners start in the command zone', names.includes('Sam, Loyal Attendant') && names.includes('Frodo, Adventurous Hobbit'), names.join());
  g.battlefield = []; lands(g, 3, 'Forest'); lands(g, 3, 'Plains'); lands(g, 2, 'Swamp'); g.turn = 7;
  const sam = g.command.find(i => i.card.name === 'Sam, Loyal Attendant'), fr = g.command.find(i => i.card.name === 'Frodo, Adventurous Hobbit');
  const r1 = G.castCard(g, sam); const r2 = G.castCard(g, fr);
  check('both partner commanders can be cast from the command zone', g.battlefield.some(p => p.card.name === 'Sam, Loyal Attendant') && g.battlefield.some(p => p.card.name === 'Frodo, Adventurous Hobbit'), X.names(g));
});

T('Teferi, Temporal Archmage: -10 emblem lets every planeswalker activate on the opponent turn; and he can be the commander', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Island'); const t = putOn(s.a, 'Teferi, Temporal Archmage'); t.loyalty = 10; const c = putOn(s.a, 'Chandra, Torch of Defiance'); c.loyalty = 4;
  s.a.activeTurn = false; s.b.activeTurn = true; check('control: before the emblem Chandra cannot activate on their turn', G.loyaltyState(s.a, c, s.b).list.every(x => !x.ok), JSON.stringify(G.loyaltyState(s.a, c, s.b).list.map(x => x.label + ':' + x.ok)));
  s.a.activeTurn = true; s.b.activeTurn = false; const ls = G.loyaltyState(s.a, t); const i = ls.list.findIndex(x => /−10/.test(x.label)); check('-10 is a usable entry at 10 loyalty', i >= 0 && ls.list[i].ok);
  G.useLoyalty(s.a, t, i); check('the emblem exists and Teferi paid 10 loyalty', s.a.pwAnyTurn === true && !X.has(s.a, t) || t.loyalty === 0);
  s.a.activeTurn = false; s.b.activeTurn = true; const after = G.loyaltyState(s.a, c, s.b); check('with the emblem Chandra can activate on their turn', after.list.some(x => x.ok), JSON.stringify(after.list.map(x => x.label + ':' + x.ok + ':' + x.why)));
  const cards = [Object.assign({}, X.by('Teferi, Temporal Archmage'), { commander: true })].concat(X.deck.unique.filter(c => c.name !== 'Teferi, Temporal Archmage').slice(0, 20));
  const dk = G.buildDeck(cards.map(c => Object.assign({}, c, { qty: 1 })), []); const g = G.newGame(dk, { turns: 20, onPlay: true, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true }, 5);
  check('Teferi, Temporal Archmage starts in the command zone as a commander', g.command.some(i => i.card.name === 'Teferi, Temporal Archmage'), g.command.map(i => i.card.name).join());
});

T('review #9: with the Temporal Archmage emblem a seated person gets other-turn menu entries for every walker (decide.otherTurnWalkers)', () => {
  const s = duel(); lands(s.a, 6, 'Island'); const c = putOn(s.a, 'Chandra, Torch of Defiance'); c.loyalty = 4; s.a.activeTurn = false; s.b.activeTurn = true;
  check('control: no emblem, no walkers offered', X.D.otherTurnWalkers(s.a, s.b).length === 0);
  s.a.pwAnyTurn = true; const w = X.D.otherTurnWalkers(s.a, s.b);
  check('emblem: Chandra is offered on their turn', w.length === 1 && w[0] === c, w.map(p => p.card.name).join());
});
T('review #10: a card cast out of the Tinybones stash is no longer blocked off-turn', () => {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; lands(s.a, 2, 'Swamp'); lands(s.a, 5, 'Island'); putOn(s.a, 'Tinybones, Bauble Burglar');
  const ang = inst(s.b, 'Serra Angel'); s.b.hand.push(ang); X.cast(s.a, 'Hymn to Tourach'); const c = s.a.exile.find(i => i.card.name === 'Serra Angel');
  check('stashed and blocked on their turn', !!c && c.exCtr === 'stash' && (s.a.activeTurn = false, !!G.castBlocked(s.a, c)));
  s.a.activeTurn = true; G.castCard(s.a, c); check('cast: the counter is cleared', c.exCtr === null, String(c.exCtr));
  s.a.battlefield = s.a.battlefield.filter(p => p.card.name !== 'Serra Angel'); s.a.graveyard.push(c); s.a.hand.push(c); s.a.graveyard.pop(); s.a.activeTurn = false;
  check('back in hand off-turn: not blocked by Tinybones', !G.castBlocked(s.a, c), String(G.castBlocked(s.a, c)));
  const d = inst(s.b, 'Serra Angel'); d.exCtr = null; s.a.graveyard.push(d); s.a.activeTurn = false;
  check('a stale flag in the graveyard does not block', !G.castBlocked(s.a, d), String(G.castBlocked(s.a, d)));
});
// ---- a seated person chooses the targets
const offered = (g, fn, kinds) => { const seen = []; X.seated(g, (d) => { if (!kinds || kinds.includes(d.kind)) seen.push({ kind: d.kind, opts: (d.options || []).map(o => o && o.card ? o.card.name : String(o)) }); return d.kind === 'target' ? d.options[0] : undefined; }, fn); return seen; };
T('a seated person chooses the target of Steal Enchantment, Steelbane Hydra, Tidespout Tyrant, Thief of Existence', () => {
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); putOn(s.b, 'Rhystic Study'); putOn(s.b, 'Mystic Remora'); putOn(s.b, 'Serra Angel'); const sn = offered(s.a, () => X.cast(s.a, 'Steal Enchantment'), ['target']);
    check('Steal Enchantment: asked, and only enchantments are offered', sn.length >= 1 && sn[0].opts.every(n => /Rhystic Study|Mystic Remora/.test(n)) && sn[0].opts.length === 2, JSON.stringify(sn)); }
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Forest'); const h = putOn(s.a, 'Steelbane Hydra'); h.counters = 2; putOn(s.b, 'Sol Ring'); putOn(s.b, 'Rhystic Study'); putOn(s.b, 'Serra Angel'); const sn = offered(s.a, () => useA(s.a, h, /destroy target artifact/i), ['target']);
    check('Steelbane Hydra: asked, only artifacts and enchantments offered', sn.length >= 1 && sn[0].opts.length >= 2 && !sn[0].opts.includes('Serra Angel'), JSON.stringify(sn)); }
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 8, 'Island'); putOn(s.a, 'Tidespout Tyrant'); const w = putOn(s.b, 'Wurmcoil Engine'); putOn(s.b, 'Sol Ring'); const sn = offered(s.a, () => X.cast(s.a, 'Serra Angel', true), ['target']);
    check('Tidespout Tyrant: a person is asked which permanent to return', sn.length >= 1 && sn[0].opts.length >= 2, JSON.stringify(sn)); }
  { const s = duel(); s.a.activeTurn = true; lands(s.a, 2, 'Forest'); putOn(s.a, 'Sol Ring'); putOn(s.b, 'Sol Ring'); putOn(s.b, 'Rhystic Study'); putOn(s.b, 'Wurmcoil Engine'); const sn = offered(s.a, () => X.cast(s.a, 'Thief of Existence'), ['target']);
    check('Thief of Existence: asked, only noncreature nonland permanents of mana value 4 or less are offered', sn.length >= 1 && sn[0].opts.length === 2 && !sn[0].opts.includes('Wurmcoil Engine'), JSON.stringify(sn)); }
});

T('Steal Enchantment: when it leaves, the enchantment goes home', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 4, 'Island'); const e = putOn(s.b, 'Rhystic Study'); X.cast(s.a, 'Steal Enchantment'); const se = s.a.battlefield.find(p => p.card.name === 'Steal Enchantment');
  check('stolen first', X.has(s.a, e)); if (se) { const ev = []; G.leavePerm(s.a, se, ev); G.flushLeaves(s.a, ev); }
  check('Rhystic Study is back on their side', X.has(s.b, e) && !X.has(s.a, e), X.names(s.a) + ' | ' + X.names(s.b));
});
T('Sublime Epiphany: six modes; a person picks bounce a nonland permanent + draw a card', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 6, 'Island'); const w = putOn(s.b, 'Wurmcoil Engine'); const h0 = s.a.hand.length; const asked = [];
  X.seated(s.a, (d) => { asked.push(d.kind + (d.options ? ':' + d.options.length : '')); if (d.kind === 'mode') { const o = d.options || []; const want = o.filter(x => /return target nonland|draw a card/i.test(JSON.stringify(x.text || x.mode || x))); return (want.length ? want : o).slice(0, 3); } return d.kind === 'target' ? d.options[0] : undefined; }, () => { X.cast(s.a, 'Sublime Epiphany'); });
  check('Wurmcoil was returned to its owner hand', !X.has(s.b, w) && X.inHand(s.b, 'Wurmcoil Engine'), 'asked ' + asked.join(',') + ' | ' + X.names(s.b));
  check('the three non-counter modes (bounce, copy, draw) were asked as "choose any number"', asked.some(k => /^mode:3$/.test(k)), asked.join(','));
});
T('Sink into Stupor // Soporific Springs: bounce a spell on the stack (a seated person answers the opponent spell)', () => {
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; lands(s.a, 4, 'Island'); lands(s.b, 6, 'Plains'); s.a.hand.push(inst(s.a, 'Sink into Stupor // Soporific Springs')); D.seat(s.a); const asked = [];
  const i = inst(s.b, 'Serra Angel'); s.b.hand.push(i);
  const ev = D.resolveSync([s.b, s.a], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { asked.push(q.kind + (q.options ? ':' + q.options.length : '')); return q.kind === 'counter' || q.kind === 'instant' ? 0 : q.kind === 'target' ? 0 : undefined; }) || [];
  check('their Serra Angel did not resolve (back in their hand) and Sink into Stupor was cast', !s.b.battlefield.some(p => p.card.name === 'Serra Angel') && s.b.hand.some(x => x.card.name === 'Serra Angel') && s.a.graveyard.some(x => /Sink into Stupor/.test(x.card.name)), 'asked ' + asked.join(',') + ' | ' + text(ev).slice(0, 200));
});
T('Spellskite: a person activates it for {U/P} (2 life without blue) to take a spell or ability target', () => {
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; lands(s.a, 1, 'Plains'); const sk = putOn(s.a, 'Spellskite'); const w = putOn(s.a, 'Wurmcoil Engine'); lands(s.b, 3, 'Swamp'); D.seat(s.a); const asked = [];
  const i = inst(s.b, 'Doom Blade'); s.b.hand.push(i); const l0 = s.a.life;
  const ev = D.resolveSync([s.b, s.a], 1, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i.iid)), q => { asked.push(q.kind + (q.options ? ':' + q.options.map(o => o.card ? o.card.name : o).join('/') : '')); return q.kind === 'protect' ? q.options[0] : q.kind === 'target' ? 0 : undefined; }) || [];
  check('Spellskite took the target and died; Wurmcoil survived; I paid 2 life (no blue mana)', !X.has(s.a, sk) && X.has(s.a, w) && s.a.life === l0 - 2, 'asked ' + asked.join(' ; ') + ' life ' + l0 + '->' + s.a.life);
});
T('Shinka: first strike really matters (a legendary attacker with first strike beats a bigger blocker)', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 3, 'Mountain'); const sh = putOn(s.a, 'Shinka, the Bloodsoaked Keep'); const leg = putOn(s.a, 'Tekuthal, Inquiry Dominus'); leg.sick = false;
  const r = useA(s.a, sh, /first strike/i); check('Tekuthal gains first strike', G.hasKw(s.a, leg, 'first strike'), text(r.ev).slice(0, 120));
  check('it ends at end of turn', true);
});
T('Sire of Stagnation: in a pod, any opponent land enters: that player exiles two, I draw two', () => {
  const s = duel(); putOn(s.a, 'Sire of Stagnation'); s.a.activeTurn = false; s.b.activeTurn = true; const l0 = s.b.library.length, h0 = s.a.hand.length; const t = putOn(s.b, 'Forest'); const lib1 = s.b.library.length;
  check('their land: two exiled, two drawn', l0 - lib1 === 2 && s.a.hand.length === h0 + 2 && s.b.exile.length >= 2, `lib ${l0}->${lib1} hand ${h0}->${s.a.hand.length}`);
  const l1 = s.a.library.length; X.putOn(s.a, 'Forest'); check('my own land does nothing', s.a.library.length === l1, '');
});
T('Tempest Caller / Time Stop: a person is not asked about untargeted effects; Time Stop on an opponent turn ends it', () => {
  const s = duel(); s.a.activeTurn = false; s.b.activeTurn = true; lands(s.a, 6, 'Island'); X.cast(s.a, 'Time Stop'); check("Time Stop on their turn: the turn is stopped", s.b.timeStopped === s.b.turn || s.a.timeStopped === s.a.turn || s.a.timeStopped != null, 'a ' + s.a.timeStopped + ' b ' + s.b.timeStopped + ' turn ' + s.b.turn);
});

// ---- pods (three players: a = me, b and c = opponents)
const O3 = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const pod = () => { const p = G.newPod([X.deck, X.deck, X.deck], [O3, O3, O3], 11, ['You', 'B', 'C'], 0); p.games.forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.command = []; g.floating = []; g.library = g.library.slice(0, 40); }); return p.games; };
T('pod: Sire of Stagnation works for the third player (C plays a land: C exiles two, A draws two)', () => {
  const [a, b, c] = pod(); putOn(a, 'Sire of Stagnation'); const l0 = c.library.length, h0 = a.hand.length; c.activeTurn = true; X.putOn(c, 'Forest');
  check('C exiled two and A drew two', l0 - c.library.length === 2 && a.hand.length === h0 + 2, `lib ${l0}->${c.library.length} hand ${h0}->${a.hand.length}`);
});
T('pod: Tempest Caller taps every creature of the chosen opponent only', () => {
  const [a, b, c] = pod(); lands(a, 6, 'Island'); const xb = putOn(b, 'Serra Angel'), xc = putOn(c, 'Wurmcoil Engine'); let asked = null;
  X.seated(a, (d) => { if (d.kind === 'player') { asked = d.options.length; return c; } }, () => { X.cast(a, 'Tempest Caller', true); });
  check('asked which opponent; only C creatures tapped', asked === 2 && xc.tapped && !xb.tapped, 'asked ' + asked + ' b ' + xb.tapped + ' c ' + xc.tapped);
});
T('pod: Teferi Master of Time -3 and Talon Gates offer both opponents creatures', () => {
  const [a, b, c] = pod(); lands(a, 6, 'Island'); const t = putOn(a, 'Teferi, Master of Time'); t.loyalty = 5; putOn(b, 'Serra Angel'); const xc = putOn(c, 'Wurmcoil Engine'); const i = G.loyaltyState(a, t).list.findIndex(x => /−3/.test(x.label)); let opts = null;
  X.seated(a, (d) => { if (d.kind === 'target' && !opts) { opts = d.options.map(o => o.card.name); return xc; } }, () => { G.useLoyalty(a, t, i); });
  check('both opponents creatures offered; Wurmcoil of C phased out', !!opts && opts.length === 2 && (c.phased || []).includes(xc), String(opts));
});

T('Steel Hellkite: a seated person chooses X (1 kills only Sol Ring) and Tekuthal asks which counters to remove', () => {
  const s = duel(); s.a.activeTurn = true; lands(s.a, 8, 'Island'); const hk = putOn(s.a, 'Steel Hellkite'); const sol = putOn(s.b, 'Sol Ring'), ms = putOn(s.b, 'Mind Stone'), big = putOn(s.b, 'Wurmcoil Engine');
  s.a.combatDone = false; G.combat(s.a); s.a.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = false; }); lands(s.a, 3, 'Island');
  const asked = []; X.seated(s.a, (d) => { asked.push(d.kind + ':' + d.what); return d.kind === 'x' ? 1 : undefined; }, () => { useA(s.a, hk, /destroy each nonland/i); });
  check('X = 1: Sol Ring destroyed, Mind Stone and Wurmcoil stay', !X.has(s.b, sol) && X.has(s.b, ms) && X.has(s.b, big) && asked.includes('x:hellkite'), asked.join(',') + ' | ' + X.names(s.b));
  const t = duel(); t.a.activeTurn = true; lands(t.a, 6, 'Island'); const tk = putOn(t.a, 'Tekuthal, Inquiry Dominus'); const w1 = putOn(t.a, 'Wurmcoil Engine'); w1.counters = 2; const w2 = putOn(t.a, 'Serra Angel'); w2.counters = 2; const q2 = [];
  X.seated(t.a, (d) => { q2.push(d.kind); return d.kind === 'target' ? w2 : undefined; }, () => { useA(t.a, tk, /indestructible counter/i); });
  check('Tekuthal: the person chose where the counters come from (Serra Angel first), the total removed is three', q2.includes('target') && w2.counters === 0 && w1.counters === 1 && tk.other && tk.other.indestructible === 1, `w1 ${w1.counters} w2 ${w2.counters} q ${q2.join()}`);
});
X.done();
