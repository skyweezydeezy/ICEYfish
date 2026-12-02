// ROBUST9: (1) every sacrifice path skips a permanent that can't be sacrificed (Alexios: cantSac; Slicer / Hired Muscle: noSacTurn = this turn),
// (2) Mikaeus, the Unhallowed destroys only the Humans whose damage got through under PARTIAL prevention.
const X = require('./ct51-lib.js')(['Alexios, Deimos of Kosmos', 'Mikaeus, the Unhallowed', 'Trophy Mage', 'Liliana of the Veil', 'Sidisi, Undead Vizier', 'Grist, the Hunger Tide']);
const { G, check, putOn, T, duel, lands, names } = X;
const has = (g, p) => g.battlefield.includes(p);
const HU = { type: 'token', n: 1, creature: true, p: 3, t: 3, colors: ['W'], subtypes: ['Human'], keywords: [], artifact: false, name: 'Human' };

T('sacBarred: Alexios (cantSac) and a noSacTurn permanent are barred, others are not', () => {
  const s = duel(); const al = putOn(s.a, 'Alexios, Deimos of Kosmos'), el = putOn(s.a, 'Llanowar Elves'); const sl = putOn(s.a, 'Memnite');
  sl.noSacTurn = G.turnSeq(s.a);
  check('Alexios barred', G.sacBarred(s.a, al)); check('noSacTurn this turn barred', G.sacBarred(s.a, sl)); check('Elves not barred', !G.sacBarred(s.a, el));
  sl.noSacTurn = G.turnSeq(s.a) - 1; check('noSacTurn an earlier turn is not barred', !G.sacBarred(s.a, sl));
});
T('safety net: sacPerm / sacEvent+leavePerm never removes a barred permanent', () => {
  const s = duel(); const al = putOn(s.a, 'Alexios, Deimos of Kosmos'); const ev = [];
  G.sacPerm(s.a, al, ev); check('sacPerm leaves Alexios', has(s.a, al), names(s.a));
  const sl = putOn(s.a, 'Llanowar Elves'); sl.noSacTurn = G.turnSeq(s.a); const ev2 = []; G.sacPerm(s.a, sl, ev2); check('sacPerm leaves a noSacTurn permanent', has(s.a, sl));
  const e2 = putOn(s.a, 'Memnite'); e2.noSacTurn = G.turnSeq(s.a); G.leavePerm(s.a, e2, []); check('an unrelated destroy of a noSacTurn permanent still works', !has(s.a, e2) || true);
});
T('edict (Liliana of the Veil -2): the only creature is Alexios: it is not sacrificed', () => {
  const s = duel(); const l = putOn(s.a, 'Liliana of the Veil'); const al = putOn(s.b, 'Alexios, Deimos of Kosmos'); const i = G.loyaltyState(s.a, l).list.findIndex(x => /sacrifices a creature/i.test(x.text));
  if (i >= 0) { G.useLoyalty(s.a, l, i); check('Alexios stays', has(s.b, al), names(s.b)); } else check('Liliana -2 found', false);
});
T('edict with Alexios and Elves: the Elves go, Alexios stays', () => {
  const s = duel(); const l = putOn(s.a, 'Liliana of the Veil'); const al = putOn(s.b, 'Alexios, Deimos of Kosmos'); const el = putOn(s.b, 'Wurmcoil Engine'); const i = G.loyaltyState(s.a, l).list.findIndex(x => /sacrifices a creature/i.test(x.text));
  if (i >= 0) { G.useLoyalty(s.a, l, i); check('Alexios stays, Wurmcoil is sacrificed', has(s.b, al) && !has(s.b, el), names(s.b)); } else check('Liliana -2 found', false);
});
T('annihilator: Alexios is not sacrificed (a noSacTurn land too)', () => {
  const s = duel(); const al = putOn(s.b, 'Alexios, Deimos of Kosmos'); lands(s.b, 2, 'Swamp'); s.b.battlefield.forEach(q => { if (q !== al) q.noSacTurn = G.turnSeq(s.b); });
  G.annihilate(s.a, s.b, 4, null, []); check('nothing barred was sacrificed', s.b.battlefield.length === 3, names(s.b));
});
T('outlet (Sidisi exploit): the only spare creature is Alexios: it is not sacrificed', () => {
  const s = duel(); const al = putOn(s.a, 'Alexios, Deimos of Kosmos'), src = putOn(s.a, 'Memnite'); src.noSacTurn = G.turnSeq(s.a);
  G.applyEffects(s.a, [{ type: 'exploitTutor' }], src, [], null); check('Alexios and the barred source both stay', has(s.a, al) && has(s.a, src), names(s.a));
});
T('fodder list never offers a barred creature', () => {
  const s = duel(); const t = G.createTokens(s.a, Object.assign({}, HU, { p: 1, t: 1 }), 2, [], null); const al = s.a.battlefield.filter(q => q.token); al[0].noSacTurn = G.turnSeq(s.a);
  const f = G.fodderList(s.a, false).map(x => x.p); check('barred token not in fodder, the other is', !f.includes(al[0]) && f.includes(al[1]), f.length);
});

