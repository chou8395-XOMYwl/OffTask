const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const D=require('./public/daily-core'),A=require('./public/golf-gesture');
const daily=fs.readFileSync('public/daily-app.js','utf8'),send=daily.slice(daily.indexOf('async function sendShot(){'),daily.indexOf('function contactRating'));
const lab=fs.readFileSync('public/golf-lab.js','utf8'),miss=lab.slice(lab.indexOf('function completeMiss(){'),lab.indexOf('function demo(data)'));
(async()=>{
 for(const mode of [...Object.keys(D.modes),...D.championships.map(c=>c.id)])for(const difficulty of ['normal','pro','tour'])for(const practice of [false,true]){
  const run={mode,difficulty,state:{...D.initial(),strokes:2,total:8,ball:{x:40,y:12}},revision:3};const before=JSON.stringify(run);let retries=0;
  const env={stage:'swing',s:{hit:null},run,practice,window:{GolfControls:{isMotion:true,retryNoContact(){retries++;env.stage='ready';}}},hint(){throw Error('must not enter scoring');},api(){throw Error('must not submit');},D};
  vm.runInNewContext(send,env);await env.sendShot();assert.equal(retries,1);assert.equal(env.stage,'ready');assert.equal(JSON.stringify(run),before,'ball, score, hole and revision unchanged');
 }
 for(const mode of ['drive','approach','wedge','putt']){let records=0,retries=0;const env={isDemo:false,window:{GolfControls:{isMotion:true,retryNoContact(){retries++;}}},G:{mode,record(){records++;}}};vm.runInNewContext(miss+';completeMiss()',env);assert.equal(retries,1);assert.equal(records,0);}
 // A real contact, including weak mishits, must continue to scoring instead of receiving a retry.
 let retries=0,saving=0;const env={stage:'swing',s:{hit:{quality:.01}},window:{GolfControls:{isMotion:true,retryNoContact(){retries++;}}},hint(){saving++;throw Error('entered normal save');}};vm.runInNewContext(send,env);await assert.rejects(()=>env.sendShot(),/entered normal save/);assert.equal(saving,1);assert.equal(retries,0);
 // Touch misses retain their existing rules.
 env.stage='swing';env.s.hit=null;env.window.GolfControls.isMotion=false;await assert.rejects(()=>env.sendShot(),/entered normal save/);assert.equal(retries,0);
 console.log('Motion free retry: all 11 course modes × 3 difficulties × ranked/practice preserve ball, strokes, attempts and revision; four challenges skip recording; real contact and Touch retain normal scoring.');
})();
