// Remote public movement only. Supported phones connect automatically.
// Signaling never opens a microphone or delays a room input or snapshot.
(()=>{
 'use strict';
 const label='party-motion',iceServers=[{urls:'stun:stun.cloudflare.com:3478'}];
 function valid(sdp){
  return typeof sdp==='string'&&sdp.length<=8192&&/^v=0\r?\n/.test(sdp)&&
   sdp.match(/^m=/gmi)?.length===1&&/^m=application \d+ (?:UDP\/)?DTLS\/SCTP (?:webrtc-datachannel|\d+)\r?$/m.test(sdp)&&
   /^a=candidate:/m.test(sdp)
 }
 function create({exchange,receive,change}){
  let current,seq=Date.now()*1000,last='';
  const live=(s,p,c)=>current===s&&s.peers.get(p.id)===p&&p.conn===c;
  const up=p=>!!p.conn?.open&&!p.conn.down&&p.conn.ch?.readyState==='open';
  function ready(){
   return !!current?.peers.size&&[...current.peers.values()].every(up)
  }
  function report(){
   const list=current?[...current.peers.values()]:[];
   const connected=list.filter(up).length,total=list.length;
   const linking=list.some(p=>!up(p)&&!p.tries);
   const key=[connected,total,linking].join('/');
   if(key!==last){last=key;change?.({connected,total,linking})}
  }
  function drop(s,p){
   s.out=s.out.filter(m=>m.to!==p.id);
   const c=p.conn;
   if(!c)return;
   p.conn=null;c.finish?.();
   if(c.ch){
    c.ch.onopen=c.ch.onclose=c.ch.onerror=c.ch.onmessage=null;
    try{c.ch.close()}catch{}
   }
   if(c.pc){
    c.pc.onconnectionstatechange=c.pc.oniceconnectionstatechange=c.pc.ondatachannel=null;
    try{c.pc.close()}catch{}
   }
  }
  function close(){
   const s=current;
   if(!s)return;
   current=null;clearTimeout(s.timer);
   for(const p of s.peers.values())drop(s,p);
   report()
  }
  function wake(s,ms){
   if(current!==s||s.busy||s.timer!=null&&s.at<=Date.now()+ms)return;
   clearTimeout(s.timer);s.at=Date.now()+ms;
   s.timer=setTimeout(()=>{s.timer=null;void sync(s)},ms)
  }
  function queue(s,p,call,type,sdp){
   s.out.push({seq:++seq,to:p.id,call,type,sdp});
   wake(s,20)
  }
  function fail(s,p,c){
   if(!live(s,p,c))return;
   drop(s,p);
   p.next=Date.now()+Math.min(60000,1500*2**Math.min(6,p.tries++));
   if(!p.offerer&&p.tries<=3)queue(s,p,c.call,'retry');
   report()
  }
  function bind(s,p,c,ch){
   if(!live(s,p,c)||c.ch||ch.label!==label||ch.ordered||ch.maxRetransmits!==0){
    ch.close();return
   }
   c.ch=ch;
   ch.onclose=ch.onerror=()=>fail(s,p,c);
   ch.onopen=()=>{
    if(!live(s,p,c))return;
    c.open=true;p.tries=0;report()
   };
   ch.onmessage=e=>{
    if(!live(s,p,c)||!up(p)||typeof e.data!=='string'||e.data.length>512)return;
    // Bursts can contain a turn, release and a button in the same frame.
    const now=Date.now();
    p.credit=Math.min(12,p.credit+Math.max(0,now-p.refill)*.09);p.refill=now;
    if(p.credit<1)return;
    p.credit--;
    let msg;
    try{msg=JSON.parse(e.data)}catch{return}
    if(msg&&typeof msg==='object'&&!Array.isArray(msg))receive(p.seat,msg)
   };
   if(ch.readyState==='open')ch.onopen()
  }
  async function open(s,p,offer){
   drop(s,p);
   const c=p.conn={call:offer?.call||crypto.randomUUID(),deadline:Date.now()+12000};
   p.last=c.call;
   try{
    const pc=c.pc=new RTCPeerConnection({iceServers,bundlePolicy:'max-bundle'});
    pc.oniceconnectionstatechange=pc.onconnectionstatechange=()=>{
     if(!live(s,p,c))return;
     const states=[pc.connectionState,pc.iceConnectionState];
     if(states.includes('failed')||states.includes('closed'))return fail(s,p,c);
     c.down=states.includes('disconnected')?c.down||Date.now()+2500:0;
     report()
    };
    if(offer){
     pc.ondatachannel=e=>bind(s,p,c,e.channel);
     await pc.setRemoteDescription({type:'offer',sdp:offer.sdp});
     if(!live(s,p,c))return
    }else bind(s,p,c,pc.createDataChannel(label,{ordered:false,maxRetransmits:0}));
    const desc=await (offer?pc.createAnswer():pc.createOffer());
    if(!live(s,p,c))return;
    // Bundle the discovered routes in a single private envelope. Slow
    // gathering on one pair cannot block the other players in the room.
    const gathered=new Promise(resolve=>{
     const timer=setTimeout(()=>c.finish?.(),1900);
     c.finish=()=>{
      clearTimeout(timer);pc.onicecandidate=pc.onicegatheringstatechange=null;c.finish=null;resolve()
     };
     pc.onicecandidate=e=>{if(!e.candidate)c.finish?.()};
     pc.onicegatheringstatechange=()=>{if(pc.iceGatheringState==='complete')c.finish?.()}
    });
    await pc.setLocalDescription(desc);
    if(pc.iceGatheringState==='complete')c.finish?.();
    await gathered;
    if(!live(s,p,c))return;
    const sdp=pc.localDescription?.sdp;
    if(!valid(sdp))return fail(s,p,c);
    queue(s,p,c.call,offer?'answer':'offer',sdp)
   }catch{fail(s,p,c)}
  }
  function signal(s,m){
   const p=s.peers.get(m.from),c=p?.conn;
   if(!p||!m.call)return;
   if(!p.offerer&&m.type==='offer'&&m.call!==p.last&&valid(m.sdp)){
    void open(s,p,m)
   }else if(p.offerer&&c&&c.call===m.call){
    if(m.type==='retry')return fail(s,p,c);
    if(m.type!=='answer'||c.answered||!valid(m.sdp))return;
    c.answered=true;
    c.pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>fail(s,p,c))
   }
  }
  // One bounded mailbox request at a time. An established group uses no
  // mailbox traffic. Late completions cannot re-open a room after leaving.
  async function sync(s){
   if(s!==current||s.busy)return;
   if(!s.out.length&&!s.dirty&&!s.probe&&!waiting(s))return;
   s.probe=false;
   s.busy=true;
   const out=s.out.slice(0,11);
   try{
    const {inbox}=await exchange({id:s.id,out,ack:s.dirty?s.ack:0});
    if(s!==current)return;
    s.out=s.out.filter(m=>!out.includes(m));s.dirty=false;s.errors=0;
    for(const m of inbox){
     if(!Number.isSafeInteger(m.mid)||m.mid<=s.ack)continue;
     s.ack=m.mid;s.dirty=true;
     if(s.peers.has(m.from))signal(s,m);
     else if(m.type==='offer'&&s.early.size<12)s.early.set(m.from,{m,until:Date.now()+2000})
    }
   }catch{
    s.errors++;
   }finally{
    s.busy=false;
    if(s===current&&(s.out.length||s.dirty||waiting(s))){
     wake(s,s.errors?Math.min(5000,350*2**Math.min(s.errors,4)):s.out.length?20:280)
    }
   }
  }
  function waiting(s){
   for(const p of s.peers.values()){
    if(!up(p)&&(p.conn||!p.offerer&&Date.now()<p.watch))return true
   }
   return false
  }
  function update(room){
   const info=room?.direct;
   if(!room?.code||room.partyMode!=='remote'||!info?.id||room.me<0||
      typeof RTCPeerConnection!=='function'||!globalThis.crypto?.randomUUID)return close();
   if(!current||current.code!==room.code||current.id!==info.id){
    close();current={id:info.id,code:room.code,peers:new Map(),early:new Map(),ack:0,out:[],errors:0}
   }
   const s=current,now=Date.now();
   for(const [id,row] of s.early)if(row.until<=now)s.early.delete(id);
   const peers=info.peers.filter(r=>r.id&&r.id!==s.id&&r.seat!==room.me&&
    Number.isInteger(r.seat)&&r.seat>=0&&r.seat<12);
   for(const p of s.peers.values()){
    if(!peers.some(r=>r.id===p.id)){drop(s,p);s.peers.delete(p.id)}
   }
   for(const r of peers){
    let p=s.peers.get(r.id);
    if(!p){
     p={id:r.id,offerer:s.id<r.id,next:0,tries:0,watch:now+15500,refill:now,credit:12};
     s.peers.set(r.id,p)
    }
    // Indices can change when an earlier player leaves the plaza.
    p.seat=r.seat;
    // A new player's offer may beat the first snapshot listing that seat.
    if(s.early.has(p.id)){signal(s,s.early.get(p.id).m);s.early.delete(p.id)}
    const c=p.conn;
    if(c&&(!c.open&&now>=c.deadline||c.down&&now>=c.down))fail(s,p,c)
   }
   // Avoid starting eleven STUN lookups on the same frame.
   let slots=3-[...s.peers.values()].filter(p=>p.offerer&&p.conn&&!p.conn.open&&!p.conn.answered).length;
   for(const p of s.peers.values()){
    if(!p.conn&&p.offerer&&p.next<=now&&slots>0){slots--;void open(s,p)}
    if(!p.conn&&!p.offerer&&p.watch<=now){
     // A peer may be restoring its tab after this side stopped polling.
     if(!p.tries)p.tries=1;
     if(now>=p.next){p.next=now+4000;s.probe=true;wake(s,0)}
    }
   }
   if(!s.busy&&s.timer==null&&(s.out.length||waiting(s)))wake(s,35);
   report()
  }
  function push(packet){
   if(!current)return false;
   const data=JSON.stringify(packet);
   if(!data||data.length>512)return false;
   let sent=false;
   for(const p of current.peers.values()){
    if(!up(p)||p.conn.ch.bufferedAmount>2048)continue;
    try{p.conn.ch.send(data);sent=true}catch{fail(current,p,p.conn)}
   }
   return sent
  }
  return {update,push,close,ready}
 }
 globalThis.PartyDirect={create}
})();
