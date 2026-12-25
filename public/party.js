(()=>{
'use strict';
const $=id=>document.getElementById(id),C=PartyCore,bar=$('bar'),dialog=$('dialog'),hud=$('hud'),panel=$('panel'),guide=$('guide'),ctx=guide.getContext('2d');
const params=new URLSearchParams(location.search),urlCode=(params.get('room')||'').toUpperCase();
let key=sessionStorage.getItem('party-key')||crypto.randomUUID();sessionStorage.setItem('party-key',key);
let name=localStorage.getItem('party-name')||localStorage.getItem('arcrush.nickname')||'',char=Number(localStorage.getItem('party-char')||0);
const setKey=value=>{key=value;sessionStorage.setItem('party-key',key)};
const cast=[0,11,13,6].map(char=>({name:C.names[char],char})),icons=C.icons;
let scene,state,solo,code='',offset=0,command=false,renderKey='',muted=localStorage.getItem('party-mute')==='1',audio,timer,toastTimer,simulation,locked,attempt=0;
const now=()=>Date.now()+offset;
const esc=s=>String(s??'').replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const btn=(a,t,c='',attr='')=>'<button class="'+c+'" data-do="'+a+'" '+attr+'>'+t+'</button>';
const pill=t=>'<span class="pill">'+t+'</span>';
function chime(notes=[584,775],volume=.06){
 if(muted)return;
 try{
  audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();
  notes.forEach((f,i)=>{let o=audio.createOscillator(),g=audio.createGain(),a=audio.currentTime+i*.075;
   o.type='sine';o.frequency.setValueAtTime(f,a);o.frequency.exponentialRampToValueAtTime(f*1.21,a+.07);
   g.gain.setValueAtTime(.001,a);g.gain.exponentialRampToValueAtTime(volume,a+.01);g.gain.exponentialRampToValueAtTime(.0001,a+.189);
   o.connect(g);g.connect(audio.destination);o.start(a);o.stop(a+.2);
  })
 }catch{}
}
function raspberry(){
 if(muted)return;
 chime([96,57,44],.085);
 if(!audio)return;
 const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
 osc.type='triangle';
 for(let i=0;i<18;i++){
  osc.frequency.linearRampToValueAtTime(130-i*4+(i%2?37:-27),t+i*.027);
  gain.gain.linearRampToValueAtTime(.09+(i%2)*.07,t+i*.027)
 }
 gain.gain.exponentialRampToValueAtTime(.001,t+.53);
 osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+.54)
}
function sound(){
 $('partySound').innerHTML='<svg viewBox="0 0 24 24"><path d="M3 9h4l6-5v16l-6-5H3Z"/><path stroke="white" stroke-linecap="round" stroke-width="2" fill="none" d="'+(muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14')+'"/></svg>';
 $('partySound').setAttribute('aria-label',muted?'Enable effects':'Mute effects');
}
$('partySound').onclick=()=>{muted=!muted;if(muted)fanfare?.silence?.();localStorage.setItem('party-mute',+muted);sound();chime()};
function toast(msg){
 $('toast').hidden=false;$('toast').textContent=msg;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,3100)
}
function modal(html){
 dialog.innerHTML=html+'<p class="error" role="alert"></p>';if(!dialog.open)dialog.showModal()
}
const cancel=btn('close','Back'),gates=$('gates'),skills=$('skills'),hint=$('hint'),world=$('world'),pad=$('pad'),bpad=pad.firstElementChild;
let drag=null,stick=null,keys={},axis=[0,0],pending=[],localMoves={},lastAxis='0,0',lastSent=0,seq=0,epoch=0,motion=null,driveTimer,draw=[],recipe=[],settings={mode:'vote',rounds:8},portraitSheet;
let traffic=C.traffic.create(),sentAxis=axis;
const fanfare=globalThis.PartyFanfare?.create({$,muted:()=>muted,audio:()=>audio,face,esc,
 sheet:()=>portraitSheet});
// Character select normally prepares the portraits. A TV skips that
// step. Warm its sheet between frames, never during the five beats.
let portraitsQueued=false;
function preparePortraits(){
 if(portraitSheet||portraitsQueued||!scene?.headshots)return;
 portraitsQueued=true;
 const prepare=()=>{
  portraitsQueued=false;
  if(!state||!(state.phase==='lobby'||state.phase==='intro'&&state.until-now()>C.countdownMs+1800))return;
  try{portraitSheet??=scene.headshots()}catch{}
 };
 if(window.requestIdleCallback)window.requestIdleCallback(prepare,{timeout:850});
 else setTimeout(prepare,80)
}
const screenLink=globalThis.PartyScreen?.create({$,btn,dialog,modal,cancel,esc,remote,send,sync,toast,getState:()=>state,getKey:()=>key,setKey,signup,sound:()=>muted});
let directState={connected:0,total:0};
function showDirect(v){
 directState=v;
 const el=$('directStatus');
 if(el)el.textContent=v.connected?'Direct play · '+v.connected+' connected':
  v.linking?'Connecting directly…':v.total?'Playing via the room server':''
}
async function directExchange(payload){
 if(payload.id!==directSeat?.id||directSeat.key!==key||state?.partyMode!=='remote'||document.hidden)throw Error('Session changed');
 const res=await fetch('/api/party/direct',{method:'POST',headers:{'content-type':'application/json'},
  body:JSON.stringify({...payload,key,code}),signal:AbortSignal.timeout(4200)});
 if(!res.ok)throw Error('Direct play unavailable');
 return res.json()
}
const feedback=globalThis.PartyFeedback?.create({send:data=>remote('link',data),clock:now,getMotion:()=>motion,
 directExchange,directChange:showDirect,allowDirect:id=>!document.hidden&&!trial&&!solo&&directSeat?.id===id&&directSeat.key===key,
 wantsPreview:()=>!!state&&!padOnly(state)});
const modes=globalThis.PartyModes;
let hostMode='couch';
async function exchange(payload){
 const res=await fetch('/api/party/voice',{
  method:'POST',headers:{'content-type':'application/json'},keepalive:payload.op==='leave',
  body:JSON.stringify({...payload,key,code}),signal:AbortSignal.timeout(8000)
 });
 const value=await res.json();
 if(!res.ok)throw Object.assign(Error(value.error),{status:res.status});
 return value
}
const voice=globalThis.PartyVoice?.create({$,esc,face,toast,exchange,
 sheet:()=>{try{portraitSheet??=scene?.headshots?.()}catch{}return portraitSheet},
 onOpen(){if(state?.world){keys={};resetStick();setAxis(0,0)}drag=null}
});
const facePosition=k=>(k%5)*25+'% '+Math.floor(k/5)*100/3+'%';
function cards(action,taken=[]){
 try{portraitSheet??=scene.headshots?.()}catch{}
 if(portraitSheet)dialog.style.setProperty('--faces','url('+portraitSheet+')');
 return '<div class="roster">'+C.names.map((n,i)=>{
  const paint=window.PartyArt?.colors?.[i];
  const accent=paint==null?'#a962ff':'#'+paint.toString(16).padStart(6,'0');
  const face='<span aria-hidden="true" style="background-position:'+facePosition(i)+'">'+(portraitSheet?'':icons[i])+'</span>';
  return btn(action+i,face+n,'','type="button" style="--paint:'+accent+'" aria-pressed="'+(i===char)+'" '+(taken.includes(i)?'disabled':''))
 }).join('')+'</div>'
}
function updateSeats(taken){
 const buttons=dialog.querySelectorAll('.roster button');if(!buttons.length)return;
 if(taken.length>=12)char=-1;
 else if(char<0||taken.includes(char))char=C.names.findIndex((n,i)=>!taken.includes(i));
 buttons.forEach((b,i)=>{b.disabled=taken.length>=12||taken.includes(i);b.setAttribute('aria-pressed',i===char)});
 const field=dialog.querySelector('[name=nickname]');if(field)field.placeholder=C.names[char]||'Party full'
}
function signup(join=false,prefill='',playHere=false){
 if(char<0||!C.names[char])char=0;
 const seatKey=playHere?crypto.randomUUID():null;
 const notice=playHere?'<p>Keep room <b>'+esc(code)+'</b> and host from this device. It will show your controls and private answers. Stop mirroring first.</p>':'';
 modal('<h2>'+(playHere?'Host &amp; play here':join?'Join a party':modes?.label(hostMode)||'Host a party')+'</h2>'+notice+'<div id="joiningMode"></div><div id="resumeOffer">'+(join&&prefill?screenLink?.offer(prefill)||'':'')+'</div><form id="signup"><div class="fields">'+
 (join?'<label>Room code<input autocomplete="off" name="room" maxlength="4" autocapitalize="characters" style="text-transform:uppercase" placeholder="BOOP" required value="'+esc(prefill)+'"></label>':'')+
 '<label>Nickname<input name="nickname" maxlength="14" autocomplete="off" placeholder="'+C.names[char]+'" value="'+esc(name)+'"></label></div>'+cards('pick')+
 (join||!playHere&&hostMode==='remote'?'<small id="directNotice">Remote connects players directly for faster movement. Other players may see your IP address.</small>':'')+
 '<button class="gold">'+(playHere?'Join as host':join?'Join party':'Open room')+'</button></form><div style="margin-top:14px">'+cancel+'</div>');
 if(playHere)updateSeats(state.people.map(p=>p.char));
 if(join){
  const box=$('signup').elements.room;
  const refresh=()=>{const code=box.value.trim().toUpperCase();
   $('resumeOffer').innerHTML=/^[A-Z0-9]{4}$/.test(code)?screenLink?.offer(code)||'':'';
   const note=$('joiningMode');
   if(note)note.textContent='';
   if($('directNotice'))$('directNotice').hidden=false;
   if(code.length===4)remote('seats',{code}).then(r=>{
    if(!$('signup')||!box.isConnected||box.value.trim().toUpperCase()!==code)return;
    updateSeats(r.taken);
    const tv=modes?.localTV(code,params);
    if($('directNotice'))$('directNotice').hidden=r.partyMode!=='remote';
    if(note&&r.partyMode)note.textContent=modes.label(r.partyMode)+(r.partyMode==='hybrid'?(tv?' · TV '+tv:' · Play on your phone'):'')
   }).catch(()=>{});else updateSeats([])};
  box.oninput=refresh;refresh()
 }
 $('signup').onsubmit=e=>{
  e.preventDefault();const form=e.target.elements;
  if(char<0)return dialog.querySelector('.error').textContent='This room is full.';
  name=form.nickname.value.trim();localStorage.setItem('party-name',name);localStorage.setItem('party-char',char);
  if(playHere)return send('playHere',{displayKey:key,key:seatKey,name,char,strict:true});
  if(!command)setKey(crypto.randomUUID());
  const roomCode=form.room?.value.trim().toUpperCase();
  const options=join?{screenId:modes?.localTV(roomCode,params)||0}:{partyMode:hostMode};
  send(join?'join':'create',{code:roomCode,name,char,strict:true,...options});
 }
}
// A shared link always starts on the phone in Hybrid. Only the TV's QR
// knows its local number and never contains the private pairing PIN.
const inviteURL=s=>modes?.link(location.origin,code,s)||location.origin+'/party.html?room='+code;
function qr(el,s=state){
 const q=new PartyQR(-1,0);q.addData(inviteURL(s));q.make();const n=q.getModuleCount(),u=6;
 el.width=el.height=(n+8)*u;let c=el.getContext('2d');c.fillStyle='white';c.fillRect(0,0,el.width,el.height);c.fillStyle='#210742';
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))c.fillRect((j+4)*u,(i+4)*u,u,u);
}
function invite(){
 const s=state,display=s.me<0,hybrid=s.partyMode==='hybrid';
 const help=display&&hybrid?'Scan to play on TV '+s.screenId+'. Send the link for phone play.':
  s.partyMode==='remote'?'Send the link or room code to your friends. Everyone plays on their own phone.<small id="directStatus"></small>':
  hybrid?'Send the link for phone play. To play on a TV, scan the code shown on that TV.':
  'Scan to join on your phone, or enter this code in Party.';
 modal('<div class="inviteParty">'+(modes?.label(s.partyMode)||'Party')+'</div><h2>Room '+esc(code)+'</h2><canvas id="largeQR"></canvas><p id="inviteHelp">'+help+'</p><div class="inviteActions">'+
  (!display&&navigator.share?btn('shareRoom','Share','gold'):'')+btn('copy','Copy link',!display&&navigator.share?'':'gold')+
  (s.host&&s.partyMode==='remote'?btn('offerHost','Pass host','minor',s.passHostSeats?.length?'':'hidden'):'')+
  (!display&&(s.host||s.partyMode!=='remote')?btn('addTV',s.partyMode==='remote'?'Party mode':'TV setup'):'')+cancel+'</div>');
 qr($('largeQR'),s);showDirect(directState)
}
$('invite').onclick=invite;
const hostListKey=s=>s?.passHostSeats?.map(({seat,join})=>seat+'-'+join+'-'+s.people[seat].char).join(',');
const hostMatch=(s,seat,join,char)=>s.host&&s.people[seat]?.char===char&&
 s.passHostSeats?.some(p=>p.seat===seat&&p.join===join);
function hostList(s){
 if(!s?.host||s.partyMode!=='remote'||s.phase!=='lobby'){dialog.close();return}
 if(portraitSheet)dialog.style.setProperty('--faces','url('+portraitSheet+')');
 const cards=(s.passHostSeats||[]).map(({seat:i,join})=>{
  const guest=s.people[i];
  return btn('hostSeat',face(guest)+'<span>'+esc(guest.name)+'</span>','','data-seat="'+i+'" data-join="'+join+'" data-char="'+guest.char+'"')
 }).join('');
 modal('<h2>Choose a new host</h2><p>They’ll pick games and start practice. You’ll stay in the party.</p>'+
  '<div id="hostSeats">'+(cards||'<p>Waiting for a friend to return.</p>')+'</div>'+btn('inviteAgain','Back'))
}
const humans=s=>s.people.filter(p=>!p.bot&&!p.left).length;
const gameTitle=s=>C.teams.title(s.game,s.sidesBySeat?2:1);
const categories=[
 ['3D arenas',[54,58,53,60,55,59,61,52,56,57,46,47,48,49,50,51,40,45,41,42,43,44,38,39,0,1,3,4,5,6,7,8,10,13,30,32,35,34,31,36,33]],
 ['Teams',[61,50,41,39,32,33,34,14,15,11,5,28]],
 ['1 vs all',[35,36,4,21,26,8]],
 ['Arcade',[56,55,58,53,60,57,59,52,54,51,49,46,40,42,44,38,30,31,1,3,7,8,13,0,4,5,6,10]],
 ['Tap games',[53,59,61,47,48,46,45,43,41,27,28,29,11,14,15,21]],
 ['Social',[18,22]]
];
let category=0;
function freePlay(count){
 const headings=categories.map(([name],i)=>btn('group'+i,name,'','aria-pressed="'+(i===category)+'"')).join('');
 const cards=categories[category][1].filter(i=>C.menu.includes(i)).map(i=>{
  const cpu=i===14&&count===1;
  const arena=C.festival.games[i],format=C.teams.formats[i],team=!cpu&&format&&(count>=2||category===1||category===2||arena);
  const [title,description,min=1]=team?[format[0],format[3],solo&&arena?1:2]:C.catalog[i];
  const mode=cpu?'vs CPU':[45,48,51,53,56].includes(i)?'Race':i===46?'Boxing':C.teams.bosses.includes(i)&&team||i===8?'1 vs all':i===41||i===50?'Partners':team?'2 teams':arena?'Free-for-all':'';
  const note=mode?'<span class="playType">'+mode+'</span>':'';
  const original=team&&title!==C.games[i]?'<small class="originalName">'+esc(C.games[i])+'</small>':'';
  return btn('play'+i,'<strong>'+esc(title)+note+'</strong>'+original+'<small>'+esc(count<min?'Needs '+min+' players':description)+'</small>','','data-game="'+i+'" '+(count<min?'disabled':''))
 }).join('');
 return '<div class="seg groups">'+headings+'</div><div class="library">'+cards+'</div>'
}
let shuffleCard=null;
function showShuffle(){
 const n=state.availablePlayers??humans(state);
 if(n<2)return picker();
 const recent=[...(state.recentGames||[]),...(shuffleCard?.lineup||[])];
 const lineup=C.remix({recentGames:recent,recentActions:state.recentActions},n);
 shuffleCard={mode:'everyone',lineup,finale:shuffleCard?.finale??true};
 renderShuffle()
}
function renderShuffle(){
 const n=state.availablePlayers??humans(state);
 const {lineup,finale}=shuffleCard;
 modal('<h2>Shuffle the lineup</h2><p>Everyone’s Party · Best 7 of 8</p><div class="shuffleGrid">'+lineup.map((g,k)=>
  '<div><b>'+(k+1)+'</b>'+(k===7&&finale?'Castle vote':esc(C.teams.title(g,n)))+'</div>').join('')+
  '</div><div class="shuffleActions">'+btn('reshuffle','Shuffle again')+btn('toggleFinale',finale?'✓ Vote on finale':'Vote on finale','','aria-pressed="'+finale+'"')+
  '</div><div class="shuffleActions">'+btn('games','Back')+btn('launchShuffle','Start party','gold')+'</div>')
}
function picker(){
 const count=state.availablePlayers??humans(state);
 const tabs=['vote','random','single'].map((m,j)=>btn(m,['Vote','Random','Free play'][j],'','aria-pressed="'+(settings.mode===m)+'"')).join('');
 if(solo||count>=2)try{portraitSheet??=scene.headshots?.()}catch{}
 const tour=solo||count>=2;
 const preset=(key,label,n)=>btn(key,label+'<small>'+n+' games</small>',key+'Pick');
 const group=(tour?preset('tour','Arena Tour',8):'')+(count<2?'':preset('mix','Party Mix',8)+preset('rivals','Team Party',8)+preset('bosses','Boss Rush',5));
 const everyone=(solo||count>=2)?btn('everyone',
  '<span><b>Everyone’s Party</b><small>8 games · Best 7 count</small></span><span class="tourArt" aria-hidden="true">'+
  [6,11,13].map(char=>face({char})).join('')+'</span>','tourLaunch everyoneLaunch'):'';
 const quick=everyone+'<div class="playlists">'+(count>=2&&!solo?btn('shuffleCard','Shuffle <small>Preview 8</small>','shufflePick'):'')+(tour?preset('spotlightTen','Spotlight Ten',10):'')+preset('newSix','Arcade Six',6)+preset('freshFive','Fresh Five',5)+group+preset('instant','Tap Party',8)+preset('trio','Tap Trio',3)+'</div><div class="customLabel">Custom party</div>';
 if(tour&&portraitSheet)dialog.style.setProperty('--faces','url('+portraitSheet+')')
 const rounds=[1,4,8,12,C.menu.length].map(n=>btn('rounds'+n,n,'','aria-pressed="'+(n===settings.rounds)+'"')).join('');
 const desc=settings.mode==='vote'?'The castle doors open each round. Run in or tap a game to vote. Most votes wins!':'Open with a castle draw. See the next game on each podium. No repeats until you’ve played every available game.';
 const custom='<p>'+desc+'</p><label>Minigames per party</label><div class="seg">'+rounds+'</div><p><small>Earn up to 10 points per game. Highest total wins.</small></p>'+btn('series','Start '+settings.rounds+' game'+(settings.rounds===1?'':'s'),'primary');
 modal('<h2 tabindex="-1" autofocus>Party setup</h2>'+(settings.mode==='single'?'':quick)+'<div class="seg">'+tabs+'</div>'+
  (settings.mode==='single'?freePlay(count):custom)+'<div style="margin-top:15px">'+cancel+'</div>')
}
let visibilityStamp=Date.now();
let directSeat;
async function remote(action,data={},keepalive=false){
 // During Try it the local example has a separate roster from the room.
 const room=trial?.room||state;
 // Join automatically. Advertise support once, then reuse that seat
 // through games, host changes and tab restores. A new tab gets a new ID.
 if(typeof RTCPeerConnection==='function'&&globalThis.PartyDirect&&!document.hidden&&
    (action==='join'||action==='create'&&data.partyMode==='remote'||
     action==='poll'&&(!room||room.partyMode==='remote'&&room.me>=0))){
  const owner=data.key||key;
  if(directSeat?.key!==owner)directSeat={key:owner,id:crypto.randomUUID()};
  if(!room?.direct)data={...data,directId:directSeat.id}
 }
 if(room?.partyMode==='remote'){
  // A delayed background heartbeat must not undo a newer foreground one.
  if(Date.now()-visibilityStamp<6000)data={...data,visibilityStamp};
  if(document.hidden)data={...data,hidden:true}
 }
 // Only the previous Worker needs the reaction-time echo. A balloon
 // has one shared Bank deadline, independent of downstream latency.
 if(action==='poll'&&!trial&&room?.partyMode==='remote'&&room.phase==='action'&&
    room.world?.g===43&&room.world.play.warn==null&&room.world.play.cue&&!room.world.play.result)
  data={...data,cueEcho:room.world.play.round,turn:room.turn};
 if(state?.warmup&&['move','drive','taps','emote'].includes(action))data={warmupId:state.warmup.id,...data};
 const res=await fetch('/api/party',{method:'POST',keepalive,headers:{'content-type':'application/json'},body:JSON.stringify({action,code,key,...data}),signal:AbortSignal.timeout(traffic.timeout(state,action))});
 const r=await res.json();if(!res.ok)throw Object.assign(Error(r.error),{status:res.status,taken:r.taken,roundChanged:r.roundChanged});return r;
}
// Keep the local queue until the server acknowledges the exact tap number.
// A reconnect or a delayed poll must never reapply a hit to the following board.
let raceView,raceQueue;
// Only a confirmed hold can open a disposable local copy. The real
// countdown pauses for practice and a short window to choose Play or Retry.
let trial;
const practiceMs=C.rehearsalMs;
// Practice temporarily uses seat zero. Keep the driver's real racing number.
const kartNumber=s=>(trial?.room.me??s.me)+1;
async function tryRound(){
 if(!window.PartyPractice||trial||state?.phase!=='intro'||state.me<0||state.people[state.me].ready||command)return;
 // Reconfirm networked retries, even when the seat already has a hold.
 // This keeps the host active and stops retries after a room cancellation.
 if(!solo||!state.practicing?.includes(state.me)){
  const turn=state.turn,version=epoch,sent=Date.now();
  command=true;
  try{
   if(solo){
    if(!C.holdPractice(solo,0,sent))return toast('Get ready to play!');
    sync(soloView())
   }else{
    const held=await remote('practice',{turn,phase:'intro'});
    if(version!==epoch)return;
    sync(held,Date.now()-sent)
   }
  }catch(error){
   if(version===epoch){toast(error.status?error.message:'Could not pause. Please retry.');schedule(0)}
   return
  }finally{command=false}
  if(state?.phase!=='intro'||state.turn!==turn||!state.practicing?.includes(state.me))return
 }
 const time=Date.now(),local=PartyPractice.start(state,time);
 if(!local)return toast('Practice unavailable. Tap Play to continue.');
 const saved={room:state,solo,offset,until:time+practiceMs};
 // A host can invite the whole room while this phone is trying a local
 // example. Check for the shared countdown without blocking the controls.
 if(!solo){
  const watch=async()=>{
   if(trial!==saved)return;
   const sent=Date.now();
   try{
    const room=await remote('poll');
    if(trial!==saved)return;
    if(room.turn!==saved.room.turn||room.phase!=='intro'||room.warmup||!room.practicing?.includes(room.me)){
     endTrial(false,false,room,Date.now()-sent);return
    }
   }catch{}
   if(trial===saved)saved.watch=setTimeout(watch,550)
  };
  saved.watch=setTimeout(watch,450)
 }
 trial=saved;solo=local;
 clearTimeout(timer);state=null;renderKey='';offset=0;
 sync(soloView());
 saved.timeout=setTimeout(()=>{if(trial===saved)endTrial(false)},Math.max(0,saved.until-Date.now()))
}
function endTrial(ready,thanks=false,latest=null,elapsed=0){
 if(!trial)return;
 const t=trial;
 clearTimeout(t.timeout);clearTimeout(t.watch);clearTimeout(timer);
 trial=null;solo=t.solo;offset=t.offset;
 state=null;renderKey='';simulation=null;
 // Keep the real time base even after backgrounding the tab.
 sync(latest||{...t.room,now:now()},elapsed);
 if(thanks)toast('Practice complete! Nothing was sent.');
 if(ready&&state.phase==='intro')return actionMove(true);
 schedule(0)
}
// Short phases keep their own countdown. Longer rounds show the time
// left to practice, so the game clock agrees with the Ready bar.
function roundTime(el,ms,end,length,preview,label){
 const limit=trial?.until??state?.warmup?.ends;
 if(limit&&end>limit)PartyStandings.time(el,limit-ms,Math.max(1,limit-(end-length)),false,'');
 else PartyStandings.time(el,end-ms,length,preview,label)
}
function trialFrame(){
 const el=$('trialTime');
 if(!el||!trial)return;
 const left=Math.max(0,Math.ceil((trial.until-Date.now())/1000));
 const text=left+'s';
 if(el.textContent!==text){
  el.textContent=text;
  el.setAttribute('aria-label','Practice · '+text)
 }
}
function projectTaps(s){
 if(s.me<0)return null;
 const p={...s.start[s.me]};
 for(const [seq,key,time] of raceQueue.events){
  if(seq<=p.seq)continue;
  if(time>=p.at+(s.game===27?65:45))C.taps.tap(s.quick,p,key,time);
  p.seq=seq
 }
 return p
}
function postTaps(q){
 q.dispatch??=C.traffic.taps({time:Date.now,send:async batch=>{
  try{return await remote('taps',{turn:q.turn,batch})}
  catch(e){
   if(q===raceQueue&&roundChanged(e)){
    q.retired=true;traffic.awaitingRoom=true;schedule(0)
   }
   throw e
  }
 },active:()=>q===raceQueue&&!q.retired&&!practiceOver()&&q.events,reply:sync});
 q.dispatch()
}
function pressTile(key){
 const s=state,q=raceQueue;
 if(!s?.quick||s.me<0||dialog.open||!q||q.retired||q.events.length>=24||s.warmup&&practiceOver())return;
 const time=Math.round(now()),p=projectTaps(s);
 if(time<p.at+(s.game===27?65:45)||!C.taps.tap(s.quick,p,key,time))return;
 const event=[p.seq+1,key,time];
 if(solo){
  C.taps.submit(solo,0,s.turn,[event],time);
  // Sync reschedules the practice timer. Drive teammates here too so
  // a steady stream of taps cannot postpone all of their turns.
  if(trial)PartyPractice.advance(solo,time);
  else C.update(solo,time);
  sync(soloView())
 }else{
  feedback?.push(event[0]);
  q.events.push(event);postTaps(q)
 }
}

