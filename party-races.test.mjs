import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-guide.js';
const C=globalThis.PartyCore;
function room(n,g){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'Seat '+char})),input:{}};
 C.lobby(s,10000);assert.ok(C.intro(s,g,10001));C.update(s,s.until);
 const q=s.extra;
 const crew=k=>s.people.flatMap((_,i)=>s.sides[i]===k?[i]:[]);
 function play(i,at,key=C.taps.expected(q,s.start[i],q.open+at),late=0){
  at+=q.open;
  const seq=s.start[i].seq+1;
  assert.ok(C.taps.submit(s,i,s.turn,[[seq,key,at]],at+late));
  assert.ok(!C.taps.submit(s,i,s.turn,[[seq,key,at]],at+late))
 }
 return {s,q,crew,play}
}
for(let n=2;n<=12;n++){
 {
  const {q,s,play,crew}=room(n,11);
  assert.equal(q.count,4);
  assert(q.cargo.every((tray,k)=>tray[q.deck[k]]==='g'&&tray.includes('b')&&tray.includes('p')));
  for(let t=0;t<2;t++)for(let i=0;i<n;i++)play(i,300*t);
  const victim=crew(1)[0],thief=crew(0)[0];
  play(thief,760,q.cargo[2].indexOf('r'));
  assert.equal(s.start[victim].score,3);
  assert.equal(s.start[thief].stole,victim);
  assert.equal(s.start[thief].score,6);
  const tv=C.snapshot(s,-1,false,q.open+800);
  assert.deepEqual(tv.quick.cargo,q.cargo);
  assert.equal(tv.start[victim].by,thief);
  assert.equal(tv.start[victim].robbed,q.open+760);
  assert.equal(tv.parcelClock,undefined);
 }
 {
  const {q,s,play,crew}=room(n,15);
  assert.equal(q.target,64);assert.equal(q.end-q.open,20000);
  assert.match(C.lesson(C.snapshot(s,-1,false,q.open)).points,/64 planks per player/);
  assert.equal(q.count,1);
  const trial={...s.start[0]};
  assert.ok(!C.taps.tap(q,trial,2,q.open));
  assert.ok(C.taps.tap(q,trial,0,q.open));
  assert.equal(trial.score,1);assert.equal(s.start[0].score,0);
  for(let j=1;j<=60;j++){
   for(const seat of crew(0))play(seat,j*300);
   if(j<=48)for(const seat of crew(1))play(seat,j*300)
  }
  for(const seat of [-1,0,n-1]){
   const view=C.snapshot(s,seat,seat===0,q.open+18100);
   assert.deepEqual(C.teams.totals(15,q.crews,view.people,view.start).values,[60,48]);
   assert.equal(view.quick.target,64);assert.equal(view.bridgeTaps,undefined)
  }
  C.update(s,s.until);
  assert.deepEqual(s.teamResult.values,[60,48]);
  assert.equal(s.teamResult.winner,0)
 }
 {
  const {q,s,play}=room(n,27);
  const gold=q.gold[0].open-q.open;
  for(let i=0;i<n;i++)play(i,150);
  play(0,gold+280);
  play(1,gold+60,undefined,270);
  assert.equal(s.start[0].score,5);
  assert.equal(s.start[1].score,5);
  play(1,gold+380);assert.equal(s.start[1].score,6);
  for(let i=2;i<n;i++)play(i,gold+1600,undefined,250);
  assert.equal(q.gold[0].winners.length,n);
  play(0,gold+1700);assert.equal(s.start[0].score,6);
  assert.ok(s.start.every(p=>p.score===5||p.score===6));
  assert.equal(C.snapshot(s,0,true,q.open+gold+500).quick.whacks,undefined)
 }
 {
  const {q,s,play,crew}=room(n,28);
  const battle=()=>C.taps.battle(q,s.start,s.people);
  crew(0).forEach(p=>play(p,q.window-30));
  assert.equal(battle().winner,0);
  crew(1).forEach(p=>play(p,q.window+30));
  assert.equal(battle().winner,-1,'same accuracy ties regardless of speed and team size');
  crew(1).forEach(p=>play(p,q.window+q.beat,(q.path[1]+1)%4));
  assert.deepEqual(battle().values,[2,2],'a miss never feeds the other band');
  crew(1).forEach(p=>play(p,q.window+q.beat+100,q.path[1]));
  crew(0).forEach(p=>play(p,q.window+q.beat));
  assert.deepEqual(battle().values,[4,2],'a note only allows one strike');
  const trial={...s.start[0]},third=q.window+2*q.beat;
  assert.ok(C.taps.tap(q,trial,q.path[2],q.open+third));
  assert.equal(s.start[0].pos,2);
  assert.equal(s.start[0].score,4);
  crew(1).forEach(p=>play(p,third));
  crew(0).forEach(p=>play(p,third+q.center+1));
  assert.deepEqual(battle().values,[5,4],'edge scores one and center scores two');
  C.update(s,s.until);
  assert.deepEqual(s.extra.wins,[1,0])
 }
 {
  const {s,q,play}=room(n,29);
  const times=[175,925];
  for(const [player,delay] of times.entries()){
   for(let j=0;j<q.path.length;j++)play(player,(j+1)*delay)
  }
  assert.deepEqual(s.start.slice(0,2).map(p=>p.score),[17,11]);
  assert.equal(q.front,5);
  assert.equal(q.flags,undefined);
  assert.ok(s.start.slice(0,2).every(p=>p.done))
 }
}
console.log('All 2–12 player tap contests passed. Independent gold parcels, one plank per press, timed-out races, clean drum notes and capped glass speed.')

