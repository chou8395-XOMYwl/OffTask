import {restoreBriefing} from './scripts/party-legacy-room.mjs';
import assert from 'node:assert/strict';
import './worker/party-api.mjs';
import './public/party-practice.js';
import './public/party-guide.js';
globalThis.window={};
await import('./public/party-demo.js');
const C=globalThis.PartyCore,P=globalThis.PartyPractice;
let seed=203;
Math.random=()=>((seed=seed*16807%2147483647)-1)/2147483646;
function room(n,g,live=true){
 const s={people:C.names.slice(0,n).map((name,char)=>({name,char})),input:{}};
 C.lobby(s,30000);
 assert(restoreBriefing(s,g,30500));
 if(live){s.series={round:1,rounds:1};step(s)}
 return s
}
function step(s){assert(C.update(s,s.until))}
function snapshot(s,i=-1){return C.snapshot(s,i,i===0,s.since)}
let intros=0;
for(let n=2;n<=12;n++)for(const g of C.pool(n)){
 const s=room(n,g,false);
 for(let i=-1;i<n;i++){
  const q=snapshot(s,i),lesson=C.lesson(q);
  const example=window.PartyDemo(q);
  assert.match(example,/<svg/,g+' / '+i);
  assert.doesNotMatch(example,/NaN|undefined/);
  assert.ok(lesson.goal&&lesson.how&&lesson.points);
  if(i===0&&P.isSocial(g)){
   const practice=P.start(q,s.since);
   assert.equal(practice.people.length,n);
   assert.deepEqual(C.lesson(snapshot(practice,0)),lesson)
  }
 }
 intros++
}
assert.equal(intros,559);

// Every three-deal strategy has a counter and the same distribution
// against all 27 opponent scripts. Hold the reveal until both commit.
for(let a=0;a<27;a++){
 const results=[0,0,0];
 for(let b=0;b<27;b++){
  const s=room(2,20);
  for(let j=0;j<3;j++){
   assert.deepEqual(snapshot(s).publicOptions,['Share','Steal','Trap']);
   for(const [i,script] of [a,b].entries()){
    assert(C.accept(s,i,Math.floor(script/3**j)%3));
    assert.equal(snapshot(s).sides,undefined)
   }
   step(s);step(s)
  }
  results[1+Math.sign(s.start[0].score-s.start[1].score)]++
 }
 assert.deepEqual(results,[10,7,10])
}
{
 const s=room(2,20);
 assert(C.accept(s,0,2));step(s);
 assert.equal(s.outcome[0],'No rival pick');
 assert.equal(s.start[0].score,0)
}
for(let n=3;n<=12;n++){
 const s=room(n,22);
 for(let i=0;i<n;i++)assert(C.accept(s,i,[10024,1700]));
 step(s);
 const spy=s.extra.spy;
 for(let i=0;i<n;i++)assert(C.accept(s,i,s.choices.findIndex(c=>c.i!==i&&c.i!==spy)));
 step(s);
 assert.equal(snapshot(s).choices.reduce((a,c)=>a+c.count,0),n-1);
 step(s);
 assert.deepEqual(s.people.map(p=>p.earned),s.people.map((_,i)=>i===spy?10:1));
 // No one is stuck with a three-person launch twice if
 // there are six or more seats. Shared gold earns equal bonus points.
 const j=room(n,12),trios=[];
 for(let k=0;k<2;k++){
  const teams=j.extra.teams.map(v=>v.id);
  trios.push(teams.flatMap((t,i)=>teams.filter(a=>a===t).length===3?[i]:[]));
  for(let i=0;i<n;i++){
   const at=j.extra.jet.red-450+teams[i]*65;
   assert(C.accept(j,i,{body:2,boost:1,at},at))
  }
  step(j);
  for(const b of j.extra.builds)assert.equal(b.points,8);
  step(j)
 }
 assert.equal(trios[0].filter(i=>trios[1].includes(i)).length,n===3?3:n===5?1:0)
}
// Only the bottom placement gets a floor, tied positive scores split
// the ranks they occupy. Non-participants and all-zero tables earn zero.
{
 const s=room(12,20);
 for(let k=0;k<3;k++){
  for(let i=0;i<12;i++)C.accept(s,i,Number(i===0));
  step(s);step(s)
 }
 assert.deepEqual(s.people.map(p=>p.earned),[10,...Array(11).fill(5)])
}
{
 const birds=new Set();
 for(let k=0;k<24;k++){
  const s=room(7,21,false);
  const p=P.start(snapshot(s,(s.lead+1)%7),s.since);
  assert.equal(p.extra.stage,'seek');birds.add(p.extra.key)
 }
 assert(birds.size>=6)
}
// Hold the boss strategy fixed, vary reaction time. Quick runners must
// still have a full second after two fast waves. Give slower crews more time.
function roll(delay,charged){
 const s=room(12,26);
 for(let j=1;j<=4;j++){
  const t=charged&&s.extra.gold?s.extra.gold+100:s.since+700;
  assert(C.accept(s,s.lead,j%2,t));assert(C.update(s,t));
  if(j===4)return s.until-s.since;
  for(let i=0;i<12;i++)if(i!==s.lead)C.accept(s,i,j%2,s.since+delay);
  step(s);step(s)
 }
}
assert(roll(560,true)>=1050);
assert(roll(560,true)<roll(560,false));
assert(roll(1350,true)>roll(560,true));
console.log(intros+' full phone/TV intro sets, private practice, 729 duels, scoring, crew rotation and adaptive throws passed.');
