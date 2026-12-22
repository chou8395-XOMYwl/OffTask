// Automatic fallback for a pair that cannot establish a direct WebRTC route.
// A fresh P-256 key pair lives only for this call. The worker routes public
// keys and short, individually sealed packets. No private key leaves the tab.
(()=>{
 const b64=bytes=>btoa(String.fromCharCode(...bytes));
 const bytes=s=>Uint8Array.from(atob(s),ch=>ch.charCodeAt(0));
 const aad=(from,to,serial)=>new TextEncoder().encode([from,to,serial].join('/'));
 const curve={name:'ECDH',namedCurve:'P-256'};
 function create({context,stream,id,signal}){
  if(!context||!globalThis.PartyVoiceAudio||!globalThis.crypto?.subtle)return;
  const subtle=crypto.subtle,links=new Map();
  let stopped=false,keys,serial=0,paused=true,codec,epoch=0;
  const valid=l=>!stopped&&links.get(l.peer)===l;
  function pair(peer){
   if(!links.has(peer))links.set(peer,{peer,sent:false,received:0});
   return links.get(peer)
  }
  async function prepare(link){
   // An invitation promises a usable capture path. Do not offer to
   // switch transports until this browser can actually send sound.
   const audio=codec??=PartyVoiceAudio.create({context,stream,send});
   if(!await audio.start()){
    if(codec===audio){audio.stop();codec=null}
    throw Error('Voice relay capture unavailable')
   }
   if(!valid(link))throw Error('Voice ended');
   keys??=subtle.generateKey(curve,false,['deriveKey']);
   const key=await keys;
   if(!link.sent&&valid(link)){
    const pub=await subtle.exportKey('raw',key.publicKey);
    if(!link.sent&&valid(link)){
     link.sent=true;
     signal(link.peer,'relayKey',b64(new Uint8Array(pub)))
    }
   }
   return key
  }
  async function request(peer){if(!stopped)await prepare(pair(peer))}
  async function accept(peer,data){
   if(stopped)return false;
   const link=pair(peer);
   if(link.key)return false;
   const other=await subtle.importKey('raw',bytes(data),curve,false,[]);
   const local=await prepare(link);
   const key=await subtle.deriveKey({name:'ECDH',public:other},local.privateKey,
     {name:'AES-GCM',length:256},false,['encrypt','decrypt']);
   if(!valid(link))return false;
   link.key=key;return true
  }
  function send(frame){
   if(stopped||paused||frame.byteLength>1650||!frame.byteLength)return;
   const n=++serial,generation=epoch;
   for(const link of links.values()){
    if(!link.key)continue;
    const iv=crypto.getRandomValues(new Uint8Array(12));
    subtle.encrypt({name:'AES-GCM',iv,additionalData:aad(id,link.peer,n)},link.key,frame)
     .then(buffer=>{
      if(!valid(link)||paused||generation!==epoch)return;
      const packet=new Uint8Array(buffer.byteLength+12);
      packet.set(iv);packet.set(new Uint8Array(buffer),12);
      signal(link.peer,'sound',{n,packet:b64(packet)})
     }).catch(()=>{})
   }
  }
  async function play(peer,data){
   const link=links.get(peer);
   if(!link?.key||link.quiet||!data||!Number.isSafeInteger(data.n)||data.n<=link.received)return false;
   const packet=bytes(data.packet);
   if(packet.length<29||packet.length>1678)return false;
   const plain=await subtle.decrypt({name:'AES-GCM',iv:packet.subarray(0,12),additionalData:aad(peer,id,data.n)},
    link.key,packet.subarray(12));
   if(!valid(link)||link.quiet||data.n<=link.received)return false;
   link.received=data.n;
   return codec.play(peer,new Uint8Array(plain))
  }
  function drop(peer){
   links.delete(peer);codec?.silence(peer);
   if(!links.size&&codec){codec.stop();codec=null}
  }
  function silence(peer,value){
   const link=links.get(peer);if(link)link.quiet=value;
   if(value)codec?.silence(peer)
  }
  function mute(value){paused=value;epoch++}
  function stop(){stopped=true;links.clear();codec?.stop();keys=null}
  return {request,accept,play,silence,mute,drop,stop}
 }
 globalThis.PartyVoiceRelay={create}
})();
