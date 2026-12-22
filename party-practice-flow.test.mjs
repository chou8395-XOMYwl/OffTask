import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from './worker/server.mjs';
import './public/party-practice.js';

const C=globalThis.PartyCore,trial=globalThis.PartyPractice;
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind(...p){return {first:async()=>q.get(...p),run:async()=>q.run(...p)}}}
}}};
const keys=Array.from({length:14},()=>crypto.randomUUID());
let clock=Date.now(),code;
Date.now=()=>clock;

async function call(j,action,data={},expected=200){
 const response=await api(new Request('https://example.com/api/party',{
  method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({key:keys[j],code,action,...data})
 }),env);
 const body=await response.text();
 assert.equal(response.status,expected,action+' '+body);
 assert.ok(!keys.some(key=>body.includes(key)),'Seat credentials must stay private');
 return JSON.parse(body)
}
async function room(count,game=40){
 code=(await call(0,'create',{tv:true})).code;
 for(let j=1;j<=count;j++)await call(j,'join',{name:'Guest '+j,char:j-1});
 const intro=await call(1,'start',{game,intro:true});
 assert.equal(intro.phase,'intro');
 assert.deepEqual(intro.practicing,[]);
 return intro
}
const turn=s=>({phase:'intro',turn:s.turn});
const play=(j,s)=>call(j,'move',{...turn(s),value:true});
const watch=()=>call(0,'poll');
function held(s,seats){
 assert.equal(s.phase,'intro');
 assert.deepEqual([...s.practicing].sort((a,b)=>a-b),seats);
 for(const i of seats)assert.equal(s.people[i].ready,false)
}
async function countdown(s,phase='action'){
 held(s,[]);
 assert.equal(s.until-clock,5000,'Everyone ready gets a fresh five-second countdown');
 clock=s.until-1;
 held(await watch(),[]);
 clock++;
 const live=await watch();
 assert.equal(live.phase,phase);
 assert.ok(!live.practicing?.length);
 return live
}

// The TV is only a spectator. A malformed request or a stale phone cannot
// pause an intro, including at the exact boundary of the final countdown.
{
 const s=await room(3);
 await call(0,'practice',turn(s),409);
 await call(13,'practice',turn(s),403);
 await call(1,'practice',{turn:s.turn},409);
 await call(1,'practice',{phase:'intro',turn:s.turn-1},409);
 clock=s.until-5000;
 await call(1,'practice',turn(s),409);
 const untouched=await watch();
 held(untouched,[]);
 assert.equal(untouched.until,s.until);
 clock=s.until;
 assert.equal((await watch()).phase,'action');
 await call(1,'practice',turn(s),409)
}

// Anyone practicing can put their phone down and rejoin after the original
// deadline. Their answer stays in the local trial and Try again starts clean.
{
 const s=await room(3,22);
 await play(1,s);
 const phone=await call(2,'practice',turn(s));
 held(phone,[1]);
 const secret=[12345,4242];
 const first=trial.start(phone,clock);
 assert.equal(first.phase,'draw');
 assert.ok(C.accept(first,0,secret,clock));
 clock=s.until+4000;
 const tv=await watch();
 held(tv,[1]);
 assert.equal(tv.me,-1);
 assert.equal(tv.card,null);
 assert.ok(!JSON.stringify(tv).includes(JSON.stringify(secret)));
 assert.equal(trial.start(tv,clock),undefined);
 const back=await call(2,'join');
 assert.equal(back.me,1);
 held(back,[1]);
 const again=trial.start(back,clock);
 assert.equal(again.phase,'draw');
 assert.deepEqual(again.input,{});
 held(await call(2,'practice',turn(s)),[1]);
 held(await call(3,'practice',turn(s)),[1,2]);
 held(await play(2,s),[2]);
 await call(2,'practice',turn(s),409);
 clock+=15000;
 held(await watch(),[2]);
 const live=await countdown(await play(3,s),'draw');
 assert.ok(live.people.every(p=>!p.ready));
 assert.ok(!JSON.stringify(live).includes(JSON.stringify(secret)))
}

// A host who chooses Try again repeatedly remains connected. Each retry
// refreshes the same seat and never sends a ready vote to the live room.
{
 const s=await room(2,45);
 held(await call(1,'practice',turn(s)),[0]);
 for(let n=0;n<4;n++){
  clock+=10000;
  assert.equal((await call(2,'poll')).host,false);
  const retry=await call(1,'practice',turn(s));
  assert.ok(retry.host);held(retry,[0])
 }
 clock+=8500;
 await call(1,'practice',turn(s),409);
 held(await play(2,s),[0]);
 await countdown(await play(1,s),'quick')
}

