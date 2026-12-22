const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('./public/daily-core'),A=require('./public/golf-gesture'),V=require('./public/golf-view');
const flat={...D.course('2026-12-10','links').holes[0],length:1000,width:90,bend:0,elevation:0,slope:0,contour:0,cup:{x:900,y:0},green:1000,hazards:[],objects:[]};
const q={club:'putter',aim:0,samples:A.guideTrace(25,'putter')};
for(const difficulty of ['normal','pro','tour']){
 const baseline=D.simulate({...flat,difficulty},{x:0,y:0},q),h={...flat,cup:{x:baseline.ball.x+1,y:baseline.ball.y}};
 for(const mode of ['links','night','par3','updown','mini']){
  const c={mode,difficulty,holes:[h]},state=D.initial(),before=JSON.stringify(state),out=D.apply(c,state,q);
  assert(out.result.gimme&&out.finishedHole&&out.state.done,mode+' gimme finishes round');
  assert.equal(out.state.total,2);assert.equal(out.state.cards[0].strokes,2);assert(out.state.cards[0].gimme);assert(!out.state.cards[0].pickedUp);assert(!out.result.holed);assert.equal(JSON.stringify(state),before);
  assert(Math.abs(out.result.gimmeDistanceFt-3)<.01);assert(Math.abs(out.result.ball.x-baseline.ball.x)<.001,'actual resting ball is retained');
  const cap=mode==='updown'?8:12,capped=D.apply(c,{...state,strokes:cap-1,total:cap-1},q);assert.equal(capped.state.total,cap);assert(!capped.result.gimme);
 }
 const pin=D.apply({mode:'pin',difficulty,holes:[h]},D.initial(),q);assert(!pin.result.gimme);assert(Math.abs(pin.result.distanceFt-3)<.01);
 const sunk=D.apply({mode:'links',difficulty,holes:[{...h,cup:{...baseline.ball}}]},D.initial(),q);assert(sunk.result.holed);assert(!sunk.result.gimme);assert.equal(sunk.state.total,1);
}
const result={hit:{},settled:true,holed:false,penalty:0,ball:{x:5/3,y:0}},h={...flat,cup:{x:0,y:0}};
assert(D.gimmeEligible(h,result));assert(!D.gimmeEligible(h,{...result,ball:{x:5/3+.00001,y:0}}));
for(const change of [{hit:null},{settled:false},{penalty:1},{holed:true}])assert(!D.gimmeEligible(h,{...result,...change}));
assert(!D.gimmeEligible({...h,hazards:[{type:'water',x:5/3,y:0,rx:1,ry:1}]},result));
const env={DailyGolf:D};env.window=env;vm.runInNewContext(fs.readFileSync('public/daily-view.js','utf8'),env);
for(const [w,H]of [[320,568],[390,600],[844,390]]){
 const putt=env.DailyView.followFrame(h,{x:3,y:0},w,H),chip=env.DailyView.followFrame(h,{x:25,y:0},w,H),drive=env.DailyView.followFrame(h,{x:300,y:0},w,H);
 assert(putt.back<7&&chip.back<10&&drive.back<=28);assert(putt.back<chip.back&&chip.back<drive.back);
 for(const f of [putt,chip,drive]){const ballY=H*.24+f.lift*w*.85/f.back;assert(ballY>H*.35&&ballY<H*.75,'ball framed in phone viewport');}
}
const points=[{x:0,y:0,z:0,t:0},{x:2,y:0,z:0,t:1}];assert.equal(env.DailyView.sampleFlight(points,.5).origin,points[0]);
const near=new V.FollowCamera('wedge'),far=new V.FollowCamera('driver');near.course={target:20};far.course={target:300};const f={t:.01,x:0,y:0,z:0,vz:0,carry:null,ended:false};near.update(f);far.update(f);assert(near.back<far.back);assert(near.project(f).scale>far.project(f).scale*2);
console.log('Passed: 5-foot boundary, safe resting shots only, actual hole-outs, one added stroke, scorecards/caps, all difficulties and stroke modes, proximity scoring preserved, adaptive phone camera framing.');
