// The real Worker and SQLite schema, with no networking or media permissions.
import {api} from './worker/server.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const db=new DatabaseSync(':memory:');
for(const name of ['0010_party','0011_party_voice'])db.exec(readFileSync('drizzle/'+name+'.sql','utf8'));
const env={DB:{prepare(q){
 const stmt=db.prepare(q);
 return {bind(...args){return {
  first:async()=>stmt.get(...args),all:async()=>({results:stmt.all(...args)}),run:async()=>stmt.run(...args)
 }}}
},async batch(statements){
 db.exec('BEGIN');
 try{for(const cmd of statements)await cmd.run();db.exec('COMMIT')}
 catch(e){db.exec('ROLLBACK');throw e}
}}};
let clock=1800000000000,code;
Date.now=()=>clock;
const uuid=()=>crypto.randomUUID(),keys=Array.from({length:14},uuid),ids=keys.map(uuid).sort();
const saved=()=>JSON.parse(db.prepare('SELECT state FROM party_rooms WHERE code=?').get(code).state);
function tickets(){
 const s=saved();
 return s.people.concat(s.resting||[]).map(p=>p.directTicket).filter(Boolean)
}
async function request(path,fields,status){
 const res=await api(new Request('https://example.org/api/party'+path,{method:'POST',
  headers:{'content-type':'application/json'},body:JSON.stringify(fields)}),env);
 const body=await res.text();
 assert.equal(res.status,status,body.slice(0,100));
 assert.equal(res.headers.get('cache-control'),'no-store');
 for(const secret of [...keys,...(code?tickets():[])])assert(!body.includes(secret));
 if(!path)assert(!/candidate:|directTicket|sctp-port|ice-pwd/.test(body));
 return JSON.parse(body)
}
const game=(i,action='poll',extra={},status=200)=>request('',{key:keys[i],code,action,...extra},status);
const sync=(i,extra={},status=200)=>request('/direct',{key:keys[i],code,id:ids[i],...extra},status);
const register=(i,directId=ids[i])=>game(i,'poll',{directId});
const desc=[
 'v=0','o=- 123 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE 0',
 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0',
 'a=candidate:1160911698 1 udp 2113937151 64a87d5c.local 42145 typ host generation 0',
 'a=candidate:3951190744 1 udp 1677729535 203.0.113.4 20369 typ srflx raddr 0.0.0.0 rport 0 generation 0',
 'a=ice-ufrag:example','a=ice-pwd:example','a=setup:actpass','a=mid:0','a=sctp-port:5000',''
].join('\r\n');
const offer=(i,seq)=>({to:ids[i],seq,call:uuid(),type:'offer',sdp:desc});
code=(await game(0,'create',{partyMode:'remote',directId:ids[0]})).code;
for(let i=1;i<12;i++)await game(i,'join',{char:i,directId:i===11?undefined:ids[i]});
assert.equal((await game(0)).direct.peers.length,10);
assert(!(await game(11)).direct);
await sync(11,{},409);
await sync(12,{},403);
await sync(0,{id:ids[1]},409);
for(const reserved of [keys[0],ids[0],tickets()[0]])assert(!(await register(11,reserved)).direct);
await register(11);
const initial=await game(0);
assert.equal(initial.direct.peers.length,11);
assert(!initial.link);
const good=offer(1,1);
for(const bad of [{...good,seq:0},{...good,to:ids[0]},{...good,type:'answer'},{...good,type:'retry',sdp:''},
 {...good,type:'ice'},{...good,type:'sound'},{...good,call:keys[2]},{...good,call:tickets()[1]}])
 await sync(0,{out:[bad]},400);
for(const sdp of [null,desc+desc,desc+'m=video 9 RTP/AVP 99\r\n',desc+'m=audio 9 RTP/AVP 99\r\n',
 desc.replace('typ host','typ invalid'),desc.replaceAll('a=candidate:','a=x:'),desc+'a=x:\x00\r\n',
 desc+'a=x:'+keys[2],desc+'a=x:'+tickets()[0],desc+'a=x:'+'A'.repeat(8200)])
 await sync(0,{out:[{...good,sdp}]},400);
