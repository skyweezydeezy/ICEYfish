#!/usr/bin/env node
// R13-01: triage of the "Untested open lines" appendix of a probe-slices file (SILENT / NOOP / PARTIAL lines of cards no test names).
// Re-probes each card on a richer board (both sides hold creatures, an artifact, an enchantment, a token, a hand, yards) and in a Pod, diffs the whole state
// (not only the probe's counters) and sorts every line:
//   probe-limit  the line DOES something once the board allows it (an applied oracle event names it), or the board / a later game event cannot make it happen here
//   emit gap     an fx runs (the state or the log changes) but no oracle event names the line
//   real gap     the cast resolves, the board offers what the line needs, nothing happens (neutral / ignored rule) or the engine itself says it only approximates the line
// node tools/engine/triage-r13.js [--md docs/coverage/TRIAGE-R13.md] [--json out.json] [--from FILE.md] [--only SILENT,NOOP] [--cards "A,B"]
const fs = require('fs'), path = require('path');
const P = require('./oracle-probe.js'), L = require('./lib.js'), G = P.G;
const arg = k => { const i = process.argv.indexOf(k); return i < 0 ? null : process.argv[i + 1]; };
G.setOracleLog(true);
const SRC = arg('--from') || path.join(L.ROOT, 'docs', 'coverage', 'PROBE-R13-FINAL-SLICES.md');
const ONLY = (arg('--only') || 'SILENT,NOOP,PARTIAL').split(',');
const base = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'tests', 'fixtures', 'red-rum-raiders-loaded.json'), 'utf8'));
const arr = x => (Array.isArray(x) ? x : []);

