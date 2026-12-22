// The direct input preview is optional. Use synthetic clocks and paired
// data channels so no test ever needs a network, a TV or media permission.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {randomUUID} from 'node:crypto';
const source=readFileSync('public/party-link.js','utf8');
const flush=()=>new Promise(done=>setImmediate(done));
const sdp='v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n'+
 'a=candidate:1 1 UDP 10000 device.local 3012 typ host\r\n'+
 'a=candidate:2 1 UDP 10000 192.168.1.17 3013 typ host\r\n'+
 'a=candidate:3 1 UDP 10000 203.0.113.1 3014 typ host\r\n'+
 'a=candidate:4 1 UDP 10000 203.0.113.2 3015 typ srflx\r\n';
function channel(label){
 return {label,readyState:'connecting',bufferedAmount:0,sent:[],
  send(text){this.sent.push(text);this.remote?.onmessage?.({data:text})},
  open(){this.readyState='open';this.onopen?.()},
  close(){this.readyState='closed';this.onclose?.()}}
}
function device({missing=false,gather=true,local=sdp,reject=false,watch=false}={}){
 const peerConnections=[],sent=[],received=[],relayed=[],timers=new Map();
 let now=10000,serial=0;
 class Peer{
  constructor(config){this.config=config;peerConnections.push(this)}
  createDataChannel(label,options){this.options=options;return this.ch=channel(label)}
  async createOffer(){return {type:'offer',sdp:local}}
  async createAnswer(){return {type:'answer',sdp:local}}
  async setLocalDescription(value){
   this.localDescription=value;
   if(gather)this.onicecandidate({candidate:null})
  }
  async setRemoteDescription(value){
   this.remote=(this.remote||[]).concat(value)
  }
  close(){this.closed=true}
 }
 const env={crypto:{randomUUID},Date:{now:()=>now},TextEncoder,
  setTimeout(fn,delay){timers.set(++serial,{at:now+delay,fn});return serial},
  clearTimeout(id){timers.delete(id)}};
 if(!missing)env.RTCPeerConnection=Peer;
 runInNewContext(source,env);
 const link=env.PartyLink.create({
  async send(packet){sent.push(JSON.parse(JSON.stringify(packet)));if(reject)throw Error('gone')},
  receive(seat,payload){received.push([seat,JSON.parse(JSON.stringify(payload))])},
  receiveRelay:watch?(from,payload)=>relayed.push([from,JSON.parse(JSON.stringify(payload))]):undefined
 });
 return {...link,peerConnections,sent,received,relayed,timers,
  advance(ms){now+=ms;for(const t of timers.values())if(t.at<=now)t.fn()}}
}
const phoneId=randomUUID(),hubId=randomUUID();
const phone=(answer,code='ROOM')=>({code,me:1,link:{id:phoneId,hub:false,peers:[{id:hubId,seat:-1,answer}]}});
const hub=(offer,seat=1)=>({code:'ROOM',me:-1,link:{id:hubId,hub:true,peers:[{id:phoneId,seat,offer}]}});
const move={turn:3,seq:12,vector:[.5,1],skill:'jump'};
{
 const a=device(),b=device();
 assert.equal(a.push(move),false);
 b.update(hub());assert.equal(b.peerConnections.length,0);
 for(let i=0;i<4;i++)a.update(phone());
 await flush();
 assert.equal(a.peerConnections.length,1);
 assert.equal(a.sent.length,1);
 const [offer]=a.sent,pc=a.peerConnections[0];
 assert.equal(offer.to,hubId);assert.equal(offer.type,'offer');
 assert.equal(pc.config.iceServers.length,0);
 assert.equal(pc.options.ordered,false);assert.equal(pc.options.maxRetransmits,0);
 assert.match(offer.sdp,/device\.local/);assert.match(offer.sdp,/192\.168/);
 assert.doesNotMatch(offer.sdp,/203\.0\.113|srflx/);
 b.update(hub(offer));b.update(hub(offer));await flush();
 b.update(hub(offer));assert.equal(b.peerConnections.length,1);
 assert.equal(b.sent.length,1);
 const [answer]=b.sent,tv=b.peerConnections[0];
 assert.equal(answer.to,phoneId);assert.equal(answer.call,offer.call);assert.equal(answer.type,'answer');
 const ch=channel(pc.ch.label);
 tv.ondatachannel({channel:ch});pc.ch.remote=ch;
 a.update(phone({...answer,call:randomUUID()}));assert.ok(!pc.remote);
 a.update(phone(answer));a.update(phone(answer));await flush();
 assert.equal(pc.remote.length,1);assert.equal(pc.remote[0].type,'answer');
 ch.open();pc.ch.open();pc.ch.open();await flush();
 assert.deepEqual(a.sent[1],{type:'clear',to:hubId,call:offer.call,sdp:''});
 assert.equal(a.sent.length,2);
 // Once a phone clears its mailbox both sides keep the current channel.
 a.update(phone());b.update(hub());
 assert.equal(a.push(move),true);
 assert.equal(a.push({seat:8,taps:[[4,2,100]]}),true);
 assert.deepEqual(b.received,[[1,move],[1,{seat:8,taps:[[4,2,100]]}]]);
 assert.equal(b.push(move),false);
 pc.ch.bufferedAmount=10000;assert.equal(a.push(move),false);pc.ch.bufferedAmount=0;
 assert.equal(a.push({big:'🍋'.repeat(280)}),false);
 for(const data of ['null','"wrong"','bad','1','[]'.repeat(1024),new ArrayBuffer(6)])ch.onmessage({data});
 assert.equal(b.received.length,2);
 const old=ch.onmessage;
 b.update(hub(undefined,5));assert.ok(tv.closed);old({data:'{}'});assert.equal(b.received.length,2);
 pc.connectionState='disconnected';pc.onconnectionstatechange();
 assert.equal(a.push(move),false);
 pc.connectionState='connected';pc.onconnectionstatechange();
 assert.equal(a.push(move),true);
 pc.ch.close();a.update(phone());assert.ok(pc.closed);
 assert.equal(a.peerConnections.length,1);
 a.advance(1500);a.update(phone());await flush();
 assert.equal(a.peerConnections.length,2);
 assert.notEqual(a.sent.at(-1).call,offer.call);
 b.update(hub(a.sent.at(-1),5));await flush();
 assert.equal(b.peerConnections.length,2);
 a.close();b.update(null);assert.ok(b.peerConnections.at(-1).closed);
 assert.equal(a.push(move),false)
}
{
 const a=device({gather:false});
 a.update(phone());await flush();
 const pc=a.peerConnections[0],late=pc.onicecandidate;
 assert.equal(a.sent.length,0);
 a.update(phone(null,'NEXT'));await flush();
 assert.ok(pc.closed);late({candidate:null});await flush();
 assert.equal(a.sent.length,0);
 a.advance(2000);await flush();assert.equal(a.sent.length,1);
 assert.equal(a.timers.size,0);
 a.advance(11000);a.update(phone(null,'NEXT'));
 assert.ok(a.peerConnections[1].closed);
 a.advance(2000);a.update(phone(null,'NEXT'));a.close();await flush();
 assert.equal(a.sent.length,1);assert.equal(a.timers.size,0)
}
{
 for(const local of [sdp+'m=audio 9 RTP/AVP 0\r\n',sdp+'a=x:'+('a'.repeat(6200))+'\r\n',
  'v=0\r\nm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n']){
  const a=device({local}),b=device();
  a.update(phone());b.update(hub({call:randomUUID(),sdp:local}));await flush();
  assert.ok(a.peerConnections[0].closed);assert.equal(a.sent.length,0);
  assert.equal(b.peerConnections.length,0);assert.equal(a.push(move),false)
 }
 const a=device({missing:true});a.update(phone());a.update(null);
 assert.equal(a.push(move),false);
 const b=device({reject:true});b.update(phone());await flush();
 assert.ok(b.peerConnections[0].closed);b.update(phone());
 assert.equal(b.sent.length,1)
}
// A playing host can repeat a preview on the same unordered channel.
// No extra negotiation, no echoes, and no messages for a hidden board.
{
 const a=device({watch:true}),b=device({watch:true});
 const controller=()=>({...phone(),link:{...phone().link,peers:[{id:hubId,seat:0}]}});
 const host=offer=>({...hub(offer),me:0});
 a.update(controller(),true);await flush();
 b.update(host(a.sent[0]));await flush();
 const ch=a.peerConnections[0].ch,screen=channel(ch.label);
 b.peerConnections[0].ondatachannel({channel:screen});
 ch.remote=screen;screen.remote=ch;screen.open();ch.open();
 a.update(controller(),true);
 assert.deepEqual(b.received,[]);
 b.relay([[0,move]]);assert.deepEqual(a.relayed,[[0,move]]);
 b.relay([[1,move]]);assert.equal(a.relayed.length,1);
 screen.bufferedAmount=5000;b.relay([[0,move]]);assert.equal(a.relayed.length,1);
 screen.bufferedAmount=0;
 a.update(controller(),false);
 b.relay([[0,move]]);assert.equal(a.relayed.length,1);
 a.update(controller(),true);
 a.push(move);assert.deepEqual(b.received,[[1,move]]);
 b.relay([[0,move]]);assert.equal(a.relayed.length,2);
 b.advance(3700);b.relay([[0,move]]);assert.equal(a.relayed.length,2);
 a.advance(3700);a.update(controller(),true);b.relay([[0,move]]);
 assert.equal(a.relayed.length,3);assert.equal(a.peerConnections.length,1);
 assert.equal(b.peerConnections.length,1);
 a.close();b.close()
}
console.log('Direct controller links passed data-only ICE, seat handoff, subscribed relays, stale-signal rejection, pressure drops, reconnection and fallback.');
