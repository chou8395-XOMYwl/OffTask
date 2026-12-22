const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),vm=require('node:vm');
const D=require('./public/daily-core'),A=require('./public/golf-gesture'),R=require('./public/golf-render'),C=require('./public/golf-characters');
assert.equal(D.inspirations.length,48);assert.equal(new Set(D.inspirations.map(t=>t.id)).size,48);assert.equal(D.inspirations.filter(t=>t.par===3).length,18);assert.equal(D.inspirations.filter(t=>t.par>3).length,30);
const archive=['2026-12-11','2026-12-12'].flatMap(d=>Object.keys(D.modes).map(m=>D.course(d,m)));
assert.equal(crypto.createHash('sha256').update(JSON.stringify(archive)).digest('hex'),'4181cb88fd3f65437acf5206bf994099fd80ec824897b4cc5ccd2fd3b872ff5b');
const designs=new Map(),last=new Map(),featureNames=new Set();let completeRosterDay=null;
for(const m of ['links','par3'])for(const h of D.course('2026-12-12',m).holes)last.set(h.design,-1);
for(let n=0;n<730;n++){
 const date=new Date(Date.UTC(2026,11,13+n)).toISOString().slice(0,10),today=[];
 for(const mode of ['links','par3']){const c=D.course(date,mode);assert.equal(c.version,5);assert.deepEqual(c,D.course(date,mode));assert.equal(c.holes.length,3);if(mode==='par3')assert(c.holes.every(h=>h.par===3));if(c.featured)featureNames.add(c.featured);
 for(const h of c.holes){assert(!today.includes(h.design),'no same-day repeat across the two events');today.push(h.design);assert(n-(last.get(h.design)??-1000)>(h.par===3?4:7),'cooldown for '+h.design+' on '+date);last.set(h.design,n);if(!designs.has(h.design))designs.set(h.design,h);for(const p of [{x:0,y:0},h.cup,...h.routes])assert(!['water','out','sand'].includes(D.surface(h,p.x,p.y)),h.design+' dry marked landing');assert.equal(D.surface(h,h.cup.x,h.cup.y),'green');}
 }
 if(designs.size===48&&completeRosterDay===null)completeRosterDay=n+1;
}
assert.equal(designs.size,48);assert.equal(featureNames.size,8);assert(completeRosterDay<=20,'all designs enter rotation, not just the features');
assert.equal(new Set(D.inspirations.map(t=>JSON.stringify([t.path,t.sand,t.water,t.trees]))).size,48,'distinct authored geometry');
const returned=D.rotationPlan('2027-01-01');returned.links[0]='mutated';assert.notEqual(D.rotationPlan('2027-01-01').links[0],'mutated');
console.log('Two-year rotation: no same-day duplicates, seven intervening days for long holes, four for short holes; all 48 seen within',completeRosterDay,'days; eight rotating features.');
const env={DailyGolf:D,GolfRender:R,GolfCharacters:C};env.globalThis=env;env.window=env;vm.runInNewContext(fs.readFileSync('public/daily-view.js','utf8'),env);
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:t=>({width:t.length*6})},{get:(o,k)=>k in o?o[k]:(...args)=>{for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),'finite '+k);},set:(o,k,v)=>(o[k]=v,true)});
for(const h of designs.values())for(const [w,H]of [[320,240],[390,600],[650,300]]){
 const before=JSON.stringify(h),map=env.DailyView.map(ctx,h,{x:0,y:0},0,w,H);for(const p of [{x:0,y:0},h.cup,...h.routes]){const q=map.p(p.x,p.y),back=map.world(q.x,q.y);assert(Math.hypot(p.x-back.x,p.y-back.y)<1e-8,'map taps round-trip on shifted doglegs');}
 env.DailyView.scene(ctx,h,{x:0,y:0},0,w,H,false);env.DailyView.scene(ctx,h,{x:0,y:0},.4,w,H,false,{x:h.length*.5,y:0,z:10});assert.equal(JSON.stringify(h),before,'rendering cannot mutate physics');
}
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
assert.equal(finished,48,'every design has a playable route using real club traces');assert(maxShots<=7);assert(forgiving/variations>=.8,'Normal tolerates small errors on planned shots');
console.log(`World Tour: 48 distinct designs, exact map picking and real club traces; ${finished} designs finished within ${maxShots} shots; ${forgiving}/${variations} slightly varied opening shots stayed dry.`);
