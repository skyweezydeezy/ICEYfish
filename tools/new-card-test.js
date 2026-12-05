#!/usr/bin/env node
// R15-04: a six-mode test skeleton for new cards. One check per mode, labelled '<card> [mode]' exactly as tools/matrix-check.js reads them, built from the
// helpers the round-14 tests use (tests/engine/ct51-lib.js; the remote() relay and the pod() builder of r14-07).
//   node tools/new-card-test.js "Card A" ["Card B" ...] [--task r16-03] [--append tests/engine/r16-03.test.js] [--out FILE] [--force] [--stdout]
// New file: tests/engine/<task>.test.js (default task 'new-card'); refuses to overwrite without --force. --append inserts the new cards' blocks into a file this tool wrote
// (above its '// ==== cards: insert above ====' line, names into its CARDS list).
// A quick probe of each card (cast with a seated person in a duel, against two creatures) decides the Remote rows: the question kinds that reached the seat become
// '<seat>:<kind>' assertions for seat 0 and seat 1 (each picks a DIFFERENT one of two legal options); no question = an N/A row with its reason. The probe's kinds and whether
// the first question is a cast-time pick (Cancel backs the cast out) are printed on stderr and written into the card's block as comments.
// What the card is MEANT to do is yours: every check calls SPEC[card].expect(g, others, mode), which throws TODO until you write it (so an unfilled skeleton FAILS, it never passes by default).
// Modes that cannot apply: replace the check by na(label, reason) with a real reason (a mode left unchecked counts as not verified).
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2), val = k => { const i = args.indexOf(k); return i < 0 ? null : args[i + 1]; };
const flags = new Set(['--task', '--append', '--out']), cards = args.filter((a, i) => !a.startsWith('--') && !flags.has(args[i - 1]));
if (!cards.length) { console.error('usage: node tools/new-card-test.js "Card A" ["Card B" ...] [--task r16-03] [--append FILE] [--out FILE] [--force] [--stdout]'); process.exit(2); }
const MARK = '// ==== cards: insert above ====', LIST = '/* cards */';

// ---- the probe: cast the card with a seated person in a duel; which question kinds reach the seat?
function probe(name) {
  const X = require(path.join(ROOT, 'tests', 'engine', 'ct51-lib.js'))([name]), { G, D } = X;
  const dbc = X.L.db().byName.get(name) || X.L.db().byName.get(name.split(' // ')[0]);
  if (!dbc) throw new Error('not in the database: ' + name);
  const out = { kinds: [], first: null, castTime: false, type: dbc.type_line || '', error: null };
  try {
    const s = X.duel(); [s.a, s.b].forEach(g => { X.putOn(g, 'Serra Angel'); X.putOn(g, 'Wurmcoil Engine'); X.lands(g, 3, 'Island'); X.lands(g, 3, 'Plains'); });
    const qs = X.seated(s.a, () => undefined, () => { X.cast(s.a, name, true); });
    out.kinds = [...new Set(qs.map(x => x.d.kind).filter(k => !['priority', 'pay', 'resolve'].includes(k)))];
    const f = qs.find(x => out.kinds.includes(x.d.kind)); if (f) out.first = { kind: f.d.kind, options: (f.q && f.q.options || []).length, cancel: !!(f.q && f.q.cancel) };
    // a cast-time pick: the question arrives while the card is still in hand (Cancel backs the cast out)
    const t = X.duel(); [t.a, t.b].forEach(g => { X.putOn(g, 'Serra Angel'); X.putOn(g, 'Wurmcoil Engine'); ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => X.lands(g, 2, b)); });
    const i = X.inst(t.a, name); t.a.hand.push(i); let inHand = null; D.seat(t.a);
    try { D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), q => { if (inHand === null && out.kinds.includes(q.kind)) { inHand = t.a.hand.includes(i); } return 'auto'; }); } catch (e) { /* none */ }
    out.castTime = inHand === true;
  } catch (e) { out.error = String(e && e.message || e).split('\n')[0]; }
  return out;
}

