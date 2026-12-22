import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-guide.js';
const C=globalThis.PartyCore;
const t=100000;
function game(n,g){
 const s={people:Array.from({length:n},(_,char)=>({name:'Player '+char,char})),input:{}};
 C.lobby(s,t);s.series={round:1,rounds:1,used:[]};
 assert.ok(C.intro(s,g,t));C.update(s,s.until);
 return s
}
function hit(s,i,key,at){
 assert.ok(C.taps.submit(s,i,s.turn,[[s.start[i].seq+1,key,at]],at))
}
for(let n=2;n<=12;n++){
 const s=game(n,11),q=s.extra;
 const mates=s.people.flatMap((a,i)=>q.crews[i]===0?[i]:[]);
 for(let k=0;k<4;k++)for(const i of mates)hit(s,i,q.deck[k],q.open+300*k);
 assert.ok(mates.every(i=>s.start[i].score===8));
 for(const i of mates){
  hit(s,i,q.deck[4],q.open+1200);
  assert.equal(s.start[i].score,10);
  hit(s,i,q.deck[5],q.open+4200);
  assert.equal(s.start[i].score,12)
 }
 C.update(s,s.until);
 assert.deepEqual(s.teamResult.values,[12,0]);
 // Untouched rivals do not get the consolation payout.
 assert.deepEqual(s.people.map(p=>p.earned),s.sides.map(k=>k?0:10));
 const b=game(n,15),bridge=b.extra;
 for(let k=0;k<bridge.target;k++)for(let i=0;i<n;i++){
  if(b.sides[i]===0||k<48)hit(b,i,0,bridge.open+(k+1)*200)
 }
 assert.ok(b.until<bridge.open+15000);
 C.update(b,b.until);
 assert.equal(b.teamResult.winner,0);
 assert.deepEqual(b.teamResult.values,[64,48]);
 const tie=game(n,15);
 for(let k=1;k<=tie.extra.target;k++){
  for(const side of [0,1])for(let i=0;i<n;i++){
   if(tie.sides[i]===side)hit(tie,i,0,tie.extra.open+k*200+side*100)
  }
 }
 C.update(tie,tie.until);
 assert.equal(tie.teamResult.winner,-1);assert.ok(tie.people.every(p=>p.earned===5));
 const drum=game(n,28);
 for(let leg=0;leg<5;leg++){
  const z=drum.extra;
  z.path.forEach((key,k)=>drum.sides.forEach((side,i)=>{
   if(side===Number(leg>2)) hit(drum,i,key,z.first+z.beat*k)
  }));
  C.update(drum,drum.until)
 }
 assert.deepEqual(drum.teamResult.values,[3,2]);
 assert.deepEqual(drum.people.map(p=>p.earned),drum.sides.map(k=>k?3:10));
 C.lobby(s,t);assert.ok(C.startSeries(s,{mode:'rivals'},t));
 assert.equal(new Set(s.series.playlist).size,8);
 const stars=[];
 for(let step=0;step<8;step++){
  assert.equal(s.phase,'intro');assert.ok(s.sides);
  if(C.teams.bosses.includes(s.game))stars.push(s.lead);
  for(let i=-1;i<n;i++){
   const view=C.snapshot(s,i,false,s.since);assert.ok(C.lesson(view).how);
   assert.deepEqual(view.sidesBySeat,s.sides)
  }
  let tries=0;
  while(!['done','break'].includes(s.phase)&&++tries<120)C.update(s,s.until);
  assert.ok(s.teamResult&&tries<120);
  if(step<7)C.update(s,s.until)
 }
 assert.equal(new Set(stars).size,Math.min(3,n));
 assert.equal(s.phase,'done')
}
console.log('Team Party passed at every room size from 2 to 12. Verified boosts, bridges, photo finishes, band wins, boss rotation, payouts and eight-game playlists.');
// Two remaining teammates must never inherit opposite sides or different payouts.
{
 const s=game(4,28),first=s.extra;
 for(const i of [0,2])hit(s,i,first.path[0],first.open+125);
 C.update(s,s.until);
 for(const i of [1,3])s.people[i].left=true;
 for(let leg=1;leg<5;leg++){
  assert.deepEqual(s.extra.bands,[0,1,0,1]);
  C.update(s,s.until)
 }
 assert.equal(s.phase,'done');
 assert.equal(s.people[0].earned,0);
 assert.equal(s.people[2].earned,0)
}
// Computer teammates in private practice count as real carriers and
// servers. Empty rounds in the three duels pay no party points.
for(const g of [4,5]){
 const s=game(4,g);
 s.people.forEach((p,i)=>p.bot=i!==0);
 const totals=C.teams.totals(g,s.sides,s.people,s.world.b.map(()=>({score:3})));
 assert.deepEqual(totals.size,g===4?[1,3]:[2,2]);
 assert.deepEqual(totals.values,g===4?[3,9]:[3,3])
}
for(const g of [14,21,26,39])for(const n of [2,4,12]){
 const s=game(n,g);
 for(let i=0;i<40&&s.phase!=='done';i++)C.update(s,s.until);
 assert.equal(s.phase,'done');
 assert.deepEqual(s.teamResult.values,[0,0]);
 assert(s.people.every(p=>p.earned===0))
}

// The last packet to arrive may be the earliest contribution. Swapping
// seats or teams must not reverse the result, even at the tie boundary.
for(const gap of [0,125,126,190])for(const slowTeam of [0,1]){
 const s=game(4,15),q=s.extra;
 for(let j=1;j<q.target;j++)for(let i=0;i<4;i++)hit(s,i,0,q.open+200*j);
 const side=k=>q.crews.flatMap((team,i)=>team===k?[i]:[]);
 const [a,b]=side(slowTeam),[c,d]=side(1-slowTeam),last=q.open+200*q.target;
 for(const [i,time,arrival] of [[a,790,790],[b,440,810],[c,790-gap,830],[d,790-gap,830]]){
  C.update(s,last+arrival);
  assert(C.taps.submit(s,i,s.turn,[[q.target,0,last+time]],last+arrival))
 }
 C.update(s,s.until);
 assert.equal(s.teamResult.winner,gap<=125?-1:1-slowTeam);
 assert.equal(!!s.teamResult.photoFinish,gap<=125)
}

// Rematches change partners even when the shuffled result would merely
// exchange colors. A reconnect cannot reshuffle a band within a game.
for(let n=3;n<=12;n++){
 const s=game(n,28);
 for(let j=0;j<10;j++){
  const before=s.sides.slice();
  C.lobby(s,t);assert.ok(C.intro(s,28,t));
  assert.equal(s.sides.filter(k=>k===0).length,Math.ceil(n/2));
  assert.ok(s.sides.some((k,i)=>(k===s.sides[0])!==(before[i]===before[0])));
  C.update(s,s.until);
  for(let i=0;i<5;i++){
   assert.deepEqual(s.extra.bands,s.sides);
   Object.assign(s,JSON.parse(JSON.stringify(s)));
   C.update(s,s.until)
  }
  assert.equal(s.phase,'done')
 }
}
