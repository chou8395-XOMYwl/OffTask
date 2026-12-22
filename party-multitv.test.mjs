import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from './worker/server.mjs';

const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const stmt=db.prepare(sql);
 return {bind(...p){return {first:async()=>stmt.get(...p),run:async()=>stmt.run(...p)}}}
}}};
const keys=Array.from({length:32},()=>crypto.randomUUID());
let code,clock=Date.now();
Date.now=()=>clock;

async function call(i,action='poll',args={},expected=200){
 const req=new Request('https://test.example/api/party',{method:'POST',
  headers:{'Content-Type':'application/json'},
  body:JSON.stringify({action,key:keys[i],code,...args})});
 const res=await api(req,env),raw=await res.text(),body=JSON.parse(raw);
 assert.equal(res.status,expected,action+' '+i+' '+body.error);
 assert.ok(!keys.some(key=>raw.includes(key)));
 assert.ok(!raw.includes('screenPass'));
 if(action!=='screenPin')assert.ok(!('pin' in body||'pinId' in body||'pinUntil' in body));
 if(!body.host)assert.ok(!raw.includes('pairId'));
 if(body.screens){
  assert.ok(body.screens.length<=12);
  assert.equal(new Set(body.screens.map(t=>t.id)).size,body.screens.length);
  for(const t of body.screens){
   assert.ok(Number.isInteger(t.id)&&t.id>=1&&t.id<=12);
   assert.equal(typeof t.on,'boolean');
   if(!body.host)assert.deepEqual(Object.keys(t).sort(),['id','on'])
  }
  assert.equal(body.screenOn,body.screens.some(t=>t.id===body.screenId&&t.on));
  assert.ok(body.people.every(p=>!('screenId' in p)))
 }
 return body
}
function view(r,id,on=!!id){
 assert.equal(r.screenId,id);
 assert.equal(r.screenOn,on)
}
async function open(args={}){
 const room=await call(0,'create',args);code=room.code;return room
}
const mode=(partyMode,i=0,status=200)=>call(i,'partyMode',{partyMode},status);
const choose=(i,screenId,status=200)=>call(i,'viewScreen',{screenId},status);
const connect=(i,{pin},status=200)=>call(i,'connectScreen',{pin},status);

// A hybrid invitation from a phone leaves the game on screen. Only a
// numbered TV invitation establishes a local controller relationship.
const h=await open({partyMode:'hybrid'});
view(h,0);assert.equal(h.partyMode,'hybrid');
const tickets=await Promise.all([call(0,'screenPin'),call(0,'screenPin')]);
assert.notEqual(tickets[0].pin,tickets[1].pin);
assert.notEqual(tickets[0].pinId,tickets[1].pinId);
for(const t of tickets){
 assert.match(t.pin,/^\d{6}$/);
 assert.equal(t.pinUntil,clock+300000)
}
view(await connect(13,tickets[1]),1);
view(await connect(12,tickets[0]),2);
await connect(14,tickets[0],403);
await connect(14,tickets[1],403);
const paired=await call(0);
assert.deepEqual(paired.screens.map(t=>t.pairId),[tickets[1].pinId,tickets[0].pinId]);
view(paired,0);
view(await call(1,'join',{screenId:1}),1);
view(await call(2,'join',{screenId:2}),2);
view(await call(3,'join'),0);
view(await call(4,'join',{screenId:8}),0);
const publicInfo=await call(31,'seats');
assert.equal(publicInfo.partyMode,'hybrid');
assert.ok(!('screens' in publicInfo));
assert.equal((await call(12,'join')).me,-1);
await choose(13,1,403);
await choose(31,1,403);
await choose(3,'1',400);
await choose(3,-1,400);
await choose(3,13,400);
await choose(3,8,409);
await call(1,'screenPin',{},403);
await call(13,'screenPin',{},403);
await mode('remote',13,403);
await mode('remote',3,403);
await mode('invalid',0,400);
await call(13,'series',{mode:'random',rounds:4},403);
await call(13,'start',{game:22},403);
await call(13,'lobby',{},403);

