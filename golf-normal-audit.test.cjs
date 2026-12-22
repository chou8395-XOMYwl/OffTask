const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const E=require('./public/golf-engine'),A=require('./public/golf-gesture'),D=require('./public/daily-core'),M=require('./public/golf-modes'),Motion=require('./public/golf-motion-core');
const difficultySrc=fs.readFileSync('public/golf-difficulty.js','utf8');
for(const [query,saved,expected]of [['',null,'normal'],['?difficulty=normal','tour','normal'],['?difficulty=pro','normal','pro'],['?difficulty=tour','normal','tour'],['?difficulty=invalid','tour','normal']]){const env={location:{search:query},URLSearchParams,localStorage:{getItem:()=>saved}};env.globalThis=env;vm.runInNewContext(difficultySrc,env);assert.equal(env.GolfDifficulty.read(),expected);}
function samples(id,motion){if(!motion)return A.guideTrace(id==='putter'?22:90,id);const m=new Motion.MotionTrace(E.clubs[id].cap,id==='putter',0);let old=0;for(let i=1;i<=100&&!m.hit;i++){const t=i/60,peak=id==='putter'?8:30,a=t<.7?peak*(1-Math.cos(Math.PI*t/.7))/2:peak-peak*2*(t-.7)/.3;m.sample([0,(a-old)*60,0],t*1000);old=a;}assert(m.hit);return m.samples;}
const lab=fs.readFileSync('public/golf-lab.js','utf8'),impact=lab.slice(lab.indexOf('function impact(){'),lab.indexOf('function showShotReview(){'));
let miniChecks=0,dailyChecks=0;
for(const motion of [false,true])for(const mode of Object.keys(M.modes)){
 const club=M.modes[mode].club,trace=samples(club,motion).map(p=>({...p,r:p.r+3})),raw=A.replay(trace,club).hit;assert(raw&&Math.abs(raw.u)>0);
 const values=[];for(const difficulty of ['normal','pro','tour']){const nodes={},$=id=>nodes[id]||(nodes[id]={textContent:'',innerHTML:''}),ref=A.replay(A.guideTrace(raw.peak/E.rad,club),club).hit;const env={G:{mode,difficulty},s:{hit:{...raw},t:2},E,A,club,currentGuide:()=>({degrees:raw.peak/E.rad,referenceSpeed:ref.speed}),window:{GolfControls:{isMotion:motion}},shotShape:0,notified:false,shotAt:null,note(){},say(){},$,isDemo:true};vm.runInNewContext(impact+';impact()',env);const hit=env.s.hit;values.push(hit.efficiency);assert(Math.abs(hit.ballMph/hit.clubheadMph-hit.smashFactor)<1e-8);assert(!/NaN|undefined/.test($('analysis').textContent));const b=M.board(mode,difficulty,motion?'motion':'touch');assert.deepEqual(M.parseBoard(b),{mode,difficulty,controls:motion?'motion':'touch'});miniChecks++;}
 assert(values[0]>values[1]&&values[1]>values[2],mode+' Normal preserves most speed');assert(values[0]>.9,mode+' small error is forgiving in Normal');
}
for(const motion of [false,true])for(const mode of Object.keys(D.modes))for(const club of D.bag.filter(c=>mode!=='mini'||c.id==='putter')){
 const h=D.course('2026-12-10',mode).holes[0],q={club:club.id,aim:Math.atan2(h.cup.y,h.cup.x),samples:samples(club.base,motion).map(p=>({...p,r:p.r+3}))};const results=['normal','pro','tour'].map(difficulty=>D.simulate({...h,difficulty},{x:0,y:0},q));
 const efficiencies=results.map(r=>r.hit.efficiency);assert(efficiencies[0]>efficiencies[1]&&efficiencies[1]>efficiencies[2],mode+'/'+club.id+' normal is easiest');assert(efficiencies[0]>.9);
 for(const r of results){assert(Number.isFinite(r.total));assert(Math.abs(r.hit.ballMph/r.hit.clubheadMph-r.hit.smashFactor)<1e-8);}dailyChecks+=3;
}
for(const id of ['driver','iron','wedge']){const center=Motion.strike({peak:30,speed:120,off:0},id,0),small=Motion.strike({peak:30,speed:120,off:9},id,0);assert.equal(small.rating,'Pure');assert(small.velocity/center.velocity>.98,'unranked motion labs remain forgiving');}
console.log('Normal audit passed: fresh-player defaults, explicit Normal overrides saved Tour, '+miniChecks+' live mini-game impact cases, '+dailyChecks+' daily/skill/club/control cases, difficulty ordering, speed stats, separate boards and forgiving Motion labs.');
