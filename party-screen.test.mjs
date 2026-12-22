import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {api} from './worker/server.mjs';
const db=new DatabaseSync(':memory:');db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){const q=db.prepare(sql);return {bind(...p){return {first:async()=>q.get(...p),run:async()=>q.run(...p)}}}}}};
let clock=Date.now(),code;
Date.now=()=>clock;
const keys=Array.from({length:23},()=>crypto.randomUUID());
async function call(i,action='poll',params={},expected=200){
 const res=await api(new Request('https://example.com/api/party',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({key:keys[i],code,action,...params})}),env);
 const body=await res.json();
 assert.equal(res.status,expected,'request '+action+' '+i+' '+body.error);
 assert(!keys.some(k=>JSON.stringify(body).includes(k)));
 if(action!=='screenPin')assert(!Object.hasOwn(body,'pin')&&!JSON.stringify(body).includes('screenPass'));
 return body
}
code=(await call(0,'create',{name:'Pip',char:0})).code;
for(let j=1;j<12;j++)await call(j,'join',{name:'Guest '+j,char:j});
await call(4,'screenPin',{},403);
let {pin}=await call(0,'screenPin');
assert.match(pin,/^\d{6}$/);
await call(12,'connectScreen',{pin:'nope'},403);
await call(4,'connectScreen',{pin},409);
let tv=await call(12,'connectScreen',{pin});
assert.equal(tv.people.length,12);assert.equal(tv.me,-1);assert.equal(tv.host,false);
assert.equal((await call(0)).screenOn,true);
await call(13,'connectScreen',{pin},403);
await call(12,'start',{game:22},403);
await call(12,'join',{name:'No seat'});
assert.equal((await call(12)).me,-1);
let first=await call(0,'start',{game:22,intro:true});
clock=first.until;
first=await call(0);
assert.equal(first.phase,'draw');assert(first.card);
tv=await call(12);assert(!tv.card);assert.deepEqual(tv.choices,[]);
assert.equal(tv.phase,first.phase);assert.equal(tv.until,first.until);
await call(0,'move',{phase:'draw',turn:first.turn,value:[12345,4242]});
const link=await call(0,'screenPin');
tv=await call(13,'connectScreen',{pin:link.pin});
assert.equal(tv.me,-1);assert(!tv.card);assert(!JSON.stringify(tv).includes('[12345,4242]'));
await call(12,'poll',{},403);
await call(14,'join',{},409);
assert.equal((await call(0)).people[0].ready,true);
await call(0,'lobby');await call(13,'leave');
assert.equal((await call(0)).screenOn,false);
clock+=20000;
const token=await call(0,'screenPin');
await call(0,'leave');
await call(14,'connectScreen',{pin:token.pin},403);
assert.equal((await call(1)).host,true);
const expired=await call(1,'screenPin');clock+=300001;
await call(15,'connectScreen',{pin:expired.pin},403);
assert.equal((await call(1)).people.length,1);
code=(await call(12,'create',{tv:true})).code;
for(let i=0;i<12;i++)await call(i,'join',{char:i});
for(let j=1;j<=10;j++){
 clock+=10000;
 for(let i=1;i<12;i++)await call(i);
 tv=await call(12)
}
assert.equal(tv.people.length,11);assert((await call(1)).host);
assert(!(await call(15,'seats')).taken.includes(0));
assert.equal((await call(15,'join',{char:0,strict:true})).people.length,12);
assert.equal((await call(12)).world.b.length,12);
await call(0,'poll',{},403);
console.log('TV pairing, private answers, one-use PIN, expiry, host migration, full rooms, reconnect and abandoned seats passed.');

// The phone that opened TV mode can start playing without a new room.
// Switching rotates its key so an old TV bookmark cannot show a private prompt.
for(const mode of ['couch','hybrid']){
 const first=await call(12,'create',{tv:true,partyMode:mode});
 code=first.code;assert.equal(first.canHostHere,true);
 const phone=await call(0,'join',{name:'Taylor',char:2,screenId:1});
 assert(phone.host&&!phone.canHostHere);
 await call(1,'join',{char:1});
 await call(2,'join',{char:3});
 const fields={displayKey:keys[12],name:'Host',char:4,strict:true};
 await call(13,'playHere',{...fields,displayKey:keys[4]},403);
 await call(13,'playHere',{...fields,char:2},409);
 assert.equal((await call(12)).me,-1);
 assert.equal((await call(0)).host,true);
 if(mode==='hybrid'){
  const pair=await call(0,'screenPin');
  const other=await call(16,'connectScreen',{pin:pair.pin});
  assert(!other.canHostHere);
  await call(13,'playHere',{...fields,displayKey:keys[16]},403);
 }
 const h=await call(13,'playHere',fields);
 assert.equal(h.host,true);assert.equal(h.me,3);
 assert.equal(h.code,code);assert.equal(h.screenOn,false);
 assert.equal(h.people.length,4);assert.equal(h.people[3].name,'Host');
 assert.equal(h.screens.length,Number(mode==='hybrid'));
 assert.equal((await call(13,'playHere',fields)).people.length,4);
 assert.equal((await call(0)).host,false);
 assert.equal((await call(0)).screenOn,false);
 await call(12,'poll',{},403);
 const moved=await call(13,'drive',{phase:'lobby',turn:h.turn,vector:[1,0],seq:1});
 assert.equal(moved.world.b[3].seq,1);
 const game=await call(13,'start',{game:22,intro:true});
 clock=game.until;const drawing=await call(13);
 assert(drawing.card?.tip&&!drawing.screenOn);
 if(mode==='hybrid')assert.equal((await call(16)).card,null);
 await call(13,'move',{phase:'draw',turn:drawing.turn,value:[12345,4627]});
 assert((await call(13)).people[3].ready)
}
code=(await call(12,'create',{tv:true})).code;
for(let i=0;i<12;i++)await call(i,'join',{char:i});
await call(15,'playHere',{displayKey:keys[12]},409);
assert.equal((await call(12)).me,-1);
await call(0,'start',{game:22,intro:true});
await call(15,'playHere',{displayKey:keys[12]},409);
assert.equal((await call(12)).card,null);
console.log('TV creator can host, move and play on the same device. Duplicate, full-room, midgame and PIN-paired switches checked.');