// Only the TV which stopped polling drops out. Its controls automatically
// return to the linked phone and restore on reconnect with the original key.
clock+=4900;view(await call(12),2);
clock+=3600;
view(await call(1),1,false);
view(await call(2),2);
view(await call(3),0);
await choose(3,1,409);
view(await call(13),1);
view(await call(1),1);
view(await choose(0,2),2);
view(await choose(1,0),0);
view(await call(12,'leave'),0);
await call(12,'poll',{},403);
view(await call(0),0);
view(await call(2),0);
view(await call(13),1);
view(await connect(14,await call(0,'screenPin')),2);
view(await call(2),0);

// Follow the game through a private prompt, including mid-round screen
// changes. TVs are always spectators. They cannot submit player answers.
const start=await call(0,'start',{game:22,intro:true});
await mode('remote',0,409);
clock=start.until;
const draw=await call(0);
assert.equal(draw.phase,'draw');assert.ok(draw.card);
const answer=[12345,4242];
await call(0,'move',{phase:'draw',turn:draw.turn,value:answer});
await call(13,'move',{phase:'draw',turn:draw.turn,value:[10300,3300]});
await call(14);
view(await choose(3,2),2);
view(await choose(4,1),1);
for(const j of [13,14]){
 const v=await call(j);
 assert.equal(v.me,-1);assert.equal(v.host,false);assert.equal(v.phase,draw.phase);
 assert.equal(v.until,draw.until);assert.equal(v.card,null);
 assert.equal(v.people.filter(p=>p.ready).length,1);
 assert.ok(!JSON.stringify(v).includes(JSON.stringify(answer)))
}
await call(0,'lobby');
view(await call(3),2);
view(await call(4),1);
const old=await call(0,'screenPin');
view(await choose(0,2),2);
const couch=await mode('couch');
view(couch,1);assert.equal(couch.screens.length,1);
view(await call(14),1);
await call(13,'poll',{},403);
await connect(15,old,403);
view(await call(4),1);
view(await choose(4,0),0);
view(await call(4),0);
const nextPin=await call(0,'screenPin');
view(await mode('remote'),0);
await call(14,'poll',{},403);
await connect(15,nextPin,409);
await call(0,'screenPin',{},409);
await choose(3,1,409);
for(const i of [0,1,2,3,4]){
 const v=await call(i);
 assert.equal(v.partyMode,'remote');view(v,0);assert.deepEqual(v.screens,[])
}
await mode('hybrid');
await connect(15,nextPin,403);

// The TVs do not occupy player slots. Race all twelve display handshakes
// with all twelve player connections and verify the same room survives.
await open({partyMode:'hybrid'});
const twelve=Array.from({length:12},(_,i)=>i);
const pins=await Promise.all(twelve.map(()=>call(0,'screenPin')));
assert.equal(new Set(pins.map(p=>p.pin)).size,12);
const batch=await Promise.all([
 ...pins.map((ticket,i)=>connect(i+12,ticket)),
 ...twelve.slice(1).map(i=>call(i,'join',{char:i}))
]);
const tvs=batch.slice(0,12);
assert.equal(new Set(tvs.map(x=>x.screenId)).size,12);
const full=await call(0);
assert.equal(full.people.length,12);assert.equal(full.screens.length,12);
await call(24,'join',{},409);
await call(0,'screenPin',{},409);
const assigned=await Promise.all(twelve.map(i=>choose(i,tvs[i].screenId)));
assigned.forEach((v,i)=>view(v,tvs[i].screenId));
// Every game must admit a full audience without turning the spectator
// into a player or giving the screen a private card.
view(await choose(0,0),0);
for(const game of globalThis.PartyCore.menu){
 const start=await call(0,'start',{game,intro:true});
 clock=start.until;
 const displays=await Promise.all(twelve.map(i=>call(i+12)));
 const clients=await Promise.all(twelve.map(i=>call(i)));
 for(const [i,tv] of displays.entries()){
  assert.equal(tv.me,-1);assert.equal(tv.host,false);assert.equal(tv.game,game);
  assert.notEqual(tv.phase,'intro');assert.equal(tv.phase,clients[i].phase);
  assert.equal(tv.turn,clients[i].turn);assert.equal(tv.until,clients[i].until);
  assert.equal(tv.card,null);assert.equal(tv.people.length,12);
  view(tv,tvs[i].screenId);
  view(clients[i],i?tvs[i].screenId:0);
  if(tv.world)assert.equal(tv.world.b.length,12);
  if(game===40)assert.deepEqual(tv.world.b,displays[0].world.b)
 }
 await call(0,'lobby')
}
view(await choose(0,tvs[0].screenId),tvs[0].screenId);
clock+=7000;await Promise.all(twelve.slice(1).map(i=>call(12+i)));
clock+=1800;
view(await call(0),tvs[0].screenId,false);
view(await connect(24,await call(0,'screenPin')),tvs[0].screenId);
view(await call(0),0);
await call(12,'poll',{},403);
for(let j=1;j<12;j++)view(await call(j),tvs[j].screenId);

