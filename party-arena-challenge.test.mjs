import assert from 'node:assert/strict';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,F=C.festival;
// Every tactic drives ordinary stick and button events. None of these
// scripts sets positions, points or cooldowns. Match the two sides to a
// tactic, alternating seats for individual games. Rotate input order so
// one team never receives every simultaneous first touch.
const nearest=(p,list,cost=item=>F.len(p,item))=>list.reduce((best,item)=>!best||cost(item)<cost(best)?item:best,null);
const tile=(i,dx,dz)=>({x:(i%3-1)*dx,z:(Math.floor(i/3)-1)*dz});
function act(w,i,kind,seed){
 const p=w.b[i],q=w.play,t=w.t,b=w.b[w.lead],g=w.g;
 const pro=kind==='P',cpu=kind==='B',mash=kind==='M';
 const tap=(fire=true)=>C.drive(w,i,g===38?C.putt.vector(t,t):[0,0],fire?'skill':null);
 const run=(target,fire=false,scale=1)=>target&&C.drive(w,i,[(target.x-p.x)*scale,(target.z-p.z)*scale],fire?'skill':null);
 if(kind==='I')return;
 if(cpu){
  const [x,z,fire]=F.games[g].bot(w,p,i)||[0,0,false];
  return C.drive(w,i,[x,z],fire?'skill':null);
 }
 if(mash)return tap();
 if(g===30){
  if(q.result)return tap(false);
  const f=nearest(p,q.flowers),d=F.len(p,f);
  if(!pro)return d>q.radius||F.games[30].target(w,i)?tap():tap(false);
  if(d>q.radius&&!p.wait||q.end-t<=.55&&F.games[30].target(w,i))return tap();
  return run(f,false,1.5)
 }
 if(g===31){
  if(q.result)return tap(false);
  const dest=nearest(p,q.types.flatMap((k,j)=>k===q.cue?[tile(j,3.4,2.6)]:[]));
  return run(dest,q.end-t<=(pro?.39:.8)&&F.len(dest,p)<1.65,pro?1.3:.76)
 }
 if(g===32){
  const dest=nearest(p,q.cakes.filter(c=>c.up<=t),c=>F.len(p,c)*(pro&&c.gold?.46:1));
  return run(dest,dest&&F.len(dest,p)<1.13,pro?1.4:.85)
 }
 if(g===33){
  const d=q.duck,dest=tile(d.to,3.52,2.54);
  if(!pro)return tap(F.len(dest,p)>1.51||t>=d.land-.47);
  return run(dest,F.len(dest,p)<=(t>=d.land-.10?1.51:.44)&&t>=d.land-.47,1.4)
 }
 if(g===34){
  const ball=nearest(p,q.balls,c=>F.len(p,c)*(c.gold?.65:1)+Math.max(0,c.ready-t)*5);
  if(!pro)return tap();
  return tap(F.len(p,ball)>p.reach||ball.ready>t||t-ball.contact>.2)
 }
 if(g===35){
  if(p===b){
   const dest=nearest(p,w.b.filter(v=>v!==p));
   return run(dest,q.stage==='chase'&&t-q.begin>(pro?.35:1),1.25);
  }
  if(pro)return run({x:q.num%2?4.2:-4.2,z:p.z},false);
  return tap(false)
 }
 if(g===36){
  if(q.stage!=='go')return tap(false);
  if(p===b){
   if(!pro)return tap(!q.dodged);
   const lane=5.4*(F.rand(q.num*17+seed)-.5);
   return run({x:p.x+q.dir,z:lane},!q.dodged&&w.b.some(v=>v!==b&&F.len(p,v)<1.95))
  }
  const x=pro||q.dir*(b.x-p.line)>0?b.x+q.dir*(pro?1:.1):p.line;
  return run({x,z:b.z},F.len(p,b)<q.range+(pro?.65:.05)&&t>=q.immune-.15)
 }
 if(g===38){
  if(kind==='N')return tap(C.putt.newShot(q,i,t).value>0);
  C.drive(w,i,C.putt.vector(t,t));
  const x=q.cups[q.gold].x;
  return C.putt.strike(w,i,pro?C.putt.goldSpot(x,t).x:x)
 }
 if(g===39){
  const incoming=q.balls.filter(v=>v.side===p.team&&v.start<=t);
  if(!incoming.length)return tap(false);
  if(!pro)return tap();
  const focus=F.games[39].hint(w,i);
  const landing=q.balls[p.landing];
  if(focus.startsWith('Keep running')&&landing?.end===p.deadline)return run(landing);
  return tap(focus.startsWith('Run'))
 }
}
// M taps blindly every 250ms. N acts on the nearest cue every 450ms.
// P checks every 150ms and aims for bonuses. B uses the practice bot.
// I is untouched. C aims at the center of each gold cup, ignoring motion.
const interval={M:5,N:9,P:3,B:1,I:40,C:3};
function play(g,n,seed,mode){
 let r=seed;
 Math.random=()=>((r=r*16807%2147483647)-1)/2147483646;
 const s={people:Array.from({length:n},(_,char)=>({name:'Pal '+char,char})),input:{}};
 C.lobby(s,10000);assert(C.intro(s,g,10000));C.update(s,s.until);
 const w=s.world,q=w.play;
 const seat=i=>w.b[i].team??i%2,jump=[];
 const offsets=w.b.map((_,i)=>Math.floor(F.rand(seed+i)*17));
 for(let tick=0;tick<F.games[g].seconds*20;tick++){
  for(let j=0;j<n;j++){
   const i=(tick+j)%n,kind=mode[seat(i)];
   if(g===35&&i!==w.lead&&(kind==='N'||kind==='P')){
    // Schedule reactions to the actual warning once per wave, with
    // 350–600ms response for N and 200–350ms response for P.
    if(jump[i]===tick)C.drive(w,i,[w.b[i].mx,w.b[i].mz],'skill');
    if((!jump[i]||jump[i]<tick-30)&&F.games[g].hint(w,i)==='Jump now!'){
     const reaction=F.rand(seed+i+q.num);
     jump[i]=tick+Math.floor(kind==='N'?7+reaction*6:4+reaction*4)
    }
   }
   if((tick+offsets[i])%interval[kind]===0)act(w,i,kind,seed)
  }
  C.tick(s,w.at+50)
 }
 C.update(s,s.until);
 assert.equal(s.phase,'done');
 if(F.games[g].kind==='solo')return [0,1].map(k=>{
  const side=w.b.slice(0,n).filter((p,i)=>seat(i)===k);
  return side.reduce((a,p)=>a+p.score,0)/side.length
 });
 return q.scores
}