function soloView(){return C.snapshot(solo,0,true,Date.now())}
function schedule(delay){
 clearTimeout(timer);if(!state||solo&&state.phase==='done')return;
 // Retain the seat while backgrounded without running the fast read loop.
 if(!solo&&state.partyMode==='remote'&&document.hidden)delay=Math.max(delay,3000);
 timer=setTimeout(pump,delay)
}
function practiceOver(){
 return !!state?.warmup&&now()>=state.warmup.ends
}
function roundChanged(e){
 // Older rooms only send the message. Keep validation and busy errors separate.
 return e.status===409&&(e.roundChanged||e.message==='That round has changed.'||e.message==='That practice has ended.')
}
function obsoleteDrive(e){
 return e.status===409&&e.message!=='Room busy. Retry.'
}
// Room reads must never block a new direction. Give the leading edge and
// release their own write slot and rate limit intermediate stick changes.
function queueDrive(){
 clearTimeout(driveTimer);
 if(!state?.world||state.me<0||command||traffic.awaitingRoom||practiceOver()||state.draw&&now()>=state.draw.at)return;
 const vec=axis.join(','),elapsed=Date.now()-lastSent;
 const wait=traffic.drive(sentAxis,axis,vec===lastAxis,pending.length,elapsed,solo);
 if(wait===null)return;
 if(wait>0){driveTimer=setTimeout(queueDrive,wait);return}
 pump(true)
}
async function pump(write=false){
 // A hidden spectator stops drawing. Let the TV lease lapse so a phone
 // never gets stuck controlling a screen that is no longer visible.
 if(!state||state.me<0&&document.hidden)return;
 if(command){schedule(70);return}
 const expected=code,version=epoch,nowT=Date.now();
 const next=write?pending.shift():null;
 const args=write?{phase:state.phase,turn:state.turn,vector:axis,skill:next||'',seq:++seq}:{};
 if(next&&typeof next==='object')Object.assign(args,next);
 if(write){
  if(state.world?.g===44&&localMoves.brush)args.brush=localMoves.brush.slice();
  if(state.world?.g===38&&args.skill==='skill'){
   const shot=localMoves.putt;
   args.vector=C.putt.vector(shot.at,shot.seen);args.aimX=shot.aimX
  }
  // If a queued dash carries an earlier direction, keep the newer turn
  // or release eligible for its own write, even on a saturated connection.
  sentAxis=next?.vector&&args.button==null&&analogSpotlight(state.world?.g)?args.vector:axis;
  lastAxis=sentAxis.join(',');lastSent=nowT;
  if(!solo){
   if(args.button!=null)extra?.sent?.(args);
   if(!padOnly(state))motion.input(nowT,args.vector,args.seq,args.skill,args.button,args.pressedAt);
   if(state.world?.g===46&&args.skill==='skill')localMoves.glove={seq:args.seq,at:args.pressedAt,vector:args.vector};
   feedback?.push(args.seq,args.vector,args.skill)
  }
 }
 if(solo){
  if(trial){
   if(nowT>=trial.until)return endTrial(false);
   PartyPractice.advance(solo,nowT);
   if(['done','reveal','break'].includes(solo.phase)&&!(solo.phase==='reveal'&&solo.extra?.jet&&nowT-solo.since<2200))return endTrial(false)
  }else C.update(solo,nowT);
  if(write&&args.phase===solo.phase&&args.turn===solo.turn){
   if(solo.game===41||solo.game===43)C.festival.button(solo.world,0,args);
   else if(solo.game===38&&args.skill==='skill'){
    C.drive(solo.world,0,args.vector);C.putt.strike(solo.world,0,args.aimX)
   }else if(args.stage==null||args.stage===solo.world.play?.round&&args.mode===solo.world.play?.mode)
    C.drive(solo.world,0,args.vector,args.skill,args.pressedAt==null?undefined:Math.max(0,args.pressedAt-solo.world.born),args.button)
  }
  sync(soloView());
  if(write&&lastAxis!=='0,0')driveTimer=setTimeout(queueDrive,240);
  return
 }
 const net=traffic,refresh=!write&&net.awaitingRoom;
 if(!write){
  const wait=net.blocked(state,nowT,refresh||practiceOver());
  if(wait){schedule(wait);return}
 }else if(sentAxis!==axis)driveTimer=setTimeout(queueDrive,0);
 else if(lastAxis!=='0,0')driveTimer=setTimeout(queueDrive,240);
 net.begin(write,nowT);
 const check=net.nextRead(state);
 if(check&&!write)schedule(check);
 try{
  let r;
  try{r=await remote(write?'drive':'poll',args)}
  catch(e){
   // Retry a fresh edge once, with the exact same sequence. The worker
   // deduplicates button presses independently of subsequent stick input.
   if(!write||!args.skill||Date.now()-nowT>260||version!==epoch||command||
      obsoleteDrive(e)||practiceOver()||net.awaitingRoom||
      code!==expected||!state||solo||e.status&&e.status!==409&&e.status<500)throw e;
   r=await remote('drive',args)
  }
  if(version===epoch&&state&&code===expected&&!solo&&!command){
   const elapsed=Date.now()-nowT;
   net.sample(elapsed,write?nowT:undefined);
   sync(r,elapsed);attempt=0;
   if(refresh&&net===traffic){
    net.awaitingRoom=false;
    queueDrive()
   }
  }
 }catch(e){
  if(version!==epoch||!state||expected!==code)return;
  if(e.name==='TimeoutError')net.stalled();
  if(e.status===403||e.status===404){reset();toast(e.message);return}
  // A late practice packet can hit the next phase before our clock does.
  // Stop sending this turn's inputs until a fresh poll confirms the room.
  // An older in-flight write must never restart the retry loop.
  if(write&&obsoleteDrive(e)){
   net.awaitingRoom=true;clearTimeout(driveTimer);
   schedule(0);return
  }
  if(write&&args.seq===seq)lastAxis='';
  if(++attempt===3)screenLink?.offline();
  if(write&&attempt>=2)net.awaitingRoom=true;
  schedule(check&&attempt<3?45:450)
 }finally{
  net.end(write);
  if(net===traffic&&state&&write&&!command&&!net.awaitingRoom&&!practiceOver()){
   if(lastAxis===''){clearTimeout(driveTimer);driveTimer=setTimeout(queueDrive,55)}
   else queueDrive()
  }
 }
}
async function send(action,data={}){
 if(command)return;
 if(!solo&&state?.warmup&&(action==='move'||action==='startScoring')&&
   (traffic.awaitingRoom||practiceOver()))return schedule(0);
 command=true;
 const sent=Date.now(),room=state;
 try{
  if(solo){
   const n=Date.now();
   if(action==='start'){solo.series=null;C.intro(solo,data.game,n)}
   if(action==='move'){
    const accepted=C.accept(solo,0,data.value,n);
    if(trial&&accepted&&0 in solo.input&&PartyPractice.isSocial(solo.game)&&!solo.extra?.jet)return endTrial(false,true);
    C.update(solo,n)
   }
   if(action==='lobby'||action==='freePlay'&&!solo.series&&data.game===solo.game)C.lobby(solo,n);
   if(action==='series')C.startSeries(solo,data,n);
   if(action==='choose'&&solo.phase==='ballot')C.pickPortal(solo,n);
   if(action==='swap'){
    const swap=solo.people.find(p=>p.bot&&p.char===data.char),old=solo.people[0].char;
    if(swap)Object.assign(swap,{char:old,name:C.names[old]});
    Object.assign(solo.people[0],{char:data.char,name:name||C.names[data.char]});
   }
   if(action==='gate'&&data.turn===solo.turn)C.voteAt(solo,0,data.value);
   sync(soloView());
  }else{
   const next=await remote(action,data);
   if(action==='playHere'){
    screenLink?.forget(state);
    setKey(data.key);clearInput();
   }
   sync(next,Date.now()-sent,action==='gate')
  }
  if(['join','create','connectScreen','playHere','start','series','lobby','swap','passHost'].includes(action))dialog.close();
  if(action==='passHost')toast('Host passed. You’re still playing!');
  if(action==='freePlay'&&state.host&&state.phase==='lobby'){
   settings.mode='single';picker()
  }
 }catch(e){
  locked=null;if(e.taken)updateSeats(e.taken);
  // If the host command succeeded but its reply went missing, a fresh
  // snapshot is sufficient. Never launch practice or submit a move twice.
  if(!e.status&&!solo&&room&&
     (action==='groupPractice'||action==='startScoring'||room.warmup&&action==='move')){
   // Taps may have refreshed the snapshot while the command was pending.
   // A stage change inside the same practice does not confirm Play now.
   const pendingHere=()=>state&&state.code===room.code&&state.me===room.me&&
    state.warmup?.id===room.warmup?.id&&
    (action==='startScoring'||state.turn===room.turn&&state.phase===room.phase)&&
    !(action==='move'&&state.people[state.me]?.ready);
   if(!pendingHere())return;
   const start=Date.now();
   try{
    const current=await remote('poll');
    if(!pendingHere())return;
    sync(current,Date.now()-start);
   }catch{}
   if(!pendingHere())return
  }
  if(state&&!solo&&(action==='move'||action==='startScoring')&&roundChanged(e)){
   traffic.awaitingRoom=true;schedule(0);return
  }
  const msg=e.status?e.message:'Could not reach the party. Please retry.';
  if(dialog.open)dialog.querySelector('.error').textContent=msg;else toast(msg);
  if($('quip'))$('quip').disabled=false;if(state)schedule(500)
 }finally{command=false;queueDrive()}
}
function clearInput(){
 resetStick();five?.reset();
 traffic=C.traffic.create();sentAxis=[0,0];raceQueue=null;
 clearTimeout(driveTimer);epoch++;motion=C.motion();drag=locked=stick=null;lastAxis='0,0';axis=[0,0];pending=[];localMoves={};keys={};draw=[];recipe=[];bpad.style.transform='none'
}
function reset(){
 directSeat=null;
 clearSocialDraft();
 voice?.leave();
 feedback?.close();
 if(trial){clearTimeout(trial.timeout);clearTimeout(trial.watch);trial=null}
 screenLink?.forget(state);screenLink?.update(null,state);fanfare?.transition?.(null,state,now());
 clearTimeout(timer);state=solo=null;code=renderKey='';offset=0;simulation=null;clearInput();dialog.close();
 history.replaceState(null,'','/party.html');paint()
}
function sync(r,roundTrip=0,teleport=false){
 if(state&&r.code===code&&(r.revision<state.revision||r.revision===state.revision&&r.now<state.now)){schedule(35);return}
 const prev=state;
 if(!trial&&r.code&&(!prev||isDraftTurn(prev))&&!isDraftTurn(r))clearSocialDraft();
 if(r.phase==="action"&&r.game>=40)five?.sound(r,prev);
 if(prev?.waitingSeat&&r.me>=0)toast('You’re back in! Your points are saved.');
 if(prev&&r.host&&!prev.host)toast('You’re the host now!');
 if(prev?.host&&!r.host&&dialog.open&&dialog.querySelector('[data-do="single"],[data-do="offerHost"],[data-do="passHost"],#hostSeats'))dialog.close();
 const offer=dialog.open&&dialog.querySelector('#largeQR ~ .inviteActions [data-do="offerHost"]');
 if(offer)offer.hidden=!r.passHostSeats?.length;
 if(dialog.open&&$('hostSeats')&&hostListKey(prev)!==hostListKey(r))hostList(r);
 if(r.code&&(r.code!==code||prev&&prev.me<0&&r.me>=0)){
  const asTV=r.me<0&&!r.waitingSeat;
  sessionStorage.setItem('joined-'+r.code,asTV?'display':'yes');
  code=r.code;history.replaceState(null,'','/party.html?'+(asTV?'screen=':'room=')+code);$('code').textContent=code
 }
 if(r.code&&(r.code!==prev?.code||r.partyMode!==prev?.partyMode||r.me<0&&r.screenId!==prev?.screenId||prev?.me<0&&r.me>=0)){
  qr($('qr'),r);
  if($('largeQR')&&dialog.open)qr($('largeQR'),r);
  if($('inviteTag'))$('inviteTag').textContent=r.me<0?'SCAN TO JOIN':'INVITE'
 }
 const sample=r.now-Date.now()+(solo?0:Math.min(225,Math.max(0,roundTrip)/2));
 // Maintain the same time base across displays and phones. Smooth out long
 // requests and reset the estimate when returning from a suspended tab.
 const clockOffset=!solo&&prev&&r.code===prev.code&&roundTrip>650?offset:
  !solo&&prev&&r.code===prev.code&&Math.abs(sample-offset)<500
  ?offset+Math.max(-20,Math.min(20,(sample-offset)*.2)):sample;
 // Filter round-trip jitter so a memory cue never plays twice on a slow poll.
 offset=r.quick&&!solo&&prev?.quick&&r.turn===prev.turn
   ?Math.max(offset-8,Math.min(offset+8,clockOffset))
   :clockOffset;
 r.people.forEach((p,i)=>{p.arrived=prev?.people[i]?.char===p.char?prev.people[i].arrived:r.now});
 const changed=prev?.phase!==r.phase||prev?.turn!==r.turn||prev.game!==r.game;
 if(changed){
  clearInput();
  if(dialog.open&&!dialog.querySelector('[data-do=exit]'))dialog.close();
  if(['run','ballot'].includes(r.phase)||r.phase==='action'&&prev?.phase!=='intro')chime([320,650,960]);

  if(r.phase==='aim'&&prev?.phase!=='intro')chime(r.game===1&&r.turn===3?[590,360,515,730]:[510,740]);
  if(r.phase==='vote')chime([698,932],.042);
  if(r.phase==='reveal')chime([392,523,659,784,1047],.042);
  simulation=['aim','run'].includes(r.phase)?C.simulate(r.game,r.turn,r.last?.start||r.start,r.last?.moves||[],true):null
 }
 if(r.world&&prev?.world&&r.game===7&&r.world.shot>prev.world.shot)chime([1370,660],.038);
 // Every cue is anchored to the shared event, never the polling frequency.
 if(r.game===10&&r.world?.lock&&r.world.lock.start!==prev?.world?.lock?.start&&r.world.t<r.world.lock.launch)
  chime([117,164,233,330],.037);
 if(r.phase==='team'&&r.game===12&&r.me<0&&prev?.turn===r.turn&&r.people.some((p,i)=>p.fitted>prev.people[i]?.fitted))
  chime([483,725],.018);
 if(r.phase==='team'&&r.game===12&&prev?.turn===r.turn&&r.people.some((p,i)=>p.ignition&&!prev.people[i]?.ignition))
  chime([380,570,760,1140],.034);
 if(r.game===9&&prev?.world?.shower!==r.world?.shower&&r.world?.shower)chime([880,1047],.024);
 if(r.game===9&&r.world?.meteorDone&&!prev?.world?.meteorDone&&r.world.b.some((p,i)=>(r.me<0||r.me===i)&&p.caughtAt>=r.world.meteorAt))
  chime([740,990,1480],.032);
 if(r.world&&prev?.world&&r.world.born===prev.world.born){
  if(r.game===10&&r.me>=0){
   const spill=r.world.b[r.me]?.spilledAt;
   if(spill>prev.world.t&&r.world.t-spill<.65)chime([380,230,145],.038)
  }
  if([0,4,5,6].includes(r.game)){
   const spells=r.world.b.filter((p,i)=>(r.me<0||r.me===i)&&p.flashUntil>r.world.t&&p.flashUntil!==prev.world.b[i]?.flashUntil);
   if(spells.some(p=>/^(Bonus|Delivered|Served)/.test(p.flash)))chime([570,855,1140],.03);
   if(r.game===6&&r.me>=0){
    const q=r.world.b[r.me];
    if(q?.struck===0&&q.swingAt!==prev.world.b[r.me]?.swingAt)chime([400,205],.024)
   }
  }
  let bumpSound=false;
  for(const fx of r.world.fx){
   if(fx.id<=prev.world.serial||r.now-fx.at>550)continue;
   if(fx.kind==='bump'){
    // One sound per exchange. A phone only hears its own hits.
    if(!bumpSound&&(r.me<0||fx.by===r.me||fx.from===r.me)){
     chime(fx.by===r.me?[260,126,78]:[160,480],r.me<0?.026:.048);bumpSound=true
    }
    continue
   }
   if(fx.by===r.me)continue;
   if(fx.kind==='fart')raspberry();
   else if(fx.kind==='punch'){
    // Mallets and carts already play a spark animation on a hit.
    // When a shove accompanies it, use just the directional hit sound.
    if((r.world.g===0||r.world.g===6)&&r.world.fx.some(e=>e.kind==='bump'&&e.at===fx.at))continue;
    chime([176,87])
   }
  }
 }
 if(prev&&prev.people.length<r.people.length&&r.phase==='lobby')chime([600,972,1230]);
 if(r.world?.g===-1&&r.me>=0){
  const p=r.world.b[r.me],old=prev?.world?.b[r.me];
  if(p.fall){
   localMoves={};pending=[];
   if(!old?.fall)chime([490,348,226,138],.055)
  }else if(p.shield&&old?.fall)chime([524,784,1048],.044)
 }
 if(r.phase==='ballot'&&r.me>=0&&r.world.b[r.me]?.gate>=0&&r.world.b[r.me].gate!==prev?.world?.b[r.me]?.gate)chime([370,620,830]);
 if(r.world){
  seq=Math.max(seq,r.world.b[r.me]?.seq||0);
  if(prev&&padOnly(prev)&&!padOnly(r))motion=C.motion();
  if(!padOnly(r))motion.accept(r,Date.now(),roundTrip,!!solo,teleport)
 }
 state=r;
 if(!trial)feedback?.update(solo?null:r);
 if(r.quick){
  if(!raceQueue||raceQueue.turn!==r.turn)raceQueue={turn:r.turn,events:[]};
  if(r.me>=0)raceQueue.events=raceQueue.events.filter(e=>e[0]>r.start[r.me].seq)
 }else raceQueue=null;
 const groupReveal=r.phase==='reveal'&&r.heats>1;
 const signature=[r.phase,r.game,r.turn,r.host,r.me,r.availablePlayers,r.people.map(p=>p.name+p.char+p.left).join('/'),!groupReveal&&r.people[r.me]?.ready,r.practicing?.join(','),r.awayPractice,!!r.waitingSeat,r.draw?.at,r.phase==='intro'&&r.screenOn?(r.screenId||1):0].join('|');
 if(dialog.open&&dialog.querySelector('[data-do^="resumePractice:"]')&&
    (!r.host||r.awayPractice!==prev?.awayPractice||r.turn!==prev?.turn))dialog.close();
 if(!solo)showReactions(r,prev);
 if(signature!==renderKey){
  renderKey=signature;
  // A host can be looking at Party setup as friends scan the room code.
  // Refresh only when the set of multiplayer choices has actually changed.
  if(prev&&r.host&&dialog.open&&dialog.querySelector('[data-do="single"]')){
   const size=v=>Math.min(3,v.availablePlayers??humans(v));
   if(size(prev)!==size(r))picker()
  }
  if(prev&&dialog.open&&dialog.querySelector('[data-do="launchShuffle"]')){
   const n=r.availablePlayers??humans(r);
   if(!r.host||!['lobby','done'].includes(r.phase))dialog.close();
   else if(n<2)picker();
   else if(shuffleCard.lineup.some(g=>!C.pool(n).includes(g)))showShuffle();
   else if((prev.availablePlayers??humans(prev))!==n)renderShuffle()
  }
  // An in-progress brush owns pointer capture. An unrelated departure
  // or host change must not detach the canvas while the finger is down.
  const tracing=r.game===44&&r.phase==='action'&&!changed&&r.me===prev.me;
  if(!tracing&&!(['write','draw','team'].includes(r.phase)&&!changed&&!r.people[r.me]?.ready&&($('quip')||$('sketch')||$('recipe')&&prev.card?.tip===r.card?.tip)))paint()
 }
 // A new deadline must not replace an active textarea or drawing canvas.
 if(r.shortened){
  const warning=hud.querySelector('.pill');
  if(warning&&warning.id!=='draftClock'){
   warning.id='draftClock';warning.setAttribute('role','status');
   warning.textContent=r.phase==='draw'?'Submit soon!':'Send soon!';
   chime([622,830],.028)
  }
 }
 // A shared rank always comes from a room snapshot, never unconfirmed local taps.
 if(!C.plaza(r)&&!['intro','done','break','run','race'].includes(r.phase))
  showLeaders(r,r.world?displayPoints(r.world):null);
 if(r.phase==='team'&&r.game===12&&$('crewMeter')){
  const self=r.people[r.me],mates=r.people.filter(p=>!p.left&&(!self||p.crew===self.crew));
  const waiting=mates.filter(p=>p!==self&&!p.ready);
  const together=r.leg===2&&self&&!self.ready&&mates.length>1&&mates.every(p=>p.fitted>=3)&&
   (!mates.some(p=>p.ready)||r.card?.syncUntil>=r.now);
  const text=self?.ignition?'Liftoff!':together?'Go! Fit part 4 together!':!self?new Set(mates.filter(p=>p.ignition).map(p=>p.crew)).size+' crews launched':
   waiting.length?'Crew '+(self.crew+1)+' · '+waiting.map(p=>p.name+' '+p.fitted+'/4').join(' · '):
   mates.length<2?'Finish your rocket!':'Crew ready! Finish your parts!';
  if($('crewMeter').textContent!==text)$('crewMeter').textContent=text
 }
 if(groupReveal&&$('groupReady')){
  const active=r.people.filter(p=>!p.bot&&!p.left),ready=!!r.people[r.me]?.ready;
  const label=ready||r.me<0?'Ready':r.heat<r.heats?'Next group':'See scores';
  const text=label+' · '+active.filter(p=>p.ready).length+'/'+active.length;
  const el=$('groupReady');
  if(el.textContent!==text)el.textContent=text;
  if(r.me>=0)el.disabled=ready
 }
 if(r.game===18&&r.phase==='draw'){
  for(const el of panel.querySelectorAll('[data-piece]')){
   const p=r.people[el.dataset.piece];
   el.hidden=!!p.left;
   el.classList.toggle('sent',p.ready)
  }
 }
 if($('count')){
  const human=r.people.filter(p=>!p.bot&&!p.left&&!p.reader),n=human.filter(p=>p.ready).length;
  const waiting=r.practicing||[],who=r.people[waiting[0]]?.name;
  $('count').textContent=waiting.length?(waiting.includes(r.me)?'Practice complete · Tap Play':who+(waiting.length>1?' + '+(waiting.length-1):'')+' practicing'):r.phase==='intro'?(n===human.length?'Get set!':n+' / '+human.length+' ready'):n+' / '+human.length+(['vote','bet'].includes(r.phase)?' voted':r.phase==='team'&&r.game===12?' built':' in');
  if(r.phase!=='intro')for(const el of panel.querySelectorAll('[data-guest]'))el.classList.toggle('sent',r.people[el.dataset.guest]?.ready)
 }
 if(r.screenOn!==prev?.screenOn){
  handset?.update(r,trial);
  if(!trial&&prev?.screenOn&&!r.screenOn&&r.me>=0&&r.screenId===prev.screenId&&r.partyMode===prev.partyMode)toast('TV disconnected · Play here')
 }
 voice?.update(trial?.room||r,trial);
 if(!trial&&r.partyMode==='remote'&&prev?.partyMode&&prev.partyMode!=='remote')
  toast('Remote play · Direct connections may reveal your IP address to other players.');
 if(!trial)screenLink?.update(r,prev);
 if(changed)fanfare?.transition?.(r,prev,now());
 fanfare?.accent(r,prev);
 if(r.phase==='intro'&&r.practicing?.length)return schedule(solo?650:350);
 const left=Math.min(r.until,r.warmup?.ends??Infinity)-now();
 const delay=r.phase==='duel'?Math.max(45,Math.min(145-roundTrip/2,left+8)):r.quick?Math.max(45,Math.min(solo?300:205,left+10)):r.world?(solo?Math.max(5,50-(Date.now()-r.world.at)%50):r.phase==='lobby'&&r.people.length<2&&axis.join(',')==='0,0'?420:Math.max(45,170-roundTrip)):solo?Math.max(45,left+10):r.phase==='done'?1050:Math.min(580,Math.max(95,left+20));
 const fast=solo&&r.quick&&r.game===45?60:!solo?traffic.delay(r,Date.now(),C.playDelay(r,roundTrip,delay)):delay;
 // Request the authoritative next phase right at a countdown boundary.
 schedule(trial?Math.min(120,fast):practiceOver()?35:!solo&&r.until&&left>0&&left<600?Math.max(25,Math.min(fast,left+5)):fast)
}
function actionMove(value){
 if(!state||command)return;send('move',{value,turn:state.turn,phase:state.phase})
}
function survivalResult(s){
 if(!C.survivalModes[s.game])return '';
 const winners=s.people.flatMap((p,i)=>s.start[i]?.bonus?[esc(p.name)]:[]);
 if(!winners.length)return '';
 const result=winners.length===1?'Last standing · +5':winners.length+' tied for survival · +2 each';
 return '<div class="survivalResult"><b>★ '+result+'</b><span>'+winners.join(' · ')+'</span>'+
  (s.series?'<small>Included in game scores before party points</small>':'')+'</div>'
}
function tapResult(s){
 if(s.sidesBySeat||!C.taps.games.includes(s.game)||s.me<0||!s.start[s.me])return '';
 const score=s.start[s.me].score;
 let best='';
 try{
  const key=(s.game===28?'party-best-v3-':[15,27,29].includes(s.game)?'party-best-v2-':'party-best-')+s.game+'-'+s.people[s.me].char;
  const previous=Number(localStorage.getItem(key))||0;
  if(score>previous)localStorage.setItem(key,score);
  best='Best on this device · '+Math.max(previous,score)
 }catch{}
 return best?'<small class="personalBest">'+best+'</small>':''
}
const leaders=$('leaders');
// One number for the entire race. Keep the name key off the track, in
// the side margins of a widescreen display. Order never changes with rank.
function showDrivers(s){
 const roster=$('kartRoster');
 roster.hidden=!(s?.me<0&&s.phase==='action'&&s.game===13);
 if(roster.hidden)return;
 const rows=s.people.map((p,i)=>p.left?'':'<div><b style="--paint:'+PartyKarts.color(i)+'">#'+(i+1)+'</b><span>'+esc(p.name)+'</span></div>').filter(Boolean);
 const half=Math.ceil(rows.length/2);
 roster.innerHTML=[rows.slice(0,half),rows.slice(half)].map(a=>'<section>'+a.join('')+'</section>').join('')
}
let lastScore=0,leaderKey='',replayFrame=-1,winners=[];
function sideBoard(s){
 const names=C.teams.formats[s.game].slice(1,3);
 const scores=(s.teamResult||C.teams.totals(s.game,s.sidesBySeat,s.people,s.world?.b||s.start)).values;
 return names.map((name,i)=>{
  const mine=s.sidesBySeat[s.me]===i;
  const champion=s.teamResult?.winner===i;
  const label=(!i&&C.teams.bosses.includes(s.game)&&s.me<0)?s.people[s.lead].name:name;
  return '<div class="teamScore side'+i+(mine?' mine':'')+'"><span>'+(champion?'★ ':'')+(mine?'You · ':'')+esc(label)+'</span><strong>'+Number(scores[i].toFixed(2))+'</strong></div>'
 }).join('')
}
function displayPoints(w){
 return w.g===53?C.festival.games[53].displayPoints(w):C.points(w)
}
function showLeaders(s,points){
 if(s.sidesBySeat&&!s.quick){
  const score=sideBoard(s);
  if(leaderKey!==score){leaders.hidden=false;leaders.innerHTML=score;leaderKey=score}
  return
 }
 const rows=PartyStandings.rank(s,points);
 const compact=!!(s.quick&&s.me>=0&&!s.screenOn&&rows.length>1&&!trial);
 leaders.classList.toggle('liveThree',compact);
 if(!rows.length){leaders.hidden=true;return}
 fanfare?.standings(s,rows);
 const top=rows.slice(0,3),me=rows.find(p=>p.i===s.me||p.members?.includes(s.me));
 const key=Number(compact)+'|'+s.game+'|'+s.me+'|'+top.map(p=>p.i+':'+p.rank+':'+PartyStandings.score(p.score,s.game)).join('/')+'|'+me?.rank+'|'+(me&&PartyStandings.score(me.score,s.game));
 if(key===leaderKey)return;
 leaderKey=key;
 leaders.hidden=false;
 const name=p=>{
  if(s.game===50&&s.world?.play?.pairs&&p.members?.length&&(s.people.length>4||p.name.length>15)){
   const crew=p.members.map(i=>i+1).join('+');
   return s.me<0?'P'+crew:esc(C.festival.games[50].cue(s.world,p.i).lane)
  }
  return (compact||s.game===13)&&p.i===s.me?'You':esc(p.name)+(p.bot?' CPU':'')
 };
 const showSeats=s.me<0&&(s.game>=52||[13,46,47,48,49,51].includes(s.game)||
  s.people.length>6&&[0,1,3,4,5,6,7,8,10,30,31,32,33,34,35,36,37,38,39,40,42,43].includes(s.game));
 const number=p=>showSeats?'<i class="racingNumber">#'+(p.i+1)+'</i>':'';
 leaders.innerHTML=top.map(p=>'<div data-seat="'+p.i+'" class="leader medal'+p.rank+(p===me?' self':'')+'"><b>'+p.rank+'</b>'+number(p)+'<span>'+name(p)+'</span><strong>'+PartyStandings.score(p.score,s.game)+'</strong></div>').join('');
 if(!s.quick&&me&&!top.includes(me)){
  leaders.insertAdjacentHTML('beforeend','<div data-seat="'+me.i+'" class="leader self outside"><b>'+me.rank+'</b><span>You</span><strong>'+PartyStandings.score(me.score,s.game)+'</strong></div>')
 }
}
function moments(s,final){
 const highlights=final&&s.reel?.length?s.reel:s.moment?[s.moment]:[];
 if(!highlights.length)return '';
 return '<aside class="roundPrints" aria-label="Party highlights">'+highlights.map(m=>{
  const photo=m.game===7&&s.moment?.game===7&&s.moment.char===m.char?s.moment.photo:null;
  const print=photo?.length?'<div class="partyPhoto" aria-hidden="true">'+photo.map(([char,x,y,pose,center])=>
   '<i class="'+(pose?'posing ':'')+(center?'center':'')+'" style="left:'+x+'%;top:'+y+'%;background-position:'+facePosition(char)+'">'+(portraitSheet?'':icons[char])+'</i>').join('')+'</div>':face(m);
  return '<section>'+print+'<div><small>'+esc(C.games[m.game])+'</small><b>'+esc(m.name)+'</b> · '+esc(m.detail)+'</div></section>'
 }).join('')+'</aside>'
}
function podium(s){
 const game=PartyStandings.rank(s),party=s.series?PartyStandings.rank(s,null,true):game;
 // A one-game series still has a match winner. Teammates earning the
 // same payout are on the same side, not tied against one another.
 const final=s.series&&s.series.rounds>1&&s.phase==='done';
 const best=party.filter(p=>p.rank===1);
 winners=best.flatMap(p=>p.members||[p.i]);
 const group=s.teamResult;
 const champ=group?.winner;
 const matchTitle=group&&!final?(!group.size.every(Boolean)?'Team changed':!group.values.some(Boolean)&&game.every(p=>!p.score)?'No points this time':champ<0?(group.photoFinish?'Photo finish · Tie!':'Teams tied!'):
  (C.teams.bosses.includes(s.game)&&champ===0?esc(s.people[s.lead].name)+' wins!':C.teams.formats[s.game][champ+1]+' wins!')):'';
 const everyone=s.series?.everyone,practiceEnd=final&&solo&&(s.series.spotlightTen||s.series.tour||s.series.freshFive||s.series.newSix||everyone);
 const claw=s.game===8&&s.outcome?.catches!=null?s.outcome:null;
 const clawTitle=claw&&claw.catches+claw.misses>0?claw.catches===claw.misses?'Claw and toys tied!':claw.catches>claw.misses?'Claw wins!':'Toys win!':'';
 const headline=!final&&s.outcome?.abandoned?'Round skipped':!final&&clawTitle?clawTitle:practiceEnd?(everyone?'Everyone’s Party complete!':s.series.spotlightTen?'Spotlight Ten complete!':s.series.newSix?'Arcade Six complete!':s.series.freshFive?'Fresh Five complete!':'Arena Tour complete!'):matchTitle||(!final&&game.length>1&&game.every(p=>p.score===0)?([13,51].includes(s.game)?'No starters':'No points this time'):final?(best.length===1?esc(best[0].name)+' wins the party!':'Party tie!'):
  s.series?'Game '+s.series.round+' of '+s.series.rounds+' complete':game.length===1?'Game complete!':
  best.length===1?esc(best[0].name)+(best[0].members?.length>1?' win!':' wins!'):'It’s a tie!');
 try{portraitSheet??=scene.headshots?.()}catch{}
 if(portraitSheet)panel.style.setProperty('--faces','url('+portraitSheet+')');
 const podium=(final?party:game).slice(0,3).map(p=>
  '<div class="step medal'+p.rank+(p.i===s.me||p.members?.includes(s.me)?' self':'')+'">'+
   '<i aria-hidden="true" style="background-position:'+facePosition(p.char)+'">'+(portraitSheet?'':icons[p.char])+'</i>'+
   (p.mate!=null?'<i class="mateFace" aria-hidden="true" style="background-position:'+facePosition(p.mate)+'">'+(portraitSheet?'':icons[p.mate])+'</i>':'')+
   '<div><b>'+p.rank+'</b><span>'+esc(p.name)+(p.bot?' CPU':'')+'</span><strong>'+PartyStandings.points(p.score,final?null:s.game)+'</strong></div></div>').join('');
 // Subtract this game's payout to reconstruct the previous ranks, keeping ties.
 const rise=p=>{if(!s.series||s.series.round<=1)return '';
  const jump=1+party.filter(q=>q.score-q.earned>p.score-p.earned).length-p.rank;
  return jump>0?'<small class="rise" aria-label="Moved up '+jump+'">↑'+jump+'</small>':''
 };
 const list=s.series?party:group?game:game.slice(3);
 const table=list.length?'<div class="totalTitle">'+(s.series?'Party standings':[13,51].includes(s.game)?'Rest of the field':group?'Game scores':'Other scores')+(s.series?'<small>Points added · Total</small>':'')+'</div><div class="totalList" style="--count:'+Math.ceil(list.length/2)+'">'+list.map(p=>
  '<div class="totalRow medal'+p.rank+(p.i===s.me||p.members?.includes(s.me)?' self':'')+'"><b>'+p.rank+'</b><span>'+esc(p.name)+(p.bot?' CPU':'')+'</span>'+
  (s.series?'<em>+'+p.earned+rise(p)+'</em>':'')+'<strong>'+([13,51].includes(s.game)&&!s.series?PartyStandings.points(p.score,s.game):PartyStandings.score(p.score,s.series?null:s.game))+'</strong></div>').join('')+'</div>':'';
 const mine=game.find(p=>p.i===s.me||p.members?.includes(s.me));
 const lineup=group?'<div class="endSides">'+sideBoard(s)+'</div>':'';
 const teams=group&&!final?'<div class="teamLineup">'+[0,1].map(k=>'<div>'+s.people.map((p,i)=>s.sidesBySeat[i]===k&&!p.left?'<div>'+face(p)+'<b>'+esc(p.name)+(p.bot?' · CPU':'')+'</b></div>':'').join('')+'</div>').join('')+'</div>':'';
 const recap=s.outcome?.abandoned?'<div class="ownScore">A side left · No points this round</div>':group?lineup:final&&claw?'':final?'<div class="ownScore">'+esc(gameTitle(s))+' · '+(game[1]?.rank===1?'Tied at ':esc(game[0]?.name)+' won with ')+PartyStandings.points(game[0]?.score??0,s.game)+'</div>':
  s.series&&mine&&game.indexOf(mine)>=3?'<div class="ownScore">You placed #'+mine.rank+' · '+PartyStandings.points(mine.score,s.game)+'</div>':'';
 return '<h2>'+headline+'</h2><div class="gameLabel">'+(practiceEnd?party[0].score+' of '+(s.series.rounds-Number(everyone))*10+' points':final?'Final party points':esc(gameTitle(s))+(group?[5,11].includes(s.game)?' · Team averages':s.game===28?' · Rounds won':' · Team scores':[13,51].includes(s.game)?' · Race results':' · Game scores'))+'</div>'+
  (group&&!final?recap+teams:'<div class="podium">'+podium+'</div>'+recap)+
  (everyone?'<div class="bestSeven">'+(final?'Best 7 of 8'+(s.me>=0?' · Dropped your lowest score ('+(s.people[s.me].dropped||0)+')':' · Lowest score dropped'):'Everyone’s Party · Best 7 of 8 count')+'</div>':'')+
  table+clawSummary(s)+survivalResult(s)+tapResult(s)+(s.moment||s.reel?moments(s,final):'')
}
function buttonText(s){
 const g=s.game,i=s.me,p=s.world?.b[i];
 const action=C.festival.games[g]?.action;
 if(action)return typeof action==='function'?action(s.world,i):action;
 if(g===4&&s.sidesBySeat&&i===s.lead)return 'Burst';
 if(g===8)return i===s.lead?'Grab':'Dash';
 if(g===11&&i!==s.lead)return 'Push';
 if(g===24)return s.world?.carrier!==i?'Dash':'Pass ×'+(4-s.world.taps);
 return C.buttons[g]||'Jump'
}
function clawHint(s,w){
 const c=w.claw,i=s.me,claw=w.b[w.lead],p=w.b[i];
 if(c.phase==='result')return c.skipped?'Move or tap to start!':c.caught<0?'Miss! Toys +1':(c.caught===i?'Caught you':s.people[c.caught].name+' caught')+' · Claw +1';
 if(c.phase==='aim'&&w.t-c.feintAt<.6)return i===w.lead?'Fake! Tap Grab to drop':'Fake! Save Dash for red';
 if(i===w.lead){
  if(c.phase==='drop')return 'Keep steering · Follow the toy!';
  return C.clawTarget(w,true)>=0?'On target · Tap Grab!':(c.follow?'Tracking a toy…':'Nudge the stick · Let go to follow')
 }
 if(i<0){
  if(c.phase!=='drop')return s.people[w.lead].name+' controls the claw';
  const target=C.clawTarget(w);
  return target<0?'Claw dropping!':('P'+(target+1)+(w.b[target].wait>.1?' · Run clear!':' · Dash now!'))
 }
 const danger=Math.hypot(p.x-claw.x,p.z-claw.z)<=c.radius;
 if(!p.started&&c.phase==='aim'&&!danger)return 'Tap Wake up · Keep your Dash!';
 if(c.phase==='aim'&&w.t-p.awakeAt<.72&&!p.wait&&!danger)return 'Ready! Dash saved for red';
 if(danger)return p.wait>.1?'Run out of the circle!':c.phase==='drop'?'Dash now!':'Get ready · Dash on red!';
 return c.phase==='drop'?'You’re clear! Stay outside':p.flashUntil>w.t?p.flash:'Dash if the red ring reaches you!'
}
function clawSummary(s){
 const c=s.outcome;
 if(s.game!==8||!c||!c.catches&&!c.misses)return '';
 return '<div class="survivalResult"><b>'+(c.catches===c.misses?'Tie!':c.catches>c.misses?'Claw wins!':'Toys win!')+'</b><span>Claw '+c.catches+' &nbsp; · &nbsp; Toys '+c.misses+'</span><small>'+esc(s.people[c.claw].name)+' controlled the claw</small></div>'
}
// Match the room's 50 ms steps. A press gets an immediate animation, while
// hits and points always come from the room. The reply must not restart a swing.
function bumperWait(w,p,ms){
 const elapsed=Math.max(0,Math.floor((ms-w.at)/50))*.05;
 const cooldown=Math.max(0,p.wait-elapsed);
 const preview=localMoves.special;
 if(!preview||p.stamp!==preview.previous)return cooldown<1e-6?0:cooldown;
 return Math.max(cooldown,(w.g===6?.52:1.45)-(ms-preview.start)/1000)
}
function inReach(w,p){
 return w.b.some(q=>q!==p&&!q.out&&!q.left&&!(q.brace>w.t)&&Math.hypot(q.x-p.x,q.z-p.z)<=C.brawlRadius.hammer)
}
function job(s){
 const g=s.game,i=s.me,w=s.world,p=w?.b[i];
 if(C.plaza(s)){
  if(p?.fall)return 'Wheee! Coming right back…';
  if(s.phase==='ballot')return i<0?'Run into a castle or vote on your phone':p.gate>=0?'Vote saved! Tap to change it':'Run into a castle or tap a game to vote';
  if(s.phase==='roulette')return s.draw&&now()>=s.draw.at?'Here we go! '+C.teams.title(s.offers[s.draw.door],humans(s)):'Which castle will open?';
  return i<0?'Knock your friends off the edge!':'Punch a friend off the edge!'
 }
 if(g===9)return C.meteorHint(w,i);
 if(g===4&&w.sides){
  if(w.alarmUntil>w.t){
   if(i===w.lead)return 'Two tags! Watch for Team Ding!';
   if(i<0||!p.wait)return 'Ding now! Shield all carriers!'
  }
  if(C.bellCharge(w)===1&&(i<0||i!==w.lead&&!p.bag&&!p.wait))return '1/2 steals · Next lights Team Ding!';
  if(w.t-w.teamBell?.at<.86){
   if(i===w.lead)return 'Team Ding! Chase unshielded bags';
   if(i<0)return 'P'+(w.teamBell.by+1)+' rang the team bell!';
   if(p.bag&&p.guard)return 'Shield up! Run to any bell!';
   if(i===w.teamBell.by&&!p.bag)return 'Team Ding! Go get a bag!'
  }
 }
 if(i<0){
  if(g===0)return 'Grab any 3 items for an automatic +3!';
  if(g===4)return !w.sides?'Dodge the monster on the way to a bell':
   w.b.some(q=>q.bag&&!q.left&&!q.wait&&q.dingUntil>w.t)?'Ding now! Push the manager back!':'Deliver bags · Ding to repel the manager';
  if(g===5){
   if(w.t-w.relay?.at<.85)return 'P'+(w.relay.by+1)+' saved P'+(w.relay.from+1)+'’s drink!';
   return w.b.some(a=>C.cupMate(w,a))?'Sprint beside a teammate to rescue their cup!':'Match the bell · Sprint to bump rivals'
  }
  if(g===7)return w.flash-w.t<.85?'Pose now!':'Stand in the spotlight · Pose to bump rivals';
  if(g===3){
   const turn=Math.min(5,Math.floor(w.sweep/(Math.PI*2))+1);
   if(turn===5)return 'Final sweep! · Longest without a hit +5';
   return 'Sweep '+turn+'/5 · Timed jump +3 · Stars +3'
  }
  if(g===6){
   // Feature the sweep without implying the score multiplies by target count.
   const i=w.b.findIndex(q=>!q.left&&q.struck>1&&w.t-q.swingAt<.78);
   return i<0?'Mint at your feet? Tap Whack!':'P'+(i+1)+' swept '+w.b[i].struck+' rivals! +1'
  }
  if(g===10)return 'Jump +3 · Get hit and spill up to 2 socks!';
  if(g===13){
   const leader=Math.max(...w.b.filter(q=>!q.left).map(q=>q.score));
   return C.kartRace.finished(leader)?'Checkered flag! · '+C.kartRace.time(leader):
    'Lap '+C.kartRace.live(leader).slice(1)+(w.b.some(b=>b.draft&&!b.left)&&Math.floor(w.t/3)%2?' · Aqua trails refill Boost!':' · Gold plate? Tap for turbo!')
  }
  if(g===32)return 'Bite to bump · Gold cupcakes clear space!';
  if(g===37)return 'Slurp clears space · Dash into the vacuum';
  if(g===39)return 'Guard the circles · Dash late to dive!'
 }
 if(p&&g===30&&!w.play.result&&w.t-p.bumpDealtAt<.48&&!(w.t-p.shoveAt<.48)){
  const onGold=w.play.flowers.some(f=>C.festival.len(p,f)<=w.play.radius);
  if(onGold)return 'Bump! Hold your spot!'
 }
 if(w?.play)return C.festival.games[g].hint(w,i);
 if(g===8&&w?.claw)return clawHint(s,w);
 if(i<0)return C.lesson(s).goal;
 if(g===0){
  if(p.flashUntil>w.t)return p.flash;
  return p.bag===2?'2/3 · One more for +3!':p.bag?'1/3 · Grab two more for +3':'Apples +1 · Coins +3 · Every 3 items +3!'
 }
 if(g===3||g===10){
  if(w.t-p.comboAt<.65)return 'Landing bump +1!';
  if(p.air&&C.chargedLanding(w,p))return 'Land near a rival for +1!'
 }
 if([3,4,5,7,10].includes(g)){
  if(w.t-p.shoveAt<.48&&!(p.safe>w.t)&&!p.retry)return g===7?'Bumped! Get back in!':g===5?'Bumped! Drink safe!':'Bumped! Keep moving!';
  if(w.t-p.bumpDealtAt<.44&&g!==4)return g===7?'Photobomb!':'Bump!'
 }
 if(g===3){
  if(p.flashUntil>w.t&&p.flash?.startsWith('Perfect'))return p.flash;
  const turn=Math.min(5,Math.floor(w.sweep/(Math.PI*2))+1);
  return p.safe>w.t?'Shield up · Keep collecting!':C.leapCue(w,p)&&!p.air&&p.wait<=.05?'Jump now! · +3':p.air?'Land near rivals to bump!':
   turn===5?'Final sweep! · Keep collecting stars!':'Sweep '+turn+'/5 · Jump over the red bar'
 }
 if(p.flashUntil>w.t&&[4,5,7].includes(g))return p.flash;
 if(g===4&&w.sides){
  const boss=w.b[w.lead];
  if(i===w.lead)return w.b.some(a=>a.bag&&!a.guard&&!a.left)?
   p.wait?'Tag a bag carrier · +'+w.tagValue:'Tap Burst to chase a carrier!':'Watch for a bag on the left';
  if(!p.wait&&Math.hypot(p.x-boss.x,p.z-boss.z)<=C.brawlRadius.ding)return 'Ding now! Push the manager back!';
  return p.bag?'Any bell on the right · Ding to repel':'Grab a bag on the left'
 }
 if(g===4)return p.bag?p.guard?'Safe! Take it to a bell on the right':'Dodge the bag monster! Ding to block':
  p.retry?'Bag stolen! Grab another on the left':'Pick up a bag on the left';
 if(g===5){
  if(p.relayUntil>w.t&&w.b[p.relaySeat]?.served===p.relayOrder&&!w.b[p.relaySeat].left)return 'Two cups! '+C.cupRoute(w,p);
  if(C.cupMate(w,p))return 'Sprint now to save their cup!';
  if(!p.wait&&w.b.some(q=>q!==p&&!q.left&&!q.boost&&!(q.guardUntil>w.t)&&
   (p.team==null||p.team!==q.team)&&Math.hypot(p.x-q.x,p.z-q.z)<2.45))return 'Sprint to bump rivals!';
  return (p.boost?'Sprint! ':'Serve ')+C.cupRoute(w,p)+' · +3'
 }
 if(g===6){
  if(p.air)return 'Bonked! Your shield is up';
  if(p.struck>1&&w.t-p.swingAt<.78)return p.struck+' rivals in one swing! +1';
  if(!p.wait&&inReach(w,p))return 'Whack now! A hit scores +1';
  if(p.flashUntil>w.t&&p.flash!=='+1')return p.flash;
  return 'Grab stars · Tap when Whack lights up'
 }
 if(g===7){
  if(w.shot===7)return 'That’s a wrap!';
  const inside=Math.hypot(w.items[0].x-p.x,w.items[0].z-p.z)<=1.75;
  if(inside&&p.started===false)return 'Tap Pose to join the photo!';
  return !inside?'Run into the ring · '+(w.notice||'Flash in 4'):p.pose?'Hold that pose!':w.flash-w.t<=.86?'Pose now!':'Get to the center · '+w.notice
 }
 if(g===10){
  if(p.air)return 'Land near rivals to bump!';
  if(w.t-p.spilledAt<1.05&&p.flash?.startsWith('−'))return p.flash+' Grab them back!';
  return C.vacuumWarning(w,p)&&p.wait<=.05&&!(p.safe>w.t)&&w.t>1?'Jump now!':'Socks +1 · Jump the vacuum +3'
 }
 if(g===11)return (i===s.lead?(w.mode?'Reverse to pull left':'Stand by the crate'):'Push right to DOCK')+' · '+(w.notice||'Belts →');
 if(g===13){
  if(!p.started)return 'Tap Boost to start!';
  if(p.finishMs!=null)return 'Finished #'+(1+w.b.filter(q=>!q.left&&q.score>p.score).length)+' · '+C.kartRace.time(p.score);
  const choice=PartyKarts.choice(w,p);
  if(choice==='gold')return 'Boost now! · Gold turbo!';
  if(choice==='sprint')return 'Boost now! · Final sprint!';
  if(choice==='safe')return 'Boost now or wait for gold turbo';
  if(p.draft&&!p.slow&&p.wait>.45)return 'Slipstream! · Faster recharge';
  if(p.turbo&&p.wait>.45)return 'Turbo! · Boost refilling';
  if(p.flashUntil>w.t)return p.flash;
  if(p.wait<=.45)return 'Get ready · Boost on gold!';
  return 'Lap '+(p.laps+1)+'/4 · Boost on gold!'
 }
 if(g===15)return p.finished?'Across! Stretch to help a friend':p.bridge?'Hold on · You’re the bridge':w.b.some(q=>q.team===p.team&&q.bridge)?'Bridge open · Run right!':'Team '+(p.team+1)+' · Stretch at the edge';
 if(g===21)return 'You’re #'+w.numbers[i]+' · Collect stars and blend in';
 if(g===24)return (w.carrier===i?'Tap Pass to tag the nearest rival':'Run from P'+(w.carrier+1))+(w.fuse?' · Pops in '+w.fuse+'s':'');
 if(g===25)return 'Target P'+(p.dest+1)+' · You send to P'+((i+p.dir+w.b.length)%w.b.length+1);
 if(g===26)return ['Ice skates · Brake early','Moon boots · Long jumps','Reversed · Steer left to run right','Big head · Jump early'][s.curse]+' · +4 per lap';
 return ''
}
function rules(s,full=false){
 const {goal,how,points,label}=C.lesson(trial&&s.game===13?{...s,me:trial.room.me}:s);
 const short=full?null:({1:'Pop rivals. Return on the next launch.',45:'Gold +1 · Center +2 · Last three double',49:'Cross the flag first. Earn extra for a useful build.',29:'Cross quickly. Remembered steps score more.'})[s.game];
 const headline=s.series?.everyone&&s.series.round===1?'Everyone’s Party · Best 7 of 8 count':label;
 return '<section class="rules"><strong>'+esc(headline)+'</strong><h2>'+esc(goal)+'</h2>'+window.PartyDemo(s)+
 '<div><b>How to play</b>'+esc(how)+'</div><div><b>'+(s.game===13?'Finish':'Scoring')+'</b>'+esc(short||points)+'</div></section>'
}
const reactions=['','😂','👏','😱'];
function reactionPad(){
 if(state.phase==='race'&&state.cheers&&state.backers.some(a=>a.includes(state.me)))
  return btn('cheer2','👏 Boost 0/3','gold','id="sprintBoost"')
 return '<div class="reactionPad">'+['Laugh','Applaud','Gasp'].map((v,i)=>btn('cheer'+(i+1),reactions[i+1],'','aria-label="'+v+'"')).join('')+'</div>'
}
let reactedAt=0;
async function react(value){
 // Reactions share a cooldown. During a creature race, clapping also grants a boost.
 if(!state||solo||Date.now()-reactedAt<810)return;
 reactedAt=Date.now();
 const expected=code,version=epoch;
 try{
  const r=await remote('emote',{value,turn:state.turn,phase:state.phase});
  if(state&&code===expected&&version===epoch&&!command)sync(r,Date.now()-reactedAt)
 }catch{}
}
function showReactions(r,prev){
 const box=$('cheers');
 if(!prev||r.phase!==prev.phase||r.turn!==prev.turn){box.replaceChildren();return}
 for(const [i,p] of r.people.entries()){
  if(!p.stamp||p.stamp===prev.people[i]?.stamp||r.now-p.stamp>1700||!reactions[p.emote])continue;
  const el=document.createElement('span');
  el.textContent=r.jumps&&p.emote===3&&r.jumps[i]===1?'⭐':reactions[p.emote];
  if(r.me<0)el.innerHTML+='<small>'+esc(p.name)+'</small>';
  el.style.setProperty('--lane',i%2?1:0);
  el.style.setProperty('--height',15+(i*19)%48+'%');
  box.append(el);setTimeout(()=>el.remove(),1840)
 }
}
let duelView=null,duelGame=-1,photoView;
const cue=$('arenaCue'),photo=$('photo');
let callout='',arenaScore='',arenaTick=-1;
// The closing four seconds are part of the brush round. A TV and
// every phone get the same prints in seat order, even on a late join.
let inkKey='';
function inkGallery(s){
 const w=s.world,art=C.festival.games[44];
 const seats=w.b.map((p,i)=>i).filter(i=>!w.b[i].left&&!s.people[i].left);
 const key=JSON.stringify([w.born,s.me,seats.map(i=>[i,s.people[i].name,w.b[i].score,w.b[i].paint])]);
 if(!panel.hidden&&key===inkKey)return;
 inkKey=key;
 const best=Math.max(0,...seats.map(i=>w.b[i].score)),goal=art.print(w.play);
 if(seats.length===1)seats.push(-1);
 const prints=seats.map(i=>{
  const p=w.b[i],win=p&&best>0&&p.score===best,me=s.me===i&&i>=0;
  const name=p?me?'You':s.people[i].name:'Gold line';
  const ink=p?art.print(w.play,p,i):goal;
  return '<figure class="inkPrint'+(win?' inkBest':'')+(me?' inkMe':'')+'" style="--ink:'+ink.color+'">'+
   '<figcaption>'+(win?'<i aria-label="Top score">★</i>':'')+'<b>'+esc(name)+'</b>'+
   (p?'<strong>'+p.score+'<small>/100</small></strong>':'')+'</figcaption>'+
   '<svg viewBox="-2 0 '+(goal.width+4)+' 100" preserveAspectRatio="none" aria-hidden="true">'+
    '<path class="inkGold" d="'+goal.path+'"/>'+
    (p&&ink.path?'<g class="inkLine"><path d="'+ink.path+'"/><path d="'+ink.path+'"/></g>':'')+'</svg>'+
    (p&&!ink.path?'<span>No ink</span>':'')+'</figure>'
 }).join('');
 const cols=seats.length>9?4:seats.length>4?3:2;
 const size='--cols:'+cols+';--rows:'+Math.ceil(seats.length/cols)+';--pairs:'+Math.ceil(seats.length/2);
 panel.innerHTML='<section class="inkGallery" aria-label="Finished strokes" style="'+size+'">'+prints+'</section>';
 panel.hidden=false;
 cue.hidden=hint.hidden=skills.hidden=true
}
function arenaHUD(w,s,ms,text){
 const def=C.festival.games[w.g],me=s.me;
 const message=(w.g===53?def.banner?.(w,me):def.banner?.(w))||'';
 if(w.g===53&&me<0&&def.inRange(w,0)&&arenaTick!==w.play.turn){
  arenaTick=w.play.turn;chime([784,988],.025)
 }
 if(w.g===47){
  const signal=def.read(w);
  cue.classList.toggle('jumpNow',signal.lit);
  cue.classList.toggle('starJump',!!signal.perfect&&signal.lit);
  if(me<0&&signal.lit&&arenaTick!==w.play.end){
   arenaTick=w.play.end;chime(signal.sudden?[770,1030]:[820],.032)
  }
 }
 if(w.g===43){
  const {points,pop,danger}=def.read(w);
  cue.classList.toggle('waitLight',!pop&&!points);
  cue.classList.toggle('goLight',!!points&&!danger);
  cue.classList.toggle('dangerLight',danger);
  // Sound the alarm on the first red frame, even between Remote polls.
  const alarm=w.born+Math.round(w.play.warn*1000);
  if(danger&&w.play.warn!=null&&alarm!==arenaTick){
   arenaTick=alarm;chime([880,530,880],.035)
  }
 }
 if(message!==callout){
  cue.textContent=callout=message;cue.hidden=!message
  // The three rising notes and the bass drop follow the rendered floor
  // on TV, handheld and practice, including between network snapshots.
  if(w.g===31&&!w.play.result){
   const beat=def.beat(w);
   if(beat<=3)chime(beat<=0?[131,523,784]:[[494],[392],[330]][beat-1],beat<=0?.044:.028)
  }
 }
 const actor=w.b[me];
 if(w.g===33&&def.call?.(w)&&arenaTick!==w.play.duck.turn){
  arenaTick=w.play.duck.turn;chime([420,600,415],.024)
 }
 if((typeof fanfare==='undefined'||!fanfare?.action||w.g===50)&&![33,38,41,43,44,46,47,48,49,51].includes(w.g)&&actor?.stamp&&actor.stamp!==arenaTick){
  arenaTick=actor.stamp;chime(w.g===35&&me===w.lead?[210,97]:[395,650],.024)
 }
 if(me<0&&w.g===38){
  const last=Math.max(w.play.history[0]?.at??-1,w.play.gateAt??-1);
  if(last>=0&&last!==arenaTick){
   arenaTick=last;chime(last===w.play.gateAt?[880,1175,1480,1760]:[780,1040,1310],.028)
  }
 }
 if(w.sides){
  const [a,b]=w.play.scores;
  const key=a+'-'+b;
  if(arenaScore&&key!==arenaScore&&me<0)chime([525,660,832],.035);
  arenaScore=key
 }
 if(def.hud&&!handset?.big){ctx.save();def.hud(w,me,{ctx,labels:scene.labels,project:(x,z,y)=>scene.project(x,z,y),text,ms,people:s.people});ctx.restore()}
}

