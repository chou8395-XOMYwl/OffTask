import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const src=readFileSync('public/party-voice-audio.js','utf8');
function setup(hz=48000,kind='script'){
 const packets=[],clips=[],nodes=[],track={enabled:true,muted:false,readyState:'live'};
 let process,blob,cleaned=0,loads=0;
 function node(tag,props={}){
  const n={tag,connect(next){this.destination=next},disconnect(){this.disconnected=true},...props};
  nodes.push(n);return n
 }
 const stream={getAudioTracks:()=>[track]};
 const context={
  currentTime:5,sampleRate:hz,state:'running',destination:{},
  createScriptProcessor(len,ins,outs){
   assert.equal(ins,1);assert.equal(outs,1);
   const n=node('script');
   process=data=>n.onaudioprocess({inputBuffer:{getChannelData:()=>data}});
   return n
  },
  createMediaStreamSource(s){assert.equal(s,stream);return node('mic')},
  createGain(){return node('sink',{gain:{value:1}})},
  createBuffer(channels,samples,sampleRate){
   assert.equal(channels,1);assert.equal(samples,2560);assert.equal(sampleRate,16000);
   const values=new Float32Array(samples);
   return {getChannelData:()=>values}
  },
  createBufferSource(){
   const n=node('speaker',{start(t){this.at=t},stop(){this.stopped=true}});
   clips.push(n);return n
  }
 };
 const env={Blob,URL:{createObjectURL(b){blob=b;return 'blob:audio'},revokeObjectURL(){cleaned++}}};
 if(kind!=='script'){
  let Processor;
  context.audioWorklet={async addModule(){
   loads++;
   if(kind==='denied')throw new Error('unsupported');
   runInNewContext(await blob.text(),{
    sampleRate:hz,AudioWorkletProcessor:class{constructor(){this.port={}}},
    registerProcessor(name,fn){Processor=fn}
   })
  }};
  env.AudioWorkletNode=class{
   constructor(){
    const p=new Processor();
    const port={postMessage(){p.port.onmessage()},close(){this.closed=true}};
    p.port.postMessage=data=>port.onmessage?.({data});
    process=data=>p.process([[data]]);
    return node('worklet',{port})
   }
  }
 }
 runInNewContext(src,env);
 const create=()=>env.PartyVoiceAudio.create({context,stream,send:b=>packets.push(b)});
 return {api:create(),create,track,clips,nodes,context,packets,get loads(){return loads},get cleaned(){return cleaned},
  feed(data){const block=kind==='worklet'?128:2048;for(let i=0;i<data.length;i+=block)process(data.subarray(i,i+block))}
 }
}
// Vary pitch and envelope, as in a sequence of voiced syllables.
function voice(t){
 const angle=2*Math.PI*(164*t+19*t*t);
 const f=Math.sin(angle)+.5*Math.sin(3*angle)+.3*Math.sin(7*angle)+.1*Math.sin(15*angle);
 return (.28+.19*Math.sin(2*Math.PI*4.4*t))*f
}
for(const [hz,kind] of [[48000,'worklet'],[44100,'script'],[96000,'denied'],[16000,'script']]){
 const {api,feed,track,clips,context,nodes,packets}=setup(hz,kind);
 assert(await api.start());assert(await api.start());
 assert.equal(nodes.filter(n=>n.tag==='mic').length,1);
 assert.equal(nodes.find(n=>n.tag==='sink').gain.value,0);
 const silence=new Float32Array(.16*hz);
 feed(silence);assert.equal(packets.length,0);
 const speech=Float32Array.from({length:.48*hz},(_,i)=>voice(i/hz));
 feed(speech);
 assert.equal(packets.length,3);
 assert(packets.every(b=>b.byteLength===1284));
 // Decode only the third packet with no predictive state from earlier audio.
 assert(api.play('A',packets[2]));
 const pcm=clips[0].buffer.getChannelData(0);
 let noise=0,power=0;
 for(let i=0;i<pcm.length;i++){
  const ref=voice(.32+(i+.5)/16000-.5/hz);
  noise+=(pcm[i]-ref)**2;power+=ref**2
 }
 assert(10*Math.log10(power/noise)>23,'Insufficient speech fidelity');
 assert(Math.abs(clips[0].at-context.currentTime-.105)<1e-6);
 assert(api.play('A',packets[0]));assert(api.play('A',packets[1]));
 assert(Math.abs(clips[2].at-clips[0].at-.32)<1e-6);
 const badHeader=packets[0].slice();badHeader[1]=89;
 const badBody=packets[0].slice();badBody[badBody.length-1]|=128;
 for(const invalid of [null,{},'bad',packets[0].subarray(1),new Uint8Array(1284),badHeader,badBody]){
  assert.equal(api.play('B',invalid),false)
 }
 assert.equal(clips.length,3);
 context.currentTime+=.125;
 for(let i=0;i<20;i++)assert(api.play('A',packets[0]));
 assert(!clips[0].stopped);
 assert(clips.every(c=>c.at+.16<=context.currentTime+.65));
 assert(clips.filter(c=>!c.stopped).length<=4);
 assert(api.play('B',packets[0]));
 api.silence('A');
 assert(clips.slice(0,-1).every(c=>c.stopped&&c.disconnected));
 assert(!clips.at(-1).stopped);
 feed(silence);feed(silence);feed(silence);assert.equal(packets.length,5);
 track.enabled=false;feed(speech);assert.equal(packets.length,5);
 track.enabled=true;track.muted=true;feed(speech);assert.equal(packets.length,5);
 track.muted=false;feed(speech);assert.equal(packets.length,8);
 api.stop();api.stop();
 assert.equal(context.state,'running');assert.equal(track.readyState,'live');assert(track.enabled);
 assert(nodes.every(n=>n.disconnected));
 assert.equal(api.play('A',packets[0]),false);
 if(kind==='worklet'){
  assert(nodes.find(n=>n.tag==='worklet').port.closed);
  feed(speech);assert.equal(packets.length,8)
 }
}
{
 const s=setup(48000,'worklet');
 const pending=s.api.start();s.api.stop();assert.equal(await pending,false);
 assert(!s.nodes.length);assert.equal(s.cleaned,1);
 const again=s.create();assert(await again.start());assert.equal(s.loads,1);
 again.stop()
}
console.log('Voice audio passed independent 160 ms codec frames, speech fidelity at four sample rates, worklet fallback, mute, silence, bounded playback and cleanup.');
