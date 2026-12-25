// Spotlight engine, part 6 of 6: sound and touch. Everything is synthesised.
// A sound is a layered recipe: click for contact, body for weight, tail for
// space. The music stays with PartyFanfare; this only plays events.
(()=>{
 const S=globalThis.Spot,{clamp,rnd}=S,{min,max}=Math;
 let source=null,ctx,bus,noiseBuf,voices=0;const last=new Map();
 function bind(o){source=o}
 function ready(){
  if(!source||source.muted?.()||globalThis.document?.hidden)return null;
  const a=source.audio?.();if(!a||a.state==='closed')return null;
  if(a.state==='suspended')a.resume?.();
  if(a!==ctx){
   ctx=a;const comp=a.createDynamicsCompressor();
   comp.threshold.value=-17;comp.ratio.value=5;comp.attack.value=.002;comp.release.value=.14;
   bus=a.createGain();bus.gain.value=.62;bus.connect(comp);comp.connect(a.destination);
   const n=a.sampleRate*.6|0;noiseBuf=a.createBuffer(1,n,a.sampleRate);
   const d=noiseBuf.getChannelData(0);for(let i=0;i<n;i++)d[i]=rnd(-1,1)
  }
  return a
 }
 function out(t,len,vol,pan){
  const g=ctx.createGain();g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(max(.0002,vol),t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+len);
  if(pan&&ctx.createStereoPanner){const p=ctx.createStereoPanner();p.pan.value=clamp(pan,-.8,.8);g.connect(p);p.connect(bus)}else g.connect(bus);
  return g
 }
 function tone(t,{f=440,to=f,len=.15,vol=.1,type='sine',at=0,pan=0}){
  const o=ctx.createOscillator();o.type=type;t+=at;
  o.frequency.setValueAtTime(max(20,f),t);o.frequency.exponentialRampToValueAtTime(max(20,to),t+len);
  o.connect(out(t,len,vol,pan));o.start(t);o.stop(t+len+.02);voices++;o.onended=()=>voices--
 }
 function hiss(t,{f=1200,to=f,q=1,len=.12,vol=.1,type='bandpass',at=0,pan=0}){
  const b=ctx.createBufferSource(),k=ctx.createBiquadFilter();b.buffer=noiseBuf;t+=at;
  k.type=type;k.Q.value=q;k.frequency.setValueAtTime(max(30,f),t);k.frequency.exponentialRampToValueAtTime(max(30,to),t+len);
  b.connect(k);k.connect(out(t,len,vol,pan));b.start(t,rnd(.3));b.stop(t+len+.02);voices++;b.onended=()=>voices--
 }
 // Recipes receive (t, pitch, vol, pan). Add game sounds with define().
 const book={
  tick:(t,p,v,n)=>tone(t,{f:1500*p,to:900*p,len:.035,vol:.05*v,type:'triangle',pan:n}),
  whoosh:(t,p,v,n)=>{hiss(t,{f:420*p,to:2600*p,q:1.4,len:.2,vol:.16*v,pan:n});tone(t,{f:190*p,to:420*p,len:.14,vol:.05*v,pan:n})},
  thump:(t,p,v,n)=>{hiss(t,{f:2600,to:500,q:.7,len:.05,vol:.2*v,pan:n});tone(t,{f:210*p,to:48,len:.2,vol:.34*v,pan:n});tone(t,{f:96*p,to:40,len:.28,vol:.2*v,type:'triangle',pan:n})},
  smack:(t,p,v,n)=>{hiss(t,{f:3800,to:900,q:.6,len:.07,vol:.26*v,pan:n});tone(t,{f:380*p,to:90,len:.12,vol:.2*v,type:'triangle',pan:n})},
  pop:(t,p,v,n)=>{tone(t,{f:320*p,to:960*p,len:.07,vol:.15*v,pan:n});hiss(t,{f:3000,to:1500,len:.03,vol:.06*v,pan:n})},
  coin:(t,p,v,n)=>{tone(t,{f:988*p,len:.07,vol:.08*v,type:'triangle',pan:n});tone(t,{f:1319*p,len:.2,vol:.1*v,type:'triangle',at:.055,pan:n})},
  gem:(t,p,v,n)=>[0,4,7,12].forEach((k,i)=>tone(t,{f:660*p*2**(k/12),len:.24,vol:.065*v,type:'triangle',at:i*.045,pan:n})),
  bell:(t,p,v,n)=>{tone(t,{f:880*p,len:.6,vol:.09*v,pan:n});tone(t,{f:2217*p,len:.32,vol:.035*v,pan:n})},
  zap:(t,p,v,n)=>{for(let i=0;i<4;i++)hiss(t,{f:rnd(1800,5200),to:rnd(700,1600),q:3,len:.05,vol:.15*v,at:i*.032,pan:n});tone(t,{f:1300*p,to:70,len:.18,vol:.1*v,type:'sawtooth',pan:n})},
  boom:(t,p,v,n)=>{hiss(t,{f:1500,to:110,q:.4,len:.5,vol:.36*v,type:'lowpass',pan:n});tone(t,{f:120*p,to:31,len:.5,vol:.42*v,pan:n});hiss(t,{f:4200,to:1600,len:.05,vol:.16*v,pan:n})},
  splash:(t,p,v,n)=>{hiss(t,{f:900*p,to:3300,q:.8,len:.12,vol:.15*v,pan:n});hiss(t,{f:3000,to:480,q:.6,len:.34,vol:.13*v,at:.05,pan:n})},
  fail:(t,p,v,n)=>{tone(t,{f:330*p,to:196*p,len:.19,vol:.1*v,type:'triangle',pan:n});tone(t,{f:220*p,to:110*p,len:.3,vol:.1*v,type:'triangle',at:.12,pan:n})},
  warn:(t,p,v,n)=>{for(let i=0;i<2;i++)tone(t,{f:740*p,len:.075,vol:.07*v,type:'square',at:i*.11,pan:n})},
  win:(t,p,v)=>[0,4,7,12,16].forEach((k,i)=>tone(t,{f:523*p*2**(k/12),len:.36,vol:.09*v,type:'triangle',at:i*.07}))
 };
 // play(name,{pitch,vol,pan,gap}) — `gap` is the least time between repeats.
 function play(name,{pitch=1,vol=1,pan=0,gap=.045}={}){
  try{
   if(!ready()||!book[name]||voices>42)return false;
   const t=ctx.currentTime;if(t-(last.get(name)??-9)<gap)return false;
   last.set(name,t);book[name](t,pitch*rnd(.97,1.03),vol,pan);return true
  }catch{return false}
 }
 // Android phones buzz. iPhones ignore this call.
 const buzzes={tap:8,hit:[22],heavy:[34,24,18],win:[14,40,14,40,30],soft:5};
 function buzz(kind='tap'){
  if(source?.muted?.()||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)return;
  try{globalThis.navigator?.vibrate?.(buzzes[kind]??kind)}catch{}
 }
 S.audio={bind,play,buzz,tone,hiss,define(name,fn){if(book[name])throw Error('Duplicate sound '+name);book[name]=fn},names:()=>Object.keys(book)}
})();