function parseAppendix(file) {
  const t = fs.readFileSync(file, 'utf8').split('\n'), i = t.findIndex(l => /^## Untested open lines/.test(l)), out = [];
  for (const l of t.slice(i < 0 ? t.length : i)) { const m = l.match(/^- (SILENT|NOOP|PARTIAL) (.+?): (.*)$/); if (m) out.push({ verdict: m[1], card: m[2], line: m[3] }); }
  return out;
}

// ---- state diff -------------------------------------------------------------------------------------------------------------------------------
const KWS = ['flying', 'haste', 'trample', 'deathtouch', 'lifelink', 'vigilance', 'indestructible', 'hexproof', 'reach', 'unblockable', 'first strike', 'double strike', 'menace'];
const permSig = (p, mine, who) => { const o = {}; try { if (who && /Creature/.test(p.card.type_line || '') || (who && p.card.a && p.card.a.isCreature)) { o._pt = G.powerOf(who, p) + '/' + G.toughnessOf(who, p); o._kw = KWS.filter(k => { try { return G.hasKw(who, p, k); } catch (e) { return false; } }).join(','); } } catch (e) { /* no stats */ } for (const k of Object.keys(p)) { if (['card', 'inst', 'iid', 'sick', 'enteredTurn', 'att', 'attached'].includes(k) || (mine && k === 'tapped')) continue; const v = p[k]; if (v == null || typeof v === 'function') continue; if (typeof v === 'object') { try { const s = JSON.stringify(v); if (s.length < 200) o[k] = s; } catch (e) { /* cyclic */ } } else o[k] = v; } return JSON.stringify(o); };
function deep(g, b, self) {
  const side = (who, tag) => {
    const m = {};
    for (const p of who.battlefield) { const land = /Land/.test(p.card.type_line || '') && !/Creature/.test(p.card.type_line || ''); if (p.card.name === self) continue; m[tag + ':bf:' + p.card.name + '#' + p.iid] = land ? 'land' : permSig(p, tag === 'me', who); }
    const nm = z => z.map(x => x.card.name).filter(n => n !== self).join('|'); m[tag + ':grave'] = nm(who.graveyard); m[tag + ':exile'] = nm(who.exile); m[tag + ':hand'] = nm(who.hand);
    m[tag + ':lib'] = who.library.length; m[tag + ':life'] = who.life; m[tag + ':pool'] = JSON.stringify(who.floating || []); m[tag + ':energy'] = who.energy || 0; m[tag + ':tok'] = who.battlefield.filter(p => p.token || p.isToken).length;
    return m;
  };
  return Object.assign(side(g, 'me'), side(b, 'opp'));
}
function diff(a, z, selfName) {
  const out = [];
  for (const k of new Set([...Object.keys(a), ...Object.keys(z)])) if (a[k] !== z[k]) { if (k.includes(':bf:' + selfName + '#') && !(k in a)) continue; if (/:hand$/.test(k) && z[k] != null && a[k] != null && a[k].split('|').length - z[k].split('|').length === 1 && a[k].includes(selfName) && !z[k].includes(selfName)) continue; out.push(k.replace(/#\d+$/, '') + (k in a ? '' : ' +') + (k in z ? '' : ' -')); }
  return out;
}
function richBoard(deck, mine, seed, podSeats) {
  const { g, b, refresh } = P.setup(deck, seed || 5);
  const put = (who, name) => { const c = deck.unique.find(x => x.name === name); if (c) G.enterWithTriggers(who, { iid: who.nextIid++, card: c }, {}, []); };
  for (const n of ['Serra Angel', 'Mind Stone', 'Sol Ring']) put(g, n);
  put(b, 'Grizzly Bears');
  try { G.createTokens(g, { type: 'token', n: 1, tapped: false, creature: true, p: 2, t: 2, colors: ['W'], subtypes: ['Soldier'], keywords: [], artifact: false, name: 'Soldier' }, 1, [], null); } catch (e) { /* token optional */ }
  for (const who of [g, b]) for (const n of ['Lightning Bolt', 'Grizzly Bears']) { const c = deck.unique.find(x => x.name === n); if (c) { who.graveyard.push({ iid: who.nextIid++, card: c }); who.exile.push({ iid: who.nextIid++, card: c }); } }
  for (const n of ['Shock', 'Grizzly Bears', 'Serra Angel']) { const c = deck.unique.find(x => x.name === n); if (c) g.hand.push({ iid: g.nextIid++, card: c }); }
  b.battlefield.forEach(p => { p.sick = false; p.enteredTurn = 1; if (p.card.name !== 'Llanowar Elves') p.tapped = false; });
  refresh();
  return { g, b, refresh };
}

// ---- one card -----------------------------------------------------------------------------------------------------------------------------------
function scenario(card, kind) {
  const name = card.name, extra = ['Lightning Bolt', 'Mind Stone', 'Island', 'Plains', 'Swamp', 'Forest'].map(n => L.db().byName.get(n)).filter(Boolean).map(c => Object.assign({}, c, { qty: 1 }));
  const fill = ['Sol Ring', 'Phyrexian Arena', 'Serra Angel', 'Grizzly Bears', 'Llanowar Elves', 'Shock', 'Command Tower'].map(n => L.db().byName.get(n)).filter(Boolean).map(c => Object.assign({}, c, { qty: 1 }));
  const deck = G.buildDeck(base.cards.slice(0, 40).concat(fill, extra, [Object.assign({}, card, { qty: 1 })]), base.tokens);
  const mine = deck.unique.find(c => c.name === name); if (!mine) return null;
  let g, b, refresh;
  if (kind === 'pod') {
    const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
    const gs = [1, 2, 3, 4].map(i => G.newGame(deck, O, 5 + i)); G.linkPod(gs);
    const land = deck.unique.find(x => /Mountain/.test(x.name));
    gs.forEach((x, i) => { x.turn = 8; x.hand = []; x.battlefield = []; x.graveyard = []; x.exile = []; x.floating = []; x.library = x.library.slice(0, 40); x.activeTurn = i === 0; for (let k = 0; k < 12; k++) G.enterWithTriggers(x, { iid: x.nextIid++, card: land }, {}, []); });
    g = gs[0]; b = gs[1];
    const put = (who, n) => { const c = deck.unique.find(x => x.name === n); if (c) G.enterWithTriggers(who, { iid: who.nextIid++, card: c }, {}, []); };
    put(g, 'Grizzly Bears'); put(g, 'Serra Angel'); for (const o of gs.slice(1)) { put(o, 'Serra Angel'); put(o, 'Grizzly Bears'); const sy = deck.unique.find(x => x.name === 'Shock'); if (sy) { o.graveyard.push({ iid: o.nextIid++, card: sy }); o.hand.push({ iid: o.nextIid++, card: sy }); } }
    refresh = () => gs.forEach(x => x.battlefield.forEach(p => { p.sick = false; p.tapped = false; p.enteredTurn = 1; })); refresh();
    g.seats = gs; return { g, b, mine, refresh, gs };
  }
  ({ g, b, refresh } = richBoard(deck, mine, kind === 'rich2' ? 9 : 5));
  return { g, b, mine, refresh };
}
function runScene(card, kind) {
  const s = scenario(card, kind); if (!s) return null;
  const { g, b, mine, refresh, gs } = s, inst = { iid: g.nextIid++, card: mine }; g.hand.push(inst);
  const watch = gs ? gs : [g, b];
  const snaps = () => { const m = {}; watch.forEach((w, i) => Object.assign(m, kind === 'pod' ? Object.fromEntries(Object.entries(deep(w, w, mine.name)).filter(([k]) => k.startsWith('me:')).map(([k, v]) => ['s' + i + k.slice(2), v])) : {})); return m; };
  const before = kind === 'pod' ? snaps() : deep(g, b, mine.name);
  let ev = [], err = null;
  try { ev = arr(mine.a.isLand && !mine.a.isCreature && !mine.a.isInstantSorcery ? (G.playLandCard(g, inst) || {}).ev : G.castCard(g, inst, true)); } catch (e) { err = String(e && e.message || e).slice(0, 100); }
  const perm = g.battlefield.find(p => p.card === mine);
  const abil = [];
  if (perm) {
    try { const n = G.abilityMenu(g, perm).length; for (let i = 0; i < Math.min(n, 4); i++) { refresh(); perm.tapped = false; perm.sick = false; g.floating = []; if (!g.battlefield.includes(perm)) break; const m = G.abilityMenu(g, perm)[i]; if (m && m.ok) { const mb = kind === 'pod' ? snaps() : deep(g, b, mine.name); const e2 = arr(G.useAbility(g, perm, i)); ev.push(...e2); abil.push({ label: m.label, evs: e2.length, diff: diff(mb, kind === 'pod' ? snaps() : deep(g, b, mine.name), mine.name) }); } } } catch (e) { err = err || ('ability ' + String(e && e.message || e).slice(0, 80)); }
  }
  const after = kind === 'pod' ? snaps() : deep(g, b, mine.name);
  return { kind, ev, err, diff: diff(before, after, mine.name), resolved: !!perm || g.graveyard.some(x => x.card === mine) || g.exile.some(x => x.card === mine), abil };
}

const KEYS = (line, name) => {          // words of the line that an oracle event / log text would carry
  const w = String(line).toLowerCase().replace(new RegExp(name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '~').replace(/[^a-z0-9~+\-/ ]+/g, ' ').split(/\s+/).filter(x => x.length > 3 && !['target', 'that', 'this', 'from', 'with', 'your', 'their', 'until', 'turn', 'each', 'card', 'cards', 'under', 'control', 'controls', 'then', 'when', 'creature', 'creatures', 'gains', 'gets', 'have'].includes(x));
  return [...new Set(w)];
};
const areaOf = (c, line) => {
  const t = line + ' ' + (c.type || '');
  if (/\bcopy\b|\bcopies\b|becomes? a copy|\bclone\b/i.test(t)) return 'copy';
  if (/you may (?:play|cast)[^.]*(?:exiled|from|top of)|play lands from|cast spells? from|without paying|may spend (?:colorless )?mana as though|cast (?:it|that card|them|those cards)\b|for as long as it remains exiled/i.test(t)) return 'permissions';
  if (/additional cost|rather than pay|\bconvoke\b|\bdelve\b|\bimprovise\b|\bemerge\b|costs? \{?\d*\}? ?(?:less|more)|sacrifice (?:a|an|another)[^:]*:|pay \d+ life|as an additional|\{E\}\{E\}|tap an untapped|tapped creatures? you control|spend only|spend this mana|add x mana|add (?:one|two|three|that much|an amount)/i.test(t)) return 'costs';
  if (/counter|\{E\}|energy|proliferate|\bphase|\bloyalty|time travel|suspend|vanishing|fading|\bmodular\b|\bmanifest\b|\bsupport\b|\bbolster\b|\bincubate\b/i.test(t) && !/counter target|counter up to|can't be countered/i.test(t)) return 'counters';
  if (/deals? (?:\d+|x|that much|damage)|damage to|prevent (?:all|the next)|\bfights?\b|lifelink|deathtouch|\btrample\b|lose \d+ life|loses? (?:\d+ )?life|[-−]\d+\/[-−]\d+|destroy all|each player sacrifices|\bsacrifices?\b/i.test(t)) return 'damage';
  if (/each opponent|each other player|target opponent|any opponent|an opponent|target player|each player|players? (?:who|with)|monarch|goad|will of the council|council's dilemma|opponents?'? (?:creatures|permanents|lands|graveyards?|libraries)/i.test(t)) return 'Pod reach';
  return 'other';
};
const OWNER = { damage: 'burn chain (burnTarget/burnPick/burnProt/pwDamage) is R13-02: avoid those four', copy: 'copySpell/copyToken/r901Favor/stackRun copy lines are R13-03', 'Pod reach': 'oppChoose/fightSeats/thiefLook/discardNoticed are R13-05' };

function triage(c, cardObj) {
  const r = P.probe(cardObj), name = c.card;          // base probe (scenes included)
  const deck = G.buildDeck([Object.assign({}, cardObj, { qty: 1 })], []), cov = (deck.unique.find(x => x.name === name) || { a: { coverage: [] } }).a.coverage;
  const pre = String(c.line).replace(/\s+/g, ' ').slice(0, 60).toLowerCase();
  const l = r.lines.find(x => x.line.replace(/\s+/g, ' ').toLowerCase().startsWith(pre)) || r.lines.find(x => x.verdict === c.verdict) || null;
  const rec = cov.find(x => String(x.text).replace(/\s+/g, ' ').toLowerCase().startsWith(pre)) || null;
  const res = { card: name, verdict: c.verdict, line: l ? l.line : c.line, now: l ? l.verdict : '(gone)', tag: rec && rec.tag, unread: rec && rec.unread, status: rec && rec.status, cast: r.cast, err: r.error, scenes: [] };
  if (r.error) { res.cls = 'real gap'; res.why = 'the probe throws: ' + r.error; return res; }
  if (/^EXECUTED/.test(res.now)) { res.cls = 'probe-limit'; res.why = 'the probe now reads it as ' + res.now + ' (R14-01: computed power / toughness, keywords and the mana pool are in the snapshot)'; return res; }
  const keys = KEYS(res.line, name), applies = [];
  for (const kind of ['rich', 'rich2', 'pod']) {
    let s; try { s = runScene(cardObj, kind); } catch (e) { s = null; }
    if (!s) continue;
    const o = s.ev.filter(e => e && e.type === 'oracle'), oc = P.norm(res.line, name);
    const hit = o.find(e => P.same(P.norm(e.line, name), oc));
    res.scenes.push({ kind, resolved: s.resolved, diff: s.diff.slice(0, 6), nEv: s.ev.length, oracle: o.length, hit: hit ? (hit.applied ? 'applied' + (hit.moved ? '' : '(noop)') : 'not-applied: ' + hit.why) : '', abil: s.abil.map(a => a.label + ' ' + a.diff.length), err: s.err });
    if (hit && hit.applied) applies.push(kind + (hit.moved ? '' : '(noop)'));
    res.textHit = res.textHit || s.ev.some(e => e && e.type !== 'oracle' && typeof e.text === 'string' && keys.filter(k => e.text.toLowerCase().includes(k)).length >= Math.min(2, keys.length || 1) && keys.length > 0);
  }
  const moved = res.scenes.filter(s => s.diff.length).length, resolved = res.scenes.some(s => s.resolved);
  res.applies = applies; res.moved = moved;
  const lowSignal = res.scenes.length ? res.scenes.every(s => s.diff.length === 0) : true;
  if (applies.some(a => !/noop/.test(a))) { res.cls = 'probe-limit'; res.why = 'applied with an oracle event on the ' + applies.join(', ') + ' board (the first probe board cannot show it)'; }
  else if (!resolved) { res.cls = 'probe-limit'; res.why = 'the cast does not resolve on any probe board (colour / restriction / needs a target the probe never makes)'; }
  else if (c.verdict !== 'PARTIAL' && /\btarget (?:attacking|blocking|tapped|attacking or blocking)\b|\battacking creature|\bblocked creature|target spell|target (?:activated|triggered) ability|^whenever (?:a|an|another) (?:creature|player|opponent)|if (?:the )?gift was promised|\bif you cast it\b.*\bfrom (?:your )?(?:graveyard|exile)|during combat|^at the beginning of\b/i.test(res.line)) { res.cls = 'probe-limit'; res.why = 'needs a combat / stack / later-turn situation the cast-only probe boards do not make'; }
  else if (c.verdict === 'PARTIAL') {
    if (rec && rec.unread && rec.unread.length) { res.cls = 'real gap'; res.why = 'the engine reads only part of the line; unread: ' + rec.unread.join(' ').slice(0, 160); }
    else { res.cls = 'real gap'; res.why = 'the engine marks the line ' + (rec && rec.tag ? rec.tag : 'partial') + ' (approximated, not fully read)'; }
  } else if (applies.length && applies.every(a => /noop/.test(a))) {
    if (!lowSignal) { res.cls = 'emit gap'; res.why = 'applied oracle event says nothing moved but the state changes (' + res.scenes.find(s => s.diff.length).diff.slice(0, 3).join(', ') + '): the event under-reports'; }
    else { res.cls = 'real gap'; res.why = 'the line is "applied" but changes nothing on a board that offers targets, a hand and yards'; }
  } else if (!lowSignal || res.textHit) {
    res.cls = 'emit gap'; res.why = 'something runs (' + (lowSignal ? 'log text names the effect' : res.scenes.find(s => s.diff.length).diff.slice(0, 3).join(', ')) + ') but no oracle event names the line';
  } else if (res.tag === 'opp' || res.status === 'neutral') {
    res.cls = 'real gap'; res.why = 'no rule: the engine marks the line neutral' + (res.tag ? ' (' + res.tag + ')' : '') + ' and nothing happens on a board with targets, a hand and yards';
  } else { res.cls = 'real gap'; res.why = 'nothing changes on a board with targets, a hand and yards and no oracle event names the line'; }
  return res;
}

function main() {
  const only = arg('--cards') ? arg('--cards').split(',') : null;
  let lines = parseAppendix(SRC).filter(x => ONLY.includes(x.verdict) && (!only || only.includes(x.card)));
  const out = [], t0 = Date.now();
  for (const c of lines) {
    const co = L.db().byName.get(c.card); let r;
    if (!co) r = { card: c.card, verdict: c.verdict, line: c.line, cls: 'probe-limit', why: 'card not in the database under this name', scenes: [] };
    else try { r = triage(c, co); } catch (e) { r = { card: c.card, verdict: c.verdict, line: c.line, cls: 'real gap', why: 'triage threw: ' + String(e && e.message || e).slice(0, 80), scenes: [] }; }
    r.area = areaOf({ type: co && co.type_line }, r.line || c.line); r.src = c.verdict; out.push(r);
    if (out.length % 50 === 0) console.error(out.length + '/' + lines.length + ' (' + Math.round((Date.now() - t0) / 1000) + 's)');
  }
  const j = arg('--json'); if (j) fs.writeFileSync(j, JSON.stringify(out, null, 1));
  if (arg('--md')) writeMd(out, arg('--md'));
  return out;
}
// R14-01: the ready-made groups are made from the data, not hard-coded. A group = real-gap SILENT / NOOP cards that no test file names yet, bucketed by area and then by the
// fx case their compiled card uses (spellFx / trigger / activated / loyalty-ability types; "no fx: new parse line" when the card compiles to none), about GROUP_SIZE cards each.
const GROUP_SIZE = 7;
function testedText() {          // lower-cased text of every tests/engine and tests/ui file: a card whose name appears there is already tested
  let t = ''; for (const d of ['engine', 'ui']) { const dir = path.join(L.ROOT, 'tests', d); let fl = []; try { fl = fs.readdirSync(dir); } catch (e) { continue; } for (const f of fl) if (/\.js$/.test(f)) t += fs.readFileSync(path.join(dir, f), 'utf8').toLowerCase() + '\n'; }
  return t;
}
function fxKeys(name) {          // the fx case types of one card (empty list when it compiles to none)
  const co = L.db().byName.get(name); if (!co) return [];
  let u; try { u = G.buildDeck([Object.assign({}, co, { qty: 1 })], []).unique.find(x => x.name === name); } catch (e) { return []; }
  if (!u || !u.a) return [];
  const ty = new Set(), add = fx => arr(fx).forEach(f => { if (f && typeof f.type === 'string') ty.add(f.type); });
  add(u.a.spellFx); arr(u.a.triggers).forEach(t => add(t && t.fx)); arr(u.a.activated).forEach(t => add(t && t.fx)); arr(u.a.pwAbilities).forEach(t => add(t && t.fx));
  return [...ty];
}
function makeGroups(out) {
  const tested = testedText(), seen = new Set(), by = {};
  for (const r of out) {
    if (r.cls !== 'real gap' || r.verdict === 'PARTIAL' || seen.has(r.card) || tested.includes(String(r.card).toLowerCase())) continue;
    seen.add(r.card);
    const ks = fxKeys(r.card), key = r.area + ' / ' + (ks[0] || 'no fx: new parse line');
    (by[key] = by[key] || { area: r.area, fx: ks[0] || null, cards: [] }).cards.push(r);
  }
  const groups = [], small = {};
  for (const [k, b] of Object.entries(by).sort((x, y) => y[1].cards.length - x[1].cards.length)) {
    if (b.cards.length < Math.ceil(GROUP_SIZE / 2)) { (small[b.area] = small[b.area] || []).push(...b.cards); continue; }
    for (let i = 0; i < b.cards.length; i += GROUP_SIZE) groups.push({ name: k + (b.cards.length > GROUP_SIZE ? ' (' + (i / GROUP_SIZE + 1) + ')' : ''), area: b.area, fx: b.fx, cards: b.cards.slice(i, i + GROUP_SIZE) });
  }
  for (const [area, cs] of Object.entries(small)) for (let i = 0; i < cs.length; i += GROUP_SIZE) groups.push({ name: area + ' / mixed fx' + (cs.length > GROUP_SIZE ? ' (' + (i / GROUP_SIZE + 1) + ')' : ''), area, fx: null, cards: cs.slice(i, i + GROUP_SIZE) });
  return groups;
}
function writeMd(out, file) {
  const TITLE = arg('--title') || 'TRIAGE: the untested open lines of ' + path.basename(SRC), BASE = arg('--base') || 'current checkout';
  const AREAS = ['Pod reach', 'damage', 'copy', 'counters', 'costs', 'permissions', 'other'], CL = ['probe-limit', 'emit gap', 'real gap'];
  const cnt = (f) => out.filter(f).length, esc = x => String(x || '').replace(/\|/g, '/').replace(/\s+/g, ' ');
  const L1 = ['# ' + TITLE, '',
    'Made by `node tools/engine/triage-r13.js --from ' + path.relative(L.ROOT, SRC) + ' --md ' + path.relative(L.ROOT, file) + '` (' + BASE + ', no sim.js edit). Each card of the appendix is re-probed three ways beyond the first probe: two boards where BOTH sides hold creatures, an artifact, an enchantment, a token, a hand, graveyards and exile (seeds 5 and 9), and a four-seat Pod. The whole state is diffed (permanents with computed power / toughness and keywords, every zone, life, energy, the mana pool), not only the probe counters.', '',
    '- **probe-limit**: the line works once the board allows it (an applied oracle event names it on a richer board), or it needs a combat / stack / gift / later-turn situation a cast-only probe never makes, or the cast does not resolve. No card work.',
    '- **emit gap**: something runs (state changes, or the log says it) but no oracle event names the line, or the event says `applied, nothing visible changed` while the state does change (EOT pumps, keywords, mana pool: the probe snapshot cannot see them). A probe / emit fix, not a card fix. Caveat: on a card with several lines the state change may come from another line; the card still needs one look.',
    '- **real gap**: the cast resolves, the board offers targets, a hand and yards, and nothing happens: the engine marks the line neutral (no rule), reads only part of it (PARTIAL: the unread clause is quoted), or the "applied" event changes nothing.',
    '- Areas: Pod reach, damage, copy, counters, costs, permissions, other (keyword match on the type line and the line; first match wins in the order copy, permissions, costs, counters, damage, Pod reach).',
    '- The classification is automatic. Spot-check a few SILENT / NOOP cards against sim.js before briefing a session on them.', ''];
  L1.push('## Counts', '', '| class | SILENT | NOOP | PARTIAL | total |', '|---|---|---|---|---|');
  for (const c of CL) L1.push(`| ${c} | ${cnt(r => r.cls === c && r.verdict === 'SILENT')} | ${cnt(r => r.cls === c && r.verdict === 'NOOP')} | ${cnt(r => r.cls === c && r.verdict === 'PARTIAL')} | ${cnt(r => r.cls === c)} |`);
  L1.push(`| all | ${cnt(r => r.verdict === 'SILENT')} | ${cnt(r => r.verdict === 'NOOP')} | ${cnt(r => r.verdict === 'PARTIAL')} | ${out.length} |`, '', '| area | probe-limit | emit gap | real gap | all |', '|---|---|---|---|---|');
  for (const a of AREAS) L1.push(`| ${a} | ${CL.map(c => cnt(r => r.area === a && r.cls === c)).join(' | ')} | ${cnt(r => r.area === a)} |`);
  L1.push('', `Cards with a real gap: ${new Set(out.filter(r => r.cls === 'real gap').map(r => r.card)).size} of ${new Set(out.map(r => r.card)).size}. Real-gap lines that are SILENT or NOOP (the engine reads nothing, the strongest candidates): ${cnt(r => r.cls === 'real gap' && r.verdict !== 'PARTIAL')}; PARTIAL real gaps (the engine reads part of the line): ${cnt(r => r.cls === 'real gap' && r.verdict === 'PARTIAL')}.`, '');
  const GR = makeGroups(out);
  L1.push('## Ready-made groups of real-gap cards (made from the data)', '', `Real-gap SILENT / NOOP lines whose card no tests/engine or tests/ui file names yet, bucketed by area and by the fx case the compiled card uses, about ${GROUP_SIZE} cards a group (${GR.length} groups, ${GR.reduce((n, g) => n + g.cards.length, 0)} cards). Cards in one group share an fx case: give a group to ONE session, and two groups of the same fx case must not run in parallel. Hot-spot owners are the round's briefs, not this tool. A card with several lines sits in one group only (its first real-gap line).`, '');
  for (const gp of GR) { L1.push(`### ${gp.name}`, '', 'fx case: ' + (gp.fx || "none or mixed (a parse line in analyzeAbilities each, in the session's own block)") + '; area: ' + gp.area, ''); for (const r of gp.cards) L1.push(`- ${r.card} (${r.verdict}, ${r.area}): ${esc(r.line).slice(0, 100)}`); L1.push(''); }
  for (const cl of ['real gap', 'emit gap', 'probe-limit']) {
    L1.push(`## ${cl} lines`, '');
    for (const a of AREAS) {
      const rows = out.filter(r => r.cls === cl && r.area === a); if (!rows.length) continue;
      L1.push(`### ${cl}: ${a} (${rows.length})`, '', '| card | line | probe | what is wrong |', '|---|---|---|---|');
      for (const r of rows) L1.push(`| ${esc(r.card)} | ${esc(r.line).slice(0, 90)} | ${r.verdict} | ${esc(r.why).slice(0, 190)} |`);
      L1.push('');
    }
  }
  fs.writeFileSync(file, L1.join('\n') + '\n');
}
module.exports = { makeGroups, fxKeys, parseAppendix, areaOf, triage, runScene, OWNER, main };
if (require.main === module) { const out = main(); const cnt = {}; out.forEach(r => cnt[r.cls] = (cnt[r.cls] || 0) + 1); console.log(JSON.stringify(cnt)); }