// Changing host revokes all open invitations while already paired
// displays stay active. Single use is enforced during simultaneous claims.
await open({partyMode:'hybrid'});
await call(1,'join');await call(2,'join');
const once=await call(0,'screenPin');
const results=await Promise.all([12,13].map(i=>api(new Request('https://test.example/api/party',
 {method:'POST',headers:{'Content-Type':'application/json'},
 body:JSON.stringify({code,action:'connectScreen',key:keys[i],pin:once.pin})}),env)));
assert.deepEqual(results.map(r=>r.status).sort(),[200,403]);
const winner=results.findIndex(r=>r.ok)+12;
const pending=await Promise.all([call(0,'screenPin'),call(0,'screenPin')]);
await call(0,'leave');
for(const t of pending)await connect(15,t,403);
assert.equal((await call(1)).host,true);
view(await call(winner),1);
const stale=await call(1,'screenPin');
clock+=45001;
assert.equal((await call(2)).host,true);
await connect(16,stale,403);
const expire=await call(2,'screenPin');
clock+=300000;
await connect(16,expire,403);

// A TV may open a new party and the first actual phone becomes host.
await call(0,'create',{tv:true,partyMode:'remote'},409);
await call(0,'create',{partyMode:'bad'},400);
const remote=await open({partyMode:'remote'});
assert.equal(remote.partyMode,'remote');view(remote,0);
const tv=await open({partyMode:'hybrid',tv:true});
view(tv,1);assert.equal(tv.me,-1);assert.equal(tv.people.length,0);
const captain=await call(1,'join',{screenId:1});
assert.equal(captain.host,true);view(captain,1);
view(await call(2,'join'),0);

// A live room from the previous release still accepts its saved TV and
// pending PIN and follows the original single-screen replacement rule.
await open({tv:true});
await call(1,'join');
const legacy=JSON.parse(db.prepare('SELECT state FROM party_rooms WHERE code=?').get(code).state);
delete legacy.screens;delete legacy.screenPasses;delete legacy.partyMode;
legacy.display=keys[0];legacy.displaySeen=clock;
legacy.screenPass={pin:'012345',expires:clock+300000,host:keys[1]};
db.prepare('UPDATE party_rooms SET state=? WHERE code=?').run(JSON.stringify(legacy),code);
view(await call(0),1);
const oldView=await call(1);
assert.equal(oldView.partyMode,'couch');view(oldView,1);
view(await connect(2,legacy.screenPass),1);
await call(0,'poll',{},403);
view(await call(1),1);
view(await mode('hybrid',1),0);
view(await call(2),1);
console.log('Multi-TV tests passed: 3 modes, simultaneous 12 phones + 12 TVs, invitations, privacy, screen changes, fallback, host transfer and legacy rooms.');
