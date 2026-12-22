/* OffTask original score: analog synthwave / downtempo electro. No sampled songs. */
(()=>{'use strict';
// A game page reuses its persistent parent's mixer, including user gestures.
try{if(window.parent!==window&&window.parent.ArcadeSound){const shared=window.parent.ArcadeSound;window.ArcadeSound=shared;
 const bind=()=>{const hub=document.querySelector('#hub');if(hub){const b=document.createElement('button');b.dataset.arcAudio='';b.textContent='Audio';b.style.cssText='margin-left:auto;padding:10px 15px;color:#e5faff;background:#152d40;border:1px solid #527c90;border-radius:10px;font:inherit';(hub.querySelector('.hub-nav')||hub).append(b);}document.querySelectorAll('[data-arc-audio],#sound,#p-sound').forEach(b=>{b.textContent='Audio';b.setAttribute('aria-label','Music and sound settings');});document.addEventListener('click',e=>{if(e.target.closest('[data-arc-audio],#sound,#p-sound')){e.preventDefault();e.stopImmediatePropagation();shared.show();}},true);};
 for(const event of ['pointerdown','touchend','click','keydown'])document.addEventListener(event,shared.unlock,{passive:true});if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',bind);else bind();return;}}catch{}

const KEY='arcrush.audio.v2',POSITION='arcrush.audio.position';
let prefs={music:true,sfx:true,musicVolume:.52,sfxVolume:.8};try{Object.assign(prefs,JSON.parse(localStorage.getItem(KEY)||'{}'));}catch{}
const tracks=[
 {name:'Neon Motorway',bpm:112,root:45,chords:[0,5,8,3,0,8,5,10],hook:[12,19,15,14,12,7,10,14,12,19,22,19,15,14,10,7]},
 {name:'Velvet Circuit',bpm:102,root:42,chords:[0,8,3,10,5,8,0,10],hook:[19,15,12,10,7,10,12,14,15,19,22,19,14,12,10,12]},
 {name:'Afterimage',bpm:118,root:47,chords:[0,3,10,5,8,5,0,10],hook:[7,12,14,19,15,14,12,10,7,10,15,14,19,22,19,12]}
];
const BARS=144;let ctx,master,musicBus,sfxBus,echo,echoSend,noiseBuffer,timer=null,next=0,tick=0,trackIndex=0,cycle=0,unlocked=false,dialog,status;const cooldown={};
try{const p=JSON.parse(sessionStorage.getItem(POSITION)||'null');if(p){trackIndex=Math.max(0,Math.min(2,p.track|0));tick=Math.max(0,Math.min(BARS*16-1,p.tick|0));cycle=p.cycle|0;}}catch{}
const hz=n=>440*Math.pow(2,(n-69)/12),clamp=v=>Math.max(0,Math.min(1,Number(v)||0));
function save(){try{localStorage.setItem(KEY,JSON.stringify(prefs));}catch{}update();}
function checkpoint(){try{sessionStorage.setItem(POSITION,JSON.stringify({track:trackIndex,tick,cycle}));}catch{}}
function ramp(param,value,t){param.cancelScheduledValues(t);param.setTargetAtTime(value,t,.06);}
function levels(){if(!ctx)return;ramp(musicBus.gain,prefs.music?clamp(prefs.musicVolume)*.6:0,ctx.currentTime);ramp(sfxBus.gain,prefs.sfx?clamp(prefs.sfxVolume):0,ctx.currentTime);}
function playbackSession(){try{if(window.navigator?.audioSession)window.navigator.audioSession.type='playback';}catch{}}
function boot(){playbackSession();if(!ctx){const AC=window.AudioContext||window.webkitAudioContext;if(!AC)throw Error('Audio is not supported in this browser.');ctx=new AC();ctx.onstatechange=()=>{if(ctx.state==='running'&&!document.hidden){unlocked=true;if(next<ctx.currentTime)next=ctx.currentTime+.06;if(!timer)timer=setInterval(schedule,50);schedule();}update();};master=ctx.createGain();master.gain.value=.72;const limiter=ctx.createDynamicsCompressor();limiter.threshold.value=-16;limiter.knee.value=18;limiter.ratio.value=6;limiter.attack.value=.004;limiter.release.value=.2;master.connect(limiter).connect(ctx.destination);
 musicBus=ctx.createGain();sfxBus=ctx.createGain();musicBus.connect(master);sfxBus.connect(master);echo=ctx.createDelay(2);echo.delayTime.value=.375;const feedback=ctx.createGain(),low=ctx.createBiquadFilter();low.type='lowpass';low.frequency.value=2300;feedback.gain.value=.24;echo.connect(low).connect(feedback).connect(echo);echoSend=ctx.createGain();echoSend.gain.value=.22;low.connect(echoSend).connect(musicBus);
 noiseBuffer=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate);const d=noiseBuffer.getChannelData(0);let seed=11939;for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;d[i]=seed/2147483648-1;}levels();next=ctx.currentTime+.06;}
 return ctx;
}
async function unlock(){try{boot();if(document.hidden)return;if(ctx.state!=='running')await ctx.resume();unlocked=ctx.state==='running';if(unlocked){if(next<ctx.currentTime)next=ctx.currentTime+.06;if(!timer)timer=setInterval(schedule,50);schedule();}update();}catch(e){if(status)status.textContent='Tap Enable audio to retry.';}}
function voice(n,t,dur,vol,type='triangle',bus=musicBus,cutoff=3500,wet=false){const o=ctx.createOscillator(),a=ctx.createGain(),f=ctx.createBiquadFilter();o.type=type;o.frequency.value=hz(n);f.type='lowpass';f.frequency.value=cutoff;const attack=type==='sawtooth'&&dur>1?.22:.008;a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(Math.max(.0002,vol),t+attack);a.gain.exponentialRampToValueAtTime(.0001,t+Math.max(attack+.02,dur));o.connect(f).connect(a).connect(bus);if(wet)a.connect(echo);o.start(t);o.stop(t+dur+.04);o.onended=()=>{o.disconnect();f.disconnect();a.disconnect();};}
function sweep(freq,end,t,dur,vol,type='sine',bus=sfxBus){const o=ctx.createOscillator(),a=ctx.createGain();o.type=type;o.frequency.setValueAtTime(freq,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,end),t+dur);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(vol,t+.004);a.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(a).connect(bus);o.start(t);o.stop(t+dur+.02);o.onended=()=>{o.disconnect();a.disconnect();};}
function noise(t,dur,cutoff,vol,bus=sfxBus,type='bandpass'){const s=ctx.createBufferSource(),f=ctx.createBiquadFilter(),a=ctx.createGain();s.buffer=noiseBuffer;f.type=type;f.frequency.value=cutoff;a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.0001,t+dur);s.connect(f).connect(a).connect(bus);s.start(t);s.stop(t+dur+.01);s.onended=()=>{s.disconnect();f.disconnect();a.disconnect();};}
// Nine sixteen-bar chapters: intro, groove, hook, variation, breakdown, rebuild,
// chorus, extended solo and outro. The next composition follows without a gap.
function step(t){const tr=tracks[trackIndex],bar=Math.floor(tick/16),s=tick%16,section=Math.floor(bar/16),beat=60/tr.bpm,root=tr.root+tr.chords[Math.floor(bar/4)%8],beatBar=beat*4;
 const drums=(section!==0||bar>=1)&&section!==4&&!(section===8&&bar%16>7),lead=[0,2,3,6,7].includes(section),energy=section===6||section===7;
 if(s===0&&bar%2===0){[0,7,10,14].forEach((n,i)=>voice(root+12+n,t,beatBar*2-.08,.024,'sawtooth',musicBus,900+section*100+i*120,true));}
 if(drums){if(s%4===0)sweep(148,39,t,.22,.34,'sine',musicBus);if(s===4||s===12){noise(t,.13,1900,.115,musicBus);sweep(180,95,t,.08,.07,'triangle',musicBus);}if(s%2===0||energy&&s===15)noise(t+(s%4===2?.015:0),s===14?.12:.035,6800,s%4===2?.055:.028,musicBus,'highpass');if(bar%8===7&&s>=14)noise(t,.045,2500,.07,musicBus);}
 if(section!==0&&section!==4&&section!==8||section===8&&bar%16<8){if([0,3,6,8,10,14].includes(s))voice(root+(s===14?7:0),t,beat*(s===0?.65:.38),.14,'sawtooth',musicBus,520+(s%4)*100);}
 if(section!==4&&s%2===0){const arp=[0,7,12,10,14,7,12,19];voice(root+12+arp[(s/2+bar+cycle)%8],t,beat*.7,lead?.025:.04,'triangle',musicBus,2800,true);}
 if(lead&&s%2===0){const phrase=(Math.floor(bar/2)+cycle)%4;const note=tr.hook[((bar%2)*8+s/2+phrase*2)%16];if(!(bar%4===3&&s>9))voice(tr.root+note+12+(section===7&&bar%4===2?12:0),t+.012,beat*(s===12?1.4:.8),.075,'triangle',musicBus,4200,true);}
 if((section===0||section===4||section===8)&&s===8&&bar%2===0)voice(root+31,t,beat*3,.055,'sine',musicBus,3000,true);
 if(s===0&&bar%16===0&&section>0)noise(t,1.25,4200,.035,musicBus,'highpass');
 tick++;if(tick>=BARS*16){tick=0;trackIndex=(trackIndex+1)%tracks.length;if(trackIndex===0)cycle++;update();}if(tick%32===0)checkpoint();return beat/4;
}
function schedule(){if(!ctx||ctx.state!=='running'||document.hidden||!prefs.music)return;if(next<ctx.currentTime-.2)next=ctx.currentTime+.03;let n=0;while(next<ctx.currentTime+.16&&n++<12)next+=step(next);}
function play(kind,isMuted=false){if(isMuted||!prefs.sfx||document.hidden)return;try{boot();unlock();if(ctx.state!=='running')return;const t=ctx.currentTime;if(t-(cooldown[kind]??-10)<.045)return;cooldown[kind]=t;
 if(kind.startsWith('bloom-')){
  const event=kind.slice(6),notes={frost:[1175,1568,1976],gust:[880,587,440],twins:[660,990],heal:[523,784],pip:[988],lumi:[740,1109],poppy:[330,196],drop:[1047,1568,1319],start:[523,659,784],pop:[587,880],chip:[1319],tap:[392],free:[880,1175,1047],move:[494],merge:[659,784,988,1319],boss:[262,196,262],hurt:[392,294],miss:[659,494,330],evolve:[523,659,784,1047,1319,1568],won:[523,659,784,1047,988,1175,1568],lost:[494,440,392,262]}[event];
  if(!notes)return;
  const tiny=['chip','tap','move','pip','lumi','poppy','heal','frost','gust'].includes(event),delay=notes.length>4?.095:.065;
  notes.forEach((f,i)=>{const at=t+i*delay;
   sweep(f*(event==='chip'?1.03:.79),f*1.12,at,tiny?.095:.164,tiny?.05:.12);
   if(!tiny)sweep(f*2,f*1.98,at+.02,.25,.026);
  });
  if(['merge','free','evolve','won'].includes(event)){const at=t+delay*notes.length;sweep(720,1320,at,.09,.09);sweep(1140,790,at+.08,.14,.08);}
  return;
 }
 if(kind==='shoot'||kind==='disc'){sweep(210,65,t,.12,.22,'triangle');noise(t,.11,1400,.1);}
 else if(kind==='board'||kind==='bounce'){sweep(145,44,t,.17,.32);noise(t,.04,800,.16);}
 else if(kind==='bag'){noise(t,.11,700,.25);sweep(95,40,t,.09,.16);}
 else if(kind==='net'){sweep(230,75,t,.17,.22,'triangle');noise(t,.065,1700,.13);}
 else if(kind==='rim'||kind==='cup'){sweep(170,68,t,.12,.23);[710,1160,1860].forEach((f,i)=>sweep(f,f*.98,t,.2-i*.03,.065/(i+1),'triangle'));noise(t,.035,2800,.13);}
 else if(kind==='golf'||kind==='putt'){noise(t,kind==='putt'?.025:.065,kind==='putt'?1900:3400,.2);sweep(kind==='putt'?920:1700,kind==='putt'?410:520,t,.075,.16,'triangle');sweep(160,70,t,.06,.12);}
 else if(kind==='swish'||kind==='hole'){noise(t,.2,3300,.2);[72,79,84,88].forEach((n,i)=>voice(n,t+i*.045,.27,.09,'triangle',sfxBus));}
 else if(kind==='block'||kind==='miss'){sweep(125,42,t,.17,.19);noise(t,.055,550,.14);}
 else if(kind==='end'){[64,67,71,76].forEach((n,i)=>voice(n,t+i*.1,.5,.1,'triangle',sfxBus));}
 else{[57,64,69,76].forEach((n,i)=>voice(n,t+i*.06,.3,.09,'triangle',sfxBus));}
 }catch{}}
