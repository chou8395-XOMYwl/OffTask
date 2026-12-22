import assert from 'node:assert/strict';
import './worker/party-api.mjs';
const C=globalThis.PartyCore;
let random=373;
Math.random=()=>((random=random*16807%2147483647)-1)/2147483646;
function room(n){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'Pal '+char})),input:{}};
 C.lobby(s,100000);
 return s
}
// Check every game with one untouched device. Join, ready, rejoin and neutral
// stick packets must not earn participation or a team payout.
for(const g of C.menu){
 const n=12,s=room(n);
 assert(C.intro(s,g,100000));
 s.series={round:1,rounds:1,used:[g]};
 const inactive=s.lead??s.world?.lead??0;
 assert(C.accept(s,inactive,true,s.since+30));
 C.update(s,s.until);
 for(let watch=0;watch<140&&s.phase!=='done';watch++){
  for(let i=0;i<n;i++){
   if(i===inactive){
    if(s.phase==='action')C.drive(s.world,i,[0,0]);
    continue
   }
   if(s.phase==='action')C.drive(s.world,i,[.6,.5],'skill');
   if(s.phase==='quick'){
    const at=s.extra.open+100,key=g===15?0:C.taps.expected(s.extra,s.start[i]);
    C.taps.submit(s,i,s.turn,[[1,key,at]],at)
   }
   if(['write','draw','team','aim','vote','bet','duel'].includes(s.phase)){
    const phone=C.snapshot(s,i,false,s.since+1000);
    const v={write:'joke '+i,draw:[10101,3344,6466,1982],team:phone.jet?{body:1,boost:i%3,at:phone.jet.red-250}:i%2,
     aim:[.8,.2],vote:phone.choices?.findIndex(c=>!c.mine),bet:i%2,
     duel:g===26?phone.duel?.kind??0:g===21?phone.duel?.beats?.indexOf(2)??1:i%9}[s.phase];
    C.accept(s,i,v,v?.at??s.since+1000)
   }
  }
  C.update(s,s.until)
 }
 assert.equal(s.phase,'done',C.games[g]);
 assert.equal(s.people[inactive].earned,0,C.games[g]);
 assert.equal(s.people[inactive].total,0,C.games[g])
}
// One intentional action early in a game still counts after reconnecting.
// Missing a later cue or sitting out a late verse never erases earned points.
for(const g of [28,29]){
 let s=room(4);C.intro(s,g,100000);
 s.series={round:1,rounds:1,used:[g]};C.update(s,s.until);
 {
  const at=s.extra.open+230;
  assert(C.taps.submit(s,0,s.turn,[[1,C.taps.expected(s.extra,s.start[0]),at]],at))
 }
 s=JSON.parse(JSON.stringify(s));
 while(s.phase!=='done')C.update(s,s.until);
 assert.equal(s.people[0].earned,10);
 assert.ok(s.people.slice(1).every(p=>p.earned===0))
}
const format=g=>g===8||C.teams.bosses.includes(g)?'boss':C.teams.formats[g]?'team':
 [12,41,50].includes(g)?'partners':[18,20,22,23].includes(g)?'social':'solo';
// Each set of doors has different input patterns while the pool permits.
// Exercise both voter selection and random draws, including at two seats.
for(const n of [2,3,7,12])for(const mode of ['vote','random']){
 for(let run=0;run<25;run++){
  const s=room(n);C.startSeries(s,{mode,rounds:8},100000);
  const sets=[[3,10],[28,29,41],[7,30,31,40,42],[11,14,27,21],[12,15]];
  for(let k=0;k<8;k++){
   assert.equal(s.offers.length,3);
   assert.equal(new Set(s.offers.map(format)).size,3);
   assert(s.offers.every(g=>C.pool(n).includes(g)));
   for(const group of sets){
    const count=s.offers.filter(g=>group.includes(g)).length;
    assert(count<=1);
    if(group.includes(s.series.used.at(-1)))assert.equal(count,0)
   }
   C.pickPortal(s,s.until);
   assert.equal(s.phase,'intro');
   if(k<7){C.phase(s,'break',s.since,1);C.update(s,s.until)}
  }
  assert.equal(new Set(s.series.used).size,8);
  if(mode==='random'){
   const order=s.series.used,formats=order.map(format);
   assert([0,3,7,10,14,15,27,30,32,34,38,39,42,45,47,52,54,55].includes(order[0]));
   assert([1,7,30,40,42,43,45,46,47,54,55,56].includes(order.at(-1)));
   assert(new Set(formats).size>=3);
   // The last game prioritizes a high energy finish.
   for(let k=1;k<7;k++)assert.notEqual(formats[k],formats[k-1])
  }
 }
}
// Three visits to Tap Trio should cover all eight games with a target
// round splitting the two high-focus slots. Play through actual breaks so
// we also exercise the replacement roster in a one-player party.
for(const n of [1,2,3,12]){
 const s=room(n),seen=new Set();
 let previous=[];
 for(let attempt=0;attempt<3;attempt++){
  assert(C.startSeries(s,{mode:'quick'},100000));
  const list=s.series.playlist.slice();
  assert.equal(list.length,3);
  assert.ok([28,45,15].includes(list[0]));
  assert.ok([27,21,11].includes(list[1]));
  assert.ok([29,14].includes(list[2]));
  assert.ok(!list.some(g=>previous.includes(g)));
  const played=[];
  for(let k=0;k<80&&s.phase!=='done';k++){
   if(s.phase==='intro')played.push(s.game);
   C.update(s,s.until)
  }
  assert.equal(s.phase,'done');
  assert.deepEqual(played,list);
  for(const g of played)seen.add(g);
  previous=list;
  C.lobby(s,s.until)
 }
 assert.deepEqual(seen,new Set([11,14,15,21,27,28,29,45]))
}
console.log('Checked idle seats in 51 games, 200 mixed parties and Tap Trio rotation.');
