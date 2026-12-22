import assert from 'node:assert/strict';
import './worker/party-api.mjs';
const C=globalThis.PartyCore;
const restart=new Set([53,58,59,60,61]);
const load=s=>JSON.parse(JSON.stringify(s));
const games=[54,58,53,60,55,59,61,52,56,57];

// Recreate the distinguishing v187 fields on a serialized room. Keep
// this test independent of git history and avoid shipping old game code.
function legacy(w){
 const a=w.play;
 switch(w.g){
 case 52: for(const p of w.b){delete p.samples;delete p.precision;p.paid=false}break;
 case 53: delete a.beat;a.pads=[{x:0,z:0,ripe:0,type:1}];break;
 case 54: delete a.prize;a.cases=[{x:1,z:-1,rare:true}];break;
 case 55: delete a.zaps;w.b[1].coast={by:0,rail:1,far:false};break;
 case 56: for(const p of w.b){delete p.liftAt;delete p.landed;delete p.drift;delete p.foamAt}break;
 case 57: delete a.serial;a.beds=[{x:0,z:0,pest:1}];break;
 case 58: delete a.cloth;a.marks=[{x:0,z:-1,ready:0}];break;
 case 59: for(const p of w.b)delete p.express;a.early=3.35;break;
 case 60: delete a.flares;a.peek=[2,1,0];break;
 case 61: a.boilers=[0,1].map(()=>({steps:2,queued:-1}));break
 }
}
function room(g,partyMode){
 const people=Array.from({length:4},(_,char)=>({char,name:'P'+char,key:'k'+char}));
 const s={people,partyMode,captain:'k1',screens:[{id:1,key:'tv'}]};
 C.lobby(s,1000);
 const prior=games.slice(0,games.indexOf(g));
 s.series={playlist:games.slice(),spotlightTen:true,rounds:10,round:prior.length+1,used:prior};
 assert(C.intro(s,g,2000));
 s.people.forEach((p,i)=>p.total=8+i);
 s.people[3].left=s.world.b[3].left=true;
 return load(s)
}
function playable(s){
 if(s.phase==='intro')C.update(s,s.until);
 assert.equal(s.phase,'action');
 C.drive(s.world,1,[.8,.4],'skill');
 C.update(s,s.world.at+250);
 for(const seat of [-1,0,1]){
  const v=C.snapshot(s,seat,seat===1,s.world.at);
  assert.equal(v.host,seat===1);
  assert.equal(v.world.b[3].left,true);
  JSON.stringify(v,(k,x)=>{
   if(typeof x==='number')assert(Number.isFinite(x),s.game+' invalid '+k);
   return x
  })
 }
}
for(const mode of ['remote','couch'])for(const g of games){
 for(const live of [false,true]){
  const s=room(g,mode);
  if(live){
   C.update(s,s.until);
   s.world.b[0].score=4;s.world.b[0].started=true
  }else C.accept(s,1,true,s.since+5);
  const now=s.since+10,before=structuredClone(s);
  assert.equal(C.update(s,now),false);
  assert.deepEqual(s,before,'current board should remain unchanged');
  legacy(s.world);
  assert.equal(C.update(s,now),true);
  for(const k of ['people','captain','series','sides','screens','recentGames','game'])assert.deepEqual(s[k],before[k]);
  if(restart.has(g)){
   assert.equal(s.phase,'intro');
   assert.equal(s.turn,before.turn+1);
   assert.deepEqual(s.input,{});
   assert.equal(s.world.b[0].score,0)
  }else{
   for(const k of ['phase','turn','input','until'])assert.deepEqual(s[k],before[k]);
   assert.equal(s.world.b[0].score,before.world.b[0].score);
   if(g===54)assert.deepEqual(s.world.play.prize,{x:1,z:-1});
   if(g===55)assert.equal(s.world.b[1].coast,null);
   if(g===57)assert.equal(s.world.play.beds.length,15)
  }
  assert.equal(C.update(s,now+1),false,'upgrade happens once');
  playable(load(s))
 }
 for(const scenario of ['both','expired','savedOnly']){
  const s=room(g,mode);
  assert(C.groupPractice(s,2150));
  C.update(s,s.until);
  legacy(s.warmup.saved.world);
  if(scenario!=='savedOnly')legacy(s.world);
  const turn=s.turn,now=scenario==='expired'?s.warmup.ends:s.since+1;
  assert(C.update(s,now));
  if(scenario!=='expired'){
   assert(s.warmup);
   if(scenario==='savedOnly')assert.equal(s.turn,turn);
   playable(s);
   assert(C.finishPractice(s,s.world.at,true))
  }
  assert.equal(s.phase,'intro');
  assert(!s.warmup);
  assert.equal(C.update(s,s.since+1),false,'saved match board is ready');
  assert.deepEqual(s.people.map(p=>p.total),[8,9,10,11]);
  playable(s)
 }
}
console.log('Spotlight room upgrades passed for Remote, TV, and group practice.');
