import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-motion.js';
const C=globalThis.PartyCore,F=C.festival;
const make=n=>({people:Array.from({length:n},(_,i)=>({name:'Seat '+i,char:i})),input:{}});
// Position fixtures represent players who have moved, then let go.
function join(w,...seats){
 for(const i of seats){C.drive(w,i,[1,0]);C.drive(w,i,[0,0])}
}
const at=(p,v)=>Object.assign(p,{x:v.x,z:v.z,vx:0,vz:0});
const center=i=>({x:(i%3-1)*3.4,z:(Math.floor(i/3)-1)*2.6});
// Shared first arrival, late shelter, exposed player, and a mid-round departure.
{
 const s=make(5),w=C.world(s,30,1000),[a,b,c,d,e]=w.b;
 join(w,0,1,2,3,4);
 const f=w.play.flowers[0];
 at(a,{...f,x:f.x-.43});at(b,{...f,x:f.x+.43});
 for(const [i,p] of [c,d,e].entries())at(p,{x:i-1,z:0});
 C.tick(s,1300);assert.deepEqual(f.first,[0,1]);
 C.tick(s,4700);
 at(a,{...f,x:f.x-.44});at(b,{...f,x:f.x+.44});
 at(c,{...f,z:f.z+.8});at(d,{x:0,z:0});at(e,w.play.flowers[1]);
 s.people[4].left=true;
 C.tick(s,5000);
 assert.deepEqual(w.b.map(p=>p.score),[3,3,2,0,0]);
 assert.equal(d.squash,.54);
 C.tick(s,5750);
 assert.equal(w.play.round,2);assert.equal(d.dizzy,0);
 C.drive(w,3,[1,0],'skill');assert.ok(d.boost>0);
 const x=d.x;C.tick(s,5950);assert.ok(d.x>x+1);
}
// A foamy crest crosses both ways. The center is exposed, the stationary
// flowers shield, and dashing through the line consumes this wave safely.
for(const dir of [-1,1]){
 const game=F.games[30],s=make(6),w=C.world(s,30,1000),a=w.play;
 assert.equal(a.flood,null);
 C.tick(s,5750);assert.equal(a.round,2);
 a.angle=0;a.drift=0;a.flood.dir=dir;game.before(w);
 const [open,safe,dash,guard,gone,late]=w.b;
 join(w,0,1,2,3,4,5);
 at(open,{x:0,z:0});at(safe,a.flowers[0]);at(dash,{x:0,z:1.4});
 at(guard,{x:0,z:-1.4});guard.guardUntil=a.flood.end;
 at(gone,{x:0,z:2.5});s.people[4].left=true;
 at(late,{x:0,z:-2.7});
 assert.match(game.banner(w),dir===1?/WAVE →/:/← WAVE/);
 assert.match(game.hint(w,-1),/wave/);assert.match(game.hint(w,1),/block/);
 const mid=w.born+Math.round((a.flood.start+a.flood.end)*500);
 C.tick(s,mid-110);assert.ok(!open.floodSeen);
 C.drive(w,2,[-dir,0],'skill');
 // A TV predicts half the round-trip time and a phone the full one.
 // Compare both views and a JSON rejoin against the authoritative room.
 const rejoin=JSON.parse(JSON.stringify(s)),origin=w.at;
 const previews=[-1,0].map(me=>{
  const m=C.motion(),view=structuredClone({me,world:w,people:s.people,now:w.at});
  m.accept(view,0,200,false);
  return m.frame(me<0?300:200)
 });
 C.tick(s,origin+400);C.tick(rejoin,w.at);
 assert.deepEqual(rejoin.world.b,w.b);
 for(const poses of previews)poses.forEach((p,i)=>assert.ok(F.len(p,w.b[i])<1e-6));
 assert.equal(open.floodHit,2);assert.ok(open.x*dir>1&&open.x*dir<1.6);
 assert.ok(!open.dizzy&&!open.wait&&!open.shoveAt);
 for(const p of [dash,guard]){
  assert.equal(p.floodSeen,2);assert.equal(p.floodHit,undefined)
 }
 assert.equal(gone.floodSeen,undefined);assert.equal(safe.x,a.flowers[0].x);
 assert.equal(late.floodHit,2);assert.ok(late.hit);
 C.drive(w,5,[-dir,0],'skill');
 assert.equal(late.hit,0);assert.ok(late.boost);
 const x=late.x;
 C.tick(s,w.at+100);assert.ok((x-late.x)*dir>.4);
 at(open,{x:0,z:0});
 if(safe.floodSeen===2)at(safe,{x:0,z:2.7});
 C.tick(s,w.born+Math.round(a.flood.end*1000));
 assert.equal(open.x,0);assert.equal(safe.floodSeen,2);
 assert.equal(safe.floodHit,undefined);assert.equal(safe.x,dir===1?a.flowers[0].x:0);
 assert.equal(open.score,0);
 C.drive(w,0,[0,0],'skill');C.tick(s,w.born+Math.round(a.end*1000));
 assert.ok(open.prize>=2,'room for a comeback after the crest has passed')
}
// A mistimed boogie does not score. On the correct tile it moves rivals only
// once per cooldown. An early Boogie does not lock in the gold bonus.
{
 const s=make(4),w=C.world(s,31,1000),[a,b,c,d]=w.b,beat=w.play;
 join(w,0,1,2,3);
 const pads=beat.types.flatMap((v,j)=>v===beat.cue?[center(j)]:[]);
 const wrong=center(beat.types.findIndex(k=>k!==beat.cue));
 at(d,wrong);C.use(w,3,'skill');assert.equal(d.danced,false);
 at(a,pads[0]);at(b,{...pads[0],x:pads[0].x+.91});
 C.use(w,0,'skill');assert.equal(b.vx,0);
 C.tick(s,1150);assert.ok(b.vx>0);
 const hit=b.vx;C.use(w,0,'skill');assert.equal(b.vx,hit);
 C.tick(s,1300);assert.ok(a.danced);
 at(b,pads[1]);at(c,pads[2]);C.use(w,2,'skill');
 at(c,wrong);at(d,{...wrong,x:wrong.x+.82});
 C.tick(s,4650);
 assert.deepEqual(w.b.map(p=>p.score),[2,2,0,0]);
 assert.ok(c.air>0);
 const old=beat.types,prev=beat.cue;
 C.tick(s,5300);assert.equal(beat.round,2);assert.ok(!a.danced);
 assert.notEqual(beat.cue,prev);
 assert.ok(beat.types.every((k,j)=>k!==beat.cue||old[j]!==prev))
}
// One dash can only displace a single opponent and cannot farm the same
// player. Shelter counts change on the fourth and final showers.
{
 const s=make(4),w=C.world(s,30,1000);
 const [a,b,c,d]=w.b;
 at(a,{x:-1,z:0});at(b,{x:0,z:0});at(c,{x:1,z:0});at(d,{x:2,z:0});
 C.drive(w,0,[1,0],'skill');C.tick(s,1050);
 assert.ok(b.hit&&b.vx>0&&a.bumped);
 C.tick(s,1300);assert.ok(!c.hit&&!d.hit)
}
for(const g of [30,31])for(let n=1;n<=12;n++){
 const game=F.games[g],s=make(n);
 C.lobby(s,1000);assert.ok(C.intro(s,g,1000));C.update(s,s.until);
 assert.equal(s.phase,'action');
 assert.equal(s.until-s.since,1000*game.seconds);
 const w=s.world,copy=structuredClone(s);
 let lastWave;
 // Identical inputs after sleep or a lost poll still resolve every wave.
 C.tick(copy,copy.until);
 let count=0,last=10;
 while(w.at<s.until){
  C.tick(s,w.at+50);
  const a=w.play;
  if(a.result&&a.round!==count){
   assert.equal(a.round,++count);assert.ok(a.span<last);last=a.span;
   if(g===30){
    assert.equal(a.flowers.length,count%4===0?1:n>=9?3:2);
    if(count>1){
     const wave=a.flood;
     assert.ok(wave.start-a.start>=.599&&a.end-wave.end>=.749);
     assert.ok(w.b.every(p=>p.floodSeen===count));
     if(lastWave){
      assert.equal(wave.dir,-lastWave.dir);
      assert.ok(wave.end-wave.start<lastWave.end-lastWave.start)
     }
     lastWave=wave
    }
   }
   else {
    assert.equal(a.types.filter(k=>k===a.cue).length,count<5?3:count<8?2:1);
    if(count===9)assert.equal(a.types[4],a.cue)
   }
   // A closest-center tie break can award one extra point on the last dance.
   const bonus=g===31&&count===9&&a.decided;
   assert.ok(w.b.every((p,i)=>{
    if(p.out||p.prize<0)return false;
    if(g===31)return p.prize<=3||bonus&&p.locked&&p.centerGap!=null&&p.prize===4;
    if(p.prize<2)return true;
    const shelter=a.flowers.findIndex(f=>F.len(p,f)<=a.radius);
    return shelter>=0&&p.prize===2+Number(a.flowers[shelter].first.includes(i))+
     Number(p.aimedGold===shelter)+Number(p.defended===shelter)
   }));
   for(const i of [-1,0,n-1]){
    const v=C.snapshot(s,i,false,w.at);
    assert.ok(game.banner(v.world));assert.ok(game.hint(v.world,i));
    assert.equal(v.world.play.round,count)
   }
  }
 }
 assert.equal(count,g===30?8:9);
 assert.deepEqual(copy.world.b,w.b);
 C.update(s,s.until);assert.equal(s.phase,'done');
 const maxScore=count*(g===30?5:3)+Number(g===31&&!!w.play.decided);
 assert.ok(s.start.every(p=>Number.isInteger(p.score)&&p.score>=0&&p.score<=maxScore));
}
// Drive a real seat by steering at the most accessible shelter or lit panel.
for(const g of [30,31]){
 const s=make(12),w=C.world(s,g,1000),p=w.b[0];
 while(w.t<F.games[g].seconds){
  const a=w.play;
  const choices=g===30?a.flowers:a.types.flatMap((v,j)=>v===a.cue?[center(j)]:[]);
  const goal=choices.reduce((r,v)=>F.len(r,p)<F.len(v,p)?r:v);
  C.drive(w,0,[goal.x-p.x,goal.z-p.z],!a.result&&a.end-w.t<.48?'skill':null);
  C.tick(s,w.at+50)
 }
 assert.ok(p.score>=(g===30?16:24));
}
// No-stick Dash guides the first run, even with a neutral network poll.
// Moving the stick takes over immediately.
{
 const s=make(1),w=C.world(s,30,1000),p=w.b[0],a=w.play;
 at(p,{x:0,z:0});C.drive(w,0,[0,0],'skill');
 const f=a.flowers[p.flower];assert.equal(a.drift,0);
 C.tick(s,1200);C.drive(w,0,[0,0]);C.tick(s,1800);
 assert.ok(F.len(p,f)<a.radius);
 C.tick(s,5000);assert.equal(p.score,3);
 C.tick(s,5750);C.drive(w,0,[0,0],'skill');
 C.drive(w,0,[1,0]);C.tick(s,5800);assert.equal(p.guideUntil,0)
}
// A last instant slip keeps one point with no full-match bonus.
{
 const s=make(1),w=C.world(s,31,1000),p=w.b[0],a=w.play;
 join(w,0);
 at(p,center(a.types.indexOf(a.cue)));C.tick(s,4550);
 at(p,center(a.types.findIndex(k=>k!==a.cue)));C.tick(s,4650);
 assert.equal(p.score,1);assert.equal(p.prize,1);
 C.tick(s,4950);assert.equal(p.score,1)
}
// A stationary spawn cannot claim a bonus. Once someone has steered,
// standing still remains a legitimate way to hold the exact same spot.
for(const g of [30,31]){
 const s=make(2),w=C.world(s,g,1000),q=w.play;
 const goal=g===30?q.flowers[0]:center(q.types.indexOf(q.cue));
 at(w.b[0],{x:goal.x-.45,z:goal.z});
 at(w.b[1],{x:goal.x+.45,z:goal.z});
 C.drive(w,0,[0,0]);join(w,1);
 C.tick(s,w.born+q.end*1000);
 assert.deepEqual(w.b.map(p=>p.score),[0,g===30?3:2]);
 if(g===30)assert.deepEqual(q.flowers[0].first,[1])
}
// A drive and a discrete skill are separate writes in the multiplayer
// worker. A neutral follow-up poll must not lose the hit or the score.
function tap(w,i){
 C.drive(w,i,[0,0]);C.use(w,i,'skill');C.drive(w,i,[0,0])
}
// Put the shelter against the east wall, where a straight shove would
// trap the target on the gold. The impact glances along the boundary.
function wall(){
 const s=make(2),w=C.world(s,30,1000),[p,q]=w.b;
 w.play.angle=0;F.games[30].before(w);
 const f=w.play.flowers[0];
 at(p,{...f,x:f.x-.45});at(q,{...f,x:f.x+.45});
 return {s,w,p,q,f}
}
{
 const {s,w,p,q,f}=wall(),g=F.games[30];
 join(w,1);
 assert.equal(g.target(w,0),q);assert.match(g.hint(w,0),/bump/i);
 tap(w,0);assert.equal(p.started,true);
 C.tick(s,1050);
 assert.equal(q.shoveBy,0);assert.ok(p.bumped);assert.equal(q.guardUntil,w.t+.88);
 assert.equal(g.target(w,0),undefined);
 assert.equal(w.fx.filter(fx=>fx.kind==='bump').length,1);
 const rejoined=JSON.parse(JSON.stringify(s));
 C.tick(s,1300);C.tick(rejoined,1300);
 assert.equal(rejoined.world.b[1].z,q.z);
 assert.ok(F.len(p,f)<w.play.radius&&F.len(q,f)>w.play.radius);
 assert.ok(q.x<=4.65&&Math.abs(q.z)<=3.4);
 assert.equal(p.score+q.score,0);
 assert.match(g.hint(w,1),/back in/i);
 tap(w,1);C.tick(s,1900);
 assert.ok(F.len(q,f)<w.play.radius);
 C.tick(s,5000);
 assert.equal(q.score,2);assert.equal(q.out,false)
}
// Move through the rival's feet to claim the ring. A shielded rival
// cannot be hit again until they have had a chance to recover.
{
 const {s,w,p,q,f}=wall();
 at(p,{x:f.x-2.42,z:0});at(q,f);join(w,1);
 C.drive(w,0,[1,0],'skill');C.tick(s,1300);
 C.drive(w,0,[0,0]);C.tick(s,1500);
 assert.ok(F.len(p,f)<w.play.radius&&F.len(q,f)>w.play.radius);
 assert.equal(q.shoveBy,0);
 const guard=q.guardUntil;
 at(q,f);p.wait=0;
 assert.equal(F.games[30].target(w,0),undefined);
 tap(w,0);C.tick(s,1700);
 assert.equal(q.guardUntil,guard);assert.equal(w.fx.filter(fx=>fx.kind==='bump').length,1)
}
// An empty neutral shove never renews movement or grants tackle immunity.
// A nearby rival can still act, and a real Dash remains available off gold.
{
 const {s,w,p,q}=wall();
 at(q,{x:0,z:0});
 tap(w,0);
 assert.equal(p.wait,.5);
 assert.ok(!p.boost&&!p.guideUntil&&!p.guardUntil);
 C.tick(s,1550);assert.equal(p.wait,0);
 tap(w,1);assert.ok(q.boost&&q.guideUntil>w.t)
}
// Simultaneous counter-dashes are a fair block even when seat order flips.
for(const first of [0,1]){
 const {s,w,p,q}=wall();
 tap(w,first);tap(w,1-first);assert.equal(p.wait,q.wait);C.tick(s,5000);
 assert.ok(!w.fx.some(fx=>fx.kind==='bump'));
 assert.deepEqual([p.score,q.score],[3,3])
}
// Losing the ring in the last fraction of a second softens the miss.
// There is no extra point merely for hitting a rival.
for(const late of [false,true]){
 const {s,w,p,q}=wall();
 join(w,0,1);C.tick(s,late?4650:4350);tap(w,0);C.tick(s,5000);
 assert.equal(p.score,3);assert.equal(q.score,late?1:0);
 assert.equal(w.play.safe,1);
 if(late)assert.match(F.games[30].hint(w,1),/Close! \+1/);
 C.tick(s,5750);assert.equal(w.play.round,2);assert.equal(q.lastDryHit,null);
 assert.equal(q.dizzy,0);assert.equal(q.out,false)
}
// One neutral Boogie moves nearby rivals off the lit pad and keeps
// the dancer on it. A protected dancer survives the same pulse.
{
 const s=make(4),w=C.world(s,31,1000),[p,q,r,h]=w.b;
 Object.assign(w.play,{cue:0,types:[0,1,2,2,0,1,1,2,0]});
 at(p,{x:0,z:0});at(q,{x:1,z:0});at(r,{x:0,z:-1});at(h,{x:-1,z:0});
 join(w,1,2,3);C.tick(s,4400);h.guardUntil=4;
 assert.match(F.games[31].hint(w,0),/bump/i);
 tap(w,0);C.tick(s,4650);
 assert.equal(p.started,true);assert.ok(q.x>1.7&&r.z< -1.3);
 assert.equal(h.x,-1);assert.equal(w.fx.filter(fx=>fx.kind==='bump').length,2);
 assert.deepEqual(w.b.map(a=>a.score),[3,1,1,2])
}
// The same visual beat drives the TV, the phones and the canvas fallback.
// Nobody has to read a target or compare a symbol with another tile.
{
 const s=make(2),w=C.world(s,31,1000),a=w.play,g=F.games[31];
 assert.doesNotMatch(JSON.stringify(g.lesson()),/match|symbol/i);
 assert.match(g.hint(w,-1),/spotlight/i);
 for(const beat of [3,2,1,0]){
  const frame={...w,visualT:a.drop-beat*.4},fills=[];
  const ctx=new Proxy({fillRect(){fills.push(this.fillStyle)}},{get:(o,k)=>o[k]??(()=>{})});
  assert.equal(g.beat(frame),beat);
  assert.ok(g.banner(frame).endsWith(beat?String(beat):'BOOGIE!'));
  g.fallback(ctx,frame,(x,z)=>[x,z,1]);
  assert.equal(fills.length,9);
  assert.deepEqual(fills.map(c=>c===(beat?'#32eedc':'#ffc42c')),a.types.map(c=>c===a.cue))
 }
}
// Opposite input order and a two-tick delivery gap both give the
// second dancer enough time to block. A rejoin must preserve that window.
for(const first of [0,1])for(const lag of [0,100]){
 const s=make(2),w=C.world(s,31,1000),a=w.play;
 const spot=center(a.types.indexOf(a.cue,3));
 const go=w.born+Math.round(a.drop*1000);
 C.tick(s,go);
 at(w.b[0],{...spot,x:spot.x-.46});at(w.b[1],{...spot,x:spot.x+.46});
 tap(w,first);C.tick(s,go+lag);
 const recovered=JSON.parse(JSON.stringify(s));
 for(const room of [s,recovered]){
  tap(room.world,1-first);C.tick(room,go+400);
  assert.ok(room.world.b.every(p=>p.locked&&p.pose&&p.shoveAt==null));
  assert.ok(!room.world.fx.some(e=>e.kind==='bump'));
  C.tick(room,w.born+Math.round(a.end*1000));
  assert.deepEqual(room.world.b.map(p=>p.score),[3,3])
 }
 assert.deepEqual(recovered.world.b,w.b)
}
// A gold pulse reaches farther, stays where it was launched and only
// hits once. Steering away cannot drag it through the crowd.
for(const gold of [false,true]){
 const s=make(3),w=C.world(s,31,1000),[p,q,r]=w.b;
 Object.assign(w.play,{cue:0,types:[0,1,2,2,0,1,1,2,0]});
 C.tick(s,w.born+Math.round(w.play.drop*1000)-(gold?0:500));
 at(p,{x:0,z:0});at(q,{x:2,z:0});at(r,{x:-2.45,z:0});
 C.drive(w,0,[-1,0],'skill');
 C.tick(s,w.at+100);assert.equal(q.shoveAt,undefined);
 assert.ok(p.x<-.3);assert.equal(p.pulseX,0);
 C.tick(s,w.at+300);
 assert.equal(q.shoveBy,gold?0:undefined);
 assert.equal(r.shoveBy,undefined);
 assert.equal(w.fx.filter(e=>e.kind==='bump').length,Number(gold))
}
// Old room snapshots already applied the hit immediately and carry no
// launch position. Resuming one cannot hit everyone or corrupt an axis.
{
 const s=make(3),w=C.world(s,31,1000),p=w.b[0];
 Object.assign(p,{pulse:w.t,pose:1,danced:true});
 delete p.pulseX;delete p.pulseZ;
 C.tick(s,w.at+400);
 assert.ok(w.b.every(b=>b.shoveAt==null&&Number.isFinite(b.x+b.z)))
}
// An outside corner is a playable part of the dance floor. A camper
// cannot use the outer wall to nullify every nearby Boogie.
{
 const s=make(2),w=C.world(s,31,1000),[p,q]=w.b;
 Object.assign(w.play,{cue:0,types:[0,1,2,2,0,1,1,2,0]});
 at(p,{x:3.8,z:2.55});at(q,{x:4.65,z:3.4});join(w,1);
 tap(w,0);C.tick(s,1400);
 assert.equal(q.shoveBy,0);assert.ok(q.z<1.3);
 assert.ok(p.x>1.7&&p.z>1.3)
}
// The gold cue is visible before the result. An on-time dancer keeps
// the whole score after a rival bumps them out. No second-wave credit.
{
 const s=make(2),w=C.world(s,31,1000),[p,q]=w.b,game=F.games[31];
 Object.assign(w.play,{cue:0,types:[0,1,2,2,0,1,1,2,0]});
 at(p,{x:0,z:0});at(q,{x:3.5,z:0});
 C.tick(s,3900);assert.match(game.banner(w),/BOOGIE/);
 C.drive(w,0,[0,0],'skill');assert.ok(p.locked);
 C.tick(s,4200);
 at(q,{x:.71,z:0});C.drive(w,1,[0,0],'skill');
 C.tick(s,4650);assert.ok(p.x< -1.7);
 assert.deepEqual(w.b.map(x=>x.score),[3,3]);
 C.tick(s,5300);assert.equal(p.locked,false)
}
console.log('Puddle Panic and Disco Stampede passed at 1–12 seats, including neutral shoves, recovery, walls, counter-dashes and late saves.');
// After the tutorial shower, neutral shoves are marked on the last beat.
// An early contested jab spends this opportunity but leaves manual movement.
for(const early of [false,true]){
 const {s,w,p,q}=wall(),g=F.games[30];
 join(w,0,1);C.tick(s,5750);assert.equal(w.play.round,2);
 const a=w.play;a.angle=0;a.drift=0;g.before(w);
 const f=a.flowers[0];
 at(p,{...f,x:f.x-.45});at(q,{...f,x:f.x+.45});
 assert.equal(g.target(w,0),undefined);assert.match(g.hint(w,0),/Wait for BUMP/);
 if(early){
  tap(w,0);assert.ok(p.wait>1&&!p.boost);
  assert.equal(p.tag,'Too soon!');assert.equal(p.bumpWave,2)
 }
 C.tick(s,w.born+Math.round(a.end*1000)-900);
 assert.match(g.banner(w),/BUMP/);
 assert.equal(g.target(w,0),early?undefined:q);
 assert.equal(g.action(w,0),early?'Used':'Bump!');
 tap(w,0);C.tick(s,w.at+250);
 assert.equal(q.shoveBy,undefined,'visible warning before contact');
 if(!early)assert.equal(g.action(w,1),'Block!');
 C.tick(s,w.at+100);
 assert.equal(q.shoveBy,early?undefined:0);
 assert.equal(p.bumpWave,2);
 C.tick(s,w.born+Math.round(a.end*1000));
 assert.equal(a.safe,early?2:1)
}
// The assisted return homes in without turning every recovery into a hit.
{
 const {s,w,p,q}=wall();
 join(w,1);C.tick(s,5750);
 w.play.angle=0;w.play.drift=0;F.games[30].before(w);
 const f=w.play.flowers[0];
 at(q,{...f,x:f.x-.65});at(p,{...f,x:f.x-2});
 tap(w,0);C.tick(s,w.at+750);
 assert.ok(F.len(f,p)<=w.play.radius);
 assert.equal(q.shoveBy,undefined);assert.ok(!w.fx.some(fx=>fx.kind==='bump'))
}

