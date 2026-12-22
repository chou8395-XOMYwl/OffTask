import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {partyApi} from './worker/party-api.mjs';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind(...p){return {first:async()=>q.get(...p),run:async()=>q.run(...p)}}}
}}};
const keys=Array.from({length:28},()=>crypto.randomUUID());
const id=()=>crypto.randomUUID();
let code,clock=100000;
Date.now=()=>clock;
const saved=()=>JSON.parse(db.prepare('SELECT state FROM party_rooms WHERE code=?').get(code).state);
async function request(i,action='poll',params={},expect=200){
 const body=JSON.stringify({action,code,key:keys[i],...params});
 const resp=await partyApi(new Request('https://example.org/api/party',{method:'POST',body}),env);
 const data=await resp.json();
 assert.equal(resp.status,expect,action+' '+i+' '+data.error);
 const {link,...rest}=data;
 const message=JSON.stringify(data);
 assert(!keys.some(k=>message.includes(k)));
 assert(!/(linkMail|linkCall|linkId|candidate:|ice-ufrag|sctp-port)/.test(JSON.stringify(rest)));
 if(action==='link'&&expect===200)assert.deepEqual(data,{ok:true});
 return data
}
const create=async(i,params)=>{const r=await request(i,'create',params);code=r.code;return r};
const sdp=token=>[
 'v=0','o=- 501 2 IN IP4 127.0.0.1','s=-','t=0 0','a=group:BUNDLE 0',
 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel','c=IN IP4 0.0.0.0',
 'a=ice-options:trickle','a=ice-ufrag:'+token,'a=mid:0','a=sctp-port:5000',
 'a=candidate:1160911698 1 udp 2113937151 64a87d5c.local 42145 typ host generation 0',
 'a=end-of-candidates',''
].join('\r\n');
const signal=(i,to,call,type='offer',str=sdp('session'),status=200)=>
 request(i,'link',{to,call,type,sdp:type==='clear'?undefined:str},status);
const hub=(r,id,seats)=>{assert(r.link.hub);assert.equal(r.link.id,id);assert.deepEqual(r.link.peers.map(p=>p.seat),seats)};
const phone=(r,id,target,seat)=>{assert.equal(r.link.hub,false);assert.equal(r.link.id,id);assert.equal(r.link.peers.length,1);
 assert.equal(r.link.peers[0].id,target);assert.equal(r.link.peers[0].seat,seat)};
