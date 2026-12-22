const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('./public/daily-core'),A=require('./public/golf-gesture'),R=require('./public/golf-render'),C=require('./public/golf-characters');
assert.equal(D.championships.length,4);const fingerprints=new Set();
const env={DailyGolf:D,GolfRender:R,GolfCharacters:C};env.window=env;env.globalThis=env;vm.runInNewContext(fs.readFileSync('public/daily-view.js','utf8'),env);
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:t=>({width:t.length*6})},{get:(o,k)=>k in o?o[k]:(...args)=>{for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),'finite '+k);},set:(o,k,v)=>(o[k]=v,true)});
let reached=0,variants=0,dry=0;const solutions=[];
for(const meta of D.championships){const c=D.championshipCourse(meta.id);assert.equal(c.holes.length,9);assert.equal(c.par,35);assert.deepEqual(c,D.course('2028-12-15',meta.id));
 for(const base of c.holes){fingerprints.add(JSON.stringify([base.fairway,base.hazards,base.objects,base.landPads]));for(const p of [{x:0,y:0},base.cup,...base.routes])assert(!['water','out','sand'].includes(D.surface(base,p.x,p.y)),base.name+' dry route '+JSON.stringify(p));
 for(const [w,H]of [[320,230],[390,600],[650,300]]){const before=JSON.stringify(base),m=env.DailyView.map(ctx,base,{x:0,y:0},0,w,H);for(const p of [...base.routes,base.cup]){const q=m.p(p.x,p.y),back=m.world(q.x,q.y);assert(Math.hypot(p.x-back.x,p.y-back.y)<1e-8);}env.DailyView.scene(ctx,base,{x:0,y:0},.3,w,H,false);assert.equal(JSON.stringify(base),before);}
 let ball={x:0,y:0},shots=[];for(let turn=0;turn<11;turn++){
 const h={...base,difficulty:'normal'},routes=h.routes.filter(p=>p.x>ball.x+45),targets=turn===0&&h.par>3?[h.routes[0]]:h.landPads&&routes.length?[routes[0],h.cup]:[h.cup,...routes];let best=null;
 for(const target of targets){const distance=Math.hypot(target.x-ball.x,target.y-ball.y),putt=distance<12&&D.surface(h,ball.x,ball.y)==='green';const clubs=putt?D.bag.filter(c=>c.id==='putter'):D.bag.filter(c=>c.id!=='putter'&&c.stock>=distance*.72&&c.stock<=distance*1.85);if(!clubs.length)clubs.push(D.bag[0]);
 for(const club of clubs)for(const shape of club.base==='putter'?[0]:[0,-55,55]){const aim=Math.atan2(target.y-ball.y,target.x-ball.x),g=D.recommend(h,ball,club.id,target,{aim,shape});if(!g)continue;const shot={club:club.id,aim,shape,samples:A.guideTrace(g.degrees,club.base)},r=D.simulate(h,ball,shot),cost=Math.hypot(r.ball.x-target.x,r.ball.y-target.y)+(target===h.cup?0:5);if(!r.penalty&&(!best||cost<best.cost))best={shot,r,cost,degrees:g.degrees,base:club.base};}}
 assert(best,base.name+' safe shot');shots.push(best.shot);
 if(turn===0)for(const offset of [-1.5,0,1.5])for(const power of [.98,1,1.02]){const r=D.simulate(h,ball,{...best.shot,aim:best.shot.aim+offset*Math.PI/180,samples:A.guideTrace(best.degrees*power,best.base)});variants++;if(!r.penalty)dry++;}
 // The same planned stroke is deterministic across both controls; difficulty remains explicit.
 for(const difficulty of ['pro','tour']){const r=D.simulate({...base,difficulty},ball,best.shot);assert(Number.isFinite(r.ball.x)&&Number.isFinite(r.ball.y));assert(r.penalty===0||r.penalty===1);}
 ball=best.r.ball;if(best.r.holed||D.gimmeEligible(h,best.r)){reached++;solutions.push({course:meta.id,hole:base.name,shots:shots.length});break;}
 }
 assert(solutions.some(s=>s.hole===base.name),'reachable '+base.name);console.log(meta.id,base.name,shots.length);
 }
}
assert.equal(fingerprints.size,36);assert.equal(reached,36);assert(dry/variants>=.8);console.log(JSON.stringify({reached,variants,dry,maxShots:Math.max(...solutions.map(s=>s.shots))}));
