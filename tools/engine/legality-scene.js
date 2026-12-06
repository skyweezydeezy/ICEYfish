// R23-05: the LEGALITY scene of tools/engine/oracle-probe.js (tools only: no change to sim.js or decide.js).
// Question per probed card: does the engine let it be cast / its abilities be activated EXACTLY when the Oracle text says?
// Expectation comes from the Oracle text and type line (never from the engine); the measurement is the engine's own gate:
//   spell speed      G.instantSpeedFor (what a seated person's instant window offers): Instant or Flash = instant speed, everything else sorcery speed
//   cast restriction "Cast this spell only during combat / the declare blockers step / on an opponent's turn": G.castBlockWhy + an unforced G.castCard in the wrong phase
//   ability timing   G.abilityMenu in four states: main phase (baseline), a response window (stack not empty), the opponent's turn, combat:
//                    "Activate only as a sorcery" (and Equip / Reconfigure / Level up / Station / Fortify) must be refused in the last three,
//                    "only during your turn" off turn, "only during combat / the declare blockers step / your upkeep ..." in the main phase,
//                    and an ability with no timing clause must stay usable wherever its baseline is
//   loyalty          G.loyaltyState on the opponent's turn (a planeswalker's own turn gate; Teferi, Master of Time / The Wandering Emperor say so in their text and are skipped)
// A row is { kind, line, why, basis }; verdict LEGAL-EARLY = the engine allows it before the Oracle text allows it, LEGAL-NEVER = the engine refuses what the Oracle text allows.
// Not measured (and never counted as fine): an ability the engine does not read (no menu entry), an ability that is not usable in the baseline (nothing to compare), "only if <condition>" clauses (state, not timing),
// loyaltyState's own stack / combat check (it has none: every caller gates it on the main phase, so a window gap would not be reachable by a person).
const front = s => String(s || '').split(/\n\/\/\n| \/\/ /)[0];
const lines = c => front(c.oracle_text).split('\n').map(x => x.trim()).filter(Boolean);
const flat = s => String(s || '').toLowerCase().replace(/\s+/g, '');
// the timing clause of one ability line (the text after its colon): sorcery | turn | combat | upkeep | none
const SORC_KW = /^(equip|reconfigure|fortify|level up|station)\b/i;
function clauseOf(text) {
  const t = String(text || '');
  if (/activate (?:this ability |these abilities )?only (?:as a sorcery|any time you could cast a sorcery)|activate only (?:if [^.]*? and )?only as a sorcery/i.test(t)) return 'sorcery';
  if (/activate (?:this ability )?only during (?:your turn|the beginning of combat on your turn)/i.test(t) && !/combat|step/i.test((t.match(/activate (?:this ability )?only during[^.]*/i) || [''])[0].replace(/the beginning of combat on your turn/i, ''))) return 'turn';
  if (/activate (?:this ability )?only (?:during|before) (?:combat|the (?:declare blockers|declare attackers|beginning of combat|end of combat|combat damage) step|an? (?:combat|opponent's)|your (?:upkeep|end step|draw step)|the end step)/i.test(t)) return /your upkeep|your draw step|your end step|the end step/i.test(t) ? 'step' : 'combat';
  if (/activate (?:this ability )?only/i.test(t)) return 'other';          // "only if ...", "only once each turn": state, not timing
  return 'none';
}
// the cast restriction of a spell: combat | opp-turn | none (only restrictions the default own-turn main phase violates are measurable)
function castRestriction(card) {
  const t = front(card.oracle_text), m = /cast (?:this spell|~|[^.\n]{0,40}?) only ([^.\n]*)/i.exec(t.replace(new RegExp(String(card.name).split(' // ')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '~'));
  if (!m || /from your graveyard|from a graveyard/i.test(m[1])) return { kind: 'none', text: m ? m[0] : '' };
  const s = m[1];
  if (/an opponent's turn/i.test(s)) return { kind: 'opp-turn', text: m[0] };
  if (/^during combat|^during the (?:declare blockers|declare attackers|beginning of combat|combat damage) step|^during the declare/i.test(s)) return { kind: 'combat', text: m[0] };
  return { kind: 'none', text: m[0] };
}
// the speed the Oracle text gives the spell: instant (an Instant, or Flash) | sorcery | cond (an "as though it had flash" clause: depends on the board, not measured)
function expectedSpeed(card) {
  const tl = front(card.type_line), ls = lines(card);
  if (/\bInstant\b/.test(tl)) return 'instant';
  if (/\bLand\b/.test(tl) && !/\bCreature\b/.test(tl)) return 'land';
  if (ls.some(l => /^flash\b/i.test(l) && !/:/.test(l)) || (card.keywords || []).includes('Flash')) return 'instant';
  if (/as though (?:it|they) had flash|has flash|have flash/i.test(front(card.oracle_text))) return 'cond';
  return 'sorcery';
}
const row = (kind, verdict, line, why, basis) => ({ kind, verdict, line: String(line).replace(/\s+/g, ' ').slice(0, 160), why, basis: basis || '' });

// spell speed + cast restriction, no board needed (a stub seat with an empty battlefield: nothing on the table grants flash)
function spellRows(G, card, mine, rows) {
  const sp = expectedSpeed(card); if (sp === 'land' || sp === 'cond') return 0;
  let eng; try { eng = !!G.instantSpeedFor({ battlefield: [], turn: 1 }, mine); } catch (e) { return 0; }
  const first = lines(card).find(l => !/^(flash|flying|vigilance|haste|trample|reach|menace|defender|lifelink|deathtouch)\b/i.test(l)) || front(card.oracle_text) || card.name;
  if (sp === 'sorcery' && eng) rows.push(row('spell: sorcery-speed card castable at instant speed', 'LEGAL-EARLY', first, 'instantSpeedFor says yes for a card that is neither an Instant nor has Flash', 'type ' + front(card.type_line)));
  else if (sp === 'instant' && !eng) rows.push(row('spell: instant / flash card refused at instant speed', 'LEGAL-NEVER', first, 'instantSpeedFor says no for an Instant or a card with Flash', 'type ' + front(card.type_line)));
  return 1;
}
// "Cast this spell only during combat / on an opponent's turn": needs its own small board (fresh setup from the probe)
function restrictRows(G, P, card, deck, mine, rows) {
  const r = castRestriction(card); if (r.kind === 'none') return 0;
  const { g, refresh } = P.setup(deck, 5), inst = { iid: g.nextIid++, card: mine };
  for (const bn of ['Island', 'Plains', 'Swamp', 'Forest']) { const lc = deck.unique.find(x => x.name === bn); if (lc) for (let k = 0; k < 2; k++) G.enterWithTriggers(g, { iid: g.nextIid++, card: lc }, {}, []); }
  refresh(); g.hand.push(inst); g.activeTurn = true; g._inCombat = false; g.inWindow = false;
  // the wrong moment: our own main phase, no combat
  let blk = null; try { blk = G.castBlockWhy(g, inst); } catch (e) { /* none */ }
  let cast = false; if (!blk) { try { G.castCard(g, inst); } catch (e) { /* a throw is not a cast */ } cast = !g.hand.includes(inst); }
  if (!blk && cast) rows.push(row('cast restriction: ' + r.kind + '-only spell cast in the main phase', 'LEGAL-EARLY', r.text, 'castCard resolved it in our own main phase with no combat (the engine has no step / turn check for this restriction)', r.kind));
  // the right moment: castBlockWhy must not refuse it
  const g2 = P.setup(deck, 5).g, i2 = { iid: g2.nextIid++, card: mine }; g2.hand.push(i2);
  if (r.kind === 'combat') { g2._inCombat = true; } else { g2.activeTurn = false; g2.inWindow = true; }
  let why2 = null; try { why2 = G.castBlockWhy(g2, i2); } catch (e) { /* none */ }
  if (why2) rows.push(row('cast restriction: ' + r.kind + ' spell refused at its legal moment', 'LEGAL-NEVER', r.text, 'castBlockWhy: ' + why2, r.kind));
  return 1;
}
// activated and loyalty abilities of the permanent, read in four states. g.perm is on the battlefield, untapped and not sick (the probe refreshes it).
function abilityRows(G, g, perm, card, rows, st) {
  const ls = lines(card).map(l => ({ l, flatl: flat(l.replace(/^[^:{]{1,60} — (?=\{|[A-Z]|[a-z])/, '')) }));
  const own = { inWindow: g.inWindow, activeTurn: g.activeTurn, _inCombat: g._inCombat, inResponse: g.inResponse };
  const menu = () => { try { return G.abilityMenu(g, perm); } catch (e) { return null; } };
  const at = f => { f(); try { return menu(); } finally { Object.assign(g, own); } };
  const base = menu(); let n = 0;
  if (base && base.length) {
    const win = at(() => { g.inWindow = true; }), off = at(() => { g.activeTurn = false; g.inWindow = true; }), cmb = at(() => { g._inCombat = true; });
    base.forEach((e, i) => {
      if (!e.ok) { if (st && /not enough mana|no creature|nothing to sacrifice|untapped creature|power|nothing of yours/i.test(String(e.why))) st.needMana = true; return; }          // nothing to compare: the baseline cannot use it on the probe board
      let cl = null, line = e.label;
      if (SORC_KW.test(e.label) || /^level \d+/i.test(String(e.label).replace(/^.*?:\s*/, ''))) cl = 'sorcery';          // a Class's "{cost}: Level N" is sorcery speed (CR 716.2a)
      else {
        const cf = flat(e.cost || ''), hits = ls.filter(x => x.l.includes(':') && cf && (x.flatl.startsWith(cf + ':') || x.flatl.startsWith(cf + ',')));
        if (!hits.length) return;          // no line to judge it by (a hand-coded ability with a different cost text)
        const cs = hits.map(h => clauseOf(h.l.split(/:(.*)/s)[1] || h.l)); if (cs.some(c => c !== cs[0])) return;          // two abilities with the same cost and different clauses: ambiguous
        cl = cs[0]; line = hits[0].l; if (/:\s*level \d+\s*$/i.test(line)) cl = 'sorcery';
      }
      if (cl === 'other') return; n++; if (st) st['ability:' + cl] = (st['ability:' + cl] || 0) + 1;
      const w = win && win[i], o = off && off[i], c = cmb && cmb[i];
      if (cl === 'sorcery') {
        if (w && w.ok) rows.push(row('ability: "activate only as a sorcery" usable with a spell on the stack', 'LEGAL-EARLY', line, 'abilityMenu is ok in a response window', 'sorcery'));
        if (o && o.ok) rows.push(row('ability: "activate only as a sorcery" usable on the opponent\'s turn', 'LEGAL-EARLY', line, 'abilityMenu is ok when it is not our turn', 'sorcery'));
        if (c && c.ok) rows.push(row('ability: "activate only as a sorcery" usable in combat', 'LEGAL-EARLY', line, 'abilityMenu is ok during combat', 'sorcery'));
      } else if (cl === 'turn') {
        if (o && o.ok) rows.push(row('ability: "only during your turn" usable on the opponent\'s turn', 'LEGAL-EARLY', line, 'abilityMenu is ok when it is not our turn', 'turn'));
        if (w && !w.ok) rows.push(row('ability: "only during your turn" refused in a window on our own turn', 'LEGAL-NEVER', line, 'abilityMenu: ' + w.why, 'turn'));
      } else if (cl === 'combat' || cl === 'step') {
        rows.push(row('ability: "only during ' + (cl === 'combat' ? 'combat' : 'a step') + '" usable in our main phase', 'LEGAL-EARLY', line, 'abilityMenu is ok in the main phase with no combat and no step running', cl));
      } else {          // none: usable at instant speed wherever the baseline is
        if (w && !w.ok) rows.push(row('ability: unrestricted ability refused in a response window', 'LEGAL-NEVER', line, 'abilityMenu: ' + w.why, 'none'));
        if (o && !o.ok) rows.push(row('ability: unrestricted ability refused on the opponent\'s turn', 'LEGAL-NEVER', line, 'abilityMenu: ' + o.why, 'none'));
        if (c && !c.ok) rows.push(row('ability: unrestricted ability refused in combat', 'LEGAL-NEVER', line, 'abilityMenu: ' + c.why, 'none'));
      }
    });
  }
  if (card.a && card.a.isPlaneswalker || perm.card.a.isPlaneswalker) {
    const exempt = /loyalty abilities[^.]*(?:any time you could cast an instant|any player's turn)|entered (?:the battlefield )?this turn, you may activate/i.test(front(card.oracle_text));
    try {
      perm.pwTurn = -1; perm.pwN = 0; perm.loyalty = Math.max(perm.loyalty, 8);
      const b = G.loyaltyState(g, perm, g), o = g.opp ? G.loyaltyState(g, perm, g.opp) : null;
      if (o) { n++; if (st) st.loyalty = (st.loyalty || 0) + 1; const bad = o.list.filter((it, i) => b.list[i] && b.list[i].ok && it.ok); if (bad.length && !exempt) rows.push(row('loyalty: ability usable on the opponent\'s turn', 'LEGAL-EARLY', bad[0].ab && bad[0].ab.text || bad[0].label, 'loyaltyState says ok when the active player is the opponent and the text gives no "any player\'s turn" clause', 'loyalty')); }
    } catch (e) { /* none */ }
  }
  return n;
}
// entry point: called by oracle-probe.js's probe() with the probe's own game; returns { rows, n } where n = how many legality checks were made (0 = nothing measurable)
function run(P, card, deck, mine, g, perm, refresh) {
  const G = P.G, rows = [], st = {}; let n = 0;
  try { const k = spellRows(G, card, mine, rows); n += k; if (k) st['spell:' + expectedSpeed(card)] = 1; } catch (e) { /* the scene never fails a card */ }
  try { const k = restrictRows(G, P, card, deck, mine, rows); n += k; if (k) st['restrict:' + castRestriction(card).kind] = 1; } catch (e) { /* none */ }
  try {
    if (perm && g.battlefield.includes(perm)) { refresh(); perm.tapped = false; perm.sick = false; g.floating = []; g.activeTurn = true; g.inWindow = false; g._inCombat = false; n += abilityRows(G, g, perm, card, rows, st); }
  } catch (e) { /* none */ }
  if (st.needMana) {          // a coloured / generic cost the red-only probe board could not pay: the same read again on a fresh board with coloured basics and a creature of ours
    try {
      const { g: g2, refresh: r2 } = P.setup(deck, 5);
      for (const bn of ['Island', 'Plains', 'Swamp', 'Forest']) { const lc = deck.unique.find(x => x.name === bn); if (lc) for (let k = 0; k < 4; k++) G.enterWithTriggers(g2, { iid: g2.nextIid++, card: lc }, {}, []); }
      for (const n of ['Serra Angel', 'Llanowar Elves', 'Sol Ring']) { const c = deck.unique.find(x => x.name === n); if (c && c !== mine) G.enterWithTriggers(g2, { iid: g2.nextIid++, card: c }, {}, []); }
      const p2 = G.enterWithTriggers(g2, { iid: g2.nextIid++, card: mine }, {}, []); r2();
      if (p2) { g2.activeTurn = true; g2.inWindow = false; g2._inCombat = false; const st2 = {}; n += abilityRows(G, g2, p2, card, rows, st2); st.second = 1; for (const k in st2) if (k !== 'needMana') st[k] = (st[k] || 0) + st2[k]; }
    } catch (e) { /* none */ }
  }
  const seen = new Set(); return { stats: st, rows: rows.filter(r => { const k = r.kind + '|' + r.line; return seen.has(k) ? false : (seen.add(k), true); }), n };
}
module.exports = { run, clauseOf, castRestriction, expectedSpeed, spellRows, abilityRows, restrictRows };
