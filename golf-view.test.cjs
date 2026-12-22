const assert=require('node:assert/strict'),E=require('./public/golf-engine.js'),V=require('./public/golf-view.js');
for(const id of Object.keys(E.clubs))for(const shape of [-1,0,1]){
 const s=E.replay(E.demo(id==='putter'?25:100,shape,id),id);assert(s.hit);const f=E.flight(s.hit,id),camera=new V.FollowCamera(id);let flight=false,roll=false;
 while(!f.ended){E.stepFlight(f);const before=JSON.stringify(f);camera.update(f);assert.equal(JSON.stringify(f),before,'camera must not alter shot physics');const p=camera.project(f);assert(p&&Number.isFinite(p.x)&&Number.isFinite(p.y));assert(p.x>20&&p.x<340&&p.y>50&&p.y<350,'follow view retains the ball');if(f.z>.1)flight=true;if(f.carry!==null&&f.z===0)roll=true;}
 assert(camera.finishT!==null);if(id!=='putter'){assert(flight&&roll);assert(camera.landing);assert.equal(camera.landing.x,f.carry);assert(camera.peak>0);assert(camera.bounces>0);}if(id!=='putter')assert.equal(camera.project({x:camera.x-1,y:0,z:0}),null);else{const pin=camera.project({x:3,y:0,z:0}),tee=camera.project({x:0,y:0,z:0});assert(pin.y<tee.y);assert(pin.x>tee.x);assert(pin.y>130&&pin.y<320);}
}
console.log('Passed: 12 flight-camera scenarios, ball visibility, actual landing/rollout/apex, behind-camera clipping, and no physics mutation.');

// Fixed putting landmarks must not drift or zoom when a long putt rolls past them.
const fixed=new V.FollowCamera("putter"),landmark=fixed.project({x:3,y:0,z:0});fixed.update({t:4,x:18,y:1,z:0,vz:0,carry:null,ended:false});assert.deepEqual(fixed.project({x:3,y:0,z:0}),landmark);assert(fixed.project({x:18,y:1,z:0}).y>130);

// Split overview is presentation-only and handles every target, obstacle and swing state.
{
 const C=require('./public/golf-course-view.js'),M=require('./public/golf-modes.js'),E=require('./public/golf-engine.js');
 const assert=require('node:assert/strict');
 const ctx=new Proxy({}, {get(t,k){if(k==='createLinearGradient')return()=>({addColorStop(){}});if(k in t)return t[k];return(...args)=>{for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),`${k} finite coordinate`);};},set(t,k,v){t[k]=v;return true;}});
 for(const mode of Object.keys(M.modes))for(let i=0;i<M.modes[mode].count;i++){
  const course=M.course(mode,i),club=M.modes[mode].club,s=E.replay(E.demo(club==='putter'?25:90,0,club),club),f=E.flight(s.hit,club,{course});
  const before=JSON.stringify({course,s,f});C.draw(ctx,course,club,s,null,3);C.draw(ctx,course,club,s,f,3);assert.equal(JSON.stringify({course,s,f}),before);
  while(!f.ended)E.stepFlight(f);C.draw(ctx,course,club,s,f,0);
 }
 console.log('Passed: split course overview across every golf layout, finite geometry and no simulation mutation.');
}

// New follow-view artwork and live metrics remain finite through flight and roll.
{
 const M=require('./public/golf-modes.js');let drawings=0;
 const ctx=new Proxy({}, {get(t,k){if(k==='createLinearGradient')return()=>({addColorStop(){}});if(k in t)return t[k];return(...args)=>{for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),`${k}: finite follow-view drawing`);};},set(t,k,v){t[k]=v;return true;}});
 for(const mode of Object.keys(M.modes)){const club=M.modes[mode].club,course=M.course(mode,0),shot=E.replay(E.demo(club==='putter'?25:90,0,club),club),f=E.flight(shot.hit,club,{course}),c=new V.FollowCamera(club);c.course=course;let nextDraw=0;
 while(!f.ended){E.stepFlight(f);c.update(f);if(f.t>=nextDraw){const before=JSON.stringify(f);V.draw(ctx,c,f,club);assert.equal(JSON.stringify(f),before);nextDraw+=.5;drawings++;}}V.draw(ctx,c,f,club);
 }assert(drawings>12);console.log('Passed: full follow-view artwork and stats across all four golf modes, including flight, landing, rollout and rest; no physics mutation.');
}
