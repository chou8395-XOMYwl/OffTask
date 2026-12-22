const assert=require('node:assert/strict'),R=require('./public/golf-shot-review'),E=require('./public/golf-engine'),A=require('./public/golf-gesture');
// Live readings come from the same flight state used by gameplay; formatting never mutates it.
for(const club of ['driver','iron','wedge','putter']){
 const h=A.replay(A.guideTrace(E.clubs[club].cap*.6,club),club).hit,f=E.flight(h,club);let peak=0;
 while(!f.ended){E.stepFlight(f);peak=Math.max(peak,f.z);if(f.t>.1&&Math.floor(f.t*100)%25===0){const before=JSON.stringify(f);const html=R.live({putt:club==='putter',speed:Math.hypot(f.vx,f.vy,f.vz)*3600/1760,distance:f.x,height:f.z,peak,toPin:Math.hypot(3-f.x,f.y)});assert.equal(JSON.stringify(f),before);assert.doesNotMatch(html,/NaN|undefined|Infinity/);assert.ok(html.includes(club==='putter'?'TO THE HOLE':'BALL SPEED'));}}
 const report=R.render({hit:h,putt:club==='putter',carry:f.carry||0,roll:f.x-(f.carry||0),total:f.x,toPin:3,apex:peak,launch:0,cap:E.clubs[club].cap});
 assert.match(report,/<details class="review-details"><summary>/);assert.doesNotMatch(report,/<details[^>]* open/);for(const label of ['off center','Smash factor','Apex · ft','Launch','Rhythm','Arc used'])assert.ok(report.includes(label));
}
const path=[{x:0,y:0,z:0,t:0},{x:3,y:4,z:0,t:1,jump:true},{x:103,y:104,z:0,t:1.01},{x:106,y:108,z:0,t:2.01}];
assert.equal(R.replayStats(path,.5).distance,2.5);assert.equal(R.replayStats(path,1.005).distance,5);assert.equal(R.replayStats(path,1.005).speed,0);assert.equal(R.replayStats(path,5).distance,10);assert.equal(R.replayStats(path,5).speed,0);assert.ok(R.replayStats(path,.5).speed>0);
const putt=R.live({putt:true,distance:2,toPin:1});assert.match(putt,/6.0/);assert.match(putt,/3.0/);assert.doesNotMatch(putt,/BALL SPEED/);
let writes=0;const node={set innerHTML(value){writes++;}};R.updateLive(node,{distance:30});R.updateLive(node,{distance:30});assert.equal(writes,1);R.updateLive(node,{distance:31});assert.equal(writes,2);assert.doesNotMatch(R.live({}),/NaN|undefined|Infinity/);
console.log('Flight presentation: actual physics readings, all four clubs, putting feet, expanded strike details, replay travel and teleport exclusion, no state mutation or repeated DOM writes passed.');
