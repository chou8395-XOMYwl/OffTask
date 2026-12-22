const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const D=require('./public/daily-core'),E=require('./public/golf-engine'),R=require('./public/golf-render');
const env={DailyGolf:D,GolfRender:R};env.window=env;env.globalThis=env;vm.runInNewContext(fs.readFileSync('public/daily-view.js','utf8'),env);const V=env.DailyView;
const h=D.course('2026-12-10','risk').holes[0],ball={x:0,y:0};
for(let n=0;n<h.islands.length;n++){const i=h.islands[n],a=Math.atan2(i.y,i.x),t=V.targetIsland(h,ball,a,0);assert.equal(t.index,n);assert(t.aligned);assert.equal(t.distance,Math.hypot(i.x,i.y));}
assert(!V.targetIsland(h,ball,Math.PI/2,0).aligned);
for(const w of [320,390,650]){const labels=V.islandLabels(h.islands.map(i=>({island:i,q:{x:w/2+(i.y/10),y:90}})),w,60);for(let i=0;i<labels.length;i++){assert(labels[i].x>=8);assert(labels[i].x+labels[i].width<=w-8+.001);if(i)assert(labels[i-1].x+labels[i-1].width+3.99<=labels[i].x);}}
// Exercise the real UI aiming functions: both controls update target/guide without snapping aim.
const src=fs.readFileSync('public/daily-app.js','utf8'),nodes={},$=id=>nodes[id]||(nodes[id]={textContent:'',value:0});
const code=src.slice(src.indexOf('function updateHud()'),src.indexOf("$('choose-club').onclick"))+src.slice(src.indexOf('function updateRiskAim('),src.indexOf("const planner=GolfPlanner.create"))+src.slice(src.indexOf('function setMotionAim('),src.indexOf('function canvasSize('));
const app={D,E,V,F:{modes:{normal:{name:'Normal'}}},window:{GolfControls:{label:'Touch'}},run:{course:D.course('2026-12-10','risk'),state:D.initial(),date:'2026-12-10',mode:'risk',difficulty:'normal'},riskTarget:0,aimTarget:null,shotShape:0,club:'driver',aim:Math.atan2(-30,65),baseAim:Math.atan2(-30,65),stage:'ready',practice:true,guide:null,guideCache:new Map(),$,dialog:{querySelectorAll:()=>[]},totalLabel:()=> '0 pts',hint:t=>{app.message=t},selected:()=>D.bag[0]};
app.hole=()=>({...h,difficulty:'normal',cup:{x:h.islands[app.riskTarget].x,y:h.islands[app.riskTarget].y},green:h.islands[app.riskTarget].r});vm.createContext(app);vm.runInContext(code,app);
const degrees=[];for(let n=0;n<h.islands.length;n++){const i=h.islands[n],angle=Math.atan2(i.y,i.x);app.setAim(angle);assert.equal(app.riskTarget,n);assert.equal(app.aim,angle,'aim is not magnetized');assert.equal($('remaining').textContent,Math.round(Math.hypot(i.x,i.y))+' yd');assert.equal($('stroke-label').textContent,i.points+' pts target');assert(app.guide&&Number.isFinite(app.guide.degrees));degrees.push(app.guide.degrees);}
assert(new Set(degrees).size>=4,'guides change with target distance');
const angle=Math.atan2(h.islands[2].y,h.islands[2].x)+.01;app.setMotionAim((angle-app.baseAim)/E.rad);assert.equal(app.riskTarget,2);assert(Math.abs(app.aim-angle)<1e-9);app.setAim(Math.PI/2);assert.match(app.message,/over water/);
app.club='sw';app.setAim(Math.atan2(-10,275));assert.equal(app.guide,null,'unreachable island has no misleading short backswing guide');assert.match(app.message,/Choose a club/);app.stage='swing';const locked=app.aim;app.setAim(0);assert.equal(app.aim,locked);
// Actual renderer keeps the aim marker centered while terrain and islands move with yaw.
let marks=[];const ctx=new Proxy({}, {get(o,k){if(k in o)return o[k];if(k==='createLinearGradient'||k==='createRadialGradient')return()=>({addColorStop(){}});return(...args)=>{if(k==='fillText'&&args[0]==='AIM')marks.push(args);for(const a of args)if(typeof a==='number')assert(Number.isFinite(a));};},set(o,k,v){o[k]=v;return true;}});
for(const aim of [-.5,0,.5]){marks=[];const before=JSON.stringify(h);V.scene(ctx,h,ball,aim,390,220,false,null,null);assert(marks.length);assert(Math.abs(marks[0][1]-195)<.01,'camera follows aim bearing');assert.equal(JSON.stringify(h),before);}
console.log('Passed: all five island targets, honest water warning, dynamic yardage/backswing, Touch/Motion synchronization, aim lock/no snapping, nonoverlapping mobile labels, camera rotation and immutable physics.');
// A dragged point controls distance as well as bearing; use the exact replay engine.
app.run={course:D.practiceCourse('2026-12-11','links'),state:D.initial(),date:'2026-12-11',mode:'links',difficulty:'normal'};
app.hole=()=>({...app.run.course.holes[0],difficulty:'normal'});app.stage='ready';app.club='driver';app.shotShape=0;app.aimTarget=null;
const strategic=app.hole(),layup=strategic.routes[0],beforeRun=JSON.stringify(app.run);
app.baseAim=Math.atan2(strategic.cup.y,strategic.cup.x);app.setAim(Math.atan2(layup.y,layup.x),layup);
const longGuide=app.guide,near={x:layup.x*.65,y:layup.y*.65};app.setAim(Math.atan2(near.y,near.x),near,true);
assert.equal(app.guide,longGuide,'drag leaves expensive guide calculation until release');
assert.equal(app.aimTarget.x,near.x);app.updateGuide();assert(app.guide.degrees<longGuide.degrees,'same bearing at a nearer distance needs a shorter backswing');
for(const shape of [-100,0,100]){app.shotShape=shape;app.updateGuide();const predicted=D.simulate(strategic,app.run.state.ball,{club:app.club,aim:app.aim,shape,samples:require('./public/golf-gesture').guideTrace(app.guide.degrees,'driver')});assert(Math.abs(Math.hypot(predicted.ball.x-near.x,predicted.ball.y-near.y)-app.guide.error)<1e-7,'guide describes the shaped replay, not an unshaped estimate');}
assert.equal(JSON.stringify(app.run),beforeRun,'planning and shaping consume no shot or state');
app.stage='swing';const lockedTarget=app.aimTarget;app.setAim(0,{x:25,y:0});assert.equal(app.aimTarget,lockedTarget,'target is locked during a swing');
for(const [w,H]of [[320,160],[390,390],[650,460]]){const tr=V.map(ctx,strategic,{x:0,y:0},0,w,H,false,null,layup);const pixel=tr.p(layup.x,layup.y),point=tr.world(pixel.x,pixel.y);assert(Math.hypot(point.x-layup.x,point.y-layup.y)<1e-8,'portrait map picking roundtrips the target exactly');}
console.log('Planner: independent target distance/bearing, deferred drag calculation, draw/straight/fade replay agreement, no scoring mutation, swing lock and exact portrait map coordinates passed.');
