import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {DatabaseSync} from 'node:sqlite';
import {partyApi} from './worker/party-api.mjs';
import './public/party-motion.js';
import './public/party-guide.js';

const C=globalThis.PartyCore,F=C.festival;
const fresh=n=>({people:Array.from({length:n},(_,char)=>({char,name:'Guest '+char})),input:{}});
const init=(g,n)=>{
 const s=fresh(n);
 if(g===61)s.sides=s.people.map((p,i)=>i%2);
 C.world(s,g,12000);return s
};
const at=(s,t)=>C.tick(s,s.world.born+Math.round(1000*t));
const tap=(w,i,x=0,z=0)=>C.drive(w,i,[x,z],'skill');
const clone=x=>JSON.parse(JSON.stringify(x));
const old=Math.random;
let seed=15244;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;

// Scripted room journeys. Reconnect in the middle of an active cue.
// Exercising the spectator and player views must never alter the room.
for(const mode of ['remote','couch'])for(const g of [60,61])for(const n of [1,2,3,4,7,12]){
 const s=fresh(n);s.partyMode=mode;s.practice=n===1;
 C.lobby(s,5000);assert(C.intro(s,g,5000));
 const game=F.games[g];
 assert.equal(game.title,g===60?'Firefly Feast':'Boiler Buddies');
 for(const i of [-1,0,n-1]){
  const intro=C.snapshot(s,i,false,5000);
  assert(C.lesson(intro).goal.length>4)
 }
 C.update(s,s.until);
 assert.equal(s.phase,'action');
 assert.equal(s.until-s.since,game.seconds*1000);
 if(n===1)assert(s.people.some(p=>p.bot));
 const w=s.world;
 if(g===61)assert(s.sides.includes(0)&&s.sides.includes(1));
 for(let j=0;j<15;j++){
  for(let i=0;i<n;i++){
   const p=w.b[i],v=game.bot(w,p,i);
   C.drive(w,i,v.slice(0,2),v[2]?'skill':null,undefined,v[3])
  }
  C.update(s,w.at+100)
 }
 const saved=clone(s);
 for(const i of [-1,0,n-1]){
  const snap=C.snapshot(s,i,false,w.at);
  assert.equal(snap.world.seed,undefined);
  assert.deepEqual(snap.world.play,w.play);
  assert(game.hint(snap.world,i));
  assert(game.banner(snap.world));
  const motion=C.motion();motion.accept(snap,0,160,false);
  if(i>=0)motion.input(20,[1,0],1,'skill');
  for(let t=0;t<580;t+=40)assert(motion.frame(t).every(p=>Number.isFinite(p.x+p.z)));
  assert.deepEqual(clone(s),saved)
 }
 for(const r of [s,saved]){
  C.update(r,r.until+500);
  assert.equal(r.phase,'done');
  assert(r.start.every(p=>Number.isFinite(p.score)&&p.score>=0))
 }
 assert.deepEqual(clone(s.start),saved.start)
}
console.log('Lanterns and boilers passed practice, timed play, Remote, TV, local forecast, reconnect and results.');


