// TEACH-388 (issue #388): Terror of the Peaks {3}{R}{R} Dragon 5/4. "Flying / Spells your opponents cast that target Terror of the Peaks cost an additional 3 life to cast. /
// Whenever another creature you control enters, Terror of the Peaks deals damage equal to that creature's power to any target."
// Built here: the life line is an additional cost of the spell's CASTER (CR 601.2f-h), paid as the target is chosen (kopalaPay, the Kopala / Pursued Whale path): once per spell, a caster with
// less than 3 life may not choose Terror (kopalaBars), the autopilot weighs the life against the kill (threat), a person's target sheet notes "costs you 3 life to target" and can Cancel.
// Also fixed: the enter trigger dealt X = 1 damage; it now deals the entering creature's power (SUBJPOWER), to a player, planeswalker or creature, in every Pod seat.
// One check per mode: [Practice] [Goldfish] [Duel auto] [Duel seated] [Pod] [Remote]. Every label starts with the card and the mode in brackets. VERBOSE=1 prints them.
const TP = 'Terror of the Peaks';
const X = require('./ct51-lib.js')([TP, 'Murder', 'Jace Beleren', 'Shivan Dragon', 'Memnite', 'Llanowar Elves', 'Serra Angel', 'Wurmcoil Engine', 'Lightning Bolt', 'Swamp']);
const { G, D, check, inst, putOn, lands, T, duel, cast, by, names, seated } = X;
const txt = ev => (ev || []).map(e => e.text || '').filter(Boolean).join(' | ');
const untapped = g => g.battlefield.filter(p => p.asLand && !p.tapped).length;
const turnOf = (a, b) => { a.activeTurn = true; b.activeTurn = false; };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.turn = 6 - i; x.activeTurn = i === 0; }); return gs; };
const O = { turns: 8, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const nmOf = o => (o && (o.name || (o.card && o.card.name))) || String(o);
// the caster A (swamps lands, life), the opponent B with Terror (and optionally more); A is the active player
const scene = (swamps, life, more) => { const s = duel(); turnOf(s.a, s.b); lands(s.a, swamps, 'Swamp'); s.a.life = life; (more || []).forEach(n => putOn(s.b, n)); const tp = putOn(s.b, TP); return Object.assign(s, { tp }); };
const enter = (g, n) => { const ev = []; G.enterWithTriggers(g, X.inst(g, n), {}, ev); try { G.settle && G.settle(g, ev); G.sba(g, ev); } catch (e) { /* none */ } G.flushLeaves(g, ev); return ev; };
const optsOf = (g, play, pick) => { let o = null; seated(g, (d, q) => { if (d.kind === 'target' && !o) { o = { names: d.options.map(x => nmOf(x)), notes: (q ? q.options : d.options).map(x => (x && x.note) || ''), cancel: q && q.cancel, d, q }; return pick ? pick(d) : undefined; } return undefined; }, play); return o; };
const snap = g => JSON.stringify([g.life, g.hand.map(i => i.iid), g.battlefield.map(q => q.iid + (q.tapped ? 't' : '') + (q.dmg ? 'd' : '')), g.graveyard.map(i => i.iid)]);

// ---------------------------------------------------------------- the lines are understood
T('Terror of the Peaks [coverage]: every line reads ok or neutral (the life tax: neutral, Mirror matches only), nothing partial, no ward approximation', () => {
  const a = by(TP).a, rows = a.coverage, bad = rows.filter(r => r.status !== 'ok' && r.status !== 'neutral');
  check('Terror of the Peaks [coverage]: every line ok or neutral ' + JSON.stringify(rows.map(r => r.status)), bad.length === 0 && rows.length === 3, bad.map(r => r.text).join(' | '));
  const tax = rows.find(r => /additional 3 life/.test(r.text));
  check('Terror of the Peaks [coverage]: the life tax is a built cost (statics.kopalaSelfLife = 3), neutral/opp/mirror, and the old ward approximation is gone', tax.status === 'neutral' && tax.tag === 'opp' && tax.mirror === true && a.statics.kopalaSelfLife === 3 && !a.ward, JSON.stringify(tax) + JSON.stringify(a.ward));
  const etb = a.triggers.find(t => t.kinds.includes('permEtb')); check('Terror of the Peaks [coverage]: the enter trigger is "another creature you control", damage = its power (SUBJPOWER)', etb && etb.other === true && etb.fx[0].type === 'damage' && etb.fx[0].n === 'SUBJPOWER', JSON.stringify(etb && etb.fx));
});

// ---------------------------------------------------------------- Practice
T('Terror of the Peaks [Practice]: no opponent: the enter trigger still resolves (nothing thrown) and deals the creature\'s power to the one on the other side', () => {
  const h = X.bare(); putOn(h, TP); const ev = enter(h, 'Shivan Dragon');
  check('Terror of the Peaks [Practice]: another creature entering triggers it (Shivan Dragon 5 power: logged, nothing thrown)', /deals damage equal to that creature's power/.test(txt(ev)) || ev.some(e => e.type === 'damage'), txt(ev).slice(0, 160));
  const t = duel(); putOn(t.a, TP); const l1 = t.b.life; enter(t.a, 'Wurmcoil Engine'); check('Terror of the Peaks [Practice]: damage = power, not X=1 (Wurmcoil Engine 6: the opponent 40 -> ' + t.b.life + ')', l1 - t.b.life === 6);
});
// ---------------------------------------------------------------- Goldfish
T('Terror of the Peaks [Goldfish]: simulated games with Terror in the deck run clean; creatures entering never hang', () => {
  let err = null; try { const dk = G.buildDeck([Object.assign({}, X.deck.unique.find(c => c.name === TP), { qty: 12 }), Object.assign({}, X.deck.unique.find(c => c.name === 'Memnite'), { qty: 20 }), Object.assign({}, X.deck.unique.find(c => c.name === 'Swamp'), { qty: 28 })], []); for (let s = 1; s <= 12; s++) G.simulate(dk, O, s); } catch (e) { err = e; }
  check('Terror of the Peaks [Goldfish]: 12 seeded goldfish games with 12 Terrors run clean', !err, err && String(err.stack).slice(0, 200));
});
// ---------------------------------------------------------------- Duel auto
T('Terror of the Peaks [Duel auto]: A (opponent) Murders B\'s Terror: pays 3 life; with 2 life it cannot; the other seat likewise; the autopilot still kills Terror when it should', () => {
  const s = scene(5, 40); const r = cast(s.a, 'Murder');
  check('Terror of the Peaks [Duel auto]: A casts Murder at Terror: Terror dies and A paid 3 life (40 -> ' + s.a.life + '), logged', !s.b.battlefield.includes(s.tp) && s.a.life === 37 && /costs 3 life more/.test(txt(r.ev)), txt(r.ev));
  const t = scene(5, 2); const r2 = cast(t.a, 'Murder');
  check('Terror of the Peaks [Duel auto]: at 2 life A cannot pay: Terror is no legal target (it stays, life 2, no log of payment)', t.b.battlefield.includes(t.tp) && t.a.life === 2 && !/costs 3 life more/.test(txt(r2.ev)), txt(r2.ev) + ' life ' + t.a.life);
  const u = scene(5, 3); cast(u.a, 'Murder'); check('Terror of the Peaks [Duel auto]: at exactly 3 life it can pay (life 0 = loses, but the cost is payable: CR 119.4): Terror dies', !u.b.battlefield.includes(u.tp), 'life ' + u.a.life);
  const v = scene(5, 40, ['Serra Angel']); v.a.hand = [inst(v.a, 'Murder')]; G.castOne(v.a); check('Terror of the Peaks [Duel auto]: with 40 life and an Angel beside it the autopilot still kills Terror (the 3 life is weighed, not forbidding)', !v.b.battlefield.includes(v.tp) && v.b.battlefield.some(q => q.card.name === 'Serra Angel') && v.a.life === 37, names(v.b) + ' life ' + v.a.life);
  const w = scene(5, 2, ['Serra Angel']); w.a.hand = [inst(w.a, 'Murder')]; G.castOne(w.a); check('Terror of the Peaks [Duel auto]: with 2 life it kills the Angel instead (Terror is not a legal choice)', w.b.battlefield.includes(w.tp) && !w.b.battlefield.some(q => q.card.name === 'Serra Angel') && w.a.life === 2, names(w.b));
  const o = duel(); turnOf(o.b, o.a); lands(o.b, 5, 'Swamp'); o.b.life = 40; const tpA = putOn(o.a, TP); const r3 = cast(o.b, 'Murder');
  check('Terror of the Peaks [Duel auto]: the other seat: B casts Murder at MY (A\'s) Terror and pays 3 life; B at 2 life cannot', !o.a.battlefield.includes(tpA) && o.b.life === 37 && /costs 3 life more/.test(txt(r3.ev)), txt(r3.ev));
  const o2 = duel(); turnOf(o2.b, o2.a); lands(o2.b, 5, 'Swamp'); o2.b.life = 2; const tpA2 = putOn(o2.a, TP); cast(o2.b, 'Murder'); check('Terror of the Peaks [Duel auto]: seat B at 2 life: A\'s Terror survives', o2.a.battlefield.includes(tpA2) && o2.b.life === 2);
  const e1 = duel(); putOn(e1.a, TP); const b0 = e1.b.life; enter(e1.a, 'Shivan Dragon'); const e2 = duel(); putOn(e2.b, TP); const a0 = e2.a.life; enter(e2.b, 'Shivan Dragon');
  check('Terror of the Peaks [Duel auto]: its enter trigger works from either seat (5 damage at the other player)', b0 - e1.b.life === 5 && a0 - e2.a.life === 5, (b0 - e1.b.life) + '/' + (a0 - e2.a.life));
});
// ---------------------------------------------------------------- Duel seated
T('Terror of the Peaks [Duel seated]: the sheet notes the 3 life, lists only legal targets, Cancel changes nothing, the default is the autopilot\'s game', () => {
  const s = scene(5, 40, ['Serra Angel']); const o = optsOf(s.a, () => cast(s.a, 'Murder'));
  const i = o && o.names.indexOf(TP), j = o && o.names.indexOf('Serra Angel');
  check('Terror of the Peaks [Duel seated]: the target sheet lists Terror with "costs you 3 life to target" and the Angel without', o && i >= 0 && j >= 0 && /costs you 3 life to target/.test(o.notes[i]) && !/life/.test(o.notes[j]), JSON.stringify(o && [o.names, o.notes]));
  const t = scene(5, 2, ['Serra Angel']); const o2 = optsOf(t.a, () => cast(t.a, 'Murder'));
  check('Terror of the Peaks [Duel seated]: with 2 life only the Angel is offered (Terror is not legal)', !o2 || (!o2.names.includes(TP) && o2.names.includes('Serra Angel')), JSON.stringify(o2 && o2.names));
  const u = scene(5, 40, ['Serra Angel']); D.seat(u.a); const i2 = X.inst(u.a, 'Murder'); u.a.hand.push(i2); const b2 = snap(u.a); const qs = [];
  const r = D.resolveSync([u.a, u.b], 0, gs => G.castCard(gs[0], gs[0].hand.find(x => x.iid === i2.iid)), q => { qs.push(q); return q.kind === 'target' && q.cancel ? 'cancel' : 'auto'; }); u.a.ask = null;
  check('Terror of the Peaks [Duel seated]: Cancel at the target sheet: the cast is backed out (' + String(r) + '), life 40, Murder still in hand, mana unspent', r === D.CANCEL && snap(u.a) === b2 && u.a.life === 40 && qs.some(q => q.kind === 'target' && q.cancel), qs.map(q => q.kind).join());
  const run = person => { const w = scene(5, 40, ['Serra Angel']); const f = () => cast(w.a, 'Murder'); if (person) seated(w.a, () => undefined, f); else f(); return [names(w.b), w.a.life, untapped(w.a)].join(';'); };
  const a = run(false), b = run(true); check('Terror of the Peaks [Duel seated]: taking every default plays the autopilot\'s game: ' + a, a === b, b);
  const p = scene(5, 40, ['Serra Angel']); seated(p.a, d => (d.kind === 'target' ? d.options.find(x => x.card && x.card.name === TP) : undefined), () => cast(p.a, 'Murder'));
  check('Terror of the Peaks [Duel seated]: choosing Terror pays the 3 life (37) and kills it', !p.b.battlefield.includes(p.tp) && p.a.life === 37);
  const e = duel(); putOn(e.a, TP); const jc = putOn(e.b, 'Jace Beleren'); putOn(e.b, 'Serra Angel'); const eo = optsOf(e.a, () => enter(e.a, 'Shivan Dragon'));
  check('Terror of the Peaks [Duel seated]: its enter trigger asks me where the damage goes: the opponent (the face option), their planeswalker and their creatures are all offered', eo && eo.d.face === true && eo.names.includes('Jace Beleren') && eo.names.includes('Serra Angel'), JSON.stringify(eo && eo.names));
  const e2 = duel(); putOn(e2.a, TP); const jc2 = putOn(e2.b, 'Jace Beleren'); seated(e2.a, d => (d.kind === 'target' ? d.options.find(x => x.card && x.card.name === 'Jace Beleren') : undefined), () => enter(e2.a, 'Shivan Dragon')); G.sba(e2.b, []);
  check('Terror of the Peaks [Duel seated]: choosing the planeswalker: Jace takes 5 and dies', !e2.b.battlefield.includes(jc2), String(jc2.loyalty));
});
// ---------------------------------------------------------------- Pod
T('Terror of the Peaks [Pod]: every opponent pays 3 life to target it; a seat at 2 life cannot; a seated person sees the note; the trigger reaches every seat', () => {
  for (const caster of [0, 1, 3]) { const gs = pod(); const c = gs[caster]; gs.forEach(x => { x.activeTurn = false; }); c.activeTurn = true; lands(c, 5, 'Swamp'); c.life = 40; const tp = putOn(gs[2], TP); const r = cast(c, 'Murder');
    check('Terror of the Peaks [Pod]: seat ' + caster + ' (an opponent of seat 2) Murders Terror and pays 3 life (37), Terror dies', !gs[2].battlefield.includes(tp) && c.life === 37 && /costs 3 life more/.test(txt(r.ev)), 'life ' + c.life + ' ' + txt(r.ev)); }
  { const gs = pod(); const c = gs[3]; gs.forEach(x => { x.activeTurn = false; }); c.activeTurn = true; lands(c, 5, 'Swamp'); c.life = 2; const tp = putOn(gs[2], TP); cast(c, 'Murder'); check('Terror of the Peaks [Pod]: seat 3 at 2 life cannot target it: Terror stays', gs[2].battlefield.includes(tp) && c.life === 2); }
  { const gs = pod(); lands(gs[0], 5, 'Swamp'); gs[0].life = 40; putOn(gs[2], TP); putOn(gs[1], 'Serra Angel'); const o = optsOf(gs[0], () => cast(gs[0], 'Murder')); const i = o && o.names.indexOf(TP);
    check('Terror of the Peaks [Pod]: a seated person in a pod sees Terror (seat 2) with "costs you 3 life to target" next to seat 1\'s Angel', o && i >= 0 && /costs you 3 life to target/.test(o.notes[i]) && o.names.includes('Serra Angel'), JSON.stringify(o && [o.names, o.notes])); }
  { const gs = pod(); putOn(gs[1], TP); const jc = putOn(gs[3], 'Jace Beleren'); const hp = gs.map(x => x.life); const o = optsOf(gs[1], () => enter(gs[1], 'Shivan Dragon'));
    check('Terror of the Peaks [Pod]: the enter trigger offers seat 3\'s planeswalker and the face option', o && o.d.face === true && o.names.includes('Jace Beleren'), JSON.stringify(o && o.names));
    const gt = pod(); putOn(gt[1], TP); const l0 = gt.map(x => x.life); enter(gt[1], 'Wurmcoil Engine'); const hit = gt.map((x, i) => l0[i] - x.life);
    check('Terror of the Peaks [Pod]: the autopilot\'s damage lands on exactly one opponent seat, 6 (power), never on its own controller (' + hit + ')', hit.filter(h => h === 6).length === 1 && hit[1] === 0 && hit.reduce((a, b) => a + b, 0) === 6); }
});

// =============================== Remote harness (as teach-ct60) ===============================
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1];
  const devs = pids.map(() => build());
  devs.forEach(d => d.gs.forEach(g => D.seat(g)));
  const wire = {}, waiting = {}; pids.forEach(p => { wire[p] = []; waiting[p] = null; });
  const log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = async (k) => { const me = pids[k], d = devs[k];
    return D.resolveSeats(d.gs, pids.filter(s => !d.gs[s].dead), gs => run(gs, d), async q => {
      if (k === 0) log.push(q.seat + ':' + q.kind + (q.what ? '/' + q.what : ''));
      if (q.seat === me) { const pick = answer(q, me); give(q.seat, { sig: q.sig, pick }); return pick; }
      const a = await take(q.seat); if (a.sig !== q.sig) { out.desync = out.desync || (q.kind + ' ' + a.sig + ' vs ' + q.sig); return 'auto'; } return a.pick; }); };
  const timer = new Promise(r => setTimeout(() => { out.hang = true; r('hang'); }, 4000));
  await Promise.race([Promise.all(pids.map((p, k) => one(k))), timer]);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}