const extended=process.argv.includes('--survey'),trials=extended?6:2;
let matches=0;
function average(g,n,mode){
 const total=[0,0];
 for(let k=0;k<trials;k++){
  const points=play(g,n,200+k*173,mode);matches++;
  for(const [j,p] of points.entries()){
   assert.ok(Number.isFinite(p)&&p>=0);
   total[j]+=p
  }
 }
 return total.map(p=>p/trials)
}
const original=Math.random;
try{
 for(const g of [30,31,32,33,34,35,36,38,39]){
  const {title,kind}=F.games[g];
  const sum={NN:[0,0],PN:[0,0],NP:[0,0]};
  for(const n of [2,4,7,12]){
   const row=[];
   for(const mode of extended?['NN','PN','NP','PP','MM','BB']:Object.keys(sum)){
    const pair=average(g,n,mode);
    if(mode==='NN')assert(pair.every(x=>x>0),title+' blocked a side at '+n+' seats');
    if(sum[mode])pair.forEach((x,i)=>sum[mode][i]+=x);
    row.push(mode+' '+pair.map(x=>x.toFixed(1)).join('/'))
   }
   if(extended)console.log(title,n,row.join('  '))
  }
  // A first-time tactic must have a way to score from either role.
  const [a,b]=sum.NN;
  if(kind==='boss')assert(Math.min(a,b)>.23*(a+b),title+' dominated by one role');
  if(kind==='solo'){
   const skilled=sum.PN[0]+sum.NP[1],fresh=sum.PN[1]+sum.NP[0];
   assert(skilled>fresh,title+' needs room for skill');
   assert(fresh>.30*skilled,title+' too hard to get started')
  }
  if(g===33)assert(sum.PN[1]+sum.NP[0]>18,'Tap-only duck chases should still win catches');
  // Early celebrations and late waves must not pay out for inactivity.
  const idle=play(g,4,761,'II');matches++;
  assert.deepEqual(idle,[0,0],title+' idle scoring')
 }
 // Check that a neutral kick rally breaks up, both sides get to score,
 // and that a whole room cannot lock the same automatic putt bonus.
 const shots=average(34,4,'MM');
 assert(shots.every(x=>x>1),'Stuck beachball at midcourt');
 const [gold,center]=average(38,4,'PC');
 assert(center>25&&center<gold&&gold===75,'Sliding bonus should reward tracking');
 // A 2-v-1 court is a different challenge from an even pair of teams.
 // Compare matched controls for a beginner and practiced room. Require
 // real wins on both sides so an all-tie or all-zero court cannot pass.
 const runs=extended?100:32;
 function compare(g,n,mode){
  const wins=[0,0];
  for(let i=0;i<runs;i++){
   const [left,right]=play(g,n,311+97*i,mode);matches++;
   if(left!==right)wins[Number(right>left)]++
  }
  if(extended)console.log(F.games[g].title,n,mode,'wins',wins,'ties',runs-wins[0]-wins[1]);
  return wins
 }
 for(const g of [32,33,34,39])for(const policy of ['NN','PP']){
  const wins=compare(g,3,policy);
  assert.ok(wins.every(n=>n>=runs*.18),F.games[g].title+' 2v1 '+policy+': '+wins)
 }
 // Every comparison is mirrored to control for opening service.
 for(const mode of ['PM','MP']){
  const wins=compare(39,2,mode);
  assert.ok(wins[mode.indexOf('P')]>wins[mode.indexOf('M')],'Dash spam dominates steering '+mode+': '+wins)
 }
 // A stationary room and a steered room must each have a contest.
 // In particular, a protected straight run cannot sweep large fields.
 for(const [n,policy] of [[2,'PP'],[4,'PP'],[7,'PP'],[12,'MM']]){
  const wins=compare(36,n,policy);
  assert.ok(wins.every(v=>v>=runs*.15),'Crown Dash '+n+' seats '+policy+' wins '+wins)
 }
 const dance=compare(31,2,'PP');
 assert.ok(dance[0]+dance[1]>=runs*.6,'Disco Stampede frequent ties '+dance)
 console.log(matches+' scripted arena matches passed at 2, 3, 4, 7 and 12 seats.')
}finally{Math.random=original}
