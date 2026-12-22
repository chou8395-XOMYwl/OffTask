const assert=require('node:assert/strict'),D=require('./public/daily-core'),A=require('./public/golf-gesture');
const c=D.course('2026-12-10','risk'),h=c.holes[0],driver=D.bag.find(c=>c.id==='driver');
assert.equal(h.islands.at(-1).r,18);let previous=Infinity;for(const i of h.islands){const angle=Math.asin(i.r/Math.hypot(i.x,i.y));assert(angle<previous,'farther islands still demand more precise aim');previous=angle;}
for(const difficulty of ['normal','pro','tour']){
 const raw=A.replay(A.guideTrace(110,'driver').map(p=>({...p,r:p.r+3})),'driver').hit;
 const base=D.strike(driver,raw,difficulty,0),soft=D.strike(driver,raw,difficulty,0,true);
 assert(soft.efficiency>base.efficiency);assert(Math.abs(soft.face)<=Math.abs(base.face));assert.equal(soft.u,base.u,'honest strike location');
 assert(Math.abs(soft.ballMph/soft.clubheadMph-soft.smashFactor)<1e-9);
 const shaped=D.strike(driver,raw,difficulty,70,true);assert.equal(shaped.selectedShape,70);assert(shaped.curve>soft.curve,'intentional fade retained');
}
const raw=A.replay(A.guideTrace(110,'driver').map(p=>({...p,r:p.r+5})),'driver').hit,eff=['normal','pro','tour'].map(d=>D.strike(driver,raw,d,0,true).efficiency);assert(eff[0]>eff[1]&&eff[1]>eff[2],'difficulty ordering retained');
const pure=A.replay(A.guideTrace(110,'driver'),'driver').hit,standard=D.strike(driver,pure),assisted=D.strike(driver,pure,'normal',0,true);assert(Math.abs(assisted.velocity-standard.velocity)<1e-8,'reference center power unchanged');
const slow=A.replay(A.guideTrace(110,'driver',.30),'driver').hit,slowBase=D.strike(driver,slow),slowSoft=D.strike(driver,slow,'normal',0,true);assert(Math.abs(slowSoft.clubheadMph-assisted.clubheadMph)<Math.abs(slowBase.clubheadMph-standard.clubheadMph),'small tempo variation softened');assert(slowSoft.clubheadMph<assisted.clubheadMph,'swing speed still matters');
let count=0;for(const i of h.islands){const g=D.recommend({...h,cup:i,green:i.r},{x:0,y:0},'driver');let islandHits=0;for(const tempo of [.85,1,1.15])for(const offset of [-3,0,3])for(const angle of[-.02,0,.02]){const q={club:'driver',aim:Math.atan2(i.y,i.x)+angle,samples:A.guideTrace(g.degrees,'driver',.25*tempo).map(p=>({...p,r:p.r+offset/.3}))},out=D.apply(c,D.initial(),q);if(out.result.pointsEarned===i.points){count++;islandHits++;assert.equal(out.state.total,i.points);assert(!out.result.penalty);}assert.equal(out.state.hole,1);assert(Math.abs(out.result.hit.ballMph/out.result.hit.clubheadMph-out.result.hit.smashFactor)<1e-8);}assert(islandHits>=6,i.name+' has multiple forgiving scoring paths');}
assert(count>=60,'ordinary varied strokes can hold the islands');
const miss=D.apply(c,D.initial(),{club:'driver',aim:Math.PI/2,samples:A.guideTrace(110,'driver')});assert.equal(miss.result.pointsEarned,0);assert(miss.result.penalty);assert.equal(miss.state.hole,1);
console.log('Passed: expanded but progressively harder islands, lower contact/tempo penalties, honest speed/contact stats, unchanged reference power, preserved shaping and difficulty, '+count+'/135 varied scoring shots, water remains zero.');
