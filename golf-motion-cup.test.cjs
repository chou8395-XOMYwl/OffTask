const assert=require('node:assert/strict'),D=require('./public/daily-core'),A=require('./public/golf-gesture'),E=require('./public/golf-engine');
const base={...D.course('2026-12-10','links').holes[0],strategy:undefined,mini:false,cup:{x:2,y:.35},greenCenter:{x:2,y:.35},green:30,hazards:[],objects:[],slope:0,elevation:0,bend:0};
const shot={club:'putter',aim:0,samples:A.guideTrace(20,'putter')};
for(const difficulty of ['normal','pro','tour']){
 const h={...base,difficulty};const normal=D.simulate(h,{x:0,y:0},shot),touch=D.simulate({...h,controls:'touch'},{x:0,y:0},shot),motion=D.simulate({...h,controls:'motion'},{x:0,y:0},shot);
 assert.deepEqual(touch,normal);assert(touch.holed);assert(!motion.holed,'near-edge Motion roll stays out');assert.deepEqual(motion.hit,touch.hit,'swing forgiveness and power unchanged');
 const c={mode:'links',difficulty,controls:'motion',holes:[h]},r=D.apply(c,D.initial(),shot);assert(!r.result.holed);assert(r.result.gimme);assert.equal(r.state.total,2,'near miss requires the existing +1 tap-in');
 const center=D.simulate({...h,controls:'motion',cup:{x:2,y:0}},{x:0,y:0},shot);assert(center.holed,'centered well-paced rolls still hole');
 const far={...h,cup:{x:200,y:0}};assert.deepEqual(D.simulate({...far,controls:'motion'},{x:0,y:0},shot),D.simulate({...far,controls:'touch'},{x:0,y:0},shot),'flight and rollout away from cup unchanged');
}
function contact(controls,y,speed){const f={options:{controls,course:{cup:true,target:1}},x:1.05,y,z:0,t:1,vx:speed,vy:0,vz:0};E.cupContact(f,{x:.95,y,z:0});return !!f.holed;}
assert(contact('touch',.092,1));assert(!contact('motion',.092,1));assert(contact('motion',0,1.5));assert(contact('touch',0,1.7));assert(!contact('motion',0,1.7));
console.log('Motion cup tuning: near-edge and over-paced shots stay out, centered rolls still hole, +1 tap-ins unchanged, Touch and flight/contact physics unchanged across all difficulties.');
