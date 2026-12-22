import assert from 'node:assert/strict';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,ten=[54,58,53,60,55,59,61,52,56,57];
import './public/party-venues.js';
// Repainting a room must not restart the scenery or carry it into the plaza.
const scenes=new Set();
const sky={classList:{toggle(name,on){assert.equal(name,'venue');this.on=on}}};
for(const g of ten){
 PartyVenues.show(g,sky);
 assert.equal(sky.classList.on,true);
 assert.match(sky.innerHTML,/^<svg .*<\/svg>$/);
 assert.doesNotMatch(sky.innerHTML,/NaN|undefined|<script|https?:/);
 scenes.add(sky.innerHTML);
 sky.innerHTML='unchanged';
 PartyVenues.show(g,sky);
 assert.equal(sky.innerHTML,'unchanged')
}
assert.equal(scenes.size,10);
PartyVenues.show(-1,sky);
assert.equal(sky.classList.on,false);
assert.equal(sky.innerHTML,'');
let seed=50182;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
function room(n,partyMode,practice=n===1){
 const people=Array.from({length:n},(_,char)=>({char,name:'Player '+(char+1)}));
 const s={people,practice,input:{},partyMode};
 C.lobby(s,100000);
 return s
}
const restart=s=>JSON.parse(JSON.stringify(s));
function ready(s,n){
 const at=s.since+2000;
 for(let i=0;i<n;i++)assert.ok(C.accept(s,i,true,at));
 C.update(s,at);
 assert.equal(s.until,at+C.countdownMs);
 C.update(s,s.until)
}
assert.equal(C.startSeries(room(1,'remote',false),{mode:'spotlightTen'},100001),false);
for(const partyMode of ['couch','remote'])for(let n=1;n<=12;n++){
 let s=room(n,partyMode);
 assert.ok(C.startSeries(s,{mode:'spotlightTen'},100001));
 assert.deepEqual(s.series.playlist,ten);
 const totals=Array(n).fill(0);
 for(const [j,game] of ten.entries()){
  assert.equal(s.phase,'intro');
  assert.equal(s.game,game);
  assert.equal(s.series.round,j+1);
  assert.equal(s.people.filter(p=>!p.bot).length,n);
  ready(s,n);
  assert.equal(s.phase,'action');
  for(let k=0;k<240&&s.phase==='action';k++){
   for(let i=0;i<n;i++)C.drive(s.world,i,[Math.cos(i+k*.23),Math.sin(i-k*.28)],'skill');
   C.update(s,Math.min(s.until,s.world.at+200));
   if(k===45)s=restart(s)
  }
  assert.equal(s.phase,j===9?'done':'break');
  assert.equal(s.upNext,undefined);
  assert.ok(s.start.every(row=>Number.isFinite(row.score)));
  for(let i=0;i<n;i++){
   const p=s.people[i];
   assert.ok(p.earned>=0&&p.earned<=10);
   assert.equal(p.total,totals[i]+=p.earned)
  }
  if(j===9)break;
  s=restart(s);
  C.update(s,s.until)
 }
 assert.deepEqual(s.series.used,ten);
 assert.ok(totals.some(v=>v>0))
}
// A random set previews the server's next choice over the podium. It must
// survive a cold restore without a second roll or a redundant selection screen.
for(const partyMode of ['couch','remote'])for(const n of [2,4,12]){
 let s=room(n,partyMode);
 C.startSeries(s,{mode:'random',rounds:8},100001);
 assert.equal(s.phase,'roulette');
 C.update(s,s.until);
 const seen=new Set();
 for(let j=0;j<8;j++){
  assert.equal(s.phase,'intro');
  assert.ok(!seen.has(s.game));
  seen.add(s.game);
  ready(s,n);
  for(let k=0;k<150&&!['done','break'].includes(s.phase);k++)C.update(s,s.until);
  if(j===7){assert.equal(s.phase,'done');break}
  assert.equal(s.phase,'break');
  assert.equal(s.until-s.since,6000);
  const next=s.upNext;
  assert.ok(C.pool(n).includes(next)&&!seen.has(next));
  s=restart(s);
  for(const i of [-1,0,n-1])assert.equal(C.snapshot(s,i,i===0,s.since).upNext,next);
  C.update(s,s.until);
  assert.equal(s.game,next);
  assert.equal(s.upNext,undefined)
 }
}
for(const removed of [12,20,23,37]){
 for(const n of [1,4,12])assert.equal(C.intro(room(n,'remote'),removed,100001),false);
 const s=room(4,'couch');
 C.startSeries(s,{mode:'vote',rounds:8},100001);
 s.offers[1]=removed;
 C.update(s,s.since+20);
 assert.equal(s.phase,'ballot');
 assert.ok(s.offers.every(g=>C.menu.includes(g)))
}
for(const invalid of [12,20,23,37,61]){
 const s=room(2,'remote');
 C.startSeries(s,{mode:'random',rounds:8},100001);
 s.series.used=[54];
 s.upNext=invalid;
 s.people[1].left=true;
 C.phase(s,'break',100003,6);
 C.update(s,s.until);
 assert.equal(s.phase,'intro');
 assert.ok(C.pool(1).includes(s.game)&&s.game!==54)
}
console.log('Spotlight Ten passed for 1–12 seats in both modes, plus 8-round draws, cold restores and retired-game checks.');