// TV uplink for all 12 phones. Simultaneous offers, drives, answers and
// clears survive retries of the revision-checked write.
{
 const tv=(await create(12,{tv:true})).link;
 assert(tv.hub&&!tv.peers.length);
 const seats=Array.from({length:12},(_,i)=>i);
 const ids=[];
 for(const i of seats){
  const r=await request(i,'join',{char:i});
  ids.push(r.link.id);phone(r,ids[i],tv.id,-1)
 }
 assert.equal(new Set([...ids,tv.id]).size,13);
 const calls=ids.map(id);
 const begin=await request(12);
 const world=begin.world;
 await Promise.all(seats.map(i=>signal(i,tv.id,calls[i],'offer',sdp('offer'+i))));
 const screen=await request(12);
 assert.deepEqual(screen.world,world);
 hub(screen,tv.id,seats);
 for(const i of seats){
  const peer=screen.link.peers[i];
  assert.deepEqual(peer,{id:ids[i],seat:i,offer:{call:calls[i],sdp:sdp('offer'+i)}});
  assert.deepEqual((await request(i)).link.peers,[{seat:-1,id:tv.id}])
 }
 // Server simulation data and public calls cannot leak pending offers.
 assert(!JSON.stringify(PartyCore.snapshot(saved(),-1,false,clock)).includes('candidate:'));
 assert(!('link' in await request(24,'seats')));
 await request(24,'poll',{},403);
 await signal(24,tv.id,id(),'offer',sdp('alien'),403);
 await signal(0,ids[1],calls[0],'offer',sdp('wrong'),409);
 await signal(12,ids[1],calls[0],'answer',sdp('wrong'),409);
 await signal(0,tv.id,calls[0],'answer',sdp('wrong'),409);
 await Promise.all(seats.flatMap(i=>[
  signal(12,ids[i],calls[i],'answer',sdp('answer'+i)),
  request(i,'drive',{phase:'lobby',turn:screen.turn,vector:[1,0],seq:1})
 ]));
 const done=await request(12);
 for(const i of seats){
  assert.deepEqual(done.link.peers[i],{id:ids[i],seat:i});
  assert.equal(done.world.b[i].seq,1);
  assert.deepEqual((await request(i)).link.peers,[{id:tv.id,seat:-1,answer:{call:calls[i],sdp:sdp('answer'+i)}}])
 }
 await signal(12,ids[0],calls[0],'answer',sdp('answer0'));
 await signal(0,tv.id,calls[0],'offer',sdp('offer0'));
 assert.equal((await request(0)).link.peers[0].answer.sdp,sdp('answer0'));
 await Promise.all(seats.map(i=>signal(i,tv.id,calls[i],'clear')));
 assert(!JSON.stringify(saved()).includes('candidate:'));
 await signal(12,ids[0],calls[0],'answer',sdp('late'),409);
 await signal(0,tv.id,calls[0],'offer',sdp('late'),409)
}
// Reading a moving room on every TV must not create writes that block
// controllers. The same fixed tick is seen before and after a checkpoint.
{
 const before=await request(12);
 clock+=100;
 const frames=await Promise.all(Array.from({length:13},(_,i)=>request(i)));
 for(const view of frames){
  assert.equal(view.revision,before.revision);
  assert.ok(view.world.b[0].x>before.world.b[0].x);
  assert.deepEqual(view.world,frames[0].world)
 }
 assert.equal(saved().world.at,before.world.at);
 const stop=await request(0,'drive',{phase:'lobby',turn:before.turn,vector:[0,0],seq:3});
 assert.equal(stop.world.b[0].x,frames[0].world.b[0].x);
 const punch={phase:'lobby',turn:before.turn,vector:[1,0],skill:'punch',seq:2};
 await request(0,'drive',punch);
 const retry=await request(0,'drive',punch);
 assert.equal(retry.world.b[0].mx,0);
 assert.equal(retry.world.fx.filter(e=>e.by===0&&e.kind==='punch').length,1);
 clock+=150;
 const next=await request(12);
 assert.equal(saved().world.at,next.world.at);
 assert.equal(next.world.b[0].x,stop.world.b[0].x)
}
// No TV. The host receives controller hints. Replacing a negotiation on
// reload must not deliver expired answers or a stale clear to the new one.
{
 const host=(await create(0,{})).link.id;
 const guest=(await request(1,'join')).link.id;
 const guest2=(await request(2,'join')).link.id;
 hub(await request(0),host,[1,2]);phone(await request(1),guest,host,0);
 const before=id(),after=id();
 await signal(1,host,before);
 await signal(1,host,after);
 await signal(1,host,before,'offer',undefined,409);
 await signal(1,host,before,'clear',undefined,409);
 await signal(0,guest,before,'answer',undefined,409);
 assert.equal((await request(0)).link.peers[0].offer.call,after);
 clock+=15001;
 assert(!('offer' in (await request(0)).link.peers[0]));
 assert(!saved().linkMail);
 await signal(0,guest,after,'answer',undefined,409);
 const next=id();
 await signal(2,host,next);
 await request(0,'leave');
 hub(await request(1),guest,[1]);phone(await request(2),guest2,guest,0);
 assert(!saved().linkMail);
 await signal(2,host,id(),'offer',undefined,409);
 const {pin}=await request(1,'screenPin');
 const tv=(await request(12,'connectScreen',{pin})).link.id;
 phone(await request(1),guest,tv,-1);
 await signal(2,tv,id());
 clock+=8600;
 hub(await request(1),guest,[1]);assert(!saved().linkMail);
 const fresh=await request(12);assert.notEqual(fresh.link.id,tv);
 hub(fresh,fresh.link.id,[0,1]);phone(await request(2),guest2,fresh.link.id,-1)
}
// Hybrid routes are private to the selected TV. Switching to phone-only
// or Remote entirely removes the pairing and any saved descriptions.
{
 const a=(await create(12,{partyMode:'hybrid',tv:true})).link.id;
 const host=await request(0,'join');
 assert(!host.link);
 const {pin}=await request(0,'screenPin');
 const b=(await request(13,'connectScreen',{pin})).link.id;
 const guest=(await request(1,'join',{screenId:1})).link.id;
 const stranger=(await request(2,'join',{screenId:2})).link.id;
 hub(await request(12),a,[1]);hub(await request(13),b,[2]);phone(await request(2),stranger,b,-1);
 const first=id();
 await signal(1,a,first);
 await signal(13,guest,first,'answer',undefined,409);
 await signal(1,b,id(),'offer',undefined,409);
 assert(!('offer' in (await request(13)).link.peers[0]));
 phone(await request(1,'viewScreen',{screenId:2}),guest,b,-1);
 assert(!saved().linkMail);
 await signal(12,guest,first,'answer',undefined,409);
 const next=id();
 await signal(1,b,next);
 await signal(13,guest,next,'answer');
 assert(!('answer' in (await request(2)).link.peers[0]));
 assert(!(await request(1,'viewScreen',{screenId:0})).link);
 assert(!saved().linkMail);
 await signal(2,b,id());
 assert(!(await request(0,'partyMode',{partyMode:'remote'})).link);
 assert(!saved().linkMail);
 assert(!(await request(2)).link);
 await signal(2,b,id(),'offer',undefined,409)
}
// Keep the original game payload limit, and allow only one locally
// gathered application track with no additional media or relay routes.
{
 const host=(await create(0,{})).link.id;
 await request(1,'join');
 const good=sdp('A');
 for(const bad of [good+'m=audio 9 UDP/TLS/RTP/SAVPF 111\r\n',good+'m=video 9 RTP 22\r\n',good+good,
   good.replace('typ host','typ srflx'),good.replace('typ host','typ relay'),good.replace('a=candidate','a=other'),
   good.replace('64a87d5c.local','203.0.113.1'),good.replace('0.0.0.0','203.0.113.1'),
   good+'a=ice-ufrag:'+keys[1]+'\r\n',good+'a=x:'+keys[0]+'\r\n',good+'x'.repeat(6144),null,123]){
  await signal(1,host,id(),'offer',bad,400)
 }
 await signal(1,host,'invalid','offer',good,400);
 await signal(1,host,id(),'ice',good,400);
 await request(1,'drive',{value:'a'.repeat(2600)},413);
 await signal(1,host,id(),'offer',good+'x'.repeat(8200),413);
 await signal(1,host,id(),'offer',good+'a=x:'+('A'.repeat(3000))+'\r\n');
 assert((await request(0)).link.peers[0].offer)
}
console.log('Controller link API passed 12 concurrent pairings, input races, private routes, host and TV changes, replay protection, expiry and data-only validation.');
