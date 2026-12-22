import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
import './public/party-motion.js';
import './public/party-director.js';

const C=globalThis.PartyCore,F=C.festival,cloud=F.games[52],fruit=F.games[53];
let seed=3719;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
function room(g,n,bots=false){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'Sky '+char,bot:bots})),input:{}};
 C.world(s,g,10000);return s
}
const step=(s,t)=>C.tick(s,s.world.born+Math.round(t*1000));
const press=(w,i)=>C.drive(w,i,[0,0],'skill');
const set=(p,x,z)=>Object.assign(p,{x,z,started:true,vx:0,vz:0,mx:0,mz:0});
assert.equal(cloud.action,'Gust');assert.deepEqual(fruit.controls,['Bounce']);
// A gust inside the safe lane must move the rival before the strike.
// A simultaneous gust blocks it. The order of packets is irrelevant.
for(const actions of [[0],[1,0],[0,1]]){
 const s=room(52,2),w=s.world,a=w.play,[p,q]=w.b;
 step(s,a.end-.4);
 assert.equal(a.center,a.finish);
 for(const [j,b] of [p,q].entries()){
  set(b,0,0);b[a.axis]=a.center-.14+j*.92
 }
 for(const i of actions)press(w,i);
 step(s,a.end);
 assert.deepEqual(w.b.map(b=>b.score),actions.length===1?[2,0]:[1,1]);
 assert.equal(q.singed,actions.length===1);
 if(q.singed){
  assert.equal(q.shoveBy,0);
  assert(cloud.height(w,q)>.1);
  step(s,w.t+.3);assert(cloud.height(w,q)<0)
 }
 step(s,a.next+.05);
 assert.equal(a.round,2);
 assert(!q.singed&&!q.dizzy&&cloud.height(w,q)>0);
 assert(!q.out)
}
// A visible safety margin inside the line. Delayed state polls must
// never duplicate a result, and the lane can always be reached.
{
 const s=room(52,4),w=s.world,a=w.play;
 const axes=[];
 for(let k=1;k<=10;k++){
  const start=a.center;
  step(s,a.end-.55);
  assert.notEqual(a.center,start);
  assert(Math.abs(a.center)+a.radius<=(a.axis==='x'?4.65:3.4));
  for(const [i,b] of w.b.entries()){
   set(b,0,i-1.5);
   if(a.axis==='z')set(b,i-1.5,0);
   b[a.axis]=a.center+[0,.84*a.radius,-a.radius+.08,0][i];
   if(i===1)b[a.axis]=a.center+.49*a.radius;
   if(i===3)b.started=false
  }
  axes.push(a.axis);
  step(s,a.end+.58);
  assert.deepEqual(w.b.map(p=>p.score),[k,k,k,0]);
  step(s,a.end+.68)
 }
 assert.equal(new Set(axes).size,2);
 assert(a.finished);
 assert.deepEqual(w.b.map(p=>cloud.result(p.score)),['10 pts · 100%','10 pts · 51%','10 pts · 6%','0 pts']);
 const [first,second,third]=w.b;
 assert(first.score>second.score&&second.score>third.score&&first.score<11);
 assert(w.t<=cloud.seconds)
}
// All seats share the bell. A well timed packet arriving late gets the
// same result. An early reach can be corrected, but a successful
// tap cannot be upgraded by hammering the button.
{
 const s=room(53,12),w=s.world,a=w.play;
 const tap=(i,stamp)=>C.drive(w,i,[0,0],'skill',stamp,0);
 for(let k=1;k<=12;k++){
  const beat=a.beat;
  step(s,(beat-600)/1000);tap(3,beat-600);
  step(s,(beat-220)/1000);tap(2,beat-220);tap(2,beat-90);
  step(s,(beat-50)/1000);tap(0,beat-50);tap(3,beat-50);tap(5,beat-75);
  step(s,(beat+190)/1000);tap(1,beat-50);tap(4,beat+170);tap(6,beat);tap(7,beat+130);
  tap(8,a.open-85);tap(9,a.open-86);tap(10,a.close+60);tap(11,a.close+61);
  step(s,(a.settle+50)/1000);
  assert.deepEqual(w.b.slice(0,5).map(p=>p.height),[5*k,5*k,3*k,5*k,3*k]);
  assert.deepEqual(w.b.slice(8).map(p=>p.height),[3*k,0,3*k,0]);
  if(k===12){
   assert.equal(a.first,beat);
   assert.equal(w.b[0].score,w.b[1].score);
   assert(w.b[1].score>w.b[2].score);
   assert.equal(fruit.result(w.b[0].score),(beat/1000).toFixed(2)+'s');
   assert.equal(fruit.result(w.b[2].score),'36m')
  }
 }
 step(s,fruit.seconds);assert(a.finished);
 const [first,late,sooner,recovered,grace,lessExact,exact,closer]=w.b;
 assert.equal(first.score,late.score);
 assert(exact.score>first.score&&first.score>lessExact.score);
 assert.equal(fruit.result(exact.score),(a.first/1000).toFixed(2)+'s · 100%');
 assert.equal(fruit.result(lessExact.score),(a.first/1000).toFixed(2)+'s · 82%');
 assert.equal(fruit.result(closer.score),'36m · 69%');
 assert(sooner.score<closer.score&&sooner.height===closer.height);
 assert.equal(recovered.score,first.score);assert.equal(grace.height,36)
}
// Both solo formats use the normal 1–12-seat game lifecycle. A single
// poll after sleep replays the same bot decisions as incremental polling.
for(const g of [52,53])for(let n=1;n<=12;n++){
 const s=room(g,n,true),w=s.world,d=F.games[g];
 const state=JSON.parse(JSON.stringify(s));
 step(state,d.seconds);
 step(s,6.2);
 const restored=JSON.parse(JSON.stringify(s));
 for(let t=6.45;t<d.seconds;t+=.25)step(s,t);
 step(s,d.seconds);step(restored,d.seconds);
 assert(w.play.finished);
 assert.deepEqual(w.b,state.world.b);assert.deepEqual(w.b,restored.world.b);
 assert(w.b.every(p=>p.score>0&&Number.isFinite(p.x+p.z)));
 const idle=room(g,n);idle.people[n-1].left=n>1;
 for(let i=0;i<n;i++)C.drive(idle.world,i,[0,0]);
 step(idle,d.seconds);assert(idle.world.b.every(p=>p.score===0));
 const active=room(g,n);C.lobby(active,10100);assert(C.intro(active,g,10100));
 C.update(active,active.until);assert.equal(active.phase,'action');
 const now=active.since;
 const phone=C.snapshot(active,0,true,now),tv=C.snapshot(active,-1,false,now);
 const snapshot=JSON.stringify(phone);
 const motion=C.motion();motion.accept(phone,now,160,false);motion.input(now+1,[1,0],0,'skill');
 for(let dt=1;dt<650;dt+=16)assert(motion.frame(now+dt).every(p=>Number.isFinite(p.x+p.z)));
 assert.equal(JSON.stringify(phone),snapshot);
 assert.deepEqual(tv.world.play,phone.world.play);
 C.update(active,active.until);assert.equal(active.phase,'done')
}
// Real Three geometry and the fallback each receive identical time,
// projection and seat state. Never mutate the room during a draw.
const THREE=createRequire(import.meta.url)('./public/party-three.js'),noop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const env={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
env.window=env;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),env);
for(const g of [52,53])for(const reduce of [false,true]){
 globalThis.matchMedia=()=>({matches:reduce});
 const game=F.games[g],root=new THREE.Group(),render=game.art(root,env.PartyArt.arenaTools);
 for(const n of [1,4,12]){
  const s=room(g,n,true),w=s.world;
  for(const t of [0,.4,1.3,2.9,3.6,3.95,4.35,8.05,14.55,22.85,28.9,game.seconds]){
   step(s,t);w.visualT=t;
   const copy=structuredClone(w);
   for(const [i,W,H] of [[-1,1280,720],[0,390,844],[n-1,840,390]]){
    const shot=PartyDirector.frame(g,W,H,i>=0,false,n>7,false,n);
    const u=H/shot.height;
    const project=(x,z,y=.14)=>[W/2+x*u,H*shot.center+u*(z*Math.sin(shot.pitch)+(shot.lift-y)*Math.cos(shot.pitch)),u];
    render(w,t,i);game.hud(w,i,{ctx,project});game.fallback(ctx,w,project,i);
    assert(game.banner(w)&&game.hint(w,i));
    for(const p of w.b){
     const v=game.scenePose?.(w,p,w.b.indexOf(p));const h=v?.y??game.height(w,p),[x,y]=project(v?.x??p.x,v?.z??p.z,h);
     assert(Number.isFinite(h+x+y));assert(x>0&&x<W&&y>0&&y<H)
    }
    root.updateMatrixWorld(true);
    root.traverseVisible(o=>{
     assert(o.matrixWorld.elements.every(Number.isFinite));
     if(o.isInstancedMesh)assert(o.count<=o.instanceMatrix.count&&o.instanceMatrix.array.every(Number.isFinite))
    })
   }
   assert.deepEqual(copy,w)
  }
 }
}
console.log('Cloudburst and Rocket Orchard passed 1–12 seats, accuracy tiebreaks, safe edges, shoves, timed landings, shared finishes, idle inputs, replays, TV, Remote, 3D and canvas.');
