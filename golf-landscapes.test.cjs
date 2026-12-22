const assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),vm=require('node:vm');
const D=require('./public/daily-core'),A=require('./public/golf-gesture'),E=require('./public/golf-engine'),R=require('./public/golf-render'),C=require('./public/golf-characters');
// Published daily layouts are immutable. Risk & Reward is a separately tuned all-time game.
const historical=['2026-12-09','2026-12-10'].flatMap(date=>Object.keys(D.modes).filter(mode=>mode!=='risk').map(mode=>D.course(date,mode)));
assert.equal(crypto.createHash('sha256').update(JSON.stringify(historical)).digest('hex'),'2702ecec1ae39756d5f09c7b34e0ecf0b644cc7e51f27a8fe1d55a9963e709c3');
const designs=new Set();
for(let n=11;n<=31;n++)for(const mode of ['links','night','par3','pin','updown']){
 const date=`2026-12-${n}`,c=D.course(date,mode);assert.deepEqual(c,D.course(date,mode));
 assert.equal(new Set(c.holes.map(h=>h.design)).size,c.holes.length);
 for(const h of c.holes){if(!h.strategy)designs.add(h.design);assert.equal(D.surface(h,h.cup.x,h.cup.y),'green');assert(!['water','out'].includes(D.surface(h,0,0)));assert(D.widthAt(h,h.length*.5)>h.width*.8);assert(Number.isFinite(D.height(h,h.length*.5,0)));}
}
assert.equal(designs.size,6);
// New scenery, profile golfers, and camera lag render at phone sizes without changing physics.
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:()=>({width:20})},{get:(o,k)=>k in o?o[k]:(...args)=>{for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),'finite '+k);},set:(o,k,v)=>(o[k]=v,true)});
const env={DailyGolf:D,GolfRender:R,GolfCharacters:C};env.globalThis=env;env.window=env;vm.runInNewContext(fs.readFileSync('public/daily-view.js','utf8'),env);
for(const mode of ['links','night','par3','pin','updown','mini'])for(const h of D.course('2026-12-11',mode).holes){const before=JSON.stringify(h);for(const [w,H]of [[320,180],[390,600],[650,300]]){env.DailyView.scene(ctx,h,{x:0,y:0},0,w,H,mode==='night',null,{a:0});env.DailyView.scene(ctx,h,{x:0,y:0},0,w,H,mode==='night',{x:h.length*.6,y:0,z:10},null,null,{cameraPoint:{x:h.length*.5,y:0,z:8}});}assert.equal(JSON.stringify(h),before);}
console.log('Passed: historical daily layouts preserved, six deterministic landscape designs, dry starts/cups, new phone scenery.');
