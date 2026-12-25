import assert from 'node:assert/strict';
import {rig,room} from './scripts/spot-check.mjs';

const C=globalThis.PartyCore;
const games=[30,31,32,33,34,35,36,38,39,40,41,42,43];
function manual(g,n=4){
 const {s,done}=room(g,n);done();
 for(const player of s.people)player.bot=false;
 return s
}
// A press can land up to two simulation ticks before the button relights.
// Duplicates do not front-run the cooldown, and a new cue cannot inherit it.
for(const g of [30,31,32,33,34,35,36,39,40,42]){
 const s=manual(g),w=s.world,i=(g===35||g===36)&&w.lead===0?1:0,p=w.b[i];
 if(g===36)w.play.stage='go';
 p.wait=.10000000000000002;
 C.drive(w,i,[1,0],'skill');
 assert(p.courtTap,'missed queue for '+g);
 const at=p.stamp;
 C.drive(w,i,[1,0],'skill');C.tick(s,w.at+50);
 assert.equal(p.stamp,at,'premature release for '+g);
 const replay=JSON.parse(JSON.stringify(s));
 C.tick(s,w.at+50);C.tick(replay,replay.world.at+50);
 assert.equal(p.stamp,w.at,'missing release for '+g);
 assert.equal(replay.world.b[i].stamp,p.stamp);
 assert(!p.courtTap)
}
for(const change of ['round','turn','drop','reverse','leave']){
 const s=manual(change==='turn'?33:change==='drop'?31:40),w=s.world,p=w.b[0];
 p.wait=.10;C.drive(w,0,[1,0],'skill');const at=p.stamp;
 if(change==='round')w.play.round++;
 if(change==='turn')w.play.duck.turn++;
 if(change==='drop')w.play.drop=.05;
 if(change==='reverse')C.drive(w,0,[-1,0]);
 if(change==='leave')s.people[0].left=true;
 C.tick(s,w.at+100);
 assert(!p.courtTap);assert.equal(p.stamp,at,'stale '+change)
}
for(const g of [38,41,43,44,47,52,53,59]){
 const s=manual(g),w=s.world,p=w.b[0];p.wait=.05;
 assert(!C.festival.canQueue(w,p,0))
}

function objectives(w){
 const a=w.play;
 if(a.balls)return a.balls;
 if(a.duck)return [{x:(a.duck.to%3-1)*3.52,z:(Math.floor(a.duck.to/3)-1)*2.54}];
 if(a.rafts)return [a.rafts[a.cue]];
 if(w.g===35||w.g===36)return [w.b[w.lead]];
 if(w.g===43)return [{x:0,z:-2.95}];
 return a.holes||a.flowers||a.cups||[]
}
let frames=0;
for(const g of games)for(const [W,H,n,me] of [[390,844,12,0],[320,568,4,0],[1280,720,12,-1]]){
 const {spot,env}=rig(g,{W,H}),{s,tick,done}=room(g,n);let tee;
 assert(env.Spot.handles(g));
 for(let t=0;t<28500;t+=250){
  tick(t);
  const w=s.world,snapshot=JSON.stringify(w);
  spot.frame(5+t/1000,{people:s.people,world:w,me,now:w.at,labels:true,phase:'action'});
  assert.equal(JSON.stringify(w),snapshot,'view mutated authoritative game '+g);
  const actors=me<0?w.b:[w.b[me]];
  for(const p of actors.concat(objectives(w))){
   const [x,y]=spot.project(p.x,p.z,.24);
   assert(x>=0&&x<=W&&y>=0&&y<=H,[g,t,W,H,x,y].join(' '))
  }
  if(g===38){
   // Dragging the visible line from its midpoint must preserve the target.
   const p=w.b[0],start=spot.project(p.x,1.54),end=spot.project(-3.25,-2.46);
   const x=(start[0]+end[0])/2,y=(start[1]+end[1])/2;
   const drag=C.putt.drag(spot.project,p,-3.25,x,y);
   assert(Math.abs(drag(x)+3.25)<.01);
   tee??=start;
   assert(Math.abs(tee[0]-start[0])<.01&&Math.abs(tee[1]-start[1])<.01)
  }
  frames++
 }
 done()
}
console.log('13 Spot courts passed',frames,'narrow-phone and shared TV frames, two-tick input buffering, stale presses and steady drag aim.');
