const A=require('./public/golf-gesture.js');
const assert=require('node:assert/strict'),M=require('./public/golf-modes.js'),E=require('./public/golf-engine.js');
const fly=(h,id,c,extra={})=>{const f=E.flight(h,id,{course:c,...extra});while(!f.ended)E.stepFlight(f);return f;};
for(const mode of ['drive','approach','wedge','putt']){const r=new M.Round(mode);for(let i=0;i<M.modes[mode].count;i++){assert.equal(r.course.index,i);const shot={x:r.course.target,y:0,holed:mode==='wedge'};assert(r.record(shot));assert.equal(r.record(shot),null,'double record blocked');assert.equal(r.course.index,i,'result keeps completed course visible');if(!r.finished)assert(r.next());}assert(r.finished);assert.equal(r.next(),false);assert.equal(M.validate(mode,r.shots),r.score);}
assert.equal(M.result('drive',0,{x:300,y:50}).points,3000);assert.equal(M.result('drive',0,{x:400,y:50.001}).points,0);assert.equal(M.result('drive',0,{x:-2,y:0}).points,0);
for(const [d,points] of [[0,1000],[6,1000],[6.5,600],[16,600],[16.01,300],[25,300],[26,100],[32,100],[32.01,0]])assert.equal(M.result('approach',0,{x:90+d,y:0}).points,points);
for(const [ft,points] of [[0,1500],[3,1500],[3.01,1000],[8,1000],[8.01,500],[16,500],[16.01,200],[30,200],[30.01,100],[54,100],[54.01,0]])assert.equal(M.result('wedge',0,{x:20,y:ft/3}).points,points);
assert.equal(M.result('wedge',0,{x:20,y:0,holed:true}).points,2500);
const putting=new M.Round('putt');for(let i=0;i<5;i++){putting.record({x:0,y:0,miss:true});assert.equal(putting.finished,i===4);if(i<4)assert(putting.next());}assert.equal(putting.score,0);assert.equal(M.validate('putt',putting.shots),0);assert.equal(M.validate('putt',putting.shots.slice(0,4)),null);for(const [ft,points] of [[0,1000],[1,1000],[1.01,600],[3,600],[3.01,300],[6,300],[6.01,100],[10,100],[10.01,0]])assert.equal(M.result('putt',0,{x:2,y:ft/3}).points,points);assert.equal(M.result('putt',0,{x:2,y:0,holed:true}).points,1500);
const h={...E.strikeResponse('driver',0,170*E.rad,2200,0,0),u:0,speed:2200,face:0,path:0};const pure=E.driveStrike(h),off=E.driveStrike({...h,u:1}),slow=E.driveStrike({...h,u:1,speed:600});assert.equal(pure.rating,'Flushed');assert.equal(pure.efficiency,1);assert(off.efficiency<slow.efficiency);assert(pure.tolerance<slow.tolerance);assert(pure.velocity>off.velocity);assert.equal(E.driveStrike({...h,u:.1}).rating,'Pure');
const centeredFast=fly(pure,'driver',M.course('drive')),mishitFast=fly(E.driveStrike({...h,u:2}),'driver',M.course('drive'));assert(mishitFast.x>centeredFast.x*.8 && mishitFast.x<centeredFast.x,'small contact error costs distance without killing the drive');
// Centered roll drops, hard roll passes/lips, and a grazing roll deflects.
const putt=M.course('putt',0),center=fly({velocity:2.2,face:0,path:0,curve:0},'putter',putt);assert(center.holed);assert.equal(center.x,2);
const hard=fly({velocity:4,face:0,path:0,curve:0},'putter',putt);assert(!hard.holed);assert(hard.lipOut);
const edge=E.flight({velocity:2.2,face:0,path:0,curve:0},'putter',{course:putt});edge.y=.13;while(!edge.ended)E.stepFlight(edge);assert(!edge.holed);assert(edge.lipOut);assert(Math.abs(edge.y)>.13);
// All progression layouts admit a controlled putt with a selectable half-degree aim.
for(let i=0;i<5;i++){const c=M.course('putt',i);let found=false;for(let aim=-8;aim<=8&&!found;aim+=.5)for(let v=Math.sqrt(2*1.1*c.target)-.12;v<Math.sqrt(2*1.1*c.target)+.5;v+=.025){if(fly({velocity:v,face:0,path:0,curve:0},'putter',c,{aim}).holed){found=true;break;}}assert(found,'putting layout '+i+' is achievable');}
// Test normal recorded gestures reach each green; no direct state injection for approach/wedge.
for(const mode of ['approach','wedge'])for(let i=0;i<5;i++){const c=M.course(mode,i),club=M.modes[mode].club;let best=Infinity,solution;const attempt=(deg,tempo,offset)=>{const s=A.replay(A.demo(deg,0,club,120,tempo).map(q=>({...q,r:q.r+offset})),club);if(!s.hit)return;const adjusted=E.challengeStrike(s.hit),initial=fly(adjusted,club,c,{loft:mode==='wedge'?46:undefined}),aim=Math.round(-Math.atan2(initial.y,initial.x)/E.rad*2)/2,f=fly(adjusted,club,c,{loft:mode==='wedge'?46:undefined,aim}),d=Math.hypot(f.x-c.target,f.y);if(d<best){best=d;solution=[deg,tempo,offset];}};for(const tempo of [.06,.1,.16,.22,.3,.4,.55,.7,.9])for(let deg=10;deg<=E.clubs[club].cap;deg+=5)for(const offset of [0,2,4,8,12,16,20])attempt(deg,tempo,offset);const [d,t,o]=solution;for(let deg=Math.max(9,d-5);deg<=Math.min(E.clubs[club].cap,d+5);deg++)for(let tempo=Math.max(.04,t-.03);tempo<=t+.03;tempo+=.005)for(let offset=o-2;offset<=o+2;offset+=.5)attempt(deg,tempo,offset);assert(best<c.green*.4,`${mode} ${i} reachable near center, best ${best}`);}