const duelRoot=$('duel');
function launchDuel(s){
 if(!duelView||duelGame!==s.game){
  duelGame=s.game;
  try{portraitSheet??=scene.headshots?.()}catch{}
  if(portraitSheet)duelRoot.style.setProperty('--faces','url('+portraitSheet+')');
  duelView=C[C.teams.modes[s.game]].create({root:duelRoot,esc,face,chime,press:key=>{
   if(state?.duel&&state.me>=0&&!dialog.open)actionMove(key)
  }})
 }
 duelView.frame(s,now())
}
const clock=()=>'<span id="clock" role="timer"></span>';
// Alternate inputs share the same local prediction and delivery queue
// as joystick actions. The two-choice games latch side at the time of tap.
const extra=globalThis.PartyControls?.create({skills,chime,read:()=>state,clock:now,stick:()=>axis,
 blocked:()=>dialog.open||command||practiceOver(),send(packet){
  if(pending.length>(state?.game===46?1:8))return;
  pending.push(packet);queueDrive()
 }});
const five=globalThis.PartyFive?.create({skills,chime,roomNow:now,state:()=>state,blocked:()=>dialog.open||command||practiceOver(),
 tap(packet){pending.push(packet);queueDrive()},
 trace(value,start){
  localMoves.ink=value;
  if(!solo)C.festival.games[44].sample(localMoves.brush??=[],state.world,Math.round(now()),value);
  if(start)pending.push('skill');
  if(axis[1]===value)queueDrive();else setAxis(0,value)
 }});
