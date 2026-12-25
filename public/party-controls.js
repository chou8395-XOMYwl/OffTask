// Controller edges feed the same sequenced queue as joystick updates.
// Keep each tap's direction and time even when its finger has since lifted.
(()=>{
 const C=globalThis.PartyCore;
 function create({skills,read,stick,blocked,clock,send,chime}){
  let game,buttons=[],held=new Map(),chord=false,stamp=0;
  const charges=new Map(),unconfirmed=[];
  // Give instant button feedback while the phone waits for the room.
  // Only the local platform pick, spring and pressure gauge respond.
  // Every input retires on acknowledgement, round change or timeout.
  function sent(a){
   if(!game||![53,59,61].includes(game.id)||a.skill!=='skill'||a.button==null)return;
   const w=read().world;
   unconfirmed.push({seq:a.seq,at:a.pressedAt,vector:a.vector,button:a.button,born:w.born,round:w.play.round??w.play.turn});
   if(unconfirmed.length>10)unconfirmed.shift()
  }
  function preview(w,me,now){
   if(!unconfirmed.length||me<0||game?.id!==w.g)return;
   const p=w.b[me],ack=p.actionSeq?.skill||0,round=w.play.round??w.play.turn;
   while(unconfirmed.length){
    const a=unconfirmed[0];
    if(a.seq>ack&&a.born===w.born&&a.round===round&&now-a.at<=700)break;
    unconfirmed.shift()
   }
   if(!unconfirmed.length)return;
   // The renderer supplies fresh bodies each frame. Replay only local
   // button presses, with shared effects and team scoring suppressed.
   const copy={...p,replaying:true},b=w.b.slice();
   b[me]=copy;
   const draft={...w,b,fx:[]};
   for(const a of unconfirmed)C.drive(draft,me,a.vector,'skill',a.at-w.born,a.button);
   for(const key of w.g===53?['pressTurn','amount','earlyAt','launchMs']:w.g===59?['signal','checkIn']:['steam','squash','pumpAt','blastAt'])p[key]=copy[key]
  }
  function cancelHold(id){
   const hold=charges.get(id);
   if(!hold)return;
   clearTimeout(hold.timer);
   hold.key.classList.remove('charging','charged');
   charges.delete(id)
  }
  function clear(){
   for(const id of charges.keys())cancelHold(id);
   unconfirmed.length=0;buttons=[];held.clear();chord=false;game=null;stamp=0;
   for(const name of ['extraPad','choices','withStick'])skills.classList.remove(name)
  }
  function live(){
   const s=read();
   return game&&s?.phase==='action'&&s.me>=0&&s.world?.g===game.id&&!blocked()
  }
  function dispatch(k,vector){
   if(!live())return;
   const s=read(),w=s.world;
   const packet={skill:'skill',vector,pressedAt:Math.round(clock()),button:k};
   if(w.g===49){packet.stage=w.play.round;packet.mode=w.play.mode}
   // Solo may apply the move inside send(). Capture readiness first,
   // otherwise a successful jump sounds like a rejected second press.
   const press=globalThis.Spot?.handles(game.id)&&{game:game.id,axis:vector,button:k,ready:game.def.ready?.(w,w.b[s.me],s.me)??true};
   send(packet);
   if(press){Spot.press(press);return}
   if(game.id===51&&k>=2)return;
   if(vector[0]||vector[1]||game.def.stick){
    const tone=game.id===53?[303,546,808]:
      game.id===59?[[392,523],[494,659],[587,784]][k]:
      game.id===61?k?[146,294,440,880]:[155,220]:
      game.id===46?[[228,136],[383,268],[279,164]][k]:game.id===47?[528,880]:
      game.id===48?(chord?[729,992]:k?[496,627]:[371,496]):k?[530,810]:[430,650];
    chime(tone,.026)
   }
  }
  // A jab starts on touchdown. A continuing press adds one uppercut
  // to the latest jab only, never the following bout or the scored game after practice.
  function holdFist(k,id){
   const w=read().world,p=w.b[read().me],bout=w.play.round;
   if(w.play.rings[p.ring]?.done)return;
   const hold={key:buttons[k],start:clock()};
   hold.key.classList.add('charging');
   hold.fire=()=>{
    if(hold.fired||charges.get(id)!==hold||!live())return;
    const next=read().world;
    if(next.born!==w.born||next.play.round!==bout||next.play.rings[p.ring]?.done||
       clock()-hold.start>525)return;
    hold.fired=true;
    hold.key.classList.add('charged');
    dispatch(k,[k===0?-1:1,1])
   };
   charges.set(id,hold);
   hold.timer=setTimeout(hold.fire,280)
  }
  // Keep one-handed taps. A continuing press lengthens the active
  // drift, then a single release cashes it in. No per-frame messages.
  function holdWheel(id){
   const born=read().world.born;
   const hold={key:buttons[0],start:clock(),wheel:true};
   hold.fire=()=>{
    if(hold.fired||charges.get(id)!==hold||!live()||read().world.born!==born)return;
    hold.fired=true;
    dispatch(2,stick().slice())
   };
   hold.end=()=>{
    if(hold.fired&&live()&&read().world.born===born)dispatch(3,stick().slice())
   };
   charges.set(id,hold);
   hold.timer=setTimeout(hold.fire,215)
  }
  // Holding Pump offers a steady alternative to mashing. Send real
  // single strokes at a slower cadence than fast taps, and stop at six.
  function holdPump(id){
   const s=read(),born=s.world.born;
   const hold={key:buttons[0],pump:true,start:clock(),pulses:0};
   hold.fire=()=>{
    if(charges.get(id)!==hold)return;
    if(!live()||read().world.born!==born||clock()-hold.start>1800||
       hold.key.meter===100||hold.pulses>=7){
     cancelHold(id);return
    }
    hold.pulses++;
    dispatch(0,[-1,0]);
    if(charges.get(id)===hold)hold.timer=setTimeout(hold.fire,190)
   };
   charges.set(id,hold);
   hold.timer=setTimeout(hold.fire,260)
  }
  function down(k,id){
   if(!live()||held.has(id)||!buttons[k])return;
   if(game.id===51&&read().world.b[read().me].finishMs!=null)return;
   if(game.id===51&&!k){
    if([...held.values()].includes(0))return;
    holdWheel(id)
   }
   if(game.id===61){
    // Never slide an automatic stroke past Blast or a second thumb.
    for(const active of charges.keys())cancelHold(active);
    if(!k&&buttons[0].meter<100)holdPump(id)
   }
   held.set(id,k);buttons[k].classList.add('held');
   if(game.def.both&&(game.def.canDive?.(read().world,read().me,clock())??true)&&new Set(held.values()).size===2){
    if(!chord){chord=true;dispatch(0,[0,-1])}
    return
   }
   const n=buttons.length;
   if(game.id===46){
    // Rapid alternate taps must never leave the previous thumb's
    // charge timer armed. Give both taps a local spring immediately.
    for(const active of charges.keys())cancelHold(active);
    if(k!==1)holdFist(k,id)
   }
   dispatch(k,game.def.stick?stick().slice():n===3&&k===1?[0,-1]:k===n-1?[1,0]:[-1,0])
  }
  // A quick field press has no hold state. Use the same input path as
  // a thumb on a button, including its timestamp and prediction.
  function field(x,y,project){
   if(!live()||![53,59].includes(game.id))return false;
   const k=game.id===53?0:game.def.platformAt(read().world,project,x,y);
   if(k<0||!buttons[k])return false;
   down(k,'field');up('field');return true
  }
  function up(id,cancel=false){
   if(!held.has(id))return;
   const hold=charges.get(id);
   if(hold&&!hold.pump&&!cancel&&clock()-hold.start>=280)hold.fire();
   if(hold?.wheel)hold.end();
   cancelHold(id);
   const k=held.get(id);held.delete(id);
   if(!Array.from(held.values()).includes(k))buttons[k]?.classList.remove('held');
   if(chord&&new Set(held.values()).size<2){chord=false;dispatch(0,[0,0])}
  }
  function release(){for(const id of [...held.keys()])up(id,true)}
  function mount(s){
   const def=C.festival.games[s.game];
   if(!def?.controls||s.phase!=='action'||s.me<0)return false;
   clear();
   game={id:s.game,def};
   skills.classList.add('extraPad',def.stick?'withStick':'choices');
   buttons=def.controls.map((label,k)=>{
    const b=document.createElement('button');
    b.className='arcKey key'+k;b.type='button';b.textContent=label;
    b.onpointerdown=e=>{
     if(e.button!==0)return;
     e.preventDefault();b.setPointerCapture?.(e.pointerId);down(k,e.pointerId)
    };
    b.onpointerup=e=>up(e.pointerId);
    b.onpointercancel=b.onlostpointercapture=e=>up(e.pointerId,true);
    if([53,59,61].includes(game.id))b.setAttribute?.('aria-label',label);
    if(game.id===51||game.id===61||game.id===46&&k!==1)b.oncontextmenu=e=>e.preventDefault();
    b.onclick=e=>{if(e.detail===0||!globalThis.PointerEvent){down(k,'click');up('click')}};
    skills.append(b);
    return b
   });
   frame(s.world,s);
   return true
  }
  function frame(w,s){
   if(!game||game.id!==w.g)return;
   const next=game.def.labels?.(w,s.me);
   if(next)for(let i=0;i<buttons.length;i++){
    const label=next[i]||game.def.controls[i];
    buttons[i].classList.toggle('lit',game.id===53?label==='Bounce!':label.endsWith('!'));
    if(game.id===59){
     const picked=w.b[s.me].signal===i;
     buttons[i].classList.toggle('lockedIn',picked);
     if(buttons[i].getAttribute?.('aria-pressed')!==String(picked))buttons[i].setAttribute?.('aria-pressed',String(picked))
    }
    if(label!==buttons[i].textContent)buttons[i].textContent=label
   }
   if(w.g===51){
    const p=w.b[s.me],b=buttons[0],stage=game.def.driftTier(w,p);
    const note=[0,625,840,1120][stage];
    if(stage>stamp)chime([note],.033);
    if(!stage&&stamp&&p.boost>0)chime([467,704,932],.028);
    stamp=stage;
    for(const key of buttons)key.disabled=p.finishMs!=null;
    b.classList.toggle('sliding',!!p.charge);
    fill(b,p.charge?game.def.driftTime(w,p)/1.32:0)
   }
   if(w.g===48&&game.def.rhythm){
    const beat=game.def.rhythm(w,s.me);
    for(let i=0;i<2;i++){
     const active=beat.side===0||beat.side===(i?1:-1);
     const b=buttons[i];
     b.classList.toggle('onBeat',active&&beat.ready);
     fill(b,active?beat.level:0)
    }
   }
   if(w.g===53){
    const timing=game.def.timing(w),p=w.b[s.me],btn=buttons[0];
    const active=w.play.active&&p.finishMs==null&&p.pressTurn!==w.play.turn;
    btn.classList.toggle('landed',p.pressTurn===w.play.turn&&p.amount>0);
    btn.classList.toggle('perfect',active&&timing.perfect);
    fill(btn,active?timing.progress:0);
    if(next?.[0]==='Bounce!'&&stamp!==w.play.turn){
     chime([784,988],.025);stamp=w.play.turn
    }
   }
   if(w.g===61){
    const steam=w.b[s.me].steam||0;
    fill(buttons[0],steam/6);
    buttons[1].classList.toggle('empty',!steam);
    if(steam===6){
     for(const [id,hold] of charges)if(hold.pump)cancelHold(id)
    }
    if(steam===6&&stamp<6)chime([650,975],.023);
    stamp=steam
   }
   if(w.g===47){
    const timing=game.def.read(w);
    const tripped=w.b[s.me]?.tripped,gold=!tripped&&timing.lit;
    const label=tripped?'Cheer!':gold&&timing.perfect?'★ Perfect!':gold?'Jump!':'Jump';
    buttons[0].classList.toggle('perfect',!!(gold&&timing.perfect));
    fill(buttons[0],gold?timing.progress:0);
    if(buttons[0].textContent!==label)buttons[0].textContent=label;
    buttons[0].classList.toggle('lit',gold);
    if(gold&&stamp!==w.play.end){stamp=w.play.end;chime([820],.023)}
   }
  }
  function fill(b,fraction){
   const n=Math.round(Math.max(0,Math.min(1,fraction||0))*100);
   if(b.meter!==n){b.meter=n;b.style?.setProperty('--meter',n+'%')}
  }
  function key(e,k){
   if(!live())return false;
   const n=buttons.length;
   const idx=game.def.stick?({' ':0,j:0,f:1,e:1,k:1})[k]:
    n===1?({' ':0,j:0,w:0,arrowup:0})[k]:
    game.id===61&&['f','b'].includes(k)?1:
    ({arrowleft:0,a:0,j:0,arrowright:n-1,d:n-1,l:n-1,' ':n===3?1:0,k:1,arrowup:1,w:1})[k];
   if(idx===undefined)return false;
   e.preventDefault();if(!e.repeat)down(idx,'key-'+k);return true
  }
  return {mount,frame,sent,preview,field,key,up:k=>up('key-'+k),clear,release}
 }
 globalThis.PartyControls={create}
})();
