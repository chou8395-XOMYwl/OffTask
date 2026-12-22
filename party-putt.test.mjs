import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,G=C.putt;
function start(n){
 const s={people:C.names.slice(0,n).map((name,char)=>({char,name})),input:{},practice:n===1};
 C.lobby(s,10000);assert.ok(C.intro(s,38,10000));C.update(s,s.until);
 assert.equal(s.phase,'action');assert.equal(s.world.b.length,n===1?4:n);
 return s
}
function advance(s,t){C.update(s,s.since+Math.round(t*1000))}
function putt(w,i,t=w.t,seen=t,x){
 assert.ok(C.drive(w,i,G.vector(t,seen)));assert.ok(G.strike(w,i,x));
 return w.play.shots[i]
}
{
 // Seats 0 and 4 have the center cup in range. Neither loses a bonus to
 // seat iteration order, and a single tick changes the flag only once.
 const s=start(5),w=s.world;
 const a=putt(w,0),b=putt(w,4);
 assert.equal(a.value,3);assert.equal(b.value,3);
 assert.equal(w.b[0].score,0);assert.equal(putt(w,0),a);
 advance(s,.65);
 assert.equal(w.b[0].score,3);assert.equal(w.b[4].score,3);
 assert.notEqual(w.play.gold,1);assert.equal(w.play.history.length,1);
 advance(s,1.14);
 assert.equal(putt(w,0,1.12),a);
 assert.notEqual(putt(w,0,1.14),a);
 assert.equal(G.wait(a,1.13),0)
}
{
 const s=start(4),w=s.world;
 // Delayed tap is evaluated at the displayed angle, within the bounded
 // rewind window. Hitting before the other player moves gold still counts.
 advance(s,.3);assert.equal(putt(w,0,0).value,3);
 advance(s,.65);assert.notEqual(w.play.gold,1);
 const shot=putt(w,3,.55,.45);assert.equal(shot.k,1);assert.equal(shot.value,3);
 advance(s,1.3);assert.equal(w.b[3].score,3);assert.equal(w.play.history.length,1);
 advance(s,4);assert.ok(putt(w,0,0).at>=3.55);
 assert.ok(putt(w,1,30).at<=4.075)
}
{
 const s=start(2),w=s.world;
 assert.equal(putt(w,0,0,0,-3.25).value,1);assert.equal(putt(w,1,0,0,1.2).value,0);
 advance(s,.7);assert.deepEqual(w.b.map(p=>p.score),[1,0]);
 advance(s,2.6);const next=putt(w,1,2.6,2.6,3.25);
 assert.ok(next.value);s.people[1].left=true;
 advance(s,3.3);assert.equal(w.b[1].score,0)
}
for(let n=1;n<=12;n++){
 const s=start(n),w=s.world,values=Array(n).fill(0);
 for(let tick=1;tick<600;tick++){
  advance(s,tick*.05);
  for(let i=0;i<n;i++){
   const p=w.b[i];assert.ok(!p.vx&&!p.vz);
   if(p.wait)continue;
   const x=w.play.cups[(tick+i)%3].x,shot=putt(w,i,w.t,w.t,x);
   assert.equal(shot.x,x);values[i]+=shot.value
  }
  if(tick%100===0){
   const phone=C.snapshot(s,0,true,w.at),tv=C.snapshot(s,-1,false,w.at);
   assert.deepEqual(phone.world.play,tv.world.play);
   assert.equal(phone.world.seed,undefined);
   assert.deepEqual(w.play,JSON.parse(JSON.stringify(w.play)))
  }
 }
 advance(s,30);assert.equal(s.phase,'done');
 assert.deepEqual(s.start.slice(0,n).map(p=>p.score),values);
 assert.ok(s.start.every(p=>p.score>0))
}
// The guide stays where it was left, even when the flag changes, the
// ball is rolling, a new ball appears or the player refreshes mid-round.
{
 const s=start(2),w=s.world,game=C.festival.games[38];
 const project=(x,z)=>[200+x*32,160+z*24,32];
 function tip(){
  let tip;
  const ctx=new Proxy({arc(x,y){tip=[x,y]}},{get:(o,k)=>o[k]??(()=>{})});
  game.hud(w,0,{ctx,project});
  return tip
 }
 assert.deepEqual(tip(),project(0,-2.46).slice(0,2));
 const ball=project(w.b[0].x,1.54),cup=project(3.25,-2.46);
 const grab=G.drag(project,w.b[0],0,...project(w.b[0].x/2,(1.54-2.46)/2));
 assert.equal(grab((ball[0]+200)/2),0,'Taking hold of a diagonal line must not snap it');
 w.aimX=grab((ball[0]+cup[0])/2);
 assert.equal(w.aimX,3.25);
 const [far,y]=project(-3.25,-2.46);
 const handle=G.drag(project,w.b[0],w.aimX,...cup);
 assert.equal(handle(far),-3.25);assert.equal(handle(999),4.25);
 assert.equal(handle(-999),-4.25);
 assert.equal(G.drag(project,w.b[0],w.aimX,far,y)(far),-3.25);
 const ready=tip();assert.deepEqual(ready,cup.slice(0,2));
 for(const t of [.3,1.3,6,11.2,15,18.35]){
  advance(s,t);assert.deepEqual(tip(),ready);
  assert.equal(w.play.shots[0],null)
 }
 const shot=putt(w,0,w.t,w.t,w.aimX);
 assert.equal(shot.x,3.25);assert.equal(shot.k,2);
 w.aimX=-3.25;
 advance(s,18.7);assert.equal(shot.x,3.25);
 assert.equal(putt(w,0,w.t,w.t,-3.25),shot);
 advance(s,20);assert.deepEqual(tip(),[far,y]);
 delete w.aimX;
 assert.deepEqual(tip(),ready,'Rejoining recovers the last committed target');
 assert.equal(putt(w,0).x,3.25);
 assert.equal(G.aim(w.play,1),0,'Another player has a separate aim')
}
// Hitting the rim counts. Waiting never converts a gap into a hit.
{
 const a=start(2).world.play;
 for(const t of [0,.18,.30,.43,5,17,29.8]){
  assert.equal(G.newShot(a,0,t,t,.8).k,1);
  assert.equal(G.newShot(a,0,t,t,.81).k,-1);
  assert.equal(G.newShot(a,0,t,t,-2.41).k,-1)
 }
 a.gold=2;assert.equal(G.newShot(a,0,.30,.30,.78).value,1);
 a.gold=1;assert.equal(G.newShot(a,0,0,0,.78).value,3)
}
// Verify the actual rendered coin, including its world position after
// scaling. The lit area and the room's scoring interval must coincide.
{
 const THREE=createRequire(import.meta.url)('./public/party-three.js'),noop=()=>{};
 const gradient=()=>({addColorStop:noop});
 const ctx=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient},{get:(o,k)=>o[k]??noop});
 let game;
 const sandbox={THREE,PartyCore:{festival:{...C.festival,add:(_,g)=>game=g}},
  document:{createElement:()=>({getContext:()=>ctx})}};
 sandbox.window=sandbox;
 runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
 runInNewContext(readFileSync('public/party-putt.js','utf8'),sandbox);
 const root=new THREE.Group(),frame=game.art(root,sandbox.PartyArt.arenaTools);
 const s=start(4),w=s.world,a=w.play;
 frame(w,0,0);
 const coin=root.getObjectByName('putt-gold');
 assert(!coin.visible);
 const hatch=root.getObjectByName('putt-gate');
 assert(!hatch.visible);
 for(const seat of [-1,0,3])for(const t of [9.99,10,11,12.49,12.50,13.5,29.99]){
  w.visualT=t;frame(w,t,seat);
  const door=G.gate(t);
  assert.equal(hatch.visible,!!door);
  if(!door)continue;
  const labels=[];
  const ctx=new Proxy({fillText:(text,x)=>labels.push([text,x])},{get:(o,k)=>o[k]??noop});
  game.hud(w,seat,{ctx,project:(x,z)=>[x,z,1]});
  assert.equal(hatch.position.x,door.x);
  assert(labels.some(([text,x])=>x===door.x&&text===(door.open?'+4':'×')))
 }
 for(let k=0;k<3;k++){
  a.gold=k;
  for(const t of [10.1,15,18.5,22,29.95]){
   w.visualT=t;frame(w,t,-1);assert(coin.visible);
   const box=new THREE.Box3().setFromObject(coin),pos=box.getCenter(new THREE.Vector3());
   const cup=a.cups[k],target=G.goldSpot(cup.x,t);
   assert(Math.abs(pos.x-target.x)<.001&&Math.abs(pos.z-cup.z)<.001);
   assert(Math.abs(box.max.x-pos.x-target.r)<.001);
   assert.equal(G.newShot(a,0,t,t,pos.x).value,3);
   if(Math.abs(cup.x-pos.x)>target.r)assert.equal(G.newShot(a,0,t,t,cup.x).value,1)
  }
 }
}
console.log('Putt Parade passed: concurrent bonuses, cooldown boundaries, lag compensation, exits, TV, practice, 2–12 seats and buzzer scoring.');

