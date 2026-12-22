// Audio transport for players unable to establish a direct WebRTC link.
// Every frame covers 160 ms. Each has its own predictor so a missing frame
// can't corrupt the remainder of the conversation.
(()=>{
 'use strict';
 const rate=16000,samples=2560,size=4+samples/2,duration=samples/rate;
 const steps=[
  7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,
  66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,
  408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,
  1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,
  7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,
  22385,24623,27086,29794,32767
 ];
 const shifts=[-1,-1,-1,-1,2,4,6,8];
 const clamp=x=>Math.max(-32768,Math.min(32767,x));
 const next=(k,code)=>Math.min(88,Math.max(0,k+shifts[code&7]));
 function reconstruct(value,step,code){
  const d=(step>>3)+(code&4?step:0)+(code&2?step>>1:0)+(code&1?step>>2:0);
  return clamp(value+(code&8?-d:d))
 }
 function encode(pcm){
  const packet=new Uint8Array(size);
  // Header: format, starting step index, first PCM sample (little endian).
  let k=0,x=pcm[0],delta=0;
  for(let i=1;i<=32;i++)delta+=Math.abs(pcm[i]-pcm[i-1]);
  while(k<88&&steps[k]<delta/32)k++;
  packet[0]=0xa1;packet[1]=k;packet[2]=x;packet[3]=x>>8;
  for(let i=1;i<samples;i++){
   const step=steps[k];
   let d=pcm[i]-x,code=d<0?8:0;
   d=Math.abs(d);
   if(d>=step){code|=4;d-=step}
   if(d>=(step>>1)){code|=2;d-=step>>1}
   if(d>=(step>>2))code|=1;
   x=reconstruct(x,step,code);k=next(k,code);
   packet[4+((i-1)>>1)]|=code<<(i%2?0:4)
  }
  return packet
 }
 function decode(bytes,out){
  let k=bytes[1],x=(bytes[2]|bytes[3]<<8)<<16>>16;
  out[0]=x/32768;
  for(let i=1;i<samples;i++){
   const code=(bytes[4+((i-1)>>1)]>>(i%2?0:4))&15;
   x=reconstruct(x,steps[k],code);k=next(k,code);
   out[i]=x/32768
  }
 }
 // Shared by both capture implementations. Integrate input samples across
 // fractional boundaries using integer clock units (including 44.1 kHz).
 function sampleFrames(hz,ready){
  let span=hz,total=0,used=0,pcm=new Int16Array(2560);
  return input=>{
   for(let i=0;i<input.length;i++){
    let left=16000;
    while(left>0){
     const n=Math.min(left,span);
     total+=n*input[i];left-=n;span-=n;
     if(!span){
      pcm[used++]=Math.max(-32768,Math.min(32767,Math.round(32768*total/hz)));
      total=0;span=hz;
      if(used===pcm.length){ready(pcm);used=0;pcm=new Int16Array(2560)}
     }
    }
   }
  }
 }
 const processors=new WeakMap(),processor='offtask-voice-frame-v1';
 async function install(context){
  const code=sampleFrames.toString()+'\n'+`class Frames extends AudioWorkletProcessor{
   constructor(){
    super();this.live=true;
    this.port.onmessage=()=>this.live=false;
    this.add=sampleFrames(sampleRate,x=>this.port.postMessage(x,[x.buffer]))
   }
   process(inputs){
    if(this.live&&inputs[0]?.[0])this.add(inputs[0][0]);
    return this.live
   }
  }
  registerProcessor('${processor}',Frames);`;
  const url=URL.createObjectURL(new Blob([code],{type:'text/javascript'}));
  try{await context.audioWorklet.addModule(url)}finally{URL.revokeObjectURL(url)}
 }
 function create({context,stream,send}){
  const outputs=new Map();
  let capture,input,zero,started,closed=false,tail=0;
  function frame(pcm){
   const mic=stream.getAudioTracks()[0];
   if(closed||!mic?.enabled||mic.muted||mic.readyState==='ended'){tail=0;return}
   let energy=0;
   for(let i=0;i<pcm.length;i++)energy+=pcm[i]*pcm[i];
   // Keep quiet final consonants, then stop sending empty packets.
   if(energy>samples*120*120)tail=2;
   else if(tail)tail--;
   else return;
   send(encode(pcm))
  }
  function disconnect(){
   if(capture?.port){
    capture.port.onmessage=null;capture.port.postMessage('stop');capture.port.close()
   }else if(capture)capture.onaudioprocess=null;
   input?.disconnect();capture?.disconnect();zero?.disconnect();
   capture=input=zero=null
  }
  async function begin(){
   if(!context||context.state==='closed'||!stream)return false;
   if(context.audioWorklet&&globalThis.AudioWorkletNode){
    try{
     if(!processors.has(context))processors.set(context,install(context));
     await processors.get(context);
     if(closed)return false;
     capture=new AudioWorkletNode(context,processor,{
      channelCount:1,channelCountMode:'explicit',numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[1]
     });
     capture.port.onmessage=e=>frame(e.data)
    }catch{disconnect()}
   }
   if(closed)return false;
   try{
    // Older browsers and hosts that disallow blob worklets can still call.
    if(!capture){
     const add=sampleFrames(context.sampleRate,frame);
     capture=context.createScriptProcessor(2048,1,1);
     capture.onaudioprocess=e=>add(e.inputBuffer.getChannelData(0))
    }
    input=context.createMediaStreamSource(stream);
    // The processor only reads samples and never writes to the output.
    // Keep a silent sink so browsers don't prune the capture graph.
    zero=context.createGain();zero.gain.value=0;
    input.connect(capture);capture.connect(zero);zero.connect(context.destination);
    return true
   }catch{disconnect();return false}
  }
  function start(){return closed?Promise.resolve(false):(started??=begin())}
  function cancel(source){
   source.onended=null;
   try{source.stop()}catch{}
   source.disconnect()
  }
  function silence(id){
   const q=outputs.get(id);if(!q)return;
   for(const source of q.nodes.keys())cancel(source);
   outputs.delete(id)
  }
  function enqueue(q,id,buffer,now){
   const at=q.next>=now+.003?q.next:now+.105;
   const source=context.createBufferSource();
   source.buffer=buffer;source.connect(context.destination);
   source.onended=()=>{
    source.disconnect();q.nodes.delete(source);
    if(!q.nodes.size&&outputs.get(id)===q)outputs.delete(id)
   };
   source.start(at);q.nodes.set(source,at);q.next=at+duration
  }
  function play(id,bytes){
   if(closed||!context||context.state==='closed'||!ArrayBuffer.isView(bytes)||
      bytes.BYTES_PER_ELEMENT!==1||bytes.length!==size||bytes[0]!==0xa1||
      bytes[1]>88||(bytes[size-1]&240))return false;
   try{
    const buffer=context.createBuffer(1,samples,rate);
    decode(bytes,buffer.getChannelData(0));
    const now=context.currentTime;
    const q=outputs.get(id)||{next:0,nodes:new Map()};
    // Network bursts normally contain 1–3 frames. Drop the oldest waiting
    // audio when far behind, while letting the current frame finish.
    if(q.next+duration>now+.65){
     q.next=0;
     const pending=[];
     for(const [node,at] of q.nodes){
      if(at>now){pending.push(node.buffer);cancel(node);q.nodes.delete(node)}
      else q.next=Math.max(q.next,at+duration)
     }
     // At most 160 ms playing + two retained frames + the new frame.
     for(const clip of pending.slice(-2))enqueue(q,id,clip,now)
    }
    enqueue(q,id,buffer,now);outputs.set(id,q);
    return true
   }catch{return false}
  }
  function stop(){
   closed=true;disconnect();
   for(const id of outputs.keys())silence(id)
  }
  return {start,play,silence,stop}
 }
 globalThis.PartyVoiceAudio={create}
})();