// Free Play returns the whole room to the plaza, preserving seats and TV.
{
 const s=await room(4,11);
 await call(2,'practice',turn(s));
 await call(2,'freePlay',{game:11},403);
 await call(1,'freePlay',{game:15},409);
 held(await watch(),[1]);
 const lobby=await call(1,'freePlay',{game:11});
 assert.equal(lobby.phase,'lobby');
 assert.equal(lobby.people.length,4);
 assert.equal((await watch()).phase,'lobby');
 await call(1,'start',{game:9,intro:true},400);
 const next=await call(1,'start',{game:15,intro:true});
 held(next,[]);
 assert.equal(next.game,15);
 await call(1,'freePlay',{game:11},409)
}

// A host can return to the plaza mid-rehearsal. Commands from the old
// turn must neither re-enter practice nor release a newer hold.
{
 const old=await room(3);
 await call(2,'practice',turn(old));
 await call(1,'lobby');
 const fresh=await call(1,'start',{game:old.game,intro:true});
 assert.notEqual(fresh.turn,old.turn);
 held(fresh,[]);
 await call(2,'practice',turn(old),409);
 clock=fresh.until-5001;
 held(await call(2,'practice',turn(fresh)),[1]);
 await call(2,'move',{...turn(fresh),value:false},409);
 await play(2,old);
 clock=fresh.until+13000;
 held(await watch(),[1])
}

// Concurrent holds and releases must survive the database's revision retries.
{
 const s=await room(12);
 const seats=Array.from({length:12},(_,i)=>i);
 await Promise.all(seats.map(i=>call(i+1,'practice',turn(s))));
 held(await watch(),seats);
 clock=s.until+10000;
 await Promise.all(seats.slice(1).map(i=>play(i+1,s)));
 held(await watch(),[0]);
 const released=await play(1,s);
 await call(1,'practice',turn(s),409);
 await countdown(released)
}

// Leaving releases just that seat. A phone that left cannot re-freeze the room.
{
 const s=await room(4);
 await play(1,s);
 await play(2,s);
 await call(3,'practice',turn(s));
 await call(4,'practice',turn(s));
 clock=s.until+100;
 await call(3,'leave');
 held(await watch(),[3]);
 await call(3,'practice',turn(s),403);
 await call(4,'leave');
 await countdown(await watch())
}

// If the final practicer chooses Play while others are still reading, the
// room cannot skip the countdown or require every idle phone to send Play.
{
 const s=await room(3);
 await call(1,'practice',turn(s));
 clock=s.until+100;
 const released=await play(1,s);
 held(released,[]);
 assert.ok(released.until>=clock+5000);
 clock=released.until;
 assert.equal((await watch()).phase,'action')
}

// Solo play uses the same clock and gate. Bots never hold or block Play.
// Repeated local runs cannot carry movement, scores or participation over.
{
 const s={practice:true,people:[{char:0,name:'Solo'}],input:{}};
 C.lobby(s,clock);
 assert.ok(C.intro(s,40,clock));
 assert.ok(s.people[1].bot);
 assert.equal(C.holdPractice(s,1,clock),false);
 assert.ok(C.holdPractice(s,0,clock));
 const original=structuredClone(s.world);
 for(let run=0;run<2;run++){
  const phone=C.snapshot(s,0,true,clock);
  held(phone,[0]);
  const copy=trial.start(phone,clock);
  assert.equal(copy.phase,'action');
  assert.ok(C.drive(copy.world,0,[1,0]));
  trial.advance(copy,clock+800);
  clock+=60000;
  C.update(s,clock);
  assert.deepEqual(s.world,original);
  assert.deepEqual(s.played,{})
 }
 assert.ok(C.accept(s,0,true,clock));
 C.update(s,clock);
 held(C.snapshot(s,0,true,clock),[]);
 assert.equal(s.until-clock,5000);
 assert.equal(C.holdPractice(s,0,clock),false);
 C.update(s,s.until);
 assert.equal(s.phase,'action');
 assert.deepEqual(s.played,{})
}
// A disconnected phone cannot end a series. Only the current host can
// release a completed hold. A renewed trial cancels an open confirmation.
{
 const s=await room(4,27);
 const request={...turn(s),seat:1};
 await call(2,'practice',turn(s));
 await call(3,'practice',turn(s));
 await call(1,'resumePractice',request,409);
 clock+=11999;
 assert.equal((await call(1,'poll')).awayPractice,undefined);
 clock+=1;await call(3,'practice',turn(s));
 assert.equal((await watch()).awayPractice,undefined);
 assert.equal((await call(4,'poll')).awayPractice,undefined);
 assert.equal((await call(1,'poll')).awayPractice,1);
 await call(4,'resumePractice',request,403);
 await call(1,'resumePractice',{...request,turn:s.turn-1},409);
 await call(2,'practice',turn(s));
 await call(1,'resumePractice',request,409);
 clock+=12500;await call(3,'practice',turn(s));
 const resume=await call(1,'resumePractice',request);
 held(resume,[2]);
 assert(!resume.people[1].ready&&!resume.people[1].left);
 await call(1,'resumePractice',{...request,seat:2},409);
 const ready=await play(3,s);
 held(ready,[]);
 assert.equal(ready.until-clock,8500);
 assert.equal((await call(2,'poll')).me,1);
 await play(2,s);await play(4,s);
 await countdown(await play(1,s),'quick')
}
{
 const s=await room(3,40);
 await call(2,'practice',turn(s));
 // Keep the phone connected without pressing Play. It must time out.
 for(let j=0;j<5;j++){clock+=5000;held(await call(2,'poll'),[1])}
 clock+=5000;
 const resume=await call(1,'poll');
 held(resume,[]);
 assert.equal(resume.until-clock,8500);
 assert.equal(resume.people.length,3);
 clock=resume.until;
 assert.equal((await watch()).phase,'action')
}
console.log('Party practice holds, retries, Play, TV, leave, 12-player and solo flow passed');