const q = JSON.stringify;
function block(name, pr) {
  const kind = pr.first ? pr.first.kind : null, id = 'S' + Math.abs([...name].reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 7)).toString(36);
  const rem = kind
    ? `  for (const s of [0, 1]) REMOTE.push(async () => {          // each seat answers with a DIFFERENT one of two legal choices (option index s)
    try {
      const r = await remote(() => mkRemote(C, s), gs => cast(gs[s], C), qq => (qq.kind === ${q(kind)} ? Math.min(s, Math.max(0, (qq.options || []).length - 1)) : 'auto'));
      const done = gs => ${id}.expect(gs[s], [gs[1 - s]], 'remote');
      const ok = r.same && !r.desync && !r.hang && done(r.devs[0].gs) && done(r.devs[1].gs) && r.log.includes(s + ':${kind}');
      check(\`\${C} [Remote s\${s}]: a question reaches seat \${s} (\${s}:${kind}), it picks option \${s}; both devices identical, no desync or hang\`, ok, r.log.join(' ') + ' ' + (r.desync || '') + (r.hang ? ' HANG' : ''));
    } catch (e) { check(\`\${C} [Remote s\${s}] (threw)\`, false, String(e.stack).split('\\n').slice(0, 3).join(' | ')); }
  });`
    : `  na(\`\${C} [Remote]\`, ${q('the probe found no question for this card (no seat is asked anything: state only). TODO confirm: a remote duel plays the same cast on both devices.')});
  REMOTE.push(async () => { const r = await remote(() => mkRemote(C, 0), gs => cast(gs[0], C), () => 'auto'); check(\`\${C} [Remote] n/a: no question, both devices play the same cast, no desync or hang\`, r.same && !r.desync && !r.hang, r.log.join(' ')); });`;
  const cancel = pr.castTime
    ? `  { const t = duel(); board(t.a, t.b); const i = X.inst(t.a, C); t.a.hand.push(i); D.seat(t.a); let asked = null;
    const r = D.resolveSync([t.a, t.b], t.a.pid || 0, gs => G.castCard(gs[0], i, false), qq => { if (qq.cancel && qq.kind === ${q(kind)} && asked === null) { asked = qq.kind; return 'cancel'; } return 'auto'; });
    check(\`\${C} [Duel seated] Cancel: the pick is made as the card is cast, Cancel on the ${kind} question backs the cast out (card back in hand, nothing resolved)\`, r === D.CANCEL && asked !== null && t.a.hand.includes(i) && !X.inGy(t.a, C), 'asked ' + asked + ' result ' + String(r)); }`
    : `  na(\`\${C} [Duel seated] Cancel\`, 'the probe saw no cast-time question for this card. TODO confirm: a target picked at resolution is a known issue, not an n/a (CLAUDE.md "Target timing").');`;
  return `
// ---- ${name}: probe kinds [${pr.kinds.join(', ') || 'none'}]${pr.first ? ', first ' + pr.first.kind + ' with ' + pr.first.options + ' options, cast-time ' + pr.castTime : ''}${pr.error ? ' (probe error: ' + pr.error + ')' : ''}; type ${pr.type}
{
  const C = ${q(name)}, ${id} = SPEC[C] = {
    // TODO: board(g, opp) adds what the card needs (default: the caster has Llanowar Elves, every opponent Serra Angel + Wurmcoil Engine = two legal targets)
    board: null,
    // TODO: what the card must have done, read from the caster's game g and the opponents' games os. mode = 'practice' | 'auto' | 'pod' | 'remote'
    expect: (g, os, mode) => TODO(C, 'what ' + C + ' leaves behind (mode ' + mode + ')'),
  };
  T(\`\${C} [Practice]\`, () => { const g = X.bare(3); lands(g, 6, 'Island'); lands(g, 2, 'Plains'); cast(g, C); check(\`\${C} [Practice]: cast with no opponent, no throw, and the result\`, ${id}.expect(g, [], 'practice')); });
  T(\`\${C} [goldfish]\`, () => {          // G.simulate: single player, six copies in a small deck
    const d2 = G.buildDeck([C, 'Island', 'Plains', 'Swamp', 'Mountain', 'Forest', 'Llanowar Elves', 'Memnite', 'Serra Angel'].map(n => Object.assign(X.find(n), { qty: n === C ? 6 : 8 })), []);
    let err = null, done = 0; try { for (let sd = 1; sd <= 4; sd++) { G.simulate(d2, Object.assign({}, O, { turns: 10 }), 700 + sd); done++; } } catch (e) { err = e; }
    check(\`\${C} [goldfish]: 4 seeded goldfish games with six copies in the deck finish, no throw or hang\`, !err && done === 4, err ? String(err.stack || err).slice(0, 200) : done);
  });
  T(\`\${C} [Duel auto a]\`, () => { const s = duel(); board(s.a, s.b, C); cast(s.a, C); check(\`\${C} [Duel auto a]: the first seat casts it against the autopilot, and the result\`, ${id}.expect(s.a, [s.b], 'auto')); });
  T(\`\${C} [Duel auto b]\`, () => { const s = duel(); board(s.b, s.a, C); cast(s.b, C); check(\`\${C} [Duel auto b]: the second seat casts it (the opponent's cards are the first seat's), and the result\`, ${id}.expect(s.b, [s.a], 'auto')); });
  T(\`\${C} [Duel seated]\`, () => {
    const mk = () => { const s = duel(); board(s.a, s.b, C); return s; };
    const p1 = mk(), p2 = mk(); cast(p1.a, C); const qs = X.seated(p2.a, undefined, () => cast(p2.a, C));
    check(\`\${C} [Duel seated] legal options: every question this card asks lists only legal options (\${qs.map(x => x.d.kind).join()})\`, legalQs(qs), qs.length + ' questions');
    check(\`\${C} [Duel seated] defaults: a person who takes every default plays exactly the autopilot's game\`, dumpEq([p1.a, p1.b], [p2.a, p2.b]));
${cancel}
  });
  T(\`\${C} [Pod]\`, () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); cast(gs[0], C); check(\`\${C} [Pod]: all three opponents (not only the nearest) are handled\`, ${id}.expect(gs[0], gs.slice(1), 'pod')); });
  T(\`\${C} [Pod with a person]\`, () => {
    const mk = () => { const gs = pod(); gs.forEach((x, i) => board(x, gs[(i + 1) % 4], C)); return gs; };
    const a = mk(), b = mk(); cast(a[0], C); const qs = X.seated(b[0], undefined, () => cast(b[0], C));
    check(\`\${C} [Pod with a person]: a person in the first seat taking every default plays the autopilot's pod game, only legal options (\${qs.map(x => x.d.kind).join()})\`, legalQs(qs) && dumpEq(a, b));
  });
${rem}
}
`;
}