// Explosions stun, refresh the entire tray and never send a player below zero.
{
 const {s,q,play}=room(2,11);
 play(0,100,q.cargo[0].indexOf('b'));
 play(0,200);
 assert.equal(s.start[0].pos,0);
 assert.equal(s.start[0].score,0);
 assert.equal(s.start[0].tray,1);
 play(0,880);assert.equal(s.start[0].score,2);
 play(0,1200,q.cargo[2].indexOf('p'));
 assert.equal(s.start[0].score,3);
 play(0,1700,q.cargo[3].indexOf('b'));
 assert.equal(s.start[0].score,2);
 play(0,1900);assert.equal(s.start[0].score,2);
 play(0,2480);assert.equal(s.start[0].score,4)
}

// Replaying shuffled decks, a careful player should beat a blind cycle.
for(const gap of [125,190]){
 const random=Math.random;
 let seed=51,careful=0,blind=0;
 try{
  Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
  for(let r=0;r<24;r++){
   const {s,q,play}=room(2,11);
   for(let t=gap;t<q.end-q.open;t+=gap)play(0,t,(t/gap-1)%4);
   for(let t=650;t<q.end-q.open;t+=650)play(1,t);
   careful+=s.start[1].score;blind+=s.start[0].score
  }
 }finally{Math.random=random}
 assert.ok(careful>blind,'Fast cycling beat deliberate grabbing at '+gap+' ms')
}

