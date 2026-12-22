// Exercise whole rounds, not just isolated actions. Releasing the stick
// produces a normal neutral packet on phones. It must never claim a prize.
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-guide.js';
const C=globalThis.PartyCore;
let seed=1525;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
const room=n=>({people:Array.from({length:n},(_,char)=>({char,name:'Player '+char})),input:{}});
function start(g,n){
 const s=room(n);
 C.lobby(s,100000);
 assert(C.intro(s,g,100000));
 s.series={round:1,rounds:1};
 C.update(s,s.until);
 return s
}
function advance(s){
 if(s.world)for(let at=s.world.at+500;at<s.until;at+=500){
  for(let i=0;i<s.people.length;i++)if(!s.people[i].bot)C.drive(s.world,i,[0,0]);
  C.tick(s,at)
 }
 C.update(s,s.until)
}
assert.equal(C.menu.length,51);
let empty=0;
for(const n of [2,3,12])for(const g of C.pool(n)){
 const s=start(g,n);
 for(let i=0;i<150&&s.phase!=='done';i++)advance(s);
 assert.equal(s.phase,'done',C.games[g]);
 for(let j=0;j<n;j++)assert.equal(s.people[j].earned,0,C.games[g]+' idle '+n+' seat '+j);
 empty++
}
for(const mode of ['everyone','tour','spotlightTen']){
 const s=room(1);s.practice=true;
 C.lobby(s,100000);assert(C.startSeries(s,{mode},100100));
 for(let i=0;i<140&&s.phase!=='done';i++)C.update(s,s.until+1);
 assert.equal(s.phase,'done');
 assert.equal(s.people[0].total,0,'Practice teammates cannot earn party points alone')
}
for(const g of [4,5,8,11,15,28,32,35,61]){
 const s=start(g,5);
 const k=s.world?.lead??0;
 for(let i=0;i<5;i++)if(g===8?i===k:s.sides[i]===0){
  s.people[i].left=true;
  if(s.world)s.world.b[i].left=true
 }
 C.update(s,s.since+100);
 assert.equal(s.phase,'done',C.games[g]);
 assert(s.outcome.abandoned);
 assert(s.people.every(p=>!p.earned))
}
{
 const s=start(8,5),w=s.world,k=w.lead,j=(k+1)%5;
 Object.assign(w.b[j],{x:0,z:0,left:true});s.people[j].left=true;
 assert.equal(C.clawTarget(w),-1);
 C.drive(w,k,[0,0],'skill');
 C.tick(s,w.at+C.clawTiming.drop);
 assert.equal(w.claw.misses,1);
 assert.equal(w.claw.caught,-1);
 C.update(s,s.until);
 assert.equal(s.people[k].earned,1);
 assert.equal(s.people[(k+2)%5].earned,0,'an untouched toy cannot claim a team win')
}
// A majority must have the same meaning at all room sizes. A timeout
// is not a vote against the detectives or a vote for the odd artist.
for(const [n,misses,found,reward] of [[12,4,7,0],[12,6,5,4],[7,2,2,3],[3,2,0,4],[4,0,0,0]]){
 const s=start(22,n),spy=s.extra.spy;
 for(let i=0;i<n;i++)assert(C.accept(s,i,[10100,4040]));
 C.update(s,s.until);
 const spyPick=s.choices.findIndex(c=>c.i===spy);
 const voters=s.people.map((_,i)=>i).filter(i=>i!==spy);
 voters.slice(0,misses+found).forEach((i,j)=>{
  const vote=j<misses?s.choices.findIndex(c=>c.i!==spy&&c.i!==i):spyPick;
  assert(C.accept(s,i,vote))
 });
 C.update(s,s.until);
 assert.equal(s.start[spy].score,reward);
 assert.equal(s.extra.fooled,misses);
 for(const i of voters.slice(misses,misses+found))assert.equal(s.start[i].score,3)
}
console.log('Verified',empty,'idle rooms across 51 games, solo totals, team exits, live claw targets and majority scoring.');
