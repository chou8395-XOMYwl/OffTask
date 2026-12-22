const assert=require('node:assert/strict'),D=require('./public/daily-core.js'),A=require('./public/golf-gesture.js');
const miss={club:'putter',aim:0,samples:[{t:0,a:0,r:100},{t:1,a:0,r:100}]};
for(const mode of ['par3','pin','updown']){
 const c=D.course('2026-12-10',mode);assert.deepEqual(c,D.course(c.date,mode));assert.notDeepEqual(c,D.course('2026-12-11',mode));assert.equal(c.holes.length,mode==='pin'?5:3);
 if(mode==='par3'){assert.equal(c.par,9);assert.ok(c.holes.every(h=>h.par===3&&h.length>=75&&h.length<=200));}
 if(mode==='updown'){assert.deepEqual(c.holes.map(h=>D.surface(h,0,0)),['fairway','sand','rough']);let a=D.apply(c,D.initial(),{club:'lw',aim:0,samples:A.guideTrace(30,'wedge')});assert.equal(a.finishedHole,false);assert.deepEqual(a.state.ball,a.result.ball);assert.equal(a.state.strokes,1);let s=D.initial();for(let n=0;n<8;n++)s=D.apply(c,s,miss).state;assert.equal(s.hole,1);assert.equal(s.cards[0].strokes,8);assert.equal(s.cards[0].pickedUp,true);}
 if(mode==='pin'){let s=D.initial();for(let i=0;i<5;i++){const a=D.apply(c,s,miss);s=a.state;assert.equal(a.finishedHole,true);assert.equal(a.result.distanceFt,600);}assert.equal(s.done,true);assert.equal(s.total,300000);assert.equal(D.formatTotal(mode,s.total,s.cards.length),'600.00 ft avg');assert.throws(()=>D.apply(c,s,miss));}
}
// Real generated setups remain playable, with actual chip positions feeding subsequent putts.
for(const date of ['2026-12-10','2026-12-11','2026-12-22'])for(const mode of ['par3','pin','updown']){
 const c=D.course(date,mode);let s=D.initial(),shots=0;
 while(!s.done&&shots++<30){const h=c.holes[s.hole],club=D.suggest(h,s.ball),g=D.recommend(h,s.ball,club);assert.ok(g);const a=D.apply(c,s,{club,aim:Math.atan2(h.cup.y-s.ball.y,h.cup.x-s.ball.x),samples:A.guideTrace(g.degrees,D.bag.find(b=>b.id===club).base)});assert.ok(a.result.points.every(p=>[p.x,p.y,p.z,p.t].every(Number.isFinite)));s=a.state;}
 assert.ok(s.done,date+' '+mode+' finishes');assert.ok(s.cards.every(c=>!c.pickedUp),date+' '+mode+' reachable cups');if(mode==='pin')assert.ok(s.total<300000,'clean shots outperform misses');
}
console.log('Passed: three new modes, daily variation, par-3 ranges, five-shot distance scoring, miss penalties, true follow-up lies, eight-stroke cap, and complete playable generated rounds.');