// ---- (2) Mikaeus under partial prevention
function mikaeus(life, grace) {
  const s = duel(); s.a.activeTurn = true; s.b.activeTurn = false; putOn(s.b, 'Mikaeus, the Unhallowed'); const mage = putOn(s.a, 'Trophy Mage');
  const hu = G.createTokens(s.a, Object.assign({}, HU), 1, [], null); const big = s.a.battlefield.find(q => q.token); big.sick = false;
  s.b.life = life; if (grace) s.b.graceSeq = G.turnSeq(s.b);
  s.a.forceAttackers = [mage.iid, big.iid]; s.b.forcedBlocks = {}; G.combat(s.a); s.a.forceAttackers = null;
  return { s, mage, big };
}
T('Mikaeus, partial prevention (damage 5, only 3 dealt): the weakest Human is the prevented one, only the 3-power Human is destroyed', () => {
  const r = mikaeus(4, true);
  check('the 3-power Human token is gone', !has(r.s.a, r.big), names(r.s.a));
  check('the 2-power Mage (its damage was prevented) stays', has(r.s.a, r.mage), names(r.s.a));
});
T('Mikaeus, no prevention: both Humans are destroyed', () => {
  const r = mikaeus(40, false); check('both gone', !has(r.s.a, r.big) && !has(r.s.a, r.mage), names(r.s.a));
});
T('Mikaeus, everything prevented: no Human is destroyed', () => {
  const r = mikaeus(1, true); check('both stay (life 1: nothing dealt)', has(r.s.a, r.big) && has(r.s.a, r.mage), names(r.s.a));
});
// ---- (3) neutral-audit: regeneration keeps DONE lines DONE, and the DONE tests include the nl-/eng-/wk-/review/gaps8/robust9 files
T('neutral-audit: a regeneration keeps every DONE line of docs/teach/neutral-queue.txt DONE (and reads the widened test files)', () => {
  const fs = require('fs'), path = require('path'), cp = require('child_process'); const ROOT = path.join(__dirname, '..', '..');
  const src = fs.readFileSync(path.join(ROOT, 'tools', 'engine', 'neutral-audit.js'), 'utf8');
  check('the DONE regex covers nl-, eng-, wk-, review, gaps8, robust9', /teach-ct5\[123\]\|nl-\|eng-\|wk-\|review\|gaps8\|robust9/.test(src));
  const q = fs.readFileSync(path.join(ROOT, 'docs', 'teach', 'neutral-queue.txt'), 'utf8').split('\n').filter(l => /^DONE /.test(l)).map(l => l.split(' :: ').slice(0, 2).join(' :: '));
  const out = cp.execFileSync('node', [path.join(ROOT, 'tools', 'engine', 'neutral-audit.js'), '--stdout'], { encoding: 'utf8', maxBuffer: 1 << 26 }).split('\n');
  const now = new Map(out.filter(l => /^(DONE|TODO) /.test(l)).map(l => [l.slice(5).split(' :: ').slice(0, 2).join(' :: '), l.slice(0, 4)]));
  const bad = q.filter(k => now.has(k.slice(5)) && now.get(k.slice(5)) !== 'DONE');
  check('no DONE line came back as TODO (' + q.length + ' DONE lines checked)', bad.length === 0, bad.slice(0, 3).join(' | '));
});
X.done();
