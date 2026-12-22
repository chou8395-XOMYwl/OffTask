import assert from 'node:assert/strict';
import './worker/party-api.mjs';

const C=globalThis.PartyCore;
function room(count,game){
 const people=Array.from({length:count},(_,char)=>({char,name:'Player '+char}));
 const s={people,input:{}};
 C.lobby(s,100000);
 assert.ok(C.intro(s,game,100000));
 C.update(s,s.until);
 return s
}
function press(s,i,elapsed,key=C.taps.expected(s.extra,s.start[i],s.extra.open+elapsed),latency=0){
 const at=s.extra.open+elapsed;
 assert.ok(C.taps.submit(s,i,s.turn,[[s.start[i].seq+1,key,at]],at+latency))
}

// Give the more accurate band the higher network delay. Use accepted tap times
// and team averages, irrespective of the number of players in either band.
for(let count=2;count<=12;count++){
 for(const fast of [0,1]){
  const s=room(count,28);
  for(let round=1;round<=5;round++){
   const q=s.extra;
   for(const [i,team] of q.bands.entries()){
    for(let k=0;k<q.path.length;k++)press(s,i,q.window+q.beat*k+(team===fast?0:q.center+1),q.path[k],team===fast?300:10)
   }
   C.update(s,q.end);
   assert.equal(q.result.values[fast],2*(q.path.length+1));
   assert.equal(q.result.values[1-fast],q.path.length+1);
   assert.equal(q.result.winner,fast);
   assert.equal(q.result.finish,undefined);
   for(const seat of [-1,0,count-1]){
    const view=C.snapshot(s,seat,false,q.end);
    assert.deepEqual(view.quick.result,q.result)
   }
   // Polling the result twice or leaving the results screen cannot double count.
   C.update(s,q.end+100);
   C.update(s,s.until);
   assert.equal(q.wins[fast],round)
  }
  assert.equal(s.phase,'done');
  assert.equal(s.teamResult.winner,fast);
  assert.equal(s.teamResult.values[fast],5);
  assert.equal(s.teamResult.values[1-fast],0)
 }
}
// The room advances first, just as it does when a phone submits taps.
// A note hit before the cut can arrive after it. Only the first valid
// copy can change the result, even if the caller retries the whole batch.
for(const [hit,lag,counts] of [[-15,365,true],[-1,400,true],[-1,401,false],[0,0,false]]){
 const s=room(2,28),q=s.extra;
 press(s,0,q.window);press(s,0,q.window+q.beat);
 const send=q.end+hit,arrive=send+lag;
 const last=[[3,q.path.at(-1),send]];
 C.update(s,arrive);
 assert(C.taps.submit(s,0,s.turn,last,arrive));
 assert.equal(s.start[0].score,counts?6:4);
 C.update(s,Math.max(q.end+400,arrive));
 assert.deepEqual(q.result.values,[counts?6:4,0]);
 assert.equal(C.taps.submit(s,0,s.turn,last,q.end+450),false);
 assert.deepEqual(q.wins,[1,0])
}
for(const gap of [-1,0,1]){
 const s=room(3,28),q=s.extra;
 // A tie is never decided by which team struck earlier in the center.
 for(const [i,off] of [0,q.center+gap,-q.center].entries()){
  for(let k=0;k<q.path.length;k++)press(s,i,q.window+q.beat*k+off,q.path[k])
 }
 C.update(s,q.end);
 assert.equal(q.result.winner,gap<=0?-1:0);
 assert.deepEqual(q.wins,gap<=0?[1,1]:[1,0]);
 assert.equal(q.result.finish,undefined)
}
{
 const s=room(2,28),q=s.extra;
 press(s,0,q.window,(q.path[0]+1)%4);
 press(s,0,q.window+80,q.path[0]);
 assert.equal(s.start[0].score,0);
 // Skip the next note completely. A drummer can rejoin on any later beat.
 press(s,0,q.window+2*q.beat,q.path[2]);
 assert.equal(s.start[0].score,2);
 press(s,1,q.window,q.path[0]);
 press(s,1,q.window+q.beat,q.path[1]);
 C.update(s,q.end+400);
 assert.equal(q.result.winner,1,'Accuracy beats speed');
 assert.equal(q.result.finish,undefined)
}
{
 const s=room(3,28),q=s.extra;
 C.update(s,q.end+400);
 assert.deepEqual(q.wins,[0,0],'Idle seats cannot share a perfect tie')
}
{
 const s=room(2,29);
 for(let leg=1;leg<=3;leg++){
  assert.equal(s.extra.rounds,3);
  const q=s.extra,steps=3+leg*2;
  assert.equal(q.path.length,steps);
  assert.ok(q.path.every(k=>k>=0&&k<3));
  assert.equal(q.open-s.since-950,3100-125*(leg-1));
  assert.equal(q.end-q.open,3200+575*steps);
  for(let i=1;i<=steps;i++)press(s,0,250*i);
  press(s,1,800,(q.path[0]+1)%3);
  for(let i=1;i<=steps;i++)press(s,1,800*(i+1));
  assert.equal(s.start[1].falls,1);
  assert.ok(s.start.every(p=>p.done));
  assert.ok(s.start[0].bonus>s.start[1].bonus,'A careful fast finish still earns more');
  C.update(s,s.until)
 }
}
// The final chase advances without a tap. Each player can claim it
// once. Reordered snapshots and transit delay must not move the hit.
{
 const s=room(12,27),q=s.extra,at=q.chase,open=at-q.open;
 assert.equal(at,q.gold.at(-1).open);
 const target=(i,t)=>C.taps.expected(q,s.start[i],at+t);
 for(let i=0;i<4;i++){
  assert.equal(target(0,i*500),q.deck[i+1]);
  assert.notEqual(target(0,i*500-1),target(0,i*500));
  assert.equal(C.taps.moleHole(q,s.start[0],at+i*500-1,1),target(0,i*500))
 }
 const first=target(0,480);
 press(s,0,open+480,first,400);
 assert.equal(s.start[0].score,4);
 assert.equal(s.start[0].pos,1);
 assert.equal(target(0,1500),q.deck[2]);
 assert.equal(target(1,1500),q.deck[4]);
 press(s,1,open+584,first,400);
 press(s,2,open+586,first,400);
 assert.equal(s.start[1].score,4);
 assert.equal(s.start[2].score,0);
 const phone=C.snapshot(s,0,true,at+1400),tv=C.snapshot(s,-1,false,at+1400);
 assert.equal(C.taps.expected(phone.quick,phone.start[0],at+1400),target(0,1400));
 assert.deepEqual(tv.start,phone.start);
 assert.equal(tv.quick.whacks[0][0][2],first);
 press(s,0,open+1450);
 assert.equal(s.start[0].score,5);
 assert.deepEqual(q.gold.at(-1).winners.map(w=>w.i),[0,1])
}
{
 const s=room(12,27),q=s.extra;
 for(const window of q.gold){
  const since=window.open-q.open;
  for(let i=0;i<12;i++){
   press(s,i,since+125*i);
   press(s,i,since+125*i+100)
  }
  const tv=C.snapshot(s,-1,false,window.open+1600);
  assert.equal(tv.quick.gold.find(g=>g.open===window.open).winners.length,12);
  assert.equal(C.snapshot(s,0,false,window.open+1600).quick.whacks,undefined)
 }
 assert.ok(s.start.every(p=>p.score===25),'Two hits and a single +3 bonus per gold flash')
}
console.log('Timing checks passed for perfect and imperfect bands, recoverable glass routes and shared gold.');

