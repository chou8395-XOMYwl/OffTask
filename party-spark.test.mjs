import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {createRequire} from 'node:module';
import './worker/party-api.mjs';
import './public/party-motion.js';
const C=globalThis.PartyCore,F=C.festival;
let seed=273;
const save=Math.random;
Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
const room=(g,n,bots=false)=>{
 const s={game:g,people:Array.from({length:n},(_,char)=>({name:'Pal'+char,char,bot:bots})),input:{}};
 C.world(s,g,10000);return s
};
const tick=(s,ms=50)=>C.tick(s,s.world.at+ms);
const tap=(w,i,x=0,z=0)=>C.drive(w,i,[x,z],'skill');
const put=(p,x,z)=>Object.assign(p,{x,z,mx:0,mz:0,vx:0,vz:0});
const clone=v=>JSON.parse(JSON.stringify(v));
// The same path, bag claims, cooldowns and scoring after a reconnect.
// Idle rooms cannot accrue points from a passing ram or switching rail.
for(const g of [54,55])for(let n=1;n<=12;n++){
 const idle=room(g,n);tick(idle,30000);
 assert(idle.world.b.every(p=>p.score===0&&!p.started));
 const s=room(g,n,true),w=s.world,game=F.games[g];
 tick(s,11300);
 const rejoin=clone(s);
 tick(s,18700);tick(rejoin,18700);
 assert.deepEqual(clone(s),rejoin);
 assert(w.b.every(p=>Number.isInteger(p.score)&&p.score>=0));
 assert(w.b.some(p=>p.score>3),'CPU should score');
 assert.equal(w.play.round,g===54?10:6);
 assert(game.banner(w)&&game.hint(w,-1));
 for(let i=0;i<n;i++)assert(game.hint(w,i))
}
for(const g of [54,55]){
 const s=room(g,6,true);
 s.people[0].bot=false;
 tick(s,30000);
 assert.equal(s.world.b[0].score,0,'No passive points, even in a moving crowd');
 assert(s.world.b.slice(1).some(p=>p.score>3))
}
// A deployment can interrupt either of the old rounds.
for(const g of [54,55]){
 const s=room(g,3,true),a=s.world.play;
 if(g===54){
  delete a.prize;delete a.owner;delete a.sequence;delete a.available;
  a.cases=[{x:.3,z:-.5,ready:2,rare:true}]
 }else delete a.zaps;
 tick(s);
 if(g===54)assert.deepEqual(a.prize,{x:.3,z:-.5});
 else assert.deepEqual(a.zaps,[]);
 tick(s,29950);assert(s.world.b.some(p=>p.score>3))
}
// Exactly one carrier at a time. An untouched player cannot pick up the
// case by standing on it. Early steals bounce off a fresh possession.
for(const first of [0,1]){
 const s=room(54,2),w=s.world,a=w.play,p=w.b[first],q=w.b[1-first];
 a.herd=[];
 put(q,0,0);put(p,.42,0);p.started=true;
 tick(s);assert.equal(a.owner,first);
 tap(w,1-first);tick(s,500);assert.equal(a.owner,first);
 tick(s,700);assert.equal(p.score,1);assert.equal(q.score,0);
 put(q,p.x-.75,p.z);tap(w,1-first);tick(s);
 assert.equal(a.owner,1-first);assert.equal(p.score,1);
 tick(s,1000);assert.equal(q.score,1);
 s.people[1-first].left=true;tick(s);assert.equal(a.owner,-1);
 assert(a.available>w.t)
}
for(const jump of [true,false]){
 const s=room(54,1),w=s.world,p=w.b[0],a=w.play;
 a.herd=[{go:0,travel:2,from:0,to:0,dir:1}];
 put(p,0,0);p.started=true;tick(s,700);
 assert.equal(a.owner,0);assert(F.games[54].inRange(w,0));
 if(jump)tap(w,0);
 tick(s,400);
 assert.equal(a.owner,jump?0:-1);assert.equal(!!p.dizzy,!jump);
 assert.equal(p.score,+jump);
 if(!jump){assert.notEqual(a.prize.z,0);assert.equal(a.prize.fromX,0)}
}
{
 const s=room(54,1),w=s.world,p=w.b[0];
 tick(s,24000);w.play.herd=[];
 put(p,0,0);p.started=true;tick(s,1000);
 assert.equal(p.score,2)
}
// Pulses are one-tap, unsteered and radial. All three victims fly out of
// the same blast. Targets bounce respawn and cannot be locked down.
for(const gold of [0,2]){
 const s=room(55,4),w=s.world,a=w.play,[p,q,r,d]=w.b;a.hot=gold;
 put(p,2.3,0);put(q,3.42,0);put(r,2.3,1.6);put(d,2.3,-1.6);
 tap(w,0);tick(s,100);assert([q,r,d].every(v=>v.coast));
 const before=JSON.stringify(w),m=C.motion();
 m.accept({people:s.people,world:w,me:-1,now:w.at},0,110,false);m.frame(300);
 assert.equal(JSON.stringify(w),before,'a forecast cannot consume the confirmed hit');
 tick(s,300);assert([q,r,d].every(v=>v.rescue));
 assert.equal(p.score,gold===0?4:3);
 assert.equal(a.zaps.length,3);assert([q,r,d].every(v=>v.score===0));
 tick(s,650);assert([q,r,d].every(v=>!v.rescue&&v.guardUntil>w.t));
 const score=p.score;tap(w,0);tick(s,300);assert.equal(p.score,score)
}
// Resolve crossfire from a common snapshot, even if arrivals reverse.
for(const first of [0,1]){
 const s=room(55,2),w=s.world,[p,q]=w.b;
 put(p,0,-.98);put(q,0,.98);w.play.hot=1;
 tap(w,first);tap(w,1-first);tick(s,400);
 assert.equal(p.score,2);assert.equal(q.score,1);assert(p.rescue&&q.rescue)
}
for(const late of [false,true]){
 const s=room(55,2),w=s.world,[p,q]=w.b;
 if(late)tick(s,25050);
 put(p,0,0);put(q,2.74,0);tap(w,0);tick(s,350);
 assert.equal(!!q.rescue,late);assert.equal(p.score>0,late)
}
// Actual arena displays. Use the production three.js scene tools and a
// finite-coordinate canvas proxy to catch broken props or fallback paths.
const THREE=createRequire(import.meta.url)('./public/party-three.js');
const ctx=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{get:(o,k)=>o[k]??((...args)=>{
 for(const v of args)if(typeof v==='number')assert(Number.isFinite(v),String(k))
})});
const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
let frames=0;
for(const g of [54,55]){
 const game=F.games[g],root=new THREE.Group(),art=game.art(root,sandbox.PartyArt.arenaTools);
 for(const n of [1,4,12]){
  const s=room(g,n,true),w=s.world;
  for(let t=0;t<30000;t+=250){
   tick(s,250);
   const before=JSON.stringify(w);
   for(const i of [-1,n-1]){
    const u=i<0?88:33,project=(x,z,y=.14)=>[u*(5.4+x),u*(4.7+z*.82-y*.64),u];
    art(w,w.t,i);root.updateMatrixWorld(true);
    root.traverseVisible(o=>{
     assert(o.matrixWorld.elements.every(Number.isFinite));
     if(o.isInstancedMesh)assert(o.count<=o.instanceMatrix.count)
    });
    game.fallback(ctx,w,project,i);game.foreground?.(ctx,w,project,i);game.hud(w,i,{ctx,project,text(){}});frames++
   }
   assert.equal(JSON.stringify(w),before)
  }
 }
 for(const n of [1,2,4,12]){
  const s={people:Array.from({length:n},(_,char)=>({name:'Player'+char,char})),input:{}};
  C.lobby(s,10000);assert(C.intro(s,g,10000));C.update(s,s.until);
  const w=s.world;assert.equal(w.g,g);assert.equal(s.phase,'action');
  for(let j=0;j<100;j++){
   for(let i=0;i<n;i++){
    const [x,z,act]=game.bot(w,w.b[i],i);
    C.drive(w,i,[x,z],act?'skill':null)
   }
   tick(s,300)
  }
  const tv=C.snapshot(s,-1,false,w.at),phone=C.snapshot(s,n-1,true,w.at);
  assert.deepEqual(tv.world.play,phone.world.play);
  assert.deepEqual(tv.world.b.map(p=>p.score),phone.world.b.map(p=>p.score));
  C.update(s,s.until);assert.equal(s.phase,'done')
 }
}
Math.random=save;
console.log('Stampede Station and Magnet Mayhem passed 1–12 seats, shared scoring, case steals, radial blasts, idle rooms, rejoin and '+frames+' TV/phone render checks.');
