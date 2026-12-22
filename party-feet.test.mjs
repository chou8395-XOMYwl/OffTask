import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
import './public/party-five.js';
const C=globalThis.PartyCore,F=C.festival,G=F.games[41];
const room=n=>({people:Array.from({length:n},(_,i)=>({name:'Play '+i,char:i})),input:{}});
const fresh=n=>{const s=room(n);C.world(s,41,1000);return s};
const move=(w,id,side=G.prompt(w,id),beat=G.inputKey(w,id))=>F.button(w,id,{vector:[side,0],beat});
const tick=(s,ms)=>C.tick(s,s.world.at+ms);
// All pairs see the same sequence at the same distance. Keep both feet
// in play, including a gentle opening and more doubles in each later heat.
{
 const seen=[new Set(),new Set(),new Set()];
 for(let seed=1;seed<=48;seed++){
  const s=fresh(4),w=s.world;
  w.seed=seed*73;F.start(s,w);
  const saved=JSON.parse(JSON.stringify(s));
  for(const [h,stamp] of [0,9000,19000].entries()){
   for(const run of [s,saved])C.tick(run,w.born+stamp);
   const row=w.play.pattern;
   assert.deepEqual(row,saved.world.play.pattern);
   assert.equal(row.length,7+2*h);assert.equal(Math.abs(row.reduce((a,b)=>a+b)),1);
   if(!h)assert.deepEqual(row.slice(0,3),[-1,1,-1]);
   const repeats=row.filter((v,i)=>v===row[i-1]).length;
   assert([[1],[2,3],[4,5]][h].includes(repeats));
   assert(!row.some((v,i)=>v===row[i-1]&&v===row[i-2]));
   seen[h].add(row.join(''));
   for(let i=0;i<4;i++){
    assert.equal(G.prompt(w,i),row[0]);
    assert.equal(G.preview(w,i),row[1])
   }
  }
 }
 assert(seen[0].size>=3&&seen[1].size>=8&&seen[2].size>=8)
}
// Keep the same opening two heats, add a full second to the closing
// race and leave a full second to see the finish before the podium.
{
 const s=room(4);
 C.lobby(s,1000);assert(C.intro(s,41,1000));C.update(s,s.until);
 const w=s.world;
 assert.equal(s.until-w.born,31000);
 for(const [h,end] of [8000,18000,30000].entries()){
  C.tick(s,w.born+end-50);
  assert.equal(w.play.heat,h);
  assert.equal(G.banner(w),'Heat '+(h+1)+'/3 · 1s');
  assert(move(w,0));assert(move(w,1));
  tick(s,50);
  assert(w.play.result);
  assert.equal(w.play.pairs[0].steps,1);
  assert.equal(G.prompt(w,2),0)
 }
 assert.equal(G.banner(w),'Finish!');
 C.update(s,s.until);assert.equal(s.phase,'done')
}
// A missed foot never eats the partner's good tap. Reordered packets
// and a stale answer from a previous heat cannot trigger a second stride.
{
 const s=fresh(4),w=s.world,[p,q]=w.b;
 assert.equal(G.prompt(w,0),-1);assert.equal(G.partner(w,0),1);
 assert.equal(G.prompt(w,-1),0);
 assert(!move(w,0,0));assert(!p.started);
 assert(move(w,0));assert.equal(p.tap,-1);assert.equal(G.prompt(w,0),0);
 assert(move(w,1,1));assert.equal(G.prompt(w,1),0);
 tick(s,400);assert.equal(q.score,0);assert.equal(G.prompt(w,1),0);
 tick(s,50);assert.equal(G.prompt(w,1),-1);
 move(w,1);tick(s,50);
 assert.deepEqual(w.b.map(p=>p.score),[1,1,0,0]);
 assert.equal(p.pair,q.pair);assert.equal(q.tap,null);
 tick(s,250);assert.equal(G.prompt(w,0),1);
 assert(!move(w,0,-1,0));assert.equal(p.tap,null);
 tick(s,8250);assert.equal(w.play.round,2);assert.equal(G.prompt(w,0),w.play.pattern[0]);
 assert(!move(w,0,-1,0));assert.equal(p.tap,null);
}
// Two matching taps start a hop. The same taps farther apart cause
// a splash with a brief recovery, then both can immediately continue.
{
 const s=fresh(4),w=s.world;
 for(let k=0;k<3;k++){for(let i=0;i<4;i++)move(w,i);tick(s,650)}
 move(w,2);move(w,0);move(w,1);tick(s,600);move(w,3);tick(s,50);
 const [d,e]=w.play.pairs;
 assert(d.leap&&!d.slip);assert(e.slip&&!e.leap);
 assert.equal(G.prompt(w,0),w.play.pattern[4]);assert.equal(G.prompt(w,3),0);
 assert.equal(e.score,4);assert(w.b[3].hit>0);
 tick(s,650);assert.equal(G.prompt(w,3),w.play.pattern[4])
}
// Photo finish and first-place bonus. Seat order never breaks a tie.
for(const delay of [150,200]){
 const s=fresh(4),w=s.world;
 for(let k=0;k<6;k++){for(let i=3;i>=0;i--)move(w,i);tick(s,750)}
 move(w,3);move(w,2);tick(s,delay);move(w,1);move(w,0);tick(s,50);
 assert.deepEqual(w.b.map(p=>p.score),delay===150?[9,9,9,9]:[7,7,9,9]);
 assert(w.b.every((_,i)=>!G.prompt(w,i)));
 tick(s,3500-delay-50);
 assert(w.play.result);assert(!move(w,0,-1));
 tick(s,1000);assert(!w.play.result);assert.equal(G.prompt(w,0),w.play.pattern[0])
}
// A late, departed or idle partner can never strand a teammate.
// A returning player takes over again on their first correct tap.
{
 const s=fresh(4),w=s.world;
 move(w,0);move(w,2);s.people[3].left=true;
 tick(s,500);assert.equal(w.b[0].score,0);assert.equal(w.b[2].score,1);
 tick(s,400);assert.equal(G.partner(w,0),-1);assert.equal(G.partner(w,2),-1);
 assert.deepEqual(w.b.map(p=>p.score),[1,0,1,0]);
 tick(s,450);move(w,1);move(w,0);tick(s,200);
 assert.equal(G.partner(w,0),1);assert.deepEqual(w.b.map(p=>p.score),[2,2,1,0])
}
// Every group size: real room intro, shared progress visible on the TV,
// one or no helper, both clients score together, no survivor lockout.
for(let n=1;n<=12;n++){
 const s=room(n);
 C.lobby(s,5000);assert(C.intro(s,41,5000));
 const intro=C.snapshot(s,0,true,5001);
 assert(G.lesson(intro).label.startsWith('With '));
 if(n===2)assert.equal(G.lesson(intro).label,'With Play 1');
 C.update(s,s.until);const w=s.world;
 const all=w.play.pairs.flatMap(d=>d.seats).filter(i=>i>=0).sort((a,b)=>a-b);
 assert.deepEqual(all,w.b.map((_,i)=>i));assert.equal(w.b.filter((_,i)=>G.partner(w,i)<0).length,w.b.length%2);
 const idle=structuredClone(s);C.update(idle,idle.until);
 assert.equal(idle.start[0].score,0);assert(!idle.start[0].started);
 const actions=Array(n).fill(0);
 while(w.at<s.until){
  for(let i=0;i<n;i++)if(G.prompt(w,i)){
   assert(move(w,i));actions[i]++
  }
  tick(s,50);
  for(const p of w.b){
   assert([p.x,p.z,p.stageScale,p.stageY,p.stageRoll,p.stagePitch].every(Number.isFinite));
   assert(Math.abs(p.x)<4.65&&Math.abs(p.z)<3.4&&!p.out)
  }
  if(w.t%1===0)for(const me of [-1,0,n-1]){
   const view=C.snapshot(s,me,false,w.at);
   assert(G.banner(view.world));assert(G.hint(view.world,me));
   assert.equal(G.prompt(view.world,me),G.prompt(w,me))
  }
 }
 assert.equal(w.play.round,3);
 assert(w.play.result);assert(actions.every(x=>x>=24));
 C.update(s,s.until);assert.equal(s.phase,'done');
 for(let i=0;i<n;i++){
  const mate=G.partner(w,i),row=s.start[i];
  assert(row.started);assert(row.score>=24&&row.score<=33);
  if(mate>=0)assert.equal(row.score,s.start[mate].score)
 }
}
// The helper should neither win by default nor burden the odd player.
// Compare equal reaction distributions with an occasional missed cue.
{
 let seed=15;
 const random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
 let paired=0,assisted=0;
 for(const lag of [350,500,650])for(let trial=0;trial<60;trial++){
  const s=fresh(3),w=s.world,taps=[0,0,0];
  w.seed=197*trial+lag;F.start(s,w);
  const order=w.play.pairs.flatMap(d=>d.seats).filter(i=>i>=0);
  while(w.t<G.seconds){
   for(const i of order){
    const side=G.prompt(w,i);
    if(!side){taps[i]=0;continue}
    if(!taps[i])taps[i]=w.at+lag+(random()-.5)*235;
    if(w.at>=taps[i])move(w,i,random()<.045?-side:side)
   }
   tick(s,50)
  }
  const [a,b]=w.play.pairs;
  if(a.score>b.score)paired++;
  if(a.score<b.score)assisted++
 }
 assert(paired>50&&assisted>50&&Math.abs(paired-assisted)<36,'Pair wins '+paired+', assisted wins '+assisted)
}
// Run the phone controls and TV overlay against real snapshots. Read the
// direction of each drawn arrow from its tip and first corner. Two lanes
// may run at different speeds, but the preview must become the next cue.
{
 const THREE=createRequire(import.meta.url)('./public/party-three.js');
 const arrows=[],noop=()=>{};
 let tip;
 const ctx=new Proxy({
  createRadialGradient:()=>({addColorStop:noop}),
  moveTo(x){tip=x},lineTo(x){if(tip!=null){arrows.push(Math.sign(tip-x));tip=null}}
 },{get:(o,k)=>o[k]??noop});
 const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
 sandbox.window=sandbox;
 runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
 const root=new THREE.Group(),frame=G.art(root,sandbox.PartyArt.arenaTools);
 const project=(x,z)=>[180+33*x,190+28*z,33];
 const s=room(12);
 C.lobby(s,1000);assert(C.intro(s,41,1000));C.update(s,s.until);
 const w=s.world,d=w.play.pairs[0],[first,second]=d.seats;
 const keys=[0,1].map(()=>({classList:{toggle(key,on){this[key]=on}}})),mate={};
 const skills={classList:{toggle:noop,add:noop,remove:noop},querySelector:()=>mate,querySelectorAll:()=>keys};
 const phone=()=>C.snapshot(s,first,false,w.at);
 const control=PartyFive.create({skills,state:phone,blocked:()=>false,chime:noop,
  tap:packet=>assert(F.button(w,first,packet))});
 control.mount(phone());
 for(const [h,stamp] of [0,9000,19000].entries()){
  C.tick(s,w.born+stamp);
  const row=w.play.pattern;
  for(const [j,side] of row.entries()){
   const handset=phone(),tv=C.snapshot(s,-1,false,w.at);
   control.frame(handset.world,handset);
   assert.equal(G.prompt(handset.world,first),side);
   assert.equal(G.preview(handset.world,second),row[j+1]??0);
   assert(keys[side>0?1:0].classList.asked&&!keys[side>0?0:1].classList.asked);
   assert(mate.textContent.startsWith(side<0?'Now Left':'Now Right'));
   if(row[j+1])assert(mate.textContent.includes(row[j+1]<0?'Next Left':'Next Right'));
   else assert(!mate.textContent.includes('Next'));
   for(const view of [handset,tv]){
    frame(view.world,w.t,view.me);root.updateMatrixWorld(true);
    root.traverseVisible(o=>assert(o.matrixWorld.elements.every(Number.isFinite)));
    G.fallback(ctx,view.world,project,view.me);
    arrows.length=0;
    G.hud(view.world,view.me,{ctx,project});
    assert.deepEqual(arrows,w.play.pairs.flatMap(lane=>row.slice(lane.steps,lane.steps+2)))
   }
   const old=G.inputKey(w,first);
   keys[side>0?1:0].onpointerdown({button:0,preventDefault:noop});
   assert.equal(w.b[first].tap,side);assert(move(w,second));
   tick(s,250);
   assert.equal(d.steps,j+1);
   assert.equal(w.b[first].stageY>w.b[second].stageY,side<0);
   assert(!move(w,first,side,old));
   tick(s,400)
  }
  assert(d.done&&d.won);assert.equal(G.preview(w,first),0);
  assert.equal(w.play.heat,h)
 }
 control.reset()
}
console.log('Two Left Feet passed varied cues, shared previews, mobile input, 3D steps, TV arrows, 1–12 seats, pair timing, stale cues and helpers.');

// Both partner inputs are available on a shared snapshot. Wrong
// directions and late steps use separate indicators.
{
 const s=fresh(4),w=s.world;
 assert(move(w,0,-1));assert(move(w,1,1));
 assert.equal(w.b[0].footfall.error,false);assert.equal(w.b[1].footfall.error,true);
 tick(s,600);assert(move(w,1,-1));tick(s,50);
 assert.equal(w.b[1].footfall.error,false);assert.equal(w.b[1].footfall.late,true);
 assert.equal(w.b[0].footfall.dir,-1)
}
