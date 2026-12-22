// Generated puzzles and server-side validators; never served as a browser asset.
export const advancedModes={
 rule:{name:'Rule Breaker',tag:'SPOT THE IMPOSTOR',description:'Five symbol grids. Find the one tile that breaks the shared shape, color, count, or direction rule.',seconds:35},
 code:{name:'Codebreaker',tag:'ONE CODE · SIX GUESSES',description:'Crack a four-symbol code in six guesses. Green symbols stay in their correct slots; yellow symbols belong elsewhere. Repeats are allowed. Fewer guesses earn more.',seconds:180,rounds:1},
 clash:{name:'Color Clash',tag:'45 SECONDS · TRUST THE INK',description:'Tap the ink color, not the word. Build a streak in a 45-second sprint. Wrong answers lose points and break your streak.',seconds:45,rounds:1},
 rotate:{name:'Mental Rotation',tag:'TURN IT IN YOUR MIND',description:'Match five unfamiliar shapes to their rotated twins. Reflections and altered shapes are impostors.',seconds:40},
 twentyfour:{name:'Make 24',tag:'FOUR NUMBERS · ONE TARGET',description:'Use each number exactly once with +, −, ×, ÷ and parentheses to make 24. Five puzzles, all checked for a solution.',seconds:90},
 path:{name:'Pathfinder',tag:'PLAN. UNLOCK. ESCAPE.',description:'Five fog-covered mazes with loops, forks and dead ends. Explore to reveal corridors, detour for the key, then cross the one-way gate. Shorter routes earn more.',seconds:120}
};
function advRng(seed){let a=2166136261;for(const c of seed)a=Math.imul(a^c.charCodeAt(0),16777619);return()=>{a+=0x6D2B79F5;let t=Math.imul(a^a>>>15,a|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};}
function advShuffle(xs,r){xs=[...xs];for(let i=xs.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[xs[i],xs[j]]=[xs[j],xs[i]];}return xs;}
export function normalizedShape(cells){const minX=Math.min(...cells.map(p=>p[0])),minY=Math.min(...cells.map(p=>p[1]));return cells.map(([x,y])=>[x-minX,y-minY]).sort((a,b)=>a[1]-b[1]||a[0]-b[0]);}
function turn(cells,n){for(let i=0;i<n;i++)cells=cells.map(([x,y])=>[-y,x]);return normalizedShape(cells);}
export function shapeKey(cells){return [0,1,2,3].map(n=>JSON.stringify(turn(cells,n))).sort()[0];}
export function solve24(nums,wholeSteps=false){
 const search=items=>{if(items.length===1)return Math.abs(items[0].v-24)<1e-8?items[0].e:null;for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++){const a=items[i],b=items[j],rest=items.filter((_,k)=>k!==i&&k!==j),candidates=[[a.v+b.v,`(${a.e}+${b.e})`],[a.v-b.v,`(${a.e}-${b.e})`],[b.v-a.v,`(${b.e}-${a.e})`],[a.v*b.v,`(${a.e}*${b.e})`],...(Math.abs(b.v)>1e-10?[[a.v/b.v,`(${a.e}/${b.e})`]]:[]),...(Math.abs(a.v)>1e-10?[[b.v/a.v,`(${b.e}/${a.e})`]]:[])];for(const [v,e] of candidates){if(wholeSteps&&(!Number.isInteger(v)||v<0))continue;const result=search([...rest,{v,e}]);if(result)return result;}}return null;};return search(nums.map(v=>({v,e:String(v)})));
}
export function evaluate24(expression,nums){
 if(typeof expression!=='string'||expression.length>100||!/^[\d\s+*/()\-]+$/.test(expression))return false;const tokens=expression.match(/\d+|[+*/()\-]/g)||[],used=tokens.filter(t=>/^\d+$/.test(t)).map(Number).sort((a,b)=>a-b);if(JSON.stringify(used)!==JSON.stringify([...nums].sort((a,b)=>a-b)))return false;let i=0;
 function atom(){const t=tokens[i++];if(t==='('){const v=sum();if(tokens[i++]!==')')throw Error();return v;}if(!/^\d+$/.test(t||''))throw Error();return Number(t);}
 function product(){let v=atom();while(tokens[i]==='*'||tokens[i]==='/'){const op=tokens[i++],b=atom();if(op==='/'&&Math.abs(b)<1e-10)throw Error();v=op==='*'?v*b:v/b;}return v;}
 function sum(){let v=product();while(tokens[i]==='+'||tokens[i]==='-'){const op=tokens[i++],b=product();v=op==='+'?v+b:v-b;}return v;}
 try{const result=sum();return i===tokens.length&&Number.isFinite(result)&&Math.abs(result-24)<1e-8;}catch{return false;}
}
export function mazeRoute(q){const queue=[[q.start,false,[]]],seen=new Set();while(queue.length){const [cell,key,path]=queue.shift();const have=key||cell===q.key,id=cell+':'+have;if(seen.has(id))continue;seen.add(id);if(cell===q.exit&&have)return path;for(const next of q.edges[cell]){if(q.gate.includes(cell)&&q.gate.includes(next)&&(cell!==q.gate[0]||!have))continue;queue.push([next,have,[...path,next]]);}}return null;}
export function validRoute(q,path){if(!Array.isArray(path)||path.length>q.limit)return false;let at=q.start,key=false;for(const next of path){key=key||at===q.key;if(!Number.isInteger(next)||!q.edges[at]?.includes(next))return false;if(q.gate.includes(at)&&q.gate.includes(next)&&(at!==q.gate[0]||!key))return false;at=next;}return at===q.exit&&(key||at===q.key);}
export function advancedPuzzle(seed,mode,index){
 const r=advRng(seed+'/'+mode+'/'+index),int=(a,b)=>a+Math.floor(r()*(b-a+1)),q={kind:mode,seconds:advancedModes[mode].seconds};
 if(mode==='rule'){
 const property=advShuffle(['shape','color','count','rotation','count'],advRng(seed+'/rule-order'))[index%5],constant=property==='count'?int(1,4):int(0,3),answer=int(0,8),tiles=Array.from({length:9},()=>({shape:0,color:0,count:1,rotation:0}));
 for(const attr of ['shape','color','count','rotation']){const values=advShuffle(Array.from({length:9},(_,i)=>i%4+(attr==='count'?1:0)),r);tiles.forEach((tile,i)=>tile[attr]=values[i]);}
 for(const tile of tiles){tile[property]=constant;if(property==='rotation')tile.shape=3;}
 tiles[answer][property]=property==='count'?(constant%4)+1:(constant+int(1,3))%4;
 return {...q,tiles,answer,explanation:`Tile ${answer+1} breaks the shared ${property==='rotation'?'direction':property} rule.`};
 }
 if(mode==='code'){let number;if(/^\d{4}-\d{2}-\d{2}$/.test(seed))number=(Math.floor(Date.parse(seed+'T12:00:00Z')/86400000)*35+419)%1296;else number=int(0,1295);const answer=Array.from({length:4},()=>{const n=number%6;number=Math.floor(number/6);return n;});return {...q,answer,guesses:[],explanation:'Code: '+answer.map(n=>n+1).join(' ')};}
 if(mode==='clash'){const schedule=Array.from({length:250},()=>{const ink=int(0,3);return {ink,word:r()<.25?ink:(ink+int(1,3))%4};});return {...q,schedule,cursor:0,correct:0,mistakes:0,streak:0,bank:0,answer:null,explanation:'Choose the ink color, not the written word.'};}
 if(mode==='rotate'){let cells,key,mirror;for(let attempt=0;attempt<100;attempt++){cells=[[0,0]];while(cells.length<6+index){const [x,y]=cells[int(0,cells.length-1)],d=[[1,0],[-1,0],[0,1],[0,-1]][int(0,3)],p=[x+d[0],y+d[1]];if(!cells.some(c=>c[0]===p[0]&&c[1]===p[1]))cells.push(p);}cells=normalizedShape(cells);key=shapeKey(cells);mirror=normalizedShape(cells.map(([x,y])=>[-x,y]));if(shapeKey(mirror)!==key)break;}
 const correct=turn(cells,int(1,3)),options=[correct],keys=new Set([key]);
 const add=candidate=>{const k=shapeKey(candidate);if(keys.has(k))return;keys.add(k);options.push(turn(candidate,int(0,3)));};add(mirror);
 while(options.length<4){const candidate=[[0,0]];while(candidate.length<cells.length){const [x,y]=candidate[int(0,candidate.length-1)],[dx,dy]=[[1,0],[-1,0],[0,1],[0,-1]][int(0,3)],p=[x+dx,y+dy];if(!candidate.some(c=>c[0]===p[0]&&c[1]===p[1]))candidate.push(p);}add(candidate);}
 const shuffled=advShuffle(options,r);return {...q,cells,options:shuffled,answer:shuffled.indexOf(correct),explanation:`Shape ${shuffled.indexOf(correct)+1} is the rotated twin. Every block and connection matches; reflections do not count.`};}
 if(mode==='twentyfour'){let nums,answer;for(let attempt=0;attempt<500;attempt++){nums=Array.from({length:4},()=>int(1,index<2?9:13));answer=solve24(nums,index<3);if(answer)break;}if(!answer){nums=[2,3,4,6];answer='((6+4-2)*3)';}return {...q,nums,wholeSteps:index<3,answer,explanation:answer.replaceAll('*','×').replaceAll('/','÷')+' = 24'};}
 if(mode==='path'){
 const size=index<2?6:7,split=Math.floor(size/2),edges=Array.from({length:size*size},()=>[]),side=n=>n%size<split;
 const neighbors=a=>{const x=a%size,y=Math.floor(a/size);return [[x-1,y],[x+1,y],[x,y-1],[x,y+1]].filter(([x,y])=>x>=0&&y>=0&&x<size&&y<size).map(([x,y])=>y*size+x).filter(n=>side(n)===side(a));};
 const link=(a,b)=>{edges[a].push(b);edges[b].push(a);};
 // Two independently branching regions, connected only by the locked gate.
 for(const root of [0,split]){const seen=new Set([root]),stack=[root];while(stack.length){const a=stack.at(-1),next=advShuffle(neighbors(a).filter(n=>!seen.has(n)),r)[0];if(next===undefined){stack.pop();continue;}link(a,next);seen.add(next);stack.push(next);}}
 // Open several alternate routes without removing every dead end.
 for(const left of [true,false]){const walls=[];for(let a=0;a<edges.length;a++)if(side(a)===left)for(const b of neighbors(a))if(b>a&&!edges[a].includes(b))walls.push([a,b]);for(const [a,b] of advShuffle(walls,r).slice(0,2+Math.floor(index/2)))link(a,b);}
 const row=int(1,size-2),gate=[row*size+split-1,row*size+split];link(...gate);
 const start=(size-1)*size,exit=size-1;
 const distances=from=>{const d=Array(size*size).fill(Infinity),queue=[from];d[from]=0;for(const a of queue)for(const b of edges[a])if(d[b]===Infinity){d[b]=d[a]+1;queue.push(b);}return d;};
 const fromStart=distances(start),fromGate=distances(gate[0]);
 const candidates=advShuffle(Array.from({length:size*size},(_,i)=>i).filter(n=>side(n)&&n!==start&&n!==gate[0]),r);
 const key=candidates.reduce((best,n)=>fromStart[n]+fromGate[n]>fromStart[best]+fromGate[best]?n:best,candidates[0]);
 const raw={...q,seconds:index<2?150:120,size,edges,start,exit,key,gate,fog:true};const route=mazeRoute(raw);
 raw.answer=route;raw.optimal=route.length;raw.limit=Math.min(96,route.length+size*4);raw.explanation=`Shortest route: ${route.length} moves. Explore the forks, collect the key, then cross the one-way gate.`;return raw;
 }
}
export function advancedJudge(q,answer,elapsed){const expired=elapsed>=q.seconds*1000;let correct=false;if(['rule','rotate'].includes(q.kind))correct=answer===q.answer;if(q.kind==='twentyfour')correct=evaluate24(answer,q.nums);if(q.kind==='path')correct=validRoute(q,answer);return {correct:correct&&!expired,expired,points:!correct||expired?0:q.kind==='path'?Math.round(500+500*q.optimal/answer.length):Math.round(500+500*(1-elapsed/(q.seconds*1000))),explanation:q.explanation};}
export function codeFeedback(secret,guess){
 const marks=guess.map((n,i)=>n===secret[i]?'exact':'absent'),remaining=Array(6).fill(0);
 secret.forEach((n,i)=>{if(marks[i]!=='exact')remaining[n]++;});
 guess.forEach((n,i)=>{if(marks[i]!=='exact'&&remaining[n]>0){marks[i]='misplaced';remaining[n]--;}});
 return {exact:marks.filter(m=>m==='exact').length,misplaced:marks.filter(m=>m==='misplaced').length,marks};
}