// Walk the opening bridge on the same clock. Only falls after the first count
// against speed, and a crack another player revealed never counts as a fall.
for(const falls of [0,1,2,3,4]){
 const {s,q,play}=room(2,29);
 for(const [j,key] of q.path.entries()){
  const at=700*j,wrong=(key+1)%3;
  if(j<falls){
   play(0,at,wrong);
   play(1,at+15,wrong)
  }
  play(0,at+625);play(1,at+625)
 }
 const [first,second]=s.start,at=first.at;
 assert.equal(first.falls||0,falls);
 assert.equal(second.falls||0,0);
 const clean=falls?0:2,base=q.path.length+2+clean+(q.path.length-falls);
 assert.equal(first.recalled||0,q.path.length-falls);
 assert.equal(second.recalled,q.path.length);
 assert.equal(first.cleanBonus,clean);
 assert.equal(second.cleanBonus,2);
 assert.equal(C.snapshot(s,-1,false,at).start[0].cleanBonus,clean);
 assert.equal(C.snapshot(s,1,false,at).start[1].score,second.score);
 assert.equal(first.score,base+Math.max(0,C.taps.speedBonus(q,at)-Math.max(0,falls-1)));
 assert.equal(first.score,base+C.taps.speedBonus(q,at,first));
 assert.equal(second.score,q.path.length+4+q.path.length+C.taps.speedBonus(q,at));
 C.update(s,s.until);
 assert.ok(s.start.every(p=>!p.falls&&!p.cleanBonus&&!p.bonus));
 assert.equal(C.taps.speedBonus(s.extra,s.extra.open,s.start[0]),3)
}
console.log('Parcel snatches, blast recovery and forgiving glass speed passed.');

// One press is worth exactly one plank, regardless of timing. Even a
// fast two-thumb burst works and a duplicated packet never scores twice.
for(const gap of [95,200,250]){
 const {q,s,play}=room(1,15),p=s.start[0];
 assert.match(C.lesson(C.snapshot(s,0,true,q.open)).points,/64 planks in 20 seconds/);
 play(0,-1);assert.equal(p.pos,0);
 for(let j=0;j<q.target;j++){
  play(0,j*gap);
  assert.equal(p.score,j+1);assert.equal(p.pos,p.score);
  assert.equal(!!p.done,j===q.target-1)
 }
 play(0,q.target*gap);
 assert.equal(p.score,64);assert.equal(p.bonus,0);
 C.update(s,p.at);C.update(s,s.until);
 assert.equal(s.phase,'done')
}
{
 const {q,s,play}=room(1,45);
 const first=q.hurdles[0]-q.open;
 play(0,first-1200);
 assert.equal(s.start[0].score,0);
 play(0,first-180);
 assert.equal(s.start[0].score,1,'one early jump can recover on the same cone')
}

// Fast partners can keep helping past their own 64. In a 2 vs 1
// room the two builders owe 128 total, while the single builder owes 64.
{
 const {s,q,play,crew}=room(3,15),[fast,slow]=crew(0),[solo]=crew(1);
 for(let j=1;j<=96;j++){
  play(fast,j*150-(j===96?40:0));
  if(!(j%3))play(slow,j*150-(j===96?40:0));
  if(j%3!==1)play(solo,j*150)
 }
 assert.equal(s.start[fast].score,96);assert.equal(s.start[slow].score,32);
 assert.equal(s.start[solo].score,64);
 C.update(s,s.until);
 assert.equal(s.teamResult.winner,-1);
 assert.deepEqual(s.teamResult.values,[64,64])
}
// An in-flight batch is committed exactly once and only before time runs out.
{
 const {s,q}=room(2,15),end=q.end;
 const taps=[-270,-190,-90,0,90].map((offset,i)=>[i+1,0,end+offset]);
 assert.ok(C.taps.submit(s,0,s.turn,taps,end+100));
 assert.equal(s.start[0].score,3);
 assert.ok(!C.taps.submit(s,0,s.turn,taps,end+130));
 assert.equal(s.start[0].score,3)
}

