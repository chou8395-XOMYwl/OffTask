const assert=require('node:assert/strict');
const {fromGesture,assistDepth,position,rimTime,heldPosition,flightTime}=require('./public/physics.js');
const swipe=(ms,bend=0,dx=0)=>[{x:210,y:450,t:0},{x:210+dx/2+bend,y:400,t:ms/2},{x:210+dx,y:350,t:ms}];
const soft=fromGesture(swipe(220)),hard=fromGesture(swipe(90));assert(hard.vy>soft.vy);assert.equal(soft.spin,0);
const right=fromGesture(swipe(150,25)),left=fromGesture(swipe(150,-25));assert(right.spin>0&&left.spin<0);assert.equal(position(right,1).x,-position(left,1).x);
assert.equal(fromGesture([{x:210,y:450,t:0},{x:210,y:449,t:40}]),null);
assert.equal(fromGesture([{x:210,y:350,t:0},{x:210,y:450,t:40}]),null);
assert.deepEqual(fromGesture([{x:210,y:450,t:-2000},...swipe(100)]),fromGesture(swipe(100)));
assert.deepEqual(fromGesture([...swipe(100),{x:210,y:350,t:200}]),fromGesture(swipe(100)));
assert.equal(fromGesture([{x:210,y:450,t:0},{x:220,y:425,t:80},{x:250,y:350,t:100}]).spin,0);
for(const [up,depth] of [[60,5.8],[110,8.2],[180,11]])for(const ms of [80,100,140]){
 const gesture=[{x:90,y:480,t:0},{x:90,y:480-up/2,t:ms/2},{x:90,y:480-up,t:ms}];
 const shot=assistDepth(fromGesture(gesture),[{y:5.8},{y:8.2},{y:11}]);
 assert(Math.abs(position(shot,flightTime(shot)).y-depth)<.01);
 assert.equal(position(shot,0).x,-1.5);
}
console.log('Passed: short/medium/long flicks, off-center origins, curved spin, straight diagonals and release pauses.');

for(const point of [{x:55,y:470},{x:350,y:300},{x:150,y:90},{x:260,y:400}]){
 const held=heldPosition(point);assert(Math.abs(210+held.x*80-point.x)<1e-9);assert(Math.abs(310+(1.7-held.z)*152-point.y)<1e-9);
 const gesture=[{x:point.x-20,y:point.y+60,t:0},{x:point.x-10,y:point.y+30,t:50},{...point,t:100}];
 const shot=fromGesture(gesture),released=position(shot,0);
 assert.deepEqual(released,held);assert(Math.abs(position(shot,flightTime(shot)).z-2.75)<1e-9);
}
console.log('Passed: finger-to-ball tracking, exact release continuity, variable-height trajectories.');

const projectX=p=>210+p.x*400/(p.y+5);
for(const x of [30,90,160,210,260,330,390])for(const up of [60,110,180]){
 const raw=fromGesture([{x,y:480,t:0},{x,y:480-up/2,t:50},{x,y:480-up,t:100}]);
 for(const shot of [raw,assistDepth(raw,[{y:5.8},{y:8.2},{y:11}])])for(let i=0;i<=20;i++){
  assert(Math.abs(projectX(position(shot,flightTime(shot)*i/20))-x)<1e-8,'Unwanted screen-space centering');
 }
}
for(const dx of [-25,25]){const shot=fromGesture(swipe(100,0,dx));const start=projectX(position(shot,0)),end=projectX(position(shot,flightTime(shot)));assert.equal(Math.sign(end-start),Math.sign(dx));}
console.log('Passed: straight flicks stay in their screen lane throughout flight, including depth assistance; diagonal flicks keep their direction.');
