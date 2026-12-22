// Voice belongs to one human seat. Pairing a screen, watching, joining
// a game and practising never grant permission to open the microphone.
(()=>{
 const paths={
  mic:'<rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4M9 22h6"/>',
  muted:'<path d="m2 2 20 20M5 11a7 7 0 0 0 11.8 5.1M19 11l-.2 1.6M12 18v4M9 22h6M8 8v3a4 4 0 0 0 6.7 2.9M16 9V6a4 4 0 0 0-7.8-1"/>',
  group:'<circle cx="9" cy="8" r="4"/><path d="M2 20v-2c0-6 14-6 14 0v2M16 4a4 4 0 0 1 0 8m3 3q3 1 3 5"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
  alert:'<path d="M12 6v7m0 4v.1"/><circle cx="12" cy="12" r="10"/>',
  audio:'<path d="M2 9h4l5-4v14l-5-4H2ZM15 9q3 3 0 6M18 5q7 7 0 14"/>',
  quiet:'<path d="M2 9h4l5-4v14l-5-4H2Zm13 0 6 6m-6 0 6-6"/>'
 };
 const icon=k=>'<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">'+paths[k]+'</svg>';
 const button=(action,label,extra='')=>'<button type="button" data-voice="'+action+'" '+extra+'>'+label+'</button>';
 function create({$,esc,toast,exchange,face,sheet,onOpen}){
  const dock=$('voiceDock'),engine=globalThis.PartyVoiceMesh;
  if(!dock||!engine)return;
  const dialog=document.createElement('dialog');
  dialog.id='voiceSheet';
  dialog.setAttribute('aria-labelledby','voiceTitle');
  document.body.append(dialog);
  let room='',roomName='',portrait='',lastDock='',lastPanel='',lastStatus='';
  const mesh=engine.create({exchange,change:render});
  function update(s,trial){
   // A practice replay may have a different local seat number.
   if(trial&&!s?.code)return;
   const code=s?.code&&s.me>=0&&!s.people?.[s.me]?.left?s.code:'';
   if(code!==room){
    if(room)leave();
    room=code;
    if(!room)return;
    dock.hidden=false
   }
   if(room){
    roomName=s.people?.[s.me]?.name||'You';
    render(mesh.state())
   }
  }
  function leave(){
   room='';lastDock=lastPanel=lastStatus=portrait='';
   if(dialog.open)dialog.close();
   dock.hidden=true;
   mesh.leave()
  }
  function open(){
   if(!room||dialog.open)return;
   onOpen?.();
   portrait=sheet?.()||'';
   if(portrait)dialog.style.setProperty('--faces','url('+portrait+')');
   lastPanel='';
   drawPanel(mesh.state());
   dialog.showModal()
  }
  function render(v){
   if(!room)return;
   const {status,muted,blocked,peers}=v;
   const active=status==='live'||status==='reconnecting';
   const problem=v.interrupted||blocked||status==='error'||status==='reconnecting'||peers.some(p=>p.failed);
   const key=[status,muted,problem,peers.length].join(',');
   if(key!==lastDock){
    lastDock=key;
    dock.dataset.state=status;
    dock.dataset.muted=String(!!muted);
    dock.dataset.notice=String(!!problem);
    const who=peers.length+1;
    const title=problem?'Voice chat needs attention':active?'Voice chat · '+who+' in voice':'Voice chat';
    const label=active?icon(problem?'alert':'group')+'<b>'+who+'</b>':
     icon(problem?'alert':'mic')+'<b>'+(status==='joining'?'Wait…':'Voice')+'</b>';
    const mic=active?button('mute',icon(muted?'muted':'mic'),'aria-label="'+(muted?'Unmute microphone':'Mute microphone')+'"'):'';
    replace(dock,mic+button('open',label,'aria-haspopup="dialog" aria-controls="voiceSheet" aria-label="'+title+'"'))
   }
   dock.classList.toggle('voicing',!!(active&&!muted&&v.speaking));
   if(dialog.open)drawPanel(v);
   else if(status!==lastStatus&&status==='error')toast('Voice stopped · Tap Voice for help');
   else if(status==='live'&&lastStatus==='joining')toast(muted?'Voice joined · Mic muted':'Voice joined · Tap the mic to mute');
   lastStatus=status
  }
  // Keep keyboard focus and scroll position on the same controls as
  // participants arrive or leave. Speaking indications update separately.
  function replace(node,html){
   const action=node.contains(document.activeElement)&&document.activeElement.dataset.voice;
   const scroll=node.scrollTop;
   node.innerHTML=html;
   if(action){
    const el=Array.from(node.querySelectorAll('[data-voice]')).find(b=>b.dataset.voice===action);
    (el||node.querySelector('[data-voice]'))?.focus({preventScroll:true})
   }
   if(scroll)node.scrollTop=scroll
  }
  function drawPanel(v){
   const {status,muted,blocked,peers}=v;
   const key=JSON.stringify([status,muted,blocked,v.interrupted,v.error,roomName,peers.map(p=>[p.id,p.name,p.char,p.muted,p.silenced,p.failed,p.connected,p.relayed])]);
   if(key!==lastPanel){
    lastPanel=key;
    const top='<div class="voiceTitle"><h2 id="voiceTitle">Voice chat</h2>'+button('close',icon('close'),'aria-label="Close voice chat controls"')+'</div>';
    let body='';
    if(status==='off'||status==='error'){
     body='<div class="voiceWelcome">'+icon('mic')+'</div><h3>Talk to the whole party</h3>'+
      '<p>Joining turns on your mic. Everyone in voice can hear you, even on the other team. Switching away mutes you.</p>'+
      '<p class="voiceTip">Use headphones or share one mic per room to avoid echo.</p>'+
      '<small>Play with people you trust. Direct calls can reveal your IP address. If a call can’t connect directly, encrypted audio passes through the room server.</small>'+
      (v.error?'<p class="voiceNotice" role="alert">'+esc(v.error)+'</p>':'')+
      button('join',icon('mic')+(status==='error'?'Try joining again':'Join with mic'),'class="gold"')
    }else if(status==='joining'){
     body='<div class="voiceWelcome">'+icon('mic')+'</div><h3 role="status">Joining voice…</h3>'+
      '<p>Allow microphone access to talk.</p>'+button('leave','Cancel')
    }else{
     const state=status==='reconnecting'?'Reconnecting…':v.interrupted?'Mic paused':muted?'Mic muted':'Mic on';
     const connected=peers.filter(p=>p.connected).length;
     const me='<div class="voiceSelf"><span>'+esc(roomName)+'</span><strong>'+state+'</strong></div>';
     const controls='<div class="voiceActions">'+button('mute',icon(muted?'muted':'mic')+(muted?'Unmute':'Mute'),'aria-label="'+(muted?'Unmute microphone':'Mute microphone')+'"')+button('leave','Leave voice')+'</div>';
     const notice=blocked||peers.some(p=>p.failed)?button('resume',icon('audio')+(blocked?'Tap to hear the room':'Retry audio'),'class="gold"'):'';
     const issues=peers.some(p=>p.failed)?'<p class="voiceNotice" role="status">Some voices can’t connect. Retry or switch networks.</p>':'';
     const roster=peers.length?'<h3>'+connected+' of '+peers.length+' friends connected</h3><div class="voicePeers">'+peers.map(row).join('')+'</div><small>Speaker controls only change what you hear.</small>':
      '<div class="voiceSolo"><b>You’re first!</b><p>Ask friends to tap Voice on their phones.</p></div>';
     const micHelp=v.interrupted?'<p class="voiceNotice" role="status">Your device paused the microphone. Tap Unmute when it’s available again.</p>':'';
     body=me+controls+micHelp+notice+issues+roster
    }
    dialog.dataset.muted=String(!!muted);
    replace(dialog,top+body)
   }
   dialog.classList.toggle('voicing',!!(!muted&&v.speaking));
   dialog.querySelectorAll('.voicePeer').forEach((el,i)=>{
    const p=peers[i];
    el.classList.toggle('voicing',!!(p?.connected&&!p.muted&&!p.silenced&&p.speaking))
   })
  }
  function row(p){
   const name=esc(p.name);
   const status=p.failed?'Can’t connect':!p.connected?'Connecting…':p.silenced?'Silent for you':p.muted?'Mic muted':p.relayed?'Relay · Mic on':'Mic on';
   const avatar=portrait&&Number.isInteger(p.char)&&p.char>=0&&p.char<20?face(p):icon('group');
   return '<div class="voicePeer">'+avatar+'<div><b>'+name+'</b><small>'+status+'</small></div>'+
    button('peer',icon(p.silenced?'quiet':'audio'),'data-peer="'+esc(p.id)+'" aria-label="'+(p.silenced?'Hear ':'Silence ')+name+' for me" aria-pressed="'+!!p.silenced+'"')+'</div>'
  }
  function click(e){
   const target=e.target.closest('[data-voice]');
   if(!target||!room)return;
   const action=target.dataset.voice,v=mesh.state();
   if(action==='open')return open();
   if(action==='close'){if(v.status==='joining')mesh.leave();dialog.close();return}
   if(action==='join'&&dialog.open&&(v.status==='off'||v.status==='error'))return mesh.join();
   if(action==='mute')return mesh.mute(!v.muted);
   if(action==='leave'){mesh.leave();dialog.close();toast('Voice off');return}
   if(action==='resume')return mesh.resume();
   if(action==='peer'){
    const p=v.peers.find(p=>p.id===target.dataset.peer);
    if(p)mesh.silence(p.id,!p.silenced)
   }
  }
  dialog.addEventListener('cancel',()=>{if(mesh.state().status==='joining')mesh.leave()});
  for(const node of [dock,dialog]){
   node.addEventListener('click',click);
   node.addEventListener('keydown',e=>e.stopPropagation())
  }
  return {update,open,leave}
 }
 globalThis.PartyVoice={create}
})();
