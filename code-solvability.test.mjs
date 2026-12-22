import {codeFeedback} from './worker/brain-advanced.mjs';
const secrets=Array.from({length:1296},(_,n)=>Array.from({length:4},()=>{const x=n%6;n=Math.floor(n/6);return x}));
const feedback=(a,b)=>codeFeedback(a,b).marks.map(x=>x==='exact'?'2':x==='misplaced'?'1':'0').join('');
let maximum=0,total=0,counts={};
function visit(candidates,depth,first=false){if(candidates.length===1){maximum=Math.max(maximum,depth);total+=depth;counts[depth]=(counts[depth]||0)+1;return;}let guess=first?[0,0,1,1]:null,best=Infinity;
if(!guess)for(const g of candidates){const buckets=new Map();for(const secret of candidates){const f=feedback(secret,g);buckets.set(f,(buckets.get(f)||0)+1);}const cost=[...buckets.values()].reduce((n,x)=>n+x*x,0);if(cost<best){best=cost;guess=g;}}
const buckets=new Map();for(const secret of candidates){const f=feedback(secret,guess);if(f==='2222'){maximum=Math.max(maximum,depth);total+=depth;counts[depth]=(counts[depth]||0)+1;}else{if(!buckets.has(f))buckets.set(f,[]);buckets.get(f).push(secret);}}
for(const c of buckets.values())visit(c,depth+1);
}
visit(secrets,1,true);console.log(JSON.stringify({secrets:1296,maximum,average:total/1296,counts}));
if(maximum>6||Object.values(counts).reduce((a,b)=>a+b,0)!==1296)throw Error('A code exceeds the six-guess deduction budget');
