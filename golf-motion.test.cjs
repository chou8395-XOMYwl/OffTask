const assert=require('node:assert/strict'),M=require('./public/golf-motion-core.js'),E=require('./public/golf-engine.js');global.GolfModes=require('./public/golf-modes.js');
function calibrated(hz=60){const s=new M.SensorSwing();s.arm();let t=0;s.sample([0,0,0],t);assert.equal(s.phase,'armed');return {s,t,hz};}
function swing({hz=60,peak=30,cross=0}={}){const o=calibrated(hz),{s}=o;let t=o.t,hits=0;const step=(r,n)=>{for(let i=0;i<n;i++){t+=1000/hz;if(s.sample(r,t))hits++;}};step([0,peak,0],hz);step([0,-peak*4,cross],Math.ceil(hz*.4));return{s,hits};}
for(const hz of [30,60,120]){const {s,hits}=swing({hz});assert.equal(hits,1);assert.equal(s.phase,'follow');assert.ok(s.hit.peak>=29&&s.hit.peak<=32);assert.ok(s.hit.follow>8);assert.equal(s.hit.off,0);}
const {s}=calibrated();for(let t=16;t<10000;t+=16)s.sample([.05,-.02,.03],t);assert.equal(s.hit,null);s.sample([0,0,0],11000);assert.equal(s.phase,'idle');
const over=swing({peak:140});assert.equal(over.hits,1);assert.equal(over.s.hit.peak,45);assert.ok(over.s.hit.rawPeak>130);
const bad=swing({cross:45});assert.ok(bad.s.hit.off>5);assert.ok(M.strike(bad.s.hit,'iron').quality<M.strike(swing().s.hit,'iron').quality);
const invalid=calibrated().s;invalid.sample([null,NaN,0],1500);assert.equal(invalid.hit,null);
function distance(peak,id,target){const f=E.flight(M.strike({peak,speed:peak*4,off:0},id),id,{course:{mode:'approach',target,halfWidth:50,green:22,bunkers:[]}});while(!f.ended)E.stepFlight(f);return f;}
for(const target of M.targets){let lo=8,hi=45;for(let i=0;i<16;i++){const mid=(lo+hi)/2;if(distance(mid,'iron',target).x<target)lo=mid;else hi=mid;}const f=distance((lo+hi)/2,'iron',target);assert.ok(Math.abs(f.x-target)<1,`Unreachable ${target}: ${f.x}`);assert.ok(M.score(f,target).points>950);}
assert.equal(M.score({x:90,y:0},90).points,1000);assert.equal(M.score({x:135,y:0},90).points,0);assert.ok(M.score({x:90,y:10},90).points<M.score({x:90,y:5},90).points);assert.ok(distance(40,'driver',250).x>distance(15,'driver',250).x);
console.log('Motion golf: instant arming, no false hits, 30/60/120Hz, follow-through, cap, interruptions, contact and all five targets passed.');

for(const off of [0,4,8,12,14])assert.equal(M.strike({peak:30,speed:120,off},'iron').rating,'Pure');
assert.notEqual(M.strike({peak:30,speed:120,off:35},'iron').rating,'Pure');
for(const hz of [30,60,120])for(const sign of [-1,1]){const s=new M.SensorSwing();s.arm();assert.equal(s.phase,'armed');let t=0,hits=0;s.sample([0,sign*30,0],t);for(let i=0;i<hz;i++){t+=1000/hz;if(s.sample([0,sign*30,0],t))hits++;}for(let i=0;i<hz*.4;i++){t+=1000/hz;if(s.sample([0,-sign*120,15],t))hits++;}assert.equal(hits,1);assert.equal(M.strike(s.hit,'iron').rating,'Pure');}
console.log('Small moving starts, both swing directions and generous Pure window passed.');
// Shape changes curvature, never the contact grade or launch power.
const clean={peak:35,speed:140,off:0},base=M.strike(clean,'driver');
const endings=[];for(let shape=0;shape<5;shape++){const hit=M.strike(clean,'driver',shape);assert.equal(hit.rating,'Pure');assert.equal(hit.velocity,base.velocity);assert.equal(hit.quality,base.quality);const f=E.flight(hit,'driver');const initial=f.vy;assert.equal(initial,0);while(!f.ended)E.stepFlight(f);endings.push(f.y);assert.ok(Number.isFinite(f.x));}
assert.ok(endings[0]<endings[1]&&endings[1]<endings[2]&&endings[2]<endings[3]&&endings[3]<endings[4]);assert.equal(endings[2],0);assert.ok(Math.abs(endings[0]+endings[4])<.001);
for(let shape=0;shape<5;shape++){assert.equal(M.strike({...clean,off:12},'iron',shape).curve,M.shapes[shape].curve);const miss=M.strike({...clean,off:40,side:-1},'iron',shape);assert.ok(miss.velocity<base.velocity);assert.ok(miss.curve<M.shapes[shape].curve||miss.curve===-.6);assert.deepEqual(miss,M.strike({...clean,off:40,side:-1},'iron',shape));}
const leftAim=E.flight(M.strike(clean,'driver',3),'driver',{aim:-10});assert.ok(leftAim.vy<0);assert.ok(leftAim.curve>0);
console.log('Shot shapes: left/right order, symmetry, independent aim, Pure preservation and deterministic mishits passed.');
let lastCurve=-Infinity;for(let p=-100;p<=100;p++){const h=M.strike(clean,'driver',2+p/50);assert.ok(h.curve>lastCurve);lastCurve=h.curve;assert.equal(h.quality,base.quality);assert.equal(h.velocity,base.velocity);assert.equal(M.shapeAt(2+p/50).percent,Math.abs(p));}
assert.equal(M.shapeAt(1.26).name,'Draw 37%');assert.equal(M.shapeAt(2).name,'Straight');assert.equal(M.shapeAt(3.46).name,'Fade 73%');
assert.ok(M.strike({...clean,speed:160},'driver').velocity>M.strike({...clean,speed:90},'driver').velocity);assert.equal(M.strike({...clean,speed:200},'driver').velocity,M.strike({...clean,speed:1000},'driver').velocity);
console.log('All 201 shape percentages interpolate monotonically; rotation speed affects power and respects its cap.');
const pureSpeed=M.strike({peak:35,speed:140,off:0},'driver');const missSpeed=M.strike({peak:35,speed:140,off:40},'driver');assert.equal(pureSpeed.clubheadMph,missSpeed.clubheadMph);assert.ok(missSpeed.velocity<pureSpeed.velocity);assert.ok(pureSpeed.clubheadMph>0);assert.equal(pureSpeed.phoneRotationSpeed,140);assert.ok(Math.abs(pureSpeed.velocity*(3600/1760)/pureSpeed.clubheadMph-1.5)<.00001);
console.log('Simulated clubhead MPH matches launch power and remains independent of contact loss.');
