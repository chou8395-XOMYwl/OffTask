// Button rounds send a decision once. A brush sends its vertical
// position and stays put on release, so lifting a thumb never ruins a line.
(()=>{
 const C=globalThis.PartyCore,clamp=t=>Math.min(1,Math.max(-1,t));
 function create({skills,state,tap,trace,chime,blocked,roomNow}){
  // A confirmed step can unlock locally without waiting for another poll.
  const at=w=>Math.max(w.at,Math.round(roomNow?.()??w.at));
  // A paired phone can follow a TV that got GO first. A Remote player
  // instead waits for the cue actually shown on this phone.
  const isWaiting=(w,time,s)=>!w.play.cue&&(s.partyMode==='remote'||time<w.born+Math.round(w.play.go*1000));
  let keys=[],mate=null,pad=null,pen=null,finger=null,value=null,latest=null,lock=null;
  function reset(){
   keys=[];mate=pad=pen=finger=value=latest=lock=null;
   skills.classList.toggle('choices',false);skills.classList.toggle('easel',false)
  }
  function press(side){
   const s=state(),w=s?.world,i=s?.me;
   if(!w||i<0||s.phase!=='action'||blocked()||![41,43].includes(w.g)||w.play.result)return;
   const b=w.b[i],def=C.festival.games[w.g],step=C.festival.buttonKey(w,i);
   const pressedAt=at(w),waiting=w.g===43&&isWaiting(w,pressedAt,s);
   if(w.g===41&&!def.prompt(w,i,pressedAt-w.born)||w.g===43&&
      (b.pick||b.early&&waiting||pressedAt>=w.born+Math.round(w.play.end*1000)))return;
   if(lock&&lock.step===step&&lock.waiting===waiting&&Date.now()<lock.until)return;
   // Local feedback on touch, before the server acknowledges the decision.
   lock={step,waiting,until:Date.now()+(w.g===43?440:220),side};
   if(w.g===43&&!waiting)showBank(keys[0],'Saving…',false,true);
   chime(waiting?[205,148]:side<0?[448,581]:[598,760],.023);
   tap({skill:'skill',vector:[side,0],beat:step,waiting,pressedAt})
  }
  function draw(v,begin){
   const s=state();
   if(!pad||s?.world?.g!==44||s.world.play.result||blocked())return;
   value=clamp(Math.round(v*100)/100);
   trace(value,begin)
  }
  function mount(s){
   reset();
   const g=s.world?.g;
   if(g===44){
    skills.classList.add('easel');
    skills.innerHTML='<canvas id="inkPad" role="slider" tabindex="0" aria-label="Slide up and down to trace the line" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0"></canvas>';
    pad=skills.querySelector('#inkPad');pen=pad.getContext('2d');
    function stroke(e,begin){
     if(finger!==e.pointerId)return;
     if(e.cancelable)e.preventDefault();
     const rect=pad.getBoundingClientRect();
     draw((e.clientY-rect.top)*2/Math.max(1,rect.height)-1,begin)
    }
    pad.onpointerdown=e=>{
     if(e.button!==0||finger!==null||blocked())return;
     finger=e.pointerId;pad.setPointerCapture(e.pointerId);
     stroke(e,true)
    };
    pad.onpointermove=e=>stroke(e,false);
    pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{if(e.pointerId===finger)finger=null};
    return true
   }
   if(g!==41&&g!==43)return false;
   skills.classList.add('choices');
   const match=g===41;
   const arrows=['M20 6 7 18 20 30M8 18H32','M16 6 29 18 16 30M28 18H4'];
   skills.innerHTML=match?'<span class="partner"></span>'+['Left','Right'].map((label,j)=>
    '<button class="pickSide" aria-label="'+label+'"><svg viewBox="0 0 36 36" aria-hidden="true"><path d="'+arrows[j]+'"/></svg>'+label+'</button>').join(''):
    '<button type="button" class="pickSide" data-side="1">Bank</button>';
   mate=skills.querySelector('.partner');
   keys=Array.from(skills.querySelectorAll('button.pickSide'));
   keys.forEach((key,j)=>{
    const side=!match||j?1:-1;
    key.onpointerdown=e=>{if(e.button===0){e.preventDefault();press(side)}};
    key.onclick=e=>{if(e.detail===0||!window.PointerEvent)press(side)}
   });
   frame(s.world,s);
   return true
  }
  function showBank(key,label,danger,sent){
   if(key.textContent!==label)key.textContent=label;
   key.classList.toggle('danger',danger&&!sent);
   key.classList.toggle('sent',sent)
  }
  function frame(w,s){
   const def=C.festival.games[w.g],i=s.me;
   if(w.g===44&&pad&&pen){
    const W=pad.clientWidth,H=pad.clientHeight,d=Math.min(2,window.devicePixelRatio||1);
    if(!W||!H)return;
    if(pad.width!==Math.round(W*d)||pad.height!==Math.round(H*d)){
     pad.width=Math.round(W*d);pad.height=Math.round(H*d);
     pen.setTransform(d,0,0,d,0,0)
    }
    if(latest!==value){
     latest=value;pad.setAttribute('aria-valuenow',String(Math.round(-100*(value||0))))
    }
    pen.save();def.pad(w,i,pen,W,H,value);pen.restore();
    return
   }
   if(!keys.length||w.g!==41&&w.g!==43)return;
   const pair=w.g===41,p=w.b[i],time=at(w),cue=def.prompt(w,i,time-w.born);
   if(mate){
    const j=def.partner(w,i),current=def.preview(w,i,0),next=def.preview(w,i);
    // Keep the preview ahead of long partner names on narrow controllers.
    const now=current?'Now '+(current<0?'Left':'Right')+' · ':'';
    const label=now+(next?'Next '+(next<0?'Left':'Right')+' · ':'')+'With '+(s.people[j]?.name||'Auto Pal');
    if(label!==mate.textContent)mate.textContent=label
   }
   if(lock&&(Date.now()>=lock.until||C.festival.buttonKey(w,i)!==lock.step||!pair&&lock.waiting&&w.play.cue))lock=null;
   if(!pair){
    const key=keys[0];
    const {points,pop,rapid,danger}=def.read(w,(time-w.born)/1000);
    const waiting=isWaiting(w,time,s),saving=!!lock&&!lock.waiting;
    const label=p.nerve?'★ +'+(p.prize+1):p.prize?'Safe +'+p.prize:saving?'Saving…':pop?'Pop!':waiting?'Wait':points?(rapid?'Short! +':'Bank +')+points:'Bank';
    key.disabled=!!(pop||p.pick||p.early&&waiting);
    key.classList.toggle('asked',!!points&&!p.pick);
    showBank(key,label,danger,!!p.pick||saving);
    return
   }
   const choice=p.tap||lock?.side;
   for(const [n,key] of keys.entries()){
    const side=n?1:-1;
    key.disabled=!cue;
    key.classList.toggle('asked',cue===side);
    key.classList.toggle('sent',choice===side);
   }
  }
  function key(e,k){
   const g=state()?.world?.g;
   if(g===44){
    const sign=['w','arrowup'].includes(k)?-1:['s','arrowdown'].includes(k)?1:0;
    if(sign){e.preventDefault();draw((value||0)+sign*.105,value==null)}
    return true
   }
   if(g!==41&&g!==43)return false;
   if(g===43){
    if([' ','space','enter','w','s','a','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
     e.preventDefault();if(!e.repeat)press(1)
    }
    return true
   }
   const side=['a','arrowleft','arrowdown','s'].includes(k)?-1:['d','arrowright','arrowup','w'].includes(k)?1:0;
   if(side){e.preventDefault();if(!e.repeat)press(side)}
   return true
  }
  function sound(s,prev){
   const w=s.world,a=w?.play;
   if(!a)return;
   const old=prev?.world?.born===w.born?prev.world.play:null;
   if(a.result){
    if(!old?.result)chime(({40:[198,96],41:[640,790,960],42:[296,157],43:[247,120],44:[522,659,784,1047]})[w.g],.035);
    return
   }
   if(w.g===43&&a.cue&&!old?.cue)chime([620,940],.035);
   else if(old?.round!==a.round){
    if(w.g===42)chime([442,[523,659,784,880][a.cue]],.033);
    else if(w.g===40)chime([732,1098],.027);
    else if(w.g===41)chime([328,411,493],.033);
    else if(w.g===43)chime([328],.026)
   }else if(w.g===40&&a.end-w.t<=.65&&old.end-prev.world.t>.65)chime([890,890],.026)
  }
  return {mount,frame,key,sound,reset}
 }
 globalThis.PartyFive={create}
})();
