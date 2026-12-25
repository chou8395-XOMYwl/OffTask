// A tile holds its last painter's seat, so TV and phones agree on both color and face.
(()=>{
 const C=globalThis.PartyCore, rounds=5, dryTime=360;
 const counts=(s)=>[0,1].map(team=>s.extra.tiles.filter(seat=>s.sides[seat]===team).length);
 // Give both teams equal opportunities to paint, even with odd headcounts.
 // Stagger one short debounce per player so a fast tapper cannot own the
 // whole board. The client can still point to the next square immediately.
 function start(s,now){
  s.legs=rounds;s.leg++;
  const teams=[0,1].map(k=>s.people.flatMap((p,i)=>!p.left&&s.sides[i]===k?[i]:[]));
  const largest=Math.max(...teams.map(a=>a.length));
  const step=Math.round(5900/Math.max(11,largest*7));
  const readyAt={},period={};
  for(const team of teams)team.forEach((i,j)=>{
   readyAt[i]=now+step*((j+s.leg-1)%team.length);
   period[i]=step*team.length
  });
  // Stars wake up at the same instant on every device. A won star is
  // spent for this round. More stars spawn as the party gets faster.
  const corners=[0,2,6,8],stars=[];
  for(let j=0;j<Math.ceil(s.leg/2);j++){
   const at=now+1050+j*(s.leg===5?2130:2980);
   const key=corners.splice(Math.floor(Math.random()*corners.length),1)[0];
   stars.push({key,at});
  }
  const small=teams[0].length===teams[1].length?-1:Number(teams[1].length<teams[0].length);
  s.extra={mode:'paint',small,lone:small>=0&&teams[small].length===1,strokes:[0,0],tiles:Array(9).fill(-1),dryAt:Array(9).fill(0),readyAt,period,first:{...readyAt},winner:-1,stars};
  const seat=s.people.findIndex(p=>p.bot);
  if(seat>=0)s.extra.cpu={seat,at:now+850-60*s.leg};
  C.phase(s,'duel',now,7);
 }
 function accept(s,i,key,now){
  return !s.people[i]?.bot&&paint(s,i,key,now)
 }
 function paint(s,i,key,now){
  if(s.phase!=='duel'||s.game!==14||s.extra.mode!=='paint'||now<s.since||now>=s.until||
    !s.people[i]||s.people[i].left||!Number.isInteger(key)||key<0||key>=9)return false;
  const q=s.extra;
  const star=q.stars?.find(a=>a.key===key&&a.at<=now&&!a.used);
  // Let a fresh splat land before a rival paints over it, even at a full
  // table. Stars can always splash through wet paint.
  if(!Number.isFinite(now)||now<q.readyAt[i]||!star&&(s.sides[q.tiles[key]]===s.sides[i]||now<q.dryAt?.[key]))return false;
  q.dryAt??=Array(9).fill(0);
  q.dryAt[key]=now+dryTime;
  // Retain the owner displaced by the last stroke so a deciding splash
  // can be identified exactly on the frozen result board.
  q.lastPaint={seat:i,key,extra:-1,at:now};
  q.tiles[key]=i;
  // Equal refill slots still ask a lone painter to tap twice as fast.
  // Give an outnumbered crew a splash when they miss refill windows.
  // The extra paint needs an aimed hit and can only repay a real deficit.
  const side=s.sides[i],small=q.small===side;
  const deficit=small?q.strokes[1-side]-q.strokes[side]:0;
  const lag=(now-q.readyAt[i])/q.period[i],missed=lag>=1;
  // In a 1 v 2, a player already holding four tiles can flip the board
  // with a single steal. Reserve extra paint there for a long missed
  // refill or a four-stroke deficit. Star rewards are always available.
  const catchUp=!q.lone||deficit>=4||lag>1.6||counts(s)[side]<4;
  const assist=small&&catchUp&&q.strokes[1-side]>=3&&
   ((deficit>=2&&(missed||q.lone))||(deficit>=3&&lag>=.65));
  if(q.strokes)q.strokes[side]++;
  if(star||assist){
   if(star)star.used=true;
   // Favor an adjacent rival. If both neighbors belong to this team,
   // bounce the splash to the nearest available square on the board.
   const dist=k=>Math.abs(k%3-key%3)+Math.abs(Math.floor(k/3)-Math.floor(key/3));
   const targets=q.tiles.map((_,k)=>k).filter(k=>s.sides[q.tiles[k]]!==s.sides[i]);
   targets.sort((a,b)=>dist(a)-dist(b)||Number(q.tiles[a]<0)-Number(q.tiles[b]<0));
   const extra=targets[0]??-1;
   if(star&&extra>=0)Object.assign(q.lastPaint,{extra,previous:q.tiles[extra]})
   const wide=assist&&(star||missed)&&targets.length>1;
   const paints=targets.slice(0,wide?2:1);
   for(const k of paints){q.tiles[k]=i;q.dryAt[k]=now+dryTime}
   // A splash after missing an entire refill is less likely to hit
   // the intended rival. Reserve a quarter of the catch-up charge for
   // a solo painter and a fifth for a team with more than one player.
   const credit=missed?(q.lone?.75:.8):1;
   if(assist)q.strokes[side]+=Math.max(0,paints.length-Number(!!star))*credit;
   q.burst={seat:i,key,extra,at:now,...assist?{assist:true,third:paints[1]??-1}:{}}
  }
  const gap=q.period[i],first=q.first[i];
  const next=first+(1+Math.floor((now-first)/gap))*gap;
  q.readyAt[i]=next>s.since+6550?s.until+gap:Math.max(next,now+220);
  s.input[i]=key;
  return true
 }
 // Use the same paint rules and refill slots as the player. Give stars
 // a visible reaction window. Play at most once per tick, even after a
 // suspended browser comes back, so no catch-up volley can flip a board.
 function rival(s,now){
  const q=s.extra,{seat,at}=q.cpu;
  if(now<at||now<q.readyAt[seat]||now>s.until-230)return false;
  const gold=q.stars.filter(a=>!a.used&&a.at<=now);
  const star=gold.find(a=>a.at+600-48*s.leg<=now);
  const open=[],steals=[];
  q.tiles.forEach((owner,k)=>{
   if(owner===seat||q.dryAt[k]>now||gold.some(a=>a.key===k))return;
   (owner<0?open:steals).push(k)
  });
  const choices=steals.length&&(!open.length||Math.random()<.36+.08*s.leg)?steals:open;
  if(!star&&!choices.length)return false;
  const key=star?.key??choices[Math.floor(Math.random()*choices.length)];
  if(!paint(s,seat,key,now))return false;
  q.cpu.at=now+865-61*s.leg+Math.floor(Math.random()*95);
  return true
 }
 function update(s,now,complete){
  if(s.phase!=='duel')return false;
  if([0,1].some(k=>!s.people.some((p,i)=>!p.left&&s.sides[i]===k))){
   complete(s,now);return true
  }
  const q=s.extra;
  if(now<s.until)return q.mode==='paint'&&!!q.cpu&&rival(s,now);
  if(q.mode==='paint'){
   const [berry,blue]=counts(s);
   q.winner=berry===blue?-1:Number(blue>berry);
   q.mode='result';
   const last=q.lastPaint;
   if(last&&q.winner===s.sides[last.seat]){
    const delta=Math.abs(berry-blue);
    q.closer=last.extra>=0&&delta<=1+Number(last.previous>=0)?last.extra:last.key;
    q.starFinish=q.closer===last.extra
   }
   s.start.forEach((p,i)=>{
    if((berry||blue)&&!s.people[i].left)p.score+=q.winner<0?1:q.winner===s.sides[i]?3:0
   });
   C.phase(s,'duel',now,2);
  }else if(s.leg<rounds)start(s,now);
  else complete(s,now);
  return true
 }
 function view(s,i){
  const q=s.extra;
  return {mode:q.mode,closer:q.closer,starFinish:q.starFinish,tiles:q.tiles.slice(),dryAt:q.dryAt?.slice(),winner:q.winner,counts:counts(s),
    stars:q.stars?.filter(a=>!a.used).map(a=>({...a}))||[],burst:q.burst?{...q.burst}:null,
    readyAt:q.readyAt[i]||0,refill:q.period[i]||0}
 }
 function create({root,esc,face,chime,press}){
  const label=['Berry','Blue'],symbol=['♥','◆'];
  const score=side=>'<span class="turfSide turfColor'+side+'">'+symbol[side]+' <b>0</b><span>tiles</span><span class="turfCrew"></span></span>';
  root.innerHTML='<section class="turfStage"><div class="turfStack">'+
   '<div class="turfCount">'+score(0)+'<strong></strong>'+score(1)+'</div>'+
   '<div class="turfBoard" role="group" aria-label="Paint tiles">'+
   Array.from({length:9},(_,key)=>'<button type="button" data-tile="'+key+'"></button>').join('')+'</div>'+
   '<div class="turfCall"><b></b><progress aria-label="Paint refill" max="1" value="1"></progress></div></div></section>';
  const board=root.querySelector('.turfBoard'),buttons=[...board.children];
  const round=root.querySelector('.turfCount strong'),scores=root.querySelectorAll('.turfSide b');
  const call=root.querySelector('.turfCall'),hint=call.querySelector('b'),refill=call.querySelector('progress');
  const crews=root.querySelectorAll('.turfCrew');
  let crewKey='',painters=[];
  function showTV(r){
   const key=r.people.map((p,i)=>p.left?'-':p.char+'.'+r.sides[i]).join('/');
   if(crewKey!==key){
    crewKey=key;
    crews.forEach((team,j)=>{
     team.innerHTML=r.people.map((p,i)=>p.left||r.sides[i]!==j?'':'<span data-painter="'+i+'">'+face(p)+'<span>'+esc(p.name)+(p.bot?' CPU':'')+'</span></span>').join('')
    });
    painters=Array.from(root.querySelectorAll('[data-painter]'))
   }
   for(const actor of painters)actor.classList.toggle('turfOwning',r.duel.tiles.includes(Number(actor.dataset.painter)))
  }
  let room,turn=-1,open=false,pending=null,at=0,stars=[],queued=null,clock=0;
  const valid=k=>room&&room.me>=0&&room.duel.mode==='paint'&&
   (stars.includes(k)||room.sides[room.duel.tiles[k]]!==room.sides[room.me]&&!(room.duel.dryAt?.[k]>=room.until));
  const wet=k=>!stars.includes(k)&&clock<room.duel.dryAt?.[k];
  const text=(el,value)=>{if(el.textContent!==value)el.textContent=value};
  function stamp(k){
   if(!valid(k)||clock>=room.until)return;
   if(!open||wet(k)){
    // The next tap always counts, even while an earlier move is in flight.
    // Keep only the latest choice and recheck ownership before sending it.
    if(room.duel.readyAt>=room.until||pending===k||queued===k)return;
    if(queued!==null)buttons[queued].classList.remove('turfPending');
    queued=k;buttons[k].classList.add('turfPending');return
   }
   if(queued!==null){buttons[queued].classList.remove('turfPending');queued=null}
   open=false;
   pending=k;
   at=performance.now();
   buttons[k].classList.add('turfPending');
   chime([510],.035);
   press(k)
  }
  // Replacing root contents also removes these listeners when games change.
  // Drag across the next square to queue one steal while ink refills.
  // Holding still never sends extra paint. The original turn owns the drag.
  let drag=null;
  board.onpointerdown=e=>{
   const tile=e.target.closest('[data-tile]');
   if(!tile||tile.disabled||e.button!==0||e.isPrimary===false)return;
   e.preventDefault();
   drag={pointer:e.pointerId,last:+tile.dataset.tile,turn};
   board.setPointerCapture?.(e.pointerId);
   if(valid(drag.last))globalThis.PartyMidway?.touch(tile);
   stamp(drag.last)
  };
  board.onpointermove=e=>{
   if(!drag||drag.turn!==turn||e.pointerId!==drag.pointer)return;
   const tile=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-tile]');
   if(!tile||!board.contains(tile)||+tile.dataset.tile===drag.last)return;
   drag.last=+tile.dataset.tile;
   if(valid(drag.last))globalThis.PartyMidway?.touch(tile);
   stamp(drag.last)
  };
  board.onlostpointercapture=board.onpointerup=board.onpointercancel=e=>{
   if(drag?.pointer===e.pointerId)drag=null
  };
  board.onclick=e=>{
   const tile=e.target.closest('[data-tile]');
   if(tile&&(e.detail===0||!globalThis.PointerEvent))stamp(+tile.dataset.tile)
  };
  function frame(r,ms){
   const q=r.duel,me=r.me,tv=me<0,team=r.sides[me],result=q.mode==='result';
   const solo=!tv&&r.people.some(p=>p.bot);
   const change=turn!==r.turn;
   clock=ms;
   const nowStars=result?[]:(q.stars||[]).filter(a=>a.at<=ms).map(a=>a.key);
   const fresh=nowStars.some(k=>!stars.includes(k));
   const burst=q.burst&&ms-q.burst.at<630&&!result?q.burst:null;
   if(fresh)chime([650,910,1220],.028);
   if(burst&&burst.at!==room?.duel?.burst?.at)chime([700,980,1270,940],.032);
   board.classList.toggle('turfRush',!result&&r.until-ms<1600);
   if(change){
    turn=r.turn;queued=null;
    round.textContent='Round '+r.leg+'/'+rounds;
    call.className='turfCall turfColor'+(result?q.winner:tv?-1:team);
    board.classList.toggle('turfResult',result);
    board.classList.toggle('turfTV',tv);
    if(result)chime(q.winner===team||tv?[540,675,810,1080]:[510,390],.045);
    else chime([405,655],.045);
   }
   // Pending and queued paint are just requests. Only pulse when the
   // room confirms a new capture by this player. A star can flip three
   // tiles in a single stroke, but gets just one pulse.
   if(!change&&!tv&&!result&&room?.me===me&&q.readyAt>room.duel.readyAt&&
      q.tiles.some((seat,k)=>seat===me&&r.sides[room.duel.tiles[k]]!==team)){
    if(!burst)chime([740,980],.022);
    try{globalThis.navigator?.vibrate?.(22)}catch{} // Optional on muted or restricted browsers.
   }
   if(pending!==null&&(change||q.readyAt!==room?.duel.readyAt||q.tiles[pending]!==room?.duel.tiles[pending]||performance.now()-at>480)){
    // Two phones tapped the same empty pad together. Our splat lost the
    // race, so queue a steal unless the player has aimed elsewhere.
    if(!change&&queued===null&&q.readyAt===room?.duel.readyAt&&ms<q.dryAt?.[pending]&&
       r.sides[q.tiles[pending]]!==team)queued=pending;
    buttons[pending].classList.remove('turfPending');
    pending=null
   }
   if(room!==r||change||fresh){
    if(tv)showTV(r);
    scores.forEach((el,j)=>{
     text(el,String(q.counts[j]));
     text(el.nextElementSibling,solo?(j===team?'You':'CPU'):j===team?'Us':label[j])
    });
    buttons.forEach((el,k)=>{
     const seat=q.tiles[k],owner=r.sides[seat],actor=r.people[seat];
     const gold=nowStars.includes(k);
     if(!change&&room?.duel.tiles[k]===seat&&stars.includes(k)===gold)return;
     el.className='turfTile turfColor'+(owner??-1)+(owner===team&&!tv?' turfMine':'')+
       (result&&q.winner===owner?' turfWon':'')+(gold?' turfStar':'')+(pending===k||queued===k?' turfPending':'');
     el.disabled=tv||result;
     const prompt=tv||result?'':gold?', splash two':owner===team?', ours':', tap to paint';
     el.setAttribute('aria-label','Tile '+(k+1)+', '+(actor?label[owner]+' · '+actor.name:'blank')+prompt);
     if(result&&room?.duel.tiles[k]===seat)return;
     el.innerHTML=actor?'<span class="turfMark"><em>'+symbol[owner]+'</em>'+face(actor)+
       '<b>'+esc(me===seat?'You':actor.name)+'</b></span>':'<span class="turfBlank" aria-hidden="true"></span>'
    });
    room=r;stars=nowStars
   }
   buttons.forEach((el,k)=>{
    const rising=!result&&q.stars?.some(a=>a.key===k&&a.at>ms&&a.at-ms<680);
    el.classList.toggle('mwSprout',!!rising);
    el.classList.toggle('turfCloser',result&&q.closer===k);
    el.classList.toggle('turfPop',!!burst&&(burst.key===k||burst.extra===k||burst.third===k));
    el.classList.toggle('turfBoost',!!burst?.assist&&(burst.key===k||burst.extra===k||burst.third===k));
    el.classList.toggle('turfWet',!result&&wet(k));
    el.classList.toggle('turfSet',!result&&!tv&&!valid(k));
   });
   open=!result&&!tv&&pending===null&&ms>=q.readyAt&&ms<r.until;
   if(queued!==null&&(open&&!wet(queued)||!valid(queued))){
    const k=queued;buttons[k].classList.remove('turfPending');queued=null;
    if(open&&valid(k))stamp(k)
   }
   refill.hidden=tv||result||q.readyAt>=r.until;
   if(!refill.hidden){
    const ready=Math.max(q.readyAt,queued!==null&&wet(queued)?q.dryAt[queued]:0);
    refill.value=Math.min(1,Math.max(0,1-(ready-ms)/(q.refill||dryTime)))
   }
   const all=q.counts[team]===9;
   const win=solo?(q.winner===team?'You win! +3':'CPU wins! +3'):label[q.winner]+' wins! +3 each';
   const owner=burst&&(solo?(burst.seat===me?'Your':'CPU'):label[r.sides[burst.seat]]);
   const message=result?!q.counts.some(Boolean)?'No paint · No points':q.winner===-1?'Tie! +1 each':win:
    ms>=r.until?'Time’s up!':burst?owner+(burst.assist?' boost':' star')+' · '+(burst.third>=0?'3 tiles':burst.extra>=0?'2 tiles':'1 tile'):
    tv?'Most tiles wins!':q.readyAt>=r.until?'Last splash!':
    stars.length?'Tap ★ to splash two!':all?'All nine!':queued!==null?'Splat queued!':
    solo&&q.counts[1-team]?'Steal the CPU’s tiles!':r.leg>1?'Drag to queue your next tile!':'Tap the glowing tiles!';
   text(hint,result&&q.starFinish?'★ Star steal! '+win:message);
   // Outline every valid choice. The same instruction works on both teams
   // and stays readable for players who cannot distinguish pink and blue.
   board.classList.toggle('turfReady',!result&&!tv&&ms<r.until&&q.readyAt<r.until);
  }
  return {frame}
 }
 C.turf={start,accept,update,view,create}
})();
