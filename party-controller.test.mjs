import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-handset.js';
import './public/party-parade.js';

const C=globalThis.PartyCore;
function lobby(n){
 const room={people:C.names.slice(0,n).map((name,char)=>({char,name})),input:{}};
 C.lobby(room,10000);
 return room
}

for(const n of [1,2,5,12]){
 const s=lobby(n);
 assert.ok(C.startSeries(s,{mode:'random',rounds:8},10001));
 assert.equal(s.phase,'roulette');
 assert.equal(s.world.gateCount,0);
 assert.equal(s.offers.length,3);
 assert.equal(new Set(s.offers).size,3);
 const {door,at}=s.draw,chosen=s.offers[door],before=structuredClone(s.world.b);
 assert.ok(C.menu.includes(chosen));
 for(let me=-1;me<n;me++){
  const view=C.snapshot(s,me,me===0,at);
  assert.deepEqual(view.draw,{door,at});
  assert.deepEqual(view.offers,s.offers);
  if(me>=0)assert.equal(C.voteAt(s,me,(door+1)%3),false);
  const bodies=structuredClone(before);
  PartyParade.fly(PartyParade.draw(view,at-1),bodies);
  assert.deepEqual(bodies,before);
  const draw=PartyParade.draw(view,at+2360);
  assert.equal(draw.door,door);
  PartyParade.fly(draw,bodies);
  for(const p of bodies){
   assert.ok(Math.abs(p.x-C.gate(door).x)<1e-6);
   assert.ok(Math.abs(p.z+4.01)<1e-6);
   assert.equal(p.pull.scale,0)
  }
  const still=structuredClone(before);
  PartyParade.fly(PartyParade.draw(view,at+2360,true),still);
  assert.ok(still.every((p,i)=>p.x===before[i].x&&p.z===before[i].z&&p.pull.scale===0))
 }
 assert.deepEqual(s.world.b,before);
 C.update(s,s.until);
 assert.equal(s.phase,'intro');
 assert.equal(s.game,chosen);
 assert.equal(C.snapshot(s,0,true,s.since).draw,null);
 assert.ok(C.holdPractice(s,0,s.since+100));
 C.update(s,s.since+60000);
 assert.equal(s.phase,'intro')
}
{
 const s=lobby(4);
 C.startSeries(s,{mode:'vote',rounds:8},10001);
 assert.equal(s.phase,'ballot');
 assert.equal(C.voteAt(s,0,1),true);
 assert.equal(PartyParade.draw(C.snapshot(s,0,true,10003),10003),undefined)
}
{
 const s=lobby(4);
 assert.ok(C.intro(s,38,10000));
 C.update(s,s.until);
 const w=s.world,G=C.putt;
 for(const x of [Infinity,NaN,'0',5,-4.25001,null,{}])assert.equal(G.strike(w,0,x),false);
 assert.equal(w.play.shots[0],null);
 for(const [i,x] of [0,-3.25,3.25,1.625].entries()){
  assert.ok(C.drive(w,i,G.vector(w.t,w.t)));
  assert.ok(G.strike(w,i,x));
  assert.equal(w.play.shots[i].x,x);
  assert.ok(!('chosen' in w.b[i]));
 }
 assert.deepEqual(w.play.shots.map(q=>q.value),[3,1,1,0]);
 assert.equal(w.b[0].score,0);
 C.update(s,s.since+1300);
 assert.deepEqual(w.b.map(p=>p.score),[3,1,1,0]);
 const t=w.t;
 C.drive(w,0,G.vector(t,t));
 assert.ok(G.strike(w,0));
 assert.equal(w.play.shots[0].x,0)
}
{
 const s={phase:'action',game:40,code:'ABCD',me:0,screenOn:true};
 const mode=PartyHandset.mode;
 assert.equal(mode(s),'pad');
 assert.equal(mode(s,true),'');
 assert.equal(mode(s,false,true),'mirror');
 assert.equal(mode({...s,me:-1}),'');
 assert.equal(mode({...s,screenOn:false}),'');
 assert.equal(mode({...s,code:''}),'');
 for(const game of [38,44])assert.equal(mode({...s,game}),'precision');
 for(const game of [14,21])assert.equal(mode({...s,phase:'duel',game}),'precision');
 assert.equal(mode({...s,phase:'quick',game:45}),'panel');
 assert.equal(mode({...s,phase:'intro'}),'')
}
console.log('Random castles, practice, manual shots and paired controller views passed');
