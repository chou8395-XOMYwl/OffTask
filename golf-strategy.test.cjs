const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),vm=require('node:vm');
const D=require('./public/daily-core'),A=require('./public/golf-gesture'),R=require('./public/golf-render'),C=require('./public/golf-characters');
const old=['2026-12-09','2026-12-10','2026-12-11'].flatMap(d=>Object.keys(D.modes).map(m=>D.course(d,m)));
assert.equal(crypto.createHash('sha256').update(JSON.stringify(old)).digest('hex'),'7f08e09227120e16451debde9d5cb91c7ad733b3b62513b17a015608018c5b6a','published layouts through Dec 11 unchanged');
assert.equal(D.course('2026-12-11','links').version,2);assert.equal(D.strategicCourse('2026-12-11','links').version,4);
const designs=new Map();
for(let n=0;n<90;n++){const date=new Date(Date.UTC(2026,11,12+n)).toISOString().slice(0,10);for(const mode of ['links','par3']){
 const c=D.strategicCourse(date,mode);assert.deepEqual(c,D.strategicCourse(date,mode));assert.equal(c.version,4);assert.equal(new Set(c.holes.map(h=>h.design)).size,3);if(mode==='links')assert.deepEqual(c.holes.map(h=>h.par).sort(),c.featured?[3,4,5]:[4,4,5]);if(c.featured)assert.deepEqual(c.holes.map(h=>h.design),['dogwood','bell','azalea']);
 for(const h of c.holes){if(!designs.has(h.design))designs.set(h.design,h);assert.equal(D.surface(h,0,0),'fairway');assert.equal(D.surface(h,h.cup.x,h.cup.y),'green');assert.equal(D.surface(h,h.greenCenter.x,h.greenCenter.y),'green');for(const p of h.routes)assert(!['water','out','sand'].includes(D.surface(h,p.x,p.y)),h.design+' marked landing area is dry');if(h.par>3&&h.design!=='burn')assert(h.fairway.some(p=>Math.abs(p.y-h.cup.y*p.x/h.cup.x)>D.widthAt(h,p.x)+10),'bend exceeds the fairway width');}
}}
assert.equal(designs.size,10);for(const h of designs.values())for(const o of h.hazards.filter(o=>o.type==='sand'))assert.equal(D.surface(h,o.x,o.y),'sand','visible bunker centers play as sand, including the island edge');
const env={DailyGolf:D,GolfRender:R,GolfCharacters:C};env.globalThis=env;env.window=env;vm.runInNewContext(fs.readFileSync('public/daily-view.js','utf8'),env);
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:t=>({width:t.length*6})},{get:(o,k)=>k in o?o[k]:(...args)=>{for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),'finite '+k);},set:(o,k,v)=>(o[k]=v,true)});
for(const h of designs.values())for(const [w,H]of [[320,240],[390,600],[650,300]]){
 const before=JSON.stringify(h),map=env.DailyView.map(ctx,h,{x:0,y:0},0,w,H);for(const p of [{x:0,y:0},h.cup,...h.routes]){const q=map.p(p.x,p.y),back=map.world(q.x,q.y);assert(Math.hypot(p.x-back.x,p.y-back.y)<1e-8,'map taps round-trip on shifted doglegs');}
 env.DailyView.scene(ctx,h,{x:0,y:0},0,w,H,false);env.DailyView.scene(ctx,h,{x:0,y:0},.4,w,H,false,{x:h.length*.5,y:0,z:10});assert.equal(JSON.stringify(h),before,'rendering cannot mutate physics');
}
// Same club, power and aim: curve changes whether the shortcut clips the trees.
for(const [id,degrees,aim,shape]of [['azalea',110,.045,60],['sandbelt',110,.075,-60],['coast',80,.075,-60]]){
 const h=designs.get(id),q={club:'driver',aim,samples:A.guideTrace(degrees,'driver')},straight=D.simulate(h,{x:0,y:0},q),shaped=D.simulate(h,{x:0,y:0},{...q,shape});assert(straight.events.includes('Tree contact · speed lost'));assert(!shaped.events.includes('Tree contact · speed lost'));assert.equal(shaped.penalty,0);assert.equal(D.surface(h,shaped.ball.x,shaped.ball.y),'fairway');assert(shaped.total>straight.total+25);
}
// Polygon water is playable physics, not decoration: a ground shot cannot roll across.
const bell=designs.get('bell'),water=bell.hazards.find(h=>h.type==='water'),x=water.points[0][0];
assert.equal(D.surface(bell,x+9,0),'water');assert.equal(D.simulate(bell,{x:x+3,y:0},{club:'putter',aim:0,samples:A.guideTrace(42,'putter')}).penalty,1);
let finished=0,maxShots=0,forgiving=0,variations=0;
for(const h of designs.values()){
 let ball={x:0,y:0};
 for(let turn=0;turn<8;turn++){
  const targets=turn===0&&h.par>3?[h.routes[0]]:[h.cup,...h.routes.filter(p=>p.x>ball.x+15)],distance=Math.hypot(h.cup.x-ball.x,h.cup.y-ball.y);let best=null;
  const clubs=distance<12&&D.surface(h,ball.x,ball.y)==='green'?D.bag.filter(c=>c.id==='putter'):D.bag.filter(c=>c.id!=='putter');
  for(const target of targets)for(const c of clubs)for(const shape of c.base==='putter'?[0]:[0,-60,60]){
   const aim=Math.atan2(target.y-ball.y,target.x-ball.x),g=D.recommend(h,ball,c.id,target,{aim,shape});if(!g)continue;
   const q={club:c.id,aim,shape,samples:A.guideTrace(g.degrees,c.base)},r=D.simulate(h,ball,q),left=Math.hypot(r.ball.x-h.cup.x,r.ball.y-h.cup.y),cost=turn===0&&h.par>3?Math.hypot(r.ball.x-target.x,r.ball.y-target.y):left+(D.surface(h,r.ball.x,r.ball.y)==='sand'?12:0);
   if(!r.penalty&&(!best||cost<best.cost))best={cost,r,q,base:c.base,degrees:g.degrees};
  }
  assert(best,'at least one safe shot');
  if(turn===0)for(const offset of [-2,0,2])for(const power of [.97,1,1.03]){const r=D.simulate(h,ball,{...best.q,aim:best.q.aim+offset*Math.PI/180,samples:A.guideTrace(best.degrees*power,best.base)});variations++;if(!r.penalty)forgiving++;}
  ball=best.r.ball;if(best.r.holed||D.gimmeEligible(h,best.r)){finished++;maxShots=Math.max(maxShots,turn+1);break;}
 }
}
assert.equal(finished,10,'every design has a playable route using real club traces');assert(maxShots<=6);assert(forgiving/variations>=.8,'Normal tolerates small errors on planned shots');
console.log(`World courses: 180 daily rounds / 540 holes, ten distinct inspirations, unchanged archives, exact map picking, physical hazards and tree/shape choices; ${finished} designs finished within ${maxShots} shots; ${forgiving}/${variations} slightly varied opening shots stayed dry.`);
