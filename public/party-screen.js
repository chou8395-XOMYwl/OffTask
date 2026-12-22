// A display is a separate, read-only room member. Its link never carries
// a player's identity, and only its own browser tab retains its display key.
(()=>{
function create({$,btn,dialog,modal,cancel,esc,remote,send,sync,toast,getState,getKey,setKey,signup,sound}){
 const valid=id=>/^[A-Z0-9]{4}$/.test(id);
 let pass='',lease,locking=false,watching=false,networkTimer=0,lastReply=0,lastSaved=0,lastSound='',presentation,connection,request=0;
 const icon='<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" aria-hidden="true"><rect x="2" y="3" width="20" height="14" rx="3"/><path d="M8 21h8m-4-4v4"/></svg>';
 const modes={couch:'Couch',remote:'Remote',hybrid:'Hybrid'};
 const modeOf=s=>Object.hasOwn(modes,s?.partyMode)?s.partyMode:'couch';
 const screens=s=>s?.screens??(s?.screenOn?[{id:1,on:true}]:[]);
 const choice=s=>s?.screenId??(s?.screenOn?1:0);
 const canChoose=s=>!!s?.code&&s.me>=0&&(modeOf(s)!=='remote'||s.host&&s.phase==='lobby');
 const sameView=(s,t)=>s?.host===t?.host&&modeOf(s)===modeOf(t)&&choice(s)===choice(t)&&
  screens(s).map(d=>d.id+':'+d.on).join()===screens(t).map(d=>d.id+':'+d.on).join();
 let ticket=null;
 function tvMode(){
  modal('<section class="tvSheet tvStart"><div class="displayIcon">'+icon+'</div><h2>Play on the big screen</h2>'+
   '<p>Using a TV as a display? The first phone to join hosts.</p>'+
   '<div class="stack">'+btn('host:couch','Host &amp; play<small>Play on this device</small>','gold')+
   btn('display','Open TV room<small>Display only · One shared TV</small>','primary')+
   btn('displayHybrid','Open Hybrid TV room<small>Display only · Several TVs</small>','hybridStart')+
   btn('linkScreen','Connect to existing party')+'</div>'+cancel+'</section>')
 }
 function connect(room=''){
  modal('<section class="tvSheet"><h2>Connect a TV</h2><p>Ask the host for a PIN. They can tap the <b>TV</b> icon in the plaza and choose <b>Get TV PIN</b>.</p>'+
   '<form id="tvForm"><div class="fields"><label>Room code<input name="room" placeholder="ABCD" required maxlength="4" autocomplete="off" autocapitalize="characters" value="'+esc(room)+'"></label>'+
   '<label>TV PIN<input name="pin" required inputmode="numeric" autocomplete="off" minlength="6" maxlength="6" placeholder="000000"></label></div>'+
   '<div class="row"><button class="gold">Connect TV</button>'+cancel+'</div></form></section>');
  $('tvForm').onsubmit=e=>{
   e.preventDefault();
   const {room,pin}=e.target.elements;
   pair(room.value.trim().toUpperCase(),pin.value.trim())
  };
  // Back is not a submit button, including when the inputs are already valid.
  dialog.querySelector('[data-do="close"]').type='button'
 }
 function pair(code,pin){
  if(!valid(code)||!/^\d{6}$/.test(pin)){dialog.querySelector('.error').textContent='Enter the room code and six digits.';return}
  setKey(crypto.randomUUID());
  send('connectScreen',{code,pin})
 }
 function refreshLink(url){
  // Offer the native second-screen picker only on browsers reporting a
  // compatible receiver for this particular URL. Manual pairing always works.
  presentation=null;
  if(!window.PresentationRequest)return;
  try{
   const source=new PresentationRequest([url]);
   source.getAvailability().then(a=>{
    if(pass!==url||!$('presentTV'))return;
    presentation=source;
    $('presentTV').hidden=!a.value
   }).catch(()=>{})
  }catch{}
 }
 // Pairing adds a room display. Choosing a view affects only this player.
 function setup(note=''){
  const s=getState();
  if(!canChoose(s))return;
  const mode=modeOf(s),lobby=s.phase==='lobby',all=screens(s),selected=choice(s);
  const active=all.filter(d=>d.on).length,hybrid=mode==='hybrid';
  const status=note||(!selected?'You’re playing on this phone.':s.screenOn?
    'Watch TV '+selected+'. This phone is your controller.':'TV '+selected+' is offline. Play here until it reconnects.');
  const pick=(id,label,off=false)=>btn('tv:view:'+id,label,'','aria-pressed="'+(id===selected)+'"'+(off?' disabled':''));
  const anywhere='<small>Everyone plays on their own phone. Direct connections can reveal your IP address to other players.</small>';
  const how=mode==='remote'?anywhere:hybrid?'<small>Scan your local TV code or choose a TV below. Friends elsewhere can play on phones.</small>':
   '<small>One TV for the group. Players can also use their own phone screens.</small>';
  // Keep keyboard position and scroll when a TV arrives, sleeps or reconnects.
  const focused=$('tvSetup')&&dialog.open&&document.activeElement?.dataset?.do;
  const scroll=dialog.scrollTop;
  ticket=null;pass='';request++;
  modal('<section id="tvSetup" class="tvSheet"><h2>'+(s.host&&lobby?'Party screens':'Your screen')+'</h2>'+
    (s.host&&lobby?'<div class="tvModes" role="group" aria-label="Party mode">'+Object.entries(modes).map(([k,label])=>
     btn('tv:mode:'+k,label,'','aria-pressed="'+(mode===k)+'"')).join('')+'</div>'+how:
     '<small>'+modes[mode]+' Party'+(lobby?'':' · The game keeps going')+'</small>')+
    (mode==='remote'?'':'<div class="tvStatus" role="status">'+esc(status)+'</div>'+
     '<div class="tvChoices" role="group" aria-label="Your screen">'+pick(0,'Use this phone')+
      all.map(d=>pick(d.id,'TV '+d.id+(!d.on?'<small>Offline</small>':''),!d.on)).join('')+'</div>'+
     (!s.host?(!active?'<small>Ask the host to connect a TV.</small>':''):
      hybrid&&active>=12?'<small>All 12 TVs are connected.</small>':
      '<div class="tvPins">'+btn('tv:pin','Get TV PIN','gold')+
       '<small>'+(!hybrid&&all.length?'Pairing another TV will replace the current one.':hybrid?'Use a new PIN for each TV.':'Connect a TV or a separate tab to cast.')+'</small></div>'))+
    btn('close',lobby?'Done':'Back to game','tvDone')+'</section>');
  if(focused){
   dialog.querySelector('[data-do="'+focused+'"]')?.focus?.({preventScroll:true});
   dialog.scrollTop=scroll
  }else dialog.scrollTop=0
 }
 function action(a){
  const s=getState();if(!canChoose(s))return;
  const [,op,val]=a.split(':'),mode=modeOf(s);
  if(op==='setup')return setup();
  if(op==='view'&&mode!=='remote'){
   const id=Number(val);
   if(id===0||screens(s).some(d=>d.on&&d.id===id))return send('viewScreen',{screenId:id});
   return
  }
  if(!s.host)return;
  if(op==='pin'&&mode!=='remote')return requestPin();
  if(s.phase!=='lobby'||!['mode','apply'].includes(op)||!Object.hasOwn(modes,val)||mode===val)return;
  const count=screens(s).length;
  if(op==='mode'&&count&&(val==='remote'||val==='couch'&&mode==='hybrid')){
   const what=val==='remote'?'All TVs will disconnect. Everyone will play on their own phone.':
    'Everyone will share one TV. Any other TVs will disconnect.';
   return modal('<section class="tvSheet" id="tvSwitch"><h2>Switch to '+modes[val]+' Party?</h2><p>'+what+'</p>'+
    '<div class="row">'+btn('tv:apply:'+val,'Switch','gold')+btn('tv:setup','Cancel')+'</div></section>')
  }
  return send('partyMode',{partyMode:val})
 }
 async function requestPin(){
  const s=getState(),room=s?.code,id=++request;
  if(!room||!s.host||modeOf(s)==='remote')return;
  pass='';ticket=null;
  modal('<section class="tvSheet" id="waitingPin"><h2>Connect a TV</h2><p>Getting a one-time PIN…</p>'+btn('tv:setup','Back')+'</section>');
  try{
   const reply=await remote('screenPin');
   if(!dialog.open||!$('waitingPin')||getState()?.code!==room||id!==request)return;
   if(!/^\d{6}$/.test(reply.pin))throw new Error();
   pass=location.origin+'/party.html?screen='+room+'#'+reply.pin;
   ticket={id:reply.pinId,expires:Date.now()+Math.min(300000,(reply.pinUntil-reply.now)||300000)};
   modal('<section class="tvSheet" id="pairing"><h2>Connect a TV</h2>'+
    '<p>On the big screen open <b>OffTask Party</b>. In <b>TV mode</b>, choose <b>Connect to existing party</b>.</p>'+
    '<div class="pinDigits"><span>Room<b>'+esc(room)+'</b></span><span>TV PIN<b>'+reply.pin+'</b></span></div>'+
    '<small>One use · Valid for 5 minutes</small>'+
    '<div class="stack">'+btn('presentTV','Send to a screen','primary','id="presentTV" hidden')+
     '<a class="gold" href="'+pass+'" target="_blank" rel="noopener noreferrer">Open TV tab</a>'+
     '<div class="row">'+btn('copyTV','Copy TV link')+btn('tv:setup','Back')+'</div></div>'+
     '<small>Cast only the TV tab. Your answers stay on your phone.</small></section>');
   dialog.scrollTop=0;refreshLink(pass)
  }catch(e){if(id===request&&dialog.open&&$('waitingPin'))message(e.status?e.message:'Could not get a PIN. Go back and retry.')}
 }
 function message(msg){if(dialog.open)dialog.querySelector('.error').textContent=msg;else toast(msg)}
 async function present(){
  if(!presentation)return;
  try{connection=await presentation.start();dialog.close();toast('Opening your TV display…')}
  catch{message('Use the TV PIN or open a separate tab to cast.')}
 }
 async function copy(){
  try{
   const invitation=pass;if(!invitation)return;
   await navigator.clipboard.writeText(invitation);
   if(pass===invitation&&dialog.open&&$('pairing'))dialog.querySelector('[data-do=copyTV]').textContent='Copied!'
  }
  catch{message('Use the room code and TV PIN to connect.')}
 }
 async function fullscreen(){
  try{
   if(document.fullscreenElement)await document.exitFullscreen();
   else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
   else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();
   else toast('Use your browser’s full screen control.')
  }catch{toast('Use your browser’s full screen control.')}
 }
 async function awake(){
  if(!globalThis.navigator?.wakeLock||document.hidden||!watching||lease||locking)return;
  locking=true;
  try{
   const l=await navigator.wakeLock.request('screen');
   if(!watching||document.hidden){await l.release();return}
   lease=l;l.addEventListener('release',()=>{if(lease===l)lease=null})
  }catch{}finally{locking=false}
 }
 function stamp(room,tv){return 'offtask-'+(tv?'screen-':'seat-')+room}
 function saved(room,tv=false){
  try{
   const k=stamp(room,tv),entry=JSON.parse(localStorage.getItem(k)||'null');
   if(entry&&entry.expires>Date.now()&&/^[-a-f0-9]{36}$/.test(entry.key))return entry;
   if(entry)localStorage.removeItem(k)
  }catch{}
 }
 function forget(s){
  if(!s?.code)return;
  const tv=s.me<0&&!s.waitingSeat;
  try{
   sessionStorage.removeItem('joined-'+s.code);
   if(saved(s.code,tv)?.key===getKey())localStorage.removeItem(stamp(s.code,tv))
  }catch{}
 }
 function keep(s){
  if(!s?.code||Date.now()-lastSaved<30000&&lastSaved)return;
  const tv=s.me<0&&!s.waitingSeat;
  lastSaved=Date.now();
  try{
   // This key is generated independently for each room. No key goes into
   // the QR code, address bar, public room status, or display invitation.
   localStorage.setItem(stamp(s.code,tv),JSON.stringify({key:getKey(),name:s.people[s.me]?.name||s.waitingSeat?.name||'TV',expires:Date.now()+7200000}))
  }catch{}
 }
 function offer(room){
  const entry=saved(room);
  if(!entry)return '';
  return btn('resumeSeat','Rejoin as '+esc(entry.name),'resumeSeat','type="button" data-room="'+room+'"')
 }
 let restoring=false;
 async function resume(room,tv=false,session=false){
  if(restoring||getState())return;
  const entry=session?{key:getKey()}:saved(room,tv);
  if(!entry)return tv?connect(room):signup(true,room);
  // Skip the expensive title scene while restoring. A cold browser
  // may lose its first read. Retry the same seat once, never rejoin.
  restoring=true;
  try{
   let r,t;
   for(let attempt=0;attempt<2;attempt++){
    t=Date.now();
    try{r=await remote('poll',{code:room,key:entry.key});break}
    catch(e){if(attempt||e.status&&e.status<500)throw e}
   }
   if(getState())return;
   if((r.me<0&&!r.waitingSeat)!==tv)throw Object.assign(Error(),{status:403});
   setKey(entry.key);dialog.close();sync(r,Date.now()-t)
  }catch(e){
   if(getState())return;
   if(e.status===403||e.status===404){
    try{localStorage.removeItem(stamp(room,tv));sessionStorage.removeItem('joined-'+room)}catch{}
    tv?connect(room):signup(true,room);
    message(tv?'Ask your host for a new PIN.':'Your old seat is no longer available. Join again in the plaza.')
   }else{
    modal('<h2>Couldn’t reach the room</h2><p>Your place may still be saved.</p>'+btn('retrySeat','Try again','gold','data-room="'+room+'" data-tv="'+Number(tv)+'" data-session="'+Number(session)+'"')+cancel)
   }
  }finally{restoring=false}
 }
 function enter(params){
  const room=(params.get('room')||'').toUpperCase(),screen=(params.get('screen')||'').toUpperCase();
  if(valid(screen)){
   const pin=location.hash.slice(1);
   if(/^\d{6}$/.test(pin)){
    history.replaceState(null,'','/party.html?screen='+screen);connect(screen);pair(screen,pin)
   }else resume(screen,true,sessionStorage.getItem('joined-'+screen)==='display');
   return
  }
  if(valid(room)){
   const session=sessionStorage.getItem('joined-'+room);
   if(session==='display')resume(room,true,true);
   else if(session)resume(room,false,true);
   else signup(true,room)
  }
 }
 function offline(){
  if(!watching)return;
  $('connection').hidden=false
 }
 function online(){
  if(!watching)return;
  lastReply=Date.now();$('connection').hidden=true
 }
 function update(s,prev){
  const tv=s?.me<0&&!s?.waitingSeat,host=s?.host&&s.code,room=s?.phase==='lobby';
  if(!s||s.code!==prev?.code||s.me!==prev?.me)lastSaved=0;
  if(s?.code)keep(s);
  watching=!!s?.code;
  if(watching){
   online();
   if(!networkTimer&&typeof setInterval==='function'){
    let lastCheck=Date.now(),deferred;
    networkTimer=setInterval(()=>{
     const time=Date.now(),blocked=time-lastCheck>2400;
     lastCheck=time;
     if(document.hidden||document.body.classList.contains('trying')||time-lastReply<=3600)return;
     // On a suspended or shader-bound tab the timer can run ahead
     // of a queued reply. Yield one check per confirmed snapshot.
     if(blocked&&deferred!==lastReply){deferred=lastReply;return}
     offline()
    },1200)
   }
   if(!prev)awake()
  }else{
   if(networkTimer)clearInterval(networkTimer);networkTimer=0;$('connection').hidden=true;
   if(lease){lease.release().catch(()=>{});lease=null}
  }
  const mode=modeOf(s),selected=choice(s);
  // The host may have issued PINs to several homes. Dismiss only the PIN
  // used by this specific display, never an unrelated reconnect.
  const pairing=dialog.open&&($('pairing')||$('waitingPin'));
  if(!pairing){pass='';ticket=null}
  if(dialog.open&&(pairing||$('tvSetup')||$('tvSwitch'))){
   if(!canChoose(s))dialog.close();
   else if(prev?.host!==s.host||mode!==modeOf(prev))setup();
   else if(pairing&&ticket){
    const paired=screens(s).find(d=>ticket.id?d.pairId===ticket.id:!prev?.screenOn&&d.on);
    if(paired)setup('TV '+paired.id+' connected. '+(selected===paired.id?'Use this phone as your controller.':'Choose it below if you’re watching there.'));
    else if(ticket.expires<=Date.now())setup('PIN expired. Get a fresh PIN to connect a TV.')
   }else if($('tvSetup')&&!sameView(s,prev))setup()
  }
  if(!dialog.open&&s?.screenOn&&!prev?.screenOn&&prev&&!tv)toast('TV '+selected+' connected · Use this phone as your controller');
  const add=$('tvAdd'),hub=$('tvHub');
  add.hidden=!(room&&canChoose(s));
  const title=mode==='remote'?'Mode':selected?'TV '+selected:'TV';
  if(!add.hidden){
   if(add.dataset.label!==title){
    add.innerHTML=icon+'<span>'+title+'</span>';add.dataset.label=title
   }
   const link=s.screenOn?'on':selected?'offline':'phone';
   if(add.dataset.link!==link)add.dataset.link=link;
   const hint=(host?'Party mode and TV setup':'TV setup')+(selected?' · '+title+(s.screenOn?' connected':' offline'):'');
   if(add.getAttribute?.('aria-label')!==hint)add.setAttribute('aria-label',hint)
  }
  hub.hidden=!tv;
  const play=$('playHere');
  if(play){
   play.hidden=!(tv&&room&&s.canHostHere);
   play.disabled=!!(tv&&s.people.length>=12);
   const label=play.disabled?'Room full':'Host & play here';
   if(play.textContent!==label)play.textContent=label
  }
  if(tv){
   const label=s.code+' · TV '+(selected||1);
   if($('screenId').textContent!==label)$('screenId').textContent=label;
   const badge=$('code'),number='TV '+(selected||1);
   if(badge&&badge.dataset.display!==number)badge.dataset.display=number;
   const text=sound()?'Sound off':'Sound on';
   if(lastSound!==text)$('screenSound').textContent=lastSound=text
  }
  const empty=tv&&room&&!s.people.length;
  $('welcomeScreen').hidden=!empty;
  document.body.classList.toggle('waitingScreen',!!empty)
 }
 function init(){
  const full=$('goFull');
  if(!document.documentElement?.requestFullscreen&&!document.documentElement?.webkitRequestFullscreen)full.hidden=true;
  document.addEventListener('fullscreenchange',()=>full.textContent=document.fullscreenElement?'Exit full screen':'Full screen');
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)awake()});
  addEventListener('offline',offline);
  addEventListener('online',()=>{if(watching)toast('Reconnecting…')});
 }
 init();
 return {tvMode,connect,showPin:setup,action,copy,fullscreen,present,offer,resume,resuming:()=>restoring,enter,update,forget,offline}
}
globalThis.PartyScreen={create}
})();
