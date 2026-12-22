import {api} from './worker/server.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const db=new DatabaseSync(':memory:');
for(const name of ['0010_party','0011_party_voice'])db.exec(readFileSync('drizzle/'+name+'.sql','utf8'));
const env={DB:{prepare(q){
 const query=db.prepare(q);
 return {bind(...v){return {all:async()=>({results:query.all(...v)}),first:async()=>query.get(...v),run:async()=>query.run(...v)}}}
},async batch(statements){
 db.exec('BEGIN');
 try{for(const cmd of statements)await cmd.run();db.exec('COMMIT')}
 catch(error){db.exec('ROLLBACK');throw error}
}}};
let clock=Date.now();Date.now=()=>clock;
const keys=Array.from({length:16},()=>crypto.randomUUID()),ids=keys.map(()=>crypto.randomUUID());
let code;
async function request(path,d,status){
 const res=await api(new Request('https://example.com/api/party'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(d)}),env);
 const body=await res.json();assert.equal(res.status,status,body.error);
 if(path)for(const k of keys)assert(!JSON.stringify(body).includes(k),'voice leaked seat key');
 return body
}
const game=(i,action,params={},status=200)=>request('',{key:keys[i],code,action,...params},status);
const voice=(i,op,extras={},status=200)=>request('/voice',{key:keys[i],id:ids[i],code,op,muted:false,ack:0,out:[],...extras},status);
code=(await game(0,'create',{tv:true,partyMode:'hybrid'})).code;
for(let i=1;i<=12;i++)await game(i,'join',{name:'Guest '+i,char:i-1});
await voice(0,'join',{},403);
await voice(15,'join',{},403);
await voice(1,'sync',{},409);
const base=(await game(1,'poll')).revision;
for(let i=1;i<=12;i++){
 const r=await voice(i,'join');
 assert.equal(r.peers.length,i-1);assert(!r.iceServers)
}
const snap=await game(0,'poll');
assert.equal(base,snap.revision);
assert(!ids.some(id=>JSON.stringify(snap).includes(id)));
await voice(2,'join',{id:ids[1]},409);
await voice(2,'sync',{id:ids[1]},409);
const sdp='v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n';
const offer={to:ids[2],type:'offer',seq:1,data:sdp,call:crypto.randomUUID()};
const ice={...offer,type:'ice',seq:2,data:{candidate:'candidate:123 1 udp 212222 192.0.2.1 2356 typ host',sdpMid:'0',sdpMLineIndex:0}};
for(const bad of [{...offer,data:sdp+'m=video 9 RTP 22\r\n'},{...offer,data:'a'.repeat(18000)},{...ice,data:{candidate:'oops'}},{...ice,type:'mic'},{...ice,to:ids[1]}]){
 await voice(1,'sync',{out:[bad]},400)
}
for(let n=0;n<2;n++)await voice(1,'sync',{out:[offer,ice],muted:true});
assert.equal((await voice(3,'sync')).inbox.length,0);
const incoming=await voice(2,'sync');
assert.equal(incoming.peers.find(p=>p.id===ids[1]).muted,true);
assert.deepEqual(incoming.inbox.map(m=>m.type),['offer','ice']);
assert(incoming.inbox.every(m=>m.from===ids[1]));
const ack=incoming.inbox[1].mid;
assert.equal((await voice(2,'sync',{ack,out:[{...offer,to:ids[1],type:'answer'}]})).inbox.length,0);
assert.equal((await voice(1,'sync')).inbox[0].type,'answer');
// The encrypted fallback has a shorter delivery window than setup.
const route={to:ids[3],type:'relayKey',seq:3,call:ids[1],data:btoa('a'.repeat(65))};
const audio={...route,seq:4,type:'sound',data:{packet:btoa('z'.repeat(1312)),n:1}};
await voice(1,'sync',{out:[route,audio]});
const waiting=await voice(3,'sync');
assert.deepEqual(waiting.inbox.map(m=>m.type),['relayKey','sound']);
assert.equal((await voice(5,'sync')).inbox.length,0);
assert(!JSON.stringify(await game(0,'poll')).includes(audio.data.packet));
clock+=1650;
assert.deepEqual((await voice(3,'sync')).inbox.map(m=>m.type),['relayKey']);
await voice(1,'sync',{muted:true,out:[{...audio,seq:5}]});
assert.deepEqual((await voice(3,'sync')).inbox.map(m=>m.type),['relayKey']);
assert.equal(base,snap.revision);
await voice(1,'leave');assert.equal((await voice(2,'sync')).peers.length,10);
await voice(1,'sync',{},409);
assert.equal(db.prepare('SELECT count(*) n FROM party_voice_mail').get().n,0);
env.PARTY_TURN_URLS='turns:relay.invalid:5349';env.PARTY_TURN_SECRET='server-credential';
const turn=await voice(1,'join');
assert(turn.iceServers[1].credential);assert(!JSON.stringify(turn).includes(env.PARTY_TURN_SECRET));
await game(1,'start',{game:40,intro:true});
await voice(1,'sync',{out:[offer]});
const replaced=ids[2];ids[2]=crypto.randomUUID();
await voice(2,'join');
assert.equal((await voice(2,'sync')).inbox.length,0);
await voice(2,'sync',{id:replaced},409);
await game(4,'leave');await voice(4,'sync',{},403);
assert(!(await voice(1,'sync')).peers.some(p=>p.id===ids[4]));
clock+=25001;
await voice(1,'sync',{},409);
assert.equal((await voice(2,'join')).peers.length,0);
assert.equal(db.prepare('SELECT count(*) n FROM party_voice_mail').get().n,0);
console.log('Voice session isolation, 12 seats, TURN, membership, leases, consent, mute, delivery and cleanup passed.');
