// Review of PR #291 (Codex): the lookFilter 'bottom' ordering question is only for cards that say "in any order" (Duskwatch Recruiter);
// Horn of the Mark and Vivien Reid say "in a random order", so a person must not be offered an order for them.
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..', '..');
const G = require(process.env.SIM || path.join(ROOT, 'goldfish', 'static', 'sim.js'));
const DS = path.join(ROOT, 'goldfish', 'static', 'data', 'sets');
let pass = 0, fail = 0; const check = (n, ok, d) => { (ok ? pass++ : fail++); console.log((ok ? 'PASS' : 'FAIL') + '  ' + n + (d !== undefined ? '   [' + d + ']' : '')); };
const find = n => { for (const f of fs.readdirSync(DS)) { if (f === 'index.json') continue; const c = JSON.parse(fs.readFileSync(path.join(DS, f), 'utf8')).cards.find(x => x.name === n && !x.ref); if (c) return c; } };
const lookFx = n => { const a = G.analyze(find(n), ['G', 'W']); const out = []; const walk = o => { if (!o || typeof o !== 'object') return; if (o.type === 'lookFilter') out.push(o); for (const k of Object.keys(o)) walk(o[k]); }; walk([a.triggers, a.activated, a.loyalty, a.spellFx]); return out; };
const dw = lookFx('Duskwatch Recruiter // Krallenhorde Howler'), horn = lookFx('Horn of the Mark');
check('Duskwatch Recruiter says "in any order": the person may order the rest', dw.length === 1 && dw[0].anyOrder === true, JSON.stringify(dw));
check('Horn of the Mark says "in a random order": no ordering offered', horn.length >= 1 && horn.every(f => !f.anyOrder), JSON.stringify(horn));
console.log(`\n${pass} passed, ${fail} failed`); if (fail) process.exit(1);
