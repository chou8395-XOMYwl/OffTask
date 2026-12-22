import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';

const C=globalThis.PartyCore,F=C.festival,game=F.games[42];
const room=n=>({people:Array.from({length:n},(_,char)=>({char,name:'Chef '+char})),input:{}});
let seed=842;
Math.random=()=>((seed=seed*16807%2147483647)/2147483647);
function start(n){
 const s=room(n);C.world(s,42,1000);return s
}
const at=(p,q,x=0)=>Object.assign(p,{x:q.x+x,z:q.z,started:true,vx:0,vz:0});
const near=(a,b)=>assert.ok(Math.abs(a-b)<.000001);
const jump=(s,t)=>C.tick(s,s.world.born+Math.round(t*1000));

// Two shoulder checks at once block each other, independent of seat order.
{
 const s=start(2),w=s.world,a=w.play,f=a.rafts[a.cue];
 for(const i of [1,0]){
  at(w.b[i],f,i-.5);C.drive(w,i,[0,0],'skill')
 }
 jump(s,.55);
 assert.ok(w.b.every(p=>!p.bonk&&p.shoveAt==null));
 assert.ok(w.b.every((p,i)=>p.tag==='Blocked!'&&game.hint(w,i).startsWith('Blocked!')));
 jump(s,a.end);assert.deepEqual(w.b.map(p=>p.score),[2,2])
}
// A late single shove sends one rival off. Bonus requires staying on the
// called food. A miss shows a dunk and recovery before the next cue.
{
 const s=start(3),w=s.world,a=w.play;
 jump(s,a.end-.45);
 const f=a.rafts[a.cue],[p,q,r]=w.b;
 at(p,f);at(q,f,-.84);at(r,f,1.04);
 C.drive(w,0,[0,0],'skill');jump(s,a.end-.4);
 assert.equal(q.shoveBy,0);
 const stamp=p.stamp;
 C.drive(w,0,[0,0],'skill');
 assert.equal(p.stamp,stamp);
 jump(s,a.end);
 assert.deepEqual(w.b.map(p=>p.score),[3,0,2]);
 assert.ok(!r.shoveAt&&p.bonk);
 jump(s,a.end+.38);
 assert.ok(game.height(w,q)<-1&&game.height(w,p)>0);
 jump(s,a.next);
 assert.equal(a.round,2);assert.ok(!q.dizzy&&!q.out&&!q.wait&&game.height(w,q)>=0);
 at(q,a.rafts[a.cue]);jump(s,a.end);
 assert.equal(q.score,2)
}
// Dash reliably clears the rim even at the wall. The final serving is
// smaller, moves farther, and sends rivals farther than the opening one.
for(const round of [1,4,5,8]){
 const s=start(2),w=s.world,a=w.play,[p,q]=w.b;
 const initial=a.radius;
 while(a.round<round)jump(s,a.next);
 jump(s,a.end-.55);
 const f=a.rafts[a.cue];
 at(p,f);at(q,f,.86*Math.sign(f.x||1));
 C.drive(w,0,[0,0],'skill');
 jump(s,a.end-.5);
 const travel=Math.hypot(q.shoveX,q.shoveZ);
 near(travel,2.4+.1*Math.max(0,round-4));
 if(round===8)assert.ok(a.radius<initial-.3&&Math.abs(a.turn)>1);
 const copy=JSON.parse(JSON.stringify(s));
 jump(s,a.end-.2);jump(copy,a.end-.2);
 assert.deepEqual(w.b,copy.world.b);
 assert.ok(F.len(q,f)>a.radius+.4);
 assert.ok(q.guardUntil>a.end);
 jump(s,a.end);
 assert.equal(p.prize,3);assert.equal(q.prize,0)
}
// Once you're aboard a rotating ingredient, releasing the stick is enough.
{
 const s=start(1),w=s.world,a=w.play;
 jump(s,a.next);jump(s,a.next);
 assert.equal(a.round,3);assert.ok(a.turn);
 const p=w.b[0],origin=a.rafts[a.cue];
 at(p,origin,.43);jump(s,a.end);
 const f=a.rafts[a.cue];
 assert.ok(F.len(f,origin)>.65);
 near(p.x-f.x,.43);near(p.z,f.z);assert.equal(p.score,2);
 assert.equal(p.prize,2)
}
// A departed seat and an untouched device cannot earn points or a bonus.
{
 const s=start(3),w=s.world,a=w.play;
 const [p,q,r]=w.b;
 at(p,a.rafts[a.cue],.8);at(q,a.rafts[a.cue],-.8);at(r,a.rafts[a.cue]);
 p.started=false;s.people[1].left=true;
 jump(s,a.end);
 assert.deepEqual(w.b.map(p=>p.score),[0,0,2])
}
// Brief polling gaps, mid-round JSON saves and 1-12 people. The last
// serving must resolve before the standings even after a sleeping tab.
for(let n=1;n<=12;n++){
 const s=room(n);
 C.lobby(s,1000);assert.ok(C.intro(s,42,1000));C.update(s,s.until);
 assert.equal(s.phase,'action');
 assert.equal(s.until-s.since,game.seconds*1000);
 const w=s.world,a=w.play;
 const copy=JSON.parse(JSON.stringify(s));
 C.tick(copy,s.until);
 const calls=[];
 let prev=5,previous=-1;
 while(w.at<s.until){
  C.tick(s,w.at+50);
  for(const [j,f] of a.rafts.entries()){
   assert.ok(Math.abs(f.x)+a.radius<4.96&&Math.abs(f.z)+a.radius<3.84);
   for(const q of a.rafts.slice(j+1))assert.ok(F.len(f,q)>2*a.radius);
  }
  if(!a.result||calls.length===a.round)continue;
  assert.ok(a.span<prev);prev=a.span;
  assert.notEqual(a.cue,previous);previous=a.cue;
  calls.push(a.cue);
  for(const i of [-1,0,n-1]){
   const v=C.snapshot(s,i,false,w.at);
   assert.ok(game.banner(v.world).includes(a.round+'/8'));
   assert.ok(game.hint(v.world,i));
   assert.ok(v.world.b.every(p=>Number.isFinite(game.height(v.world,p))))
  }
 }
 assert.deepEqual(calls.sort(),[0,0,1,1,2,2,3,3]);
 assert.deepEqual(copy.world.b,w.b);
 assert.ok(w.b.slice(0,n).every(p=>p.score===0));
 C.update(s,s.until);assert.equal(s.phase,'done')
}
// Deliberately leisurely 600 ms reactions followed by three steering
// samples a second can finish without dashing, even on the fastest turns.
for(let rep=0;rep<10;rep++){
 const s=start(1),w=s.world,p=w.b[0];
 for(let j=0;j<game.seconds*20;j++){
  const a=w.play;
  if(j%6===0&&!a.result&&w.t-a.start>=.60){
   const f=a.rafts[a.cue];
   C.drive(w,0,F.len(f,p)>.69?[f.x-p.x,f.z-p.z]:[0,0])
  }
  C.tick(s,w.at+50)
 }
 assert.ok(p.score>=14)
}
// Keep the rider, visible wake, contact shadow and splash on the clock
// used to score. Every warning starts before the raft drops.
const THREE=createRequire(import.meta.url)('./public/party-three.js'),noop=()=>{};
const ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};
sandbox.window=sandbox;
runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
const root=new THREE.Group(),frame=game.art(root,sandbox.PartyArt.arenaTools);
const project=(x,z)=>[180+33*x,190+28*z,33];
for(const n of [1,6,12]){
 const s=start(n),w=s.world,a=w.play;
 let woke=false;
 for(let j=0;j<game.seconds*20;j++){
  C.tick(s,w.at+50);
  frame(w,w.t,-1);root.updateMatrixWorld(true);
  game.fallback(ctx,w,project);game.hud(w,0,{ctx,project});
  const wake=root.getObjectByName('Raft wake');
  if(wake.visible){
   assert.ok(a.turn&&!a.result);
   woke=true;near(wake.position.x,a.rafts[a.cue].x);near(wake.position.z,a.rafts[a.cue].z)
  }
  for(const [i,f] of a.rafts.entries()){
   const rim=root.getObjectByName('Splash ring '+i),shade=root.getObjectByName('Raft shadow '+i);
   near(shade.position.x,f.x);
   if(i===a.cue){
    assert.ok(shade.visible&&!rim.visible);
    if(!a.result&&w.t-a.start>.28)assert.ok(game.height(w,f)>.24)
   }else if(w.t>a.end-.82&&w.t<a.end){
    assert.ok(rim.visible&&rim.material.opacity>0);
    near(rim.position.x,f.x);near(rim.position.z,f.z)
   }else if(w.t>a.end+.28&&w.t<a.end+.54)assert.ok(!shade.visible)
  }
  root.traverseVisible(o=>{
   assert.ok(o.matrixWorld.elements.every(Number.isFinite));
   if(o.isInstancedMesh)assert.ok(o.count<=o.instanceMatrix.count)
  });
 }
 assert.ok(woke)
}
console.log('Soup passed all 8 servings, 1-12 seats, dunk recovery, moving rafts, idle guests, shove timing and saved rooms.');

