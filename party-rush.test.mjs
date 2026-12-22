// Original party stages. Exercise actual room snapshots and fixed-step
// motion, both views, restored rounds, input timing and scoring boundaries.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
import './public/party-motion.js';
const C=globalThis.PartyCore,F=C.festival;
const T=createRequire(import.meta.url)('./public/party-three.js');
const noop=()=>{},ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const env={THREE:T,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
env.window=env;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),env);
function room(g,n,mode='remote',seed=908){
 const s={people:C.names.slice(0,n).map((name,char)=>({name,char})),input:{},practice:n===1,partyMode:mode};
 C.lobby(s,10000);assert.ok(C.intro(s,g,10000));C.update(s,s.until);
 assert.equal(s.phase,'action');
 s.world.seed=seed;F.start(s,s.world);return s
}
const at=(s,t)=>C.tick(s,s.world.born+Math.round(t*1000));
const tap=(s,i=0)=>C.drive(s.world,i,[0,0],'skill');
const place=(w,i,j)=>{const {x,z}=w.play.beds[j];Object.assign(w.b[i],{x,z,vx:0,vz:0,mx:0,mz:0,started:true})};
// Restore ongoing rooms after mechanics change. Inputs can arrive
// before the first step. Keep previous scores and running race times.
{
 const s=room(57,2),w=s.world;
 delete w.play.serial;
 w.play.beds=[];
 w.b[0].score=4;
 tap(s);at(s,.1);
 assert.equal(w.play.beds.length,15);
 assert.equal(w.play.serial,1);
 assert.equal(w.b[0].score,4);
 const race=room(56,2),v=race.world,p=v.b[0];
 for(const k of ['drift','liftAt','landed','foamAt'])delete p[k];
 assert.equal(F.games[56].height(v,p),0);
 tap(race);at(race,.1);
 assert(Number.isFinite(p.x)&&p.meters>0)
}
// Surges work during approach and through a short late packet window.
// A late correction can never turn a miss into a catch.
for(const [delay,inside,fast] of [[-.5,true,true],[.2,true,true],[.4,true,false],[.05,false,false]]){
 const s=room(56,2),w=s.world,p=w.b[0],q=w.play.tides[0];
 C.drive(w,0,[.5,0]);C.drive(w,0,[0,0]);
 for(let i=0;i<60;i++){
  p.x=inside?q.x:4.12;
  if(Math.abs(w.t-(2.35+delay))<.005)tap(s);
  C.tick(s,w.at+50)
 }
 assert.equal(p.nextGate,1);
 assert.equal(!!p.gates,inside);
 assert.equal(p.fastUntil>w.t,fast,'surge at '+delay);
 assert.equal(w.b[1].score,0)
}
// A premature paddle should not block the real cue. Keep the original
// cooldown on a successful wave and never allow two jumps on one crest.
{
 const s=room(56,2),w=s.world,p=w.b[0],q=w.play.tides[0];
 for(let i=0;i<52;i++){
  p.x=q.x;
  if(i===24||i===43)tap(s);
  C.tick(s,w.at+50)
 }
 assert.equal(p.caught,0);assert.ok(p.fastUntil>w.t&&p.wait>1);
 const lift=p.liftAt;
 tap(s);assert.equal(p.liftAt,lift)
}
// Centiseconds beat distances. Finished racers coast without receiving
// another wave, regardless of controller repeats.
{
 const s=room(56,4),w=s.world;
 for(let i=0;i<3;i++)Object.assign(w.b[i],{meters:319.65+i*.1,started:true});
 C.tick(s,w.at+50);
 const [a,b,c,d]=w.b;
 assert(a.finishMs>b.finishMs&&b.finishMs>c.finishMs);
 assert(c.score>b.score&&b.score>a.score&&a.score>d.score);
 const t=c.finishMs,score=c.score;
 tap(s,2);C.tick(s,w.at+250);assert.equal(c.finishMs,t);assert.equal(c.score,score);
 assert.equal(F.games[56].result(c.score),(t/1000).toFixed(2)+'s')
}
// The same arc lifts the rider in WebGL and in the backup renderer.
// The splash lands once, affects nearby rivals only, and never punishes
// two players who timed the jump together.
for(const both of [true,false]){
 const s=room(56,4),w=s.world,[p,q,r,z]=w.b;
 p.started=q.started=r.started=true;
 Object.assign(p,{x:-1,z:1,catchAt:0,nextGate:1});
 Object.assign(q,{x:-.2,z:1,catchAt:0,nextGate:1});
 r.x=4.55;r.z=2;
 tap(s);if(both)tap(s,1);
 at(s,.4);assert(F.games[56].height(w,p)>1);
 assert.equal(q.foamAt,-5);
 at(s,.8);assert.equal(F.games[56].height(w,p),0);
 assert.equal(q.foamAt>0,!both);
 assert.equal(p.foamAt,-5);assert.equal(r.foamAt,-5);assert.equal(z.score,0);
 if(!both)assert(q.drift>0);
 const hit=q.foamAt;
 at(s,1.1);assert.equal(q.foamAt,hit);
 assert(p.meters>r.meters)
}
// One tap sends a delayed wave towards adjacent flowers. A rival can
// escape after seeing the fuse. A chain never scores on its own owner.
for(const dodge of [false,true]){
 const s=room(57,2),w=s.world,a=w.play;
 place(w,0,6);place(w,1,7);tap(s);
 assert.equal(a.beds[6].by,0);assert.equal(a.beds[7].by,0);
 assert.equal(a.beds[7].source,6);assert(a.beds[7].due>a.beds[6].due);
 assert.equal(w.b[0].score,0);assert(w.b[0].chain>=2);
 at(s,.45);
 assert(a.beds[6].blast>0&&a.beds[7].blast<0);
 assert.equal(w.b[0].score,0);
 if(dodge)place(w,1,14);
 at(s,.75);
 assert.equal(w.b[0].score,dodge?0:1);assert.equal(w.b[1].score,0);
 assert.equal(w.b[0].blown,-3);
 if(!dodge){assert(w.b[1].shoveUntil>w.t);assert(w.b[1].x>a.beds[7].x)}
 at(s,2.5);
 assert.equal(w.b[0].score,dodge?0:1);
 place(w,0,6);tap(s);assert.equal(a.beds[6].by,0);
 s.people[0].left=true;at(s,2.6);
 assert(a.beds.every(b=>b.by<0),'disconnect defuses unspent chain')
}
// One burst can launch several players. Standing still, leaving and
// auto-growing flowers alone can never earn any points.
{
 const s=room(57,4),w=s.world;
 for(let j=0;j<4;j++)place(w,j,7);
 w.b[1].x+=.75;w.b[2].z+=.8;
 w.b[3].started=false;w.b[3].x-=.8;
 tap(s);at(s,.45);assert.equal(w.b[0].score,2);
 assert.equal(w.b[3].blown,-3);
 at(s,2);assert.equal(w.b[0].score,2);
 assert.equal(w.b[0].combo,2);
 assert.equal(F.games[57].action,'Pop')
}
for(const g of [56,57]){
 const s=room(g,12);
 for(let j=0;j<600;j++){
  for(let i=0;i<12;i++)C.drive(s.world,i,[0,0]);
  C.tick(s,s.world.at+50)
 }
 assert(s.world.b.every(p=>!p.score&&!p.started),'neutral heartbeat '+g);
 C.update(s,s.until);assert(s.people.every(p=>!p.earned))
}
let samples=0;
for(const g of [56,57])for(const mode of ['couch','remote']){
 globalThis.matchMedia=()=>({matches:mode==='remote'});
 const game=F.games[g],root=new T.Group(),frame=game.art(root,env.PartyArt.arenaTools);
 const children=root.children.length;
 for(let n=1;n<=12;n++){
  const s=room(g,n,mode,1021+n),w=s.world;
  let copy;
  for(let j=0;j<600;j++){
   if(j===240)copy=JSON.parse(JSON.stringify(s));
   if(j===320&&n>4)s.people[1].left=copy.people[1].left=true;
   for(const state of [s,copy]){
    if(!state)continue;
    const v=state.world;
    for(let i=0;i<n;i++)if(!state.people[i].left){
     const [x,z,fire]=game.bot(v,v.b[i],i);
     C.drive(v,i,[x,z],fire?'skill':null)
    }
    C.tick(state,v.at+50)
   }
   if(j%25)continue;
   for(const me of [-1,n-1]){
    const snap=C.snapshot(s,me,me===0,w.at),v=snap.world;
    assert.equal(v.seed,undefined);
    assert.deepEqual(v.play,w.play);
    const before=JSON.stringify(v),k=me<0?121:33;
    const project=(x,z,y=0)=>[k*(5+x),k*(4+.7*z-.58*y),k];
    frame(v,v.t,me);game.hud(v,me,{ctx,project});game.fallback(ctx,v,project,me);
    assert.ok(game.banner(v)&&game.hint(v,me));assert.equal(root.children.length,children);
    for(const o of root.children)if(o.isInstancedMesh&&o.visible){
     assert.ok(o.count<=o.instanceMatrix.count);
     assert.ok(o.instanceMatrix.array.subarray(0,o.count*16).every(Number.isFinite));
    }
    assert.equal(JSON.stringify(v),before,'render side effect');
    assert.ok(v.b.every(p=>Number.isFinite(p.score)&&Number.isFinite(p.x+p.z)));
    samples++
   }
  }
  assert.deepEqual(w.play,copy.world.play);
  assert.deepEqual(w.b.map(p=>p.score),copy.world.b.map(p=>p.score));
  assert.ok(w.b.some(p=>p.score>0));
  if(g===56)assert.ok(w.b.some(p=>p.finishMs!=null));
  if(g===57)assert.ok(w.b.some(p=>p.chain>1));
  C.update(s,s.until);assert.equal(s.phase,'done')
 }
}
console.log('Tide Riders & Fuse Garden passed 1–12 seats, TV and remote, '+samples+' display samples, exits, replay, inputs and scoring.');