for(const n of [1,4,12]){
 const s=init(60,n),w=s.world; at(s,17);
 assert(w.b.every(p=>!p.started&&!p.score&&!p.swarm))
}
{
 const s=init(60,2),w=s.world,[p,q]=w.b;
 w.play.flies.forEach(b=>b.up=10);
 Object.assign(p,{x:-1,z:0,swarm:2});
 Object.assign(q,{x:0,z:0,swarm:4,started:true});
 tap(w,0,1);at(s,.1);assert.equal(p.swarm,4);assert.equal(q.swarm,2);
 assert.equal(p.score,0);assert(q.ward>w.t);
 Object.assign(p,{x:-4,z:-1.96,boost:0});at(s,.15);
 assert.equal(p.score,4);assert.equal(p.swarm,0);
}
for(const n of [2,3,4,12]){
 const s=init(61,n),w=s.world;
 for(let k=0;k<6;k++){at(s,k*.15+.1);w.b.forEach((p,i)=>C.drive(w,i,[-1,0],'skill',undefined,0))}
 assert(w.b.every(p=>p.steam===6));
 at(s,1.1);w.b.forEach((p,i)=>C.drive(w,i,[1,0],'skill',undefined,1));
 assert.deepEqual(w.play.scores,[6,6]);assert(w.b.every(p=>!p.steam));
}
{
 const s=init(60,2),w=s.world,[p,q]=w.b;
 for(const b of w.play.flies.slice(1))b.up=10;
 Object.assign(p,{x:3.13,z:-.44}); Object.assign(q,{x:3.53,z:-.44});
 for(const i of [0,1])C.drive(w,i,[.20,0]);
 at(s,.05);assert.equal(p.swarm,1);assert.equal(q.swarm,0);
 assert(w.play.flies[0].up>w.t)
}
{
 const s=init(61,4),w=s.world;
 s.people[2].left=true;
 for(let k=0;k<6;k++){at(s,k*.15+.1);tap(w,0,-1)}
 at(s,1.05); C.drive(w,0,[1,0],'skill',undefined,1);
 assert.deepEqual(w.play.scores,[6,0]); assert.equal(w.b[2].score,0)
}
// Verify nonzero CPU scores at every count and stable results when
// rendering or a network poll skips multiple boosts.
for(const g of [60,61])for(let n=1;n<=12;n++){
 const s=init(g,n),w=s.world;
 s.people.forEach(p=>p.bot=true);
 const resumed=clone(s);
 at(s,F.games[g].seconds);
 for(let j=1;j<=10;j++)at(resumed,j*F.games[g].seconds/10);
 assert.deepEqual(clone(w.b),clone(resumed.world.b));
 assert.deepEqual(clone(w.play),clone(resumed.world.play));
 assert(w.b.every(p=>p.score>0&&Number.isFinite(p.x+p.z)));
 assert(w.b.every(p=>Math.abs(p.x)<4.66&&Math.abs(p.z)<3.41));
 if(g===61)assert(w.play.boilers[0].bursts>=12);
 else assert(w.b.every(p=>p.score>=p.delivers&&p.score<=5*p.delivers))
}
Math.random=old;
console.log('Both games completed on the same room clock with 1–12 bot seats.');

// Draw the actual three-dimensional models, canvas fallback and HUD
// from the same snapshots. Catch invalid transforms and drawing writes.
const THREE=createRequire(import.meta.url)('./public/party-three.js'),noop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??((...args)=>{
 for(const n of args)if(typeof n==='number')assert(Number.isFinite(n),String(k))
})});
const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
let count=0;
for(const g of [60,61]){
 const game=F.games[g],root=new THREE.Group(),render=game.art(root,sandbox.PartyArt.arenaTools);
 for(const n of [1,4,12]){
  const s=init(g,n),w=s.world;
  s.people.forEach(v=>v.bot=true);
  for(const t of [0,.45,.75,1.15,2.5,3.7,4.85,5.35,6.05,8,16.3,22.8,24.1,28.75,30]){
   at(s,t);
   for(const i of [-1,n-1]){
    const project=(x,z,y=0)=>[300+x*50,250+z*42-y*31,50];
    const snap=clone(w),before=JSON.stringify(snap);
    render(snap,t,i);root.updateMatrixWorld(true);
    root.traverseVisible(o=>{
     assert(o.matrixWorld.elements.every(Number.isFinite));
     if(o.isInstancedMesh)assert(o.instanceMatrix.array.every(Number.isFinite))
    });
    game.fallback(ctx,snap,project,i);
    game.hud(snap,i,{ctx,project,people:s.people});
    assert.equal(JSON.stringify(snap),before);count++
   }
  }
 }
}
console.log('Checked '+count+' rendered frames in 3D and canvas with TV and player overlays.');

// Practice uses a throwaway copy. A host-started real round must
// clear every warm-up catch, pump, score and latched control.
for(const g of [60,61])for(const mode of ['couch','remote'])for(const n of [2,4,12]){
 const s=fresh(n);s.partyMode=mode;
 C.lobby(s,5000);assert(C.intro(s,g,5000));
 const live=clone(s.world.play);
 assert(C.groupPractice(s,5500));C.update(s,s.until);
 const game=F.games[g],w=s.world;
 for(let j=0;j<105;j++){
  for(const [i,p] of w.b.entries()){
   const [x,z,press,key]=game.bot(w,p,i);
   C.drive(w,i,[x,z],press?'skill':null,undefined,key)
  }
  at(s,(j+1)*.05)
 }
 assert(w.b.some(p=>p.score>0));
 assert(C.finishPractice(s,w.at,true));
 C.update(s,s.until);
 assert.deepEqual(clone(s.world.play),live);
 assert(s.world.b.every(p=>!p.started&&!p.score&&!p.wait&&!p.boost));
 // A whole room of stationary users earns no podium points.
 s.series={round:1,rounds:1,used:[g]};
 C.update(s,s.until);
 assert(s.people.every(v=>!v.earned));
 assert(s.start.every(p=>!p.score))
}
console.log('Group practice kept all warm-up points and controls out of scored TV and Remote rounds.');