// Equal taps with dissimilar RTTs stay equal, including simultaneous raids.
for(const lag of [[35,180],[180,35],[35,35],[400,0]]){
 const {s,q,play}=room(2,11);
 for(let j=1;j<=44;j++){
  const key=j%6===3?q.cargo[j-1].indexOf('r'):q.deck[j-1];
  for(const i of [0,1].sort((a,b)=>lag[a]-lag[b]))play(i,j*450,key,lag[i]);
  assert.equal(s.start[0].score,s.start[1].score)
 }
 assert.deepEqual(s.start.map(p=>p.score),[81,81]);
 C.update(s,s.until);assert.equal(s.teamResult.winner,-1)
}
// Earlier loot can arrive behind a later raid. Replaying a persisted room
// settles the transfer exactly once. A second thief cannot drain the victim.
for(const swap of [false,true]){
 const {s,q,crew,play}=room(4,11);
 const [a,b]=swap?crew(0).reverse():crew(0),victim=crew(1)[0];
 for(let j=1;j<=2;j++)for(const i of [a,b])play(i,j*250);
 const key=q.cargo[2].indexOf('r');
 play(a,1200,key);assert.equal(s.start[a].score,5);
 Object.assign(s,JSON.parse(JSON.stringify(s)));
 play(victim,1000,q.deck[0],320);
 assert.equal(s.start[a].score,6);
 assert.equal(s.start[victim].score,1);
 assert.equal(C.snapshot(s,-1,false,q.open+1320).parcelClock,undefined);
 play(b,1500,key);assert.equal(s.start[b].score,5);
 assert.equal(s.start[victim].score,1);
 assert(s.parcelClock.hits.length<=2)
}
// An early player can earn recall while a friend using hints still gets
// a full crossing and the +2 clean reward. A delayed same-time first
// step should keep its bonus even after another client has moved ahead.
{
 const {s,q,play}=room(3,29);
 for(let j=1;j<=3;j++)play(0,j*270);
 play(1,720,undefined,160);
 assert.equal(s.start[1].recalled,undefined);
 for(let j=4;j<=q.path.length;j++)play(0,j*270);
 let t=0;
 for(let j=0;j<q.path.length;j++){
  while(!C.taps.glassHint(q,s.start[2],q.open+t)&&t<q.end-q.open)t+=10;
  play(2,t+350);t+=350
 }
 assert.ok(s.start[2].done);
 assert.equal(s.start[2].cleanBonus,2);
 assert.equal(s.start[2].memoryBonus,0);
 assert.equal(s.start[0].memoryBonus,5)
}
{
 const {s,play}=room(2,29);
 play(0,480);play(0,890);
 play(1,740,undefined,185);
 assert.equal(s.start[1].recalled,1)
}
console.log('Checked mirrored Parcel delays, late raid targets, and remembered versus assisted landings.');

// An optional gift never affects an unassisted choice. The original
// sender and recipient can each use their action only once per bridge.
for(const n of [2,4,8,12]){
 const {s,q,play}=room(n,29),finish=s.start[0],runner=s.start[1];
 play(0,10,3);
 assert.equal(finish.sent,undefined);
 play(1,10,4);
 assert.equal(runner.litRow,undefined);
 for(let j=0;j<q.path.length;j++)play(0,100+80*j);
 assert(finish.done);
 const score=finish.score;
 play(0,510,3,30);
 assert.equal(runner.gift,0);
 assert.equal(finish.helped,1);
 assert.equal(finish.score,score);
 play(0,580,3);
 assert.equal(s.start.filter(p=>p.gift!=null).length,1);
 assert.equal(C.snapshot(s,1,false,q.open+600).start[1].gift,0);
 // Directly using a gift must be optional. This step still earns recall.
 play(1,620);
 assert.equal(runner.recalled,1);
 play(1,700,4);
 assert.equal(runner.litRow,1);
 assert(C.taps.glassHint(q,runner,q.open+710));
 play(1,820);
 assert.equal(runner.recalled,1);
 assert(!C.taps.glassHint(q,runner,q.open+840));
 play(1,950,4);
 assert.equal(runner.litRow,1);
 for(let j=2;j<q.path.length;j++)play(1,880+120*j);
 assert.equal(runner.recalled,q.path.length-1);
 assert.equal(runner.cleanBonus,2);
 const old=s.turn;
 C.update(s,s.until);
 assert.equal(s.start[0].sent,undefined);
 assert.equal(s.start[1].litRow,undefined);
 assert(!C.taps.submit(s,0,old,[[1,3,s.until]],s.until))
}
console.log('Glass Dash lights passed optional hints, duplicate taps, recall, recipients and round resets.');

