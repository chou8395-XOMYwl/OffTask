import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=readFileSync('public/party-voice-mesh.js','utf8');

// Deterministic browser transport doubles expose the real peer negotiation,
// track lifetimes and UI state without requesting anyone's microphone.
const flush=()=>new Promise(resolve=>setImmediate(resolve));
function room(){
 let now=10000,serial=0,mid=0;
 const timers=new Map(),members=new Map(),messages=[],sent=[],batches=[],acks=new Map();
 const schedule=(f,delay,interval=0)=>{timers.set(++serial,{f,at:now+delay,interval});return serial};
 async function advance(ms){
  const end=now+ms;
  while(true){
   const [id,t]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0]||[];
   if(!t||t.at>end)break;
   now=t.at;
   if(t.interval)t.at+=t.interval;else timers.delete(id);
   await t.f();await flush()
  }
  now=end
 }
 function device(name,opts={}){
  const listeners={},pcs=[],sounds=new Set(),changes=[];
  const track={readyState:'live',enabled:true,stop(){this.readyState='ended'}};
  let asked=0;
  class Stream{
   constructor(tracks){this.tracks=tracks}
   getTracks(){return this.tracks}
   getAudioTracks(){return this.tracks}
  }
  const stream=new Stream([track]);
  class RTC{
   constructor(config){this.config=config;this.connectionState='new';pcs.push(this)}
   addTrack(source,s){this.source=source;assert.equal(s,stream)}
   async createOffer(){return {type:'offer',sdp:'v=0\r\nm=audio 9 UDP/TLS/RTP/SAVPF 111\r\n'}}
   async createAnswer(){assert.equal(this.remoteDescription.type,'offer');return {...await this.createOffer(),type:'answer'}}
   async setLocalDescription(d){
    this.localDescription=d;
    for(let i=0;i<(opts.candidates||1);i++)this.onicecandidate({candidate:{candidate:'candidate:local 1 UDP 1 fake.local '+(2020+i)+' typ host'}});
    this.onicecandidate({candidate:null});
    if(d.type==='answer')this.connect()
   }
   async setRemoteDescription(d){
    assert(!this.remoteDescription);
    this.remoteDescription=d;this.ontrack({track:{kind:'audio'}});
    if(d.type==='answer')this.connect()
   }
   async addIceCandidate(c){assert(this.remoteDescription);this.candidate=c;this.ices=(this.ices||0)+1}
   connect(){this.connectionState=opts.refuse?'failed':'connected';this.onconnectionstatechange()}
   close(){this.connectionState='closed'}
  }
  const events={addEventListener:(evt,f)=>listeners[evt]=f,removeEventListener:evt=>delete listeners[evt]};
  const doc={...events,hidden:false,body:{appendChild:a=>sounds.add(a)},createElement(tag){
   assert.equal(tag,'audio');
   return {paused:true,setAttribute(){},
    async play(){if(opts.block)throw new Error('autoplay');this.paused=false;this.onplaying?.()},
    pause(){this.paused=true;this.onpause?.()},remove(){sounds.delete(this)}}
  }};
  class Audio{
   constructor(){opts.ctx=this}
   state='running';
   async resume(){if(opts.noResume)throw Error('interrupted');this.state='running'}
   async close(){this.state='closed'}
   createAnalyser(){return {getByteTimeDomainData:buffer=>buffer.fill(opts.speaking?150:128),disconnect(){}}}
   createMediaStreamSource(){return {connect(){},disconnect(){}}}
  }
  const env={window:{...events,AudioContext:Audio},document:doc,crypto,MediaStream:Stream,RTCPeerConnection:RTC,
   navigator:{mediaDevices:{async getUserMedia(args){
    asked++;assert.equal(args.video,false);assert(args.audio.echoCancellation);
    if(opts.pending)await opts.pending;
    if(opts.denied)throw {name:'NotAllowedError'};
    return stream
   }}},Date:{now:()=>now},setTimeout:schedule,setInterval:(f,ms)=>schedule(f,ms,ms),
   clearTimeout:t=>timers.delete(t),clearInterval:t=>timers.delete(t)};
  if(opts.relay){
   delete env.RTCPeerConnection;
   env.PartyVoiceRelay={create({signal}){
    const requested=new Set();
    const request=async id=>{if(!requested.has(id)){requested.add(id);signal(id,'relayKey','key')}};
    return {request,async accept(id){await request(id);return true},mute(){},drop(){},stop(){},
     silence(id,quiet){opts.silent=quiet},async play(){return !opts.silent}}
   }}
  }
  runInNewContext(src,env);
  const exchange=async({op,id,out,ack,muted})=>{
   if(op==='leave'){members.delete(id);return}
   if(opts.error)throw {status:opts.error};
   if(op==='join')members.set(id,{id,name,char:members.size,muted});
   const self=members.get(id);assert(self);self.muted=muted;
   batches.push(out.length);
   if(ack){
    assert.ok(ack>=(acks.get(id)||0));acks.set(id,ack);
    for(let j=messages.length-1;j>=0;j--)if(messages[j].to===id&&messages[j].mid<=ack)messages.splice(j,1)
   }
   opts.lastAck=ack;
   for(const m of out){
    const packet={...m,from:id,mid:++mid};
    sent.push(packet);
    if(!messages.some(x=>x.from===id&&x.seq===m.seq))messages.push(packet)
   }
   if(opts.retryOnce&&out.length){opts.retryOnce=false;throw {status:503}}
   return {peers:[...members.values()].filter(p=>p.id!==id),inbox:messages.filter(m=>m.to===id&&m.mid>ack).slice(0,32),iceServers:opts.ice}
  };
  const m=env.PartyVoiceMesh.create({exchange,change:v=>changes.push(v)});
  return {m,pcs,sounds,opts,doc,changes,listeners,stream,track,get asked(){return asked}}
 }
 return {device,advance,members,timers,messages,sent,batches}
}
for(const n of [2,4,12]){
 const r=room();
 const candidates=n===12?9:1;
 const phones=Array.from({length:n},(_,j)=>r.device('Guest '+j,{candidates,block:j===0,speaking:j===1,ice:[{urls:'stun:example.org:3478'}]}));
 for(const d of phones){
  assert.equal(d.asked,0);assert.equal(d.m.state().status,'off');
  await d.m.join();await d.m.join();
  assert.equal(d.asked,1);assert.equal(d.m.state().status,'live')
 }
 await r.advance(6500);
 for(const d of phones){
  assert.equal(d.opts.lastAck,0);
  assert.equal(d.pcs.length,n-1);assert.equal(d.sounds.size,n-1);
  assert.equal(d.m.state().peers.length,n-1);
  for(const p of d.m.state().peers)assert(p.connected&&!p.failed);
  for(const pc of d.pcs){
   assert.equal(pc.source,d.track);assert(pc.candidate);assert.equal(pc.candidate.sdpMLineIndex,0);assert.equal(pc.ices,candidates);
   assert.equal(pc.config.iceServers[0].urls,'stun:example.org:3478')
  }
 }
 assert(Math.max(...r.batches)<=24);
 if(n===12)assert.equal(Math.max(...r.batches),24);
 const queues=new Map();
 for(const m of r.sent){
  assert(m.seq>(queues.get(m.from)||0));queues.set(m.from,m.seq)
 }
 assert.equal(r.messages.length,0);
 assert.equal(r.sent.filter(m=>m.type==='offer').length,n*(n-1)/2);
 for(const m of r.sent)if(m.type==='offer')assert(m.from<m.to);
 const [a,b]=phones;
 assert(a.m.state().blocked);a.opts.block=false;a.m.resume();await flush();assert(!a.m.state().blocked);
 assert(b.m.state().speaking);
 a.m.silence(b.m.state().id,true);
 assert.equal([...a.sounds].filter(el=>el.muted).length,1);
 a.m.silence(b.m.state().id,false);
 assert([...a.sounds].every(el=>!el.muted));
 b.m.mute(true);assert(!b.track.enabled);
 await r.advance(1800);assert(a.m.state().peers.find(p=>p.id===b.m.state().id).muted);
 b.m.mute(false);assert(b.track.enabled);
 b.doc.hidden=true;b.listeners.visibilitychange();assert(!b.track.enabled);
 b.doc.hidden=false;b.listeners.visibilitychange();assert(b.m.state().muted);
 b.m.mute(false);assert(b.track.enabled);
 b.listeners.pagehide();await r.advance(1600);
 assert.equal(b.track.readyState,'ended');assert.equal(b.sounds.size,0);
 assert.equal(a.m.state().peers.length,n-2);assert.equal(a.sounds.size,n-2);
 for(const d of phones){
  d.m.leave();assert.equal(d.track.readyState,'ended');assert.equal(d.sounds.size,0);
  assert(d.pcs.every(pc=>pc.connectionState==='closed'));assert.deepEqual(d.listeners,{})
 }
 assert.equal(r.members.size,0);assert.equal(r.timers.size,0)
}
{
 const r=room(),d=r.device('A',{denied:true});
 await d.m.join();assert.equal(d.m.state().status,'error');assert.match(d.m.state().error,/Allow microphone/);
 assert.equal(r.members.size,0);assert.equal(r.timers.size,0);
 const pending=Promise.withResolvers(),cancelled=r.device('B',{pending:pending.promise});
 const joining=cancelled.m.join();cancelled.m.leave();pending.resolve();await joining;
 assert.equal(cancelled.track.readyState,'ended');assert.equal(r.members.size,0);
 const hidden=r.device('C');hidden.doc.hidden=true;await hidden.m.join();
 assert(!hidden.track.enabled);hidden.track.onended();
 assert.equal(hidden.m.state().status,'error');assert.equal(r.members.size,0)
}
{
 const r=room(),a=r.device('A',{retryOnce:true}),b=r.device('B');
 await a.m.join();await b.m.join();await r.advance(6000);
 assert(a.m.state().peers[0].connected);
 assert(r.sent.some((m,i)=>r.sent.slice(0,i).some(q=>q.from===m.from&&q.seq===m.seq)),'A lost response must retry the same sequence');
 const answerer=a.pcs[0].remoteDescription.type==='offer'?a:b;
 answerer.pcs[0].connectionState='failed';answerer.pcs[0].onconnectionstatechange();
 assert(answerer.m.state().peers[0].failed);
 await r.advance(6000);
 assert.equal(a.pcs.length,2);assert.equal(b.pcs.length,2);
 assert(a.m.state().peers[0].connected&&b.m.state().peers[0].connected);
 b.opts.error=409;await r.advance(1600);
 assert.equal(b.m.state().status,'error');assert.equal(b.track.readyState,'ended');
 a.opts.error=503;await r.advance(1600);assert.equal(a.m.state().status,'reconnecting');
 await r.advance(21000);assert.equal(a.track.readyState,'ended');assert.equal(r.timers.size,0)
}
{
 // Restrictive networks cannot trigger an endless storm of offers. A
 // manual retry from the answerer still works after switching networks.
 const r=room(),a=r.device('A',{refuse:true}),b=r.device('B',{refuse:true});
 await a.m.join();await b.m.join();await r.advance(90000);
 for(const d of [a,b]){
  assert.equal(d.pcs.length,4);assert(d.m.state().peers[0].failed);
  d.opts.refuse=false
 }
 const answerer=a.pcs[0].remoteDescription?.type==='offer'?a:b;
 answerer.m.resume();await r.advance(8500);
 assert(a.m.state().peers[0].connected&&b.m.state().peers[0].connected);
 a.m.leave();b.m.leave()
}
{
 const r=room(),a=r.device('A',{speaking:true}),b=r.device('B');
 await a.m.join();await b.m.join();await r.advance(6000);
 const audio=[...a.sounds][0];
 assert(!audio.paused&&a.m.state().speaking);
 // System mute must reach the roster even when the browser misses an event.
 a.track.muted=true;await r.advance(1800);
 assert(!a.track.enabled&&a.m.state().interrupted&&a.m.state().muted);
 assert(!a.m.state().speaking&&b.m.state().peers[0].muted);
 a.m.mute(false);assert(!a.track.enabled);
 a.track.muted=false;a.track.onunmute();
 assert(!a.m.state().interrupted&&!a.track.enabled);
 a.m.mute(false);assert(a.track.enabled);
 a.track.muted=true;a.track.onmute();assert(a.m.state().interrupted&&!a.track.enabled);
 a.track.muted=false;a.track.onunmute();a.m.mute(false);
 a.doc.hidden=true;a.listeners.visibilitychange();audio.pause();
 a.m.mute(false);assert(!a.track.enabled&&audio.paused);
 a.doc.hidden=false;a.listeners.visibilitychange();await flush();
 assert(!audio.paused&&!a.track.enabled&&!a.m.state().blocked);
 audio.pause();assert(a.m.state().blocked);
 a.opts.block=true;a.m.resume();await flush();
 assert(a.m.state().blocked&&!a.track.enabled);
 a.opts.block=false;a.m.mute(false);await flush();
 assert(!a.m.state().blocked&&!audio.paused&&a.track.enabled);
 a.m.leave();b.m.leave();
 assert(!a.track.onmute&&!a.track.onunmute&&!audio.onpause&&!a.opts.ctx.onstatechange)
}
{
 const r=room(),a=r.device('A',{relay:true}),b=r.device('B',{relay:true});
 await a.m.join();await b.m.join();await r.advance(6000);
 assert(a.m.state().peers[0].relayed);
 const context=a.opts.ctx;
 a.doc.hidden=true;a.listeners.visibilitychange();
 context.state='interrupted';context.onstatechange();a.opts.noResume=true;
 a.doc.hidden=false;a.listeners.visibilitychange();await flush();
 assert(a.m.state().blocked&&a.opts.silent&&!a.track.enabled);
 a.opts.noResume=false;a.m.resume();await flush();
 assert(!a.m.state().blocked&&!a.opts.silent&&!a.track.enabled);
 context.state='suspended';await r.advance(200);
 assert(a.m.state().blocked);
 a.m.mute(false);await flush();
 assert(context.state==='running'&&!a.m.state().blocked&&a.track.enabled);
 a.m.leave();b.m.leave()
}
console.log('Voice mesh passed 2, 4 and 12 participants, retry, ICE recovery, autoplay, mic interruptions, direct and fallback audio resume, mute, device loss, denial and teardown.');
