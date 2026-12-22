// WebRTC takes the direct route when possible. Only pairs without a
// connection exchange encrypted audio packets using the room mailbox.
(()=>{
'use strict';
const defaults=[{urls:'stun:stun.cloudflare.com:3478'}];
const stopTracks=stream=>stream?.getTracks().forEach(t=>t.stop());
const audioOnly=s=>typeof s==='string'&&/^m=audio /m.test(s)&&!/^m=(?!audio )/m.test(s);
function create({exchange,change,capture}){
 let current=null,error='',last='';
 function state(){
  const s=current;
  return {
   id:s?.id||'',status:s?.status||(error?'error':'off'),error,
   muted:s?.muted??true,interrupted:!!s?.interrupted,
   blocked:!!s&&[...s.peers.values()].some(p=>p.blocked),
   speaking:!!s?.meter?.speaking&&!s.muted&&s.context.state==='running',
   peers:s?[...s.peers.values()].map(p=>({
    id:p.id,name:p.name,char:p.char,muted:p.muted,silenced:p.silenced,
    connected:p.connected,failed:p.failed,relayed:!!p.relayed,
    speaking:(p.relayed?p.until>Date.now():!!p.meter?.speaking)&&!p.muted&&!p.silenced&&!p.blocked
   })):[]
  }
 }
 function emit(){
  const snapshot=state(),key=JSON.stringify(snapshot);
  if(last!==key){last=key;change?.(snapshot)}
 }
 // A level meter is optional. It has no connection to the output device, so
 // a player never hears their own mic. Only local UI uses these values.
 function meter(s,stream){
  try{
   if(!s.context)return;
   const source=s.context.createMediaStreamSource(stream),node=s.context.createAnalyser();
   node.fftSize=256;source.connect(node);
   return {source,node,bytes:new Uint8Array(node.fftSize),until:0,speaking:false}
  }catch{}
 }
 function levels(s){
  if(s.context?.state!=='running')return;
  const now=Date.now();
  let changed=false;
  for(const owner of [s,...s.peers.values()]){
   if(owner.relayed){
    if(owner.until&&now>=owner.until){owner.until=0;changed=true}
   }
   const m=owner.meter;
   if(!m)continue;
   let energy=0;
   if(!owner.muted&&!owner.silenced){
    m.node.getByteTimeDomainData(m.bytes);
    for(const sample of m.bytes)energy+=(sample-128)**2;
    if(energy>m.bytes.length*10)m.until=now+330
   }else m.until=0;
   if(m.speaking!==(now<m.until)){m.speaking=now<m.until;changed=true}
  }
  if(changed)emit()
 }
 function play(s,p){
  const audio=p.audio;
  if(!audio||p.silenced)return;
  const attempt=p.playAttempt=(p.playAttempt||0)+1;
  const result=blocked=>{
   if(s===current&&audio===p.audio&&attempt===p.playAttempt&&!p.silenced){
    p.blocked=blocked||!!audio.paused;emit()
   }
  };
  try{Promise.resolve(audio.play()).then(()=>result(false),()=>result(true))}
  catch{result(true)}
 }
 function detach(p){
  if(p.meter){p.meter.source.disconnect();p.meter.node.disconnect();p.meter=null}
  if(p.audio){
   p.audio.onpause=p.audio.onplaying=null;
   p.audio.pause();p.audio.srcObject=null;p.audio.remove();p.audio=null
  }
  p.blocked=false
 }
 function close(s,p,keepRelay=false){
  detach(p);
  if(p.pc){
   const pc=p.pc;p.pc=null;
   pc.onicecandidate=pc.ontrack=pc.onconnectionstatechange=pc.oniceconnectionstatechange=null;
   pc.close()
  }
  p.connected=false;
  s.out=s.out.filter(m=>m.to!==p.id||keepRelay&&m.type==='relayKey');
  if(!keepRelay)s.relay?.drop(p.id)
 }
 function relaySignal(s,id,type,data){
  const p=s.peers.get(id);
  if(current!==s||!p)return;
  if(type==='sound'){
   if(s.muted||!p.relayed)return;
   // A poor connection must not replay seconds of old chat.
   const pending=s.out.filter(m=>m.to===id&&m.type==='sound');
   if(pending.length>=3)s.out.splice(s.out.indexOf(pending[0]),1)
  }
  s.out.push({to:id,seq:++s.seq,call:s.id,type,data});
  schedule(s,12)
 }
 function queue(s,p,type,data){
  if(current!==s||p!==s.peers.get(p.id))return;
  s.out.push({to:p.id,seq:++s.seq,call:p.call,type,data});
  schedule(s,35)
 }
 function schedule(s,ms){
  if(current!==s||s.busy)return;
  clearTimeout(s.timer);
  s.timer=setTimeout(()=>poll(s),ms)
 }
 // Replace a failed transport with a fresh call ID. Old answers and
 // candidates cannot be applied to its successor.
 function fail(s,p){
  close(s,p,true);p.failed=true;p.attempt++;
  p.next=Date.now()+Math.min(8000,1000*2**p.attempt);
  if(!p.offerer&&p.attempt<=3)queue(s,p,'retry',null);
  emit()
 }
 function open(s,p,call){
  close(s,p,true);
  p.call=call;p.deadline=Date.now()+14000;p.next=0;
  const pc=p.pc=new RTCPeerConnection({iceServers:s.servers,bundlePolicy:'max-bundle'});
  const valid=()=>s===current&&pc===p.pc;
  // Both peers publish their description before trickling candidates.
  let staged=[];
  const sendDescription=async description=>{
   if(!valid())return;
   await pc.setLocalDescription(description);
   if(!valid())return;
   queue(s,p,description.type,description.sdp);
   for(const data of staged)queue(s,p,'ice',data);
   staged=null
  };
  pc.onicecandidate=({candidate:c})=>{
   if(!valid()||!c?.candidate)return;
   const data={candidate:c.candidate,sdpMid:c.sdpMid??'0',sdpMLineIndex:c.sdpMLineIndex??0};
   if(staged)staged.push(data);
   else queue(s,p,'ice',data)
  };
  pc.ontrack=({track})=>{
   if(!valid()||track.kind!=='audio')return;
   detach(p);
   const stream=new MediaStream([track]),audio=p.audio=document.createElement('audio');
   audio.hidden=true;audio.autoplay=true;audio.setAttribute('playsinline','');
   audio.onpause=audio.onplaying=()=>{
    if(!valid()||p.audio!==audio||p.silenced)return;
    p.blocked=audio.paused;emit()
   };
   audio.muted=p.silenced;audio.srcObject=stream;
   document.body.appendChild(audio);
   p.meter=meter(s,stream);play(s,p)
  };
  pc.onconnectionstatechange=pc.oniceconnectionstatechange=()=>{
   if(!valid())return;
   const ice=pc.iceConnectionState,transport=pc.connectionState;
   if(transport==='failed'||ice==='failed'||transport==='closed')return fail(s,p);
   if(transport==='disconnected'||ice==='disconnected'){
    p.connected=false;p.deadline=Math.min(p.deadline,Date.now()+5000)
   }else if(transport==='connected'||(!transport&&['connected','completed'].includes(ice))){
    p.connected=true;p.failed=false;p.attempt=0;p.deadline=Infinity
   }
   emit()
  };
  pc.addTrack(s.track,s.stream);
  return {pc,valid,sendDescription}
 }
 async function negotiate(s,p,offer){
  let transport;
  try{
   transport=open(s,p,offer?.call||crypto.randomUUID());
   const {pc,valid,sendDescription}=transport;
   if(offer)await pc.setRemoteDescription({type:'offer',sdp:offer.data});
   if(valid())await sendDescription(await (offer?pc.createAnswer():pc.createOffer()))
  }catch{
   if(s===current&&(!transport||transport.valid()))fail(s,p)
  }
 }
 async function receive(s,msg){
  const p=s.peers.get(msg.from);
  if(!p)return;
  const {type,data,call}=msg;
  if(type==='relayKey'||type==='sound'){
   if(!s.relay||call!==p.id)return;
   try{
    if(type==='relayKey'&&!p.relayed&&await s.relay.accept(p.id,data)){
     if(current!==s||s.peers.get(p.id)!==p)return;
     close(s,p,true);p.relayed=p.connected=true;p.failed=false;
     relayOutput(s,p)
    }else if(type==='sound'&&p.relayed&&!p.silenced&&!p.muted){
     if(p.blocked!==(s.context.state!=='running'))relayOutput(s,p);
     if(!p.blocked&&await s.relay.play(p.id,data)){
      p.until=Date.now()+410;s.hearingUntil=Date.now()+800
     }
    }
   }catch{/* Ignore corrupted, stale and unsupported packets. */}
   return
  }
  if(p.relayed)return;
  if(type==='offer'){
   if(!p.offerer&&p.call!==call&&audioOnly(data))await negotiate(s,p,msg);
   return
  }
  if(call!==p.call)return;
  if(type==='retry'&&p.offerer){
   if(p.pc)return fail(s,p);
   // After the automatic retries stop, either participant can tap Retry.
   if(p.attempt>3){p.attempt=3;p.next=Date.now()+500}
   return
  }
  const pc=p.pc;if(!pc)return;
  if(type==='answer'&&p.offerer&&audioOnly(data)&&!pc.remoteDescription){
   try{await pc.setRemoteDescription({type,sdp:data})}
   catch{if(s===current&&p.pc===pc)fail(s,p)}
  }else if(type==='ice'&&pc.remoteDescription){
   // A single invalid or expired network interface must not drop the call.
   try{await pc.addIceCandidate(data)}catch{}
  }
 }
 function members(s,roster){
  for(const [id,p] of s.peers)if(!roster.some(row=>row.id===id)){
   close(s,p);s.peers.delete(id)
  }
  for(const {id,name,char,muted} of roster){
   if(id===s.id)continue;
   const p=s.peers.get(id)||{id,offerer:s.id<id,connected:false,failed:false,silenced:false,attempt:0,next:0,deadline:Date.now()+18000};
   const muteChanged=p.muted!==!!muted;
   p.routeAt??=Date.now()+(globalThis.RTCPeerConnection?3900:0);
   if(p.connected)p.routeAt=Date.now()+3900;
   Object.assign(p,{name,char,muted:!!muted});
   if(p.relayed&&muteChanged)relayOutput(s,p);
   s.peers.set(id,p)
  }
 }
 function check(s){
  for(const p of s.peers.values()){
   if(p.relayed)continue;
   if(!p.connected&&s.relay&&Date.now()>=p.routeAt){
    p.routeAt=Infinity;
    s.relay.request(p.id).catch(()=>{p.routeAt=Date.now()+5000})
   }
   if(!globalThis.RTCPeerConnection){if(Date.now()>=p.deadline)p.failed=true;continue}
   if(p.pc&&Date.now()>=p.deadline)fail(s,p);
   if(p.pc||p.attempt>3||Date.now()<p.next)continue;
   if(p.offerer)negotiate(s,p);
   else if(Date.now()>=p.deadline)p.failed=true
  }
 }
 // Exactly one ordered request is in flight per phone. A failed request
 // retains its sequence numbers and messages until the server acknowledges it.
 async function poll(s){
  if(current!==s||s.busy)return;
  s.busy=true;
  const op=s.registered?'sync':'join',out=[],began=Date.now();
  let bytes=0;
  for(const m of s.out){
   bytes+=JSON.stringify(m).length;
   if(out.length>=24||bytes>80000)break;
   out.push(m)
  }
  // Once the server has confirmed a deletion, idle polls can stay read-only.
  const muted=s.muted,ack=s.ack>s.confirmed?s.ack:0;
  try{
   const response=await exchange({op,id:s.id,ack,muted,out});
   if(s!==current){if(op==='join')unregister(s);return}
   if(!s.registered){
    s.servers=response.iceServers?.length?response.iceServers:defaults;
    s.registered=true
   }
   if(ack)s.confirmed=ack;
   s.last=Date.now();s.errors=0;s.status='live';
   if(out.length)s.out=s.out.filter(m=>m.seq>out.at(-1).seq);
   s.full=response.inbox?.length===32;
   members(s,response.peers);
   for(const msg of response.inbox||[]){
    if(msg.mid<=s.ack)continue;
    await receive(s,msg);
    if(current!==s)return;
    s.ack=msg.mid
   }
   check(s);emit()
  }catch(e){
   if(current!==s)return;
   if([400,401,403,404,409,410,413].includes(e?.status))return leave('Voice disconnected. Tap Join voice to reconnect.');
   s.status='reconnecting';s.errors++;emit()
  }finally{
   s.busy=false;
   const relayed=[...s.peers.values()].some(p=>p.relayed);
   const waiting=[...s.peers.values()].some(p=>!p.connected&&p.attempt<=3);
   // While receiving fallback speech, include network time in the poll
   // budget. Keep quiet rooms at the normal pace and one request in flight.
   const gap=s.hearingUntil>Date.now()?Math.max(16,120-(Date.now()-began)):120;
   schedule(s,s.errors?Math.min(3600,s.errors*900):s.out.length||s.muted!==muted||s.full?12:relayed?gap:waiting?400:1400)
  }
 }
 function unregister(s){
  try{Promise.resolve(exchange({op:'leave',id:s.id,muted:true,ack:s.ack,out:[]})).catch(()=>{})}catch{}
 }
 function visibility(){
  if(document.hidden)mute(true);
  else resume(false)
 }
 // A system interruption closes the mic until the player taps Unmute.
 // Some phones only update track.muted, without sending an event.
 function checkMic(s){
  if(s!==current||!s.track)return;
  if(s.track.muted&&!s.muted){
   s.interrupted=true;mute(true)
  }else if(s.interrupted&&!s.track.muted){
   s.interrupted=false;emit()
  }
 }
 function relayOutput(s,p){
  p.blocked=!p.silenced&&s.context.state!=='running';
  const quiet=p.blocked||p.silenced||p.muted;
  if(quiet)p.until=0;
  s.relay.silence(p.id,quiet)
 }
 function playback(s){
  if(current!==s)return;
  let changed=false;
  for(const p of s.peers.values()){
   if(!p.relayed)continue;
   const blocked=!p.silenced&&s.context.state!=='running';
   if(p.blocked===blocked)continue;
   relayOutput(s,p);changed=true
  }
  if(changed)emit()
 }
 function leave(reason){
  const s=current;
  current=null;error=typeof reason==='string'?reason:'';
  if(s){
   window.removeEventListener('pagehide',leave);document.removeEventListener('visibilitychange',visibility);
   clearInterval(s.watch);clearTimeout(s.timer);
   if(s.track)s.track.onended=s.track.onmute=s.track.onunmute=null;
   if(s.context)s.context.onstatechange=null;
   s.relay?.stop();stopTracks(s.stream);
   for(const p of s.peers.values())close(s,p);
   if(s.context)s.context.close().catch(()=>{});
   if(s.started)unregister(s)
  }
  emit()
 }
 function resume(retry=true){
  const s=current;if(!s||document.hidden)return;
  checkMic(s);
  playback(s);
  if(s.context)try{
   s.context.resume().then(()=>playback(s),()=>playback(s))
  }catch{playback(s)}
  for(const p of s.peers.values()){
   if(p.audio)play(s,p);
   if(retry&&p.failed){p.attempt=0;p.next=0;p.routeAt=0;if(!p.offerer&&p.call)queue(s,p,'retry',null)}
  }
  if(s.started)schedule(s,20)
 }
 async function join(){
  if(current)return;
  const canRelay=globalThis.PartyVoiceRelay&&globalThis.crypto?.subtle&&(window.AudioContext||window.webkitAudioContext);
  if(!(capture||globalThis.navigator?.mediaDevices?.getUserMedia)||(!globalThis.RTCPeerConnection&&!canRelay)||!globalThis.crypto?.randomUUID)
   return leave('Voice needs a secure browser with microphone access. You can still play.');
  error='';
  const s=current={id:crypto.randomUUID(),status:'joining',peers:new Map(),muted:false,out:[],seq:0,ack:0,confirmed:0,errors:0};
  window.addEventListener('pagehide',leave);document.addEventListener('visibilitychange',visibility);emit();
  try{
   const Context=window.AudioContext||window.webkitAudioContext;
   if(Context){
    s.context=new Context();s.context.onstatechange=()=>playback(s);
    s.context.resume().catch(()=>{})
   }
  }catch{}
  try{
   const stream=await (capture||((options)=>navigator.mediaDevices.getUserMedia(options)))({
    audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false
   });
   if(s!==current){stopTracks(stream);return}
   s.stream=stream;s.track=stream.getAudioTracks()[0];
   if(!s.track||s.track.readyState==='ended')return leave('No working microphone found. Check your device and try again.');
   if(document.hidden)s.muted=true;
   s.track.enabled=!s.muted;
   s.track.onended=()=>{if(current===s)leave('Microphone disconnected. Check access and rejoin voice.')};
   s.track.onmute=s.track.onunmute=()=>checkMic(s);
   checkMic(s);
   s.relay=globalThis.PartyVoiceRelay?.create({context:s.context,stream,id:s.id,
    signal:(id,type,data)=>relaySignal(s,id,type,data)});
   if(!s.relay&&!globalThis.RTCPeerConnection)return leave('Voice is unavailable in this browser.');
   s.relay?.mute(s.muted);
   s.meter=meter(s,stream);s.started=true;s.last=Date.now();
   s.watch=setInterval(()=>{
    if(current!==s)return;
    if(Date.now()-s.last>=20000)return leave('Voice timed out. Check your connection and rejoin.');
    checkMic(s);playback(s);levels(s)
   },175);
   await poll(s)
  }catch(e){
   if(s!==current)return;
   leave(e?.name==='NotAllowedError'?'Allow microphone access in your browser settings to use voice.':
    e?.name==='NotFoundError'?'No microphone found. You can still play.':'Check that your microphone is available and try again.')
  }
 }
 function mute(on){
  const s=current;
  if(!s)return;
  const unmute=!on&&!document.hidden;
  if(unmute&&s.track){
   s.track.enabled=true;
   s.interrupted=!!s.track.muted
  }
  s.muted=!unmute||!!s.interrupted;
  if(s.track)s.track.enabled=!s.muted;
  s.relay?.mute(s.muted);
  if(s.muted)s.out=s.out.filter(m=>m.type!=='sound');
  if(s.started)schedule(s,25);
  if(unmute)resume(false);
  emit()
 }
 function silence(id,on){
  const s=current,p=s?.peers.get(id);
  if(!p)return;
  p.silenced=!!on;
  if(p.relayed)relayOutput(s,p);
  if(p.audio){
   p.audio.muted=p.silenced;
   if(p.silenced)p.blocked=false;
   else play(s,p)
  }
  emit()
 }
 return {join,leave,mute,silence,resume,state}
}
globalThis.PartyVoiceMesh={create}
})();
