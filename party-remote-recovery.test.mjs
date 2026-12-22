// Run Remote liveness and host handoff against the actual room endpoint.
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {api} from './worker/server.mjs';

const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind(...p){return {first:async()=>q.get(...p),run:async()=>q.run(...p)}}}
}}};
let clock=Date.now(),code;
Date.now=()=>clock;
const keys=Array.from({length:13},()=>crypto.randomUUID());
async function call(j,action='poll',params={},status=200){
 const res=await api(new Request('https://example.com/api/party',{
  method:'POST',headers:{'Content-Type':'application/json'},
  body:JSON.stringify({key:keys[j],code,action,...params})
 }),env);
 const raw=await res.text(),s=JSON.parse(raw);
 assert.equal(res.status,status,action+' '+j+' '+s.error);
 assert(!keys.some(k=>raw.includes(k)));
 assert(!/hiddenAt|visibilityStamp|captainSeen/.test(raw));
 return s
}
async function room(n=3,partyMode='remote'){
 code=(await call(0,'create',{partyMode,name:'P0',char:0})).code;
 for(let i=1;i<n;i++)await call(i,'join',{char:i,name:'P'+i})
}
const names=s=>s.people.filter(p=>!p.bot&&!p.left).map(p=>p.name);
const pass=(seat,char=seat,join=char)=>({seat,char,join});
const recipients=s=>s.passHostSeats?.map(p=>p.seat);

// Verify the host can pass control and continue playing in the same seat.
// A shifted index or an inactive recipient never silently picks someone else.
await room();
assert.deepEqual(recipients(await call(0)),[1,2]);
assert.equal((await call(2)).passHostSeats,undefined);
await call(1,'passHost',pass(2),403);
await call(0,'passHost',pass(0),409);
await call(0,'passHost',pass(1,2),409);
await call(1,'poll',{hidden:true});
await call(0,'passHost',pass(1),409);
assert.deepEqual(recipients(await call(0)),[2]);
await call(1,'leave');
await call(0,'passHost',pass(2),409);
await call(0,'passHost',pass(1),409);
const transferred=await call(0,'passHost',pass(1,2));
assert.equal(transferred.me,0);
assert.equal(transferred.host,false);
assert.deepEqual(names(transferred),['P0','P2']);
assert.equal((await call(2)).host,true);
await call(0,'start',{game:42},403);
const intro=await call(2,'start',{game:42});
await call(2,'passHost',pass(0),409);
assert((await call(2,'groupPractice',{phase:'intro',turn:intro.turn})).warmup);

// A replacement took the same seat, nickname and character while the
// confirmation was open. Reject the prior selection and accept a fresh one.
await room(2);
const oldGuest=(await call(0)).passHostSeats[0];
await call(1,'leave');
await call(2,'join',{name:'P1',char:1});
const newGuest=(await call(0)).passHostSeats[0];
assert.equal(oldGuest.seat,newGuest.seat);
assert.notEqual(oldGuest.join,newGuest.join);
await call(0,'passHost',{...oldGuest,char:1},409);
await call(0,'passHost',{...newGuest,char:1});
assert((await call(2)).host);

// A brief app switch should not cost anyone control. Stale requests in
// either direction cannot flip the last visibility change.
await room();
const hide={hidden:true,visibilityStamp:100};
await call(0,'poll',hide);
clock+=100;
await call(0,'poll',{visibilityStamp:101});
await call(0,'poll',hide);
clock+=20000;
assert(!(await call(1)).host);
await call(0,'poll',{hidden:true,visibilityStamp:102});
await call(0,'poll',{visibilityStamp:101});
await call(0);
await call(1,'poll',{hidden:true});
for(let n=1;n<=20;n++){
 clock+=1000;
 await call(0,'poll',{hidden:true});
 await call(1,'poll',{hidden:true});
 const guest=await call(2);
 assert.equal(guest.host,n===20)
}
assert.equal((await call(2)).availablePlayers,1);
assert(!(await call(0)).host);
assert.equal((await call(2)).availablePlayers,2);
assert.deepEqual(recipients(await call(2)),[0]);

// A hidden guest must not inherit the room on explicit departure, even
// with recent polls. A later foreground return immediately recovers it.
await room(2);
await call(1,'poll',{hidden:true});
await call(0,'leave');
assert.equal((await call(1,'poll',{hidden:true})).host,false);
assert((await call(1)).host);

