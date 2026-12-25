import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {runInNewContext} from 'node:vm';
import './worker/party-api.mjs';
import './public/party-road.js';
import './public/party-standings.js';
import './public/party-motion.js';

const C=globalThis.PartyCore,g=51,game=C.festival.games[g];
function room(n,bot=false){
 const s={people:Array.from({length:n},(_,char)=>({name:'Guest '+char,char,bot})),input:{},game:g,phase:'action',me:0,now:10000};
 C.world(s,g,10000);
 Object.assign(s.world.play,{mirror:1,lot:333});
 return s
}
const step=(s,ms=50)=>C.tick(s,s.world.at+ms);
const push=(s,i,button,x=0)=>C.drive(s.world,i,[x,0],'skill',s.world.at-s.world.born,button);
const driveAt=(p,distance,x=0)=>Object.assign(p,{distance,x,started:true,speed:28});
assert.deepEqual(game.controls,['Drift','Item']);
assert(game.stick);
assert.equal(game.seconds,60);
{
 const s=room(4),w=s.world,[a,b,c,d]=w.b;
 C.drive(w,0,[0,0]);step(s,2000);
 assert(!a.score&&!a.started&&!a.speed,'idle heartbeat cannot start the engine');
 driveAt(a,29.7);driveAt(b,158.7,-1.85);driveAt(c,345.8,3.35);driveAt(d,60.7,-2.55);step(s);
 assert(a.boost&&b.lift>w.t&&c.cut>w.t&&d.item);
 assert.match(game.labels(w,3)[1],/!/);
 assert.equal(d.score,Math.floor(d.distance/720*1000),'item has no points');
 assert.equal(game.live(d.score),'L1/2');assert.equal(game.result(d.score),'4% done');
 step(s,1450);
 assert(c.distance-345.8>b.distance-158.7,'island cut shortens the bend');
 assert(c.cut<w.t&&b.lift<w.t)
}
{
 const s=room(2),w=s.world,[a,b]=w.b;
 driveAt(a,91);driveAt(b,115,2);
 push(s,0,0,-1);assert(!a.charge,'countersteering cannot start a drift');
 step(s,200);push(s,0,0,.6);assert(a.charge);
 const until=a.nextDrift;
 step(s,300);push(s,0,0,0);assert.equal(a.nextDrift,until);
 step(s,650);assert(a.boost>0&&!a.charge,'a released drift still pays out on the bend');
 a.item=2;push(s,0,1);assert(b.paint>w.t&&!a.item);
 step(s,1800);assert(b.paint<w.t);
 b.item=3;push(s,1,1);assert(b.bubble>w.t);
 a.item=2;push(s,0,1);assert(b.paint<w.t,'the bubble stops splashes');
 // A clean drift can overtake the victim of the paint. Put the rival
 // ahead again so a magnet has someone to pull toward.
 step(s,200);driveAt(b,a.distance+12,2.8);
 a.item=4;push(s,0,1);assert(a.magnet>w.t);
 step(s,1600);a.item=1;push(s,0,1);assert(a.boost>1,'nitro is usable without a target');
 assert(w.b.every(p=>!p.out&&!p.left))
}
{
 const s=room(2),w=s.world,[a,b]=w.b;
 driveAt(a,1439.35,-.41);driveAt(b,1439.35,.41);
 step(s);assert.equal(a.finishMs,b.finishMs);
 assert.equal(a.score,b.score,'no drafting advantage at identical progress')
}
{
 // Two finishers on the very same simulation tick. The fraction of the
 // last metre decides, independent of seat order, pickup or wall hits.
 const s=room(3),w=s.world,[a,b,c]=w.b;
 driveAt(a,1439.2,-1);driveAt(b,1439.82,1);driveAt(c,720,2.4);
 step(s);
 assert(b.finishMs<a.finishMs&&b.score>a.score&&a.score>c.score);
 assert.equal(PartyStandings.score(c.score,g),'L2/2');
 assert.equal(PartyStandings.points(a.score,g),game.result(a.score));
 assert.match(game.result(a.score),/s$/);
 const before=w.b.map(p=>p.score);
 push(s,0,0);step(s,250);assert.equal(a.score,before[0]);assert(!w.play.finished);
 s.people[2].left=true;
 step(s,1850);assert(w.play.finished,'a departed racer cannot hold the finish');
 assert.equal(c.left,true)
}
{
 const s=room(12,true);s.people[0].bot=false;
 const w=s.world;
 driveAt(w.b[0],59.3,-2.4);step(s,150);
 const fork=structuredClone(s),prior=JSON.stringify(w);
 const motion=C.motion();motion.accept(s,s.now+150,175,false);
 motion.input(s.now+170,[1,0],1,'skill',s.now+170,0);
 motion.remote(s.now+188,4,[-.9,0],1);
 for(let t=160;t<840;t+=17)assert(motion.frame(s.now+t).every(p=>Number.isFinite(p.x+p.z)));
 assert.equal(JSON.stringify(w),prior,'predicted steering cannot award a pickup');
 const restored=JSON.parse(JSON.stringify(fork));
 step(s,4800);for(let n=0;n<16;n++)step(restored,300);
 assert.deepEqual(JSON.parse(JSON.stringify(w)),JSON.parse(JSON.stringify(restored.world)));
}
{
 const THREE=createRequire(import.meta.url)('./public/party-three.js');
 const noop=()=>{},ctx=new Proxy({createRadialGradient:()=>({addColorStop:noop})},{get:(o,k)=>o[k]??noop});
 const sandbox={THREE,PartyCore:C,document:{createElement:()=>({getContext:()=>ctx})}};sandbox.window=sandbox;
 runInNewContext(readFileSync('public/party-art.js','utf8').replace('window.PartyArt={','window.PartyArt={arenaTools,'),sandbox);
 const root=new THREE.Group(),frame=game.art(root,sandbox.PartyArt.arenaTools);
 const world=room(12,true).world;
 frame(world,0,-1);assert.equal(root.getObjectByName('contact51').count,12)
}
// A single press or unattended alternating button presses cannot
// complete a race. A beginner steering every 600ms can finish unaided.
for(const n of [1,4,12])for(const mirror of [-1,1]){
 const coast=room(n),swarm=room(n),drive=room(n);
 for(const s of [coast,swarm,drive]){
  s.world.play.mirror=mirror;
  for(let i=0;i<n;i++)push(s,i,0)
 }
 step(coast,60000);
 for(let t=0;t<60000;t+=600){
  for(let i=0;i<n;i++){
   const p=drive.world.b[i];
   if(!p.finishMs)C.drive(drive.world,i,[Math.max(-1,Math.min(1,-p.x*.25)),0]);
   push(swarm,i,swarm.world.b[i].item?1:0)
  }
  step(drive,600);step(swarm,600)
 }
 for(const s of [coast,swarm])assert(s.world.b.every(p=>!p.finishMs&&p.distance>200));
 assert(drive.world.b.every(p=>p.finishMs>35000&&p.finishMs<60000))
}
{
 const s=room(2),w=s.world,[a,b]=w.b;
 step(s,3000);
 driveAt(a,95);driveAt(b,95,2);
 push(s,0,0,.42);push(s,1,0);
 step(s,850);
 assert(a.boost>b.boost&&b.boost>0);
 assert.equal(a.flash,'Perfect drift!','a driver carving a bend earns a longer boost');
 step(s,1800);
 driveAt(a,95,0);
 assert.equal(game.hint(w,0),'Steer right  »')
}
// Same airborne tap reaches the room before or after touchdown. A
// release packet must never recast it as a second stunt or drift.
for(const lag of [0,150,250]){
 const s=room(2),w=s.world,[p]=w.b;
 driveAt(p,158.75,-1.85);step(s);
 assert(p.lift>w.t);
 step(s,600);assert.equal(game.labels(w,0)[0],'Trick!');
 const at=w.at-w.born;
 if(lag)step(s,lag);
 C.drive(w,0,[0,0],'skill',at,0);
 assert.equal(p.flipFor,p.lift);assert.equal(p.flipAt,at/1000);
 C.drive(w,0,[0,0],'skill',at,0);
 step(s,300);assert.equal(p.landedTrick,p.lift);
 assert(p.boost>.63);assert.equal(p.flash,'Trick boost!');
 assert(!p.charge)
}
// A drift requested on the lit exit of a bend still registers if the
// packet trails the driver. The grace interval is bounded by 250ms.
for(const lag of [0,50,100,150,200,250]){
 const s=room(1),w=s.world,p=w.b[0];
 step(s,5000);driveAt(p,119+28*lag/1000);
 C.drive(w,0,[.25,0],'skill',5000-lag,0);
 assert(p.charge,'missed drift at '+lag+'ms');
 assert.equal(p.distance,119+28*lag/1000)
}
{
 const s=room(1),w=s.world,p=w.b[0];
 step(s,5000);driveAt(p,133.5);
 C.drive(w,0,[0,0],'skill',4600,0);
 assert(!p.charge,'a stale straightaway tap must not grant a drift')
}
// A steering thumb can trim a drift from the inside line without hitting
// the wall. Both mirrored tracks and a 200ms link award the same tiers.
for(const direction of [-1,1])for(const lag of [0,200]){
 const times=[],speeds=[];
 for(const [tier,hold] of [[1,500],[2,1000],[3,1450]]){
  const s=room(1),w=s.world,p=w.b[0];
  w.play.mirror=direction;step(s,3000+lag);
  driveAt(p,67+28*lag/1000,2*direction);
  const key=(k,at)=>C.drive(w,0,[direction*.5,0],'skill',3000+at,k);
  key(0,0);step(s,250);key(2,250);step(s,hold-250);
  assert(p.held&&p.charge&&p.yaw*direction>.4&&p.slide>.8);
  key(3,hold);step(s,50);
  assert(!p.charge&&p.turbo===tier&&p.boost>0&&Math.abs(p.x)<4.02);
  assert.equal(p.turboAt,w.t);
  times.push(p.boost);step(s,400);speeds.push(p.speed)
 }
 assert(times[0]<times[1]&&times[1]<times[2]);
 assert(speeds[0]<speeds[1]&&speeds[1]<speeds[2])
}
{
 const s=room(1),w=s.world,p=w.b[0];
 driveAt(p,71);push(s,0,0,.3);step(s,250);push(s,0,2,.3);
 step(s,1600);
 assert(!p.charge&&p.turbo===3,'lost release cannot hold an endless drift');
 const turboAt=p.turboAt;push(s,0,3);step(s,200);
 assert.equal(p.turboAt,turboAt,'late release cannot cash out twice')
}
{
 const s=room(2),w=s.world,[a,b]=w.b;
 step(s,40000);
 driveAt(a,1439.298,-1);driveAt(b,1199,1);
 a.lapMs=19730;step(s);
 assert.equal(a.finishMs,40030);
 assert.equal(game.result(a.score),'40.03s');
 assert.equal(game.clock(w,0,w.born+45030),'0:40.03');
 assert.equal(game.clock(w,-1,w.born+45030),'0:45.03');
 assert.equal(game.deadline(w),w.born+52030);
 assert.equal(game.banner(w),'Finish in 12s!');
 assert.equal(game.result(0),'DNS');
 assert.equal(game.result(1999),'99% done');
 // Two drivers on either side of the cutoff within the same tick.
 for(const [gap,finishes] of [[.56,true],[1.12,false]]){
  const copy=structuredClone(s),world=copy.world,p=world.b[1];
  world.at=world.born+52000;world.t=52;
  driveAt(p,1440-gap,0);step(copy,50);
  assert(world.play.finished);
  assert.equal(p.finishMs!=null,finishes);
  assert.equal(game.clock(world,-1,world.at),'0:52.03')
 }
 w.play.first=53;assert.equal(game.deadline(w),w.born+60000)
}
{
 const s=room(2),w=s.world,[a,b]=w.b;
 driveAt(a,30,0);driveAt(b,29.99,.2);
 step(s);assert(!b.drafting&&b.speed===a.speed);
 driveAt(b,28,.2);step(s);assert(b.drafting&&b.speed>a.speed)
}
{
 const s=room(2),w=s.world,p=w.b[0];
 driveAt(p,84);s.now=w.at;
 const motion=C.motion();motion.accept(s,s.now,0,false);
 motion.input(s.now,[.5,0],1,'skill',0,s.now);
 const pose=motion.frame(s.now+100)[0];
 assert(pose.yaw>.1&&pose.slide>.3&&!p.charge&&!p.score);
 assert.equal(pose.distance,undefined,'visual prediction never crosses a finish line')
}
// Inspect the dedicated driver's view and broadcast using their actual
// paint commands. The TV cut must not change the simulation or seat IDs.
const seen=new Set();
function draw(...args){
 for(const v of args)if(typeof v==='number'&&!Number.isFinite(v))throw Error('nonfinite road coordinate');
 if(typeof args[0]==='string')seen.add(args[0])
}
const canvas=(width,height)=>{
 const ctx={canvas:{width,height},createLinearGradient:()=>({addColorStop:draw})};
 for(const key of ['save','restore','moveTo','lineTo','closePath','beginPath','stroke','strokeRect','fill','fillRect','fillText','scale','roundRect','ellipse','arc','rotate','translate'])ctx[key]=draw;
 return {width,height,getContext:()=>ctx}
};
const devices=[canvas(1920,800),canvas(390,470),canvas(840,221)];
{
 const s=room(12),w=s.world,screen=devices[0],ctx=screen.getContext(),tags=[];
 ctx.fillText=(text,x,y)=>{if(/^#\d+$/.test(text)&&x<screen.width*.10)tags.push(y);draw(text,x,y)};
 game.drawRace(screen,w,-1,s.people,false);
 assert(seen.has('START')&&!seen.has('LAP 2'));
 assert.equal(tags.length,12);
 assert(Math.min(...tags)>.17*screen.height&&Math.max(...tags)<.83*screen.height);
 ctx.fillText=draw;
 C.drive(w,1,[.93,0]);step(s,300);C.drive(w,1,[0,0]);step(s,300);
 assert(w.b[1].started&&w.b[1].speed>0&&w.b[1].distance>0&&!w.b[0].started)
}
{
 const s=room(2),w=s.world,[a,b]=w.b;
 step(s,3000);
 driveAt(a,21,0);driveAt(b,21.6,2);
 Object.assign(a,{speed:36,boost:.5});b.speed=18;
 step(s);
 assert(!a.pass,'the opening grid must not spam the broadcast');
 driveAt(a,76,0);driveAt(b,76.6,2);a.speed=36;b.speed=18;
 step(s);
 assert.equal(a.pass.other,1);assert.equal(w.play.pass.i,0);
 const labels=(seat,display)=>{
  seen.clear();game.drawRace(devices[display],w,seat,s.people,false);
  return [...seen].join('|')
 };
 assert.match(labels(-1,0),/Guest 0 takes the lead/);
 assert.match(labels(0,1),/In the lead!/);
 assert.match(labels(1,1),/YOU #2/);
 step(s,1350);
 driveAt(a,313,0);driveAt(b,310,2);
 assert.match(labels(-1,0),/Green shortcut/);
 assert.match(labels(0,1),/Green shortcut  ↗/);
 w.play.mirror=-1;
 assert.match(labels(1,1),/↖  Green shortcut/);
 assert.doesNotMatch(labels(0,1),/In the lead!/)
}
// A finished driver sees both splits, then follows an active rival.
{
 const s=room(2),w=s.world,[a,b]=w.b;
 step(s,40000);driveAt(a,1439.3);a.lapMs=20150;driveAt(b,1240,1);
 step(s);seen.clear();game.drawRace(devices[1],w,0,s.people,false);
 assert(seen.has('L1  20.15s    L2  '+((a.finishMs-a.lapMs)/1000).toFixed(2)+'s'));
 step(s,2450);seen.clear();game.drawRace(devices[1],w,0,s.people,false);
 assert(seen.has('Watching #2')&&seen.has('You · '+game.result(a.score)));
 assert(!seen.has('YOU #2'))
}
let frames=0;
for(const n of [1,2,3,4,5,6,7,8,9,10,11,12]){
 const s=room(n,true),w=s.world;w.play.mirror=n%2?1:-1;
 const previous=w.b.map(()=>0);
 for(let j=0;j<60&&!w.play.finished;j++){
  step(s,1000);
  w.b.forEach((p,i)=>{
   assert(p.x>=-4.65&&p.x<=4.65&&p.distance>=previous[i]&&p.distance<=1440);
   previous[i]=p.distance
  });
  if((j%7===0||j===42)&&[1,4,12].includes(n)){
   const original=JSON.stringify(w);
   for(let k=0;k<3;k++){
    const view={...w,visualT:w.t+.125};
    game.drawRace(devices[k],view,k===0?-1:n-1,s.people,k===2);
    frames++
   }
   game.fallback(devices[0].getContext(),w,()=>[10,40,7]);
   assert.equal(JSON.stringify(w),original)
  }
 }
 assert(w.play.finished&&w.play.first>30&&w.play.first<56);
 assert(w.b.every(p=>p.finishMs!=null||p.distance>1080));
}
assert([...seen].some(t=>t.endsWith(' KM/H'))&&seen.has('LAP 2/2')&&seen.has('FINISH'));
assert([...seen].some(s=>s.includes('Guest')));
console.log('Road Rage passed 1–12 drivers, steering, drift, items, shortcuts, finishes, rejoin and '+frames+' chase and broadcast frames.');