// A saved Dash can be pressed during the slide. The launch still goes
// its full distance before the recovery, and it cannot counter-shove.
for(const lag of [0,.1,.25,.35,.55]){
 const s=start(2),w=s.world,a=w.play,[p,q]=w.b,f=a.rafts[a.cue];
 jump(s,a.end-1.1);at(p,f);at(q,f,.86*Math.sign(f.x));
 C.drive(w,0,[0,0],'skill');
 jump(s,a.end-1.05+lag);
 const control=JSON.parse(JSON.stringify(s));
 assert.equal(game.action(w,1),'Recover');
 assert.equal(game.inRange(w,1),true);
 assert.equal(game.action(C.snapshot(s,1,false,w.at).world,1),'Recover');
 assert.match(game.hint(w,1),/Recover/);
 C.drive(w,1,[0,0],'skill');
 assert.equal(game.action(w,1),'Dash');
 assert.equal(game.inRange(w,1),false);
 assert.equal(q.scooped,true);
 if(lag<.25){
  for(const room of [s,control])jump(room,a.end-.8);
  near(q.x,control.world.b[1].x);near(q.z,control.world.b[1].z);
  assert.ok(F.len(q,f)>a.radius)
 }
 for(const room of [s,control])jump(room,a.end);
 assert.deepEqual(control.world.b.map(p=>p.prize),[3,0]);
 assert.deepEqual(w.b.map(p=>p.prize),[3,2]);
 assert.equal(p.shoveAt,undefined);
 jump(s,a.next);
 assert.equal(game.action(w,1),'Dash')
}
{
 const s=start(2),w=s.world,a=w.play,[p,q]=w.b,f=a.rafts[a.cue];
 jump(s,a.end-1.2);at(p,f);at(q,f,-.86);
 C.drive(w,0,[0,0],'skill');jump(s,a.end-.55);
 assert.equal(game.action(w,1),'Dash','a delayed tap cannot consume the previous chance')
}
