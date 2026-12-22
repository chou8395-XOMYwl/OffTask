const assert=require('node:assert/strict'),A=require('./public/golf-gesture.js'),E=require('./public/golf-engine.js');
for(const club of Object.keys(E.clubs)){
 const deg=club==='putter'?25:100;
 const slow=A.replay(A.demo(deg,0,club,120,.65),club),fast=A.replay(A.demo(deg,0,club,120,.3),club);
 assert(slow.hit&&fast.hit);assert(fast.hit.velocity>slow.hit.velocity);assert(Math.abs(fast.hit.u)<1e-8);
 const off=A.replay(A.demo(deg,0,club).map(q=>({...q,r:q.r+20})),club);assert(off.hit);assert(off.hit.efficiency<1);assert(off.hit.u>0);
 const heel=A.replay(A.demo(deg,0,club).map(q=>({...q,r:q.r-20})),club);assert(heel.hit.u<0);assert(Math.abs(heel.hit.efficiency-off.hit.efficiency)<1e-7);
 const miss=A.replay(A.demo(deg,0,club).map(q=>({...q,r:q.r+60})),club);assert(!miss.hit);assert(miss.done);
 const baseline=A.replay(A.demo(deg,0,club,240),club);for(const hz of [30,60,120]){const s=A.replay(A.demo(deg,0,club,hz),club);assert(s.hit);assert(Math.abs(s.hit.velocity/baseline.hit.velocity-1)<.06);}
 const stopped=new A.Swing(club);stopped.step({a:0,r:100});stopped.cancel();stopped.step({a:-.2,r:100});assert(!stopped.hit);
}
// Start-on-ball and direct clubhead geometry remain consistent after phone letterboxing.
for(const b of [{left:0,top:260,width:390,height:480},{left:0,top:200,width:320,height:360}])for(const a of [0,.5,1.5,2.9,-1]){const p=A.point(a),q=A.input({clientX:b.left+p.x*b.width/360,clientY:b.top+p.y*b.height/430},b);assert(Math.abs(Math.atan2(-q.x,q.y)-a)<1e-8);assert(Math.abs(Math.hypot(q.x,q.y)-100)<1e-8);}

console.log('Passed: direct clubhead arc, swipe-speed power, heel/toe contact, whiffs, release cancellation, sample rates and mobile mapping.');

const M=require('./public/golf-modes.js');
for(const mode of ['approach','wedge','putt'])for(let i=0;i<5;i++)for(const loft of mode==='wedge'?[46,60]:[undefined]){
 const club=M.modes[mode].club,course=M.course(mode,i),guide=A.recommend(club,{course,loft});
 assert(guide.degrees>=6&&guide.degrees<=E.clubs[club].cap);
 assert(guide.error<(mode==='putt'?.05:2.1),`${mode} ${i} loft ${loft}: target guide error ${guide.error}`);
 const swing=A.replay(A.guideTrace(guide.degrees,club,guide.tempo),club);assert(swing.hit,'recommended stroke makes contact');
}
assert.equal(A.recommend('driver',{course:M.course('drive')}),null);
console.log('Passed: backswing recommendations for all 15 targets and both wedge lofts.');

// Following the marker remains useful at ordinary slower tempos and modest contact error.
for(const mode of ['approach','wedge'])for(let i=0;i<5;i++)for(const loft of mode==='wedge'?[46,60]:[undefined]){
 const id=M.modes[mode].club,o={course:M.course(mode,i),loft},g=A.recommend(id,o);
 for(const slowdown of [1,2,3])for(const offset of [0,3,-3]){
  const hit=A.replay(A.guideTrace(g.degrees,id,g.tempo*slowdown).map(q=>({...q,r:q.r+offset/.3})),id).hit;
  const assisted=A.guidedStrike(hit,id,g),f=E.flight(assisted,id,o);while(!f.ended)E.stepFlight(f);
  assert(Math.abs(f.x-g.target)/g.target<.15,`${mode} ${i}: guide stays useful with slower tempo and off-center contact`);
  assert(Math.abs(assisted.ballMph/assisted.clubheadMph-assisted.smashFactor)<1e-9);
 }
 const shorter=A.replay(A.guideTrace(g.degrees*.75,id,g.tempo),id).hit,full=A.replay(A.guideTrace(g.degrees,id,g.tempo),id).hit;assert(A.guidedStrike(shorter,id,g).velocity<A.guidedStrike(full,id,g).velocity,'shorter backswing still reduces power');
}
console.log('Passed: approach/wedge guide distance at 1x–3x downswing duration and heel/toe contact.');

// Overshooting every club cap must hold at the limit, then allow the return and strike.
for(const id of Object.keys(E.clubs)){
 const cap=E.clubs[id].cap*E.rad,overshoot=cap+.7,swing=new A.Swing(id);
 for(let i=1;i<=180;i++)swing.step({a:overshoot*i/180,r:A.radius});
 assert(!swing.done,`${id}: overshoot does not cancel`);assert.equal(swing.peak,cap);assert.equal(swing.a,cap);
 for(let i=0;i<30;i++)swing.step({a:overshoot,r:A.radius});
 for(let i=1;i<=180;i++)swing.step({a:overshoot-(overshoot+.4)*i/180,r:A.radius});
 assert(swing.hit,`${id}: downswing still makes contact after overshoot`);assert.equal(swing.hit.peak,cap);
}
console.log('Passed: all clubs clamp excess backswing and still complete the shot.');