// TV labels identify only the ignition point, personal marks never
// imply that a rival's chain is safe, and badges avoid player labels.
{
 const project=(x,z,h=0)=>[x*100,z*80-h*60,100];
 const words=[],c=new Proxy({fillText:(...args)=>words.push(args)},{get:(o,k)=>o[k]??noop});
 const state=room(57,12),w=state.world;
 const draw=(seat,labels=[])=>{words.length=0;F.games[57].hud(w,seat,{ctx:c,project,labels})};
 draw(-1);assert.equal(words.length,0);
 place(w,5,7);tap(state,5);
 for(const p of w.b)p.z=3.2;
 draw(-1);assert.equal(words.length,1);assert.equal(words[0][0],'P6');
 const [,x,y]=words[0];draw(-1,[{x,y,half:21}]);assert.equal(words.length,0);
 draw(5);assert.ok(words.length>0&&words.every(([t])=>t==='★'));
 draw(1);assert.ok(words.length>0&&words.every(([t])=>t==='!'));
 const v=room(56,12).world;
 v.t=v.play.tides[0].start;
 Object.assign(v.b[0],{x:v.play.tides[0].x,z:1.7});
 words.length=0;
 F.games[56].hud(v,-1,{ctx:c,project});
 assert(words.some(([name])=>name==='SURGE'));
 assert(words.every(([,x,y])=>y<project(x,-1.6)[1]&&y>=project(x,-3.5,.12)[1]))
}