const c=M.course('wedge',1);assert.equal(M.surface(c,23,0),'sand');assert.equal(M.surface(c,35,0),'green');assert.equal(M.surface(c,70,0),'rough');
const roll=(surface)=>{const f=E.flight({velocity:2,face:0,path:0,curve:0},'wedge',{course:{...c,cup:false,bunkers:surface==='sand'?[{x:0,y:0,rx:100,ry:100}]:[],target:surface==='green'?0:1000,green:100}});f.z=0;f.vz=0;while(!f.ended)E.stepFlight(f);return f.x;};assert(roll('sand')<roll('rough'));assert(roll('rough')<roll('green'));
console.log('Passed: all four round lifecycles, scoring boundaries, one-fairway eligibility, speed-sensitive Flushed contact, cup capture/lip-outs, 5 makeable putting layouts, 10 reachable approach/wedge greens, and surface friction.');

// Regression: the reported fast 52-degree stroke formerly produced ~23 yards / 0.27 smash.
const reported=E.replay(E.demo(52,0,'driver',120,.15),'driver').hit;
const fixed=E.driveStrike(reported),reportedFlight=fly(fixed,'driver',M.course('drive'));
assert(reportedFlight.x>150 && reportedFlight.x<300);
assert(fixed.smashFactor>1 && fixed.smashFactor<1.3);
assert.notEqual(fixed.rating,'Pure');assert.notEqual(fixed.rating,'Flushed');
for(const speed of [600,1200,2200,3500]){
 let previous=Infinity;
 for(let u=0;u<=12;u+=.25){
  const base={...E.strikeResponse('driver',u,170*E.rad,speed,0,0),u,speed,face:0,path:0};
  const strike=E.driveStrike(base),mirror=E.driveStrike({...base,u:-u});
  assert(strike.velocity<=previous+1e-9);previous=strike.velocity;
  assert.equal(strike.velocity,mirror.velocity);
  assert(Math.abs(strike.ballMph/strike.clubheadMph-strike.smashFactor)<1e-9);
  assert(strike.smashFactor>=.6 && strike.smashFactor<=1.5);
 }
}
console.log('Passed: reported 52-degree fast-swipe regression, gradual symmetric contact penalties, and speed/smash consistency. Corrected replay:',reportedFlight.x.toFixed(1),'yd, smash',fixed.smashFactor.toFixed(2));

for(const club of ['iron','wedge'])for(const u of [0,2,6,10,12]){const h=E.strikeResponse(club,u,100*E.rad,1200,0,0),a=E.challengeStrike(h);assert(a.efficiency>=h.efficiency);assert(a.efficiency>=.63);assert(a.velocity<=h.velocity/h.efficiency+1e-9);assert(Math.abs(a.ballMph/a.clubheadMph-a.smashFactor)<1e-9);if(u===0)assert.equal(a.velocity,h.velocity);}
console.log('Passed: forgiving approach/wedge contact keeps centered power unchanged and preserves speed telemetry.');

// Long Drive balance: more airborne distance, controlled rollout, forgiving ordinary contact.
for(const speed of [600,1200,2200]){
 const base={...E.strikeResponse('driver',0,170*E.rad,speed,0,0),u:0,speed,face:0,path:0};
 const clean=E.driveStrike(base),f=fly(clean,'driver',M.course('drive'));
 const offset=E.driveStrike({...base,u:4});
 assert(offset.efficiency>.84,'moderate heel/toe contact retains useful speed');
 assert(f.carry/f.x>.7,'carry accounts for most Long Drive distance');
 assert(f.x>f.carry,'normal drive still bounces and rolls');
}
console.log('Passed: forgiving Long Drive contact and carry-dominant distance balance.');