// ---------------------------------------------------------------- Remote
(async () => {
  try {
    for (const caster of [0, 1]) { const o = 1 - caster;
      for (const life of [40, 2]) {
        const mk = () => { const s = duel(); const gs = [s.a, s.b]; gs[caster].activeTurn = true; gs[o].activeTurn = false; lands(gs[caster], 5, 'Swamp'); gs[caster].life = life; putOn(gs[o], 'Serra Angel'); putOn(gs[o], TP); const i = inst(gs[caster], 'Murder'); gs[caster].hand.push(i); return { gs, iid: i.iid }; };
        let offered = null, notes = null;
        const r = await remote(mk, (gs, c) => { const g = gs[caster]; G.castCard(g, g.hand.find(x => x.iid === c.iid), true); }, (q, me) => { if (q.kind === 'target') { offered = offered || q.options.map(nmOf); notes = q.options.map(x => x.note || ''); const t = q.options.findIndex(x => nmOf(x) === TP); return t >= 0 ? t : 'auto'; } return 'auto'; });
        const g0 = r.devs[0].gs[o], g1 = r.devs[1].gs[o], c0 = r.devs[0].gs[caster], c1 = r.devs[1].gs[caster], alive = g => g.battlefield.map(q => q.card.name).sort().join();
        const tq = r.log.filter(x => /target\/removal/.test(x));
        if (life === 40) check(`Terror of the Peaks [Remote]: seat ${caster} casts Murder: the target sheet reaches seat ${caster}'s device ('${caster}:target/removal' in the log), shows the 3 life; picking Terror: life 37 and Terror dead on BOTH devices, no desync`, tq.length >= 1 && tq[0].startsWith(caster + ':') && offered && offered.includes(TP) && /costs you 3 life/.test(notes[offered.indexOf(TP)]) && !alive(g0).includes(TP) && c0.life === 37 && c1.life === 37 && alive(g0) === alive(g1) && r.same && !r.desync && !r.hang, JSON.stringify(r.log) + ' ' + JSON.stringify(offered) + (r.desync || ''));
        else check(`Terror of the Peaks [Remote]: seat ${caster} at 2 life: the sheet on seat ${caster}'s device ('${caster}:target/removal') lists only the Angel; Terror survives on both devices, life 2, no desync`, (!offered || (!offered.includes(TP) && offered.includes('Serra Angel'))) && alive(g0).includes(TP) && alive(g1).includes(TP) && c0.life === 2 && c1.life === 2 && r.same && !r.desync && !r.hang, JSON.stringify(r.log) + ' ' + JSON.stringify(offered) + (r.desync || ''));
      }
      // the enter trigger's damage sheet goes to the Terror controller's device
      const mk2 = () => { const s = duel(); const gs = [s.a, s.b]; putOn(gs[caster], TP); putOn(gs[o], 'Jace Beleren'); const i = inst(gs[caster], 'Shivan Dragon'); gs[caster].hand.push(i); return { gs, iid: i.iid }; };
      let offered2 = null;
      const r2 = await remote(mk2, (gs, c) => { const g = gs[caster]; G.enterWithTriggers(g, g.hand.splice(g.hand.findIndex(x => x.iid === c.iid), 1)[0], {}, []); }, (q, me) => { if (q.kind === 'target') { offered2 = offered2 || q.options.map(nmOf); const j = q.options.findIndex(x => nmOf(x) === 'Jace Beleren'); return j >= 0 ? j : 'auto'; } return 'auto'; });
      const tq2 = r2.log.filter(x => /^\d:target/.test(x)), jj = r2.devs[0].gs[o].battlefield.some(q => q.card.name === 'Jace Beleren'), jj1 = r2.devs[1].gs[o].battlefield.some(q => q.card.name === 'Jace Beleren');
      check(`Terror of the Peaks [Remote]: seat ${caster} enters Shivan Dragon: the damage question reaches seat ${caster} ('${caster}:target' in the log), Jace is offered and dies on both devices`, tq2.length >= 1 && tq2[0].startsWith(caster + ':') && offered2 && offered2.includes('Jace Beleren') && !jj && !jj1 && r2.same && !r2.desync && !r2.hang, JSON.stringify(r2.log) + ' ' + JSON.stringify(offered2) + (r2.desync || ''));
    }
  } catch (e) { check('remote (threw)', false, String(e && e.stack || e).split('\n').slice(0, 3).join(' | ')); }
  X.done();
})();