const PRELUDE = task => `// ${task}: six-mode checks written by tools/new-card-test.js. One block per card; every check is labelled '<card> [mode]' (tools/matrix-check.js reads them).
// Modes: Practice | goldfish | Duel auto (a / b: both seats) | Duel seated (legal options, defaults = the autopilot, Cancel) | Pod (every opponent) + Pod with a person | Remote (s0 / s1: '<seat>:<kind>' in the per-device log).
// Fill in each card's SPEC.expect (and board if it needs one); until then its checks FAIL with TODO. Run: VERBOSE=1 node tools/matrix-check.js tests/engine/${task}.test.js
const X = require('./ct51-lib.js')([${LIST}]);
const { G, D, check, putOn, lands, T } = X;
const O = { turns: 20, onPlay: false, minLands: 2, maxLands: 5, freeMulligan: true, minHandSize: 5, oppLife: 40, prioritizeCommander: true };
X.find = n => { const c = X.L.db().byName.get(n) || X.L.db().byName.get(n.split(' // ')[0]); if (!c) throw new Error('not in the database: ' + n); return Object.assign({}, c, { qty: 1 }); };
const duel = X.duel, cast = (g, n) => X.cast(g, n, true), dumpEq = (a, b) => D.dump(Array.isArray(a) ? a : [a]) === D.dump(Array.isArray(b) ? b : [b]);
const na = (label, why) => console.log('N/A   ' + label + ': ' + why);
const TODO = (card, what) => { throw new Error('TODO: write SPEC[' + JSON.stringify(card) + '].expect: ' + what); };
const pod = () => { const gs = [X.bare(3), X.bare(4), X.bare(5), X.bare(6)]; G.linkPod(gs); gs.forEach((x, i) => { x.turn = 6 - i; x.opts = Object.assign({}, x.opts, { priority: true, abilityTargets: true }); x.activeTurn = i === 0; }); return gs; };
const legalQs = qs => qs.every(({ d, q }) => !q || (q.options || []).length > 0 || d.optional || q.none || d.multi || ['protect', 'may', 'counter'].includes(d.kind));
const SPEC = {};
// the caster g gets lands and an Elves; the opponent o two creatures (two legal targets); the card's SPEC.board adds more
const board = (g, o, card) => { ['Island', 'Plains', 'Swamp', 'Mountain', 'Forest'].forEach(b => lands(g, 2, b)); putOn(g, 'Llanowar Elves'); putOn(o, 'Serra Angel'); putOn(o, 'Wurmcoil Engine'); if (card && SPEC[card] && SPEC[card].board) SPEC[card].board(g, o); g.activeTurn = true; };
const mkRemote = (card, s) => { const a = G.newGame(X.deck, O, 61), b = G.newGame(X.deck, O, 62); [a, b].forEach(g => { g.turn = 6; g.hand = []; g.battlefield = []; g.graveyard = []; g.exile = []; g.library = g.library.slice(0, 40); }); G.linkMatch(a, b); const gs = [a, b]; board(gs[s], gs[1 - s], card); gs[s].hand.push(X.inst(gs[s], card)); gs[1 - s].activeTurn = false; return { gs }; };
const REMOTE = [];
// Remote (Play a friend): the decide() sheets of a seated seat reach its device; both devices end the same, and the per-device log names '<seat>:<kind>'
async function remote(build, run, answer, pids) {
  pids = pids || [0, 1]; const devs = [0, 1].map(() => build()); devs.forEach(d => d.gs.forEach(g => { if (pids.includes(g.pid)) D.seat(g); }));
  const wire = { 0: [], 1: [] }, waiting = { 0: null, 1: null }, log = [], out = { desync: null, hang: false };
  const give = (seat, a) => { if (waiting[seat]) { const w = waiting[seat]; waiting[seat] = null; w(a); } else wire[seat].push(a); };
  const take = seat => wire[seat].length ? Promise.resolve(wire[seat].shift()) : new Promise(r => { waiting[seat] = r; });
  const one = k => D.resolveSeats(devs[k].gs, pids, gs => run(gs), async qq => {
    if (k === 0) log.push(qq.seat + ':' + qq.kind);
    if (qq.seat === k) { const pick = answer(qq); give(qq.seat, { sig: qq.sig, pick }); return pick; }
    const a = await take(qq.seat); if (a.sig !== qq.sig) { out.desync = out.desync || qq.kind; return 'auto'; } return a.pick;
  });
  let tm; const timer = new Promise(r => { tm = setTimeout(() => { out.hang = true; r('hang'); }, 4000); });
  await Promise.race([Promise.all([one(0), one(1)]), timer]); clearTimeout(tm);
  return Object.assign(out, { log, devs, same: !out.hang && D.dump(devs[0].gs) === D.dump(devs[1].gs) });
}
${MARK}
(async () => { for (const f of REMOTE) await f(); X.done(); })();
`;

