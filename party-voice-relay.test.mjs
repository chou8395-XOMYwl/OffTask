import assert from 'node:assert/strict';
import './public/party-voice-relay.js';
// Use the real browser cryptography with a controlled audio input. Each
// recipient must be able to decrypt only the packet that was sent to it.
globalThis.PartyVoiceAudio={create({context:c,send}){
 c.send=send;
 return {start:async()=>!c.disabled,stop:()=>{c.stopped=true},silence:peer=>{c.silent=peer},
  play(peer,bytes){c.got.set(peer,bytes);return true}}
}};
function person(disabled=false){
 const id=crypto.randomUUID(),context={got:new Map(),disabled},out=[];
 const relay=PartyVoiceRelay.create({id,context,stream:{},signal:(to,type,data)=>out.push({to,type,data})});
 relay.mute(false);
 return {id,context,out,relay}
}
const a=person(),b=person(),c=person(),bad=person(true);
await assert.rejects(bad.relay.request(a.id));
assert.equal(bad.out.length,0);
for(const contact of [b,c]){
 await a.relay.request(contact.id);
 const offer=a.out.shift();
 assert.equal(offer.type,'relayKey');
 assert.equal(atob(offer.data).length,65);
 assert.ok(await contact.relay.accept(a.id,offer.data));
 assert.ok(await a.relay.accept(contact.id,contact.out.shift().data));
 assert.equal(await contact.relay.accept(a.id,offer.data),false)
}
const pcm=crypto.getRandomValues(new Uint8Array(1284));
const flush=async n=>{
 const deadline=Date.now()+2000;
 while(a.out.length<n&&Date.now()<deadline)await new Promise(resolve=>setTimeout(resolve,1));
 assert.equal(a.out.length,n)
};
a.context.send(pcm);
await flush(2);
const toB=a.out.find(m=>m.to===b.id),toC=a.out.find(m=>m.to===c.id);
assert.equal(toB.type,'sound');
assert.notEqual(toB.data.packet,toC.data.packet);
assert.ok(!toB.data.packet.includes(Buffer.from(pcm).toString('base64')));
await assert.rejects(c.relay.play(a.id,toB.data));
await assert.rejects(b.relay.play(a.id,{...toB.data,n:2}));
assert.ok(await b.relay.play(a.id,toB.data));
assert.deepEqual(pcm,b.context.got.get(a.id));
assert.equal(await b.relay.play(a.id,toB.data),false);
c.relay.silence(a.id,true);
assert.equal(await c.relay.play(a.id,toC.data),false);
c.relay.silence(a.id,false);
assert.ok(await c.relay.play(a.id,toC.data));
a.out.length=0;
a.context.send(pcm);a.relay.mute(true);a.context.send(pcm);
a.relay.mute(false);a.relay.drop(c.id);a.context.send(pcm);
await flush(1);assert.equal(a.out[0].to,b.id);assert.equal(a.out[0].data.n,3);
for(const p of [a,b,c]){p.relay.stop();assert(p.context.stopped)}
console.log('Relay passed private delivery, replay rejection, unavailable audio, mute, silence and cleanup.');
