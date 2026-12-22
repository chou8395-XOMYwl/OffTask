import assert from 'node:assert/strict';
import './worker/party-api.mjs';
// Compare repeatable input policies, not people. These are regression
// checks for score floors and dominant strategies, not a measure of fun.
// Level 0 changes direction and taps without looking. Level 1 follows
// visible targets with noisy steer corrections every 340–580 ms. Level
// 2 reacts every 180–300 ms and times actions against the visible cue.
const C=globalThis.PartyCore,games=[0,1,3,4,5,6,7,8,10,13];
const dist=(p,q)=>Math.hypot(q.x-p.x,q.z-p.z);
const closest=(p,qs)=>qs.reduce((q,a)=>!q||dist(p,a)<dist(p,q)?a:q,null);
function direct(p,q,noise=0){
 if(!q||dist(p,q)<.17)return [0,0];
 const a=Math.atan2(q.z-p.z,q.x-p.x)+noise;
 return [Math.cos(a),Math.sin(a)]
}
function controls(w,i,level){
 const p=w.b[i],lead=w.lead===i,rivals=w.b.filter(q=>q!==p),a=w.items;
 const skilled=level===2,noise=(Math.random()-.5)*(skilled?.24:.85);
 let goal=null,tap=false;
 if(!level){
  const a=Math.random()*Math.PI*2;
  return [w.g===13?[0,0]:[Math.cos(a),Math.sin(a)],Math.random()<.7]
 }
 switch(w.g){
 case 0:
  goal=closest(p,a.filter(q=>!(q.readyAt>w.t)));
  tap=skilled?goal&&dist(p,goal)>1.7:Math.random()<.4;break;
 case 3:
  goal=closest(p,a.filter(q=>!(q.readyAt>w.t)));
  tap=skilled?Math.cos(Math.atan2(p.z,p.x)-w.sweep-.33)>.93:Math.random()<.3;break;
 case 4:
  if(lead){
   goal=closest(p,rivals.filter(q=>q.bag&&!q.guard));
   tap=goal&&(skilled||Math.random()<.7);
   goal??={x:0,z:0}
  }else{
   goal=closest(p,a.filter(q=>q.kind===(p.bag?'bell':'bag')));
   tap=dist(p,w.b[w.lead])<(skilled?1.95:2.2)&&(skilled||Math.random()<.65)
  }break;
 case 5: goal=a[p.table];tap=skilled?dist(p,goal)>2:Math.random()<.5;break;
 case 6: goal=closest(p,a);tap=skilled?rivals.some(q=>!(q.brace>w.t)&&dist(p,q)<1.82):Math.random()<.52;break;
 case 7: goal=a[0];tap=w.flash-w.t<(skilled?.5:1.2);break;
 case 8:{
  const c=w.claw,claw=w.b[w.lead],elapsed=w.t*1000-c.end+C.clawTiming.drop;
  if(lead){
   goal=closest(p,rivals);
   tap=c.phase==='aim'&&C.clawTarget(w,true)>=0;
   if(!skilled&&(c.follow||tap))goal=null
  }else {
   tap=c.phase==='drop'&&elapsed>=(skilled?175:280)&&dist(p,claw)<c.radius+.12;
   if(skilled&&dist(p,claw)<2.3)goal={x:p.x*2-claw.x,z:p.z*2-claw.z}
  }break
 }
 case 10: goal=closest(p,a.filter(q=>q.kind==='sock'));tap=skilled?C.vacuumWarning(w,p):Math.random()<.34;break;
 case 13: tap=w.t<.1||C.boostZone(w,p)||p.lateUntil>=w.at;break;
 }
 return [direct(p,goal,noise),tap]
}
function play(game,n,seed,level){
 let random=1703+seed*173;
 const save=Math.random;
 Math.random=()=>((random=random*16807%2147483647)-1)/2147483646;
 try{
  const s={people:Array.from({length:n},(_,char)=>({char,name:'P'+char})),input:{}};
  C.lobby(s,100000);C.intro(s,game,100000);C.update(s,s.until);
  const w=s.world;
  const levels=Array.from({length:n},(_,i)=>level(i,w?.lead));
  if(game===1){
   for(let j=1;j<=5;j++){
    levels.forEach((k,i)=>{
     const p=s.start[i],a=Math.random()*Math.PI*2;
     const goal=k===2&&j>=3?C.bubbleDuck(j,s.start):closest(p,s.start.filter(q=>q!==p));
     C.input(s,i,k?direct(p,goal,k===2?0:(Math.random()-.5)*.6):[Math.cos(a),Math.sin(a)])
    });
    C.advance(s,s.until);C.advance(s,s.until)
   }
  }else{
   const next=levels.map(()=>0);
   while(w.at<s.until&&w.claw?.phase!=='done'){
    for(let i=0;i<n;i++)if(next[i]<=w.t){
     const [stick,tap]=controls(w,i,levels[i]);
     C.drive(w,i,stick,tap?'skill':null);
     next[i]=w.t+(levels[i]===2?.18:.34)+Math.random()*(levels[i]===2?.12:.24)
    }
    C.tick(s,w.at+50)
   }
   s.start=w.b
  }
  C.awardSurvival(s);
  return s.start.slice(0,n).map((p,i)=>({score:p.score,lead:i===w?.lead}))
 }finally{Math.random=save}
}
// By default sample one small and one full party. Run
// OFFTASK_BALANCE_FULL=1 node party-classic-challenge.test.mjs
// to add duels, more seeds, and both directions of the skill mismatch.
const full=process.env.OFFTASK_BALANCE_FULL==='1';
const mean=a=>a.reduce((s,t)=>s+t,0)/a.length;
let played=0;
for(const g of games){
 const oneVsAll=g===4||g===8;
 const groups=full?(oneVsAll?[2,4,8,12]:[2,4,12]):[4,12];
 const overall=[[],[],[]];
 for(const n of groups){
  const name=C.games[g]+' / '+n;
  if(oneVsAll){
   // Count toy points once. Every toy sees the same shared team score.
   // The hotel uses the sum of all deliveries against the manager's tags.
   for(const [boss,team] of full?[[1,1],[2,2],[2,1],[1,2]]:[[1,1]]){
    const shares=[],wins=[];
    for(let seed=1;seed<=(full?12:8);seed++){
     const results=play(g,n,seed,(i,l)=>i===l?boss:team);played++;
     const a=results.find(p=>p.lead).score;
     const crew=results.filter(p=>!p.lead);
     const b=g===8?crew[0].score:crew.reduce((s,p)=>s+p.score,0);
     if(g===8)assert.equal(a+b,5);
     shares.push(a/(a+b));wins.push(a===b?.5:Number(a>b))
    }
    const share=mean(shares);
    if(full)console.log(name,'boss/crew levels',boss,team,'boss share',share.toFixed(2),'win rate',mean(wins).toFixed(2));
    if(boss===team){
     assert.ok(share>.34&&share<.66,name+' one role scores too little');
     assert.ok(wins.some(v=>v>0)&&wins.some(v=>v<1),name+' one role sweeps every party')
    }
   }
   continue
  }
  const scores=[[],[],[]];
  for(let seed=1;seed<=(full?12:3);seed++)for(const level of [0,1,2]){
   // Change only the test player's strategy. Rotate that seat between
   // rounds and keep the same opening board for each comparison.
   const result=play(g,n,seed,i=>i===seed%n?level:1);played++;
   const value=result[seed%n].score;
   assert.ok(Number.isFinite(value)&&value>=0,name+' invalid score');
   scores[level].push(value);overall[level].push(value)
  }
  if(full)console.log(name,'careless / beginner / practiced',...scores.map(a=>mean(a).toFixed(1)));
  assert.ok(mean(scores[1])>0,name+' first-timer never scores')
 }
 if(!oneVsAll){
  const [random,first,skilled]=overall.map(mean);
  assert.ok(first>random,C.games[g]+' random input beats the basic strategy');
  assert.ok(skilled>random,C.games[g]+' random input beats the practiced strategy')
 }
}
console.log('Played',played,'seeded classic rounds. Compared first-time and practiced play with careless controls and checked both sides of the hotel and claw.');