// A private drag never shows a target on TV. The tee remains
// neutral before a shot and identifies the player once it lands.
{
 const s=start(2),w=s.world,game=C.festival.games[38];
 function markers(){
  const paths=[],labels=[];
  const ctx=new Proxy({ellipse(...args){paths.push(args)},fillText(t){labels.push(t)}},{get:(o,k)=>o[k]??(()=>{})});
  game.hud(w,-1,{ctx,project:(x,z)=>[x,z,1]});
  return {paths,labels}
 }
 const ready=markers();
 assert.equal(ready.paths.length,2);
 advance(s,.4);w.aimX=2.8;
 assert.deepEqual(markers(),ready);
 assert(G.strike(w,0,0));advance(s,1.1);
 assert(markers().labels.includes('1'))
}

// A near miss on the sliding spot earns just one. Share it after the
// roll, including when simultaneous gold hits move the flag away.
{
 const s=start(5),w=s.world,game=C.festival.games[38];
 advance(s,18);
 const {x,r}=G.goldSpot(0,w.t),side=x>0?-1:1;
 function labels(i){
  const text=[],ctx=new Proxy({fillText(t){text.push(t)}},{get:(o,k)=>o[k]??(()=>{})});
  game.hud(w,i,{ctx,project:(x,z)=>[x*70,z*70,70]});
  return text.join(' ')
 }
 for(const i of [0,4])assert(putt(w,i,w.t,w.t,x+side*(r+.08)).near);
 assert(!putt(w,1,w.t,w.t,x+side*(r+.31)).near);
 assert.equal(putt(w,2,w.t,w.t,x).value,3);
 assert(!putt(w,3,w.t,w.t,3.25).near);
 assert.doesNotMatch(labels(-1),/Nearly/);
 advance(s,18.65);
 assert.notEqual(w.play.gold,1);
 assert.deepEqual(w.play.cups[1].close,[0,4]);
 assert.deepEqual(w.b.map(p=>p.score),[1,1,3,1,1]);
 assert.match(labels(-1),/P3 ★.*P1 \+ 1 more · Nearly gold!/);
 assert.match(labels(4),/YOU \+ 1 more · Nearly gold!/);
 advance(s,19.55);assert.doesNotMatch(labels(-1),/Nearly/);
 assert.equal(G.aim(w.play,0),x+side*(r+.08))
}

