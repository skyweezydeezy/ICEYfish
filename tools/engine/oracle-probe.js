#!/usr/bin/env node
// Oracle probe v2: does every Oracle line the engine calls 'ok' actually DO something when the card is played?
// The static coverage report (false-ok.js) only checks that a rule was matched. This plays the card and reads the engine's own
// 'oracle' events (goldfish/static/sim.js: { type:'oracle', line, result, applied, moved, why }): a line is EXECUTED iff an
// applied oracle event names it. Phases per card (a linked 1v1 match, 14 lands, a stocked library and opponent):
//   1. cast it (spell lines, when-you-cast and enters lines)      2. activate every activated ability and loyalty ability on the menu
//   3. check the "you may play cards exiled this way" permission  4. (--autopilot) play the deck as the autopilot and collect the lines it applied in real games
// Usage:
//   node tools/engine/oracle-probe.js "Ulamog, the Defiler" "Kozilek, Butcher of Truth"   probe these cards, print every line
//   node tools/engine/oracle-probe.js --type Eldrazi [--limit 200] [--silent]               every card whose type line has the word
//   node tools/engine/oracle-probe.js --text "exile the top" --silent                       every card whose Oracle text has the phrase
//   node tools/engine/oracle-probe.js --deck "Fae Accompli" [--autopilot]                   the cards of one built-in deck (by name or file)
//   --silent  print only cards with a SILENT line   --json out.json  write every result
//   --all-cards  every one of the database's cards (lands, tokens-free), in shards, resumable, with a hang watchdog; writes JSON lines, one per card:
//        node tools/engine/oracle-probe.js --all-cards --shard 0/4 --out DIR/shard0.jsonl [--budget 1800] [--set LEA] [--from 0 --to 500] [--card-timeout 60]
//        (re-run the same command to resume: cards already in --out are skipped; --budget stops cleanly after that many seconds)
//        node tools/engine/oracle-probe.js --all-cards --report DIR/shard*.jsonl --md docs/coverage/PROBE-ALL.md --csv docs/coverage/probe-all-problems.csv
//   A line the probe cannot judge is PROBE-LIMIT (with the reason), never counted as fine: see classify() below.
// Verdict per line:
//   EXECUTED     an applied oracle event names the line (NOOP: it was applied but nothing visible changed: worth a look)
//   SILENT       the line reads ok/neutral, it is a spell effect, a when-you-cast / enters line or an activated ability the probe ran, and nothing was logged: the bug to chase
//   STATIC       keyword, replacement, cost change, anthem: a rule that is not an event
//   WAIT         a trigger that waits for a later game event (attack, death, an opponent's spell) and did not happen here: listed, not judged
//   COND         a trigger whose intervening 'if' was false on the probe's board (the engine says so in the log)
//   MANA         a mana ability (no stack, no event)
//   UNUSED       an activated ability that could not be used in the probe's board (cost, target): listed, not judged
//   IGNORED / PARTIAL   the engine itself says it does not read / only approximates the line (the 🧠 view lists these)
const fs = require('fs'), path = require('path'), L = require('./lib.js'), G = L.engine();
const ROOT = L.ROOT;
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
const has = k => process.argv.includes(k);
const base = JSON.parse(fs.readFileSync(path.join(ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
const norm = (s, name) => String(s || '').toLowerCase().split(String(name || '').toLowerCase()).join('~').replace(/[^a-z0-9~{}+\-/ ]+/g, ' ').replace(/\s+/g, ' ').trim();
const same = (a, b) => { const h = a.slice(0, 40), k = b.slice(0, 40); return !!h && !!k && (h === k || (Math.min(a.length, b.length) > 8 && (a.includes(k) || b.includes(h)))); };          // NL-UW: an exact short line ("Scry 1.") counts
// r8-10: snap also sees counters (+1/+1 and -1/-1 and every other kind on both sides), loyalty, defense, energy and phased-out permanents
const ctrOf = who => who.battlefield.reduce((m, p) => { m.c += Math.abs(p.counters || 0); m.o += Object.values(p.other || {}).reduce((a, v) => a + (+v || 0), 0); m.l += p.loyalty || 0; m.d += (p.defense || 0) + ((p.other && p.other.defense) || 0); m.p += p.phased ? 1 : 0; return m; }, { c: 0, o: 0, l: 0, d: 0, p: 0 });
// R22-09: counter SIGNATURE: which permanent holds which counters. A sum cannot see a counter that MOVES (Resourceful Defense, Bloodthirsty Blade-like "move a counter"), one that is removed while another is added, or +1/+1 and -1/-1 annihilating; the signature changes in all of those. Player counters (experience, rad, speed, poison dealt) are read too.
const ctrSigOf = who => who.battlefield.filter(p => p.counters || p.loyalty || p.defense || Object.values(p.other || {}).some(v => +v)).map(p => p.iid + ':' + (p.counters || 0) + ',' + (p.loyalty || 0) + ',' + (p.defense || 0) + ',' + Object.keys(p.other || {}).filter(k => +p.other[k]).sort().map(k => k + '=' + p.other[k]).join('+')).sort().join(';');
const plrCtr = who => (who.experience || 0) + '/' + (who.rad || 0) + '/' + (who.speed || 0) + '/' + (who.poisonDealt || 0) + '/' + (who.poison || 0);
const snap = (g, b) => { const x = ctrOf(g), y = ctrOf(b); return { oppLib: b.library.length, oppGrave: b.graveyard.length, oppExile: b.exile.length, oppBf: b.battlefield.length, oppHand: b.hand.length, oppLife: b.life, lib: g.library.length, hand: g.hand.length, grave: g.graveyard.length, exile: g.exile.length, bf: g.battlefield.length, life: g.life, ctr: x.c + y.c, ctrOther: x.o + y.o, loyalty: x.l + y.l, defense: x.d + y.d, energy: (g.energy || 0) + (b.energy || 0), phased: x.p + y.p, ctrSig: ctrSigOf(g) + '|' + ctrSigOf(b), plrCtr: plrCtr(g) + '|' + plrCtr(b) }; };
// R14-01: snap also reads the COMPUTED power / toughness and keywords of every permanent that exists before and after (an until-end-of-turn pump or a keyword grant moves no counter and no zone) and the mana pool
const KW14 = ['flying', 'haste', 'trample', 'deathtouch', 'lifelink', 'vigilance', 'indestructible', 'hexproof', 'reach', 'unblockable', 'first strike', 'double strike', 'menace', 'defender', 'flash', 'shroud', 'fear', 'intimidate', 'skulk', 'horsemanship'];
const ptkw = (g, b) => { const m = new Map(); for (const who of [g, b]) for (const p of who.battlefield) { let isC = false; try { isC = G.isCreaturePerm(p); } catch (e) { /* none */ } if (!isC) continue; let pt = '', kw = ''; try { pt = G.powerOf(who, p) + '/' + G.toughnessOf(who, p); kw = KW14.filter(k => { try { return G.hasKw(who, p, k); } catch (e) { return false; } }).join(','); } catch (e) { /* no stats */ } m.set(p, { pt, kw }); } return m; };
const poolOf = (g, b) => JSON.stringify([g.floating || [], b.floating || []]);
const ptkwMoved = (m0, m1) => { const o = []; let pt = false, kw = false; for (const [p, v] of m0) { const w = m1.get(p); if (!w) continue; if (v.pt !== w.pt) pt = true; if (v.kw !== w.kw) kw = true; } if (pt) o.push('pt'); if (kw) o.push('kw'); return o; };
const RE14 = { pt: /[+\-−]\d+\/[+\-−]\d+|\bget[s]? [+\-−]|power|toughness|base |\bbecomes?\b|\bhave\b|\bhas\b/i, kw: /\b(?:gain|gains|have|has|with|can't|can not|lose|loses|flying|haste|trample|deathtouch|lifelink|vigilance|indestructible|hexproof|reach|menace|first strike|double strike|unblockable)\b/i, pool: /\badd\b|\bmana\b|\bpool\b/i };
const NEWKEYS = ['ctr', 'ctrOther', 'loyalty', 'defense', 'energy', 'phased', 'ctrSig', 'plrCtr'];
const arr = x => (Array.isArray(x) ? x : []);
// r6-10: a coverage line of a modal trigger reads "When ~ enters, Create a Treasure token." while the mode is "Pry It Open — Create a Treasure token. (reminder)": compare the clause after the trigger's comma, case-insensitively (norm lowercases both sides)
function modeMatch(m, raw, name) { const t = norm(raw, name), b = norm(String(raw).replace(/^(when|whenever|at)\b[^,]*,\s*/i, ''), name), k = b.slice(0, 40); return same(m, t) || (b !== t && k.length > 8 && (m.startsWith(k) || k.startsWith(m.slice(0, 40)))); }

// cards that give a spell something to target (an artifact, an enchantment, a big creature on the other side, a creature of ours, a creature card in each graveyard)
const FILL = ['Sol Ring', 'Phyrexian Arena', 'Serra Angel', 'Grizzly Bears', 'Llanowar Elves', 'Shock', 'Command Tower'];          // r12-01: Shock = the instant in a yard and a hand, Command Tower = a nonbasic land
const fillCards = () => FILL.map(n => L.db().byName.get(n)).filter(Boolean).map(c => Object.assign({}, c, { qty: 1 }));
// r12-01: an opponent seat holds a hand (a creature, a noncreature nonland spell, a land), a nonbasic land and a tapped creature
function oppStock(deck, who) {
  const card = n => deck.unique.find(x => x.name === n);
  for (const n of ['Llanowar Elves', 'Shock']) { const c = card(n); if (c) who.hand.push({ iid: who.nextIid++, card: c }); }
  const m = deck.unique.find(x => /Basic Land/.test(x.type_line || '') && /Mountain/.test(x.name)) || deck.unique.find(x => /Land/.test(x.type_line || '')); if (m) who.hand.push({ iid: who.nextIid++, card: m });
  const ct = card('Command Tower'); if (ct) G.enterWithTriggers(who, { iid: who.nextIid++, card: ct }, {}, []);
  const el = card('Llanowar Elves'); if (el) { const p = G.enterWithTriggers(who, { iid: who.nextIid++, card: el }, {}, []); if (p) { p.sick = false; p.enteredTurn = 1; p.tapped = true; } }
}
function setup(deck, seed) {
  const g = G.newGame(deck, O, seed || 3), b = G.newGame(deck, O, (seed || 3) + 1); G.linkMatch(g, b);
  g.turn = 8; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.floating = [];
  b.turn = 8; b.hand = []; b.library = b.library.slice(0, 40); b.graveyard = []; b.exile = [];
  const land = deck.unique.find(x => /Basic Land/.test(x.type_line || '') && /Mountain/.test(x.name)) || deck.unique.find(x => /Land/.test(x.type_line || ''));
  for (let i = 0; i < 14; i++) G.enterWithTriggers(g, { iid: g.nextIid++, card: land }, {}, []);
  const refresh = () => g.battlefield.forEach(p => { p.sick = false; p.tapped = false; p.enteredTurn = 1; });
  const put = (who, name, o) => { const c = deck.unique.find(x => x.name === name); if (c) G.enterWithTriggers(who, { iid: who.nextIid++, card: c }, o || {}, []); return c; };
  for (const n of ['Sol Ring', 'Phyrexian Arena', 'Serra Angel']) put(b, n);
  put(g, 'Grizzly Bears');
  const gy = (who, name) => { const c = deck.unique.find(x => x.name === name); if (c) who.graveyard.push({ iid: who.nextIid++, card: c }); };
  gy(g, 'Llanowar Elves'); gy(b, 'Llanowar Elves'); gy(g, 'Serra Angel');
  oppStock(deck, b); gy(b, 'Shock');          // r12-01: the opponent's yard also holds an instant (discard / steal / land-destruction / tap lines need something to take)          // a second creature card in our graveyard: collect evidence 3 can be paid (Forensic Researcher)
  b.battlefield.forEach(p => { p.sick = false; p.enteredTurn = 1; });
  b.battlefield.filter(p => p.card.name === 'Llanowar Elves').forEach(p => { p.tapped = true; });          // r12-01: the tapped creature stays tapped
  refresh(); g.library = g.library.slice(0, 40);
  return { g, b, refresh };
}

// the lines an event list applied (normalized) and the ones it said it did NOT apply
function lineSets(events, name) {
  const done = [], not = [];
  for (const e of arr(events)) if (e && e.type === 'oracle') (e.applied ? done : not).push({ n: norm(e.line, name), noop: e.applied && !e.moved, e });
  return { done, not };
}

function probe(card) {
  const name = card.name, res = { card: name, lines: [], error: null, abilities: [], permission: null, oracle: [] };
  try {
    const deck = G.buildDeck(base.cards.slice(0, 40).concat(fillCards(), [Object.assign({}, card, { qty: 1 })]), base.tokens);
    const mine = deck.unique.find(c => c.name === name);
    if (!mine) { res.error = 'not in the built deck'; return res; }
    const an = mine.a, cov = an.coverage || [];
    const { g, b, refresh } = setup(deck, 3);
    if (/\btarget attacking (?:or blocking )?creature\b/i.test(mine.oracle_text || '')) b.battlefield.forEach(p => { if (/Creature/.test(p.card.type_line || '')) p.attacking = true; });          // PRE-W2E: an attack-only removal spell (Condemn, Devouring Light, Set Phasers to Kill) needs an attacking creature on the probe board
    const before = snap(g, b), ptkw0 = ptkw(g, b), pool0 = poolOf(g, b);
    const inst = { iid: g.nextIid++, card: mine }; g.hand.push(inst);
    const all = [];
    let ev = []; try { ev = (mine.a.isLand && !(mine.a.isCreature || /Instant|Sorcery/.test(mine.type_line || '')) ? (G.playLandCard(g, inst) || {}).ev : G.castCard(g, inst, true)) || []; /* a land is played, not cast (FAM-1: its enters-trigger and tapped state run in playLandCard) */ } catch (e) { res.error = 'cast threw: ' + String(e && e.message || e).slice(0, 120); res.stack = String(e && e.stack || '').split('\n').slice(1, 4).map(x => x.trim().replace(/\(.*[\\/]/, '(')).join(' < '); }
    all.push(...arr(ev));
    const after = snap(g, b);
    const moved = Object.keys(before).filter(k => before[k] !== after[k]);
    const extra14 = ptkwMoved(ptkw0, ptkw(g, b)).concat(poolOf(g, b) !== pool0 ? ['pool'] : []);          // R14-01
    let perm = g.battlefield.find(p => p.card === mine || p.inst === inst);
    res.cast = perm || g.graveyard.some(x => x.card === mine) || g.exile.some(x => x.card === mine) ? 'resolved' : 'did-not-resolve';
    if (!has('--no-legality')) { try { const lg = require('./legality-scene.js').run(module.exports, card, deck, mine, g, perm, refresh); res.legality = lg.rows; res.legalityN = lg.n; res.legalityStats = lg.stats; } catch (e) { /* R23-05: the legality scene never fails a card */ } }          // R23-05: does the engine allow the cast / the ability exactly when the Oracle text does? (rows LEGAL-EARLY / LEGAL-NEVER)
    res.moved = moved.map(k => k === 'ctrSig' || k === 'plrCtr' ? k + ' (changed)' : k + ' ' + before[k] + '->' + after[k]);          // R22-09: a signature is long, the header says only that it changed
    res.movedNew = moved.filter(k => NEWKEYS.includes(k)); res.moved14 = extra14; if (extra14.length) res.moved.push(...extra14.map(k => k + ' (computed)'));
    // phase 2: every activated ability on the menu, then every loyalty ability
    let ran = 0;
    if (perm) {
      try {
        const menu = G.abilityMenu(g, perm);
        for (let i = 0; i < menu.length; i++) {
          refresh(); perm.tapped = false; perm.sick = false; g.floating = [];
          if (!g.battlefield.includes(perm)) { const np = G.enterWithTriggers(g, { iid: g.nextIid++, card: perm.card }, {}, []); if (np) { perm = np; refresh(); } }          // the last ability sacrificed it (Goblin Cratermaker): a fresh copy for the next one
          const m = G.abilityMenu(g, perm)[i]; if (!m || !m.ok) { res.abilities.push({ i, label: m ? m.label : '?', cost: m && m.cost, ok: false, why: m && m.why }); continue; }
          let e2 = null; try { e2 = G.useAbility(g, perm, i); } catch (e) { res.abilities.push({ i, label: m.label, ok: true, error: String(e && e.message || e).slice(0, 100) }); continue; }
          ran++; res.abilities.push({ i, label: m.label, cost: m.cost, ok: true, ran: true }); all.push(...arr(e2));
        }
        if (perm.card.a.isPlaneswalker) {
          const st = G.loyaltyState(g, perm, true);
          for (let i = 0; i < st.list.length; i++) {
            refresh(); perm.pwTurn = -1; perm.pwN = 0; perm.loyalty = Math.max(perm.loyalty, 8); g.floating = [];
            const it = G.loyaltyState(g, perm, true).list[i]; if (!it || !it.ok) { res.abilities.push({ i, label: it ? it.label : '?', ok: false, why: it && it.why, loyalty: true }); continue; }
            let e2 = null; try { e2 = G.useLoyalty(g, perm, i, true); } catch (e) { res.abilities.push({ i, label: it.label, ok: true, loyalty: true, error: String(e && e.message || e).slice(0, 100) }); continue; }
            ran++; res.abilities.push({ i, label: it.label, ok: true, ran: true, loyalty: true, cost: it.label }); all.push(...arr(e2));
          }
        }
      } catch (e) { res.error = (res.error ? res.error + '; ' : '') + 'abilities threw: ' + String(e && e.message || e).slice(0, 100); }
    }
    // phase 3: "you may play / cast cards exiled this way": the exiled cards must come back as playable (g.hand with a permission)
    if (/\byou may (?:play|cast)\b[^.]*\bexiled (?:this way|with)\b|\bexile\b[^.]*\.[^.]*\byou may (?:play|cast) (?:it|them|that card|those cards)\b/i.test(String(mine.oracle_text || '').split('\n').filter(l => !/^[+\u2212-]\s*(?:\d+|x)\s*:/i.test(l.trim())).join('\n')) && (g.exile.length || b.exile.length)) {          // NL-UW: a planeswalker's own ability lines are not on the cast, the probe does not run them (Ugin -11 is proven in tests/engine/nl-uw.test.js)
      const flagged = i => ['ownerCast', 'heldBy', 'warpCast', 'airbent', 'foreign', 'anyMana', 'permUntil', 'freeCast', 'castExile'].some(k => i[k] != null && i[k] !== false);          // the engine keeps a play permission in several places
      const castAtOnce = all.some(e => e && e.type === 'note' && /\bcasts? [^|]*(for free|without paying)|cast without paying its mana cost/i.test(e.text || '')) || (all.filter(e => e && e.type === 'cast' && e.inst && e.inst !== inst).length > 0 && /without paying/i.test(mine.oracle_text || ''));          // NL-UW: "cast ... without paying" done as the effect resolves (Etali, Ugin -11): the cards were cast, nothing is left to permit
      const playable = g.hand.filter(i => i !== inst && G.playPermission(g, i)).length + g.exile.concat(b.exile).filter(flagged).length + (castAtOnce ? 1 : 0);
      res.permission = playable > 0 ? 'granted (' + playable + ' card' + (playable === 1 ? '' : 's') + ')' : 'NOT GRANTED';
    }
    const { done, not } = lineSets(all, name);
    res.oracle = all.filter(e => e && e.type === 'oracle').map(e => G.oracleText(e));
    res.notApplied = not.map(x => x.e.line + ' [' + x.e.why + ']');
    const isSpell = !!an.isInstantSorcery;
    const modes = new Set(String(mine.oracle_text || '').split('\n').filter(x => /^•/.test(x.trim())).map(x => norm(x.replace(/^•\s*/, '').replace(/^[^—]{2,40} — /, ''), name)));          // a mode the probe did not choose is not a missing line
    for (const r of cov) {
      const t = norm(r.text, name), st = r.status, raw = r.text.replace(/\bthis\b/gi, '~');
      const hit = done.find(x => same(x.n, t)), notHit = not.find(x => same(x.n, t));
      const nowTrig = /^(when(ever)? (~|this)[^,]*(enters|is put onto the battlefield)|when you cast|when ~ enters|when this)/i.test(raw);
      const waits = /^(when|whenever|at the beginning|at end of|at the end of|if you would|if a|if an|if one or more|as long as|you may|each|during|once each)/i.test(raw) && !nowTrig;
      const act = /^(\{[^}]+\}|[a-z0-9 ,.'-]+? —)[^:]*:/i.test(r.text) && !/^(when|whenever|at )/i.test(r.text);
      const keyw = /^[a-z ,'-]+(—.*)?$/i.test(r.text) && r.text.length < 40 && !/:/.test(r.text);
      let v;
      if (st === 'ignored' || st === 'partial' || st === 'unread') v = st.toUpperCase();
      else if (hit) v = hit.noop ? 'NOOP' : 'EXECUTED';
      else if (act && /\badd (\{|one |two |three |that much|an amount|x )/i.test(r.text)) v = 'MANA';          // a mana ability: no stack, no event
      else if (act) { const flat = String(r.text).toLowerCase().replace(/\s+/g, ''); v = res.abilities.some(a => a.ran && a.cost && (flat.startsWith(String(a.cost).toLowerCase().replace(/\s+/g, '') + ':') || flat.startsWith(String(a.cost).toLowerCase().replace(/\s+/g, '') + ','))) ? 'SILENT' : 'UNUSED'; }
      else if (/^(as an additional cost|as you cast|if you control [^,]*, you may cast|if it's not your turn, you may|you may (pay|exile|sacrifice|discard|return)[^.]*(rather than|instead of) pay|~ can't be (countered|blocked)|exile ~\.?$)/i.test(raw) || /rather than pay ~'s mana cost/i.test(raw)) v = 'STATIC';          // a cost rule or a self-exile: nothing to log by itself
      else if (modes.size && [...modes].some(m => modeMatch(m, raw, name))) v = hit ? 'EXECUTED' : 'WAIT';          // a mode of a modal card
      else if (/^(•|\+ \{|choose |escalate|strive|harmonize|transmute|multikicker|x can't be|cast ~ only|~ costs \{[^}]+\} (less|more) to cast|spell mastery|ferocious|revolt)/i.test(raw)) v = hit ? 'EXECUTED' : 'WAIT';          // a mode that was not chosen, an alternative or additional cost, a cast restriction
      else if (/ \/\/ /.test(name)) v = 'WAIT';          // the other face of a split / adventure / modal card is not the one that was cast
      else if (notHit && /condition/.test(notHit.e.why)) v = 'COND';          // a trigger whose "if" was not true on the probe's board
      else if (/^counter (target|it|that)\b|^change the target|^exile any number of target spells|^gain control of target (noncreature )?spell/i.test(raw)) v = 'WAIT';          // needs another spell on the stack
      else if (nowTrig) v = 'SILENT';
      else if (isSpell && !keyw && !waits && !/^(flashback|kicker|buyback|(?:basic )?(?:land|plains|island|swamp|mountain|forest)?cycling|storm|cascade|convoke|delve|escape|overload|entwine|casualty|replicate|retrace|madness|miracle|foretell|jump-start|splice|flash|aftermath|rebound|affinity|echo|evoke|prototype|bargain|spree|offspring|gift|squad|exploit|cleave|disturb|ward|partner|companion|suspend|beam me up)\b/i.test(r.text)) v = 'SILENT';
      else if (waits) v = 'WAIT';
      else v = 'STATIC';
      if (v === 'NOOP' && (res.movedNew || []).some(k => ({ ctr: /counter/i, ctrOther: /counter/i, loyalty: /loyalty|counter/i, defense: /defense|counter/i, energy: /\{E\}|energy/i, phased: /phase|phasing/i, ctrSig: /counter|loyalty|defense|\bmove\b|\bremove\b|\bdouble\b|\bproliferate\b/i, plrCtr: /experience|\brad\b|radiation|speed|poison|\binfect|\btoxic|counter/i })[k].test(r.text))) v = 'EXECUTED';          // r8-10: it changed counters / energy / phasing, which the old snap could not see
      if (v === 'NOOP' && (res.moved14 || []).some(k => RE14[k].test(r.text))) v = 'EXECUTED';          // R14-01: it changed a computed power / toughness, a keyword or the mana pool, which the snap could not see
      res.lines.push({ status: st, verdict: v, line: r.text.slice(0, 160), src: r.trace && r.trace.src, changed: r.trace && r.trace.changed });
    }
    if (!has('--no-scenes')) sceneUpgrade(res, card);
    if (!has('--no-scenes') && !has('--no-watch')) watchUpgrade(res, card);          // R15-01: a NOOP line of a built-in-deck card gets its own scene (tools/engine/deck-watch.js)
  } catch (e) { res.error = String(e && e.message || e).slice(0, 160); res.stack = String(e && e.stack || '').split('\n').slice(1, 4).map(x => x.trim().replace(/\(.*[\\/]/, '(')).join(' < '); }
  return res;
}

// r7-10: extra scenes. A line the first pass left WAIT / COND / UNUSED / SILENT is tried again on a board built for it; an applied oracle event that names the line upgrades it to EXECUTED(scene:NAME).
// attack: the card is on the battlefield with a ready attacker, then combat runs (attack triggers).  opp-spell: the opponent casts burn at us while the card is on the table.
// x: the cast with X = 3 ("enters with X counters").  yard: our graveyard and exile hold creatures, lands and spells (permission and recursion cards).
const SCENES = ['attack', 'opp-spell', 'x', 'yard', 'hand', 'stack', 'pod', 'board', 'cast', 'turn', 'asked', 'counters'];          // R22-09: turn = the card sits on our side and our upkeep / draw / end step really run ("at the beginning of your upkeep / end step"); asked = the whole cast and the abilities run with a seated person's ask hook, so every question the engine asks is recorded WHEN it is asked          // TEACH-451: cast = after the card resolves, a cheap creature is cast from our hand ("whenever you cast ..." lines)          // r11-06: board = our side holds a creature, a creature token and a noncreature permanent before the cast ("target ... you control" lines)
const safe = f => { try { return f(); } catch (e) { return []; } };
function sceneRun(card, scene) {
  const name = card.name, extra = ['Lightning Bolt', 'Mind Stone', 'Island', 'Plains', 'Swamp', 'Forest'].map(n => L.db().byName.get(n)).filter(Boolean).map(c => Object.assign({}, c, { qty: 1 }));
  const deck = G.buildDeck(base.cards.slice(0, 40).concat(fillCards(), extra, [Object.assign({}, card, { qty: 1 })]), base.tokens);
  const mine = deck.unique.find(c => c.name === name); if (!mine) return null;
  if (scene === 'pod') return podScene(deck, mine);
  const { g, b, refresh } = setup(deck, 5), ev = [], inst = { iid: g.nextIid++, card: mine };
  const yardOf = who => { for (const n of ['Llanowar Elves', 'Grizzly Bears', 'Sol Ring', 'Shock', 'Lightning Bolt']) { const c = deck.unique.find(x => x.name === n); if (c) { who.graveyard.push({ iid: who.nextIid++, card: c }); who.exile.push({ iid: who.nextIid++, card: c }); } } };
  if (scene === 'yard' || scene === 'hand') yardOf(g);
  if (scene === 'yard' && mine.a.isLand && !mine.a.isCreature) for (const bn of ['Island', 'Plains', 'Swamp', 'Forest']) { const lc = deck.unique.find(x => x.name === bn); if (lc) for (let k = 0; k < 3; k++) G.enterWithTriggers(g, { iid: g.nextIid++, card: lc }, {}, []); }          // TEACH-451: a land whose "enters untapped" line needs other basic lands (Mystic Sanctuary: three other Islands) is cast with them in play
  if (scene === 'hand') for (const n of ['Shock', 'Grizzly Bears', 'Serra Angel']) { const c = deck.unique.find(x => x.name === n); if (c) g.hand.push({ iid: g.nextIid++, card: c }); }          // r10-06: our own hand holds a cheap instant, a 2-drop and a 5-drop: "cast a spell with mana value N or less from your hand" (Baral's / Rishkar's Expertise) and "cast target instant from your graveyard" (Torrential Gearhulk, Mizzix's Mastery) have something to cast
  if (scene === 'board' || scene === 'counters') {          // r11-06 (R22-09: counters = the same board with counters on it): a creature (Serra Angel), a creature token (a 2/2 Soldier) and a noncreature permanent (Mind Stone / Sol Ring) of OURS, so copy / counters / damage lines that target "... you control" have a legal target
    for (const n of ['Serra Angel', 'Mind Stone', 'Sol Ring']) { const c = deck.unique.find(x => x.name === n); if (c) G.enterWithTriggers(g, { iid: g.nextIid++, card: c }, {}, []); }
    safe(() => G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p: 2, t: 2, colors: ['W'], subtypes: ['Soldier'], keywords: [], artifact: false, name: 'Soldier' }, 1, [], null));
    g.battlefield.forEach(q => { q.sick = false; q.enteredTurn = 1; q.tapped = false; }); refresh();
  }
  if (scene === 'counters') {          // R22-09: our Serra Angel holds two +1/+1, the Soldier token one, Mind Stone a charge counter, a Pillar of the Paruns-like loyalty is not needed; the opponent's Serra Angel holds a -1/-1: move / remove / double / proliferate / "for each counter" lines now have counters to act on
    for (const p of g.battlefield) { if (p.card.name === 'Serra Angel') p.counters = 2; else if (p.card.name === 'Mind Stone') p.other = { charge: 1 }; else if (/Soldier/.test(p.card.name || '') || p.token) p.counters = 1; }
    for (const p of b.battlefield) if (p.card.name === 'Serra Angel') p.counters = -1;
  }
  if (scene === 'x') inst.extraX = 2;
  const ptkwS0 = ptkw(g, b), poolS0 = poolOf(g, b);          // R14-01
  let snap0 = null;          // R22-09: the counters scene compares the signatures after seeding

  snap0 = snap(g, b); g.hand.push(inst);
  const isPerm = !mine.a.isInstantSorcery;
  if (scene === 'stack') {          // r8-10: the opponent casts a spell and then activates an ability while the probed card sits in OUR hand with priority (counterspells, Stifle, Deflecting Swat) and our lands are untapped
    g.opts = Object.assign({}, g.opts, { priority: true }); b.opts = Object.assign({}, b.opts, { priority: true });
    const m = deck.unique.find(x => /Mountain/.test(x.name)); for (let k = 0; k < 4; k++) if (m) G.enterWithTriggers(b, { iid: b.nextIid++, card: m }, {}, []);
    const ms = deck.unique.find(x => x.name === 'Mind Stone'); if (ms) G.enterWithTriggers(b, { iid: b.nextIid++, card: ms }, {}, []);
    b.battlefield.forEach(q => { q.sick = false; q.enteredTurn = 1; q.tapped = false; });
    for (const bn of ['Island', 'Plains', 'Swamp', 'Forest']) { const lc = deck.unique.find(x => x.name === bn); if (lc) for (let k = 0; k < 2; k++) G.enterWithTriggers(g, { iid: g.nextIid++, card: lc }, {}, []); }          // the red-only board cannot pay UU for a counterspell
    refresh();          // r9-02: inst is already in g.hand (pushed above); a second push left a duplicate that the response could never consume
    for (const n of ['Serra Angel', 'Shock', 'Shock-big']) { let sh = deck.unique.find(x => x.name === n.replace('-big', '')); if (sh && n === 'Shock-big') sh = Object.assign({}, sh, { a: Object.assign({}, sh.a, { comboRole: true }) }); if (sh) { const i2 = { iid: b.nextIid++, card: sh }; b.hand.push(i2); ev.push(...arr(safe(() => G.castCard(b, i2, true)))); } }          // r9-02: Shock-big = a burn spell the autopilot counts as worth answering (mana value 1, for Spellstutter Sprite); a big creature spell and a burn spell: the autopilot answers what is worth answering
    const stone = b.battlefield.find(q => q.card.name === 'Mind Stone');
    if (stone) for (let i = 0; i < 3; i++) { b.battlefield.forEach(q => { q.tapped = false; q.sick = false; }); const mm = safe(() => G.abilityMenu(b, stone)); if (mm && mm[i] && mm[i].ok && !/add/i.test(mm[i].label || '')) ev.push(...arr(safe(() => G.useAbility(b, stone, i)))); }
    return { g, b, ev, inst };
  }
  const asks = []; if (scene === 'asked') g.ask = (gg, d) => { asks.push({ kind: d.kind, what: d.what || null, cast: !!d.cancel, at: snap(gg, b) }); return undefined; };          // R22-09: the answer is the default (what the autopilot picks); the state is captured at the moment of the question, d.cancel = the question is inside the cast / ability window (Cancel backs it out)
  let forced = false;
  if (scene === 'asked') {          // R22-09: a real (unforced) cast, so the cast window exists: a question asked inside it has d.cancel (Cancel backs the cast out) = the target / mode is picked AT CAST. A forced cast has no window, so a card the probe cannot pay for falls back to the forced cast and is marked askForced.
    for (const bn of ['Island', 'Plains', 'Swamp', 'Forest']) { const lc = deck.unique.find(x => x.name === bn); if (lc) for (let k = 0; k < 2; k++) G.enterWithTriggers(g, { iid: g.nextIid++, card: lc }, {}, []); }
    refresh();
    if (!(mine.a.isLand && !mine.a.isCreature)) { ev.push(...arr(safe(() => G.castCard(g, inst)))); if (g.hand.includes(inst)) { forced = true; ev.push(...arr(safe(() => G.castCard(g, inst, true)))); } }
    else ev.push(...arr(safe(() => (G.playLandCard(g, inst) || {}).ev)));
  } else
  if (scene !== 'opp-spell' || isPerm) ev.push(...arr(safe(() => mine.a.isLand && !mine.a.isCreature ? (G.playLandCard(g, inst) || {}).ev : G.castCard(g, inst, true))));
  refresh();
  const perm = g.battlefield.find(p => p.card === mine);
  if (scene === 'attack') { b.battlefield = b.battlefield.filter(q => !/Creature/.test(q.card.type_line || '')); g.combatDone = false; g.battlefield.forEach(q => { q.sick = false; q.tapped = false; }); ev.push(...arr(safe(() => G.combat(g)))); }
  else if (scene === 'cast') { const cr = deck.unique.find(c => c.a.isCreature && !c.a.isLand && (c.a.mv || 0) <= 3 && c.name !== name); if (cr && perm) { const i2 = { iid: g.nextIid++, card: cr }; g.hand.push(i2); g.battlefield.filter(q => q.asLand).forEach(q => { q.tapped = false; }); ev.push(...arr(safe(() => G.castCard(g, i2, true)))); } }
  else if (scene === 'turn' && perm) { for (const f of [G.beginTurn, G.endTurn]) { g.battlefield.forEach(q => { q.sick = false; q.tapped = false; }); ev.push(...arr(safe(() => f(g)))); } }          // R22-09
  else if (scene === 'asked') { try { const perm2 = g.battlefield.find(p => p.card === mine); if (perm2) for (let i = 0; i < 3; i++) { refresh(); const mm = safe(() => G.abilityMenu(g, perm2)); if (mm && mm[i] && mm[i].ok && !/add/i.test(mm[i].label || '')) ev.push(...arr(safe(() => G.useAbility(g, perm2, i)))); } } finally { g.ask = null; } }          // R22-09
  else if (scene === 'opp-spell') {
    const m = deck.unique.find(x => /Mountain/.test(x.name)); for (let k = 0; k < 4; k++) if (m) G.enterWithTriggers(b, { iid: b.nextIid++, card: m }, {}, []);
    for (const n of ['Lightning Bolt', 'Shock']) { const c = deck.unique.find(x => x.name === n); if (!c) continue; const i2 = { iid: b.nextIid++, card: c }; b.hand.push(i2); b.battlefield.forEach(q => { q.tapped = false; q.sick = false; }); ev.push(...arr(safe(() => G.castCard(b, i2, true)))); }
  } else if ((scene === 'yard' || scene === 'counters') && perm) { for (let i = 0; i < 3; i++) { refresh(); const mm = safe(() => G.abilityMenu(g, perm)); if (mm && mm[i] && mm[i].ok) ev.push(...arr(safe(() => G.useAbility(g, perm, i)))); } }
  g.ask = null; const snap1 = snap(g, b); return { g, b, ev, inst, asks, forced, ctrMoved: snap0 && ['ctr', 'ctrOther', 'loyalty', 'defense', 'ctrSig', 'plrCtr'].filter(k => snap0[k] !== snap1[k]), moved14: ptkwMoved(ptkwS0, ptkw(g, b)).concat(poolOf(g, b) !== poolS0 ? ['pool'] : []) };
}
// r8-10: a four-seat Pod: the probed card is cast by seat 0 with a ready attacker, seat 2 burns seat 0, then seat 0's combat runs across the table (podSplit / podSeat) and each other seat takes a turn's worth of removal-less passing
function podScene(deck, mine) {
  const O2 = Object.assign({}, O), gs = [1, 2, 3, 4].map(i => G.newGame(deck, O2, 5 + i)), ev = [];
  G.linkPod(gs);
  const land = deck.unique.find(x => /Mountain/.test(x.name)) || deck.unique.find(x => /Land/.test(x.type_line || ''));
  gs.forEach((x, i) => { x.turn = 8; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.floating = []; x.library = x.library.slice(0, 40); x.opts = Object.assign({}, x.opts, { priority: true }); x.activeTurn = i === 0; for (let k = 0; k < 10; k++) G.enterWithTriggers(x, { iid: x.nextIid++, card: land }, {}, []); });
  const g = gs[0], inst = { iid: g.nextIid++, card: mine };
  const bears = deck.unique.find(x => x.name === 'Grizzly Bears'); if (bears) G.enterWithTriggers(g, { iid: g.nextIid++, card: bears }, {}, []);
  const serra = deck.unique.find(x => x.name === 'Serra Angel'); if (serra) for (const o of gs.slice(1)) G.enterWithTriggers(o, { iid: o.nextIid++, card: serra }, {}, []);
  for (const o of gs.slice(1)) { oppStock(deck, o); const sy = deck.unique.find(x => x.name === 'Shock'); if (sy) o.graveyard.push({ iid: o.nextIid++, card: sy }); }          // r12-01: every opponent seat holds a hand, a nonbasic land, a tapped creature and an instant in its yard
  const ready = () => gs.forEach(x => x.battlefield.forEach(p => { p.sick = false; p.tapped = false; p.enteredTurn = 1; }));
  ready(); g.hand.push(inst);
  ev.push(...arr(safe(() => mine.a.isLand && !mine.a.isCreature ? (G.playLandCard(g, inst) || {}).ev : G.castCard(g, inst, true))));
  ready();
  const sh = deck.unique.find(x => x.name === 'Shock'); if (sh) { const o = gs[2], i2 = { iid: o.nextIid++, card: sh }; o.hand.push(i2); ev.push(...arr(safe(() => G.castCard(o, i2, true)))); }
  ready(); g.combatDone = false; ev.push(...arr(safe(() => G.combat(g))));
  const perm = g.battlefield.find(p => p.card === mine);
  if (perm) for (let i = 0; i < 2; i++) { ready(); const mm = safe(() => G.abilityMenu(g, perm)); if (mm && mm[i] && mm[i].ok) ev.push(...arr(safe(() => G.useAbility(g, perm, i)))); }
  return { g, b: gs[1], ev, inst };
}
function sceneUpgrade(r, card) {
  const open = ['WAIT', 'COND', 'UNUSED', 'SILENT'];
  if (r.error || !r.lines.some(l => open.includes(l.verdict) || l.verdict === 'NOOP')) return;
  const name = card.name; r.scenes = {};
  for (const sc of SCENES) {
    let out; try { out = sceneRun(card, sc); } catch (e) { continue; }
    if (!out) continue;
    const { done } = lineSets(out.ev, name); let n = 0, n0 = 0;
    if (sc === 'turn' || sc === 'asked') for (const e of arr(out.ev)) { const mm = e && e.type === 'oracle' && e.applied && /\bchose ([A-Za-z][A-Za-z' -]{1,30}?)(?: \(|$|:)/.exec(e.result || ''); if (mm) for (const l of r.lines) if (l.verdict === 'WAIT' && new RegExp('^•\\s*' + mm[1].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s+—', 'i').test(l.line)) { l.verdict = 'EXECUTED(scene)'; l.scene = sc; n0++; } }          // R22-09: the trigger said which mode it chose ("chose Sensors"): that mode's line ran, the others did not
    if (sc === 'counters' && out.ctrMoved && out.ctrMoved.length) { const ctrLines = r.lines.filter(l => /\bcounters?\b|proliferate/i.test(l.line) && !/^(flying|first strike)/i.test(l.line)); if (ctrLines.length === 1 && (ctrLines[0].verdict === 'SILENT' || ctrLines[0].verdict === 'NOOP' || ctrLines[0].verdict === 'UNUSED') && !r.lines.some(l => l !== ctrLines[0] && ['SILENT', 'NOOP'].includes(l.verdict))) { ctrLines[0].verdict = 'EXECUTED(scene)'; ctrLines[0].scene = 'counters'; ctrLines[0].basis = 'state: ' + out.ctrMoved.join(','); n0++; } }          // R22-09: no oracle event, but the counters on the board really changed and this is the card's only counter line (a state change, never a guess)
    if (sc === 'asked' && out.asks && out.asks.length) { r.asks = out.asks.map(x => ({ kind: x.kind, what: x.what, cast: x.cast })); r.askForced = !!out.forced; r.askTiming = out.forced ? 'unknown (forced cast)' : out.asks.some(x => x.kind === 'target' && !x.cast) ? (/Instant|Sorcery/.test(card.type_line || '') ? 'target-at-resolution' : 'target-on-trigger') : out.asks.some(x => x.kind === 'target') ? 'target-at-cast' : 'no-target-ask'; r.askCount = out.asks.length; }          // R22-09: when the engine asked (inside the cast window or at resolution)
    if (sc === 'stack') for (const e of arr(out.ev)) if (e && e.type === 'note' && new RegExp('^' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '( counters |: counters )').test(e.text || '')) done.push({ n: '#spree-counter', noop: false, e });          // r9-02: a spree counter mode (Three Steps Ahead "+ {1}{U} - Counter target spell.") counters in tryCounter0 but names no oracle event: credit its counter line from the engine's own note
    for (const l of r.lines) { const isOpen = open.includes(l.verdict), isNoop = (sc === 'stack' || sc === 'hand' || sc === 'board') && l.verdict === 'NOOP'; if (!isOpen && !isNoop) continue; const t = norm(l.line, name); if (done.some(x => (same(x.n, t) || (x.n === '#spree-counter' && /^\+ .*— counter target spell/i.test(l.line))) && (!isNoop || !x.noop))) { l.verdict = 'EXECUTED(scene)'; l.scene = sc; n++; }
      else if (isNoop && sc === 'board' && (out.moved14 || []).some(k => RE14[k].test(l.line)) && done.some(x => same(x.n, t))) { l.verdict = 'EXECUTED(scene)'; l.scene = sc; n++; } }          // R14-01: a NOOP line whose computed power / toughness, keyword or pool really moved on the board scene          // r9-02: the stack scene also upgrades a NOOP line (a counter / redirect cast with no spell under it)
    n += n0; if (n) r.scenes[sc] = n;
  }
}

// R15-01: a NOOP line the generic board could not show (no Forest in the library, only untapped lands, a delayed draw ...) is run again on the scene tools/engine/deck-watch.js builds for it.
// The real state must show the effect: then the line is EXECUTED(scene:watch); when it does not, the line stays NOOP and carries l.watchGap (a real gap, listed in docs/coverage/DECK-WATCH-R15.md).
function watchUpgrade(r, card) {
  if (r.error || !r.lines.some(l => l.verdict === 'NOOP' || l.verdict === 'SILENT' || l.verdict === 'WAIT')) return;          // R15-08: SILENT too (Dredge 3); PRE-W2E: WAIT too (a trigger that needs a later game event, with its own scene entry)
  const DW = require('./deck-watch.js'); const mine = DW.W.filter(w => w.card === card.name); if (!mine.length) return;
  const res = DW.results(card.name);
  for (const l of r.lines) if (l.verdict === 'NOOP' || l.verdict === 'SILENT' || l.verdict === 'WAIT') { const k = mine.findIndex(w => w.line.test(l.line)); if (k < 0) continue; const x = res[k]; if (x && x.verdict === 'EXECUTED(watch)') { l.verdict = 'EXECUTED(scene)'; l.scene = 'watch'; l.watch = x.note; } else if (x) l.watchGap = x.note; }
}

// phase 4: the autopilot plays a deck against a fixed deck; every oracle event of every turn is collected by card name.
function autopilot(cards, tokens, games, turns) {
  const exec = new Map();
  const dA = G.buildDeck(cards, tokens), dB = G.buildDeck(base.cards, base.tokens);
  const opts = Object.assign({}, O, { turns: turns || 14 });
  for (let k = 0; k < (games || 4); k++) {
    try {
      G.playMatch(dA, dB, opts, 31 + k * 7, k % 2 === 0, (g, t, ev) => {
        for (const e of arr(ev)) if (e && e.type === 'oracle' && e.applied) {
          const nm = e.source || '';
          if (!exec.has(nm)) exec.set(nm, new Set());
          exec.get(nm).add(norm(e.line, nm));
        }
      });
    } catch (e) { /* a game that throws ends this seed */ }
  }
  return { exec };
}
// lines the autopilot applied in real games upgrade a WAIT/SILENT/UNUSED verdict
function upgrade(r, ap) {
  const set = ap && ap.exec.get(r.card); if (!set) return;
  for (const l of r.lines) if (['WAIT', 'SILENT', 'UNUSED'].includes(l.verdict) && [...set].some(x => same(x, norm(l.line, r.card)))) l.verdict = 'EXECUTED(autopilot)';
}

// every card of the chosen built-in decks (all of them by default): the findings, one { card, key, verdict, line } each. key is the line the queue file names.
function runDecks(filter, games, turns) {
  const rows = [], seen = new Set(), cards = [];
  for (const d of L.index().decks) {
    if (filter && !filter(d)) continue;
    const dc = L.loadDeck(d), ap = autopilot(dc, [], games || 3, turns || 14);
    for (const c of dc) {
      if ((c.type_line || '').includes('Land') || seen.has(c.name)) continue; seen.add(c.name); cards.push(c.name);
      const r = probe(c); upgrade(r, ap);
      if (r.error) rows.push({ card: r.card, verdict: 'ERROR', line: r.error, key: r.card + ' | ERROR' });
      if (r.cast === 'did-not-resolve') rows.push({ card: r.card, verdict: 'NO-RESOLVE', line: 'cast did not resolve', key: r.card + ' | NO-RESOLVE' });
      if (r.permission === 'NOT GRANTED') rows.push({ card: r.card, verdict: 'PLAY-PERMISSION', line: 'cards it exiles for you to play have no play permission', key: r.card + ' | PLAY-PERMISSION' });
      for (const l of r.lines) rows.push({ card: r.card, verdict: l.verdict, status: l.status, line: l.line, key: r.card + ' | ' + l.line.replace(/\s+/g, ' ').slice(0, 100) });
    }
  }
  return { rows, cards };
}

// ---------- --all-cards: every database card, sharded, resumable ----------
// classify: the final verdicts of one probe result. PROBE-LIMIT = the probe could not play it meaningfully (reason attached): a cast that did not resolve on the probe board,
// an activated ability whose cost or target the board cannot meet. WAIT / COND stay as they are (trigger waits for an event the probe never made): reported as 'not exercised'.
function classify(r) {
  const rows = [], row = (verdict, line, why, status) => rows.push({ card: r.card, verdict, line: String(line).replace(/\s+/g, ' ').slice(0, 200), why: String(why || '').slice(0, 200), status: status || '' });
  if (r.error) row('ERROR', r.error, r.stack || 'caught inside the probe (no stack)');
  if (r.cast === 'did-not-resolve') row('PROBE-LIMIT', '(the cast)', 'cast did not resolve on the probe board (a mana colour, a target or a restriction the board cannot meet)');
  if (r.permission === 'NOT GRANTED') row('PLAY-PERMISSION', '(cards it exiles for you to play)', 'no play permission granted');
  for (const a of r.abilities || []) if (a.error) row('ERROR', 'ability ' + (a.label || a.i) + ' threw: ' + a.error, r.stack || 'thrown inside useAbility / useLoyalty');
  for (const x of r.legality || []) rows.push({ card: r.card, verdict: x.verdict, line: x.line, why: (x.kind + ' :: ' + x.why).slice(0, 200), status: '', kind: x.kind });          // R23-05: legality gaps (not in r.lines, so every per-line count and the worst verdict stay as they were)
  const na = l => { const t = norm(l.line, r.card), h = (r.notApplied || []).find(x => same(norm(x.replace(/ \[.*$/, ''), r.card), t)); return h ? (h.match(/\[(.*)\]$/) || [])[1] || '' : ''; };
  for (const l of r.lines) {
    if (l.verdict === 'UNUSED') {
      const flat = String(l.line).toLowerCase().replace(/\s+/g, ''), a = r.abilities.find(x => x.cost && flat.startsWith(String(x.cost).toLowerCase().replace(/\s+/g, '')));
      const bad = r.abilities.filter(x => x.ok === false).map(x => x.why).filter(Boolean)[0];
      row('PROBE-LIMIT', l.line, 'ability not usable on the probe board: ' + ((a && a.why) || bad || 'cost or target not available (or a cast that did not resolve)'), l.status);
    } else if (!/^EXECUTED/.test(l.verdict)) row(l.verdict, l.line, (na(l) ? 'not applied: ' + na(l) : '') || (l.src ? 'src ' + l.src : (l.changed ? 'changed ' + l.changed : '')), l.status);
  }
  return rows;
}
// the verdicts that are a measured pass (the line ran and said so), a rule that is not an event, and the ones that are neither: unmeasured or broken
const PASS = ['EXECUTED', 'EXECUTED(autopilot)', 'EXECUTED(scene)'], NEUTRAL = ['STATIC', 'MANA'], UNMEASURED = ['WAIT', 'COND', 'PROBE-LIMIT'];
const WORST = ['HANG', 'ERROR', 'SILENT', 'PLAY-PERMISSION', 'NOOP', 'IGNORED', 'UNREAD', 'PARTIAL', 'PROBE-LIMIT', 'WAIT', 'COND', 'STATIC', 'MANA', 'EXECUTED(autopilot)', 'EXECUTED(scene)', 'EXECUTED'];
const worst = vs => vs.length ? WORST.find(w => vs.includes(w)) || vs[0] : 'EXECUTED';
function cardsList(o) {
  let cards = L.db().all.slice();
  if (o.set) { const idx = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'goldfish', 'static', 'data', 'sets', 'index.json'), 'utf8')); void idx; cards = cards.filter(c => String(c.set || '').toLowerCase() === o.set.toLowerCase()); }
  cards = cards.map((c, i) => [i, c]);
  if (o.from != null) cards = cards.filter(([i]) => i >= o.from);
  if (o.to != null) cards = cards.filter(([i]) => i < o.to);
  if (o.shard) cards = cards.filter(([i]) => i % o.shard[1] === o.shard[0]);
  return cards;
}
function readJsonl(f) { try { return fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(x => { try { return JSON.parse(x); } catch (e) { return null; } }).filter(Boolean); } catch (e) { return []; } }
// the worker: probes its cards and prints one JSON line per card on stdout, 'S <index>' before each one so the supervisor knows which card hung
function worker(o) {
  G.setOracleLog(true);
  const done = new Set(o.skip || []);
  for (const [i, c] of cardsList(o)) {
    if (done.has(c.name)) continue;
    process.stdout.write('S ' + i + '\n');
    const t = Date.now(); let r;
    try { r = probe(c); } catch (e) { r = { card: c.name, lines: [], error: String(e && e.message || e).slice(0, 160), stack: String(e && e.stack || '').split('\n').slice(1, 4).join(' < ') }; }
    const out = { i, set: c.set || '', card: c.name, type: c.type_line || '', ms: Date.now() - t, cast: r.cast || null, rows: classify(r), lines: r.lines.length, counts: r.lines.reduce((m, l) => (m[l.verdict] = (m[l.verdict] || 0) + 1, m), {}), cov: c.cov == null ? null : c.cov };
    if (r.legalityN) { out.legal = r.legalityN; out.legalStats = r.legalityStats; }          // R23-05: how many legality checks were made on this card
    if (r.asks) { out.askCount = r.askCount; out.askTiming = r.askTiming; out.asks = r.asks.slice(0, 8); }          // R22-09: when the engine asked (at cast / at resolution)
    process.stdout.write('R ' + JSON.stringify(out) + '\n');
  }
}
// the supervisor: runs the worker as a child process, appends results to --out, kills a card that takes longer than --card-timeout and records it as HANG, restarts after it
function supervise(o) {
  const { spawn } = require('child_process');
  const have = readJsonl(o.out), skip = new Set(have.map(x => x.card)), t0 = Date.now(), budget = (o.budget || 1e9) * 1000, tmo = (o.timeout || 60) * 1000;
  const total = cardsList(o).length;
  let n = 0, hung = 0;
  const args = process.argv.slice(2).filter(a => a !== '--supervise');
  return new Promise(resolve => {
    const launch = () => {
      if (Date.now() - t0 > budget) { console.log(`budget reached: ${skip.size}/${total} done in ${o.out}; run the same command again to continue`); return resolve(false); }
      const ch = spawn(process.execPath, ['--max-old-space-size=2048', __filename, ...args, '--worker', '--skip-file', o.out], { stdio: ['ignore', 'pipe', 'inherit'] });
      let buf = '', cur = null, timer = null, killed = false, sinceStart = 0;
      const arm = () => { clearTimeout(timer); timer = setTimeout(() => { killed = true; ch.kill('SIGKILL'); }, tmo); };
      const stop = () => { if (!killed && Date.now() - t0 > budget) { killed = 'budget'; ch.kill('SIGKILL'); } };
      arm();
      ch.stdout.on('data', d => {
        buf += d; let k;
        while ((k = buf.indexOf('\n')) >= 0) {
          const ln = buf.slice(0, k); buf = buf.slice(k + 1);
          if (ln.startsWith('S ')) { cur = +ln.slice(2); arm(); stop(); }
          else if (ln.startsWith('R ')) { const r = JSON.parse(ln.slice(2)); fs.appendFileSync(o.out, JSON.stringify(r) + '\n'); skip.add(r.card); n++; cur = null; arm(); if (n % 250 === 0) console.log(`${skip.size}/${total} cards (${Math.round((Date.now() - t0) / 1000)}s)`); }
        }
      });
      ch.on('close', () => {
        clearTimeout(timer);
        if (killed === 'budget') { console.log(`budget reached: ${skip.size}/${total} done in ${o.out}; run the same command again to continue`); return resolve(false); }
        if (killed && cur != null) {
          const c = L.db().all[cur]; hung++;
          fs.appendFileSync(o.out, JSON.stringify({ i: cur, set: c.set || '', card: c.name, type: c.type_line || '', ms: tmo, cast: null, lines: 0, rows: [{ card: c.name, verdict: 'HANG', line: '(probe)', why: 'no result after ' + (tmo / 1000) + 's: the engine loops or stalls on this card', status: '' }] }) + '\n'); skip.add(c.name); n++;
          return launch();
        }
        if (killed) return launch();
        resolve(skip.size >= total || true);
      });
    };
    launch();
  }).then(ok => { if (ok) console.log(`shard finished: ${skip.size}/${total} cards, ${hung} hung, ${Math.round((Date.now() - t0) / 1000)}s`); });
}
const FAILING = ['SILENT', 'ERROR', 'PLAY-PERMISSION'];          // LEGAL-EARLY / LEGAL-NEVER (R23-05) are reported like the engine gaps in docs/coverage/PROBE-ALL.md but do not fail a test: nothing in the queue yet          // NO-RESOLVE (a cast the red-only probe board cannot pay for) is only counted

module.exports = { snap, ctrSigOf, base, fillCards, sceneRun, sceneUpgrade, SCENES, modeMatch, classify, cardsList, readJsonl, worst, probe, autopilot, upgrade, runDecks, setup, FAILING, norm, same, G };
if (require.main === module) {
  G.setOracleLog(true);
  if (has('--all-cards')) {
    const sh = arg('--shard'), o = { set: arg('--set'), from: arg('--from') != null ? +arg('--from') : null, to: arg('--to') != null ? +arg('--to') : null, shard: sh ? sh.split('/').map(Number) : null, out: arg('--out'), budget: +(arg('--budget') || 0) || null, timeout: +(arg('--card-timeout') || 60) };
    if (has('--worker')) { o.skip = readJsonl(arg('--skip-file')).map(x => x.card); worker(o); process.exit(0); }
    if (has('--report')) { require('./probe-all-report.js').report(process.argv.slice(2)); process.exit(0); }
    if (!o.out) { console.error('--all-cards needs --out FILE.jsonl (or --report FILES... --md FILE --csv FILE)'); process.exit(2); }
    supervise(o).then(() => process.exit(0));
    return;
  }
  if (has('--all-decks')) {          // the whole built-in library: prints the verdict counts; --write-queue FILE writes the worklist (docs/teach/oracle-probe-queue.txt)
    const { rows, cards } = runDecks(null, 3, 14), cnt = {}; rows.forEach(r => { cnt[r.verdict] = (cnt[r.verdict] || 0) + 1; });
    console.log(cards.length + ' cards', JSON.stringify(cnt));
    const q = arg('--write-queue');
    if (q) {
      const bad = [...new Set(rows.filter(r => FAILING.includes(r.verdict)).map(r => r.verdict + ' :: ' + r.key))].sort();
      fs.writeFileSync(q, ['# Oracle probe worklist: lines of cards in the built-in decks that read ok/neutral but the engine never logged as applied (SILENT), plus errors and missing play permissions.',
        '# One per line: VERDICT :: card | line. The test (tests/engine/oracle-probe.test.js) fails on any line that is NOT listed here; fix a line, then delete it here.',
        '# Regenerate: node tools/engine/oracle-probe.js --all-decks --write-queue docs/teach/oracle-probe-queue.txt'].concat(bad).join('\n') + '\n');
      console.log(bad.length + ' queued lines written to ' + q);
      const weak = [...new Set(rows.filter(r => r.verdict === 'NOOP' || r.verdict === 'PARTIAL').map(r => r.verdict + ' :: ' + r.key))].sort();          // applied but nothing visible changed on the probe board / the engine says it only approximates it: look at these next
      fs.writeFileSync(q.replace(/\.txt$/, '') + '-weak.txt', ['# Oracle probe watch list (not a failure): lines that were applied but changed nothing the probe could see (NOOP: a board that could not show it, or a line that does nothing), and lines the engine says it only approximates (PARTIAL).'].concat(weak).join('\n') + '\n');
      console.log(weak.length + ' watch-list lines written');
    }
    process.exit(0);
  }
  const names = process.argv.slice(2).filter((x, i, a) => !x.startsWith('--') && !['--type', '--text', '--limit', '--json', '--deck'].includes(a[i - 1]));
  let cards = [], deckCards = null;
  if (names.length) cards = names.map(n => L.db().byName.get(n)).filter(Boolean);
  else if (arg('--type')) { const w = arg('--type').toLowerCase(); cards = L.db().all.filter(c => !(c.type_line || '').includes('Land') && (c.type_line || '').toLowerCase().includes(w)); }
  else if (arg('--text')) { const w = arg('--text').toLowerCase(); cards = L.db().all.filter(c => !(c.type_line || '').includes('Land') && ((c.oracle_text || '').toLowerCase().includes(w))); }
  else if (arg('--deck')) { const d = L.index().decks.find(d => d.name === arg('--deck') || d.file === arg('--deck') || d.name.startsWith(arg('--deck'))); if (!d) { console.error('no such deck'); process.exit(2); } deckCards = L.loadDeck(d); cards = deckCards.filter(c => !(c.type_line || '').includes('Land')); }
  else { console.error('give card names, or --type X, --text "phrase", or --deck NAME'); process.exit(2); }
  const seen = new Set(); cards = cards.filter(c => !seen.has(c.name) && seen.add(c.name));
  cards = cards.slice(0, +(arg('--limit') || 200));
  const ap = has('--autopilot') && deckCards ? autopilot(deckCards, [], 4, 14) : null;
  const out = []; let bad = 0;
  for (const c of cards) {
    const r = probe(c); out.push(r); upgrade(r, ap);
    const silent = r.lines.filter(l => l.verdict === 'SILENT'), unread = r.lines.filter(l => ['IGNORED', 'PARTIAL', 'UNREAD'].includes(l.verdict));
    if (silent.length || r.error || r.cast === 'did-not-resolve' || unread.length || r.permission === 'NOT GRANTED') bad++;
    if (has('--silent') && !(silent.length || r.error)) continue;
    console.log(`\n${r.card}  [${r.cast || 'n/a'}]${r.error ? '  ERROR ' + r.error : ''}   state: ${r.moved && r.moved.length ? r.moved.join(', ') : 'nothing moved'}${r.permission ? '   play permission: ' + r.permission : ''}`);
    for (const t of r.oracle) console.log('    ' + t);
    for (const l of r.lines) console.log(`  ${l.verdict.padEnd(11)} ${String(l.status).padEnd(8)} ${l.line}`);
  }
  console.log(`\n${cards.length} cards probed, ${bad} with a SILENT/unread line, an error, no resolve or no play permission`);
  const j = arg('--json'); if (j) fs.writeFileSync(j, JSON.stringify(out, null, 1));
}
