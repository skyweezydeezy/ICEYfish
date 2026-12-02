const fs=require('fs');const B=JSON.parse(fs.readFileSync(process.argv[2]+'/bits.json','utf8'));
const W=Float64Array.from(B.W),N=B.NSEG,WORDS=Math.ceil(N/32);
const bits=B.bits.map(s=>new Uint32Array(Buffer.from(s,'base64').buffer.slice(0)));
const files=B.files;const idx=Object.fromEntries(files.map((f,i)=>[f,i]));
const wsum=A=>{let t=0;for(let g=0;g<N;g++)if((A[g>>>5]>>>(g&31))&1)t+=W[g];return t};
const or=(list)=>{const U=new Uint32Array(WORDS);for(const i of list){const b=bits[i];for(let k=0;k<WORDS;k++)U[k]|=b[k];}return U};
const all=or(files.map((_,i)=>i));const ALL=wsum(all);
const groups={'rules-batch':/^rules-batch\d/,'teach-ct':/^teach-ct/,'t145':/^t145-/,'t143/t144':/^t14[34]-/,'review':/^review\d/,'eng-':/^eng-/,'nl-':/^nl-/,'wk-':/^wk-/,'full-support':/^full-support-/,'t139':/^t139-/,'t100':/^t100-/,'priority-stage':/^priority-stage/,'teach-cmdr':/^teach-cmdr/,'timing-':/^timing-/,'tune*':/^tune/,'compare*':/^compare/,'frodo-smoke13':/^(spare-foods|scry|sorin|liliana|confidant-shehulk|grist-lands-jennifer|boromir|graveyard|life|food|tutors|tokens|ring)\.test/,'deck fixtures':/^(spellslinger|loyalty-program|second-breakfast|policy|builtin-decks)\./};
console.log('group,files,group_union_chars,unique_to_group_chars (lost if the whole group were deleted)');
for(const [g,re] of Object.entries(groups)){const inG=files.map((f,i)=>re.test(f)?i:-1).filter(i=>i>=0);const out=files.map((f,i)=>re.test(f)?-1:i).filter(i=>i>=0);
 const U=or(inG),R=or(out);let uniq=0;for(let g2=0;g2<N;g2++){const a=(U[g2>>>5]>>>(g2&31))&1,b=(R[g2>>>5]>>>(g2&31))&1;if(a&&!b)uniq+=W[g2];}
 console.log([g,inG.length,wsum(U),uniq].join(','));}
// greedy set cover weighted by seconds
const secs=JSON.parse(fs.readFileSync(process.argv[3],'utf8'));
const cov=new Uint32Array(WORDS);let chosen=[],t=0;const left=new Set(files.map((_,i)=>i));
const gain=i=>{let s=0;const b=bits[i];for(let k=0;k<WORDS;k++){let x=b[k]&~cov[k];while(x){const lb=x&-x;const bit=31-Math.clz32(lb);s+=W[k*32+bit]||0;x^=lb;}}return s};
while(true){let best=-1,bv=0;for(const i of left){const gn=gain(i);if(gn<=0)continue;const v=gn/Math.max(0.5,secs[files[i]]||1);if(v>bv){bv=v;best=i}}if(best<0)break;const b=bits[best];for(let k=0;k<WORDS;k++)cov[k]|=b[k];left.delete(best);chosen.push(files[best]);t+=secs[files[best]]||1;}
console.log('greedy cover: files',chosen.length,'of',files.length,'local seconds',t,'chars',wsum(cov),'of',ALL);
fs.writeFileSync(process.argv[2]+'/greedy.txt',chosen.join('\n'));