// Tied leaders can settle the dance on the last beat. Only a locked
// pose counts. Moving after the tap does not change the saved distance.
for(const equal of [true,false]){
 const s=make(2),w=C.world(s,31,1000),a=w.play,game=F.games[31];
 while(a.round<9)C.tick(s,w.at+50);
 C.tick(s,w.born+Math.round(a.end*1000)-300);
 assert.match(game.banner(w),/Center/);
 const [p,q]=w.b;
 at(p,{x:equal?-.95:-.80,z:0});at(q,{x:equal?.95:1.08,z:0});
 tap(w,0);tap(w,1);
 at(p,{x:-2,z:0});at(q,{x:0,z:0});
 C.tick(s,w.at+300);
 assert.deepEqual(w.b.map(p=>p.score),equal?[3,3]:[4,3]);
 if(!equal)assert.match(game.banner(w),/bonus/);
 C.tick(s,w.at+100);
 assert.deepEqual(w.b.map(p=>p.score),equal?[3,3]:[4,3])
}

// A manual dash must point down the lane, reach the interior and hold
// that flower at splash. A rescue still reaches gold without the extra.
for(const mode of ['aim','assist','veer','miss','switch']){
 const s=make(1),w=C.world(s,30,1000),p=w.b[0],a=w.play,g=F.games[30];
 a.angle=0;g.before(w);at(p,{x:.64,z:0});
 const stick=mode==='assist'?[0,0]:mode==='miss'?[0,1]:[1,0];
 C.drive(w,0,stick,'skill');
 if(mode==='veer'||mode==='miss')C.drive(w,0,mode==='veer'?[0,1]:[1,0]);
 C.tick(s,1350);C.drive(w,0,[0,0]);C.tick(s,1850);
 const aimed=['aim','switch'].includes(mode);
 assert.equal(p.aimedGold,aimed?0:-1);
 assert.equal(p.score,0);
 if(mode==='switch')at(p,a.flowers[1]);
 if(mode==='veer')at(p,a.flowers[0]);
 const restored=JSON.parse(JSON.stringify(s));
 C.tick(s,5000);C.tick(restored,5000);
 assert.equal(p.prize,mode==='aim'?4:3);
 assert.deepEqual(restored.world.b,w.b);
 if(mode==='aim'){
  assert.match(g.hint(w,0),/target.*4/);
  for(const seat of [-1,0])assert.equal(C.snapshot(s,seat,false,w.at).world.b[0].prize,4)
 }
 C.tick(s,5750);assert.equal(p.aimedGold,-1);assert.equal(p.defended,-1)
}
// A timed block rewards both defenders regardless of packet order. Holding
// gold alone cannot get the bonus. A steered recovery works across a rejoin.
for(const first of [0,1]){
 const {s,w,p,q}=wall();
 join(w,0,1);C.tick(s,4250);
 tap(w,first);tap(w,1-first);C.tick(s,5000);
 assert.deepEqual([p.score,q.score],[4,4]);
 assert.match(F.games[30].hint(w,first),/Defended/)
}
{
 const {s,w,q,f}=wall();join(w,0,1);C.tick(s,1850);
 tap(w,0);C.tick(s,2200);assert.ok(q.offGold);
 C.drive(w,1,[f.x-q.x,f.z-q.z]);C.tick(s,2500);C.drive(w,1,[0,0]);
 assert.equal(q.defended,0);assert.equal(q.score,0);
 const restored=JSON.parse(JSON.stringify(s));
 C.tick(s,5000);C.tick(restored,5000);
 assert.equal(q.score,4);assert.deepEqual(restored.world.b,w.b)
}
console.log('Checked aimed dashes, steered recoveries, closing blocks, rejoin and shared results.');