// ---- main
const task = val('--task') || 'new-card', appendTo = val('--append');
const blocks = cards.map(c => { const pr = probe(c); console.error(c + ': probe kinds [' + pr.kinds.join(', ') + ']' + (pr.first ? ', first ' + pr.first.kind + ' (' + pr.first.options + ' options)' : ', no question') + ', cast-time ' + pr.castTime + (pr.error ? ', PROBE ERROR ' + pr.error : '')); return block(c, pr); });
let outText, outFile;
if (appendTo) {
  outFile = path.resolve(appendTo); let t = fs.readFileSync(outFile, 'utf8');
  if (!t.includes(MARK) || !/\.\/ct51-lib\.js'\)\(\[/.test(t)) { console.error(outFile + ' was not written by this tool (no insert marker)'); process.exit(2); }
  const have = cards.filter(c => t.includes('const C = ' + q(c))); if (have.length) { console.error('already in the file: ' + have.join(', ')); process.exit(2); }
  t = t.replace(/(require\('\.\/ct51-lib\.js'\)\(\[)([^\]]*)(\]\))/, (m, a, b, c) => a + (b.trim() ? b.replace(/\s+$/, '') + ', ' : '') + cards.map(q).join(', ') + c);
  outText = t.replace(MARK, blocks.join('') + MARK);
} else {
  outFile = path.resolve(val('--out') || path.join(ROOT, 'tests', 'engine', task + '.test.js'));
  outText = PRELUDE(task).replace(LIST, cards.map(q).join(', ')).replace(MARK, blocks.join('') + MARK);
  if (fs.existsSync(outFile) && !args.includes('--force') && !args.includes('--stdout')) { console.error(outFile + ' exists: use --append, --out or --force'); process.exit(2); }
}
if (args.includes('--stdout')) process.stdout.write(outText);
else { fs.writeFileSync(outFile, outText); console.error('wrote ' + outFile + ' (' + cards.length + ' card' + (cards.length > 1 ? 's' : '') + '): fill in SPEC[...].expect, then VERBOSE=1 node tools/matrix-check.js ' + path.relative(process.cwd(), outFile)); }
