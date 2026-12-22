const assert=require('node:assert/strict'),D=require('./public/daily-core'),A=require('./public/golf-gesture'),E=require('./public/golf-engine');
const h=D.strategicCourse('2026-12-11','par3').holes.find(h=>h.design==='bell'),start={x:0,y:0},aim=Math.atan2(h.cup.y,h.cup.x);
// The recording's 149-yard Golden Creek approach: the old rounded 79-degree guide splashes.
const short={club:'seven',aim,samples:A.guideTrace(79,'iron')},splash=D.simulate(h,start,short);
assert.equal(splash.penalty,1);assert(splash.drop.x>90&&splash.drop.x<120);assert.equal(D.surface(h,splash.drop.x,splash.drop.y),'fairway');assert.deepEqual(splash.ball,splash.drop);assert.notDeepEqual(splash.landing,splash.drop);assert.equal(splash.points.at(-1).x,splash.landing.x,'flight still finishes at the splash');
for(let a=0;a<8;a++)assert(!['water','out'].includes(D.surface(h,splash.drop.x+Math.cos(a*Math.PI/4)*1.5,splash.drop.y+Math.sin(a*Math.PI/4)*1.5)),'drop has dry clearance');
const course={mode:'par3',holes:[h],par:3},applied=D.apply(course,D.initial(),short);assert.equal(applied.state.total,2);assert.equal(applied.state.strokes,2);assert.equal(applied.finishedHole,false);assert.deepEqual(applied.state.ball,splash.drop);
for(const [mode,cap] of [['par3',12],['updown',8]]){
 const before={...D.initial(),strokes:cap-1,total:cap-1+6};
 const final=D.apply({...course,mode},before,short);
 assert.equal(final.result.penalty,1);assert.equal(final.state.total,6+cap);
 assert.equal(final.state.cards[0].strokes,cap);assert(final.state.cards[0].pickedUp);assert(final.state.done);
}
const club=D.suggest(h,start),c=D.bag.find(c=>c.id===club),guide=D.recommend(h,start,club);assert.equal(club,'nine','choose the higher loft that can stop closer');assert(guide.waterSafe);assert(Number.isInteger(guide.degrees),'displayed whole-degree recommendation matches simulation');
for(const length of [.97,1,1.03])for(const tempo of [.2,.4,.6])for(const offset of [-2.5,0,2.5]){const r=D.simulate(h,start,{club,aim,samples:A.guideTrace(Math.round(guide.degrees)*length,c.base,tempo).map(p=>({...p,r:p.r+offset/.3}))});assert.equal(r.penalty,0,'rounded recommendation clears water with clean human-speed swings');}
const fallback=D.recommend(h,start,'seven');assert(fallback.degrees>79);assert(fallback.error>5,'an imprecise club is not described as an exact match');
// Walking backward finds the bank most recently crossed, including a later water hazard.
const fake={...h,strategy:undefined,length:300,cup:{x:290,y:0},green:12,width:50,bend:0,hazards:[{type:'water',x:40,y:0,rx:10,ry:40},{type:'water',x:120,y:0,rx:10,ry:40}],objects:[]};
const route=Array.from({length:121},(_,x)=>({x,y:0,z:20,t:x/20})),drop=D.waterDrop(fake,start,route);assert(drop.x>95&&drop.x<110);assert.equal(D.surface(fake,drop.x,drop.y),'fairway');
const out=D.simulate({...fake,hazards:[]},start,{club:'driver',aim:Math.PI/2,samples:A.guideTrace(150,'driver')});assert.equal(out.penalty,1);assert(!out.drop);assert.deepEqual(out.ball,start);
const risk=D.course('2026-12-11','risk'),miss=D.simulate(risk.holes[0],start,{club:'seven',aim:.5,samples:A.guideTrace(100,'iron')});assert.equal(miss.penalty,1);assert(!miss.drop);assert.deepEqual(miss.ball,start);assert.equal(D.apply(risk,D.initial(),{club:'seven',aim:.5,samples:A.guideTrace(100,'iron')}).result.pointsEarned,0);
console.log('Water/guide: dry near-bank drop, one penalty, persisted next-shot position, last crossed bank, unchanged OB/island rules, exact displayed degrees, better club and 27 length/tempo/contact variations clear the recorded creek.');