// The phone becomes local seat zero. Keep the same crew and target
// on both sides of an uneven room, even after another seat leaves.
for(const g of [11,15,28])for(const n of [3,5,11,12]){
 const s={people:Array.from({length:n},(_,char)=>({char,name:'Player '+char})),input:{}};
 C.lobby(s,clock);C.intro(s,g,clock);
 if(n===12)s.people[1].left=true;
 for(let i=0;i<n;i++){
  if(s.people[i].left)continue;
  const copy=trial.start(C.snapshot(s,i,i===0,clock),clock);
  const active=s.sides.filter((_,j)=>!s.people[j].left);
  assert.equal(copy.sides[0],s.sides[i]);
  assert.deepEqual([...copy.sides].sort(),active.sort());
  assert.deepEqual(copy.extra.crews||copy.extra.bands,copy.sides)
 }
}

// Repeated pointer presses can arrive faster than the 120 ms practice
// timer. Exercise the actual input handler with no intervening timer ticks.
{
 const s={people:Array.from({length:4},(_,char)=>({char,name:'Player '+char})),input:{}};
 C.lobby(s,clock);C.intro(s,15,clock);
 const copy=trial.start(C.snapshot(s,1,false,clock),clock);
 const source=readFileSync('public/party.js','utf8');
 const inputs=source.slice(source.indexOf('function projectTaps('),source.indexOf('function schedule('));
 const press=Function('solo','trial','C','PartyPractice','now',`
  const dialog={open:false},raceQueue={events:[]};
  let state=soloView();
  function sync(view){state=view}
  ${inputs}
  return pressTile
 `)(copy,true,C,trial,()=>clock);
 clock=copy.extra.open;
 for(let j=0;j<81;j++){clock+=110;press(0)}
 assert.equal(copy.start[0].pos,81);
 assert(copy.start.slice(1).every(p=>p.pos>=24),'Both sides must keep building during rapid tapping');
 assert.equal(s.phase,'intro');
 assert.equal(s.start,null)
}

