const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const R=require('./public/golf-render'),D=require('./public/daily-core'),A=require('./public/golf-gesture'),C=require('./public/golf-characters');
// A terrain ellipse crossing the camera must remain visible instead of disappearing.
const shape=Array.from({length:64},(_,i)=>[5+10*Math.cos(i*Math.PI/32),8*Math.sin(i*Math.PI/32),0]);
for(const near of [-4,0,5,12]){const clipped=R.clipNear(shape,p=>p[0],near);assert(clipped.length>=3);assert(clipped.every(p=>p.every(Number.isFinite)&&p[0]>=near-1e-10));}
assert.equal(R.clipNear(shape,p=>p[0],16).length,0);
assert.deepEqual(R.clipNear([[2,0,0],[3,0,0],[3,2,0]],p=>p[0]),[[2,0,0],[3,0,0],[3,2,0]]);
const ctx=new Proxy({createLinearGradient:()=>({addColorStop(){}}),measureText:()=>({width:20})},{get:(o,k)=>k in o?o[k]:(...args)=>{for(const a of args)if(typeof a==='number')assert(Number.isFinite(a),'finite '+k);},set:(o,k,v)=>(o[k]=v,true)});
assert.equal(C.models.length,12);assert.equal(new Set(C.models.map(m=>m.id)).size,12);for(const model of C.models){assert(C.select(model.id));for(const angle of [0,1.5,3,-1.2])for(const side of [true,false])C.draw(ctx,{angle,side});assert.equal(C.current().id,model.id);}assert(!C.select('unknown'));
// Actual renderer executes through camera-plane crossings, flight and wide aiming.
const env={DailyGolf:D,GolfRender:R,GolfCharacters:C};env.globalThis=env;env.window=env;vm.runInNewContext(fs.readFileSync('public/daily-view.js','utf8'),env);
for(const mode of ['links','night','risk','updown','mini'])for(const h of D.course('2026-12-10',mode).holes)for(const aim of [-1.2,0,1.2]){env.DailyView.scene(ctx,h,{x:0,y:0},aim,390,180,false,null,{a:0});for(const x of [0,h.length*.45,h.length*.75,h.length])env.DailyView.scene(ctx,h,{x:0,y:0},aim,390,600,false,{x,y:10,z:3},null);}
// The far island is reachable with ordinary tempo variation, including slight contact errors.
const course=D.course('2026-12-10','risk'),island=course.holes[0].islands.at(-1);for(const difficulty of ['normal','pro','tour'])for(const tempo of [.25,.30])for(const offset of [-1,0,1]){let found=0;for(const aimOffset of [-.10,-.05,0,.05,.10])for(let deg=90;deg<=175;deg++){const samples=A.guideTrace(deg,'driver',tempo).map(s=>({...s,r:s.r+offset/.3})),q={club:'driver',aim:Math.atan2(island.y,island.x)+aimOffset,samples},r=D.apply({...course,difficulty},D.initial(),q);if(r.result.pointsEarned===800){found++;assert.equal(r.state.total,800);assert.equal(r.state.cards[0].points,800);assert(!r.result.penalty);assert(Math.abs(r.result.hit.ballMph/r.result.hit.clubheadMph-r.result.hit.smashFactor)<1e-9);assert(r.result.hit.smashFactor<=1.5);}}assert(found>=3,`${difficulty} ${tempo} ${offset}: playable far-island window`);}
assert.equal(D.suggest({...course.holes[0],cup:island},{x:0,y:0}),'driver');
for(const difficulty of ['normal','pro','tour']){let state=D.initial();for(let n=0;n<5;n++)state=D.apply({...course,difficulty},state,{club:'driver',aim:Math.atan2(island.y,island.x),samples:A.guideTrace(110,'driver')}).state;assert(state.done);assert.equal(state.total,4000);assert.equal(state.cards.reduce((sum,c)=>sum+c.points,0),state.total);}
const flat={...course.holes[0],islands:null,length:1000,width:200,cup:{x:900,y:0},green:20};const drive=t=>D.simulate(flat,{x:0,y:0},{club:'driver',aim:0,samples:A.guideTrace(175,'driver',t)});assert(drive(.25).carry>320);assert(drive(.15).carry>350);assert(drive(.15).total>400);
console.log('Golf upgrade: terrain clipping, all 12 animated characters, every course renderer, 18 far-island contact/tempo/difficulty combinations, 330-yard reference carry, 400+ total potential and consistent score/smash arithmetic passed.');
// Replay interpolation is smooth, leaves physics untouched, and never draws across a portal jump.
{
 const points=[{x:0,y:0,z:0,t:0},{x:10,y:2,z:4,t:1},{x:20,y:4,z:0,t:2}],before=JSON.stringify(points),V=env.DailyView;
 const mid=V.sampleFlight(points,.5).point;assert.equal(mid.x,5);assert.equal(mid.y,1);assert.equal(mid.z,2);assert.equal(V.sampleFlight(points,9).point.x,20);assert.equal(V.sampleFlight([points[0]],1).point.x,0);assert.equal(JSON.stringify(points),before);
 const warp=[{x:0,y:0,z:0,t:0},{x:1,y:0,z:0,t:1,jump:true},{x:80,y:0,z:0,t:1.1}];const snap=V.sampleFlight(warp,1.05);assert.equal(snap.point.x,80);assert(snap.trail.every(p=>p.x===80));
 for(const mode of ['links','night','risk','mini']){const h=D.course('2026-12-10',mode).holes[0],state=JSON.stringify(h);for(const [w,H]of [[320,440],[390,700],[650,300]])env.DailyView.scene(ctx,h,points[0],0,w,H,mode==='night',mid,null,null,{trail:points});assert.equal(JSON.stringify(h),state);}
 console.log('Flight art: interpolated replay, exact resting coordinates, portal breaks, compact/tall/wide rendering and immutable course/physics data passed.');
}