function update(){document.querySelectorAll('[data-arc-audio],#sound,#p-sound').forEach(b=>{b.textContent=prefs.music||prefs.sfx?'Audio':'Audio off';b.setAttribute('aria-label','Music and sound settings');});if(status)status.textContent=unlocked&&ctx?.state==='running'?(prefs.music?'Now playing · '+tracks[trackIndex].name:'Music paused'):'Tap Enable audio to start';}
async function enableAudio(){prefs.music=true;prefs.sfx=true;prefs.musicVolume=Math.max(.65,clamp(prefs.musicVolume));prefs.sfxVolume=Math.max(.8,clamp(prefs.sfxVolume));levels();save();await unlock();if(ctx?.state==='running'){cooldown.start=-10;play('start');}for(const key of ['music','sfx']){const check=document.getElementById('audio-'+key),slider=document.getElementById('audio-'+key+'-volume');if(check)check.checked=prefs[key];if(slider)slider.value=prefs[key+'Volume']*100;}}
function show(){unlock();if(!dialog){dialog=document.createElement('dialog');dialog.id='arc-audio-dialog';dialog.innerHTML='<form method="dialog"><button class="audio-close" aria-label="Close audio settings">Close</button></form><h2>Neon radio</h2><p id="audio-status" role="status"></p><button id="audio-enable">Start music &amp; test sound</button><label><input id="audio-music" type="checkbox"> Music</label><label class="audio-slider">Music volume<input id="audio-music-volume" aria-label="Music volume" type="range" min="0" max="100"></label><label><input id="audio-sfx" type="checkbox"> Sound effects</label><label class="audio-slider">Effects volume<input id="audio-sfx-volume" aria-label="Effects volume" type="range" min="0" max="100"></label><button id="audio-next">Next track</button><p class="audio-caption">Three original synth tracks · about 15 minutes per rotation. Evolving drums, warm bass, delayed melodies and ambient breakdowns.</p>';document.body.append(dialog);status=document.getElementById('audio-status');document.getElementById('audio-enable').onclick=enableAudio;for(const key of ['music','sfx']){const check=document.getElementById('audio-'+key),slider=document.getElementById('audio-'+key+'-volume');check.checked=prefs[key];slider.value=clamp(prefs[key+'Volume'])*100;check.onchange=()=>{prefs[key]=check.checked;levels();save();unlock();};slider.oninput=()=>{prefs[key+'Volume']=slider.value/100;levels();save();};}document.getElementById('audio-next').onclick=()=>{trackIndex=(trackIndex+1)%tracks.length;tick=0;next=ctx.currentTime+.18;checkpoint();update();};}update();if(!dialog.open)dialog.showModal();}
function mount(){const style=document.createElement('style');style.textContent='#arc-audio-dialog{box-sizing:border-box;width:min(90vw,380px);max-height:88dvh;overflow:auto;background:#0c1728;color:#effaff;border:1px solid #70dfed;border-radius:20px;padding:24px;font:16px system-ui;box-shadow:0 20px 80px #000a}#arc-audio-dialog::backdrop{background:#020610bb}#arc-audio-dialog h2{font-size:26px;margin:8px 0}#arc-audio-dialog p{line-height:1.5;color:#b8d4e2}#arc-audio-dialog label{display:flex;align-items:center;gap:12px;margin:18px 0 10px}#arc-audio-dialog input{accent-color:#69e4ed}#arc-audio-dialog input[type=checkbox]{width:22px;height:22px}#arc-audio-dialog .audio-slider{display:grid;font-size:14px;margin:8px 0 24px}#arc-audio-dialog input[type=range]{width:100%;min-height:28px}#arc-audio-dialog button,[data-arc-audio]{font:inherit;color:#e5faff;background:#152d40;border:1px solid #527c90;padding:10px 15px;border-radius:10px;cursor:pointer}#arc-audio-dialog .audio-close{float:right}#arc-audio-dialog .audio-caption{font-size:13px}';document.head.append(style);
 const hub=document.querySelector('#hub')||document.querySelector('.hub');if(hub){const b=document.createElement('button');b.dataset.arcAudio='';b.style.cssText='margin-left:auto';const nav=hub.querySelector('.hub-nav');if(nav)nav.append(b);else hub.prepend(b);}
 update();document.addEventListener('click',e=>{if(e.target.closest('[data-arc-audio],#sound,#p-sound')){e.preventDefault();e.stopImmediatePropagation();show();}},true);
}
document.addEventListener('pointerdown',unlock,{passive:true});document.addEventListener('touchend',unlock,{passive:true});document.addEventListener('click',unlock,{passive:true});document.addEventListener('keydown',unlock,{passive:true});document.addEventListener('visibilitychange',()=>{if(document.hidden){checkpoint();if(timer){clearInterval(timer);timer=null;}ctx?.suspend().catch(()=>{});}else if(unlocked)unlock();});window.addEventListener('pagehide',checkpoint);if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
window.ArcadeSound={play,unlock,show,enableAudio,tracks:tracks.map(t=>({name:t.name,seconds:BARS*4*60/t.bpm})),setPreferences(values){for(const k of ['music','sfx'])if(typeof values[k]==='boolean')prefs[k]=values[k];for(const k of ['musicVolume','sfxVolume'])if(k in values)prefs[k]=clamp(values[k]);levels();save();},getState(){return{...prefs,track:tracks[trackIndex].name,tick,state:ctx?.state||'locked'};}};
})();
