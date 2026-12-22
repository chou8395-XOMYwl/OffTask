// A disposable preview from each controller to its assigned screen.
// The screen can also repeat public movement to peers watching the game.
// Room requests still carry every move. No server, channel or acknowledgement
// here is required to render a frame, send controls or score a game.
(()=>{
 'use strict';
 const label='party-input',limit=1024;
 const localAddress=host=>/^(?:(?:[a-z0-9-]+\.)+local\.?|::1|f[cd][0-9a-f]{2}:[0-9a-f:]+|fe[89ab][0-9a-f]:[0-9a-f:]+|(?:10|127)\.\d+\.\d+\.\d+|(?:192\.168|169\.254|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+)$/i.test(host);
 // Exchange the final data section in one request, without trickle, relays,
 // public address candidates, audio or video. Allow private IPs and mDNS.
 function description(sdp){
  if(typeof sdp!=='string'||sdp.length>16384||!/^[\x20-\x7e\t\r\n]+$/.test(sdp))return;
  const lines=sdp.split(/\r\n?|\n/);
  if(lines[0]!=='v=0'||lines.filter(l=>/^m=/i.test(l)).length!==1||
    !lines.some(l=>/^m=application \d+ (?:UDP\/)?DTLS\/SCTP (?:webrtc-datachannel|\d+)$/.test(l)))return;
  const safe=lines.filter(line=>{
   if(!/^a=candidate:/i.test(line))return true;
   const parts=line.split(/\s+/);
   return parts[7]==='host'&&localAddress(parts[4])
  });
  if(!safe.some(l=>l.startsWith('a=candidate:')))return;
  // The default-route address is decorative with ICE. Do not leak a
  // removed public candidate through the connection line.
  const data=safe.map(l=>/^c=IN IP[46] /.test(l)&&!localAddress(l.split(' ')[2])?'c=IN IP4 0.0.0.0':l).join('\r\n');
  if(data.length<=6144)return data
 }
 function small(data){
  if(typeof data!=='string'||data.length>limit)return false;
  return /^[\x00-\x7f]*$/.test(data)||new TextEncoder().encode(data).length<=limit
 }
 function create({send,receive,receiveRelay}){
  const peers=new Map();
  let room='',id='',hub=false,seat=-1,watching=false;
  const live=(p,c)=>peers.get(p.id)===p&&p.conn===c;
  function read(p,data){
   if(!small(data))return;
   let packet;
   try{packet=JSON.parse(data)}catch{return}
   if(!packet||typeof packet!=='object')return;
   if(hub){
    if(typeof packet.watch==='boolean'){
     p.watchUntil=packet.watch?Date.now()+3500:0;
     return
    }
    // Bind the origin to the existing pairing, never to a packet field.
    receive(p.seat,packet)
   }else if(watching&&receiveRelay&&Array.isArray(packet.moves)&&packet.moves.length<=12){
    for(const item of packet.moves){
     if(!Array.isArray(item)||item.length!==2)continue;
     const [from,hint]=item;
     if(Number.isInteger(from)&&from>=0&&from<12&&from!==seat)receiveRelay(from,hint)
    }
   }
  }
  // A tab cast from the same browser can hear a paired controller even
  // before ICE finishes. Scope both ends to this room and these two seats.
  // Only public pairing IDs go into the name. No room snapshots are sent.
  function tabLink(p){
   if(!hub&&(!Number.isInteger(seat)||seat<0||seat>=12))return;
   try{
    if(typeof BroadcastChannel!=='function')return;
    const route=hub?[p.id,p.seat,id,seat]:[id,seat,p.id,p.seat];
    const tab=p.tab=new BroadcastChannel([label,room,...route].join(':'));
    if(hub||receiveRelay)tab.onmessage=e=>{
     if(peers.get(p.id)===p&&p.tab===tab)read(p,e.data)
    }
   }catch{} // Storage partitioning and browser policies can disable tabs.
  }
  function remove(p){
   detach(p);
   if(p.tab){
    p.tab.onmessage=null;
    try{p.tab.close()}catch{}
    p.tab=null
   }
   peers.delete(p.id)
  }
  function detach(p){
   const c=p.conn;
   if(!c)return;
   p.conn=null;
   c.endGather?.();
   const {pc,channel}=c;
   if(channel){
    channel.onopen=channel.onmessage=channel.onclose=channel.onerror=null;
    try{channel.close()}catch{}
   }
   if(pc){
    pc.ondatachannel=pc.oniceconnectionstatechange=pc.onconnectionstatechange=null;
    try{pc.close()}catch{}
   }
  }
  function close(){
   for(const p of peers.values())remove(p);
   room=id='';hub=watching=false;seat=-1
  }
  function fail(p,c){
   if(!live(p,c))return;
   detach(p);
   p.retry=Date.now()+Math.min(60000,1200*2**Math.min(p.tries++,6))
  }
  function bind(p,c,ch){
   if(!live(p,c)||c.channel||ch.label!==label){ch.close();return}
   c.channel=ch;
   ch.onclose=ch.onerror=()=>fail(p,c);
   ch.onopen=()=>{
    if(!live(p,c)||c.ready)return;
    c.ready=true;p.tries=0;
    if(!hub){void signal(p,c,'clear','');p.watchAt=0}
   };
   if(hub||receiveRelay)ch.onmessage=e=>{
    if(live(p,c)&&c.ready)read(p,e.data)
   };
   if(ch.readyState==='open')ch.onopen()
  }
  async function signal(p,c,type,sdp){
   if(!live(p,c))return;
   try{await send({to:p.id,call:c.call,type,sdp})}
   catch{if(!c.ready)fail(p,c)}
  }
  async function open(p,offer){
   detach(p);
   const c=p.conn={deadline:Date.now()+10000};
   try{
    c.call=offer?.call||crypto.randomUUID();
    if(offer)p.last=offer.call;
    const pc=c.pc=new RTCPeerConnection({iceServers:[],bundlePolicy:'max-bundle'});
    const state=()=>{
     if(!live(p,c))return;
     const states=[pc.connectionState,pc.iceConnectionState];
     if(states.includes('failed')||states.includes('closed'))return fail(p,c);
     c.disconnected=states.includes('disconnected')?c.disconnected||Date.now()+1800:0
    };
    pc.onconnectionstatechange=pc.oniceconnectionstatechange=state;
    if(offer){
     pc.ondatachannel=e=>bind(p,c,e.channel);
     await pc.setRemoteDescription({type:'offer',sdp:offer.sdp});
     if(!live(p,c))return
    }else bind(p,c,pc.createDataChannel(label,{ordered:false,maxRetransmits:0}));
    const desc=await (offer?pc.createAnswer():pc.createOffer());
    if(!live(p,c))return;
    // Register before setLocalDescription. An already gathered description
    // can complete on the very same turn of the event loop.
    const gathered=new Promise(resolve=>{
     const timer=setTimeout(()=>c.endGather?.(),1800);
     c.endGather=()=>{
      clearTimeout(timer);pc.onicecandidate=pc.onicegatheringstatechange=null;
      c.endGather=null;resolve()
     };
     pc.onicecandidate=e=>{if(!e.candidate)c.endGather?.()};
     pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')c.endGather?.()}
    });
    await pc.setLocalDescription(desc);
    if(pc.iceGatheringState==='complete')c.endGather?.();
    await gathered;
    if(!live(p,c))return;
    const sdp=description(pc.localDescription?.sdp);
    if(!sdp)return fail(p,c);
    await signal(p,c,offer?'answer':'offer',sdp)
   }catch{fail(p,c)}
  }
  async function answer(p,c,sdp){
   c.answered=true;
   try{await c.pc.setRemoteDescription({type:'answer',sdp})}catch{fail(p,c)}
  }
  function update(s,watch=false){
   const link=s?.link;
   if(!s?.code||!link?.id||!Array.isArray(link.peers))return close();
   const rtc=typeof RTCPeerConnection==='function'&&globalThis.crypto?.randomUUID;
   if(room!==s.code||id!==link.id||hub!==link.hub||seat!==s.me){
    close();room=s.code;id=link.id;hub=link.hub;seat=s.me
   }
   const list=hub?link.peers:link.peers.slice(0,1),now=Date.now();
   watching=!!(!hub&&receiveRelay&&watch);
   for(const p of peers.values())if(!list.some(r=>r.id===p.id&&r.seat===p.seat)){
    remove(p)
   }
   for(const r of list){
    if(!r.id||r.id===id||hub&&(!Number.isInteger(r.seat)||r.seat<0||r.seat>=12))continue;
    let p=peers.get(r.id);
    if(!p){p={id:r.id,seat:r.seat,tries:0,retry:0};peers.set(p.id,p);tabLink(p)}
    // A phone using only buttons can skip the other eleven input streams.
    // Refresh the subscription on the existing link, never via the Worker.
    if(!hub&&receiveRelay&&(watching!==!!p.watching||watching&&now>=p.watchAt)){
     if(push({watch:watching})){p.watching=watching;p.watchAt=now+1200}
    }
    if(!rtc)continue;
    const c=p.conn;
    if(c&&(!c.ready&&now>=c.deadline||c.disconnected&&now>=c.disconnected))fail(p,c);
    if(hub){
     if(!r.offer?.call||r.offer.call===p.last)continue;
     const sdp=description(r.offer.sdp);
     if(sdp)void open(p,{call:r.offer.call,sdp})
    }else if(!p.conn){
     if(now>=p.retry)void open(p)
    }else if(!c.answered&&r.answer?.call===c.call){
     const sdp=description(r.answer.sdp);
     if(sdp)void answer(p,c,sdp)
    }
   }
  }
  function transport(p){
   const c=p?.conn;
   if(!p)return '';
   if(c?.ready&&!c.disconnected&&c.channel?.readyState==='open')return 'rtc';
   return p.tab?'tab':''
  }
  function write(p,data){
   const via=transport(p);
   if(!via||via==='rtc'&&p.conn.channel.bufferedAmount>4096)return false;
   try{
    if(via==='rtc')p.conn.channel.send(data);
    else p.tab.postMessage(data);
    return true
   }catch{return false}
  }
  function push(payload){
   if(hub||!payload||typeof payload!=='object')return false;
   try{
    const data=JSON.stringify(payload);
    return small(data)&&write(peers.values().next().value,data)
   }catch{return false}
  }
  // Only the validated public fields constructed by PartyFeedback reach
  // this method. The original controller message is never forwarded.
  function relay(moves){
   if(!hub||!moves.length||moves.length>12)return;
   const now=Date.now(),listeners=[];
   for(const p of peers.values())if(p.watchUntil>now)listeners.push(p);
   if(!listeners.length)return;
   // One serialization for every listener. A large group fits in a few
   // short datagrams and a congested receiver cannot delay another seat.
   for(let i=0;i<moves.length;i+=4){
    const batch=moves.slice(i,i+4);
    const data=JSON.stringify({moves:batch});
    if(!small(data))continue;
    for(const p of listeners)if(batch.length>1||batch[0][0]!==p.seat)write(p,data)
   }
  }
  return {update,push,relay,close,get transport(){return hub?'':transport(peers.values().next().value)}}
 }
 globalThis.PartyLink={create}
})();
