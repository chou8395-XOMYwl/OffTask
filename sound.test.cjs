const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
let starts=0,scheduled=[],audio,interval,cleared=0;const handlers={};
const param=()=>({value:0,setValueAtTime(v,t){assert(Number.isFinite(v)&&Number.isFinite(t));},exponentialRampToValueAtTime(v,t){assert(v>0&&Number.isFinite(t));},cancelScheduledValues(){},setTargetAtTime(){}});
const unit=()=>({gain:param(),frequency:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param(),delayTime:param(),connect(){return this;},disconnect(){},start(t){assert(Number.isFinite(t));starts++;scheduled.push(t);},stop(){}});
class Audio{constructor(){audio=this;this.currentTime=0;this.sampleRate=8000;this.state='suspended';}resume(){this.state='running';return Promise.resolve();}suspend(){this.state='suspended';return Promise.resolve();}createGain(){return unit();}createDelay(){return unit();}createDynamicsCompressor(){return unit();}createOscillator(){return unit();}createBiquadFilter(){return unit();}createBufferSource(){return unit();}createBuffer(_,n){return{getChannelData:()=>new Float32Array(n)};}}
const storage=()=>{const values={};return{getItem:k=>values[k],setItem:(k,v)=>values[k]=v};};
const document={hidden:false,readyState:'loading',addEventListener:(k,f)=>handlers[k]=f,querySelectorAll:()=>[],getElementById:()=>null};
const context={window:{navigator:{audioSession:{type:'auto'}},AudioContext:Audio,addEventListener:(k,f)=>handlers[k]=f},document,localStorage:storage(),sessionStorage:storage(),setInterval:f=>(interval=f,1),clearInterval:()=>{cleared++;interval=null;}};
vm.createContext(context);vm.runInContext(fs.readFileSync('public/sound.js','utf8'),context);const S=context.window.ArcadeSound;
(async()=>{
assert.equal(starts,0,'no autoplay before gesture');await S.unlock();assert.equal(audio.state,'running');assert.equal(context.window.navigator.audioSession.type,'playback');assert(handlers.touchend&&handlers.click);assert(starts>0,'music starts on unlock');
for(const kind of ['shoot','board','rim','swish','block','miss','start','end','bag','net','cup','disc','golf','putt','hole']){audio.currentTime+=1;const before=starts;S.play(kind);assert(starts>before,kind);}
let before=starts;S.play('shoot',true);assert.equal(starts,before);S.setPreferences({music:false,sfx:false});before=starts;audio.currentTime+=1;interval();S.play('rim');assert.equal(starts,before,'both muted');
S.setPreferences({music:true,sfx:false});await S.unlock();before=starts;audio.currentTime+=.2;interval();assert(starts>before,'music independent of effects');before=starts;S.play('golf');assert.equal(starts,before);
S.setPreferences({sfx:true});const seen=new Set();for(let i=0;i<6000;i++){audio.currentTime+=.16;interval();seen.add(S.getState().track);}assert.equal(seen.size,3,'all three full arrangements play');assert(S.tracks.every(t=>t.seconds>290));assert(S.tracks.reduce((v,t)=>v+t.seconds,0)>930);assert(scheduled.every(Number.isFinite));
document.hidden=true;handlers.visibilitychange();assert.equal(audio.state,'suspended');assert.equal(interval,null);assert(cleared);document.hidden=false;handlers.visibilitychange();await new Promise(resolve=>setImmediate(resolve));assert.equal(audio.state,'running');assert(interval);handlers.pagehide();assert(context.sessionStorage.getItem('arcrush.audio.position'));
assert.equal(JSON.parse(context.localStorage.getItem('arcrush.audio.v2')).sfx,true);
S.setPreferences({music:false,sfx:false,musicVolume:0,sfxVolume:0});await S.enableAudio();assert(S.getState().music&&S.getState().sfx);assert(S.getState().musicVolume>=.65);audio.state='interrupted';await handlers.touchend();assert.equal(audio.state,'running');
console.log('Passed: first-gesture unlock; 15 effect cues; independent persistent music/SFX settings; all three 5-minute arrangements; finite scheduling; background suspend/resume; navigation position saved.');
})().catch(e=>{console.error(e);process.exitCode=1;});