// A common hole, even for very different hit totals. A miss spoils
// only the +2, never the gold. Photo finishes use event time across
// packet reorder, reconnect and a delayed final poll.
for(const mode of ['couch','remote']){
 const s=room(4,27),q=s.extra,dt=q.chase-q.open;
 s.partyMode=mode;
 for(let i=0;i<4;i++)for(let j=0;j<i;j++)press(s,i,80+100*j);
 const before=s.start.map(p=>p.score);
 const hole=C.taps.expected(q,s.start[0],q.chase+125);
 for(const p of s.start)assert.equal(C.taps.expected(q,p,q.chase+125),hole);
 press(s,3,dt+10,(hole+1)%9);
 press(s,3,dt+195,hole);
 press(s,1,dt+300,hole);
 press(s,2,dt+301,hole);
 press(s,0,dt+200,hole,400);
 C.update(s,q.chase+700);assert(!q.gold.at(-1).fast);
 const restored=JSON.parse(JSON.stringify(s));
 for(const state of [s,restored]){
  C.update(state,q.chase+701);
  assert.deepEqual([...state.extra.gold.at(-1).fast].sort(),[0,1]);
  C.update(state,q.chase+900);
  const totals=state.start.map((p,i)=>p.score-before[i]);
  assert.deepEqual(totals,[6,6,4,4]);
  for(const i of [-1,0,1,2,3]){
   const v=C.snapshot(state,i,false,q.chase+900);
   assert.deepEqual(v.start.map((p,j)=>p.score-before[j]),totals)
  }
 }
}
