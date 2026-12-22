// A TV invitation identifies the room, never a player or a pairing secret.
// Only a QR displayed on a specific hybrid TV selects that local controller.
(()=>{
 const modes={
  couch:{name:'Couch',how:'Play in one room with a shared TV or phones.',
   icon:'<rect x="5" y="5" width="38" height="25" rx="5"/><path d="M17 38h14M24 31v7M14 17h6m-3-3v6M30 18h.1M34 14h.1"/>'},
  remote:{name:'Remote',how:'Play anywhere with the game and controls on your phone.',
   icon:'<circle cx="21" cy="22" r="16"/><path d="M5 22h22M21 6c-10 8-10 24 0 32m0-32c4 3 6 6 7 11"/><rect x="28" y="18" width="15" height="25" rx="3" fill="#4031aa"/><path d="M35 38h1"/>'},
  hybrid:{name:'Hybrid',how:'Use phones and pair a TV in each home.',
   icon:'<rect x="3" y="6" width="27" height="19" rx="4"/><path d="M11 31h8m-3-6v6"/><rect x="21" y="19" width="24" height="17" rx="4" fill="#92217d"/><path d="M27 42h12m-6-5v5"/>'}
 };
 function picker(btn){
  const cards=Object.entries(modes).map(([mode,{name,how,icon}])=>btn('host:'+mode,
   '<span><svg viewBox="0 0 48 48" width="48" height="48" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="3" fill="none" aria-hidden="true">'+icon+'</svg></span>'+
   '<span><strong>'+name+' Party</strong><small>'+how+'</small></span>','style'+name)).join('');
  return '<section class="whereParty"><h2>Where’s the party?</h2><div>'+cards+'</div><p>Voice chat is optional in every mode.</p></section>'
 }
 const label=k=>(modes[k]||modes.couch).name+' Party';
 const localTV=(code,params)=>{
  const id=Number(params.get('tv'));
  return code===params.get('room')?.toUpperCase()&&Number.isInteger(id)&&id>=1&&id<=12?id:0
 };
 const link=(origin,code,s)=>origin+'/party.html?room='+code+
  (s?.me===-1&&s.partyMode==='hybrid'&&s.screenId?'&tv='+s.screenId:'');
 globalThis.PartyModes={picker,label,link,localTV}
})();