// The eighth light travels into a different square and directly into
// the last dance. TV and Remote follow its actual footprint on every tick.
for(const n of [2,12]){
 const s=make(n),w=C.world(s,31,1000),a=w.play,g=F.games[31];
 while(a.round<8)C.tick(s,w.at+50);
 const origin={...a.light},copy=JSON.parse(JSON.stringify(s));
 assert(Math.abs(origin.z)>1.6);
 while(a.round===8&&w.t<a.drop){
  C.tick(s,w.at+50);C.tick(copy,copy.world.at+50);
  assert.deepEqual(copy.world.play.light,a.light);
  for(const i of [-1,n-1]){
   const snap=C.snapshot(s,i,false,w.at).world;
   const fills=[],ctx=new Proxy({fillRect(x,z){fills.push({x:x+1.63,z:z+1.06})}},{get:(o,k)=>o[k]??(()=>{})});
   g.fallback(ctx,snap,(x,z)=>[x,z,1]);
   assert.equal(fills.length,10);
   assert(F.len(fills.at(-1),a.light)<1e-6)
  }
 }
 assert(F.len(origin,a.light)>3);
 at(w.b[0],origin);at(w.b[1],a.light);
 C.drive(w,0,[0,0],'skill');C.drive(w,1,[0,0],'skill');
 assert(!w.b[0].locked&&w.b[1].locked,'only the sliding light scores');
 C.tick(s,w.born+Math.round(a.end*1000));
 const end={...a.light};
 C.tick(s,w.born+Math.round(a.next*1000));
 assert.equal(a.round,9);assert.deepEqual(a.light,end,'the new dance starts from the same position');
 C.tick(s,w.born+Math.round(a.end*1000)-250);
 assert(F.len(a.light,{x:0,z:0})<1e-6)
}
console.log('Disco sliding finish checked against TV, Remote, restored room and actual Boogie scoring.');