// Network silence and a suspended tab still recover without a hide signal.
await room();
clock+=45000;
assert(!(await call(2)).host);
clock++;
const takeover=await call(2);
assert(takeover.host);
assert.equal(takeover.availablePlayers,1);
await call(2,'series',{mode:'everyone'},400);
const soloBoard=await call(2,'start',{game:40});
assert.deepEqual(names(soloBoard),['P2']);
assert.equal(soloBoard.me,0);
const watching=await call(0);
assert.equal(watching.me,-1);
assert.equal(watching.host,false);
assert.equal(watching.card,null);
clock=watching.until;
const cookie=await call(2);
clock=cookie.until;
const done=await call(0);
assert.equal(done.phase,'done');
assert.equal(done.availablePlayers,2);
assert.deepEqual(names(await call(2,'series',{mode:'everyone'})),['P2','P0']);

// End of a game, no prior resting seats, first guest offline for 120s.
// Explicit Leave should immediately transfer to the online phone. The
// disconnected player can watch and return for the following game.
await room();
const start=await call(0,'start',{game:40});
clock=start.until;
const live=await call(0);
clock=live.until;
assert.equal((await call(0)).phase,'done');
for(let i=0;i<12;i++){clock+=10000;await call(0);await call(2)}
await call(0,'leave');
const only=await call(2);
assert(only.host);
assert.equal(only.availablePlayers,1);
await call(2,'series',{mode:'everyone'},400);
assert.deepEqual(names(await call(2,'start',{game:40})),['P2']);
assert((await call(1)).waitingSeat);

// A returning spectator should never wait forever on a deserted podium.
clock=(await call(2)).until;
clock=(await call(2)).until;
assert.equal((await call(2)).phase,'done');
clock+=48000;
const restored=await call(1);
assert.equal(restored.phase,'lobby');assert(restored.host&&restored.me>=0);

// Some browsers keep polling long after being backgrounded. The guest
// still owns a reconnect key but never joins the roster through these polls.
await room(2);
for(let j=0;j<11;j++){
 await call(0,'poll',{hidden:true});
 await call(1);
 clock+=12000
}
assert.equal((await call(1)).availablePlayers,1);
assert.deepEqual(names(await call(1,'start',{game:40})),['P1']);
assert((await call(0)).waitingSeat);

// A full lobby can reclaim a long-idle hidden seat for a new friend.
await room(12);
for(let j=0;j<10;j++){
 for(let k=0;k<12;k++)await call(k,'poll',{hidden:k===1});
 if(j===2)await call(12,'join',{name:'P12',char:12},409);
 clock+=12000
}
const free=await call(12,'seats');
assert.equal(free.taken.length,11);assert(!free.taken.includes(1));
const newPhone=await call(12,'join',{name:'P12',char:1,strict:true});
assert.equal(newPhone.availablePlayers,12);
assert(!names(newPhone).includes('P1'));
assert((await call(0)).host);

// While a game is underway no handoff can replace a player's seat or
// corrupt the warmup or point totals. Stale hosts cannot end practice.
await room(4);
const round=await call(0,'start',{game:40});
const practice=await call(0,'groupPractice',{phase:'intro',turn:round.turn});
await call(0,'poll',{hidden:true});
clock=practice.until;await call(3);
clock+=16000;
const now=await call(3);
assert.equal(now.warmup.id,practice.warmup.id);
assert(now.host);
await call(0,'startScoring',{id:now.warmup.id},403);
assert.equal((await call(0)).me,0);
const scoring=await call(3,'startScoring',{id:now.warmup.id});
assert.deepEqual(names(scoring),['P0','P1','P2','P3']);
assert(scoring.people.every(p=>!p.total));

// Existing TV modes retain their host policy. Remote state stays private.
for(const mode of ['couch','hybrid']){
 await room(2,mode);
 const s=await call(0,'poll',{hidden:true});
 assert.equal(s.passHostSeats,undefined);
 assert.equal(s.availablePlayers,undefined);
 await call(0,'passHost',pass(1),409);
 clock+=21000;assert(!(await call(1)).host)
}
console.log('Remote handoff, app switching, visibility ordering, rematches, spectator return, practice and TV compatibility passed.');
db.close();
