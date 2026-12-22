import assert from 'node:assert/strict';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,F=C.festival,origin=12000;
function room(g,n,practice=false){
 const s={people:Array.from({length:n},(_,i)=>({char:i,name:C.names[i],bot:practice&&i>0})),sides:Array.from({length:n},(_,i)=>i%2)};
 C.world(s,g,origin);
 return s
}
const act=(w,i)=>C.drive(w,i,[0,0],'skill');
const pads=Array.from({length:9},(_,i)=>({x:(i%3-1)*3.52,z:(Math.floor(i/3)-1)*2.54}));
const interval=(s,t)=>C.tick(s,s.world.at+t);
for(const n of [2,3,4,5,6,7,8,9,10,11,12]){
 for(const g of [32,33]){
  const s=room(g,n),w=s.world;
  const arena=F.games[g];
  assert.ok(arena.hint(w,-1));
  for(let i=0;i<n;i++)assert.ok(arena.hint(w,i));
  for(let tick=0;tick<arena.seconds*20;tick+=4){
   for(let j=0;j<n;j++){
    const i=(tick+j)%n,p=w.b[i],d=w.play.duck;
    const aim=d?pads[d.to]:w.play.cakes.filter(c=>c.up<=w.t).sort((a,b)=>F.len(a,p)-F.len(b,p))[0];
    if(!aim)continue;
    C.drive(w,i,[aim.x-p.x,aim.z-p.z],F.len(p,aim)<1?'skill':null)
   }
   interval(s,200)
  }
  assert.ok(w.play.scores.every(v=>Number.isFinite(v)&&v>=0));
  if(g===32)assert.ok(w.play.scores.every(v=>v>5));
  assert.ok(w.b.every(p=>p.score===w.play.scores[p.team]));
  assert.ok(w.b.every(p=>[p.x,p.z,p.vx,p.vz,p.score].every(Number.isFinite)));
  assert.ok(JSON.stringify(w).length<14000,'Bounded room payload');
  if(g===33){
   assert.equal(w.play.scores[0]+w.play.scores[1],w.play.duck.turn);
   assert.ok(w.play.duck.turn>13,'Duck keeps moving under pressure')
  }
 }
}
// One physical cake has one owner even if different players try to bite at once.
{
 const s=room(32,4),w=s.world,c=w.play.cakes.find(c=>c.gold);
 for(const p of w.b)Object.assign(p,{x:c.x,z:c.z});
 act(w,0);act(w,1);act(w,0);
 assert.deepEqual(w.play.scores,[3,0]);assert.equal(c.by,0);
 assert.ok(c.up>0&&w.b[0].giant>1);
 interval(s,4000);assert.equal(c.up,0)
}
// An extra player cannot earn more points by simply adding a seat.
{
 const s=room(32,5),w=s.world;
 for(let i=0;i<5;i++){
  const c=w.play.cakes.find(a=>!a.gold&&!a.up);
  Object.assign(w.b[i],{x:c.x,z:c.z});act(w,i)
 }
 assert.deepEqual(w.play.scores,[3,3])
}
// With three players the lone defender has the larger ring. A honk 1.04
// units away is deeper in that ring than a rival 1.00 from the center.
// The verdict holds if a non-claimant leaves after the taps arrive.
for(const leave of [false,true]){
 const s=room(33,3),w=s.world;
 Object.assign(w.b[0],{x:1,z:0});
 Object.assign(w.b[1],{x:-1.04,z:0});
 act(w,0);act(w,1);
 assert.equal(w.play.duck.claims.length,2);
 const radius=w.play.duck.claims.find(c=>c.i===1).radius;
 assert.ok(radius>1.51);
 if(leave)s.people[2].left=true;
 interval(s,200);
 assert.deepEqual(w.play.scores,[0,1]);
 assert.equal(w.play.duck.by,1);
 assert.equal(w.play.duck.caughtRadius,radius)
}
// A contender in the closest spot wins even if their tap arrives second.
// Departures cancel queued claims, and only one point can be awarded per catch.
for(const interrupted of [false,true]){
 const s=room(33,6),w=s.world,d=w.play.duck;
 act(w,0);interval(s,110);assert.equal(d.turn,0);
 Object.assign(w.b[0],{x:1,z:0});
 Object.assign(w.b[1],{x:0,z:0});
 act(w,0);act(w,1);interval(s,200);
 assert.equal(d.turn,1);
 assert.deepEqual(w.play.scores,[0,1]);
 assert.ok(w.b[0].vx>0,'Rival is bumped');
 Object.assign(w.b[2],pads[d.to]);act(w,2);assert.equal(d.claims.length,0);
 interval(s,880);
 Object.assign(w.b[2],pads[d.to]);act(w,2);assert.equal(d.claims.length,1);
 if(interrupted)s.people[2].left=true;
 interval(s,Math.ceil((d.claimAt-w.t)*1000)+50);
 assert.equal(d.claims.length,0);
 assert.equal(d.turn,interrupted?1:2);
 assert.equal(w.play.scores[0],+!interrupted);
 interval(s,5000);assert.equal(w.play.scores[0]+w.play.scores[1],d.turn)
}
{
 const s=room(32,4),w=s.world,c=w.play.cakes.find(c=>c.gold);
 for(let i=0;i<3;i++)Object.assign(w.b[i],{x:c.x+i*.35,z:c.z});
 act(w,0);assert.ok(w.b[1].air>0&&w.b[1].vx>0);assert.equal(w.b[2].air,0);
 interval(s,18000);
 assert.ok(w.play.rush&&w.play.cakes.filter(c=>c.gold&&!c.up).length>=6)
}
for(const g of [32,33]){
 const practice=room(g,4,true),w=practice.world;
 interval(practice,18000);
 assert.ok(w.play.scores.every(v=>v>=1),'Bots on both sides must keep playing, even with idle human')
}
// Contact alone eats a cake. An idle player cannot camp on the next refill.
{
 const s=room(32,2),w=s.world,p=w.b[0],c=w.play.cakes[0];
 p.z=c.z;p.x=c.x+.66;C.drive(w,0,[-1,0]);interval(s,50);
 assert.equal(c.by,0);assert.equal(p.score,1);
 C.drive(w,0,[0,0]);interval(s,5000);assert.equal(c.up,0);assert.equal(p.score,1)
}
// Honk slightly before entering the ring and still collect a single point.
{
 const s=room(33,2),w=s.world,p=w.b[0];
 p.z=0;p.x=-1.98;C.drive(w,0,[1,0],'skill');interval(s,400);
 assert.equal(w.play.duck.turn,1);assert.equal(p.score,1);
 interval(s,1600);assert.equal(p.score,1)
}
// An ordinary Bite can knock a rival off a plate without costing a cake.
// Walking over it still earns the same point and leaves opponents alone.
for(const manual of [true,false]){
 const s=room(32,4),w=s.world,[p,rival,mate,far]=w.b;
 const cake=w.play.cakes.find(c=>!c.gold&&Math.abs(c.x)<2&&Math.abs(c.z)<1);
 const {x,z}=cake;
 Object.assign(p,{x:x-.48,z});
 Object.assign(rival,{x:x+.42,z});
 Object.assign(mate,{x:x-.48,z:z+.78});
 Object.assign(far,{x:-4,z:-3});
 assert.match(F.games[32].hint(w,0),/Bite to bump/);
 C.drive(w,0,[1,0],manual?'skill':null);interval(s,50);
 assert.deepEqual(w.play.scores,[1,0]);assert.equal(cake.by,0);
 assert.equal(rival.shoveBy,manual?0:undefined);
 assert.equal(mate.shoveBy,undefined);assert.equal(far.shoveBy,undefined);
 if(manual){
  interval(s,200);
  assert.ok(rival.x>x+1.5);
  assert.ok(rival.guardUntil>w.t);
  assert.equal(w.fx.filter(f=>f.kind==='bump').length,1)
 }
}
// A Bite over an empty plate displaces a rival but never awards points.
// The protected player can recover, even if another player swings.
{
 const s=room(32,4),w=s.world,[p,rival,mate]=w.b;
 for(const cake of w.play.cakes)cake.up=2;
 Object.assign(p,{x:-.7,z:0});Object.assign(rival,{x:0,z:0});
 Object.assign(mate,{x:1.7,z:.7});
 act(w,0);interval(s,300);
 assert.equal(rival.shoveBy,0);
 act(w,2);assert.equal(rival.shoveBy,0);assert.deepEqual(w.play.scores,[0,0]);
 C.drive(w,1,[-1,0]);interval(s,200);assert.ok(rival.x<1)
}
// An early Honk can clear a rival once per flight. A lit Honk goes
// straight to the contest, even if the closest participant tapped second.
{
 const s=room(33,4),w=s.world,[p,rival,mate,other]=w.b,d=w.play.duck;
 Object.assign(d,{sent:0,land:1.16});
 Object.assign(p,{x:-.38,z:0});Object.assign(rival,{x:.59,z:0});
 Object.assign(mate,{x:-1.05,z:.4});
 assert.match(F.games[33].hint(w,0),/Honk to bump/);
 act(w,0);interval(s,250);
 assert.equal(rival.shoveBy,0);assert.ok(rival.x>1.51);
 assert.equal(mate.shoveBy,undefined);assert.equal(d.claims.length,0);
 Object.assign(other,{x:.34,z:0});act(w,0);
 assert.equal(other.shoveBy,undefined);
 interval(s,500);
 Object.assign(p,{x:-.97,z:0});Object.assign(other,{x:.03,z:0});
 act(w,0);act(w,3);
 assert.equal(d.claims.length,2);assert.equal(p.shoveBy,undefined);
 interval(s,600);assert.deepEqual(w.play.scores,[0,1]);
 assert.equal(p.shoveBy,3);assert.equal(d.turn,1)
}
// A tap-only player gets a real approach, but must still time the catch.
// A joystick takes priority and the next flight never inherits a chase.
for(const steer of [true,false]){
 const s=room(33,2),w=s.world,p=w.b[0],d=w.play.duck;
 Object.assign(p,{x:-4.3,z:0});act(w,0);
 if(steer){
  C.drive(w,0,[0,1]);interval(s,400);
  assert.ok(p.z>1.4);assert.equal(p.guideUntil,0)
 }else{
  interval(s,950);
  assert.ok(Math.abs(p.x)<1);assert.equal(d.turn,0);assert.equal(d.claims.length,0);
  assert.match(F.games[33].hint(w,0),/Catch now/);
  assert.equal(F.games[33].action(w,0),'Catch!');
  act(w,0);interval(s,210);assert.equal(d.turn,1);assert.equal(p.score,1)
 }
}
{
 const s=room(33,2),w=s.world,[p,q]=w.b;
 Object.assign(p,{x:-4,z:0});Object.assign(q,{x:0,z:0});
 act(w,0);act(w,1);interval(s,400);
 assert.equal(w.play.duck.turn,1);assert.equal(p.guideUntil,0);assert.ok(p.x< -2)
}
// The catch cue, the server and the banner must open on the same tick.
{
 const s=room(33,3),w=s.world,d=w.play.duck,game=F.games[33];
 d.land=1.16;
 Object.assign(w.b[0],{x:0,z:0});
 interval(s,650);
 assert.equal(game.call(w),false);assert.equal(game.action(w,0),'Honk!');
 act(w,0);
 assert.equal(d.claims.length,0);
 interval(s,50);
 assert.equal(game.call(w),true);
 assert.match(game.banner(w),/CATCH/);
 assert.equal(game.action(w,0),'Catch!');
 assert.equal(game.action(w,1),'Honk!','outside the pad the tap still chases');
 assert.equal(game.action(C.snapshot({...s,input:{},phase:'action',game:33},0,true,w.at).world,0),'Catch!');
 act(w,0);assert.equal(d.claims.length,1);
 interval(s,700);
 assert.equal(d.turn,1);assert.equal(game.call(w),false);assert.equal(game.action(w,0),'Honk!')
}
// Gold uses a smaller assist than three ordinary bites. The public
// feedback explains the extra credit, which stays with the small team.
{
 const w=room(32,3).world,cake=w.play.cakes.find(v=>v.gold);
 Object.assign(w.b[1],{x:cake.x,z:cake.z});act(w,1);
 assert.equal(w.play.scores[1],5);assert.match(w.b[1].tag,/Gold \+3 · Bonus \+2/);
 assert.ok(w.play.bonus[1]>0&&w.play.bonus[1]<1)
}
console.log('Cake Quake and Quack Attack passed all 2–12 player counts, shared scores, bite collisions, simultaneous catches, dropouts and solo teammates.');

