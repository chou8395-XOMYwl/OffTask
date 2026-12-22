import assert from 'node:assert/strict';
import './worker/party-api.mjs';

// Check a sustained stalemate in both directions, active correction,
// and a third seat applying enough input to make progress unaided.
const C=globalThis.PartyCore,B=C.festival.games[50];
for(const side of [-1,1])for(const players of [2,3]){
 const people=Array.from({length:players},(_,char)=>({name:'Seat '+char,char}));
 const s={people,input:{}};
 C.lobby(s,10000); assert(C.intro(s,50,10100)); C.update(s,s.until);
 const w=s.world,d=w.play.pairs[0];
 function step(direction){
  d.seats.forEach((i,j)=>C.drive(w,i,[direction(j),0]));
  C.tick(s,w.at+50)
 }
 for(let i=0;d.stage===0&&i<250;i++){
  d.seats.forEach(i=>C.drive(w,i,B.cue(w,i).vector));
  C.tick(s,w.at+50)
 }
 assert.equal(d.stage,1);
 d.side=side;
 const oppose=j=>j===1?-side:side;
 if(players===2){
  for(let i=0;i<50;i++)step(oppose);
  assert.equal(d.carry,0);
  step(()=>-side);
  assert(w.b[d.seats[1]].against==null,'tow resets when the guiding player lets go');
  for(let i=0;i<53;i++)step(oppose);
  assert.equal(d.carry,0);
  for(let i=0;i<15;i++)step(oppose);
  assert(d.carry>0,'crew should escape a sustained stalemate');
  step(()=>side);assert(w.b[d.seats[1]].against==null)
 }else{
  for(let i=0;i<65;i++)step(oppose);
  assert(d.carry>0&&d.carry<.25);
  assert(w.b[d.seats[1]].against==null,'a moving trio should never receive a tow')
 }
}
console.log('Buddy Breakdown passed stalled rafts, tow resets and moving trios in both directions.');