// Departure lowers the crew's goal from 128 to 64. A finish caused by
// that departure is timed at Leave, even if another, older tap arrives.
{
 const intro=await room(3,15);
 clock=intro.until;
 const race=await watch();
 const [a,b]=race.sides.flatMap((side,i)=>side===0?[i+1]:[]);
 const rival=race.sides.indexOf(1)+1;
 const taps=(seat,start,end,offset=0)=>call(seat,'taps',{turn:race.turn,batch:
  Array.from({length:end-start+1},(_,i)=>[start+i,0,race.quick.open+(start+i)*100+offset])});
 for(let pos=1;pos<=64;pos+=3){
  const end=Math.min(pos+2,64);
  clock=race.quick.open+end*100;
  await taps(a,pos,end);
  if(pos<=61)await taps(rival,pos,end)
 }
 assert.deepEqual((await watch()).quick.crossings,[null,null]);
 const leftAt=clock+=60;
 await call(b,'leave');
 const after=await watch();
 assert.equal(after.quick.crossings[0],leftAt);
 assert.equal(after.quick.end,leftAt+126);
 clock+=40;
 await taps(a,65,65,-60);
 assert.equal((await watch()).quick.crossings[0],leftAt);
 clock=after.until;
 const result=await watch();
 assert.equal(result.phase,'done');
 assert.equal(result.teamResult.winner,0);
 assert.deepEqual(result.teamResult.values,[64,63])
}
console.log('Verified uneven practice crews, rapid tapping and mid-race bridge departures.');
// One seat wins Mole Mayhem and goes offline. The other players finish
// two transitions. A late reconnect must never reveal a private card.
for(const mode of ['couch','remote','hybrid']){
 code=(await call(1,'create',{partyMode:mode,name:'Host',char:0})).code;
 for(let j=2;j<=4;j++)await call(j,'join',{name:'Guest '+j,char:j-1});
 const first=await call(1,'series',{mode:'instant'});
 assert.equal(first.game,27);
 clock=first.until;
 const play=await call(4,'poll');
 const q=play.quick;
 clock=q.open+100;
 const hit=await call(4,'taps',{turn:play.turn,batch:[[1,q.deck[0],clock]]});
 clock=hit.until;
 const results=await call(1,'poll');
 assert.equal(results.phase,'break');
 assert.equal(results.people[3].total,10);
 for(const j of [2,3])await call(j,"poll");
 // Advance past the last heartbeat of Guest 4 while the room is idle.
 clock+=41000;
 const next=await call(1,'poll');
 assert.equal(next.phase,'intro');
 assert.equal(next.game,15);
 assert.equal(next.people.length,3);
 assert.equal(next.sides.length,3);
 const retired=await call(4,'poll');
 assert.equal(retired.me,-1);
 assert.equal(retired.host,false);
 assert.equal(retired.card,null);
 assert.deepEqual(retired.waitingSeat,{name:'Guest 4',total:10});
 await call(4,'practice',{phase:'intro',turn:next.turn},409);
 await call(4,'connectScreen',{pin:'000000'},409);
 for(const j of [2,3])await call(j,'poll');
 clock=next.until;
 const playing=await call(4,'join');
 assert.equal(playing.me,-1);assert.equal(playing.phase,'quick');
 clock=playing.until;
 const wrap=await call(4,'poll');
 assert.equal(wrap.phase,'break');
 assert.equal(wrap.absent[0].total,10);
 clock=wrap.until;
 const returned=await call(4,'poll');
 assert.equal(returned.people.length,4);
 assert.equal(returned.people[returned.me].name,'Guest 4');
 assert.equal(returned.people[returned.me].total,10);
 assert.equal(returned.waitingSeat,undefined);
 assert.equal(returned.host,false);
 assert.equal((await call(1,'poll')).host,true);
}
// A constantly connected player cannot hold practice forever by retrying.
// When the host resumes, no seat is marked ready or removed.
{
 const s=await room(4,42);
 const turnKey=turn(s);
 const hold=await call(2,'practice',turnKey);
 assert.equal(hold.practiceEnds,clock+30000);
 for(let j=0;j<4;j++){clock+=12000;await call(1,'poll');await call(2,'practice',turnKey)}
 clock+=1;
 await call(2,'practice',turnKey,409);
 clock+=11999;
 const released=await watch();
 assert.deepEqual(released.practicing,[]);
 assert.equal(released.until,clock+8500);
 assert.equal(released.people.length,4);
 assert.ok(!released.people.some(p=>p.ready));
}
// A reconnecting phone may carry points through a break, never into a new party.
for(const mode of ['everyone','mix']){
 const s={people:Array.from({length:4},(_,char)=>({name:'Player '+char,char})),input:{}};
 C.lobby(s,clock);
 const waiting=s.people.at(-1);
 Object.assign(waiting,{seen:clock-65000,lowRound:4,total:49,earned:8});
 C.lineUp(s,clock);
 assert.equal(waiting.total,49);
 assert(C.startSeries(s,{mode},clock));
 assert.equal(waiting.total,0);
 assert.equal(waiting.earned,0);
 assert.equal(waiting.lowRound,mode==='everyone'?0:undefined)
}
// Every action slot cycles before any repeat, even in the same room.
for(const n of [2,3,6,12])for(const mode of ['everyone','mix']){
 const s={people:Array.from({length:n},(_,char)=>({name:'Player '+char,char})),input:{}};
 C.lobby(s,clock);
 const action=new Set(),seen=new Set(),count=11;
 for(let i=0;i<count;i++){
  assert(C.startSeries(s,{mode},clock));
  const list=s.series.playlist;
  assert.equal(new Set(list).size,8);
  action.add(list[mode==='mix'?6:4]);
  for(const g of list){assert(C.intro(s,g,clock));seen.add(g)}
  C.lobby(s,clock)
 }
 assert.equal(action.size,count);
 for(const g of [0,3,6,8,10,13])assert(action.has(g));
 if(mode==='mix')assert(seen.has(41)&&seen.has(50))
}
console.log('Reconnection, team rotation, retained scores, rehearsal cutoff and playlist rotation passed.');
db.close();
