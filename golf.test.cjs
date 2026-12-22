const assert=require('node:assert/strict'),E=require('./public/golf-engine.js');
const run=(d,shape=0,id='driver',hz=120,tempo=.48,offset=0)=>E.replay(E.demo(d,shape,id,hz,tempo,offset),id);
const total=(h,id='driver')=>{let f=E.flight(h,id);while(!f.ended)E.stepFlight(f);return f.x;};
let previous=0;const distances=[];for(const deg of [45,90,120,145,175]){let s=run(deg);assert(s.hit);let dist=total(s.hit);assert(dist>previous,`${deg} must increase range`);previous=dist;distances.push(Math.round(dist));assert.equal(s.trace.length>0,true);const h=s.hit;assert(Math.abs(E.gap(h.pose).d)<.001,'collision equals rendered finite face');assert(Math.abs(Math.hypot(h.pose.heel.x-h.pose.grip.x,h.pose.heel.y-h.pose.grip.y)-E.L)<1e-9,'constant shaft length');}
for(const id of Object.keys(E.clubs)){const deg=id==='putter'?25:100,baseline=run(deg,0,id,240).hit;assert(baseline);for(let hz of [30,60,120]){let h=run(deg,0,id,hz).hit;assert(h);assert(Math.abs(h.velocity/baseline.velocity-1)<.03);assert(Math.abs(total(h,id)/total(baseline,id)-1)<.05);}}
const neutral=run(100).hit,draw=run(100,-1).hit,fade=run(100,1).hit;assert(Math.abs(neutral.curve/E.rad)<2);assert(draw.curve<0&&fade.curve>0);// These real gestures have different measured contact offsets; stronger contact penalties should distinguish them.
assert(draw.u>0&&fade.u<0);
assert.equal(run(120,0,'driver',120,.48,30).hit,null);assert.equal(run(120,0,'driver',120,.48,-30).hit,null);assert(run(120,0,'driver',120,.48,15).hit.quality<.5);assert(total(run(120).hit)>total(run(175,0,'driver',120,.48,-6).hit));
assert(run(120,0,'driver',120,.35).hit.velocity>run(120,0,'driver',120,.65).hit.velocity);
const still=E.replay([{t:0,a:0,r:E.R},{t:2,a:0,r:E.R}]);assert.equal(still.hit,null);
const cap=new E.Swing();cap.step({a:190*E.rad,r:E.R});assert(!cap.done&&!cap.hit);assert.equal(cap.peak,E.clubs.driver.cap*E.rad);
const pump=new E.Swing();for(const a of [0,50,100,80,60,90])pump.step({a:a*E.rad,r:E.R});assert(pump.done&&!pump.hit);
const cancel=new E.Swing();cancel.cancel();cancel.step({a:-1,r:E.R});assert(!cancel.hit);
const first=run(120),hit=first.hit;for(let i=0;i<100;i++)first.step({a:-1.8,r:E.R});assert.strictEqual(first.hit,hit);
// A finite face cannot strike far beyond its toe, even if its infinite plane crosses the ball.
let a=E.pose(.03,104,.03),b=E.pose(-.03,104,-.03);assert.equal(E.swept(a,b),null);
// Irregular input resampling remains within useful touch tolerance.
let data=E.demo(100,0,'driver',240).filter((_,i)=>i%7===0||i%11===0);data.push(E.demo(100,0,'driver',240).at(-1));const uneven=E.replay(data).hit;assert(uneven);assert(Math.abs(uneven.velocity/neutral.velocity-1)<.03);
console.log('Golf Swing Lab passed: finite face, shaft geometry, power progression, sample-rate tolerance, mirrored shapes, whiffs, cap, pump prevention and cancellation.');console.log('Controlled 45/90/120/145/175 degree driver distances (arcade yards):',distances.join(', '));

// Isolate strike location at identical speed and delivery: symmetric distance loss,
// opposite gear effect, and progressively worse results toward the edges.
for(const id of Object.keys(E.clubs)){
 const base=(u)=>({face:0,path:0,...E.strikeResponse(id,u,E.clubs[id].cap*E.rad*.7,900,0,0)});
 const center=base(0),toe=base(6),heel=base(-6),edge=base(10);
 assert.equal(center.efficiency,1);assert(toe.efficiency<.8);assert(edge.efficiency<toe.efficiency);assert.equal(toe.velocity,heel.velocity);
 assert(total(toe,id)<total(center,id)*.7);assert(total(edge,id)<total(toe,id)*.6);
 if(id!=='putter'){assert(toe.gearCurve<0&&heel.gearCurve>0);assert.equal(toe.gearCurve,-heel.gearCurve);let a=E.flight(toe,id),b=E.flight(heel,id);while(!a.ended)E.stepFlight(a);while(!b.ended)E.stepFlight(b);assert(a.y<0&&b.y>0);assert(Math.abs(a.x-b.x)<1e-9);}
 else{assert.equal(toe.gearCurve,0);assert.equal(heel.gearCurve,0);assert(toe.startBias>0&&heel.startBias<0);}
 assert.deepEqual(base(6),base(6),'no random strike dispersion');
}
console.log('Passed: center/heel/toe energy transfer, graded distance loss, mirrored gear flight, and putting pace/start-line penalties.');
// Launch-monitor values must describe the same strike used by flight physics.
for(const id of Object.keys(E.clubs)){
 const response=(speed,u=0)=>E.strikeResponse(id,u,60*E.rad,speed,0,0);
 const slow=response(400),fast=response(1200),toe=response(1200,8),heel=response(1200,-8);
 assert(fast.clubheadMph>slow.clubheadMph,`${id}: faster motion raises club speed`);
 assert.equal(fast.clubheadMph,toe.clubheadMph);
 assert(toe.smashFactor<fast.smashFactor);
 assert.equal(toe.smashFactor,heel.smashFactor);
 for(const h of [slow,fast,toe,heel])assert(Math.abs(h.ballMph/h.clubheadMph-h.smashFactor)<1e-10);
}
for(const [id,max] of [['iron',250],['wedge',150]]){
 let longest=0;
 for(const speed of [400,1200,5000,1e9])for(const offset of [-8,0,8])for(const angle of [-.3,0,.3]){
  const h={...E.strikeResponse(id,offset,60*E.rad,speed,angle,angle),face:angle,path:angle};
  const f=E.flight(h,id);while(!f.ended)E.stepFlight(f);
  assert(f.x<=max+.001,`${id} total ${f.x} exceeds ${max}`);longest=Math.max(longest,f.x);
 }
 assert(longest>max-1,`${id} maximum remains attainable`);
}
console.log('Passed: swipe-speed progression, contact-dependent smash, speed ratio identity, and iron/wedge total-distance ceilings.');
