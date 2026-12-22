import assert from 'node:assert/strict';
import './worker/party-api.mjs';
const C=globalThis.PartyCore,clock=1800000000000;
let seed=182;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
const room=n=>{
 const s={people:Array.from({length:n},(_,char)=>({char,name:'Guest '+char,key:'private-'+char})),input:{}};
 C.lobby(s,clock);return s
};
const view=(s,i=-1,t=s.since)=>C.snapshot(s,i,i===0,t);
const intro=(s,g)=>{assert.ok(C.intro(s,g,clock));C.update(s,s.until)};
assert.equal(C.menu.length,51);
for(let n=2;n<=12;n++){
 const s=room(n),seen=new Set();
 for(let j=0;j<33;j++){
  const lineup=C.remix(s,n);
  assert.equal(new Set(lineup).size,8);
  for(const g of lineup){assert.ok(C.pool(n).includes(g));seen.add(g)}
  assert.ok(C.startSeries(s,{mode:'everyone',lineup,finale:true},clock));
  assert.deepEqual(s.series.playlist,lineup);
  for(const g of lineup.slice(1,7))C.intro(s,g,clock);
  Object.assign(s.series,{round:7});
  C.phase(s,'break',clock,1);C.update(s,s.until);
  assert.equal(s.phase,'ballot');
  assert.equal(s.until-s.since,10000);
  assert.equal(s.world.gateCount,3);
  assert.equal(s.offers.length,3);
  assert.equal(new Set(s.offers).size,3);
  for(const g of s.offers)assert(!s.series.used.includes(g)&&C.pool(n).includes(g));
  const chosen=s.offers[2];assert(C.voteAt(s,0,2));C.update(s,s.until);
  assert.equal(s.phase,'intro');assert.equal(s.game,chosen);
  assert.equal(s.series.playlist[7],chosen);
  assert.equal(new Set(s.series.used).size,8);
  C.lobby(s,s.until);
 }
 assert.equal(seen.size,C.pool(n).length);
 assert.ok(view(s,0).recentGames);assert(!view(s,1).recentGames);
 const bad=C.remix(s,n);bad[3]=bad[4];
 assert(!C.startSeries(s,{mode:'everyone',lineup:bad},clock));
 bad[3]=2;assert(!C.startSeries(s,{mode:'everyone',lineup:bad},clock));
 const good=C.remix(s,n);
 assert(C.startSeries(s,{mode:'everyone',lineup:good,finale:false},clock));
 assert.equal(s.series.finale,false)
}
{
 const s=room(4);intro(s,18);
 for(let i=0;i<3;i++)assert(C.accept(s,i,[12032,7381]));
 C.update(s,s.until);assert.equal(s.phase,'bet');assert(!view(s).builders);
 for(let i=0;i<4;i++)C.accept(s,i,i%2);
 C.update(s,s.until);assert.equal(s.phase,'race');
 assert(!view(s).builders);C.update(s,s.since+C.sprintFinishMs-1);assert(!view(s).builders);
 C.update(s,s.since+C.sprintFinishMs+1);assert.deepEqual(view(s,0,s.since+C.sprintFinishMs+1).builders,[0,1,2]);
 assert(!view(s,1,s.since+C.sprintFinishMs-1).builders)
}
{
 const s=room(4);intro(s,7);s.series={round:1,rounds:2,used:[7]};
 const w=s.world;w.highlight={winners:[0,1],center:1,x:1,z:-1,shot:3,stars:4,places:[[.4,-.7,false],[1,-1,true]]};
 for(const p of w.b){p.score=6;p.started=true}
 w.flash=Infinity;w.at=s.until;
 assert(!view(s).moment);
 C.update(s,s.until);assert.equal(s.phase,'break');
 const tv=view(s);
 assert.equal(tv.moment.photo.length,2);assert.equal(tv.moment.name,'Guest 1');
 assert.deepEqual(tv.moment.photo[1],[1,50,50,true,true]);
 assert(!JSON.stringify(tv.moment).includes('private-'));
 assert(!tv.reel);assert.deepEqual(tv.moment,view(s,2).moment);
 s.series.round=2;intro(s,46);assert(!view(s).moment);
 s.world.at=s.until;s.world.b[2].wins=4;
 C.update(s,s.until);const final=view(s);
 assert.equal(final.phase,'done');assert.equal(final.reel.length,2);
 assert.equal(final.reel[0].name,'Guest 2');assert(!final.reel[1].photo);
 assert(!JSON.stringify(final.reel).includes('private-'));
 C.lobby(s,s.since);assert(!view(s).moment&&!s.reel)
}
console.log('51 games, shuffled lineups, voting, creation credits and public highlights passed at 2–12 seats.');