await sync(0,{ack:-1},400);
await sync(0,{out:Array(13).fill(good)},400);
await sync(0,{out:[{...good,sdp:'a'.repeat(115000)}]},413);
// A 12-player room simultaneously opens all 66 pairs. Each envelope must
// reach only its intended recipient, regardless of duplicate HTTP requests.
const offers=ids.slice(0,12).map((id,i)=>ids.slice(i+1,12).map((_,j)=>offer(i+j+1,j+1)));
for(let i=0;i<12;i++)for(let retry=0;retry<2;retry++)await sync(i,{out:offers[i]});
const answers=[];
for(let i=0;i<12;i++){
 const {inbox}=await sync(i);
 assert.equal(inbox.length,i);
 answers.push(inbox.map(({from,call,type,sdp},j)=>{
  assert.equal(from,ids[j]);assert.equal(call,offers[j][i-j-1].call);
  assert.equal(type,'offer');assert.equal(sdp,desc);
  return {to:from,seq:12+j,type:'answer',call,sdp:desc.replace('actpass','active')}
 }));
 await sync(i,{ack:inbox.at(-1)?.mid})
}
for(let i=0;i<12;i++){
 await sync(i,{out:offers[i]});
 await sync(i,{out:answers[i]})
}
for(let i=0;i<12;i++){
 const {inbox}=await sync(i);
 assert.deepEqual(inbox.map(m=>m.from),ids.slice(i+1,12));
 assert(inbox.every(m=>m.type==='answer'));
 await sync(i,{ack:inbox.at(-1)?.mid});
 assert.deepEqual(await sync(i),{inbox:[]})
}
assert.equal((await game(0)).revision,initial.revision);
assert.equal(db.prepare("SELECT COUNT(*) AS n FROM party_voice_mail WHERE payload<>''").get().n,0);
// Direct and audio can use the same public IDs without delivering any offer to the wrong service.
for(const i of [0,1])await request('/voice',{key:keys[i],code,id:ids[i],op:'join'},200);
await request('/voice',{key:keys[0],code,id:ids[0],op:'sync',
 out:[{to:ids[1],seq:1,type:'offer',call:uuid(),data:'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n'}]},200);
assert.deepEqual((await sync(1)).inbox,[]);
await sync(0,{out:[offer(1,24)]});
const voice=await request('/voice',{key:keys[1],code,id:ids[1],op:'sync'},200);
assert.equal(voice.inbox.length,1);
assert.match(voice.inbox[0].data,/m=audio/);
assert.equal((await sync(1)).inbox.length,1);
// Restarting transport with the same public ID must not expose old addresses.
const old=tickets()[1];
await register(1,uuid());
await sync(1,{},409);
await register(1);
assert.notEqual(tickets()[1],old);
assert.deepEqual(await sync(1),{inbox:[]});
await sync(1,{out:[{seq:1,to:ids[0],type:'retry',call:good.call}]});
assert.equal((await sync(0)).inbox[0].type,'retry');
await game(1,'poll',{hidden:true});
assert(!(await game(0)).direct.peers.some(p=>p.id===ids[1]));
assert.deepEqual(await sync(0),{inbox:[]});
await sync(1,{},409);
await game(11,'leave');
await sync(11,{},403);
await sync(0,{out:[offer(11,25),offer(1,26),offer(2,27)]});
assert.equal((await sync(2)).inbox.length,1);
await game(1);
assert.deepEqual(await sync(1),{inbox:[]});
clock+=18001;
assert.deepEqual(await sync(2),{inbox:[]});
for(let i=0;i<2;i++)await sync(0,{out:Array.from({length:12},(_,j)=>offer(1,100+12*i+j))});
assert.equal((await sync(1)).inbox.length,8);
await sync(0,{out:[offer(2,200)]});
assert.equal((await sync(2)).inbox.length,1);
clock+=12000;
await sync(0,{},409);
await game(0);await game(2);
assert.deepEqual((await game(0)).direct.peers,[{seat:2,id:ids[2]}]);
await game(0,'partyMode',{partyMode:'couch'});
await sync(0,{},403);
await game(0,'partyMode',{partyMode:'remote'});
assert(!(await game(0)).direct);
const last=code;
code=(await game(12,'create',{partyMode:'remote',directId:ids[0]})).code;
await game(11,'join',{directId:ids[1]});
await game(13,'join',{directId:ids[2]});
assert.deepEqual(await sync(13,{id:ids[2]}),{inbox:[]});
await sync(13,{code:last,id:ids[2]},403);
// A returning spectator cannot negotiate until restored to the lineup.
// The other two seats keep their tickets when their local indices change.
await game(11,'poll',{hidden:true});
clock+=20001;
const intro=await game(12,'start',{game:40,intro:true});
assert.deepEqual(intro.direct.peers,[{seat:1,id:ids[2]}]);
assert((await game(11)).waitingSeat);
await sync(11,{id:ids[1]},403);
const launch=offer(2,clock*1000+1);
await sync(12,{id:ids[0],out:[launch]});
assert.equal((await sync(13,{id:ids[2]})).inbox[0].call,launch.call);
db.close();
console.log('Remote direct signaling passed all 66 pairs, data-only validation, privacy, retries, expiry, voice isolation and membership changes.');
