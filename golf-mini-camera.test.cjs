const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('./public/daily-core'),A=require('./public/golf-gesture'),R=require('./public/golf-render');
const env={DailyGolf:D,GolfRender:R};env.globalThis=env;env.window=env;vm.runInNewContext(fs.readFileSync('public/daily-view.js','utf8'),env);const V=env.DailyView;
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}})}, {get:(o,k)=>k in o?o[k]:(...args)=>{for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),'finite '+k);},set:(o,k,v)=>(o[k]=v,true)});
const themes=new Map();for(let n=11;n<=25;n++)for(const h of D.course(`2026-12-${n}`,'mini').holes)themes.set(h.theme,h);
let frames=0,banks=0,portals=0;
for(const h of themes.values())for(const aim of [-1.3,-.4,0,.4,1.3]){
 const before=JSON.stringify(h),q={club:'putter',aim,samples:A.guideTrace(40,'putter')},r=D.simulate(h,{x:0,y:0},q),saved=JSON.stringify(r);
 banks+=r.events.includes('Rail bank')||r.events.includes('Bumper rebound');portals+=r.events.includes('Portal transfer');
 for(const [w,H]of [[320,170],[390,220],[390,620],[650,300]]){
  const c=V.miniCamera(h,{x:0,y:0},aim,w,H),ball=c.project(0,0,.12),ahead=c.project(Math.cos(aim)*3,Math.sin(aim)*3,0);
  assert(Math.abs(ball.x-w/2)<1e-6);assert(ball.y>H*.4&&ball.y<H*.85);assert(ahead.y<ball.y,'forward recedes into screen');assert(Math.abs(ahead.x-w/2)<1e-6,'camera turns with aim');
  V.scene(ctx,h,{x:0,y:0},aim,w,H,true);
  for(let t=0;t<=r.points.at(-1).t;t+=.35){const replay=V.sampleFlight(r.points,t),camera=V.miniCamera(h,{x:0,y:0},aim,w,H,replay.point,replay),p=camera.project(replay.point.x,replay.point.y,replay.point.z+.07);assert(p&&p.x>w*.1&&p.x<w*.9&&p.y>H*.12&&p.y<H*.9,'rolling ball stays visible');V.scene(ctx,h,{x:0,y:0},aim,w,H,true,replay.point,null,null,replay);frames++;}
  const transform=V.map(ctx,h,{x:0,y:0},aim,w,H);const point=transform.p(7,2),roundTrip=transform.world(point.x,point.y);assert(Math.abs(roundTrip.x-7)<1e-6&&Math.abs(roundTrip.y-2)<1e-6,'overhead aim stays accurate');
 }
 assert.equal(JSON.stringify(h),before);assert.equal(JSON.stringify(r),saved);assert.deepEqual(D.simulate(h,{x:0,y:0},q),r);
}
const portalHole=[...themes.values()].find(h=>h.theme===1),portal=portalHole.objects.find(o=>o.type==='portal'),look={x:portal.toX,y:portal.toY,z:.05};
const cam=V.miniCamera(portalHole,{x:0,y:0},0,390,620,look,{cameraPoint:{x:portal.x,y:portal.y,z:.05}}),pixel=cam.project(look.x,look.y,look.z);assert(Math.abs(pixel.x-195)<.01,'portal camera snaps to exit');
assert.equal(themes.size,6);assert(banks>0);assert(frames>200);
console.log(`Passed: all six mini courses, ${frames} perspective frames, moving aim, visible bank/roll camera, portal snap, exact map picking and unchanged shot physics/scoring.`);
// The collapsed shot sheet must not hide the resting ball on small phones.
for(const h of themes.values())for(const [w,H,inset]of [[320,468,280],[390,730,275]]){
 const look={x:5,y:0,z:D.height(h,5,0)+.05},replay={cameraPoint:look,reviewInset:inset};
 const camera=V.miniCamera(h,{x:0,y:0},0,w,H,look,replay),p=camera.project(look.x,look.y,look.z+.07);
 assert(p.y>20&&p.y<H-inset-12,'review leaves the ball visible above the sheet');
 V.scene(ctx,h,{x:0,y:0},0,w,H,true,look,null,null,replay);
}
console.log('Mini golf result framing keeps the resting ball visible above compact reviews on both phone sizes.');