// Aiming through the pinwheel gap never moves the private line, chases
// the gate automatically, or double-awards a regular cup on a release.
{
 const s=start(4),w=s.world,a=w.play;
 assert.equal(G.gate(9.99),null);
 for(let turn=0;turn<8;turn++){
  const at=10+turn*2.5,door=G.gate(at),x=door.x;
  assert.equal(door.open,false);
  assert.equal(G.newShot(a,0,at+.999,at,x).value,0);
  assert.equal(G.newShot(a,0,at+1,at,x).value,4);
  assert.equal(G.newShot(a,0,at+1,at,-x).value,0);
  assert.equal(G.newShot(a,0,at+1,at,x+door.r+.001).value,0);
  assert.equal(G.newShot(a,0,at+1,at,x+door.r).value,4);
  assert.equal(G.newShot(a,0,at+1,at,3.25).value,1)
 }
 advance(s,10.9);const x=G.gate(w.t).x;
 assert.equal(putt(w,1,w.t,w.t,x).value,0);
 advance(s,11.55);assert.equal(w.b[1].score,0);assert.equal(w.b[1].flash,'Blocked!');
 // Late packets for a visible opening stay valid after the gate changes
 // sides. The original endpoint is still in the left gap on reconnect.
 advance(s,12.65);
 for(const i of [0,3])assert.equal(putt(w,i,12.43,12.26,x).value,4);
 assert.equal(putt(w,2,12.53,12.26,x).value,0);
 advance(s,13.10);
 assert.deepEqual(a.gateHits,[0,3]);assert.equal(a.history.length,0);
 assert.deepEqual(w.b.map(p=>p.score),[4,0,0,4]);
 for(const i of [-1,0,3]){
  const view=C.snapshot(s,i,i===0,w.at).world;
  assert.equal(G.aim(view.play,0),x);
  assert.deepEqual(view.play.gateHits,[0,3])
 }
}
