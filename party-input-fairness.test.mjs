// Replay the same human reaction times with the slow connection on either
// side of a four-person room. Only delivery time changes between seats.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {partyApi} from './worker/party-api.mjs';
import './public/party-five.js';
const C=globalThis.PartyCore,F=C.festival;
function room(g,seed=1,s){
 s??={people:Array.from({length:4},(_,char)=>({char,name:'Player '+char})),input:{}};
 const save=Math.random;
 let r=173*seed;
 try{
  Math.random=()=>((r=r*16807%2147483647)-1)/2147483646;
  C.lobby(s,1000);assert(C.intro(s,g,1000));
  s.series={round:1,rounds:1};C.update(s,s.until)
 }finally{Math.random=save}
 return s
}
{
 const s=room(41);
 for(const mate of [1,2,3,1]){
  const w=s.world;
  assert.equal(F.games[41].partner(w,0),mate);
  const copy=JSON.parse(JSON.stringify(s));
  assert.equal(F.games[41].partner(copy.world,0),mate);
  room(41,mate,s)
 }
}
// A tap already on the wire can settle its own cue for 250 ms, never
// another one. No double award and no after-deadline press.
for(const g of [41,43]){
 const s=room(g),w=s.world,a=w.play;
 const end=w.born+(g===41?8000:Math.round(a.end*1000));
 C.tick(s,end+100);
 const move=(i,at)=>F.button(w,i,{vector:[g===43?a.cue:a.pattern[0],0],
  beat:F.buttonKey(w,i),pressedAt:at});
 assert(a.result);
 assert(!move(0,end));assert(!move(1,end-151));
 assert(move(0,end-150));assert(!move(0,end-150));
 assert(move(1,end-50));
 assert.deepEqual(w.b.map(p=>p.score),g===41?[1,1,0,0]:[5,5,0,0]);
 if(g===43)assert.deepEqual([a.safe,a.missed],[2,2])
}
// Delayed earlier finish beats a later touch outside the photo window.
{
 const s=room(41),w=s.world,G=F.games[41];
 const tap=(i,lag)=>F.button(w,i,{vector:[G.prompt(w,i),0],beat:F.buttonKey(w,i),pressedAt:w.at-lag});
 for(let j=0;j<6;j++){for(let i=0;i<4;i++)tap(i,0);C.tick(s,w.at+750)}
 C.tick(s,w.at+100);tap(0,0);tap(1,0);C.tick(s,w.at+50);
 tap(2,250);tap(3,250);C.tick(s,w.at+50);
 assert.deepEqual(w.b.map(p=>p.score),[7,7,9,9])
}
const trials=process.argv.includes('--survey')?100:8;
for(const g of [41,43,44])for(const delayed of [0,1]){
 const G=F.games[g],total=[0,0],points=[0,0];
 for(let seed=1;seed<=trials;seed++){
  const s=room(g,seed),w=s.world,a=w.play;
  const due=[],trail=[],queue=[];
  while(w.at<s.until){
   for(let i=0;i<4;i++){
    const lag=(i>>1)===delayed?150:0;
    if(g===44){
     if(w.at%100||w.t>=23)continue;
     const ink=G.target(a,w.t-1.28)+.075*Math.sin(w.t*6+seed);
     G.sample(trail[i]??=[],w,w.at,ink);
     queue.push({i,ink,trail:trail[i].slice(),time:w.at+lag});
     continue
    }
    const k=G.prompt(w,i),beat=F.buttonKey(w,i);
    if(!k){due[i]=null;continue}
    if(due[i]==null)due[i]=w.at+300+Math.floor(F.rand(seed*911+i%2+beat*113)*7)*50;
    if(w.at===due[i]+lag){
     assert(F.button(w,i,{vector:[k,0],beat,pressedAt:due[i]}));
     due[i]=null
    }
   }
   for(let j=queue.length-1;j>=0;j--)if(queue[j].time<=w.at){
    const [{i,ink,trail}]=queue.splice(j,1);
    C.drive(w,i,[0,ink],w.t<.2?'skill':null);
    G.trace(w,i,trail)
   }
   C.tick(s,w.at+50)
  }
  if(g===44)assert.equal(w.b[0].paint,w.b[2].paint);
  C.update(s,s.until);
  assert.equal(s.phase,'done');
  for(let j=0;j<2;j++){
   assert.equal(s.start[j].score,s.start[j+2].score);
   assert.equal(s.people[j].earned,s.people[j+2].earned);
   for(const i of [j,j+2]){
    total[i>>1]+=s.start[i].score;points[i>>1]+=s.people[i].earned
   }
  }
 }
 assert(total[0]>0);
 const means=arr=>arr.map(x=>x/(2*trials)).join(' / ');
 console.log(G.title,'delayed pair',delayed,'raw',means(total),'party',means(points))
}
// Exercise the actual phone handlers, room API, TV and storage roundtrip.
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind(...p){return {first:async()=>q.get(...p),run:async()=>q.run(...p)}}}
}}};
const keys=Array.from({length:5},()=>crypto.randomUUID());
let code,clock=100000;
const original=Date.now;
Date.now=()=>clock;
async function call(i,action='poll',data={}){
 const body=JSON.stringify({action,key:keys[i+1],code,...data});
 const res=await partyApi(new Request('https://example.org/api/party',{method:'POST',body}),env);
 assert.equal(res.status,200);
 return res.json()
}
async function start(game){
 code=(await call(-1,'create',{tv:true})).code;
 for(let i=0;i<4;i++)await call(i,'join',{char:i});
 const intro=await call(0,'start',{game});
 clock=intro.until;
 return call(-1)
}
try{
 const {world,turn}=await start(43);
 const go=world.born+Math.round(world.play.go*1000);
 clock=go-50;
 const stale=await call(0);
 assert.equal(stale.world.play.cue,0);
 clock=go+50;
 const cue=(await call(-1)).world.play.cue;
 assert(cue);
 const buttons=[{}],packets=[];
 for(const b of buttons)b.classList={toggle(){}};
 const control=PartyFive.create({state:()=>stale,roomNow:()=>clock,blocked:()=>false,chime(){},
  skills:{classList:{toggle(){},add(){}},querySelectorAll:()=>buttons,querySelector:()=>null},
  tap:p=>packets.push(p)});
 control.mount(stale);
 clock=go+100;
 assert.match(buttons[0].textContent,/Bank/);
 buttons[0].onpointerdown({button:0,preventDefault(){}});
 assert.equal(packets[0].pressedAt,clock);
 clock=go+250;
 const data={...packets[0],phase:'action',turn,seq:1};
 const press=(i,extra)=>call(i,'drive',{...data,...extra});
 assert.equal((await press(0)).world.b[0].pick,cue);
 assert.equal((await press(0,{vector:[-cue,0]})).world.b[0].pick,cue);
 assert.equal((await press(1,{waiting:true})).world.b[1].pick,cue);
 clock=go+1050;
 // Only a valid timestamp gets the earlier prize tier. An expired
 // timestamp falls back to receipt, even when this gives another point.
 await press(2,{pressedAt:go+800});await press(3,{pressedAt:go+100});
 clock=world.born+Math.round(world.play.end*1000);
 assert.deepEqual((await call(-1)).world.b.map(b=>b.prize),[1,1,2,3]);
 clock=world.born+Math.round(world.play.next*1000);
 const second=(await call(-1)).world.play;
 const next=world.born+Math.round(second.go*1000);
 clock=next+100;
 const side=(await call(-1)).world.play.cue;
 const early={vector:[side,0],seq:2,beat:2,pressedAt:next-50,waiting:true};
 for(const [i,pressedAt] of [next-50,next-500,next+200,undefined].entries()){
  const p=(await press(i,{...early,pressedAt})).world.b[i];
  assert.equal(p.pick,0);assert(p.early)
 }
 await press(0,{...early,seq:3,pressedAt:clock,waiting:false});
 clock=world.born+Math.round(second.end*1000);
 assert.equal((await call(-1)).world.b[0].prize,1);
 const startPaint=await start(44);
 const time=startPaint.world.born+1000;
 const brush=(i,seq,stamp,ink)=>call(i,'drive',{phase:'action',turn:startPaint.turn,
  vector:[0,ink],skill:'skill',seq,brush:[[stamp,ink]]});
 clock=time;
 await brush(0,1,time,.8);
 clock+=150;
 const late=await brush(1,1,time,.8);
 assert.equal(late.world.b[1].paint,late.world.b[0].paint);
 assert.equal((await brush(1,1,time,-.8)).world.b[1].paint,late.world.b[0].paint);
 assert.equal((await brush(2,1,time-200,-.8)).world.b[2].paint,'.');
 assert.equal((await brush(3,1,time+700,-.8)).world.b[3].paint,'.')
 // In Remote there is no second display to react to. Test the two
 // legs separately, with GO delivered by differently timed polls.
 code=(await call(0,'create',{partyMode:'remote',char:0})).code;
 for(let i=1;i<=3;i++)await call(i,'join',{char:i});
 const intro=await call(0,'start',{game:43,intro:true});
 clock=intro.until;
 const live=await call(0),a=live.world.play,born=live.world.born;
 let gate=born+Math.round(a.go*1000);
 const read=async(i,dt,echo,turn=live.turn)=>{
  clock=gate+dt;
  const r=await call(i,'poll',{cueEcho:echo,turn});
  assert(!r.people.some(p=>p.panic));
  return r.world.play
 };
 const react=async(i,beat,side,lag,seq)=>{
  const r=await call(i,'drive',{skill:'skill',phase:'action',turn:live.turn,seq,
   pressedAt:clock-lag,beat,vector:[side,0]});
  return r.world.b[i]
 };
 assert.equal((await read(2,-1,1)).cue,0);
 const seen=(await read(0,5)).cue;assert(seen);
 await read(0,80,1);
 // A packet sent before the first GO delivery cannot lock an answer.
 clock=gate+100;
 const blind=await react(3,1,seen,15,1);
 assert(blind.early&&!blind.pick);
 for(const i of [1,2])await read(i,220);
 await read(1,240,1,live.turn-1); // A prior turn cannot acknowledge this one.
 await read(1,255,2);
 for(const i of [1,2])await read(i,495,1);
 await read(2,655,1); // A duplicate cannot move the actual first receipt.
 clock=gate+700;
 assert.equal((await react(3,1,seen,20,2)).prize,2);
 // Two phone links, one shared Bank deadline. A tap cannot advance
 // a tier just because it spent longer on the wire.
 clock=gate+950;assert.equal((await react(0,1,seen,20,1)).prize,2);
 clock=gate+1050;assert.equal((await react(1,1,seen,120,1)).prize,2);
 clock=gate+1120;assert.equal((await react(2,1,seen,120,1)).prize,3);
 clock=born+Math.round(a.end*1000);
 assert.deepEqual((await call(0)).world.b.map(p=>p.prize),[2,2,3,2]);
 clock=born+Math.round(a.next*1000);
 const nextCall=(await call(0)).world.play;
 gate=born+Math.round(nextCall.go*1000);
 const answer=(await read(0,500)).cue;
 await read(0,900,2);
 const pop=born+Math.round(nextCall.end*1000);
 clock=pop+150;
 const inFlight=await react(0,2,answer,200,2);
 assert.equal(inFlight.prize,5);
 assert.equal((await react(1,2,answer,120,2)).prize,0);
}finally{Date.now=original;db.close()}
console.log('Verified matched input, swapped lag, rotating partners, actual stale phone controls, replay, expiry and server timing.');
