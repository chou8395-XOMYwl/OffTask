// Only hand over the arena to a real, active room display. A private sheet
// (aim, brush, drawing or answers) always stays in front of its owner.
(()=>{
 const C=globalThis.PartyCore;
 const active=s=>!!(s?.screenOn&&s.me>=0&&s.code);
 function mode(s,trial,mirror){
  if(trial||!active(s))return '';
  if(s.phase==='race')return 'precision';
  if(!['action','quick','duel'].includes(s.phase))return '';
  if(s.phase==='action'&&[38,44,49,51].includes(s.game))return 'precision';
  if(s.phase==='duel'&&[14,21].includes(s.game))return 'precision';
  if(mirror)return 'mirror';
  return s.phase==='action'?'pad':'panel'
 }
 function create({$,face,esc,sheet}){
  const body=document.body,seat=$('controlSeat');
  let mirror=false,previous='',key='',last='',paired=false;
  let room='';
  function update(s,trial){
   // A refresh should preserve this phone's view, without changing any
   // other phone, a private prompt, or the choice in another room.
   if(!trial&&room!==(s?.code||'')){
    room=s?.code||'';mirror=false;
    try{mirror=!!room&&sessionStorage.getItem('party-mirror-'+room)==='yes'}catch{}
   }
   const next=mode(s,trial,mirror);
   if(!trial)paired=active(s);
   const big=next==='pad',enabled=big||next==='panel'||next==='precision';
   body.classList.toggle('tvController',enabled);
   body.classList.toggle('handset',big);
   const bar=$('bar'),menu=next&&next!=='precision';
   let toggle=$('viewSwitch');
   if(menu&&!toggle){
    toggle=document.createElement('button');toggle.id='viewSwitch';toggle.dataset.do='switchView';
    toggle.className='switchView';bar.append(toggle)
   }
   if(toggle){
    toggle.hidden=!menu;
    const resize=s?.phase==='quick'&&s.game!==45;
    const title=resize?(mirror?'Big buttons':'Small buttons'):(mirror?'Controller':'Show game');
    if(toggle.textContent!==title)toggle.textContent=title
   }
   previous=next;
   seat.hidden=!big;
   if(!big){key='';return}
   const i=s.me,actor=s.people[i],tag=[s.turn,s.game,i,actor.name,actor.char].join('|');
   if(key===tag)return;
   key=tag;last='';
   const image=sheet();
   if(image)seat.style.setProperty('--faces','url('+image+')');
   const crew=C.teams.formats[s.game],side=s.sidesBySeat?.[i];
   const job=s.game===8?(i===s.lead?'Claw':'Toy'):s.game===13?'Kart '+(i+1):
     side!=null&&crew?crew[side+1]:'';
   const role='P'+(i+1)+(job?' · '+job:'');
   const cue=s.game===59?'<div class="lookUp">Follow the train on TV</div>':
    s.game===53?'<div class="lookUp">Tap once on gold</div>':
    [46,48,50].includes(s.game)?'<div class="lookUp" id="myAssignment"></div>':s.game===5?'<div class="lookUp" id="bellRoute">'+esc(C.cupRoute(s.world,s.world.b[i]))+'</div>':
    '<div class="lookUp"><svg width="24" height="19" viewBox="0 0 24 19" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="1" y="1" width="22" height="14" rx="3"/><path d="M8 18h8m-4 0v-3"/></svg>Watch the TV</div>';
   // On short landscape phones keep the permanent seat visible even
   // when the avatar would cover the prompt or the two-hand controls.
   seat.innerHTML='<small class="compactSeat">P'+(i+1)+'</small>'+cue+'<div class="padPlayer">'+face(actor)+'<div><small id="myRole">'+esc(role)+'</small><strong>'+esc(actor.name)+'</strong></div><b id="myCounter"></b></div>'
  }
  function tick(w,s,score){
   const p=w.b[s.me],value=w.claw?(w.lead===s.me?w.claw.catches:w.claw.misses):score??p.score??0;
   if(w.g===5){
    const el=$('bellRoute'),target=C.cupRoute(w,p);
    if(el&&el.textContent!==target)el.textContent=target;
    if(el?.dataset&&el.dataset.mark!==C.bellShape(p.table)){
     el.dataset.mark=C.bellShape(p.table);
     el.style?.setProperty('--bell-tone',C.bellTint(p.table))
    }
   }
   if(w.g===46||w.g===48||w.g===50){
    const el=$('myAssignment'),def=C.festival.games[w.g];
    const badge=$('myRole');
    let next;
    if(w.g===46){
     const foe=s.people[p.foe]?.name;
     next=(def.corner?.(w,s.me)||'Ring '+(p.ring+1))+(foe?' · '+foe:'');
     const ring=w.play.rings[p.ring];
     if(ring?.done&&w.play.spotlight>=0&&1000*(w.visualT??w.t)>=ring.done+650)next=def.hint(w,s.me);
     if(el){
      const card=w.play.round+':'+p.ring;
      if(el.boxCard!==card){
       el.boxCard=card;
       el.classList.toggle('redCorner',!!p.red);
       el.classList.toggle('blueCorner',!p.red);
       if(!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
        el.animate?.([{transform:'scale(.90)'},{transform:'scale(1.08)',offset:.46},{transform:'scale(1)'}],{duration:475,easing:'ease-out'})
      }
     }
    }else if(w.g===48){
     const phase=def.rhythm(w,s.me).phase;
     const prompt={dive:'Hold both',hold:'Hold both',lift:'Lift both!',start:'Tap L then R',kick:'Kick on either!',wall:'Wait for gold',turn:'Tap either',done:'Finished'};
     next='Lane '+(s.me+1)+' · '+(prompt[phase]||'Length '+Math.min(4,Math.floor(p.cm/2500)+1)+'/4')
    }
    else{
     const crew=w.play.pairs[p.pair],mark=def.cue?.(w,s.me);
     if(mark&&badge){
      const title='P'+(s.me+1)+' · '+mark.lane+' · '+mark.role;
      if(badge.textContent!==title)badge.textContent=title
     }
     const mates=crew.seats.filter(i=>i!==s.me&&!s.people[i]?.left).map(i=>'P'+(i+1)+' '+s.people[i].name.slice(0,8));
     const handoff=crew.turn!=null;
     const dock='Dock '+Math.min(4,crew.stage+(handoff?2:1))+'/4';
     next=crew.finish!=null?'Home!':mark?(handoff?'Next · ':'')+mark.label+' · '+dock:dock;
     if(el){
      el.classList.toggle('crewNext',handoff);
      el.classList.toggle('crewTap',!!(mark?.tap&&!mark?.vector[1]));
      el.title=mates.length?'With '+mates.join(' & '):'Solo'
     }
    }
    if(el&&el.textContent!==next)el.textContent=next
   }
   const text=w.g===13?'#'+(1+w.b.filter(q=>!q.left&&q.score>value).length)+' · '+C.kartRace.live(value):C?.festival?.games[w.g]?.result?.(value)??String(value)+' pt'+(value===1?'':'s');
   if(text!==last){
    const el=$('myCounter');
    if(el)el.textContent=last=text
   }
  }
  return {update,tick,get big(){return previous==='pad'},
   padFor:(s,trial)=>mode(s,trial,mirror)==='pad',toggle(s,trial){
   if(!paired||!previous||previous==='precision')return;
   mirror=!mirror;
   try{
    if(mirror)sessionStorage.setItem('party-mirror-'+room,'yes');
    else sessionStorage.removeItem('party-mirror-'+room)
   }catch{}
   update(s,trial)
  }}
 }
 globalThis.PartyHandset={mode,create}
})();