globalThis.Spot?.audio.bind({audio:()=>audio,muted:()=>muted});
const reduceMotion=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
let rehearsal;
const handset=globalThis.PartyHandset?.create({$,esc,face,sheet:()=>{
 try{portraitSheet??=scene?.headshots?.()}catch{}
 return portraitSheet
}});
// Paired controllers can draw a clock and buttons from the room snapshot.
// Keep simulation for precision controls and distance-sensitive prompts.
function padOnly(s){
 return !!(s?.world&&handset?.padFor(s,trial)&&![3,6,8,10,13,46].includes(s.world.g))
}
function resumeMotion(){
 motion=C.motion();
 motion.accept(state,Date.now(),Math.max(0,now()-state.now)*2,!!solo,true);
 if(!solo)motion.input(Date.now(),axis)
}
function paint(){
 paintRoom();
 handset?.update(state,trial);
 const seat=$('returningSeat');
 if(seat){
  seat.hidden=!state?.waitingSeat;
  if(!seat.hidden)seat.textContent=(state.phase==='done'?'Points saved':'Watching · Back next game')+' · '+state.waitingSeat.total+' pts'
 }
}
function paintRoom(){
 closeArtPreview();
 showDrivers(state);
 $('gameHeader').append(leaders);
 leaders.hidden=true;leaders.classList.toggle('liveThree',false);leaders.replaceChildren();leaderKey='';replayFrame=-1;lastScore=0;
 if(!state?.quick){raceView?.close();raceQueue=null}
 const s=state,mode=s?.phase,room=mode==='lobby',plaza=s&&C.plaza(s),playing=['aim','run','action'].includes(mode),tv=s?.me<0,live=!!s?.world;
 document.body.className=(plaza?'plaza ':playing?'arena ':s?'busy ':'')+(live?'live ':'')+(tv?'display ':'')+(room?'room ':'');
 if(trial)document.body.classList.add('trying');
 if(document.body.dataset){
  const game=s&&!plaza&&s.game!=null?s.game:-1;
  document.body.dataset.game=String(game);
  globalThis.PartyVenues?.show(game,$('sky'));
  document.body.dataset.spotlight=analogSpotlight(game)?'stick':[53,59,61].includes(game)?'buttons':globalThis.Spot?.handles(game)?'field':'';
  document.body.dataset.phase=mode||'home';
  document.body.dataset.crowd=s?.people.length>7?'large':'small';
  if(mode!=='intro')rehearsal=null;
  else if(!rehearsal||rehearsal.game!==game)rehearsal=globalThis.PartyDirector?.rehearse(s,now());
  document.body.classList.toggle('rehearsal',!!rehearsal)
 }
 $('quick').hidden=!!s;$('invite').hidden=!room||!!solo;$('logo').hidden=!!s&&!room;
 $('board').hidden=!playing;
 pad.hidden=tv||(!live&&(mode!=='aim'||s.start[s.me]?.out||s.people[s.me].ready))||mode==='action'&&[25,38,41,43,44,46,47,48,53,59,61].includes(s.game);
 hint.classList.toggle('urgent',false);
 hud.hidden=panel.hidden=gates.hidden=skills.hidden=hint.hidden=true;
 panel.classList.toggle('brief',mode==='intro');
 panel.classList.toggle('results',mode==='done'||mode==='break');
 document.body.classList.toggle('social',!!s&&!plaza&&!playing&&!['quick','intro','done','break'].includes(mode));
 document.body.classList.toggle('grabbing',!!s?.world?.claw);
 document.body.classList.toggle('festival',!!s?.world?.play);
 document.body.classList.toggle('putting',s?.world?.g===38);
 cue.hidden=true;callout=arenaScore='';arenaTick=-1;
 cue.classList.toggle('jumpNow',false);cue.classList.toggle('starJump',false);
 if(s?.world?.g===7){
  try{portraitSheet??=scene.headshots?.()}catch{}
  if(portraitSheet)photo.style.setProperty('--faces','url('+portraitSheet+')');
  photoView??=window.PartyPhoto?.create({root:photo,face,esc,chime})
 }else if(photoView){photo.replaceChildren();photoView=null}
 extra?.clear();
 bar.innerHTML=panel.innerHTML=hud.innerHTML=skills.innerHTML=gates.innerHTML=hint.innerHTML='';
 if(!s){
  duelRoot.hidden=true;duelView=null;duelRoot.replaceChildren();
  bar.innerHTML=btn('host','Host party','primary')+btn('join','Join party')+'<span class="break"></span>'+btn('tv','TV mode','minor')+btn('solo','Play solo','minor');return
 }
 duelRoot.hidden=!s.duel;
 if(!s.duel&&duelView){duelView=null;duelRoot.replaceChildren();duelRoot.onclick=null}
 if(room&&tv)preparePortraits();
 const help=!tv&&!plaza&&!['intro','done','break','reveal'].includes(mode)?btn('rules','Help','help'):'';
 const canCheer=!tv&&!solo&&(['race','break','reveal'].includes(mode)||['team','write','vote','draw','bet'].includes(mode)&&s.people[s.me]?.ready);
 const group=s.warmup&&mode!=='intro';
 if(s.warmup)document.body.classList.add('groupPractice');
 const groupBar=group?(tv?'<span id="warmTimer" role="timer"></span>'+btn('leave','Leave','quit'):
  (mode==='race'&&s.backers?.some(a=>a.includes(s.me))?reactionPad():'')+
  btn('rules','Practice','warmTimer','id="warmTimer" title="Practice rules and options"')+
  (s.host?btn('scoreNow','Play now','gold'):'')+(!s.host?btn('leave','Leave','quit'):'')):'';
 const quit=groupBar||(trial?(trial.room.host&&!trial.room.series?btn('gameList','Games','minor'):'')+'<span role="timer" id="trialTime"></span>'+btn('retryTrial','Retry')+btn('finishTrial','Play','gold'):(canCheer?reactionPad():'')+help+btn('leave',solo?'Exit':'Leave','quit')),series=s.series;
 if(s.duel){
  document.body.classList.remove('social');document.body.classList.add('dueling');
  hud.hidden=false;hud.innerHTML=pill(esc(gameTitle(s)))+(series?pill(series.round+'/'+series.rounds):'')+clock();
  bar.innerHTML=quit;launchDuel(s);return
 }
 if(mode==='quick'){
  document.body.classList.add('tapping');
  raceView??=window.PartyTapView({scene,chime,press:pressTile,esc});
  bar.innerHTML=quit;
  raceView.frame(s,now(),projectTaps(s));
  $('tapRace').querySelector('.raceHeader').append(leaders);
  return
 }
 if(live){
  if(!tv){
   skills.hidden=false;
   if(s.game===38){
    skills.innerHTML='<label id="aimRail"><span>Drag to aim</span><input aria-label="Aim across the green" id="puttAim" type="range" min="-425" max="425" step="1" value="0"></label>'+btn('skillspecial','Putt','gold','id="ability"');
    const slider=$('puttAim');
    if(slider){
     slider.oninput=()=>setPuttAim(Number(slider.value)/100);
     slider.value=String(Math.round(puttTarget()*100))
    }
   }else if(!extra?.mount(s)&&!five?.mount(s))skills.innerHTML=plaza?['Punch','Fart','Jump','Dance'].map((k,i)=>btn('skill'+k.toLowerCase(),k,'skill s'+i)).join(''):btn('skillspecial',buttonText(s),'gold','id="ability"');
  }
  hint.hidden=false;hint.textContent=job(s)
 }
 if(plaza){
  if(mode==='roulette'&&s.draw){
   gates.hidden=false;
   gates.innerHTML=s.offers.map((g,i)=>'<div class="portal c'+i+'"><span>'+esc(C.teams.title(g,humans(s)))+'</span></div>').join('')
  }
  if(mode==='ballot'){
   gates.hidden=false;
   gates.innerHTML=s.offers.map((g,i)=>btn('gate'+i,esc(C.teams.title(g,humans(s)))+'<b></b>','portal c'+i,tv?'disabled':'aria-pressed="false"')).join('')
  }
  if(room){
   bar.innerHTML=pill(solo?'Solo':(s.availablePlayers??s.people.length)+' / 12')+(s.host?btn('games','Start party','primary'):tv?pill(s.people.length?'Host picks on their phone':'First phone in is host'):pill('Waiting for host'))+(!tv?btn('change','Character','minor'):'')+quit;
  }else{
   hud.hidden=false;hud.innerHTML=pill('Game '+series.round+'/'+series.rounds)+pill(series.finale?'Vote on the finale':mode==='ballot'?'Pick a castle':'Random draw')+clock();
   bar.innerHTML=(s.host&&mode==='ballot'?btn('choose','Lock votes','gold'):'')+quit
  }
  return
 }
 hud.hidden=false;hud.innerHTML=pill(esc(gameTitle(s)))+(series?pill(series.round+'/'+series.rounds):'')+(playing&&C.survivalModes[s.game]?pill('<span id="survivalRound">'+C.survivalModes[s.game]+' '+(s.game===1?s.turn:1)+'/5</span>'):'')+(s.practicing?.length?pill(s.practiceEnds?'<span id="holdTimer">Practice</span>':'Paused'):mode!=='done'?clock():'');
 const ready=s.people[s.me]?.ready;
 if(s.legs>1&&s.leg&&['team','reveal'].includes(mode))hud.insertAdjacentHTML('afterbegin','<span class="pill leg">Round '+s.leg+'/'+s.legs+'</span>');
 if(playing){
  const claw=s.game===8&&s.world?.claw;
  $('board').classList.toggle('clawBoard',!!claw);
  if(claw){
   const owner=s.me===s.lead;
   hud.innerHTML=pill(tv?'The Clawfather':owner?'You’re the claw':'You’re a toy')+pill('<span id="grabRound">Grab '+claw.round+'/5</span>')+clock();
   $('board').innerHTML='<span class="clawSide '+(owner?'mine':'')+'">Claw <strong>'+claw.catches+'</strong></span><small>5 grabs</small><span class="toySide '+(!owner&&!tv?'mine':'')+'">Toys <strong>'+claw.misses+'</strong></span>';
   bar.innerHTML=quit;return
  }
  $('board').hidden=true;
  if(!live){
   hint.hidden=false;
   hint.textContent=mode==='run'?'Bump +1 · Pop +2':tv?'Aim on your phones':ready?'Shot locked · Waiting for friends':'Tap a rival or drag to aim';
  }
  bar.innerHTML=quit;
  return
 }
 panel.hidden=false;panel.scrollTop=0;bar.innerHTML=quit;
 if(mode==='done'||mode==='break'){
  panel.innerHTML=podium(s);
  if(s.start.some(p=>p.score>0)||mode==='done'&&s.series&&s.people.some(p=>p.total>0)){
   const sprinkles=document.createElement('div');sprinkles.className='sprinkles';
   sprinkles.setAttribute('aria-hidden','true');
   for(let j=0;j<36;j++){
    const paper=document.createElement('i');
    paper.style.cssText='left:'+(j*37%100)+'%;animation-delay:'+((j*17%31)*.036)+'s;--tilt:'+(j%2?1:-1);
    sprinkles.append(paper)
   }
   $('cheers').append(sprinkles);setTimeout(()=>sprinkles.remove(),3100)
  }
  if(mode==='break'&&C.menu.includes(s.upNext)){
   const next=document.createElement('div');
   next.className='onDeck randomNext';
   next.textContent='Up next · '+C.teams.title(s.upNext,humans(s));
   panel.querySelector('.gameLabel')?.after(next)
  }
  if(mode==='break'&&series?.playlist&&C.menu.includes(series.playlist[series.round])&&(solo&&(series.spotlightTen||series.tour||series.freshFive||series.newSix||series.everyone)||C.pool(humans(s)).includes(series.playlist[series.round])))
   panel.insertAdjacentHTML('beforeend','<div class="onDeck">Up next · '+(series.finale&&series.round===series.rounds-1?'Vote on the finale':esc(C.teams.title(series.playlist[series.round],humans(s))))+'</div>');
  bar.innerHTML=(s.host?mode==='break'?btn('lobby','End party'):(series?btn('games','Play again','gold'):btn('gameList','Back to games','gold'))+btn('lobby','Plaza'):pill(mode==='break'?'Next game soon':'Waiting for host'))+quit;
  return
 }
 if(mode==='intro'){
  if(s.until-now()>C.countdownMs+1800)preparePortraits();
  if(s.warmup){
   panel.innerHTML=rules(s)+'<div class="tryNote">Practice together · No party points</div>';
   return
  }
  const practice=!tv&&!ready&&window.PartyPractice,paused=s.practicing?.length,retried=s.practicing?.includes(s.me);
  const hostPractice=s.host&&!solo&&!tv&&(s.screenOn||humans(s)>1);
  const together=hostPractice?btn('practiceAll',s.warmed?'Practice again':'Practice together','practiceAll'):'';
  const note=s.warmed?'Next up · Scored round':hostPractice?'Practice together · '+C.warmupSeconds(s.game)+'s · No party points':s.screenOn?'Watch TV'+(s.partyMode==='hybrid'&&s.screenId?' '+s.screenId:'')+' · Play on your phone':'Try it pauses the countdown';
  if(s.host&&!solo&&paused&&s.awayPractice!=null)
   bar.innerHTML=btn('awayPractice','Resume party','gold')+quit;
  if(s.host&&!series&&!trial)bar.innerHTML=btn('gameList','Back to games','minor')+bar.innerHTML;
  const status='<span id="count"></span>';
  panel.innerHTML=rules(s)+'<div class="readyRow">'+
   (practice?btn('tryRound',retried?'Try again':'Try it','tryRound'):hostPractice?'':status)+together+
   (tv?'':ready?'<b>✓ Ready</b>':btn('ready','Play','gold'))+'</div>'+
   (practice||hostPractice?'<div class="tryNote">'+status+(paused?'':' · '+note)+'</div>':
    s.warmed?'<div class="tryNote">Practice over · Scored round next</div>':'');

  return
 }
 socialPanel(s,tv,ready);
 // Measure the launch controls with the score strip in place, including
 // on the first frame after the countdown and between the two burns.
 if(s.jet)showLeaders(s);
 globalThis.PartyStudio?.style(s,panel)
}
function trace(c,v,x,y,w,h,color='#4c187b',width=3.4){
 if(!v?.length)return;
 c.save();c.translate(x,y);c.scale(w/100,h/100);c.lineWidth=width;c.lineCap=c.lineJoin='round';c.strokeStyle=color;c.beginPath();
 v.forEach((a,i)=>c[!i||a>=10000?'moveTo':'lineTo'](a%100,Math.floor(a%10000/100)));c.stroke();c.restore()
}
// Stamps use the same normalized pen strokes as a drawing, including on TV.
// Every player sees the same basic shapes, never clues to the other players' words.
const shapePaths=[
 [15082,6080,6976,7669,8060,8250,8040,7631,6924,6020,5018,4020,3124,2431,2040,1850,2060,2469,3176,4080,5082],
 [11919,1981,8181,8119,1919],
 [11450,8086,8014,1450]
];
const racerParts=[
 [14916,1114,2534,2150,2566,1185,4983,6486,7878,8564,8536,7821,6213,4916,14635,5235,14665,5265,16339,6844,6350,6856,6361],
 [15079,6278,7373,8267,8759,8950,8741,8233,7327,6222,5021,3822,2727,1833,1341,1150,1359,1867,2773,3878,5079,13923,2705,13977,2795,13143,3157,14843,4857,16543,6557],
 [11032,7232,7213,8408,8446,1046,11056,8456,8492,7287,7269,1069],
 [18406,8494,18422,1322,1378,8478,15722,5778]
];
function refreshSketch(){
 const c=$('sketch').getContext('2d');
 c.clearRect(0,0,300,300);
 if(state.game===18&&state.card?.piece!=null){
  const lane=state.me%Math.max(2,Math.ceil(state.people.length/4));
  trace(c,draw,0,0,300,300,'#321345',5);
  trace(c,draw,0,0,300,300,'#'+C.racerInk(lane,state.card.piece).toString(16).padStart(6,'0'),2.8)
 }else trace(c,draw,0,0,300,300);
 $('ink').textContent=draw.length>=260?'Out of ink':Math.ceil(100-draw.length/2.6)+'% ink'+(!draw.length&&globalThis.PartyMidway?' · Tap or drag a stamp':'')
}
function addStamp(index,placed){
 const el=$('sketch');if(!el)return;
 const shape=placed||(index===3?racerParts[state.card.piece]:shapePaths[index]);
 if(!shape||draw.length+shape.length>260)return toast('Undo a stroke to make room.');
 // Keep a multi-stroke stamp atomic for Undo.
 (el.stamps??=[]).push([draw.length,draw.length+shape.length]);
 draw.push(...shape);refreshSketch();saveSocialDraft()
}
function sketch(){
 const el=$('sketch');
 const point=(e,start=false)=>{
  if(!el.hasPointerCapture(e.pointerId)||draw.length>=260)return;
  const b=el.getBoundingClientRect(),q=k=>Math.max(0,Math.min(99,Math.floor(k*100)));
  const a=q((e.clientX-b.left)/b.width)+100*q((e.clientY-b.top)/b.height);
  if(!start&&a===draw.at(-1)%10000)return;
  // Keep long, straight strokes cheap on high-frequency pointer devices.
  if(!start&&draw.length>1&&draw.at(-1)<10000){
   const u=draw.at(-2)%10000,b=draw.at(-1);
   const dx=a%100-u%100,dy=Math.floor(a/100)-Math.floor(u/100);
   const px=b%100-u%100,py=Math.floor(b/100)-Math.floor(u/100);
   if(Math.abs(dx*py-dy*px)<.55*Math.hypot(dx,dy)&&dx*px+dy*py>0&&px*px+py*py<=dx*dx+dy*dy)draw.pop()
  }
  draw.push(a+(start?10000:0));return true
 };
 el.onpointerdown=e=>{
  if(e.isPrimary===false||e.button>0)return;
  el.setPointerCapture(e.pointerId);if(point(e,true))refreshSketch()
 };
 el.onpointermove=e=>{
  if(!el.hasPointerCapture(e.pointerId))return;
  // Keep quick curves from becoming straight chords on a busy phone.
  // Sample at most four sub-events and repaint once for this burst.
  const batch=e.getCoalescedEvents?.()||[];
  let dirty=false;
  for(let j=0;j<batch.length;j+=Math.ceil(batch.length/4))dirty=point(batch[j])||dirty;
  if(point(e)||dirty)refreshSketch()
 };
 el.onpointerup=e=>{if(point(e))refreshSketch()};
 el.onlostpointercapture=saveSocialDraft;
 globalThis.PartyMidway?.stamps(el,k=>k===3?racerParts[state.card.piece]:shapePaths[k],refreshSketch,
  (k,placed)=>addStamp(k,placed));
}
// Anonymous ballots are replaced in place by the same cards with authors and results.
function face(p){
 return '<i aria-hidden="true" class="guestFace" style="background-position:'+facePosition(p.char)+'">'+(portraitSheet?'':icons[p.char])+'</i>'
}
// Match the same interleaved part assignment as the room. Only the
// public ready flag changes here. The drawing stays private until betting.
function partBoard(s,compact=false){
 const lanes=Math.max(2,Math.ceil(s.people.length/4)),names=['Head','Body','Legs','Hat'];
 const rows=Array.from({length:lanes},(_,lane)=>{
  if(compact&&lane!==s.me%lanes)return '';
  const pieces=s.people.map((p,i)=>{
   if(i%lanes!==lane||p.left)return '';
   return '<span data-piece="'+i+'" class="'+(i===s.me?'myPart':'')+'">'+
    (compact?'':face(p))+'<b>'+names[Math.floor(i/lanes)]+'</b></span>'
  }).join('');
  return '<div>'+(compact?'':'<strong>#'+(lane+1)+'</strong>')+pieces+'</div>'
 });
 return '<section class="partBoard'+(compact?' compactParts':'')+'">'+rows.join('')+'</section>'
}
function crowd(s){
 const guests=s.people.map((p,i)=>p.left||p.bot||p.reader?'':'<div data-guest="'+i+'">'+face(p)+'<b>'+esc(i===s.me?'You':p.name)+'</b></div>').join('');
 return '<div class="crowd">'+guests+'</div>'
}
// A private blueprint is matched locally. Coalesce fast taps into one
// request and persist prefixes so late players keep all completed pieces.
function blueprint(q,miss=false){
 const count=recipe.length,next=q.options[q.plan[count]];
 $('recipe').innerHTML='<div class="partStrip">'+q.plan.map((k,j)=>
  '<b class="'+(j<count?'fitted':j===count?'wanted':'')+'">'+(j<count?'✓':esc(q.options[k].split(' ')[0]))+'</b>'
 ).join('')+'</div><strong>'+(next?(miss?'Try again · ':'Tap ')+esc(next):'Built!')+'</strong>';
 panel.querySelectorAll('.answers button').forEach((el,i)=>{
  el.classList.toggle('partHint',miss&&i===q.plan[count])
 })
}
async function saveParts(el,retries=0){
 if(!el||$('recipe')!==el||state?.phase!=='team'||!state.card?.plan||state.people[state.me]?.ready)return;
 if(command){setTimeout(()=>saveParts(el,retries),120);return}
 const length=recipe.length;
 if(length<=(state.card.progress?.length||0))return;
 await send('move',{value:recipe.slice(),turn:state.turn,phase:state.phase});
 if($('recipe')!==el)return;
 if(length<recipe.length)return saveParts(el);
 if((state.card.progress?.length||0)<length){
  if(retries<2)setTimeout(()=>saveParts(el,retries+1),400);
  else el.innerHTML=btn('retryParts','Tap to reconnect','gold')
 }
}
function workbench(s){
 if(s.builds.some(b=>b.id!=null)){
  const rows=s.builds.map(({i,id,correct,fast,team,sync})=>{
   const earned=correct.filter(Boolean).length+Number(fast||!!sync)+Number(team);
   return '<div class="workTeam"><strong>'+face(s.people[i])+esc(i===s.me?'You':s.people[i].name)+'</strong>'+
    '<small>Team '+(id+1)+(sync?' · Sync':team?' ✓':'')+'</small><span>'+correct.map(ok=>'<b class="'+(ok?'right':'wrong')+'">'+(ok?'✓':'×')+'</b>').join('')+'</span><b>'+(fast?'⚡ ':'')+'+'+earned+'</b></div>'
  }).join('');
  const winners=[...new Set(s.builds.filter(b=>b.fast).map(b=>b.id+1))];
  const soloCrew=s.people.length<4;
  const launch=soloCrew&&winners.length?'Liftoff! Fastest builders +1':winners.length?(winners.length>1?'Tied crews ':'Liftoff! Crew ')+winners.join(' & ')+' · +1 speed':'Points for every fitted part!';
  return question(launch)+'<section class="workshop matchResults">'+rows+'</section><div class="ballotTitle">'+(s.leg===1?'Next build · Fit part 4 together!':s.builds.some(b=>b.sync)?'In sync! Same +1 as speed.':'Both builds complete!')+'</div>'
 }

 const builds=s.builds.map(({i,partner,correct,fast})=>{
  const duo=[partner,i].map(j=>'<strong>'+face(s.people[j])+esc(j===s.me?'You':s.people[j].name)+'</strong>').join('');
  return '<div class="workTeam">'+duo+'<span>'+correct.map(ok=>'<b class="'+(ok?'right':'wrong')+'">'+(ok?'✓':'×')+'</b>').join('')+'</span><b>'+(fast?'⚡ ':'')+'+'+(correct.filter(Boolean).length+Number(fast))+'</b></div>'
 }).join('');
 return question(s.prompt)+'<section class="workshop">'+builds+'</section><div class="ballotTitle">'+(s.leg===1?'Next build coming up!':'Both builds complete!')+'</div>'
}
function dealBoard(s){
 // Show tablemates before anyone commits. Results arrive together, never
 // in the order people tapped their phones.
 const reveal=s.phase==='reveal',own=s.tables.findIndex(t=>t.includes(s.me));
 const grid=s.tables.map((table,k)=>{
  if(!table.length||(!reveal&&s.me>=0&&own!==k))return '';
  const members=table.map(i=>{
   const pick=s.sides?.picks?.[i],points=s.sides?.earned?.[i];
   const text=pick==null?'Time':esc(s.sides.opts[pick])+' <span class="dealAward">+'+points+'</span>';
   return '<div class="'+(i===s.me?'myDeal':'')+'">'+face(s.people[i])+
    '<b>'+esc(i===s.me?'You':s.people[i].name)+'</b>'+
    (reveal?'<strong class="'+(pick===1?points?'stole':'busted':'')+'">'+text+'</strong>':'')+'</div>'
  }).join('');
  const thefts=reveal?table.filter(i=>s.sides.picks[i]===1).length:0;
  const label=!reveal?'':thefts===1?' · Clean getaway!':thefts?' · Busted!':table.some(i=>s.sides.picks[i]===0)?' · Safe!':' · Time’s up';
  return '<section data-table="'+k+'" class="'+(k===own?'myTable':'')+'"><h3>'+['★','◆','●'][k]+' '+(k===own?'Your table ':'Table ')+(k+1)+label+'</h3>'+members+'</section>'
 }).join('');
 return '<div class="dealBoard '+(reveal?'dealt':s.me<0?'seating':'mySeat')+'">'+grid+'</div>'
}
// Assemble replays only from public, locked picks. Keep each collision
// within its own table, including when several tables bust at once.
function socialReplay(s){
 if(s.phase!=='reveal'||!s.sides?.picks)return '';
 const portrait=i=>'<span>'+face(s.people[i])+'<b>'+esc(s.people[i].name)+'</b></span>';
 if(s.game===23&&s.sides.stumped)return '<div class="dealReplay mindSurprise">'+portrait(s.spotlight)+
  '<strong>Fooled everyone!<small>'+esc(s.sides.opts[s.sides.answer])+'</small></strong></div>';
 if(s.game!==20)return '';
 const {picks}=s.sides;
 const tables=s.tables||[picks.map((_,i)=>i)];
 const busts=tables.map((table,k)=>({k,table,thieves:table.filter(i=>picks[i]===1)})).filter(b=>b.thieves.length>=2);
 if(!busts.length)return '';
 const replay=({thieves,k})=>{
  const label=(s.tables?'Table '+(k+1)+' · ':'')+thieves.length+' steals';
  return '<div class="dealReplay">'+portrait(thieves[0])+'<strong>Busted!<small>'+label+'</small></strong>'+portrait(thieves[1])+'</div>'
 };
 if(s.me<0&&busts.length>1)return '<div class="dealRoll">'+busts.map(replay).join('')+'</div>';
 return replay(busts.find(b=>b.table.includes(s.me))||busts[0])
}
function resultsSides(s){
 if(s.tables)return dealBoard(s);
 const {opts,picks,counts,earned}=s.sides;
 const columns=opts.map((opt,k)=>{
  const matching=s.game===23&&s.sides.answer===k;
  const picked=picks.flatMap((v,i)=>v===k?[i]:[]).sort((a,b)=>matching?Number(b===s.spotlight)-Number(a===s.spotlight):0).map((i,index)=>{
   const guest=matching&&s.spotlight===i;
   return '<span style="--order:'+index+'" class="'+(s.me===i?'you ':'')+(guest?'mindStar':matching?'mindPair':'')+'">'+face(s.people[i])+'<b>'+(guest?'★ ':'')+esc(s.people[i].name)+'</b><strong>+'+earned[i]+'</strong></span>'
  }).join('');
  const hit=s.game===23&&s.sides.answer===k;
  return '<div class="'+(hit?'mindHit':'')+'"><h3>'+(hit?'★ ':'')+esc(opt)+'<b>'+counts[k]+'</b></h3>'+picked+'</div>'
 }).join('');
 const missed=picks.flatMap((v,i)=>v==null&&!s.people[i].left?[esc(s.people[i].name)]:[]);
 if(opts.length===3)return '<section class="split">'+columns+'</section>'+(missed.length?'<small>Time ran out · '+missed.join(', ')+'</small>':'');
 const total=counts[0]+counts[1],percent=total?Math.round(100*counts[0]/total):50;
 const meter='<div class="roomMeter" aria-hidden="true"><i style="width:'+percent+'%"></i></div>';
 return meter+'<section class="split">'+columns+'</section>'+(missed.length?'<small>Time ran out · '+missed.join(', ')+'</small>':'')
}
// A laugh is a toggle. Save a private draft in case the clock expires
// or a phone reconnects, then submit the whole selection on Done.
let ballotDraft;
function ballotFor(s){
 const id=[s.code,s.since,s.turn,s.me,s.game].join('/');
 if(ballotDraft?.id!==id||s.likeSeq>ballotDraft.seq||s.people[s.me]?.ready)
  ballotDraft={id,seq:s.likeSeq||0,likes:new Set(s.myLikes),role:s.roleQuiz?.pick};
 return ballotDraft
}
function toggleLaugh(i){
 const s=state;
 if(!s?.approvals||s.me<0||s.people[s.me].ready||!s.choices[i]||s.choices[i].mine||command)return;
 const draft=ballotFor(s),el=panel.querySelector('[data-do="vote'+i+'"]');
 if(!el)return;
 const yes=!draft.likes.delete(i);
 if(yes)draft.likes.add(i);
 el.classList.toggle('chosen',yes);el.setAttribute('aria-pressed',String(yes));
 el.querySelector('.cardID').textContent=yes&&s.roleQuiz?.target!==i?'✓':String.fromCharCode(65+i);
 saveBallot(s,draft)
}
function guessRole(i){
 const s=state;
 if(!s?.roleQuiz?.options[i]||s.me<0||s.people[s.me]?.ready||command)return;
 const draft=ballotFor(s);
 draft.role=i;
 panel.querySelectorAll('.guessRole button').forEach((el,k)=>el.setAttribute('aria-pressed',String(k===i)));
 saveBallot(s,draft)
}
function saveBallot(s,draft){
 const value={likes:[...draft.likes],seq:++draft.seq,role:draft.role};
 // A final ballot always supersedes any in-flight draft. Ignore older
 // acknowledgements on the phone as well as in the room.
 clearTimeout(draft.timer);
 const save=async retry=>{
  if(draft!==ballotDraft||draft.seq!==value.seq||state?.turn!==s.turn||
    state?.since!==s.since||state?.code!==s.code||state?.people[s.me]?.ready)return;
  try{await remote('move',{value,turn:s.turn,phase:s.phase})}
  catch{if(!retry&&now()<s.until-370)draft.timer=setTimeout(()=>save(true),230)}
 };
 draft.timer=setTimeout(()=>save(false),Math.min(115,Math.max(0,s.until-now()-500)))
}
// A tap still votes immediately. A held drawing can be inspected in a
// full-size overlay without spending the vote, including on a small phone.
let artHold;
function closeArtPreview(){
 if(!artHold)return;
 clearTimeout(artHold.timer);
 artHold.zoom?.remove();
 artHold=null
}
function inspectDrawing(button,answer){
 let suppress=false;
 button.onpointerdown=e=>{
  if(e.button!==0||e.isPrimary===false)return;
  closeArtPreview();suppress=false;
  const hold=artHold={x:e.clientX,y:e.clientY};
  hold.timer=setTimeout(()=>{
   if(artHold!==hold||!button.isConnected)return;
   const canvas=hold.zoom=document.createElement('canvas');
   canvas.id='artPreview';canvas.width=canvas.height=480;
   trace(canvas.getContext('2d'),answer,0,0,480,480);
   document.body.append(canvas);suppress=true
  },330)
 };
 button.onpointermove=e=>{
  if(artHold&&!artHold.zoom&&Math.hypot(e.clientX-artHold.x,e.clientY-artHold.y)>12)closeArtPreview()
 };
 button.onpointercancel=button.onpointerleave=button.onpointerup=closeArtPreview;
 button.oncontextmenu=e=>e.preventDefault();
 button.onclick=e=>{
  if(suppress&&e.detail!==0){e.preventDefault();e.stopPropagation()}
  suppress=false
 }
}
// Spend the first third of the reveal on the two
// drawings the room argued over, then leave the complete gallery up.
// Reading the room clock avoids replaying the cut on a late reconnect.
function artCloseup(s,mimic){
 if(s.game!==22||s.phase!=='reveal'||s.gallery||s.oddArtist==null||!s.subjects)return;
 const left=Math.min(3000,(s.until-s.since)/3)-Math.max(0,now()-s.since);
 if(!(left>250))return;
 const odd=s.choices.find(c=>c.author===s.oddArtist);
 if(!odd)return;
 const cards=[odd,mimic].filter(Boolean);
 const cut=document.createElement('div');
 cut.className='artCloseup';
 cut.innerHTML=cards.map((card,k)=>{
  const letter=String.fromCharCode(65+s.choices.indexOf(card)),n=card.count||0;
  return '<figure><strong>'+letter+' · '+(k?'Decoy':'Impostor')+'</strong>'+
   '<canvas aria-label="Drawing '+letter+'" width="480" height="480"></canvas>'+
   '<b>'+esc(s.subjects[1-k])+'</b><figcaption>'+esc(s.people[card.author].name)+' · '+n+(n===1?' vote':' votes')+'</figcaption></figure>'
 }).join('');
 cut.querySelectorAll('canvas').forEach((c,i)=>trace(c.getContext('2d'),cards[i].answer,0,0,480,480));
 panel.append(cut);
 // A stale timer can only remove its own node.
 setTimeout(()=>cut.remove(),left)
}
function voteWall(s,tv,ready){
 const reveal=s.phase==='reveal',art=s.game===22,invest=s.game===16;
 const round=s.heats>1?'Group '+s.heat+'/'+s.heats+' · ':'';
 const likes=s.approvals&&!tv?ballotFor(s).likes:null;
 if(likes&&!ready)bar.insertAdjacentHTML('afterbegin',btn('lockLaughs','Done','gold','id="lockLaughs"'));
 const top=Math.max(0,...s.choices.map(c=>c.count||0));
 const theme={
  2:['Pick the best excuse','Off the hook!'],16:['Invest '+PartyStandings.score(s.investment??1000,16)+' in one pitch','Funded!'],
  17:[s.editorWeight===1?'Pick your favorite headline':'Pick one headline · Your vote counts twice!','Front page!'],19:['Pick the best reply','Reply of the night!'],
  22:[s.gallery?'No odd entry · 1 point per vote':tv?'Spot the impostor': 'Tap the odd one · Hold to zoom','']
 }[s.game]||['Pick the funniest','Crowd favorite!'];
 const title=reveal?(art?s.outcome[0]+(s.fooled!=null?' Fooled '+s.fooled+' · +'+s.start[s.oddArtist].score:''):!top?'No votes this time':s.choices.filter(c=>c.count===top).length>1?'It’s a tie!':theme[1]):
  ready?(invest?'Investments locked':'Votes locked in'):s.approvals?
   (s.game===17?(s.people[s.subject]?.left||s.editorWeight===1?'Tap funny headlines':'Tap funny headlines · Guest pick ×2'):s.game===19?'Tap the funniest replies · Roles revealed next':'Tap every answer that makes you laugh'):theme[0];
 const compact=reveal&&s.heats>1;
 const caption=compact?(tv?'<small id="groupReady"></small>':btn('nextGroup','Next group','gold','id="groupReady"')):
  reveal?(s.approvals||s.game===17?'<small>+1 for voting · Once per game</small>':''):'<small id="count"></small>';
 // Select only after ballots close. Equal counts keep their shuffled order.
 const mimic=art&&reveal&&!s.gallery&&s.oddArtist!=null?s.choices.filter(c=>c.author!==s.oddArtist&&c.count>0).sort((a,b)=>b.count-a.count)[0]:null;
 const cards=s.choices.map((c,i)=>{
  const winner=reveal&&(art&&!s.gallery?c.author===s.oddArtist:top>0&&c.count===top);
  const count=invest?'$'+c.count?.toLocaleString('en-US'):s.game===17?c.count+' pts':c.count+(c.count===1?' vote':' votes');
  const selected=likes?.has(i)||s.myPick===i;
  const stat=reveal?'<footer>'+face(s.people[c.author])+'<b>'+esc(s.people[c.author].name)+'</b><strong>'+count+'</strong></footer>':'';
  const mark=!reveal&&(c.mine||selected&&!likes)?'<em>'+(c.mine?'Yours':'Your vote')+'</em>':'';
  const tag='<b class="cardID">'+(winner?(invest?'$':art&&!s.gallery?'!':'★'):selected&&likes&&s.roleQuiz?.target!==i?'✓':String.fromCharCode(65+i))+'</b>';
  const content=art?'<canvas class="drawing" aria-label="Drawing '+String.fromCharCode(65+i)+'" width="190" height="190"></canvas>':'<span>'+esc(c.answer)+'</span>';
  const meter=reveal&&!art&&top?'<i class="voteBar" style="width:'+Math.round(100*c.count/top)+'%"></i>':'';
  const stamp=reveal&&s.game===17&&s.editorPick===i?'<small class="editorsPick">★ '+esc(s.people[s.subject].name)+'’s pick'+(s.editorWeight===1?'':' ×2')+'</small>':winner&&s.game===2?'<i class="approved">Approved</i>':'';
  const subject=art&&reveal&&s.subjects?'<small class="artSubject">'+(c===mimic?'Decoy · ':winner?'Odd · ':'')+esc(s.subjects[Number(winner)])+'</small>':'';
  const guesses=art&&reveal&&!s.gallery&&c.count?'<b class="guessTotal" aria-label="'+count+'">'+c.count+(c.count===1?' vote':' votes')+'</b>':'';
  const html=tag+guesses+content+mark+stamp+subject+stat+(c.motive?'<small class="motive">'+esc(c.motive)+'</small>':'')+meter;
  return btn('vote'+i,html,'entry'+(winner?' best':'')+(c===mimic?' artTwin':'')+(selected?' chosen':'')+(c.mine&&!reveal?' own':''),'style="--order:'+i+'" '+
    (likes&&!c.mine?'aria-pressed="'+!!selected+'" ':'')+(tv||ready||reveal||c.mine?'disabled':''))
 }).join('');
 const funding=invest&&s.investment===750?'<small>'+(reveal?'Smaller group · $750 per vote':'Smaller group, smaller budget')+'</small>':'';
 const roleResult=s.roleResult==null?'':'<small>'+(s.roleResult?'Role guessed! +1':'Role missed')+'</small>';
 const brief=(reveal&&art||compact?'':question(s.prompt))+'<div class="ballotTitle">'+esc(round+title)+funding+roleResult+caption+'</div>';
 const quiz=s.roleQuiz;
 const bonus=quiz&&!tv&&!ready?'<section class="guessRole"><strong>Guess the goal behind reply '+String.fromCharCode(65+quiz.target)+' · +1</strong>'+
  quiz.options.map((v,i)=>btn('roleChoice'+i,esc(v),'','aria-pressed="'+(ballotFor(s).role===i)+'"')).join('')+'</section>':'';
 panel.innerHTML=brief+'<section class="ballots wall'+s.game+' '+(art?'artGrid':'')+(reveal?' revealed':'')+'" data-size="'+s.choices.length+'">'+cards+'</section>'+bonus;
 panel.querySelectorAll('.drawing').forEach((c,i)=>{
  // A large TV with two or three drawings benefits from a sharper print.
  const size=tv&&s.choices.length<=6?420:280;
  c.width=c.height=size;trace(c.getContext('2d'),s.choices[i].answer,0,0,size,size);
  if(!tv&&!ready&&!reveal&&!s.choices[i].mine)inspectDrawing(c.parentElement,s.choices[i].answer)
 })
 if(art&&reveal)artCloseup(s,mimic)
}
function question(t){
 const guest=state?.game===17&&state.subject!=null?state.people[state.subject]:null;
 const lead=state?.game===23?state.people[state.spotlight]:null;
 const flag=lead?'<span class="newsFlash mindLead">'+face(lead)+(lead.left?'Guest left · Majority wins':state.spotlight===state.me?'You’re in the spotlight!':esc(lead.name)+'’s pick')+'</span>':guest?'<span class="newsFlash">'+face(guest)+esc(guest.name)+(guest.left?' · Away':' · Pick ×'+state.editorWeight)+'</span>':'';
 return '<h2 class="question">'+flag+esc(t)+'</h2>'
}
// Keep unsent work in the current tab only. No text or strokes leave the
// phone until the player presses Send. A new turn always discards the draft.
const draftSlot='party-private-draft';
function isDraftTurn(s){
 return !!s?.code&&s.me>=0&&!s.people[s.me]?.ready&&['write','draw'].includes(s.phase)
}
function draftId(s){return [s.code,s.since,s.turn,s.me,s.game].join('/')}
function clearSocialDraft(){try{sessionStorage.removeItem(draftSlot)}catch{}}
function saveSocialDraft(){
 if(trial||!isDraftTurn(state))return;
 const data=state.phase==='write'?$('quip')?.value:draw;
 if(!data?.length){clearSocialDraft();return}
 try{sessionStorage.setItem(draftSlot,JSON.stringify({id:draftId(state),data,stamps:$('sketch')?.stamps}))}catch{}
}
function restoreSocialDraft(s){
 if(trial||!isDraftTurn(s))return;
 try{
  const saved=JSON.parse(sessionStorage.getItem(draftSlot));
  if(!saved||saved.id!==draftId(s)){clearSocialDraft();return}
  const text=$('quip');
  if(text&&typeof saved.data==='string'){
   text.value=saved.data.slice(0,100);text.oninput({target:text})
  }else if($('sketch')&&Array.isArray(saved.data)&&!draw.length){
   draw=saved.data.slice(0,260);$('sketch').stamps=saved.stamps||[]
  }
 }catch{clearSocialDraft()}
}
addEventListener('pagehide',saveSocialDraft);
function socialPanel(s,tv,ready){
 const q=s.card||{},mode=s.phase;
 const title=t=>'<p>'+esc(t)+'</p>';
 const choice=(a,key)=>'<div class="answers">'+a.map((v,i)=>btn(key+i,esc(v))).join('')+'</div>';
 try{portraitSheet??=scene.headshots?.()}catch{}
 if(portraitSheet)panel.style.setProperty('--faces','url('+portraitSheet+')');
 if(s.jet)return C.jets.mount(s,{panel,esc,chime,fire:(body,boost)=>{
  if(command||state?.turn!==s.turn||state.phase!=='team')return;
  return send('move',{value:{body,boost,at:Math.round(now())},turn:s.turn,phase:s.phase})
 }});
 if(mode==='vote'||mode==='reveal'&&s.choices.length>=(s.game===22?1:2))return voteWall(s,tv,ready);
 if(mode==='reveal'){
  if(s.builds){panel.innerHTML=workbench(s);return}
  const next=s.legs>1&&s.leg<s.legs?title(s.game===20?'Next deal coming up':s.game===23?'New spotlight coming up!':'Next build coming up!'):'';
  panel.innerHTML=s.sides?(socialReplay(s)||question(s.prompt)+'<div class="ballotTitle">'+esc(s.outcome[0])+'</div>')+resultsSides(s)+next:
    next+(s.outcome||[]).map(title).join('')+(s.choices.length&&s.game!==22?question(s.choices[0].answer):'');
 }else if(mode==='bet'||mode==='race'){
  const supporters=s.backers?.map((players,j)=>'<div><b>'+(j+1)+'</b>'+players.map(i=>face(s.people[i])).join('')+'</div>').join('');
  const betting=mode==='bet';
  const displayBet=tv?'Choose on your phone':'Backed #'+(s.myPick+1)+' · Boost on gold!';
  const racingLane=s.backers?.findIndex(fans=>fans.includes(s.me))??-1;
  const raceTitle=betting?'Pick a racer to boost!':racingLane>=0?'Your racer · #'+(racingLane+1):'Creature sprint';
  panel.innerHTML='<h2>'+raceTitle+'</h2>'+
   '<canvas id="race" width="1120" height="'+s.race.length*300+'"></canvas>'+
   (betting?tv||ready?'<div class="ballotTitle">'+displayBet+'<small id="count"></small></div>':choice(q.options,'opt'):
    (supporters?'<div class="backers">'+supporters+'</div>':'')+'<p id="finish"></p>')
  if($('sprintBoost'))$('sprintBoost').innerHTML='<span>Boost</span><i></i><i></i><i></i>'
 }else if(tv||ready){
  const line=tv?({write:'Write on your phones',draw:'Draw on your phones',team:s.game===23?(s.people[s.spotlight]?.left?'Choose the most popular answer':'Guess their secret pick'):s.game===20?'Make a deal out loud':'Match parts on your phones'})[mode]:'You’re in!';
  const opts=s.publicOptions||s.game===20&&['Share','Steal'];
  panel.innerHTML=question(s.prompt)+(opts?'<div class="publicOptions">'+opts.map(v=>'<b>'+esc(v)+'</b>').join('')+'</div>':'')+'<div class="ballotTitle">'+esc(line)+'<span id="count"></span></div>'+(s.game===12?'<strong class="buildCrew" id="crewMeter"></strong>':'')+(s.tables?dealBoard(s):s.game===18&&mode==='draw'?partBoard(s):crowd(s));
 }else{
  panel.innerHTML=question(s.prompt||C.games[s.game]);
  if(s.tables)panel.innerHTML+=dealBoard(s);
  if(q.title)panel.innerHTML+='<h2>'+esc(q.title)+'</h2>';
  if(q.tip&&s.game!==18)panel.innerHTML+=title(s.game===23&&s.people[s.spotlight]?.left?'Choose the most popular answer.':q.tip);
  if(mode==='write'){
   if(q.quick)panel.innerHTML+=btn('sendQuick','<small>Tap to send</small> '+esc(q.quick),'spark','id="quickReply"');
   if(q.starter)panel.innerHTML+=btn('icebreaker','<small>Need a start?</small> '+esc(q.starter)+'…','spark','id="spark"');
   panel.innerHTML+='<textarea id="quip" maxlength="100" rows="3" aria-label="Your answer" placeholder="Make them laugh…"></textarea><div class="sendRow"><small id="ink">0 / 100</small>'+btn('submit','Send answer','gold')+'</div>';
   $('quip').oninput=e=>{
    $('ink').textContent=e.target.value.length+' / 100';
    if($('spark'))$('spark').disabled=!!e.target.value;
    if($('quickReply'))$('quickReply').disabled=!!e.target.value.trim();
    saveSocialDraft()
   }
   restoreSocialDraft(s)
  }
  if(mode==='draw'){
   if(s.game===18){
    panel.innerHTML+='<div class="drawBadge">'+face(s.people[s.me])+esc(q.tip)+'</div>'+partBoard(s,true)
   }
   const stamps=s.game===18&&q.piece!=null?btn('stamp3','Stamp a '+['head','body','pair of legs','hat'][q.piece],'partStamp'):
     ['◯','□','△'].map((c,k)=>btn('stamp'+k,c,'shapeStamp','aria-label="Stamp a '+['circle','square','triangle'][k]+'"')).join('');
   panel.innerHTML+='<div class="stampRow">'+stamps+'</div><canvas aria-label="Draw here" width="300" height="300" id="sketch"></canvas><small id="ink">100% ink</small><div class="row">'+btn('undoStroke','Undo')+btn('wipe','Clear')+btn('draw','Submit','gold')+'</div>';sketch();restoreSocialDraft(s);refreshSketch()
  }
  if(['team','guess'].includes(mode)){
   if(q.board)panel.innerHTML+='<p class="departures">'+q.board.map(esc).join('<br>')+'</p>';
   if(q.plan){
    if(recipe.length<q.progress.length)recipe=q.progress.slice();
    panel.innerHTML+='<div id="recipe" aria-live="polite"></div>'+choice(q.options,'piece')+
     '<small class="buildCrew" id="crewMeter"></small>';
    blueprint(q)
   }else if(q.recipe)panel.innerHTML+='<div class="blueprint">'+q.recipe.map((a,i)=>'<span>'+(i+1)+'. '+esc(a)+'</span>').join('')+'</div>';
   else if(q.size)panel.innerHTML+='<p id="recipe">'+recipe.length+' / '+q.size+'  '+recipe.map(i=>esc(q.options[i])).join(' · ')+'</p>'+choice(q.options,'piece')+'<div class="row">'+btn('undo','Undo')+btn('build','Submit','gold',(recipe.length===q.size?'':'disabled ')+'id="buildParts"')+'</div>';
   else if(s.game===20)panel.innerHTML+=choice(q.options.length===3?
    ['Share · +3','Steal · +6 vs Share','Trap · +3 vs Steal']:['Share · +3','Steal · +6 if alone'],'opt');
   else panel.innerHTML+=choice(q.options||[],'opt')
  }
 }
}
// Use the room clock and the server's speed order. The little mid-lane
// surges die away before the line so shared finishes stay level.
function race(s){
 const c=$('race');if(!c)return;
 const ctx=c.getContext('2d'),time=(now()-s.since)/1000,running=s.phase==='race';
 const ms=time*1000,end=s.jumps?C.sprintFinishMs/1000:7;
 const fraction=Math.max(0,Math.min(1,(time-1)/(end-1)));
 const gold=running&&C.boostGold(time*1000);
 const fastest=Math.max(...s.race.map(r=>r.speed||1));
 const finishers=s.winners??[s.winner];
 const colors=['#d72e72','#1365bf','#009584'];
 const still=typeof reduceMotion!=='undefined'&&reduceMotion;
 if(!globalThis.PartyStudio?.sprint?.(s,time,gold)){
 ctx.save();ctx.scale(2,2);
 s.race.forEach(({pieces,speed},j)=>{
  ctx.save();ctx.translate(0,j*150);
  const color=colors[j],won=running&&fraction===1&&finishers.includes(j);
  const fill=ctx.createLinearGradient(0,0,0,150);
  fill.addColorStop(0,won?'#fff89f':'#fff');fill.addColorStop(1,won?'#ffcf48':['#ffd8ec','#c7f2ff','#c4ffe0'][j]);
  ctx.fillStyle=fill;ctx.fillRect(0,0,560,150);
  ctx.fillStyle=color;ctx.fillRect(0,0,46,150);ctx.fillRect(0,146,560,4);
  ctx.font='1000 27px system-ui';ctx.textAlign='center';ctx.fillStyle='white';ctx.fillText(j+1,23,85);
  for(let a=0;a<16;a++)for(let b=0;b<2;b++){
   ctx.fillStyle=(a+b)%2?'#fff':'#3c2855';ctx.fillRect(483+9*b,a*9,9,9)
  }
  ctx.fillStyle=color+'44';for(let i=0;i<16;i++)ctx.fillRect(56+i*26,135,16,3);
  const power=s.power?.[j]||0;
  const rank=speed/fastest;
  // Keep racers close until the last burst. Only the fastest touches the line.
  const d=running?Math.min(1,fraction*(1-(1-rank)*(.28+.72*fraction**5))+.045*Math.sin(fraction*Math.PI)*Math.sin(time*3+j*3)):.47;
  if(running)for(let i=0;i<3;i++){
   ctx.fillStyle='#3b145638';ctx.fillRect(53+35*i,8,30,10);
   ctx.fillStyle=color;ctx.fillRect(53+35*i,8,30*Math.min(1,Math.max(0,power-i)),10);
   const fans=s.backers[j],bonus=fans.reduce((n,k)=>n+(s.perfectBoosts?.[k]||0),0)/Math.max(1,fans.length);
   ctx.fillStyle='#ffb300';ctx.fillRect(53+35*i,8,30*Math.min(1,Math.max(0,bonus-i)),10);
   if(gold&&i===1){
    ctx.fillStyle='#ffc20d';ctx.fillRect(214,0,132,25);
    ctx.font='1000 17px system-ui';ctx.fillStyle='#592542';ctx.fillText('★ BOOST! ★',280,19)
   }
  }
  const pos=103+380*d;
  ctx.fillStyle='#3b145633';ctx.beginPath();ctx.ellipse(pos,131,38,5.5,0,0,2*Math.PI);ctx.fill();
  let leap=0;
  if(running&&s.jumps){
   const gate=C.sprintObstacle(j,ms),hit=s.backers[j].some(i=>s.jumps[i]===1);
   if(ms>4900&&ms<gate.close+420){
    // The obstacle approaches the sled and passes under it at the end
    // of this lane's jump window, even when a rival changes speed.
    const x=pos+gate.travel*Math.min(490-pos,216);
    ctx.save();
    if(gate.lit){
     const call=Math.max(x,pos+50);
     ctx.beginPath();ctx.moveTo(call-15,90);ctx.lineTo(call,79);ctx.lineTo(call+15,90);
     ctx.lineWidth=12;ctx.strokeStyle='#321345';ctx.stroke();
     ctx.lineWidth=6;ctx.strokeStyle=hit?'#15f8a3':'#ffcb22';ctx.stroke()
    }
    ctx.translate(x,119);
    ctx.fillStyle=gate.lit?'#ffe22a':'#ff7c48';ctx.strokeStyle='#3b1456';ctx.lineWidth=3;
    if(j===0){
     ctx.beginPath();ctx.arc(0,0,13,0,Math.PI*2);ctx.fill();ctx.stroke();
     ctx.beginPath();ctx.arc(0,0,6,0,Math.PI*2);ctx.stroke()
    }else if(j===1){
     ctx.fillRect(-14,-14,28,28);ctx.strokeRect(-14,-14,28,28);
     ctx.beginPath();ctx.moveTo(-14,-14);ctx.lineTo(14,14);ctx.moveTo(14,-14);ctx.lineTo(-14,14);ctx.stroke()
    }else{
     ctx.beginPath();ctx.moveTo(-10,12);ctx.lineTo(10,4);ctx.lineTo(-10,-4);ctx.lineTo(10,-12);ctx.stroke();
     ctx.fillRect(-15,-16,30,7);ctx.strokeRect(-15,-16,30,7)
    }
    ctx.restore()
   }
   if(hit)leap=15*Math.max(0,1-((ms-gate.close)/420)**2)
  }
  const bob=still?0:running?6*Math.sin(time*14+j):3*Math.sin(time*6+j);
  ctx.translate(pos,78+bob-leap);ctx.rotate(still?0:.055*Math.sin(time*10+j));
  if(!running){
   const zoom=still?1:1.09+.09*Math.sin(time*2+j*2.1);
   ctx.scale(zoom,zoom)
  }
  if(running&&fraction>0&&fraction<1){
   ctx.fillStyle=color;for(let i=0;i<3;i++)ctx.fillRect(-60-(i+Math.sin(12*time))*5,i*9-8,15+i*4,2.8)
  }
  pieces.forEach((part,k)=>{
   const mount=running||still?1:Math.min(1,Math.max(0,(time-.1*k)/.32));
   const size=1-.36*(1-mount)**2+.08*Math.sin(Math.PI*mount);
   ctx.save();ctx.translate((k%2?-1:1)*12*(1-mount)**2,[-23,9,34,-42][k]);
   ctx.scale(size,size);
   if(k===2&&!still)ctx.rotate(.35*Math.sin(time*19));
   trace(ctx,part,-32,-20,64,43,'#310746',8);
   trace(ctx,part,-32,-20,64,43,'#'+C.racerInk(j,k).toString(16).padStart(6,'0'),4.5);
   ctx.restore()
  });
  ctx.restore()
 });
 ctx.restore();
 }
 if(running){
  const boost=$('sprintBoost'),claps=s.cheers?.[s.me]||0,locked=time>5.4;
  const lane=s.backers?.findIndex(group=>group.includes(s.me))??-1;
  const jumping=locked&&s.jumps&&lane>=0;
  const gate=jumping&&C.sprintObstacle(lane,ms),jump=s.jumps?.[s.me];
  // A tap in the jump window gets immediate feedback, while the room
  // alone confirms a clear. The last boost predates this cue by >=870ms.
  const pendingJump=jumping&&!jump&&Date.now()-reactedAt<480&&ms>=gate.open;
  if(boost){
   const lit=jumping?gate.lit&&!jump&&!pendingJump:gold&&claps<3;
   boost.classList.toggle('turbo',lit);
   const label=jumping?pendingJump?'Jumping!':jump===1?'Cleared!':jump||ms>=gate.close?'Missed!':lit?'Jump!':'Get set':
    locked?'Sprint!':claps>=3?'Charged!':lit?'Go!':'Boost';
   if(boost.dataset.claps!==String(claps)||boost.firstElementChild.textContent!==label){
    boost.dataset.claps=String(claps);
    boost.dataset.do=jumping?'cheer3':'cheer2';
    boost.classList.toggle('finalJump',!!jumping);
    boost.firstElementChild.textContent=label;
    boost.setAttribute('aria-label',jumping?gate.name+' · '+label:label+' · '+claps+' of 3 boosts used');
    if(jumping&&lit)chime([760,1060],.04);
    boost.querySelectorAll('i').forEach((e,i)=>e.classList.toggle('spent',i<claps))
   }
   boost.disabled=(jumping?!lit:claps>=3||locked)||Date.now()-reactedAt<810;
  }
  const result=!finishers.length?'No boosts · No winner':finishers.length>1?'Tie! Creatures '+finishers.map(j=>j+1).join(' & '):'Creature '+(s.winner+1)+' wins!';
  let text=locked?'Final sprint!':!s.cheers?'Cheer for your pick!':s.me>=0&&!boost?'Watch the race!':claps>=3?'Next up · Jump on gold!':gold?'Boost now for extra speed!':'Tap Boost on gold · 3 chances!';
  if(locked&&s.jumps&&ms<8000){
   if(jumping)text=pendingJump?'Jumping the '+gate.name.toLowerCase()+'!':jump===1?gate.name+' cleared!':jump||ms>=gate.close?'Missed the '+gate.name.toLowerCase()+'!':
    gate.name+' · '+(gate.lit?'Jump now!':'Jump on gold!');
   else{
    const calls=s.race.flatMap((_,i)=>C.sprintObstacle(i,ms).lit?['#'+(i+1)]:[]);
    text=calls.length?'Jump! '+calls.join(' & '):'Each lane jumps on gold!'
   }
  }
  if(fraction===1)text=result;
  const status=$('finish');
  if(status.textContent!==text){status.textContent=text;if(fraction===1)chime([523,659,784,1047])}
  if(fraction===1&&s.builders?.length&&finishers.length){
   const row=panel.querySelector('.backers');
   if(row&&!row.dataset.credits){
    const credits=finishers.map(k=>{
     const crew=s.builders.filter(i=>i%s.race.length===k);
     return crew.length?'<div><b>Made #'+(k+1)+'</b>'+crew.map(i=>face(s.people[i])+'<small>'+esc(s.people[i].name)+'</small>').join('')+'</div>':''
    }).join('');
    if(credits){row.dataset.credits='1';row.innerHTML=credits}
   }
  }
 }
}
function effect(a){
 if(!state?.world||state.me<0||practiceOver()||state.draw&&now()>=state.draw.at)return;
 if(state.world.g<0){
  const time=Date.now(),p=state.world.b[state.me];
  if(p.fall||p.shield>1.5||!Object.hasOwn(C.plazaDelays,a)||time-localMoves[a]?.start<C.plazaDelays[a])return;
  const pos=motion.frame(time)[state.me];
  const [x,z]=Math.hypot(...axis)>.05?axis:[p.dx,p.dz],length=Math.hypot(x,z)||1;
  localMoves[a]={kind:a,start:time,x:pos.x,z:pos.z,dx:x/length,dz:z/length};
  if(!pending.includes(a))pending.push(a)
 }else if(a==='special'&&!pending.length){
  const w=state.world,self=w.b[state.me];
  if(w.g===38){
   const at=localMoves.guide??w.t;
   if(C.putt.wait(w.play.shots[state.me],at)||C.putt.wait(localMoves.putt,at))return;
   // Capture exactly this stroke, independent of the next drag.
   localMoves.putt={at,seen:localMoves.seen??w.t,previous:self.stamp,aimX:puttTarget()}
  }
  if(w.g===0||w.g===6){
   const start=now();
   if(bumperWait(w,self,start)>.100001)return;
   localMoves.special={start,previous:self.stamp}
  }
  if(globalThis.Spot?.handles(w.g)){
   // Recharge keeps running between snapshots. Judge the press by the
   // clock on this phone, as the room will, not by the last reply.
   const age=Math.max(0,Math.floor((now()-w.at)/50))*.05,p={...self,wait:Math.max(0,(self.wait||0)-age-1e-6)};
   Spot.press({game:w.g,axis:axis.slice(),button:0,ready:C.festival.games[w.g]?.ready?.({...w,t:w.t+age},p,state.me)??(!p.wait||(w.play?C.festival.canQueue?.(w,p,state.me):C.canBuffer?.(w,p))||false)})
  }
  if(analogSpotlight(w.g)){
   // A second thumb can trigger a dash just as the first lets go. Use
   // the direction at contact even if the room is still processing a move.
   if(!solo)feedback?.windup?.(seq+1,axis);
   pending.push({skill:'skill',vector:axis,pressedAt:Math.round(now())})
  }else pending.push('skill')
 }
 else return;
 queueDrive();
 if(typeof fanfare!=='undefined'&&fanfare?.action?.(state,a))return;
 if(state.world.g===38)chime([890,445],.023);
 else if(state.world.g===6)chime([258,487,191],.041);
 else if(state.world.g===0)chime([171,252,342],.034);
 else if(a==='fart')raspberry();else chime(a==='punch'?[186,90]:[506,780])
}
// The joystick owns only its own pointer. A second thumb need not generate
// a synthetic click (and on iOS often won't while the first stays down).
skills.addEventListener('pointerdown',e=>{
 const a=e.target.closest('[data-do]')?.dataset.do;
 if(!a?.startsWith('skill')||e.button!==0||stick?.id===e.pointerId)return;
 e.preventDefault();
 effect(a.slice(5))
});
document.addEventListener('click',async e=>{
 const a=e.target.closest('[data-do]')?.dataset.do;if(!a)return;
 if(a.startsWith('skill')){
  // Keyboard and assistive activation produce a click with no press count.
  if(e.detail===0||!window.PointerEvent)effect(a.slice(5));
  return
 }
 chime([515],.04);
 if(a.startsWith('cheer')){react(+a.slice(5));return}
 if(a==='switchView'){
  const was=padOnly(state);
  handset?.toggle(state,trial);
  if(was&&!padOnly(state))resumeMotion();
  return
 }
 if(a==='practiceAll'&&state?.host&&!solo&&state.phase==='intro'&&!state.warmup)
  return send('groupPractice',{phase:'intro',turn:state.turn});
 if(a==='scoreNow'&&state?.host&&state.warmup)
  return practiceOver()?schedule(0):send('startScoring',{id:state.warmup.id});
 if(a==='tryRound')return tryRound();
 if(a==='gameList'){
  if(command)return;
  const game=trial?.room||state;
  if(!game?.host||game.series||game.game<0)return;
  if(trial)endTrial(false);
  dialog.close();
  return send('freePlay',{game:game.game})
 }
 if(a==='retryTrial'&&trial){endTrial(false);return tryRound()}
 if(a==='awayPractice'&&state.host&&state.awayPractice!=null){
  const seat=state.awayPractice;
  return modal('<h2>Resume the party?</h2><p>'+esc(state.people[seat].name)+' has finished the practice timer. Resume without waiting for them to tap Play? They keep their seat and score. Other players can finish practicing.</p>'+
   btn('resumePractice:'+state.turn+':'+seat,'Resume party','gold')+btn('close','Keep waiting'))
 }
 if(a.startsWith('resumePractice:')){
  dialog.close();
  const [,turn,seat]=a.split(':');
  if(state?.host&&state.turn===+turn&&state.awayPractice===+seat)
   return send('resumePractice',{phase:'intro',turn:+turn,seat:+seat});
  return toast('Practice status changed')
 }
 if(a==='finishTrial'||a==='backTrial')return endTrial(a==='finishTrial');
 if(a==='ready')return actionMove(true);
 if(a==='nextGroup'&&state?.phase==='reveal'&&state.heats>1)return actionMove('nextGroup');
 if(a==='rules'){
  if(state.world){keys={};resetStick();setAxis(0,0)}
  drag=null;
  const change=state.host&&!state.series&&!trial?btn('gameList','Change game'):'';
  const tvSetup=!solo&&code&&state.me>=0&&state.partyMode!=='remote'?btn('addTV','TV setup','minor'):'';
  const group=state.warmup?'<p>Everyone is practicing. These points won’t count. The same game is next.</p>':'';
  modal(rules(state,true)+group+'<div class="helpActions">'+btn('close','Keep playing','gold')+change+tvSetup+(state.warmup?btn('leave','Leave','quit'):'')+
   '</div><small class="still">The game clock keeps running.</small>');return
 }
 if(a==='close')dialog.close();
 else if(a==='host'&&modes)modal(modes.picker(btn)+cancel);
 else if(a.startsWith('host:')){hostMode=a.slice(5);signup(false)}
 else if(a==='host'||a==='join')signup(a==='join');
 else if(a==='tv')screenLink?.tvMode();
 else if(a==='playHere'&&state?.canHostHere&&state.phase==='lobby')signup(false,'',true);
 else if(a.startsWith('tv:'))screenLink?.action(a);
 else if(a==='displayHybrid'&&!command){setKey(crypto.randomUUID());send('create',{tv:true,partyMode:'hybrid'})}
 else if(a==='linkScreen')screenLink?.connect();
 else if(a==='offerHost')hostList(state);
 else if(a==='hostSeat'){
  const {seat,join,char}=e.target.closest('[data-do]').dataset,guest=state.people[+seat];
  if(!hostMatch(state,+seat,+join,+char))return hostList(state);
  modal('<h2>Pass host to '+esc(guest.name)+'?</h2><div class="inviteActions">'+
   btn('passHost','Pass host','gold','data-seat="'+seat+'" data-join="'+join+'" data-char="'+char+'"')+btn('offerHost','Back')+'</div>')
 }
 else if(a==='inviteAgain')invite();
 else if(a==='passHost'){
  const {seat,join,char}=e.target.closest('[data-do]').dataset;
  if(!hostMatch(state,+seat,+join,+char)){
   hostList(state);return toast('The players changed. Pick again.')
  }
  send('passHost',{seat:+seat,join:+join,char:+char})
 }
 else if(a==='addTV')screenLink?.showPin();
 else if(a==='copyTV')screenLink?.copy();
 else if(a==='presentTV')screenLink?.present();
 else if(a==='fullTV')screenLink?.fullscreen();
 else if(a==='toggleScreen'){$('partySound').click();screenLink?.update(state,state)}
 else if(a==='resumeSeat'||a==='retrySeat'){
  const {room,tv,session}=e.target.closest('[data-do]').dataset;
  screenLink?.resume(room,tv==='1',session==='1')
 }
 else if(a==='display'&&!command){setKey(crypto.randomUUID());send('create',{tv:true})}
 else if(a.startsWith('pick')){
  char=+a.slice(4);dialog.querySelectorAll('.roster button').forEach((b,i)=>b.setAttribute('aria-pressed',i===char));dialog.querySelector('input[name=nickname]').placeholder=C.names[char]
 }else if(a==='shareRoom'){
  try{await navigator.share({title:'OffTask Party',text:'Join my party · '+code,url:inviteURL()})}
  catch(err){if(err.name!=='AbortError')toast('Use Copy link to share your party.')}
 }else if(a==='copy'){
  // Leave a selectable address on screen even if clipboard access is limited.
  const link=inviteURL(),help=$('inviteHelp');
  help.textContent=link;help.classList.add('joinLink');
  try{await navigator.clipboard.writeText(link);e.target.textContent='Copied!'}
  catch{if(help.isConnected)dialog.querySelector('.error').textContent='Select the link above to copy it.'}
 }else if(a==='solo')modal('<h2>Choose your player</h2>'+cards('cpu')+cancel);
 else if(a.startsWith('cpu')){
  char=+a.slice(3);solo={practice:true,people:[{name:name||C.names[char],char}],input:{}};C.lobby(solo,Date.now());
  dialog.close();sync(soloView())
 }else if(a==='change'){
  char=state.people[state.me].char;modal('<h2>Choose a friend</h2>'+cards('swap',state.people.filter((p,i)=>i!==state.me&&!p.bot).map(p=>p.char))+cancel)
 }else if(a.startsWith('swap')){char=+a.slice(4);localStorage.setItem('party-char',char);send('swap',{char})}
 else if(a==='shuffleCard'){shuffleCard=null;showShuffle()}
 else if(a==='reshuffle')showShuffle()
 else if(a==='toggleFinale'&&shuffleCard){shuffleCard.finale=!shuffleCard.finale;renderShuffle()}
 else if(a==='launchShuffle'&&shuffleCard)send('series',shuffleCard)
 else if(a==='games'){if(settings.mode==='single')settings.mode='vote';category=0;picker()}
 else if(a.startsWith('group')){category=+a.slice(5);picker()}
 else if(['vote','random','single'].includes(a)){settings.mode=a;picker()}
 else if(a.startsWith('rounds')){settings.rounds=+a.slice(6);picker()}
 else if(a==='spotlightTen'||a==='newSix'||a==='freshFive'||a==='tour'||a==='bosses'||a==='everyone')send('series',{mode:a});
 else if(a==='rivals')send('series',{mode:'rivals'});
 else if(a==='mix')send('series',{mode:'mix'});
 else if(a==='instant')send('series',{mode:'instant'});
 else if(a==='trio')send('series',{mode:'quick',rounds:3});
 else if(a==='series')send('series',settings);
 else if(a==='choose')send('choose');
 else if(a.startsWith('gate')&&state?.phase==='ballot')send('gate',{value:+a.slice(4),turn:state.turn});
 else if(a.startsWith('play'))send('start',{game:+a.slice(4),intro:true});
 else if(a==='lobby')send('lobby');
 else if(a==='sendQuick'&&state?.phase==='write'&&state.card?.quick){
  if(!$('quip')||$('quip').value.trim()||command)return;
  $('quip').disabled=true;actionMove(state.card.quick)
 }
 else if(a==='icebreaker'){
  const el=$('quip');if(!el||el.value||!state.card?.starter)return;
  el.value=state.card.starter+' ';el.oninput({target:el});el.focus()
 }
 else if(a==='submit'){const v=$('quip').value.trim();if(!v)return toast('Write an answer first.');$('quip').disabled=true;actionMove(v)}
 else if(a==='lockLaughs'&&state?.approvals){
  const draft=ballotFor(state);
  if(!command){
   clearTimeout(draft.timer);
   const likes=[...draft.likes];
   actionMove(draft.role!=null?{likes,role:draft.role,final:true}:likes)
  }
 }
 else if(a.startsWith('roleChoice'))guessRole(+a.slice(10));
 else if(a.startsWith('vote'))state?.approvals?toggleLaugh(+a.slice(4)):actionMove(+a.slice(4));
 else if(a.startsWith('opt'))actionMove(+a.slice(3));
 else if(a.startsWith('stamp'))addStamp(+a.slice(5));
 else if(a==='undoStroke'){
  const stamps=$('sketch').stamps;
  if(stamps?.at(-1)?.[1]===draw.length)draw.length=stamps.pop()[0];
  else if(draw.length)draw.splice(Math.max(0,draw.findLastIndex(v=>v>=10000)));
  refreshSketch();saveSocialDraft()
 }
 else if(a==='wipe'){draw=[];$('sketch').stamps=[];refreshSketch();saveSocialDraft()}
 else if(a==='draw'){if(draw.length<2){$('ink').textContent='Draw a line first';return}actionMove(draw)}
 else if(a==='retryParts')saveParts($('recipe'));
 else if(a.startsWith('piece')&&state.card?.plan){
  const q=state.card,k=+a.slice(5);
  const tray=$('recipe');
  if(!tray||recipe.length>=q.size||performance.now()<tray.retryAt)return;
  if(k!==q.plan[recipe.length]){
   // A stumble keeps every fitted piece. Give the player time to
   // see the highlighted part before accepting another tap.
   tray.retryAt=performance.now()+310;
   blueprint(q,true);chime([190],.03);return
  }
  recipe.push(k);blueprint(q);chime([620+recipe.length*90],.035);saveParts($('recipe'))
 }
 else if(a==='build'){if(recipe.length===state.card.size)actionMove(recipe);else $('recipe').textContent='Choose '+(state.card.size-recipe.length)+' more'}
 else if(a.startsWith('piece')||a==='undo'){
  if(a==='undo')recipe.pop();else if(recipe.length<state.card.size)recipe.push(+a.slice(5));
  $('recipe').textContent=recipe.length+' / '+state.card.size+'  '+recipe.map(i=>state.card.options[i]).join(' · ');
  $('buildParts').disabled=recipe.length!==state.card.size
 }
 else if(a==='leave')modal('<h2>Leave this party?</h2><div class="row">'+btn('exit','Leave','gold')+cancel+'</div>');
 else if(a==='exit'){if(!solo)remote('leave').catch(()=>{});reset()}
});
function analogSpotlight(g){
 return C.directional(g)
}
function resetStick(){
 if(stick?.floating&&stick.bounds){
  pad.removeAttribute('data-floating');
  pad.style.translate=pad.style.scale=''
 }
 stick=null
}
function startStick(e){
 if((e.button!=null&&e.button!==0)||dialog.open||practiceOver())return;
 // A new primary touch means the last finger is up. Recover if a browser
 // dropped its release while moving between the game and another app.
 if(stick){
  if(!e.isPrimary||e.pointerType!=='touch'||stick.type!=='touch'||world.hasPointerCapture?.(stick.id))return;
  resetStick()
 }
 e.preventDefault?.();
 const rect=pad.getBoundingClientRect(),bounds=world.parentElement?.getBoundingClientRect();
 const homeX=(rect.left??rect.x)+rect.width/2,homeY=(rect.top??rect.y)+rect.height/2;
 const rail=state.world.g===56,dx=e.clientX-homeX,dy=e.clientY-homeY;
 const rim=rect.width/2,r=Math.max(21,Math.min(24,rect.width*.19));
 // Grabbing the middle of the knob starts at the thumb, even slightly
 // off centre. The surrounding ring and rail arrows are instant directions.
 const grip=e.target===bpad&&Math.hypot(dx,rail?0:dy)<=Math.min(24,rim*.5);
 const onPad=pad.contains(e.target)||(rail?Math.abs(dx)<=rim+10&&Math.abs(dy)<=rect.height/2+10:Math.hypot(dx,dy)<=rim+10);
 const scale=Math.min(1,(rail?116:88)/Math.max(1,rect.width));
 // A finger landing against a screen edge must still have room to steer
 // outward. Never let its floating origin get closer than one throw.
 const edgeX=bounds?Math.max(bounds.left+r,Math.min(bounds.right-r,e.clientX)):e.clientX;
 stick={id:e.pointerId,type:e.pointerType,rail,grip,homeX,homeY,r,rim,
  x:onPad&&!grip?homeX:edgeX,y:onPad&&!grip?homeY:e.clientY,
  floating:!onPad,bounds,scale,halfW:rect.width*scale/2,halfH:rect.height*scale/2};
 // Some mobile browsers can lose cross-element capture from pad to
 // world. The window listeners below keep tracking only this pointer.
 try{world.setPointerCapture(e.pointerId)}catch{}
 moveStick(e)
}
function moveStick(e){
 const s=stick,home=Math.hypot(e.clientX-s.homeX,s.rail?0:e.clientY-s.homeY);
 if(home>s.rim+10)s.floating=true;
 // Cap the input offset independently of the visible pad size. On a
 // large TV controller a 75px push used to take 75px just to stop.
 if(!s.floating&&!s.grip&&home<=3){s.x=s.homeX;s.y=s.homeY}
 let dx=e.clientX-s.x,dy=s.rail?0:e.clientY-s.y;
 if(Math.abs(dx)>2&&Math.abs(dy)<=2+Math.abs(dx)*.1)dy=0;
 else if(Math.abs(dy)>2&&Math.abs(dx)<=2+Math.abs(dy)*.1)dx=0;
 const d=Math.hypot(dx,dy);
 if(d>s.r){
  s.x=e.clientX-dx*s.r/d;
  if(!s.rail)s.y=e.clientY-dy*s.r/d
 }
 if(s.floating&&s.bounds){
  const {homeX,homeY,scale,bounds,halfW,halfH}=s;
  const cx=Math.max(bounds.left+halfW,Math.min(bounds.right-halfW,s.x));
  const cy=Math.max(bounds.top+halfH,Math.min(bounds.bottom-halfH,s.y));
  if(!pad.hasAttribute('data-floating')){
   pad.setAttribute('data-floating','');
   pad.style.scale=String(scale)
  }
  pad.style.translate=(cx-homeX)+'px '+(cy-homeY)+'px'
 }
 // Keep a quiet centre without discarding short sideways strokes.
 const speed=d<=2?0:Math.min(1,(d-2)/(s.r-2))/d;
 setAxis(dx*speed,dy*speed)
}
function setAxis(x,z){
 const spotlight=analogSpotlight(state?.world?.g);
 if(spotlight&&state.world.g===56)z=0;
 const length=Math.hypot(x,z);
 // Small thumb travel reaches a run, with a quiet center for precise stops.
 const gain=state?.world?.g<0?(length<.055?0:Math.min(1,(length-.055)/.72)/length):1/Math.max(1,length);
 const next=[Math.round(x*gain*100)/100,Math.round(z*gain*100)/100];
 if(spotlight){
  const norm=Math.hypot(...next);
  if(norm>1){next[0]/=norm;next[1]/=norm}
 }
 if(next[0]===axis[0]&&next[1]===axis[1])return;
 axis=next;
 bpad.style.transform='translate('+axis[0]*58+'%,'+axis[1]*58+'%)';
 if(!solo&&motion){
  if(!padOnly(state))motion.input(Date.now(),axis);
  // Stream intermediate stick turns even while the room writes are busy.
  feedback?.push(seq+1,axis,'',true)
 }
 queueDrive()
}
function keysToAxis(){setAxis(+(keys.d||keys.arrowright||0)-(keys.a||keys.arrowleft||0),+(keys.s||keys.arrowdown||0)-(keys.w||keys.arrowup||0))}
addEventListener('keydown',e=>{
 if(!state?.world||dialog.open||state.me<0||e.target.matches('input,textarea'))return;const k=e.key.toLowerCase();
 if(state.game===38&&['arrowleft','arrowright','a','d'].includes(k)){
  e.preventDefault();
  const x=puttTarget();
  setPuttAim(x+(['a','arrowleft'].includes(k)?-.22:.22));return
 }
 if(extra?.key(e,k)||five?.key(e,k))return;
 if([46,47,48,53,59,61].includes(state.world.g))return;
 if(['a','s','d','w','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){e.preventDefault();keys[k]=1;keysToAxis()}
 else if(!e.repeat&&[' ','f','j','e'].includes(k)){e.preventDefault();effect(state.phase==='action'?'special':({' ':'punch',f:'fart',j:'jump',e:'dance'})[k])}
});
addEventListener('keyup',e=>{const k=e.key.toLowerCase();extra?.up(k);if(keys[k]){delete keys[k];keysToAxis()}});
addEventListener('blur',()=>{extra?.release();keys={};if(state?.world){resetStick();if(state.game!==44)setAxis(0,0)}});
// Decide tap vs drag in screen pixels before projecting onto the tilted board.
// A small release wobble must never reverse a tap-to-target shot.
const nearTouch=e=>Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<=10;
function aim(e,assist=true){
 const x=e.clientX-drag.x,z=(e.clientY-drag.y)/(scene.tilt||.86),p=Math.max(Math.hypot(x,z),Math.min(124,world.clientWidth*.27));
 const v=[x/p,z/p];
 return assist&&state?.game===1&&C.bubbleAim&&Math.hypot(...v)>=.08?C.bubbleAim(...v,state.start[state.me],state.start,state.turn):v
}
function puttTarget(){
 return localMoves.aimX??C.putt.aim(state.world.play,state.me)
}
function setPuttAim(x){
 if(state?.world?.g!==38||state.me<0||!Number.isFinite(x))return;
 localMoves.aimX=Math.max(-4.25,Math.min(4.25,x))
}
function aimOnGreen(e){
 const grip=localMoves.aimFinger;
 if(grip?.id!==e.pointerId)return;
 setPuttAim(grip.drag(e.clientX-grip.left))
}
world.onpointerdown=e=>{
 if(!state){
  const r=world.getBoundingClientRect(),port=r.width/r.height<.89;
  const i=port?[0,3,1,2][(e.clientY-r.top>r.height*.5?2:0)+(e.clientX>r.width*.5?1:0)]:Math.min(3,Math.floor(e.clientX/r.width*4));
  cast[i].emote=1+i%3;cast[i].stamp=now();chime([390+i*90,510+i*105]);return
 }
 const i=state.me;if(i<0||state.draw&&now()>=state.draw.at)return;
 if(state.world){
  if(state.world.g===53||state.world.g===59){
   // Tapping the visible spring or a painted platform is equivalent to
   // its button. Keep the controller-only phone and TV spectator inert.
   if(e.button!==0||!extra?.field||handset?.big||dialog.open||practiceOver())return;
   const {left,top}=world.getBoundingClientRect();
   if(extra.field(e.clientX-left,e.clientY-top,scene.project))e.preventDefault();
   return
  }
  if(state.world.g===38){
   if(e.button!==0||localMoves.aimFinger!=null)return;
   e.preventDefault();
   const {left,top}=world.getBoundingClientRect();
   localMoves.aimFinger={id:e.pointerId,left,drag:C.putt.drag(scene.project,state.world.b[i],puttTarget(),e.clientX-left,e.clientY-top)};
   world.setPointerCapture(e.pointerId);aimOnGreen(e);return
  }
  if([25,41,43,44,46,47,48,61].includes(state.world.g))return;
  return startStick(e)
 }
 if(state.phase!=='aim'||state.people[i].ready||state.start[i].out||command||locked||drag)return;
 world.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY,id:e.pointerId,value:[0,0]};
};
for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])pad.addEventListener(type,e=>world['on'+type](e));
// The low-power arena can end above the controls. Let the empty space
// between them accept a drag without stealing Help, Voice or action taps.
world.parentElement?.addEventListener('pointerdown',e=>{
 if(e.target===world.parentElement&&state?.world&&!pad.hidden)world.onpointerdown(e)
});
for(const type of ['pointermove','pointerup','pointercancel'])addEventListener(type,e=>{
 if(stick?.id===e.pointerId&&e.target!==world&&!world.contains?.(e.target)&&!pad.contains(e.target))
  world['on'+type](e)
});
world.onpointermove=e=>{
 if(localMoves.aimFinger?.id===e.pointerId){aimOnGreen(e);return}
 if(stick?.id===e.pointerId)moveStick(e);
 if(drag?.id===e.pointerId){
  const near=nearTouch(e);
  if(!near)drag.moved=true;
  drag.value=near?[0,0]:aim(e)
 }
};
world.onlostpointercapture=world.onpointercancel=e=>{
 if(localMoves.aimFinger?.id===e.pointerId)delete localMoves.aimFinger;
 if(drag?.id===e.pointerId)drag=null;
 if(stick?.id===e.pointerId){resetStick();setAxis(0,0)}
};
world.onpointerup=e=>{
 if(localMoves.aimFinger?.id===e.pointerId){aimOnGreen(e);delete localMoves.aimFinger;return}
 if(stick?.id===e.pointerId){resetStick();setAxis(0,0);return}
 if(drag?.id!==e.pointerId)return;
 let value=nearTouch(e)?[0,0]:aim(e,false);
 const i=state.me,me=state.start[i];
 // A short tap on a rival is an alternative to dragging. Empty space
 // remains a cancel gesture and never launches a bubble by accident.
 if(nearTouch(e)&&!drag.moved&&state.game===1){
  const rect=world.getBoundingClientRect();
  let best=Infinity;
  const duck=C.bubbleDuck?.(state.turn,state.start);
  if(duck){
   const [x,y,u]=scene.project(duck.x,duck.z);
   if(Math.hypot(drag.x-rect.left-x,drag.y-rect.top-y)<Math.max(16,.76*u)){best=0;value=C.duckShot(me,duck)}
  }
  for(const p of state.start){
   if(p===me||p.out)continue;
   const [x,y,u]=scene.project(p.x,p.z);
   const gap=Math.hypot(drag.x-rect.left-x,drag.y-rect.top-y);
   if(gap<=Math.max(18,.8*u)&&gap<best){
    const d=Math.hypot(p.x-me.x,p.z-me.z)||1;
    value=[(p.x-me.x)/d,(p.z-me.z)/d];best=gap
   }
  }
 }
 drag=null;
 if(Math.hypot(...value)<.08||state.people[i]?.ready)return;
 locked=C.bubbleAim?C.bubbleAim(...value,me,state.start,state.turn):value;
 chime([358,625]);actionMove(value)
};
function survivalHUD(s,d){
 const title=C.survivalModes[s.game],round=$('survivalRound');
 const stage=s.game===1?s.turn:s.game===3?Math.floor(s.world.sweep/(2*Math.PI))+1:(s.world.pops||0)+1;
 const label=title+' '+Math.min(5,stage)+'/5';
 if(round&&round.textContent!==label)round.textContent=label;
 // Replays must only expose hits that have happened on screen.
 const alive=C.survivors(s.people,d.b);
 for(const node of leaders.children){
  const live=alive.includes(Number(node.dataset.seat));
  node.classList.toggle('contender',live);
  node.classList.toggle('lastStanding',live&&alive.length===1)
 }
}
function drawGuide(d){
 const w=world.clientWidth,h=world.clientHeight;
 if(guide.width!==w||guide.height!==h){guide.width=w;guide.height=h}
 ctx.clearRect(0,0,w,h);
 const i=state?.me;
 // The crown is attached to one active survivor only. Never give away a
 // future pop by reading the settled round while the launch is playing.
 if(state?.game===1&&['aim','run'].includes(state.phase)){
  globalThis.PartyBubble?.hud(ctx,state,d,scene,now());
  if(i<0){
   const text=globalThis.PartyBubble?.hint(state,d);
   if(text&&hint.textContent!==text)hint.textContent=text
  }
  const live=C.survivors(state.people,d.b);
  const leader=live.length===1?d.b[live[0]]:null;
  if(leader&&!leader.out){
   const [x,y,u]=scene.project(leader.x,leader.z),r=Math.min(22,Math.max(9,u*.26));
   ctx.save();ctx.translate(x,y-.6*u);ctx.lineJoin='round';ctx.lineWidth=2.5;
   ctx.fillStyle='#ffdb26';ctx.strokeStyle='#5c2049';ctx.beginPath();
   ctx.moveTo(-.75*r,.25*r);ctx.lineTo(-r,-.65*r);ctx.lineTo(-.36*r,-.24*r);
   ctx.lineTo(0,-.92*r);ctx.lineTo(.36*r,-.24*r);ctx.lineTo(r,-.65*r);
   ctx.lineTo(.75*r,.25*r);ctx.closePath();ctx.stroke();ctx.fill();
   ctx.fillStyle='#ff2565';ctx.beginPath();ctx.arc(0,-.18*r,r*.18,0,Math.PI*2);ctx.fill();ctx.restore()
  }
 }
 if(state?.phase==='run'){
  for(const [j,p] of d.b.entries()){
   const gain=p.score-state.last.start[j].score;
   const [x,y,u]=scene.project(p.x,p.z),age=(d.tick-p.fell)/22;
   if(p.out&&age>=0&&age<1){
    ctx.save();ctx.globalAlpha=1-age;ctx.lineWidth=3;
    ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(x,y,(.5+age)*u,0,Math.PI*2);ctx.stroke();
    for(let k=0;k<9;k++){
     const a=k*Math.PI*2/9,r=(.6+age)*u;
     ctx.fillStyle=k%2?'#fff788':'#69ffff';ctx.beginPath();ctx.arc(x+r*Math.cos(a),y+r*Math.sin(a),u*.093,0,Math.PI*2);ctx.fill()
    }
    ctx.restore()
   }
   if(gain>0&&(!p.out||age<1)){
    ctx.save();ctx.font='900 '+Math.max(14,Math.min(22,u*.45))+'px system-ui';ctx.lineWidth=4;
    ctx.textAlign='center';ctx.strokeStyle='#360b62';ctx.fillStyle='#ffef56';
    ctx.strokeText('+'+gain,x,y-u*1.2);ctx.fillText('+'+gain,x,y-u*1.2);ctx.restore()
   }
  }
  return
 }
 if(i<0||state?.phase!=='aim'||state.start[i].out)return;
 const p=d.b[i],[x,y,u]=scene.project(p.x,p.z),v=drag?.value||locked;
 ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.beginPath();ctx.ellipse(x,y,u*.82,u*.74,0,Math.PI*.69,Math.PI*2.31);ctx.stroke();
 if(!v||!Math.hypot(...v)){
  const last=C.survivors(state.people,d.b);
  const msg=globalThis.PartyBubble?.hint(state,d)||(last.length===1&&last[0]===i?'Leading survival! Keep scoring':p.firstLoss?'Back in! Bump +1 · Pop +2':state.turn===5?'Final shot · Protect your star!':'Tap a rival or drag to aim');
  if(!state.people[i].ready&&hint.textContent!==msg)hint.textContent=msg;
  return
 }
 const power=Math.hypot(...v);
 if(power<.08){hint.textContent='Release here to cancel';return}
 const hit=PartyBubble.forecast(d,i,v);
 if(!hit)return;
 const [ex,ey]=scene.project(hit.x,hit.z);
 const target=PartyBubble.preview(ctx,scene,d,hit);
 const label=(locked?'Locked ':'Power ')+Math.round(power*100)+'%'+(target?' · '+target:'');
 if(hint.textContent!==label)hint.textContent=label;
 if(hit.length<.35)return;
 ctx.save();ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ex,ey);ctx.lineWidth=6;ctx.strokeStyle='#ffed22';ctx.setLineDash([5,5]);ctx.stroke();
 ctx.translate(ex,ey);ctx.rotate(Math.atan2(ey-y,ex-x));ctx.fillStyle='#ffed22';ctx.beginPath();ctx.moveTo(12,0);ctx.lineTo(-9,9);ctx.lineTo(-9,-9);ctx.fill();ctx.restore()
}
function drawClaw(w,s,ms){
 const c=w.claw,p=w.b[w.lead],target=C.clawTarget(w,true),drop=c.phase==='drop',result=c.phase==='result';
 if(!handset?.big){
 const [x,y,u]=scene.project(p.x,p.z,0),r=u*c.radius;
 const left=Math.max(0,c.end-(ms-w.born));
 const feint=c.phase==='aim'&&(ms-w.born)*.001-c.feintAt<.6;
 const color=drop?'#ff334c':feint?'#ff9b25':result?(c.caught>=0?'#ff70ca':'#48ffee'):target<0?'#5cfff9':'#ffdf30';
 const arc=(radius,amount=1)=>{ctx.beginPath();ctx.ellipse(x,y,radius,radius*(scene.tilt||.86),0,-Math.PI/2,Math.PI*(2*amount-.5))};
 ctx.save();
 arc(r);ctx.strokeStyle='#360e67';ctx.lineWidth=7;ctx.stroke();
 ctx.lineWidth=4;ctx.strokeStyle=color;ctx.stroke();
 ctx.globalAlpha=drop?.3:.11;ctx.fillStyle=color;ctx.fill();ctx.globalAlpha=1;
 if(feint){
  ctx.setLineDash([8,5]);arc(r*.78);ctx.lineWidth=3;ctx.strokeStyle='#fff2b8';ctx.stroke();ctx.setLineDash([])
 }
 if(drop){
  arc(r*left/C.clawTiming.drop);ctx.lineWidth=2;ctx.strokeStyle='white';ctx.stroke()
 }
 if(!result)for(let j=0;j<4;j++){
  ctx.save();ctx.translate(x,y);ctx.scale(1,scene.tilt||.86);ctx.rotate(Math.PI*j/2);
  ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(r*.73,0);ctx.lineTo(r*.95,-.13*u);ctx.lineTo(r*.95,.13*u);ctx.fill();ctx.restore()
 }
 // In a scrum only the nearest toy can be caught. Mark its feet on
 // the TV and claw screen while the grab is still steerable.
 if(drop&&(s.me<0||s.me===w.lead)){
  const seat=C.clawTarget(w);
  if(seat>=0){
   const toy=w.b[seat],[tx,ty]=scene.project(toy.x,toy.z,0);
   const radius=.51*u;
   ctx.beginPath();ctx.ellipse(tx,ty,radius,radius*(scene.tilt||.86),0,0,Math.PI*2);
   ctx.strokeStyle='#311449';ctx.lineWidth=6;ctx.stroke();
   ctx.strokeStyle='#fff99a';ctx.lineWidth=3;ctx.stroke()
  }
 }
 if(s.me>=0&&s.me!==w.lead&&c.caught!==s.me){
  const me=w.b[s.me],[a,b]=scene.project(me.x,me.z);
  ctx.beginPath();ctx.ellipse(a,b-u*.21,.65*u,.58*u,0,0,Math.PI*2);ctx.strokeStyle='#fff';ctx.lineWidth=2.6;ctx.stroke()
 }
 ctx.restore();
 }
 const stage=$('grabRound'),msg='Grab '+c.round+'/5';
 if(stage&&stage.textContent!==msg)stage.textContent=msg;
 const board=$('board'),side=board.children;
 if(side.length===3)for(const [i,v] of [[0,c.catches],[2,c.misses]]){
  const score=side[i].lastChild;
  if(score.textContent!==String(v)){score.textContent=v;side[i].classList.remove('gained');requestAnimationFrame(()=>side[i].classList.add('gained'));chime(i?[570,850]:[730,985],.032)}
 }
 const h=clawHint(s,w);if(hint.textContent!==h)hint.textContent=h;
 const inDanger=drop&&s.me>=0&&s.me!==s.lead&&Math.hypot(w.b[s.me].x-p.x,w.b[s.me].z-p.z)<=c.radius;
 const wake=c.phase==='aim'&&s.me>=0&&s.me!==w.lead&&!w.b[s.me].started&&Math.hypot(w.b[s.me].x-p.x,w.b[s.me].z-p.z)>c.radius;
 hint.classList.toggle('urgent',inDanger||wake);
 const a=$('ability');
 if(a&&s.me>=0){
  const owner=s.me===w.lead,charge=C.festival.charge(w,s.me,ms);
  const label=wake?'Wake up':owner&&drop?'Steer!':buttonText(s);
  actionButton(a,label,charge,result||owner&&drop);
  a.classList.toggle('grabReady',!result&&charge.ready&&(owner?!drop&&target>=0:inDanger||wake))
 }
}
// Show which rival a stationary Dash can reach, even when several
// characters are sharing the same shelter. Leave faces and names clear.
function bumpGuide(w,i,ms){
 const q=w.g===30&&i>=0&&C.festival.games[30].target(w,i);
 if(q){
  const [x,y,u]=scene.project(q.x,q.z,.48);
  const p=w.b[i],[a,b]=scene.project(p.x,p.z,.48);
  // Aim both chevrons from the far side. The near side is often the
  // local player's face when two characters touch on a narrow screen.
  const angle=Math.atan2(y-b,x-a),r=Math.max(14,.55*u),k=Math.max(4,Math.min(9,u*.115));
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
  ctx.translate(x,y);ctx.rotate(angle);
  ctx.beginPath();
  for(const dx of [r,r+1.67*k]){
   ctx.moveTo(dx+k,-k);ctx.lineTo(dx,0);ctx.lineTo(dx+k,k)
  }
  ctx.lineWidth=k+3;ctx.strokeStyle='#40124f';ctx.stroke();
  ctx.lineWidth=k*.7;ctx.strokeStyle='#ffed4a';ctx.stroke();ctx.restore()
 }
 if(scene.match)return;
 // Two-dimensional fallback for devices without the WebGL stage.
 ctx.save();
 for(const e of w.fx){
  if(e.kind!=='bump')continue;
  const k=(ms-e.at)/460;if(k<0||k>=1)continue;
  const [x,y,u]=scene.project(e.x,e.z);
  ctx.globalAlpha=1-k;
  ctx.strokeStyle='#fffca6';ctx.lineWidth=4;
  ctx.beginPath();ctx.arc(x,y,u*(.3+k),0,Math.PI*2);ctx.stroke()
 }
 ctx.restore()
}
function adorn(w,s,ms){
 const W=world.clientWidth,H=world.clientHeight;
 if(w.g<0){
  if(guide.width)guide.width=0
 }else{
  if(guide.width!==W||guide.height!==H){guide.width=W;guide.height=H}
  ctx.clearRect(0,0,W,H)
 }
 if(w.g>=0)globalThis.PartyScenery?.hud?.(ctx,W,H,s,w,ms,scene,reduceMotion);
 if(w.g===8&&w.claw)return drawClaw(w,s,ms);
 const text=(p,str,dy=-.75,color='#fff')=>{
  let [x,y,u]=scene.project(p.x,p.z+dy);
  ctx.textAlign='center';ctx.font='900 '+Math.max(11,Math.min(u*.29,18))+'px system-ui';
  ctx.lineWidth=4;ctx.strokeStyle='#2b0a5e';ctx.strokeText(str,x,y);ctx.fillStyle=color;ctx.fillText(str,x,y)
 };
 if(w.g===9){
  const message=C.meteorBanner(w);
  if(message!==callout){cue.textContent=callout=message;cue.hidden=!message}
 }
 if(w.play){arenaHUD(w,s,ms,text);if(s.me>=0)five?.frame(w,s)}
 if(w.g>=0&&(w.g===30||!scene.match&&!C.festival.games[w.g]?.scenePose))bumpGuide(w,s.me,ms);
 if((w.g>=52&&w.g<=61||scene.spot&&globalThis.Spot?.handles(w.g))&&s.me>=0)globalThis.PartyDirector?.sideline?.(ctx,w,s.me,scene.project,W);
 if(w.g===7)photoView?.frame(s,w,ms);
 if(w.g===0){
  const [x,y,u]=scene.project(0,-3.27);
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fffced';
  ctx.font='1000 '+Math.max(11,Math.min(35,u*.39))+'px system-ui';
  ctx.lineJoin='round';ctx.strokeStyle='#412167';ctx.lineWidth=4;
  const bonus=p=>Number.isFinite(p.bankedAt)&&w.t-p.bankedAt<.75;
  const j=s.me<0?w.b.reduce((best,p,i)=>bonus(p)&&(best<0||p.bankedAt>w.b[best].bankedAt)?i:best,-1):s.me;
  const bank=j>=0&&bonus(w.b[j]);
  const label=bank?(s.me<0?'P'+(j+1)+' +3':'BONUS +3'):'3 ITEMS = +3';
  if(bank)ctx.fillStyle='#fff046';
  ctx.strokeText(label,x,y,2.56*u);ctx.fillText(label,x,y,2.56*u);ctx.restore()
 }
 for(const a of w.items)if(a.label)text(a,a.label);
 if(w.g===6&&s.me<0){
  ctx.save();ctx.lineWidth=3;ctx.strokeStyle='#6affb9';ctx.fillStyle='#48ffd32b';
  for(const p of w.b)if(!p.left&&!p.air&&!p.wait&&inReach(w,p)){
   const [x,y,u]=scene.project(p.x,p.z);
   ctx.beginPath();ctx.ellipse(x,y,.52*u,.33*u,0,0,Math.PI*2);ctx.fill();ctx.stroke()
  }
  ctx.restore()
 }
 if(w.g===10){
  ctx.save();ctx.lineCap='round';
  for(const q of w.items)if(q.dropped){
   const age=(w.visualT??w.t)-q.spillAt;
   if(age<0||age>1.2)continue;
   const [x,y,u]=scene.project(q.x,q.z),[a,b]=scene.project(q.fromX,q.fromZ);
   ctx.globalAlpha=Math.min(1,(1.2-age)*2);
   ctx.strokeStyle='#ffef6b';ctx.lineWidth=Math.max(2,.065*u);
   if(!reduceMotion&&age<.75){
    const t=Math.min(1,age/.38),k=Math.max(0,(age-.22)/.53);
    ctx.beginPath();ctx.moveTo(a+(x-a)*k,b+(y-b)*k);ctx.lineTo(a+(x-a)*t,b+(y-b)*t);ctx.stroke()
   }
   ctx.beginPath();ctx.ellipse(x,y,.41*u,.31*u,0,0,Math.PI*2);ctx.stroke()
  }
  ctx.restore()
 }
 if(w.g===3)for(const v of w.items){
  if(v.readyAt>w.t)continue;
  const [x,y,u]=scene.project(v.x,v.z),r=u*(.62+.04*Math.sin(ms/114));
  ctx.save();ctx.beginPath();ctx.ellipse(x,y-u*.17,r,r*(scene.tilt||.91),0,0,Math.PI*2);
  ctx.strokeStyle='#3a1675';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#66fffe';ctx.lineWidth=2.5;ctx.stroke();ctx.restore()
 }
 if(w.g<0){
  if(s.phase==='ballot')Array.from(gates.children).forEach((el,i)=>{
   const b=el.lastElementChild,txt=String(s.votes[i]||0);
   if(b.textContent!==txt)b.textContent=txt;
   const chosen=w.b[s.me]?.gate===i;
   if(el.classList.contains('selected')!==chosen){
    el.classList.toggle('selected',chosen);
    if(s.me>=0)el.setAttribute('aria-pressed',String(chosen))
   }
  });
 }
 if(w.g===4&&w.sides){
  const boss=w.b[w.lead];
  const [x,y,u]=scene.project(boss.x,boss.z),r=C.bellReach(w)*u;
  ctx.save();ctx.beginPath();ctx.ellipse(x,y,r,r*(scene.tilt||.86),0,0,Math.PI*2);
  ctx.globalAlpha=boss.catchWait>0?.35:1;ctx.strokeStyle='#ff234c';ctx.lineWidth=3;ctx.fillStyle='#ff1d4520';ctx.fill();ctx.stroke();ctx.restore();
 }
 if(w.g===11){
  for(const z of [-2.6,0,2.6])for(const x of [-3,-1,1,3])text({x:x+(w.mode?1:-1)*(ms%1000/1000-.5),z},w.mode?'▶':'◀',0,w.mode?'#c4fffb':'#ffb199')
 }
 if(w.g===7){
  const a=w.items[0],[x,y,u]=scene.project(a.x,a.z);
  if(!scene.match||!globalThis.PartyScenery){
  ctx.strokeStyle='#fffe85';ctx.lineWidth=4;ctx.beginPath();ctx.ellipse(x,y,1.75*u,1.5*u,0,0,Math.PI*2);ctx.stroke();
  ctx.beginPath();ctx.ellipse(x,y,.24*u,.21*u,0,0,Math.PI*2);ctx.fillStyle='#ffef52';ctx.fill();
  }
  if(w.photo&&ms-w.photo.at<400){ctx.fillStyle='rgba(255,255,255,'+Math.max(0,.72-(ms-w.photo.at)/520)+')';ctx.fillRect(0,0,W,H)}
 }
 if(w.g===15)for(const p of w.b)if(p.bridge){
  const [x,y,u]=scene.project(p.x,p.z);
  ctx.save();ctx.strokeStyle=p.team?'#ffcff2':'#cbffff';ctx.lineWidth=4;ctx.setLineDash([.24*u,.09*u]);
  ctx.beginPath();ctx.moveTo(Math.max(x-3*u,W/2-4.7*u),y+u*.33);ctx.lineTo(Math.min(x+3*u,W/2+4.7*u),y+u*.33);ctx.stroke();ctx.restore()
 }
 if(s.me>=0){
  const p=w.b[s.me];
  let target=null;
  if(w.g===4){
   const manager=w.sides&&s.me===w.lead;
   const options=manager?w.b.filter(a=>a.bag&&!a.guard&&!a.left):w.items.filter(a=>a.kind===(p.bag?'bell':'bag'));
   const dist=q=>Math.hypot(q.x-p.x,q.z-p.z);
   target=options.reduce((best,q)=>!best||dist(q)<dist(best)?q:best,null)
  }
  if(w.g===5)target=w.items[p.table]||w.items.at(-1);
  if(w.g===25)target=w.b[p.dest];
  if(w.g===24)target=w.b[w.carrier];
  if([0,4,10].includes(w.g)&&!target&&!(w.g===4&&w.sides)){
   const options=w.items.filter(a=>(a.readyAt??0)<=w.t&&({0:['apple','coin'],4:['bag'],10:['sock']})[w.g].includes(a.kind));
   const dist=q=>Math.hypot(q.x-p.x,q.z-p.z);
   target=options.reduce((best,q)=>!best||dist(q)<dist(best)?q:best,null)
  }
  if(target){
   const [x,y,u]=scene.project(target.x,target.z),r=u*(.86+.07*Math.sin(ms/120));
   ctx.save();ctx.strokeStyle='#ffef45';ctx.shadowColor='#ab4900';ctx.shadowBlur=4;ctx.lineWidth=3;
   if(w.g===5||w.g===4&&p.bag){
    const [a,b]=scene.project(p.x,p.z);
    ctx.setLineDash([.13*u,.16*u]);ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(x,y);ctx.stroke();ctx.setLineDash([])
   }
   if(w.g===5){
    ctx.setLineDash([]);ctx.lineWidth=5;
    ctx.fillStyle='#ffde324d';ctx.beginPath();ctx.ellipse(x,y,.99*u,.85*u,0,0,Math.PI*2);ctx.fill();
   }
   ctx.beginPath();ctx.ellipse(x,y,r,r*(scene.tilt||(w.g===0?.76:.86)),0,0,Math.PI*2);ctx.stroke()
   ctx.restore()
  }
 }
 if((w.g===6&&s.me>=0)||(w.g===10&&(!scene.match||!globalThis.PartyScenery))){
  const danger=w.g!==6;
  for(const obj of danger?w.items.filter(a=>a.kind==='roomba'):[w.b[s.me]]){
   const [x,y,u]=scene.project(obj.x,obj.z,0),r=u*(danger?.94:C.brawlRadius.hammer);
   const ready=!danger&&!obj.wait&&!obj.air,steal=ready&&inReach(w,obj);
   ctx.save();ctx.beginPath();ctx.ellipse(x,y,r,r*(scene.tilt||(danger?.86:.76)),0,0,Math.PI*2);
   ctx.fillStyle=danger?'#fd164934':steal?'#64ffb837':ready?'#fff66515':'#35006312';ctx.fill();
   if(!danger){if(!ready)ctx.setLineDash([5,5]);ctx.lineWidth=5;ctx.strokeStyle='#27146096';ctx.stroke()}
   ctx.strokeStyle=danger?'#ff1741':steal?'#5affce':ready?'#fff777':'#bfaff8';ctx.lineWidth=steal?3:2.4;ctx.stroke();ctx.restore()
  }
 }
 // Front and side views place their own local markers at the actual seat or platform.
 if(w.g>=0&&s.me>=0&&!C.festival.games[w.g]?.scenePose&&w.g!==0&&w.g!==6&&w.g!==40&&w.g!==38&&w.g!==13&&w.g!==44&&w.g!==41&&!(scene.spot&&globalThis.Spot?.handles(w.g))){
  const me=w.b[s.me],[x,y,u]=scene.project(me.x,me.z);
  ctx.save();ctx.beginPath();ctx.ellipse(x,y-u*.2,u*.68,u*.62,0,0,Math.PI*2);
  ctx.lineWidth=4;ctx.strokeStyle='#421966';ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle='#fff';ctx.stroke();ctx.restore()
 }
 if(w.g===13){
  const me=w.b[s.me];
  C.raceGates(w).forEach((q,i)=>{
   const [x,y,u]=scene.project(q.x,q.z),active=me?.next===i&&me.finishMs==null;
   if(!active&&scene.match&&globalThis.PartySets)return;
   const gold=active&&me.wait<=.05&&C.boostZone(w,me);
   ctx.save();ctx.strokeStyle=gold?'#fff85c':active?'#adcdff':'#ecfaff8c';ctx.lineWidth=gold?5:active?3:2;
   ctx.beginPath();ctx.ellipse(x,y,1.03*u,1.03*u*(scene.tilt||.86),0,0,Math.PI*2);ctx.stroke();
   if(active){
    const [a,b]=scene.project(me.x,me.z);
    // Stop the approach line at the edge of the two rings.
    const d=Math.hypot(x-a,y-b);
    if(d>1.85*u){
     const dx=(x-a)*u/d,dy=(y-b)*u/d;
     ctx.beginPath();ctx.setLineDash([.12*u,.21*u]);ctx.moveTo(a+.76*dx,b+.76*dy);ctx.lineTo(x-.91*dx,y-.91*dy);ctx.stroke()
    }
   }
   ctx.restore();
   if(gold){
    const [a,b]=scene.project(me.x,me.z);
    if(Math.abs(x-a)>1.8*u||Math.abs(y-b)>1.75*u)text(q,'TURBO',q.z<0?-1.15:1.15,'#fff85c')
   }
  });
  const project=(x,z,y)=>scene.project(x,z,y);
  if(globalThis.PartyKarts){
   if(me)PartyKarts.local(ctx,W,H,me,kartNumber(s),project,!scene.match,s);
   else PartyKarts.tv(ctx,W,H,w.b,project,!scene.match,w.seed,s)
  }
 }
 if(w.g===5)globalThis.PartyScenery?.bellPins?.(ctx,W,H,w,s.me,scene);
 if(w.g===21)[...w.b,...w.items.slice(0,14)].forEach((v,i)=>text(v,w.numbers?.[i]||'',.64,i===s.me?'#fff270':'white'));
 if(w.g===25)w.b.forEach((p,i)=>{
  text(p,'P'+(i+1));
  const q=w.b[(i+p.dir+w.b.length)%w.b.length],[x,y]=scene.project(p.x,p.z),[a,b]=scene.project(q.x,q.z);
  ctx.save();ctx.translate(x+(a-x)*.31,y+(b-y)*.31);ctx.rotate(Math.atan2(b-y,a-x));
  ctx.fillStyle=i===s.me?'#fff357':'#fff';ctx.beginPath();ctx.moveTo(8,0);ctx.lineTo(-5,-5);ctx.lineTo(-5,5);ctx.fill();ctx.restore()
 });
 livePrompt(w,s,ms)
}
let lastTeamBell=0;
function actionButton(a,label,{level,ready,wait},locked=false){
 if(a.meter!==level){a.meter=level;a.style?.setProperty('--meter',level+'%')}
 if(a.textContent!==label)a.textContent=label;
 a.classList.toggle('wideLabel',label.length>=7);
 a.classList.toggle('waiting',locked||!ready);
 a.classList.toggle('noMeter',locked||!wait)
}
function livePrompt(w,s,ms){
 if(w.g===4&&w.alarmUntil>w.t&&lastTeamBell!==w.born+w.alarmUntil){
  lastTeamBell=w.born+w.alarmUntil;
  chime([740,988],.038)
 }
 const a=$('ability');
 const charge=a&&s.me>=0&&analogSpotlight(w.g)?C.festival.charge(w,s.me,ms):null;
 const kart=w.g===13&&s.me>=0?PartyKarts.choice(w,w.b[s.me]):null;
 if(kart==='gold'&&PartyKarts.signal(w,s.me))chime([660,990,1320],.085);
 if(a){
  const exact=w.g===0||w.g===6||w.g===13||w.g===38||w.g===39;
  const wait=charge?.wait??(w.b[s.me]?.wait-(exact?0:(ms-w.at)*.001));
  const finished=w.g===13&&w.b[s.me]?.finishMs!=null;
  if(w.g===13)a.disabled=finished;
  const alarm=w.g===4&&s.me!==w.lead&&w.alarmUntil>w.t&&!w.b[s.me]?.wait;
  const rescue=w.g===5&&s.me>=0&&C.cupMate(w,w.b[s.me]);
  const label=alarm?'Team Ding!':rescue?'Sprint x2!':finished?'Finished':kart==='gold'?'Turbo!':kart==='safe'?'Boost':buttonText(w.g===40||w.g===30||w.g===33||w.g===34||w.g===36||w.g===42||w.g===50||w.g>=52?{...s,world:w}:s)+(wait>.16&&w.g!==50&&w.g<52&&!analogSpotlight(w.g)?' · '+wait.toFixed(1)+'s':'');
  if(w.g===50){
   const q=C.festival.games[50].cue?.(w,s.me),[dx,dz]=q?.vector||[0,0];
   const arrow=Math.abs(dx)>Math.abs(dz)?(dx<0?'←':'→'):dz<0?'↑':dz>0?'↓':'';
   if(document.body.dataset.crewStick!==arrow)document.body.dataset.crewStick=arrow;
   a.classList.toggle('crewTap',!!q?.tap)
  }
  if(w.g===33||w.g===34||w.g===35||w.g===36||w.g===40||w.g===42||w.g>=52&&C.festival.games[w.g].inRange)a.classList.toggle('inReach',wait<=.05&&!!C.festival.games[w.g].inRange(w,s.me));
  if(w.g===5)a.classList.toggle('inReach',!!rescue);
  if(w.g===4)a.classList.toggle('inReach',alarm||!w.b[s.me]?.wait&&w.b[s.me]?.dingUntil>w.t);
  if(charge)actionButton(a,label,charge);
  else{
   if(a.textContent!==label)a.textContent=label;
   a.classList.toggle('waiting',wait>(exact?0:.1))
  }
 }
 const h=job({...s,world:w});if(hint.textContent!==h)hint.textContent=h;
 const urgent=/^(Pose now|Jump now|Whack now|Boost now!|Tap Boost|Sprint to bump|Tap Burst|Ding now)/.test(h)||!!w.play&&/^(Tap|Kick|Jump|Stomp|Slurp|Bite|Boogie|Block now|Dash now)/.test(h);
 hint.classList.toggle('urgent',urgent);
 if(a)a.classList.toggle('grabReady',urgent&&(charge?.ready??((w.b[s.me]?.wait||0)<.16)))
}
let last=0,lastHit=0;
function render(t){
 requestAnimationFrame(render);if(screenLink?.resuming()||document.hidden||dialog.open&&last>0&&state?.phase!=='intro'||t-last<(state?.world||simulation||state?.quick||state?.duel?14:40))return;
 last=t;
 const s=state,ms=now();
 if(s?.warmup){
  const el=$('warmTimer');
  if(el){
   const label=ms>=s.warmup.ends?'Finishing practice…':'Practice · '+Math.ceil((s.warmup.ends-ms)/1000)+'s';
   if(el.textContent!==label)el.textContent=label
  }
 }
 if(trial)trialFrame();
 else if(s?.phase==='intro'){
  const tryButton=panel.querySelector('.tryRound');
  if(tryButton)tryButton.disabled=s.retryUntil!=null?ms>s.retryUntil-250:!s.practicing?.length&&s.until-ms<C.countdownMs+450;
  const groupButton=panel.querySelector('.practiceAll');
  if(groupButton)groupButton.disabled=!s.practicing?.length&&s.until-ms<C.countdownMs+300;
  const timer=$('holdTimer');
  if(timer&&s.practiceEnds){
   const seconds=Math.max(0,Math.ceil((s.practiceEnds-ms)/1000)),label='Resume in '+seconds+'s';
   if(timer.textContent!==label)timer.textContent=label
  }
 }
 fanfare?.frame(s,ms);
 // The number and the goal fill the screen. No need to render an
 // invisible 3D demo behind them on older phones.
 if(s?.phase==='intro'&&$('startCue')?.hidden===false)return;
 if(s?.jet&&s.phase==='team')$('jetDeck')?.frame?.(s,ms);
 if(s?.quick){
  raceView.frame(feedback&&!solo?{...s,pulses:feedback.pulses}:s,ms,projectTaps(s));
  const q=s.quick,preview=ms<q.open,end=preview?q.open:q.end;
  roundTime($('raceTime'),ms,end,end-(preview?s.since:q.open),preview,q.finished?'✓':'');
  return
 }
 const clock=$('clock');
 if(clock){
  const race=s.world?.g===51&&s.phase==='action'&&!trial&&!s.warmup?C.festival.games[51]:null;
  const c=s.world?.claw,end=race?Math.min(s.until,race.deadline(s.world)):c?c.end+s.world.born:s.game===48&&s.world?.play?.close!=null?
    Math.min(s.until,s.world.born+s.world.play.close):s.game===39&&s.world?.g===39&&!s.world.play?.golden&&s.phase==='action'?
    Math.min(s.until,s.world.born+30000):s.game===46&&s.world?.g===46&&s.world.play?
    Math.min(s.until,C.festival.games[46].deadline(s.world)):s.until;
  const label=race?race.clock(s.world,s.me,ms):s.draw&&ms>=s.draw.at?'Go!':c&&c.phase!=='aim'?(c.phase==='drop'?'Drop!':c.skipped?'No play':c.caught<0?'Miss!':'Catch!'):'';
  const length=race?end-s.world.born:c?C.clawTiming[c.phase]:s.until-s.since;
  roundTime(clock,ms,end,length,['intro','reveal','break','roulette'].includes(s.phase),label)
 }
 if(s?.phase==='action'&&s.world?.g===44&&s.world.play.result){inkGallery(s);return}
 if(s?.duel){duelView?.frame(s,ms);scene.match?.(s,duelRoot,ms);return}
 if(rehearsal&&s?.phase==='intro'&&scene.race){
  // A player can stay in practice for several minutes. Replay the
  // short TV example before hazards reach their final, frozen state.
  if(ms-rehearsal.start>=18000){
   rehearsal=PartyDirector.rehearse(s,ms);
   if(!rehearsal){document.body.classList.remove('rehearsal');return}
  }
  const show=rehearsal.advance(ms);
  scene.frame(t*.001,show);
  if([35,38,40,43,46,47,49].includes(show.game)||show.game>=52){
   const W=world.clientWidth,H=world.clientHeight;
   if(guide.width!==W||guide.height!==H){guide.width=W;guide.height=H}
   ctx.clearRect(0,0,W,H);
   ctx.save();C.festival.games[show.game].hud?.(show.world,-1,{ctx,project:scene.project,people:show.people,ms});ctx.restore()
  }else if(guide.width)guide.width=0;
  return
 }
 if(s?.phase==='race'&&ms-s.since>=7000&&leaders.hidden)showLeaders(s);
 if(s?.phase==='race'||s?.phase==='bet')race(s);
 let d=null,w=s?.world;
 if(simulation){
  const idx=s.phase==='run'?Math.min(135,Math.max(0,Math.floor((ms-s.until+3340)*.055))):0;
  const f=simulation.frames[idx];d={...f,edge:simulation.edge,tick:idx};
  if(s.phase==='run'&&idx!==replayFrame){replayFrame=idx;showLeaders(s,d.b.map(p=>p.score))}
  if(s.phase==='run'&&s.me>=0){
   const p=d.b[s.me],gain=p.score-s.last.start[s.me].score;
   const msg=globalThis.PartyBubble?.hint(s,d)||((p.out?(s.turn<5?'Popped! Back next shot':'Popped!'):gain?'Nice bump!':p.firstLoss?'Bump +1 · Pop +2':'Keep your star · Last standing +5')+(gain?'  +'+gain:''));
   if(hint.textContent!==msg)hint.textContent=msg
  }
  if(idx&&t-lastHit>190&&d.b.some(p=>p.hit>.78)){chime(idx-d.duck?.hit<8?[590,360,515]:[190,102],.035);lastHit=t}
 }
 if(w){
  const time=Date.now(),poses=padOnly(s)?null:motion.frame(time);
  const b=poses?w.b.map((p,i)=>({...p,...poses[i]})):w.b.slice();
  if(!poses)b[s.me]={...b[s.me]};
  if((w.g===6||w.g===0)&&b[s.me]){
   const self=b[s.me],preview=localMoves.special;
   self.wait=bumperWait(w,self,ms);
   if(preview&&ms-preview.start<1100){
    // Acknowledge the tap immediately, even if the previous poll is in flight.
    self.stamp=preview.start;
    if(w.g===0&&ms-preview.start<450&&w.b[s.me].stamp===preview.previous)self.boost=.45
   }
  }
  if(w.g<0&&b[s.me]){
   // Preview the animation on this phone immediately. The server still
   // decides hits and air time, and sends the effects to the other screens.
   const self=b[s.me],moves={...self.moves};
   const fx=w.fx.filter(e=>e.by!==s.me||!localMoves[e.kind]||time-localMoves[e.kind].start>1700);
   for(const e of Object.values(localMoves)){
    const age=time-e.start;
    if(self.fall||self.shield>1.5||age>1700)continue;
    moves[e.kind]=ms-age;
    if(age<1000)fx.push({...e,at:ms-age,by:s.me});
    if(e.kind==='jump')self.air=Math.max(0,.7-age/1000)
   }
   self.moves=moves;
   w={...w,fx};
   for(const button of skills.children){
    const kind=button.dataset.do.slice(5);
    button.classList.toggle('waiting',!!self.fall||self.shield>1.5||time-localMoves[kind]?.start<C.plazaDelays[kind])
   }
  }
  w={...w,b};
  if(poses&&!solo&&feedback)w=feedback.draw(w,ms);
  if(!solo&&w.g>=52)extra?.preview?.(w,s.me,ms);
  if(w.g===46&&localMoves.glove){
   const glove=localMoves.glove,self=b[s.me];
   if(!self||ms-glove.at>250||glove.seq<=(self.actionSeq?.skill||0))delete localMoves.glove;
   else C.festival.games[46].previewFist(w,self,glove.vector,glove.at-w.born)
  }
  if(s.draw&&globalThis.PartyParade){
   const draw=PartyParade.draw(s,ms,reduceMotion);
   if(draw){
    w.parade=draw;
    PartyParade.fly(draw,b);
    for(const [i,el] of Array.from(gates.children).entries()){
     el.classList.toggle('selected',draw.door===i);
     el.classList.toggle('winner',draw.locked&&draw.door===i);
     el.classList.toggle('passed',draw.locked&&draw.door!==i)
    }
    if(draw.locked&&!localMoves.arrival){
     localMoves.arrival=true;pending=[];resetStick();setAxis(0,0);
     pad.hidden=skills.hidden=true;
     chime([392,523,659,784,1047],.06)
    }else if(!draw.locked&&draw.door!==localMoves.highlight){
     localMoves.highlight=draw.door;chime([348+82*draw.door],.018)
    }
   }
  }
  if(w.play||w.g===9||w.g===10)w.visualT=w.t+Math.max(0,Math.min(w.g===38||w.g===43?1.1:w.g>=46?.65:.25,(ms-w.at)/1000));
  if(w.g>=46&&poses)C.festival.games[w.g].preview?.(w,reduceMotion);
  if(w.g===43&&poses)C.festival.games[43].preview(w,reduceMotion);
  if(w.g===44)C.festival.games[44].preview(w,s.me,localMoves.ink,s.warmup?Math.min(ms,s.warmup.ends):ms);
  if(w.g===38&&b[s.me]){
   // Freeze the displayed line on contact. Preview only the ball and swing.
   // Opponents, the gold flag and all points still come from the room.
   const self=b[s.me],preview=localMoves.putt;
   localMoves.guide=w.visualT;localMoves.seen=w.t;
   w.aimX=puttTarget();
   w.aiming=!!localMoves.aimFinger;
   const slider=$('puttAim');
   if(slider){
    const value=String(Math.round(w.aimX*100));
    if(slider.value!==value)slider.value=value
   }
   self.wait=C.putt.wait(w.play.shots[s.me],w.visualT);
   if(preview&&w.visualT-preview.at<C.putt.reset&&self.stamp===preview.previous){
    const shots=w.play.shots.slice();
    shots[s.me]=C.putt.newShot(w.play,s.me,preview.at,preview.seen,preview.aimX);w.play={...w.play,shots};
    self.wait=C.putt.wait(preview,w.visualT);self.stamp=w.born+preview.at*1000
   }
  }
  if(w.g===3)w.sweep=C.pizzaAngle(w.t+Math.max(0,Math.min(.45,(ms-w.at)*.001)));
  d={b,f:[],edge:5,points:displayPoints(w)}
 }
 if(w&&w.g>=46)extra?.frame(w,s);
 const people=s?s.people:cast;
 if(!w&&!pad.hidden)bpad.style.transform=drag?'translate('+drag.value[0]*65+'%,'+drag.value[1]*65+'%)':'none';
 // On paired phones, keep live control feedback and skip the expensive
 // second copy of the arena. The TV still receives every participant.
 if(w?.g===51&&d){
  const road=$('roadView'),width=road.clientWidth,height=road.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);
  if(width&&height){
   if(road.width!==Math.round(width*dpr)||road.height!==Math.round(height*dpr)){
    road.width=Math.round(width*dpr);road.height=Math.round(height*dpr)
   }
   C.festival.games[51].drawRace(road,w,s.me,s.people,reduceMotion,portraitSheet)
  }
  arenaHUD(w,s,ms)
 }else if(handset?.big&&w&&d){
  if(guide.width)guide.width=0;
  handset.tick(w,s,d.points?.[s.me]);
  if(w.claw)drawClaw(w,s,ms);
  else{
   if(w.play){arenaHUD(w,s,ms);five?.frame(w,s)}
   livePrompt(w,s,ms)
  }
 }else{
 scene.frame(t*.001,{people,showcase:!s,screenOn:s?.screenOn,partyMode:s?.partyMode,game:s?.game,practiceSeat:trial?.room.me,me:s?.me,arenaState:d,world:w,votes:s?.votes,voting:s?.phase==='ballot',phase:s?.phase,now:ms,labels:!!d,winners:s?.phase==='done'?winners:[]});
 if(w)adorn(w,s,ms);else if(d)drawGuide(d);else if(guide.width)guide.width=0;
 }
 if(d&&C.survivalModes[s.game])survivalHUD(s,d);
 if(d&&!w?.claw&&s.me>=0&&!C.plaza(s)){
  const score=w?.g===13?w.b[s.me].laps:d.points?.[s.me]??d.b[s.me].score;
  if(score>lastScore&&w?.g!==48&&w?.g!==51&&!fanfare?.gain?.(s,score-lastScore))chime(w?.g===38&&score-lastScore===3?[780,1040,1310,1560]:[670,920],.028);
  lastScore=score
 }
}
sound();paint();
// Switching apps or a GPU reset can lose an active WebGL context. Keep
// the same room, timers, held controls and input sequence while we draw
// on a different canvas. Three restores its renderer before our listener.
function useGraphics(next,flat){
 scene=next;
 $('stage').hidden=$('labels').hidden=flat;
 raceView?.setScene(next);
 last=0;
 if(state?.quick)paint()
}
try{
 const stage=$('stage'),renderer=PartyArt.create(stage);
 scene=renderer;
 stage.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  if(scene!==renderer)return;
  useGraphics(PartyFallback(world),true);
  toast('Using simple graphics while 3D recovers.')
 });
 stage.addEventListener('webglcontextrestored',()=>{
  if(scene===renderer)return;
  $('fallback')?.remove();
  useGraphics(renderer,false);
  toast('3D restored')
 })
}catch(err){console.error(err);toast('Using simple graphics. WebGL is unavailable.');useGraphics(PartyFallback(world),true)}
requestAnimationFrame(render);
if(screenLink)screenLink.enter(params);
else if(/^[A-Z0-9]{4}$/.test(urlCode)){
 if(!sessionStorage.getItem('joined-'+urlCode))signup(true,urlCode);
 else remote('poll',{code:urlCode}).then(sync).catch(()=>signup(true,urlCode));
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&typeof fanfare!=='undefined')fanfare?.silence?.();
 visibilityStamp=Math.max(visibilityStamp+1,Date.now());
 if(!state)return;
 if(document.hidden&&state.world){extra?.release();keys={};if(stick)resetStick();setAxis(0,0)}
 const room=trial?.room||state;
 if(room.partyMode==='remote'&&room.code){
  if(document.hidden&&typeof feedback!=='undefined')feedback?.close();
  // This one presence update can outlive a frozen tab. Never apply its
  // response to the UI or let the fast read queue delay its departure.
  if(document.hidden||trial)remote('poll',{},true).catch(()=>{});
  if(!solo)schedule(document.hidden?3000:0)
 }else if(!document.hidden)schedule(10)
});
})();