// Two valid strokes that arrive on the same room tick both count. A
// second tap below 65 ms cannot move the cutoff, even after a blast.
{
 const s=init(61,2),w=s.world,p=w.b[0];
 at(s,.25);
 const press=(ms,k=0)=>C.drive(w,0,[k?1:-1,0],'skill',ms,k);
 press(20);press(84);assert.equal(p.steam,1);
 press(85);press(150);assert.equal(p.steam,3);
 press(210,1);assert.equal(p.steam,0);
 at(s,.36);press(254);assert.equal(p.steam,0);
 press(255);assert.equal(p.steam,1);
 press(270,1);assert.equal(p.shots,2);
 assert.equal(w.play.boilers[p.team].distance,2.1)
}

// Persist every request through the worker. One pump reaches the room
// after its blast, a teammate's blast, and the next charge. The spectator
// sees both launches once. Retrying the old packets changes nothing.
{
 const db=new DatabaseSync(':memory:');
 db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
 const env={DB:{prepare(sql){
  const q=db.prepare(sql);
  return {bind(...args){return {first:()=>q.get(...args),run:()=>q.run(...args)}}}
 }}};
 const clock=Date.now;let now=1800000000000;
 Date.now=()=>now;
 try{
  for(const partyMode of ['remote','couch','hybrid']){
   const tv=partyMode!=='remote',keys=Array.from({length:5},()=>crypto.randomUUID());
   let code;
   async function call(i,action='poll',args={}){
    const body=JSON.stringify({action,code,key:keys[i],...args});
    const res=await partyApi(new Request('https://example.org/api/party',{method:'POST',body}),env);
    const state=await res.json();
    assert.equal(res.status,200,partyMode+' '+action+' '+state.error);
    return state
   }
   const profile=i=>({name:'Pilot '+i,char:i});
   code=(await call(tv?4:0,'create',{tv,partyMode,...profile(0)})).code;
   for(let i=tv?0:1;i<4;i++)await call(i,'join',profile(i));
   now=(await call(0,'start',{game:61,intro:true})).until;
   const {world:w,turn}=await call(0),born=w.born;
   const team=w.b[0].team,mate=w.b.findIndex((p,i)=>i>0&&p.team===team);
   assert(mate>0);
   const tap=(i,seq,t,button=0)=>call(i,'drive',{phase:'action',turn,seq,
    vector:[button?1:-1,0],button,skill:'skill',pressedAt:born+t});
   now=born+230;
   for(const i of [0,mate]){
    for(const j of [1,2,3])await tap(i,j,(j-1)*90)
   }
   now=born+470;
   for(const i of [0,mate])for(const j of [4,5])await tap(i,j,(j-1)*90);
   await tap(mate,6,450);
   now=born+490;
   const partial=await tap(0,7,490,1);
   assert.equal(partial.world.play.boilers[team].distance,1.75);
   now=born+560;
   await tap(mate,7,560,1);
   now=born+640;
   const next=await tap(0,8,635);
   assert.equal(next.world.b[0].steam,1);
   now=born+660;
   const correct=await tap(0,6,450);
   const q=correct.world.play.boilers[team];
   assert.equal(q.distance,6.25);assert.equal(q.bursts,2);assert.equal(q.launch,.56);
   assert.equal(correct.world.b[0].steam,1);
   assert.equal(correct.world.b[0].pumps,7);
   assert.equal(correct.world.b[0].shots,1);
   assert.equal(correct.world.b[mate].shots,1);
   for(const p of correct.world.b)assert.equal(p.score,p.team===team?6:0);
   await tap(0,6,450);await tap(0,7,490,1);
   const view=await call(tv?4:0);
   assert.deepEqual(view.world.play,correct.world.play);
   assert(!JSON.stringify(view).includes('tapHistory'));
   assert(!view.world.b.some(p=>p.replaying));
   // Conversely, a blast overtaken by the first valid pump of the
   // next charge must use just the one pip from the previous charge.
   now=born+840;
   await tap(0,10,835);
   now=born+880;
   const fixed=await tap(0,9,690,1);
   assert.equal(fixed.world.b[0].steam,1);
   assert.equal(fixed.world.b[0].shots,2);
   assert.equal(fixed.world.b[mate].lift,3.125);
   assert.equal(fixed.world.play.boilers[team].distance,6.5);
   assert.equal(fixed.world.play.boilers[team].bursts,3);
   assert.equal(fixed.world.play.boilers[team].launch,.69)
  }
 }finally{Date.now=clock;db.close()}
}
console.log('Verified Boiler Buddies timestamps, out-of-order pumps, shared lift and duplicate taps in TV, Remote and hybrid rooms.');