// Both crews see one server-timed strike. Replay packets, including one
// pair whose presses reach the room in the opposite order on each run.
for(const n of [2,3,4,7,12])for(const late of [false,true]){
 const {q,s,crew,play}=room(n,15);
 for(let j=1;j<=32;j++)for(let i=0;i<n;i++)play(i,200*j);
 const t=q.hammer-q.open;
 assert.equal(t,8050);
 for(const seat of [-1,0,n-1])assert.equal(C.snapshot(s,seat,false,q.open+7000).quick.hammer,q.hammer);
 const group=crew(0),other=crew(1);
 // Continued tapping is safe, but earns no free strikes.
 for(let j=1;j<=9;j++)for(const i of other)play(i,6400+j*180);
 const inputs=group.map((i,j)=>[i,t+115+j*49,late&&j===0?305:5]);
 for(const [i,at,lag] of inputs.sort((a,b)=>a[1]+a[2]-b[1]-b[2]))play(i,at,0,lag);
 assert.equal(q.hammerDeck[0].length,group.length);
 assert.equal(q.hammerDeck[1].length,0);
 for(const seat of [-1,group[0],other[0]])assert.deepEqual(
  C.snapshot(s,seat,false,q.hammer+620).quick.hammerDeck,q.hammerDeck);
 for(const i of group){
  assert.equal(s.start[i].slamBonus,9);
  play(i,t+600);
  assert.equal(s.start[i].score,43);
  assert.equal(s.start[i].pos,43)
 }
 for(const i of other){
  assert.equal(s.start[i].pos,41);assert.equal(s.start[i].slamBonus,undefined)
 }
 assert.deepEqual(C.teams.totals(15,q.crews,s.people,s.start).values,[43,41]);
 C.update(s,s.until);
 assert.equal(s.teamResult.winner,0)
}
{
 const {q,s,crew,play}=room(4,15),[a,b]=crew(0),[c,d]=crew(1);
 for(let j=1;j<=32;j++)for(const seat of [a,b,c,d])play(seat,200*j);
 const t=q.hammer-q.open;
 play(b,t-10);play(a,t);play(b,t+30);
 play(c,t+C.taps.hammerMs);play(d,t+C.taps.hammerMs+10);
 assert.deepEqual([a,b,c,d].map(i=>s.start[i].pos),[39,33,33,33]);
 assert.equal(s.start[a].slamBonus,6)
}
console.log('Bridge Buddies passed shared strike, odd crews, swapped delays, repeat taps and missed timing.');

// A rescue changes speed credit only after a clean landing; taking
// the same gift again cannot stack or move the actual bridge deadline.
{
 const {s,q,play}=room(2,29),runner=s.start[1],end=q.end;
 q.path.forEach((_,k)=>play(0,80+110*k));
 play(0,575,3);
 play(1,620,4);
 assert(!runner.rescuedAt);
 play(1,930);
 assert.equal(runner.rescuedAt,q.open+930);
 play(1,1030,4);
 for(let k=1;k<q.path.length;k++)play(1,930+340*k);
 assert.equal(runner.rescuedAt,q.open+930);
 assert.equal(q.end,end);
 assert.equal(C.taps.speedBonus(q,runner.at,runner),3);
 assert.equal(C.taps.speedBonus(q,runner.at,{}),2);
 assert.equal(runner.recalled,q.path.length-1);
 assert.equal(runner.bonus,7)
}
{
 const {q,s,play}=room(2,29);
 for(let k=0;k<q.path.length;k++){play(0,100+90*k);play(1,100+200*k)}
 assert.equal(s.start[0].recalled,1);
 assert.equal(s.start[1].recalled,q.path.length);
 assert(s.start[1].score>s.start[0].score)
}
