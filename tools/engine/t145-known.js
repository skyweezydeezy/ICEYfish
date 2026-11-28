// T-145: writes tests/fixtures/t145-known-partial.txt: the partial lines of cards in the built-in decks right now
const L=require('./lib.js'),G=L.engine(),fs=require('fs'),path=require('path');
const d=path.join(__dirname,'../../goldfish/static/decks'),out=new Set();
for(const f of fs.readdirSync(d))for(const l of fs.readFileSync(path.join(d,f),'utf8').split('\n')){const m=l.match(/^\d+x?\s+(.+?)(?:\s+\(\w+\).*)?$/);if(!m)continue;const c=L.db().byName.get(m[1].trim())||L.db().byName.get(m[1].trim().split(' // ')[0]);if(!c)continue;const a=G.analyze(Object.assign({qty:1},c),['W','U','B','R','G']);const x=a.a||a;for(const r of x.coverage||[])if(r.status==='partial')out.add(c.name+': '+r.text.slice(0,60));}
fs.writeFileSync(path.join(__dirname,'../../tests/fixtures/t145-known-partial.txt'),[...out].sort().join('\n')+'\n');console.log(out.size);