// The rush countdown identifies the exact plates on both phones and TV.
// A marker alone never gives credit, even over an empty cake socket.
{
 const s=room(32,12),w=s.world,a=w.play,g=F.games[32];
 const marked=i=>{
  const marks=[];
  const ctx=new Proxy({stroke(){if(this.strokeStyle==='#fff49a')marks.push(...taps)},beginPath(){taps.length=0},
   moveTo(x,z){taps.push([x,z])},lineTo(x,z){taps.push([x,z])}},{get:(o,k)=>o[k]??(()=>{})});
  const taps=[];
  g.hud(w,i,{ctx,project:(x,z)=>[x,z,1]});
  return a.cakes.flatMap((cake,j)=>marks.some(([x,z])=>Math.abs(x-cake.x)<.75&&Math.abs(z-cake.z)<.75)?[j]:[])
 };
 interval(s,15950);assert.deepEqual(marked(-1),[]);
 interval(s,50);a.cakes[1].up=19;
 const by=JSON.stringify(a);
 const slots=[1,4,8,15,19,22];
 for(const i of [-1,0,11])assert.deepEqual(marked(i),slots);
 assert.equal(JSON.stringify(a),by);
 interval(s,2000);assert(a.rush);assert.deepEqual(marked(-1),[]);
 assert(slots.every(j=>a.cakes[j].gold&&a.cakes[j].up===0));
 assert.deepEqual(a.scores,[0,0])
}
