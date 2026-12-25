// Direct touch boards. Local feedback starts on pointer-down, before a room reply.
(()=>{
const C=PartyCore, $=id=>document.getElementById(id);
const animals=C.icons,lanes=['Left','Middle','Right'];
const drumsigns=['●','♥','◆','▲'];
const tones=[392,494,587,784],html=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
function view({scene,chime,press,esc}){
 const root=$('tapRace'),canvas=$('stage');
 let web=!!scene.race;
 let lastCue='',lastTurn='',seen='',board,cells,sounds='',wasLive=false;
 // Display a neutral tap by the player's name, independent of the
 // accepted-action animation. Keep original seat IDs across rank changes.
 // Start on receipt so a late snapshot still gets a full visible pulse.
 const pulses=[];
 function tapPulse(s,ms,i,el){
  const q=s.quick,live=s.pulses?.[i];
  // The controller link coalesces preview and ACK by sequence; an ACK's
  // clamped timestamp can differ from the input time on slow connections.
  const at=Number.isFinite(live)&&live>0&&live<q.end?live:s.start[i].at;
  const cue=pulses[i]??={at:0,until:0};
  if(ms>=q.open&&at>=q.open&&at<q.end&&at>cue.at&&ms-at<1100&&at<=ms+180){
   cue.at=at;cue.until=ms+115
  }
  el.classList.toggle('tapPulse',!s.people[i].left&&ms<cue.until)
 }
 function input(e){
  const hit=e.target.closest('[data-tap]')||e.target.closest('[data-lane]');
  if(hit?.dataset.lane!=null&&!hit.classList.contains('next'))return;
  if(!hit||e.button>0||e.type==='click'&&window.PointerEvent&&e.detail!==0)return;
  e.preventDefault();globalThis.PartyMidway?.touch(hit);press(Number(hit.dataset.tap??hit.dataset.lane))
 }
 root.addEventListener('pointerdown',input);root.addEventListener('click',input);
 function close(){
  if(!wasLive)return;
  if(web){$('world').prepend(canvas);scene.race(null)}
  root.hidden=true;root.innerHTML='';wasLive=false;sprint=null;booths=[];field=null;matchField=null;roster=[];lastTurn=''
 }
 // Curved island skyline behind the runners. The foreground, jumping window
 // and checkpoint positions use the same horizontal scale as the 3D stage.
 function course(build){
  const hills='<svg aria-hidden="true" class="coast" viewBox="0 0 400 200" preserveAspectRatio="none">'+
   '<path fill="#81e0d4" d="M0 157Q40 62 86 129T176 136Q215 21 275 117T400 119V200H0Z"/>'+
   '<path fill="#39bbbd" d="M0 171Q62 147 106 163C153 177 147 121 173 119S222 155 252 144Q306 72 370 138L400 111V200H0Z"/>'+
   '<path fill="#6cdf87" d="M0 165Q30 113 76 163T185 173T295 163Q361 109 400 142V200H0Z"/>'+
   '<path fill="#239aac" d="M0 176Q50 151 116 180T255 177Q350 137 400 168V200H0Z"/></svg>';
  const detail=build?'<div class="surf"></div><div class="finishFlag"></div>':
   '<div class="jumpZone"></div><div class="pennants"></div>';
  return '<div class="course">'+hills+detail+'<i id="pace"></i><b id="hop"></b><span id="cone">'+(web?'':'🚧')+'</span></div>'
 }
 const shapes=['●','▲','★'],labels=['Circle','Triangle','Star'];
 // Flat fallback for displays without WebGL. The mallet reacts to each tap.
 const hammerArt='<svg id="mallet" viewBox="0 0 108 100" aria-hidden="true">'+
  '<path d="M9 80L60 23L74 37L24 94Q7 100 9 80Z" fill="#ffad4e" stroke="#522361" stroke-width="5"/>'+
  '<path d="M15 81L57 35" fill="none" stroke="#ffedac" stroke-width="5" stroke-linecap="round"/>'+
  '<g transform="translate(65 35) rotate(38)"><rect x="-25" y="-19" width="50" height="38" rx="6" fill="#fb4658" stroke="#522361" stroke-width="5"/>'+
  '<rect x="-18" y="-14" width="34" height="9" rx="5" fill="#ffb3a7"/>'+
  '<path d="M-18 12H18" stroke="#ba2266" stroke-width="6" stroke-linecap="round"/>'+
  html(2,i=>'<rect x="'+(i?15:-34)+'" y="-24" width="19" height="48" rx="7" fill="#ffda33" stroke="#522361" stroke-width="4"/>')+
  '<path d="M-25 -16V2M24 -16V2" stroke="#fffbbb" stroke-width="6" stroke-linecap="round"/></g>'+
  '<path d="M53 33Q59 39 66 32M54 24V26M68 24V26" fill="none" stroke="#381149" stroke-width="4" stroke-linecap="round"/></svg>';
 let buildStep=0,drumAt=0;
 // A shared downbeat and three closing beats let the crew hear the
 // finish while tapping. Never schedule a sound beyond this race.
 function bridgeBeat(amount,ms,active){
  const next=amount>=.9375?4:amount>=.875?3:amount>=.8?2:amount>=.5?1:0;
  root.classList.toggle('finalDrive',active&&next>=2);
  if(active&&next>buildStep){
   drumAt=ms;
   chime(next===1?[130,195,261,523]:[131,261,392+next*82],.053);
   buildStep=next
  }
  return active&&buildStep===1&&ms-drumAt<770
 }
 let strikeSound=0;
 function landing(q,k,ms){
  const last=q.hammerDeck?.[k]?.at(-1);
  return !!last&&ms>=last[2]&&ms-last[2]<950
 }
 function activeHammer(q,ms){return ms<q.end?q.hammer:0}
 function swing(q,ms,active,p){
  const delta=ms-q.hammer,windup=active&&delta>=-C.taps.hammerWindup&&delta<0;
  const now=active&&delta>=0&&delta<C.taps.hammerMs;
  root.classList.toggle('raising',windup);
  const missed=!!p&&!p.slamAt&&p.at>q.hammer-450&&(windup||now);
  const pause=!!p&&!p.slamAt&&now&&ms-p.at<500;
  root.classList.toggle('strikeNow',now&&!p?.slamAt&&!missed&&!pause);
  root.classList.toggle('strikeMissed',missed);
  if(windup)root.style.setProperty('--lift',Math.round(100*(1+delta/C.taps.hammerWindup))+'%');
  if(now&&strikeSound!==q.hammer){
   strikeSound=q.hammer;
   chime([523,784,1046],.065)
  }
  if(!active)return '';
  if(missed)return 'Too soon! Keep building!';
  if(windup||pause)return 'Pause · Tap on gold!';
  if(p?.slamAt&&ms-p.slamAt<1050)return p.slamBonus?'+'+p.slamBonus+' planks!':'Strike!';
  if(now)return 'Strike now!';
  return ''
 }
 function bridgeCall(q){
  if(!q.finish)return 'Finish!';
  const winner=q.finish.winner;
  return winner<0?q.finish.photoFinish?'Photo finish · Tie!':'Tie!':bands[winner]+' wins!'
 }
 // Oversized, distinct silhouettes double as the actual touch zones.
 const lootArt={
  g:'<path d="M49 82L12 67V31L49 16L87 31V67Z" fill="#ffb927"/><path d="M49 45V82L87 67V31Z" fill="#ea7a15"/><path d="M49 45L12 31L49 16L87 31Z" fill="#ffed78"/><path d="M27 23L64 38V76L74 72V35L37 20Z" fill="#ff6551" stroke="none"/><path d="M31 44L36 54L47 55L39 62L41 73L31 67L22 72L24 61L17 52L27 53Z" fill="#fffcd1"/><path d="M75 3L78 11L86 14L78 17L75 26L72 17L64 14L72 11Z" fill="#fff" stroke="none"/>',
  p:'<path d="M49 82L12 67V31L49 16L87 31V67Z" fill="#db8a47"/><path d="M49 45V82L87 67V31Z" fill="#a35239"/><path d="M49 45L12 31L49 16L87 31Z" fill="#ffd49a"/><path d="M26 25L64 40V74L74 70V36L37 20Z" fill="#ffe2ae" stroke="none"/><path d="M18 41L42 50V66L18 57Z" fill="#fff7dc" stroke="none"/><path d="M23 48L33 52M23 52L38 58" stroke-width="2"/>',
  b:'<path d="M44 34Q39 1 72 16" fill="none" stroke="#fae1a0" stroke-width="6"/><path d="M76 2L79 11L91 6L86 17L97 25L84 25L81 36L74 25L61 31L67 20L58 12L71 13Z" fill="#fff768" stroke="#ff803e"/><rect x="33" y="21" width="25" height="15" rx="4" fill="#736482"/><circle cx="45" cy="54" r="29" fill="#291e45"/><path d="M26 43Q32 33 44 33" fill="none" stroke="#857595" stroke-linecap="round" stroke-width="5"/><path d="M29 47L42 54M61 47L49 54" stroke="#ff533a" stroke-width="5"/><path d="M32 64L39 59L44 64L51 59L57 63" fill="none" stroke="white"/>',
  r:'<path d="M37 30L25 11L43 15L51 5L60 15L79 11L66 30C103 63 86 83 51 83C13 83 0 61 37 30Z" fill="#bb6bff"/><path d="M22 64Q55 88 84 52Q87 79 50 80Q27 79 22 64Z" stroke="none" fill="#763ed3"/><rect x="31" y="24" width="40" height="8" rx="4" fill="#ffe356"/><path d="M20 45Q51 38 82 45L76 61L56 63L51 56L46 63L24 61Z" fill="#30174d"/><circle cx="36" cy="51" r="5" fill="white" stroke="none"/><circle cx="62" cy="51" r="5" fill="white" stroke="none"/><path d="M46 66Q56 73 60 65" fill="none"/>'
 };
 const parcelIcon=kind=>'<svg viewBox="0 0 100 92" aria-hidden="true" stroke="#451d50" stroke-width="3" stroke-linejoin="round"><ellipse cx="50" cy="81" rx="35" ry="7" fill="#210f4d55" stroke="none"/>'+lootArt[kind]+'</svg>';
 function parcelFrame(s,q,p,ms){
  const tv=s.me<0,ready=ms<q.open,over=ms>=q.end,age=ms-p.at;
  const blast=p.miss>=0&&ms<p.lock,hit=p.at&&age<135,swap=blast||hit;
  const tray=q.cargo[Math.max(0,p.tray-Number(!!swap))],raid=tray.includes('r');
  const name=i=>s.people[i]?.name.slice(0,12);
  const express=!!q.express&&(swap?p.express:p.goldChain===3);
  const labels={p:express?'Rush +4':'+1',g:'+2',b:'Bomb',r:q.crews?'Steal':'+3'};
  cells.forEach((el,i)=>{
   const kind=tray[i],selected=swap&&i===p.last;
   const state=kind+(kind==='p'&&express?' express':'')+(selected?' chosen':'')+(selected&&blast?' burst':'');
   // A predicted raid may be confirmed as +2 while the original bag
   // remains on screen. Redraw only the selected receipt if it changes.
   const receipt=selected?(blast?'BOOM!':'+'+p.gain):'';
   if(el.className!==state||el.receipt!==receipt){
    el.className=state;el.receipt=receipt;
    el.innerHTML=parcelIcon(kind)+'<b>'+labels[kind]+'</b>'+(selected?'<em>'+receipt+'</em>':'');
    el.setAttribute('aria-label',({g:'Gold parcel, 2 points',p:'Parcel, 1 point',r:q.crews?'Steal from a rival':'Loot bag, 3 points',b:'Bomb, avoid'})[kind])
   }
   const disabled=!!(ready||over||tv||ms<p.lock);
   if(el.disabled!==disabled)el.disabled=disabled
  });
  board.classList.toggle('blown',blast);
  const loss=p.robbed&&ms-p.robbed<900;
  write('raceCall',ready?'Get ready!':over?'Time’s up!':blast?'Boom! Stunned!':
   p.stole>=0&&age<650?'Stole from '+name(p.stole)+'!':
   q.express&&p.goldChain===3?'Grab a mint box! +4':p.express&&age<520?'Rush delivery! +4':
   raid&&q.crews?'Steal or take gold!':'Snatch the loot!');
  write('raceLine',loss?name(p.by)+' stole 1 from you!':blast&&p.gain<0?'Lost a parcel! −1':
   p.stole>=0&&age<650?'Bag +1 · Stolen parcel +1':q.crews?'Purple bags steal from rivals':'Gold +2 · Purple bag +3');
  write('raceFoot',tv?'Play on your phone':!q.express||!p.goldChain?'Tap parcels fast · Avoid red bombs':
   p.goldChain===3?'Rush ready · A bag resets it':'Gold '+p.goldChain+'/3 · Unlock a +4 box');
  write('raceScore',tv?'Leader':personal(s,p));
  if(!tv&&sounds!==p.at&&p.at&&age<320)chime(blast?[180,99,58]:p.loot==='raid'?[587,880,1174]:p.loot==='gold'?[660,988]:[494],.04);
  sounds=p.at
 }
 function arcadePanel(g,button,q){
  if(q.cargo)return html(4,i=>button(i,'','Parcel'));
  if(g===11)return '<div id="parcel"><i></i><b></b></div>'+html(3,i=>button(i,shapes[i],labels[i]));
  if(g===14)return html(9,i=>button(i,'','Gate '+(i+1)));
  if(g===21)return html(9,i=>button(i,web?'':'🐧','Penguin '+(i+1)));
  if(g===15)return course(true)+button(0,'<span id="buildLabel">Build!</span><b id="woodCount"></b>','Build');
  return course(false)+button(0,'Jump!','Jump')
 }
 // The first slot is always this player on a phone, or the leader on TV.
 function performers(s,p,rank,ms){
  return {seat:s.people[p.i??s.me].char,last:p.last,pos:p.pos,miss:p.miss,
   friends:rank.filter(a=>a.i!==(p.i??s.me)).slice(0,2).map(a=>({
    seat:s.people[a.i].char,age:ms-a.at,miss:a.miss,done:a.done
   }))}
 }
 // Keep the phone focused on one playfield. Show the personal place
 // beside the local score even outside the three public leader slots.
 function personal(s,p){
  const place=s.people.reduce((n,v,i)=>n+Number(!v.left&&i!==s.me&&s.start[i].score>p.score),1);
  const own=s.me>=0&&!s.screenOn&&s.people.some((v,i)=>i!==s.me&&!v.bot&&!v.left);
  return (own?'#'+place+' · ':'')+PartyStandings.points(p.score)
 }
 function arcadeFrame(s,q,p,ms,rank,match){
  if(q.cargo)return parcelFrame(s,q,p,ms);
  const tv=s.me<0,g=q.arcade,ready=ms<q.open,over=ms>=q.end,age=ms-p.at,locked=ms<p.lock;
  const key=ready||over?-1:C.taps.expected(q,p),cleared=p.miss<0,flash=age<210;
  const count=g===14?p.pos%9+1:0;
  let call='',line='',foot='',phase=0,go=false,hint=-1,clearedGates=0,trip=false;
  if(g===15){
   const btn=cells[1],k=q.crews?.[s.me];
   const amount=q.crews?match.values[k]:p.pos;
   const size=q.crews?match.size[k]:1;
   phase=Math.min(1,amount/q.target);
   const across=phase>=1,left=q.target*size-Math.round(amount*size);
   if(q.crews){
    const tag=$('paceBoat'),other=1-k;
    tag.style.setProperty('--rival',(16+68*match.values[other]/q.target)+'%');
    const label=bands[other]+' '+Math.floor(100*match.values[other]/q.target)+'%';
    if(tag.firstChild.textContent!==label)tag.firstChild.textContent=label
   }
   $('pace').style.width=100*phase+'%';
   $('pace').classList.toggle('bonusWood',landing(q,k,ms));
   $('hop').style.left=(8+84*phase)+'%';
   $('hop').style.bottom='30%';
   const active=!ready&&!over&&!across;
   if(btn.disabled!==(!active||tv))btn.disabled=!active||tv;
   const halfway=bridgeBeat(phase,ms,active);
   const strike=swing(q,ms,active,p);
   write('buildLabel',across?'Across!':over?'Finish!':ready?'Ready':
    strike&&!p.slamAt&&!root.classList.contains('strikeMissed')?(ms<q.hammer||ms-p.at<500?'Pause':'Strike!'):phase>=.8?'Sprint!':'Build!');
   write('woodCount',String(p.pos));
   root.classList.toggle('hammering',!!p.pos&&age<90);
   call=q.crews&&over?bridgeCall(q):across?'Across!':over?'Time’s up!':strike?strike:left<=10?left+' left!':ms<q.hammer?'Get ready to pause!':halfway?'Halfway! Keep tapping!':phase>=.8?'Final stretch!':'Tap Build fast!';
   line=(q.crews?bands[k]+' · ':'')+Math.round(amount*size)+' / '+q.target*size+' planks';
   foot=across?'Bridge complete!':over?'Finish!':tv?'Play on your phone':strike&&!p.slamAt&&!root.classList.contains('strikeMissed')?(size===1?'Time it for +9 planks':'Strike together for +9 each'):'Every tap adds one plank';
   if(landing(q,k,ms)&&ms>=q.hammer+C.taps.hammerMs&&active){
    const gain=s.start.reduce((v,r,i)=>v+(!s.people[i].left&&q.crews[i]===k?r.slamBonus||0:0),0);
    foot=bands[k]+' strike · +'+gain+' planks!'
   }
   if(!tv&&active&&lastCue!=='go'){lastCue='go';chime([494,740],.033)}
  }
  if(g===11){
   const parcel=$('parcel');
   parcel.className=key<0?'sealed':'stamp'+key;
   const stamp=key<0?'?':shapes[key];
   if(parcel.lastChild.textContent!==stamp)parcel.lastChild.textContent=stamp;
   call='Tap the matching bin';line=key<0?'Watch the stamp':labels[key]+' parcel';foot='One point per match';
   if(q.crews){
    const k=q.crews[s.me];
    const gold=q.rush[k]>ms&&p.miss<0,progress=q.charge[k]+' / '+(4*match.size[k]);
    board.classList.toggle('bonusParcel',gold);
    board.classList.toggle('doubleHit',!!p.double);
    $('chargeBox').style.setProperty('--charge',Math.min(100,100*(gold?(q.rush[k]-ms)/3000:q.charge[k]/(4*match.size[k])))+'%');
    foot=gold?'Golden parcel ×2 · '+Math.ceil((q.rush[k]-ms)/1000)+'s':
     p.miss>=0?'Retry for +1':progress+' · First tries charge ×2';
    if(gold)call='Double points!'
   }
  }
  if(g===14){
   const row=Math.floor(p.pos/9)*9;
   for(const [i,button] of cells.entries()){
     // Gate locations reshuffle only after a complete board.
    const value=q.deck.indexOf(i,row)-row+1;
    const face=ready?'?':String(value);
    if(button.textContent!==face){button.textContent=face;button.setAttribute('aria-label',ready?'Gate':'Gate '+value)}
    button.classList.toggle('checked',value<count);
    if(value<count)clearedGates|=1<<i;
    if(!ready&&!over&&value===count&&(p.pos===0||p.miss>=0||ms-Math.max(q.open,p.at)>1500))hint=i;
    button.classList.toggle('nudge',hint===i)
   }
   board.classList.toggle('boardClear',p.pos>0&&count===1&&cleared&&age<540);
   call='Tap '+count;line='Board '+(row/9+1)+' · Go from 1 to 9';foot='Clear all nine to shuffle'
  }
  if(g===21){
   call='Tap the dancing penguin!';line='One point per dancer';foot='Watch for the next wiggle'
  }
  if(g===26){
   const btn=cells[1],{i,left}=C.taps.hurdle(q,ms),next=i>=0?i:q.target;
   const till=next>0&&ms-q.hurdles[next-1]<385?ms===q.hurdles[next-1]?0:q.hurdles[next-1]-ms:left;
   phase=i<0?(q.hurdles.at(-1)-ms)/1000:till/1000;
   go=!locked&&i>=0&&left<=C.taps.jumpWindow&&i!==p.cleared;
   const missed=next>0&&p.cleared!==next-1&&ms-q.hurdles[next-1]<600;
   if(go&&lastCue!==next){if(!tv)chime([740],.032);lastCue=next}
   board.classList.toggle('jumpCue',go);
   board.classList.toggle('tripped',trip=missed);
   $('pace').style.width=100*next/q.target+'%';
   $('hop').style.left='23%';
   $('cone').style.left=(23+phase*65)+'%';
   $('hop').style.bottom=(!cleared?24:24+34*Math.sin(Math.PI*Math.min(1,age/810)))+'%';
   btn.classList.toggle('jumpNow',go);
   const label=go?'Jump!':locked&&cleared?'+1':missed?'Next cone':'Wait…';
   if(btn.textContent!==label)btn.textContent=label;
   call=go?'Jump now!':locked&&!cleared?'Too early!':locked?'Nice jump!':missed?'Missed! Keep going!':i<0?'Finish!':'Watch the cone';
   line='Cone '+Math.min(q.target,next+1)+' / '+q.target+' · '+p.pos+' cleared';
   foot='Jump when the button turns gold'
  }
  if(!ready&&!over&&!tv&&p.miss>=0&&locked&&g!==26)call=g===14?'Find '+count+'!':'Try again!';
  if(ready)call='Get ready!';
  if(over&&!p.done&&!q.crews&&g!==15)call='Time’s up!';
  if(!tv&&g!==26&&g!==15&&!ready&&!over&&lastCue!=='go'){chime([494,740],.033);lastCue='go'}
  write('raceCall',call);write('raceLine',line);
  write('raceScore',tv?'Leader':personal(s,p));
  write('raceFoot',tv?'Leader’s board · Play on your phone':q.interval&&!ready&&!over&&(g!==26||p.pos>0)?prizeLine(s,p,ms):foot);
  if([11,14,21].includes(g))cells.forEach((el,i)=>{
   const choice=g===11?i-1:i;
   el.classList.toggle('bad',choice===p.miss&&locked);
   el.classList.toggle('hit',choice===p.last&&flash&&cleared);
   el.classList.toggle('wiggle',g===21&&i===key);
   // Keep the dancer identifiable even if reduced motion or a dropped frame hides a wiggle.
   if(g===11&&i>0){
    if(choice===key&&(p.miss>=0||ms-Math.max(q.open,p.at)>1050))hint=choice;
    el.classList.toggle('assist',choice===hint)
   }
   if(g===21)el.classList.toggle('encore',i===key&&(p.miss>=0||ms-Math.max(q.open,p.at)>1550))
  });
  if(web)scene.race({game:g,t:ms*.001,build:g===15?{target:q.target,round:q.open,team:q.crews?.[s.me],bursts:q.hammerDeck,hammer:activeHammer(q,ms)}:null,age:g===26&&!cleared?1000:age,phase,go,hint,clearedGates,trip,golden:g===11&&!!q.crews&&p.miss<0&&q.rush[q.crews[s.me]]>ms,...performers(s,p,rank,ms),active:ready||over?-1:key,done:p.done||g===15&&phase>=1});
  if(!tv&&sounds!==p.at&&age<300)chime(!cleared?[190,90]:p.done?[587,740,988]:[450+p.pos%7*47,720],g===15&&!p.done?.014:.035);
  sounds=p.at
 }
 function mount(s){
  field=null;booths=[];matchField=null;roster=[];popAt=0;buildStep=0;drumAt=0;
  const g=s.game,q=s.quick,n=q.path.length,tv=s.me<0;
  const button=(i,text,label)=>'<button type="button" data-tap="'+i+'" aria-label="'+label+'">'+text+'</button>';
  // Match the taper of the rendered bridge, including its touch area.
  function pane(i){
   const lane=i%3,row=Math.floor(i/3);
   const width=web?.947*(1-.28*(row+1)/n)/3:1/3;
   const style=web?'1/-1;justify-self:start;margin-left:'+(50+100*width*(lane-1.45))+'%;width:'+(90*width)+'%':lane+1;
   return '<div class="pane" data-lane="'+lane+'" style="grid-row:'+(n-row+Number(web))+';grid-column:'+style+'"></div>'
  }
  const panel=q.arcade?arcadePanel(g,button,q):g===29?html(n*3,pane)+'<div class="runner"></div>':
   q.rhythm?html(4,i=>button(i,'<b aria-hidden="true">'+drumsigns[i]+'</b>',['Orange','Pink','Blue','Green'][i]+' drum')):
   html(g===27?9:4,i=>button(i,g===28?'<b>'+(i+1)+'</b><span>♪</span>':'<span></span>',g===28?'Drum '+(i+1):'Hole '+(i+1)));
  root.hidden=false;root.className='tap'+g+(q.crews?' crewPlay':'')+(tv?' tapTV':'')+(web?' web':' flat');
  root.innerHTML='<div class="raceHeader"><div class="raceTop"><strong>'+C.teams.title(g,s.sidesBySeat?2:1)+'</strong><span id="raceScore"></span><b id="raceTime" role="timer"></b></div></div>'+
    '<div id="raceCall"></div><div id="raceLine"></div>'+
    '<div class="raceArea">'+(!web&&![15,26,29].includes(g)?'<div id="tapActor"></div>':'')+'<div id="raceBoard" style="--rows:'+(n+1+Number(g===29&&web))+'">'+panel+'</div><div id="raceRanks" hidden></div></div>'+
    '<div id="raceFoot">'+(g===29&&!tv?html(3,i=>button(i,lanes[i],lanes[i])):'')+'</div>';
  if(g===29&&!tv){
   $('raceLine').insertAdjacentHTML('afterend','<button id="takeLight" data-tap="4" type="button" hidden>Light this step</button>');
   $('raceFoot').insertAdjacentHTML('beforeend','<button id="sendLight" data-tap="3" type="button" hidden>Send a light</button>')
  }
  if(q.bands||q.crews){
   root.classList.add('bands');
   $('raceLine').insertAdjacentHTML('afterend','<div id="bandMeter"><span id="band0"></span><i></i><span id="band1"></span></div>')
  }
  board=$('raceBoard');cells=[...board.children];
  if(q.cargo)root.classList.add('parcelHunt');
  if(g===11&&!q.cargo&&q.crews&&!tv)board.insertAdjacentHTML('beforeend','<div id="chargeBox" aria-hidden="true"></div>');
  if(g===15){
   if(!web)cells[0].insertAdjacentHTML('beforeend',hammerArt);
   if(q.crews&&!tv)cells[0].insertAdjacentHTML('beforeend','<div id="paceBoat"><span></span></div>')
  }
  if(g===26)board.style.setProperty('--cueWidth',C.taps.jumpWindow*.065+'%');
  if(q.rhythm){
   root.classList.add('liveBeat');
   // A separate crowd for each team. Jump in response to real hits only.
   board.closest('.raceArea').insertAdjacentHTML('beforeend','<div class="beatFans" aria-hidden="true">'+
    html(2,k=>'<div id="fans'+k+'">'+html(10,i=>'<i style="--sweep:'+i*56+'ms;--wave:'+((i*7)%5)*21+'ms"></i>')+'</div>')+'</div>');
   if(!tv||!q.bands){
    board.insertAdjacentHTML('beforeend',html(n,i=>'<i id="fallBeat'+i+'" class="fallBeat pad'+q.path[i]+(i===n-1?' doubleBeat':'')+'" aria-hidden="true" style="left:'+(12.5+q.path[i]*25)+'%">'+(i===n-1?'★':'♪')+'</i>'));
    $('raceFoot').innerHTML='<div id="beatSteps" aria-hidden="true">'+html(n,()=>'<i></i>')+'</div><span></span>'
   }
  }else if(!tv&&g===28){
   // Count the beats without giving away the drum order.
   $('raceFoot').innerHTML='<div id="beatSteps" aria-hidden="true">'+html(n,()=>'<i></i>')+'</div><span></span>'
  }
  if(web&&!q.cargo&&[11,14,21,27,28].includes(g)){
   const set=document.createElement('div');set.id='raceSet';
   board.before(set);set.append(board,canvas)
  }else if(web&&!q.cargo)board.append(canvas);
  lastTurn=s.turn;lastCue=sounds=seen='';wasLive=true
 }
 function write(id,str){const el=$(id);if(el.textContent!==str)el.textContent=str}
 // Each booth stays in join order. The scoreboard uses the authoritative score,
 // while short bursts of taps play out locally between room updates.
 let booths=[],field,layout='',popAt=0;
 function openGallery(s){
  lastTurn=s.turn;wasLive=true;layout='';popAt=0;
  root.hidden=false;root.className='tapTV moleTV '+(web?'web':'flat');
  root.innerHTML='<div class="raceHeader"><div class="whackTitle"><strong>Mole Mayhem</strong><b id="raceTime" role="timer"></b><span id="raceCall"></span></div></div>'+
   '<div id="fairground"></div>';
  field=$('fairground');
  // Use the same cached roster as the lobby. Keep the celebration inside
  // each player's booth so 12 simultaneous hits leave the holes visible.
  let sheet;
  try{sheet=scene.headshots?.()}catch{}
  if(sheet)field.style.setProperty('--moleFaces','url('+sheet+')');
  booths=s.people.map((person,i)=>({i,seat:person.char,seq:0,queue:[],until:0,age:1,score:-1})).filter(b=>!s.people[b.i].left);
  field.innerHTML=booths.map(b=>'<div class="booth">'+(web?'':'<div class="fan">'+animals[b.seat]+'<i>🔨</i><small>🐹</small></div>')+
   '<div class="goldBadge" aria-hidden="true"><span style="background-position:'+b.seat%5*25+'% '+Math.floor(b.seat/5)*100/3+'%">'+(sheet?'':animals[b.seat])+'</span>+3</div>'+
   '<div class="placard"><span>'+esc(s.people[b.i].name)+'</span><b>0</b></div><em></em></div>').join('');
  booths.forEach((b,j)=>{
   b.el=field.children[j];
   if(!web)b.mole=b.el.querySelector('.fan small')
  });
  if(web)field.append(canvas)
 }
 function arrange(w,h){
  const n=booths.length;
  let cols=1,unit=0;
  for(let i=1;i<=n;i++){
   const size=Math.min(w/i/5.42,h/Math.ceil(n/i)/5.02);
   if(size>unit){cols=i;unit=size}
  }
  const rows=Math.ceil(n/cols),width=Math.min(w/cols,6.25*unit),height=Math.min(h/rows,5.48*unit);
  for(const [j,b] of booths.entries()){
   const row=Math.floor(j/cols),count=Math.min(cols,n-row*cols);
   b.x=w/2+width*((j%cols)-(count-1)/2);b.y=h/2+height*((rows-1)/2-row);
   b.unit=unit;
   Object.assign(b.el.style,{left:b.x+'px',top:h-b.y+'px',fontSize:unit+'px'})
  }
 }
 let lastGold='';
 function goldState(s,ms){
  const q=s.quick;
  const g=C.taps.goldRush(q,ms),tv=s.me<0;
  const win=q.gold?.find(a=>a.winners.some(w=>(tv||w.i===s.me)&&ms-w.at<920));
  const claimed=g?.winners.some(w=>w.i===s.me);
  const soon=q.gold?.find(a=>a.open>ms&&a.open-ms<=900);
  const cue=soon?'ready'+soon.open:win?'won'+win.open:'';
  if(cue&&cue!==lastGold)chime(soon?[392,588]:[660,880,1320],.03);
  lastGold=cue;
  const warn=soon?(soon.open===q.chase?'Chase in ':'Gold in ')+(Math.ceil((soon.open-ms)/100)*.1).toFixed(1)+'s':'';
  const final=q.gold?.at(-1),fast=final?.fast;
  const shout=!fast?'':fast.includes(s.me)?'★ Fastest! +2':
   fast.length===1?s.people[fast[0]].name.slice(0,10)+' fastest! +2':fast.length+' tied! +2';
  return {win,warn,shout,wind:soon?1-(soon.open-ms)/900:0,live:!!g&&!claimed,label:!win?'':tv?win.winners.length+' got gold!':'You got gold! +3'}
 }
 function gallery(s,ms){
  if(lastTurn!==s.turn||!field)openGallery(s);
  const w=field.clientWidth,h=field.clientHeight,q=s.quick,ready=ms<q.open,over=ms>=q.end;
  if(!w||!h)return;
  if(layout!==w+'x'+h){layout=w+'x'+h;arrange(w,h)}
  const gold=goldState(s,ms);
  root.classList.toggle('goldRush',gold.live);
  let best=0,hits=0;
  for(const b of booths)if(!s.people[b.i].left)best=Math.max(best,s.start[b.i].score);
  for(const b of booths){
   const p=s.start[b.i],el=b.el;
   b.left=!!s.people[b.i].left;
   tapPulse(s,ms,b.i,el);
   el.classList.toggle('goldHit',!b.left&&!!gold.win?.winners.some(a=>a.i===b.i&&ms-a.at<920));
   el.classList.toggle('away',b.left);
   el.classList.toggle('first',!b.left&&best>0&&p.score===best);
   if(b.score!==p.score||b.left){
    b.score=p.score;el.querySelector('b').textContent=b.left?'Out':p.score
   }
   // Keep the tail only after a long interruption. Never replay a stale batch.
   if(p.seq>b.seq){
    for(const [seq,at,key,pos,hit] of q.whacks?.[b.i]||[]){
     if(seq>b.seq&&ms-at<800)b.queue.push({at,key,pos,hit})
    }
    b.seq=p.seq
   }
   if(b.left)b.queue.length=0;
   while(b.queue.length&&ms-b.queue[0].at>=800)b.queue.shift();
   if(b.queue.length&&ms>=b.until){
    const a=b.queue.shift();
    b.start=ms;b.duration=Math.max(65,Math.round(228/(1+b.queue.length)));
    b.until=ms+b.duration;b.key=a.key;b.hit=a.hit;b.pos=a.pos;
    // The badge shows the +3 gold bonus separately from the regular hit.
    el.querySelector('em').textContent=a.hit?'+1':'×';
    if(a.hit)hits++
   }
   b.age=b.until>ms?(ms-b.start)/b.duration:1;
   const swing=b.age<1;
   // Replay the actual hole struck, even if the mole hopped in transit.
   const target=swing?{pos:b.pos,caught:p.caught}:p;
   const contact=swing&&b.hit&&b.age<.38;
   b.active=ready||b.left||over&&!swing?-1:contact?b.key:C.taps.moleHole(q,target,ms);
   b.ahead=ms>=q.end-5000&&b.active>=0&&!over?C.taps.moleHole(q,target,ms,contact?0:1):-1;
   if(b.mole&&b.shown!==b.active){
    b.shown=b.active;
    b.mole.style.visibility=b.active<0?'hidden':'visible';
    b.mole.style.transform='translate('+(b.active%3-1)*1.15+'em,'+(Math.floor(b.active/3)-1)*.24+'em)'
   }
   el.classList.toggle('swing',swing);
   el.classList.toggle('miss',swing&&!b.hit);
   el.classList.toggle('impact',swing&&b.age>=.22)
  }
  if(hits&&ms-popAt>85){chime([430+best%6*61],.026);popAt=ms}
  const tied=booths.filter(b=>!b.left&&b.score===best);
  const lead=tied.length===1?s.people[tied[0].i].name.slice(0,10)+' leads with '+best:tied.length+' tied at '+best+'!';
  const rush=gold.live?(ms>=q.chase?'Gold +3 · Fastest +2!':gold.win?gold.label:'Gold! Everyone can get +3'):'';
  write('raceCall',ready?'Get ready!':over?'Time’s up!':gold.warn||gold.shout||rush||(!over&&q.end-ms<=5000?'Final rush! Follow the tunnel!':gold.win?gold.label:best>=5&&booths.length>1?lead:'Tap the mole on your phone'));
  root.classList.toggle('lastSeconds',q.end-ms<=5000);
  if(web)scene.race({game:27,t:ms*.001,booths,over,gold:!!gold.live,wind:gold.wind})
 }
 const bands=['Berry','Blue'];
 function drumVerdict(match){
  if(!match.active)return 'Round over';
  if(match.finish)return match.winner<0?'Both perfect! +1 each':bands[match.winner]+' wins on speed!';
  return match.winner<0?'Even match!':bands[match.winner]+' wins!'
 }
 function crewLine(s,p,ms){
  const q=s.quick;
  const match=C.teams.totals(s.game,q.crews,s.people,s.start.map((v,i)=>i===s.me?p:v));
  if(q.target)match.values=q.finish?.values||match.values.map((v,k)=>q.crossings?.[k]!=null?q.target:Math.min(q.target,v));
  const value=k=>q.target?Math.min(100,Math.floor(match.values[k]*100/q.target))+'%':
   Number(match.values[k].toFixed(1))+(q.rush?.[k]>ms?' ×2':'');
  const [a,b]=match.values;
  $('bandMeter').style.setProperty('--share',100*(a+1)/(a+b+2)+'%');
  for(let k=0;k<2;k++){
   write('band'+k,(q.crews[s.me]===k?'You · ':'')+bands[k]+' '+value(k));
   if(q.rush)$('band'+k).classList.toggle('doubled',q.rush[k]>ms)
  }
  return match
 }
 function battleLine(s,me){
  const q=s.quick;
  const match=q.result||C.taps.battle(q,s.start.map((p,i)=>i===s.me?me:p),s.people);
  const timed=q.result?.finish;
  const margin=timed?(timed[1]-timed[0])/1000:match.values[0]-match.values[1],pct=50+45*margin/(Math.abs(margin)+2);
  const strip=$('bandMeter');
  strip.style.setProperty('--share',pct+'%');
  const power=k=>timed?(timed[k]/1000).toFixed(2)+'s':Number(match.values[k].toFixed(1));
  for(let k=0;k<2;k++)write('band'+k,(s.me>=0&&q.bands[s.me]===k?'You · ':'')+bands[k]+' '+power(k));
  return match
 }
 function liveBeat(s,p,ms,rank,match){
  const q=s.quick,tv=s.me<0,n=q.path.length,k=C.beats.slot(q,ms),age=ms-p.at;
  const finished=q.finished||ms>=q.end,ready=ms<q.open;
  const playable=!finished&&k>=0&&k<n&&ms<=C.beats.time(q,k)+q.window&&(p.note??-1)<k;
  const lit=playable?q.path[k]:-1;
  // A full crew landing a beat together sends the front row into the air.
  for(let side=0;side<2;side++){
   const crew=q.bands?rank.filter(r=>q.bands[r.i]===side):rank;
   const cheers=crew.filter(r=>r.gain&&ms-r.at<285).length;
   const fans=$('fans'+side);
   const finale=finished&&crew.length>0&&crew.every(r=>r.note===n-1&&r.gain>0);
   fans.classList.toggle('stadiumWave',finale);
   fans.classList.toggle('jump',cheers>0);
   fans.classList.toggle('roar',cheers>0&&cheers===crew.length||finished&&match?.winner===side)
  }
  if(tv&&q.bands)return showCrews(s,ms,match);
  const star=k===n-1&&playable,hit=age<240&&p.gain;
  const feedback=hit?(p.cleanHit?'Perfect! +':p.at<C.beats.time(q,p.note)?'Early +':'Late +')+p.gain:age<240&&p.miss>=0?'Next beat!':'';
  const win=q.result?drumVerdict(q.result):p.pos+' of '+n+' hits!';
  write('raceCall',finished?win:feedback||(star?'Star! Double points!':ready&&q.level>1?'Faster!':'Tap the glowing drum!'));
  write('raceLine','Verse '+q.level+'/5  ·  '+(q.bands?'Berry '+q.wins[0]+' – '+q.wins[1]+' Blue':Math.round(60000/q.beat)+' BPM'));
  write('raceScore',personal(s,p));
  const footer=$('raceFoot').lastChild;
  const offset=p.note>=0?p.at-C.beats.time(q,p.note):0;
  const tip=hit&&!p.cleanHit?'Tap a little '+(offset<0?'later':'earlier'):'';
  const detail=tip|| (hit&&p.streak>=3?p.streak+' hit streak!':star?'★ Final hit ×2':'Center +2  ·  Edge +1  ·  ★ ×2');
  if(footer.textContent!==detail)footer.textContent=detail;
  const dots=$('beatSteps').children;
  const lead=q.beat*1.58;
  for(let j=0;j<n;j++){
   const remaining=C.beats.time(q,j)-ms,el=$('fallBeat'+j);
   const played=(p.note??-1)>=j;
   const mark=p.hits&(1<<j)?'filled':played||remaining< -q.window?'wrong':k===j?'current':'';
   if(dots[j].className!==mark)dots[j].className=mark;
   el.hidden=played||finished||remaining>lead||remaining< -q.window;
   if(!el.hidden){
    // Pass through the ring instead of freezing over its center during
    // late hits. The actual gold interval is symmetric about the beat.
    const lift=remaining/lead;
    el.style.top=(42-210*lift)+'%';
    el.classList.toggle('land',Math.abs(remaining)<=q.center);
    el.style.opacity=String(Math.min(1,(1-lift)*7,1.6+remaining/q.window))
   }
  }
  cells.forEach((el,i)=>{
   el.classList.toggle('lit',i===lit);
   el.classList.toggle('hit',!!hit&&p.last===i);
   el.classList.toggle('bad',age<200&&p.miss===i)
  });
  board.classList.toggle('cleanHit',p.gain===2);
  board.classList.toggle('starHit',p.gain===4);
  if(!tv&&sounds!==p.at&&p.at&&age<235){
   sounds=p.at;
   chime(p.gain===4?[784,988,1175]:p.gain?[tones[p.last]]:[108],p.gain?.051:.032)
  }
  if(web)scene.race({game:28,t:ms*.001,lit,age,done:finished,show:false,...performers(s,p,rank,ms)});
  else write('tapActor',animals[s.people[p.i??s.me].char])
 }
 function prizeLine(s,p,ms){
  const q=s.quick,n=q.interval,next=Math.floor(p.pos/n),goal=(next+1)*n;
  const prev=q.flags[next-1],flag=q.flags[next];
  const name=i=>s.people[i].name.slice(0,9);
  if(prev&&ms-p.at<530&&p.pos%n===0&&p.miss<0&&prev.winners.some(w=>w.i===s.me))return '★ You took +2!';
  if(p.done||q.target&&p.pos>=q.target)return '★ '+(p.flags||0)+' won · '+(p.flags||0)*2+' bonus pts';
  const lead=s.start.reduce((a,b,i)=>!s.people[i].left&&b.pos>(a===s.me?p.pos:s.start[a].pos)?i:a,s.me);
  return flag?name(flag.winners[0].i)+' took ★ '+goal+' · Catch up!':
   '★ First to '+goal+' gets +2'+(lead===s.me?'':' · '+name(lead)+' '+s.start[lead].pos)
 }
 // TV keeps both crews onscreen with their shared objective in the middle.
 function showCrews(s,ms,match){
  const q=s.quick,g=s.game,drums=!!q.bands,bridge=g===15;
  const ready=ms<q.open,over=q.finished||ms>=q.end;
  if(!matchField){
   // Use native progress bars on displays without a 3D renderer.
   if(bridge&&web&&globalThis.PartyTapArt)root.classList.add('builtBridge');
   root.classList.add('showdown');$('raceRanks').hidden=true;board.hidden=true;
   matchField=document.createElement('div');matchField.id='rivalField';matchField.className='crewStage';
   board.closest('.raceArea').append(matchField);
   roster=s.people.flatMap((p,i)=>p.left?[]:[{i,seat:p.char,team:(q.bands||q.crews)[i]}]);
   const centerpiece=drums?'<div class="riff">'+html(q.path.length,i=>'<i id="note'+i+'">♪</i>')+'</div>':
    bridge?'<div class="stiltRace">'+(web?'':hammerArt)+html(2,k=>'<div><b id="planks'+k+'"></b><strong id="wood'+k+'"></strong></div>')+'</div>':
    q.cargo?'<div class="heistCenter" id="loot"></div>':
    '<div class="mailRun"><b id="loot">×2</b>'+html(2,k=>'<span class="chargeTitle" id="boxTitle'+k+'"></span><div><i id="boxFill'+k+'"></i></div>')+'</div>';
   matchField.innerHTML=roster.map(b=>'<div class="act cast'+b.team+'">'+
    (web?'':'<i>'+animals[b.seat]+'</i>')+'<b>'+esc(s.people[b.i].name.slice(0,10))+'</b><em></em></div>').join('')+centerpiece;
   roster.forEach((b,j)=>{b.el=matchField.children[j];b.bubble=b.el.querySelector('em')});
   if(q.cargo){
    try{const sheet=scene.headshots?.();if(sheet){
     matchField.style.setProperty('--haulFaces','url('+sheet+')');
     matchField.portraits=true
    }}catch{}
   }
   if(web)matchField.append(canvas);
   layout='';popAt=0
  }
  const w=matchField.clientWidth,h=matchField.clientHeight;
  if(!w||!h)return;
  let call='',line='',cue='';
  if(drums&&q.rhythm){
   const k=C.beats.slot(q,ms),n=q.path.length;
   const playable=k>=0&&k<n&&ms<=C.beats.time(q,k)+q.window&&!over;
   // The TV supplies a two-click count-in and one quiet beat per note.
   // Sample the room clock once. A resumed tab cannot replay a backlog.
   const tick=Math.floor((ms-q.first)/q.beat),at=C.beats.time(q,tick);
   if(!over&&tick>=-2&&tick<n&&ms-at<100&&sounds!==at){
    sounds=at;
    chime(tick<0?[196]:[tones[q.path[tick]]/2],tick<0?.034:.021)
   }
   for(let j=0;j<n;j++){
    const sides=[0,1].map(side=>roster.some(a=>a.team===side&&!s.people[a.i].left&&s.start[a.i].hits&(1<<j)));
    const dot=$('note'+j);
    const active=playable&&j===k;
    const css=(sides[0]&&sides[1]?'both':sides[0]?'held0':sides[1]?'held1':'')+(active?' nowBeat pad'+q.path[j]:'');
    const glyph=active?drumsigns[q.path[j]]:j===n-1?'★':'♪';
    if(dot.className!==css)dot.className=css;
    if(dot.textContent!==glyph)dot.textContent=glyph
   }
   line='Verses · Berry '+q.wins[0]+' – '+q.wins[1]+' Blue';
   // Give the whole crew a moment on the shared screen when they all
   // hit the same note. The next double cue always takes priority.
   const unison=[];
   if(!over&&k>=0&&k<n-1){
    // Prefer the newest group hit. Do not credit bands as playing
    // together when one was on the previous beat and one on this one.
    const live=[0,1].map(side=>roster.filter(b=>b.team===side&&!s.people[b.i].left));
    for(let j=k;j>=0&&j>=k-1&&!unison.length&&ms-C.beats.time(q,j)<520;j--){
     for(let side=0;side<2;side++)if(live[side].length>1&&live[side].every(b=>s.start[b.i].hits&(1<<j)))unison.push(bands[side])
    }
   }
   call=q.result?drumVerdict(match):over?'Final beat!':k===n-1?'Double points!':
    unison.length?(unison.length===2?'Both bands':unison[0])+' in sync!':'Hit the beat on your phone!';
   cue=q.result?'result':''
  }else if(drums){
   for(let j=0;j<q.path.length;j++){
    const [berry,blue]=match.progress.map(v=>v>=j+1);
    $('note'+j).className=berry&&blue?'both':berry?'held0':blue?'held1':''
   }
   line='Rounds · Berry '+q.wins[0]+' – '+q.wins[1]+' Blue';
   call=q.result?drumVerdict(match):over?'Time’s up!':'Copy the beat · Speed breaks perfect ties!';
   cue=q.result?'result':match.progress.map(Math.floor).join()
  }else if(bridge){
   for(let k=0;k<2;k++){
    $('planks'+k).style.width=100*match.values[k]/q.target+'%';
    $('planks'+k).classList.toggle('bonusWood',landing(q,k,ms));
    write('wood'+k,bands[k]+' · '+Math.round(match.values[k]*match.size[k])+' / '+q.target*match.size[k])
   }
   line=q.finish?.photoFinish?'Within 125 ms · Both crews tied':'First crew across wins · '+q.target+' planks per player';
   const phase=Math.max(...match.values)/q.target,closing=phase>=.8;
   const halfway=bridgeBeat(phase,ms,!over&&!ready);
   const strike=swing(q,ms,!over&&!ready);
   if(strike)line=Math.max(...match.size)===1?'Time it for +9 planks':'Strike together for +9 planks each';
   if(!over&&ms>=q.hammer+C.taps.hammerMs&&ms<q.hammer+C.taps.hammerMs+1250){
    // Confirm the bonus from accepted server strikes, including the
    // partner's retroactive +3. A missed tap still adds a normal plank.
    const gains=[0,0];
    for(const b of roster)if(!s.people[b.i].left)gains[b.team]+=s.start[b.i].slamBonus||0;
    if(gains[0]||gains[1])line='Hammer bonus · Berry +'+gains[0]+' · Blue +'+gains[1]
   }
   call=over?bridgeCall(q):strike?strike:ms<q.hammer?'Get ready to pause!':halfway?'Halfway! Keep tapping!':closing?'Final stretch! Keep tapping!':'Tap Build as fast as you can!';
   root.classList.toggle('hammering',s.start.some(p=>p.pos&&ms-p.at<80));
   cue=q.finish?'finish':Math.floor(Math.max(...match.values)/10)
  }else if(q.cargo){
   // Keep a steal visible after the thief has moved on to another parcel.
   let latest=0,headline='',kind='g',victim,thief;
   s.start.forEach((v,i)=>{
    if(v.robbed>latest&&ms-v.robbed<1100){
     latest=v.robbed;kind='r';victim=i;thief=v.by;
     headline=s.people[v.by].name.slice(0,10)+' stole from '+s.people[i].name.slice(0,10)+'!'
    }
   });
   if(!headline&&q.express){
    const i=s.start.findIndex((v,i)=>v.express&&!s.people[i].left&&ms-v.at<650);
    if(i>=0){kind='p';headline=s.people[i].name.slice(0,10)+' delivered +4!'}
   }
   if(!headline&&s.start.some(v=>v.miss>=0&&ms-v.at<500))kind='b';
   call=headline||(kind==='b'?'Boom! Parcel down!':'Grab gold! Dodge bombs!');
   line='Purple bags steal from rivals · Best team average wins';
   const loot=$('loot');
   if(loot.className!=='heistCenter '+kind||latest!==lastCue){
    loot.className='heistCenter '+kind;
    if(headline&&kind==='r'){
     const portrait=i=>{
      const seat=s.people[i].char;
      return '<span style="background-position:'+seat%5*25+'% '+Math.floor(seat/5)*100/3+'%">'+(matchField.portraits?'':animals[seat])+'</span>'
     };
     loot.innerHTML='<div class="snatch" aria-hidden="true">'+portrait(victim)+'<b>↓</b>'+parcelIcon(kind)+portrait(thief)+'</div>'
    }else loot.innerHTML=parcelIcon(kind)
   }
   cue=latest
  }else{
   const owners=[];
   for(let k=0;k<2;k++){
    const remaining=q.rush[k]-ms;
    if(remaining>0)owners.push(k);
    const charge=Math.min(100,Math.floor(100*q.charge[k]/Math.max(1,4*match.size[k])));
    write('boxTitle'+k,bands[k]+' '+(remaining>0?'×2 · '+Math.ceil(remaining/1000)+'s':charge+'%'));
    const fill=$('boxFill'+k);
    fill.classList.toggle('doubled',remaining>0);
    fill.style.width=(remaining>0?Math.ceil(remaining/30):charge)+'%'
   }
   $('loot').className=owners.length===1?'grab'+owners[0]:owners.length?'both':'';
   line='Match the shape · First tries fill the ×2 meter';
   call=owners.length===2?'Double points for both!':owners.length?bands[owners[0]]+' has the ×2!':'Match the stamps!';
   cue=owners.join()
  }
  if(cue!==lastCue&&cue&&ms-popAt>220){chime(drums?[392,587,784]:bridge?[320,590]:[523,784],.026);popAt=ms}
  lastCue=cue;
  write('raceCall',ready?'Get ready!':over&&!drums&&!bridge?'Time’s up!':call);
  write('raceLine',line);write('raceScore',drums?'Round '+q.level+'/5':roster.length+' players');write('raceFoot','');
  if(layout!==w+'x'+h){
   layout=w+'x'+h;
   const count=Math.max(...[0,1].map(k=>roster.filter(b=>b.team===k).length));
   const center=bridge?.4:.18;
   const space=(1-center)*w*.5;
   const cols=Math.max(1,Math.min(count,Math.round(Math.sqrt(count*space/h*.95))));
   const rows=Math.ceil(count/cols),pitch=Math.min(space/cols,h/rows),cw=space/cols;
   for(const b of roster){
    const members=roster.filter(p=>p.team===b.team),num=members.indexOf(b),row=Math.floor(num/cols);
    const across=Math.min(cols,members.length-cols*row);
    const rowCount=Math.ceil(members.length/cols);
    const left=b.team?w-space:0;
    b.x=left+space/2+cw*(num%cols-(across-1)/2);
    const y=h/2+(row-(rowCount-1)/2)*pitch;
    b.y=h-y+pitch*.12;b.size=pitch*.72;b.width=b.size*4;
    Object.assign(b.el.style,{left:b.x+'px',top:y+'px',fontSize:pitch+'px'})
   }
  }
  for(const b of roster){
   const p=s.start[b.i];b.away=!!s.people[b.i].left;
   b.age=Math.max(0,ms-p.at);b.good=p.miss<0;b.done=p.done;b.pos=p.pos;b.last=p.last;
   b.el.classList.toggle('away',b.away);
   tapPulse(s,ms,b.i,b.el);
   if(q.cargo){
    b.loot=p.loot;
    b.el.classList.toggle('express',!!p.express&&b.age<520);
    b.el.classList.toggle('blasted',!b.good&&b.age<510);
    b.el.classList.toggle('robbed',!!p.robbed&&ms-p.robbed<590)
   }
   const receipt=q.cargo&&(p.robbed&&ms-p.robbed<590?'−1':b.age<460&&p.at?(b.good?(p.stole>=0?'⚡':'')+'+'+p.gain:'💥'):String(p.score));
   const notice=b.away?'Out':q.cargo?receipt:q.rhythm?b.age<350?(p.gain?'♪ +'+p.gain:'×'):'':bridge?(p.slamBonus&&ms-p.slamAt<1160?'+'+p.slamBonus:String(p.pos)):b.age<470&&!b.good?'×':p.done?'✓':b.age<470?
    p.double?'×2':drums?p.cleanHit?'♪ +2':'♪ +1':'+1':'';
   b.el.classList.toggle('punchy',bridge?p.pos>0&&b.age<115:b.good&&b.age<470&&p.double);
   if(b.bubble.textContent!==notice)b.bubble.textContent=notice
  }
  if(web)scene.race({game:g,t:ms*.001,roster,drums,glass:false,over,cargo:!!q.cargo,
   build:bridge?{target:q.target,values:match.values,round:q.open,bursts:q.hammerDeck,hammer:activeHammer(q,ms)}:null})
 }

 // TV uses progress only during recall. No other player's next answer is shown.
 let matchField,roster=[];
 let glassBell=0,glassShatter=-Infinity;
 const shatter=()=>chime([1661,1175,294,147],.036);
 function glassClock(q,ms,active){
  const left=active&&ms>=q.open&&ms<q.end?Math.ceil((q.end-ms)/1000):0;
  const close=left>0&&left<=3;
  root.classList.toggle('glassRush',close);
  if(close&&glassBell!==left)chime([98,123],.033);
  glassBell=left
 }
 function glassHeadline(s,ms,rank,over){
  const q=s.quick;
  const falling=rank.filter(p=>p.miss>=0&&ms-p.at<C.taps.retryMs);
  const last=rank.filter(p=>!p.done&&p.pos===q.path.length-1);
  root.classList.toggle('shattering',!over&&falling.length>0);
  if(over)return 'Round over!';
  if(falling.length){
   const at=Math.max(...falling.map(p=>p.at));
   // Keep the sound to one crack for a pile-up.
   if(at-glassShatter>360&&ms-at<420){glassShatter=at;shatter()}
   return falling.length>1?falling.length+' fell through!':s.people[falling[0].i].name+' fell through!'
  }
  if(last.length)return last.length>1?'Neck and neck!':s.people[last[0].i].name+' has one jump left!';
  return q.end-ms<=3000?'Hurry across!':'Race across the glass!'
 }
 function stadium(s,ms,rank){
  const q=s.quick,g=s.game,glass=q.glass,over=q.finished||ms>=q.end;
  if(!matchField){
   root.classList.add('showdown');
   root.classList.toggle('finishLine',!!(q.path.length||q.target));
   $('raceRanks').hidden=true;board.hidden=true;
   const area=board.closest('.raceArea');
   matchField=document.createElement('div');matchField.id='rivalField';
   area.append(matchField);
   if(glass)matchField.style.setProperty('--steps',q.path.length);
   roster=s.people.flatMap((actor,i)=>actor.left?[]:[{i,seat:actor.char,team:'Race'}]);
   matchField.innerHTML=roster.map(b=>'<div class="competitor side'+b.team+'"><div class="rivalName"><span>'+esc(s.people[b.i].name)+'</span><strong></strong></div>'+
    (web?'':'<i>'+animals[b.seat]+'</i>')+'<div class="rivalTrack"><b></b></div><em class="rivalPop" hidden></em></div>').join('');
   // A lane always belongs to the same person. Preserve the players’ places
   // while their scores, clean hits and bonus claims arrive between polls.
   roster.forEach((b,j)=>{
    b.el=matchField.children[j];b.scoreNode=b.el.querySelector('strong');
    b.fill=b.el.querySelector('b');b.bubble=b.el.querySelector('em')
   });
   popAt=0;
   if(web)matchField.append(canvas);
   layout=''
  }
  const latest=q.flags?.at(-1);
  const winners=latest?.winners||[];
  const claimants=winners.slice(0,2).map(a=>s.people[a.i].name).join(' & ')+(winners.length>2?' + '+(winners.length-2)+' more':'');
  const marker=({14:'gates',21:'dancers',26:'jumps'})[g];
  const goal=((q.flags?.length||0)+1)*(q.interval||1);
  const target=q.path.length||q.target;
  const milestone=latest&&ms-latest.first<1350;
  const photo=rank[1]?.score===rank[0].score?'Tied for the lead!':s.people[rank[0].i].name+' leads!';
  const crossed=glass?rank.filter(a=>a.done).length:0;
  const saved=glass&&rank.find(a=>a.rescuedAt&&ms-a.rescuedAt<1150);
  const update=saved?s.people[saved.gift].name.slice(0,10)+' saved '+s.people[saved.i].name.slice(0,10)+'!':milestone?'★ '+claimants+' earned +2':
   over?photo:crossed?crossed+' / '+rank.length+' across · '+photo:glass?'First try before a hint scores +2!':target&&goal>target?'Finish strong!':'★ First to '+goal+' '+marker+' gets +2';
  const msg=glass?glassHeadline(s,ms,rank,over):over?'Round over!':ms<q.open?'Get ready!':'Race on your phones!';
  write('raceCall',msg);
  write('raceScore',glass?'Bridge '+q.level+' / '+q.rounds:q.level?'Round '+q.level+' / 5':rank.length+' players');
  write('raceLine',update);
  const cue=glass?crossed:q.flags?.length||0;
  if(cue!==lastCue&&(glass||milestone)&&cue>0&&ms-popAt>475){
   chime([523,784],.023);popAt=ms
  }
  lastCue=cue;
  write('raceFoot','');
  const w=matchField.clientWidth,h=matchField.clientHeight;
  if(!w||!h)return;
  // Endless games follow the front runner one step at a time. Rescaling
  // by whole checkpoints made the field appear to jump backwards.
  const length=target||Math.max(2*(q.interval||1),Math.max(...rank.map(a=>a.pos))+1);
  // Each player has one public strip. Color shows the distance crossed,
  // leaving the left, middle and right decisions private on each phone.
  const causeway=glass&&web&&w/roster.length>=42&&h>=185?
   {span:Math.min(w*.977,h*.56*roster.length),steps:length}:null;
  if(layout!==w+'x'+h){
   layout=w+'x'+h;
   matchField.classList.toggle('skyRun',!!causeway);
   const cols=roster.length>6&&w>h?2:1;
   const rows=Math.ceil(roster.length/cols);
   const step=Math.min(h/rows,w/cols/5.3),cw=w/cols;
   for(const [j,b] of roster.entries()){
    const col=Math.floor(j/rows),group=roster.slice(col*rows,(col+1)*rows);
    const y=h/2+step*(group.indexOf(b)-(group.length-1)/2);
    b.y=h-y;b.size=step;b.width=cw;b.left=cw*col;
    if(causeway){
     const pitch=causeway.span/roster.length;
     Object.assign(b.el.style,{left:(w-causeway.span)/2+pitch*(j+.03)+'px',top:'94%',width:pitch*.94+'px',height:'11.8%',fontSize:Math.min(h*.118,pitch*.85)+'px'})
    }else Object.assign(b.el.style,{left:b.left+'px',top:y+'px',width:cw+'px',height:step+'px',fontSize:step+'px'})
   }
  }
  for(const b of roster){
   const p=s.start[b.i],fraction=Math.min(1,p.pos/length);
   b.away=!!s.people[b.i].left;b.age=Math.max(0,ms-p.at);
   b.good=p.miss<0;b.done=p.done;b.pos=p.pos;
   if(glass&&!b.good&&b.age<C.taps.retryMs){
    // A late TV snapshot can skip the fracture entirely. Replay just
    // this fall faster, landing back at the same instant as the phone.
    if(b.fellAt!==p.at){
     b.fellAt=p.at;b.delay=b.age<=400?Math.max(0,b.age-45):0
    }
    b.age=Math.max(0,b.age-b.delay)*C.taps.retryMs/(C.taps.retryMs-b.delay)
   }
   b.x=b.left+b.width*(.36+.53*fraction);
   b.el.classList.toggle('topRival',!b.away&&p.score>0&&p.score===rank[0].score);
   b.el.classList.toggle('slip',!b.good&&b.age<600);
   b.el.classList.toggle('gone',b.away);
   tapPulse(s,ms,b.i,b.el);
   b.el.classList.toggle('finished',!!p.done);
   if(glass)b.el.classList.toggle('front',p.pos===q.front&&p.pos>0);
   const won=q.flags?.[Math.floor(p.pos/q.interval)-1]?.winners.find(a=>a.i===b.i);
   const star=won&&ms-won.at<850;
   const notice=b.away?'':p.double&&b.age<460?'×2':star?'★ +2':glass&&p.rescuedAt&&ms-p.rescuedAt<900?'★ Saved!':glass&&p.sent&&ms-p.sent<690?'★ Sent!':p.done?(p.bonus?(p.cleanBonus?'★ +':'+')+p.bonus:'✓'):
    glass&&p.recallAt===p.at&&b.age<450?'★ +2':glass&&p.litAt&&ms-p.litAt<690?'★ Light!':
    !b.good&&b.age<450?glass?'Oof!':'×':!glass&&b.good&&b.age<390?g===14?'✓ '+((p.pos-1)%9+1):g===21?'♫ +1':'↑ +1':'';
   if(b.bubble.textContent!==notice){
    b.bubble.textContent=notice;b.bubble.hidden=!notice;
    b.bubble.classList.toggle('oops',notice==='×'||notice==='Oof!')
   }
   b.el.classList.toggle('farSide',fraction>.52);
   const score=b.away?'Out':PartyStandings.points(p.score);
   if(b.scoreNode.textContent!==score)b.scoreNode.textContent=score;
   b.fill.style.width=fraction*100+'%';
   if(!web)b.el.querySelector('i').style.left=(b.x-b.left)+'px'
  }
  if(web)scene.race({game:g,t:ms*.001,roster,drums:false,glass,over,causeway})
 }
 // Cone Hop keeps the lanes in seat order, even when two rivals trade
 // the lead. Phones show the local runner between their two neighbours.
 let sprint;
 function openSprint(s,tv){
  lastTurn=s.turn;wasLive=true;sounds='';
  root.hidden=false;root.className='tap45'+(tv?' tapTV':'')+(scene.cones?' web':' flat');
  root.innerHTML='<div class="raceHeader"><div class="raceTop"><strong>Cone Hop</strong><span id="raceScore"></span><b id="raceTime" role="timer"></b></div></div>'+
   '<div class="coneCalls"><span id="raceLine"></span><span id="raceCall"></span><span class="coneMeter" aria-hidden="true"><i></i></span></div>'+
   '<div class="coneDeck"><div class="coneLabels"></div><div class="coneSurface"></div></div>'+
   (tv?'':'<div id="raceFoot"><button type="button" data-tap="0" aria-describedby="raceCall"><i aria-hidden="true"></i><span>Jump</span></button></div>');
  sprint={meter:root.querySelector('.coneMeter'),deck:root.querySelector('.coneDeck'),labels:root.querySelector('.coneLabels'),track:root.querySelector('.coneSurface'),jump:root.querySelector('[data-tap]'),rows:[]};
  if(scene.cones)sprint.track.append(canvas)
 }
 function lineUp(runners,me){
  const {deck,labels,track}=sprint;
  deck.style.setProperty('--runners',runners.length||1);
  if(scene.cones&&me<0)deck.style.setProperty('--sideRail',50*(1-C.taps.coneSpan(runners.length))+'%');
  deck.classList.toggle('compact',runners.length>6);
  labels.innerHTML=runners.map(p=>'<div class="coneTag'+(p.i===me?' mine':'')+'">'+
   '<div><b>'+(p.i+1)+'</b><span>'+(p.i===me?'You':esc(p.name))+'</span></div>'+
   '<strong></strong><em></em></div>').join('');
  if(!scene.cones)track.innerHTML=runners.map(p=>'<div class="coneLane'+(p.i===me?' mine':'')+'">'+
   '<div class="hopStripe"></div><i>'+animals[p.char]+'</i><b></b><b></b></div>').join('');
  sprint.rows=runners.map((p,j)=>{
   const el=labels.children[j],row={i:p.i,el,score:el.querySelector('strong'),note:el.querySelector('em')};
   if(!scene.cones){
    const lane=track.children[j];
    row.icon=lane.querySelector('i');row.stripe=lane.firstChild;row.cones=lane.querySelectorAll('b')
   }
   return row
  })
 }
 // The no-WebGL course uses the same collision time and gold band
 // as the 3D course. An untouched cone counts as a spill at contact.
 function flatSprint(row,p,ms,q,h,lead,low,age,clipped){
  const feet=58.4+7*(p.score-(lead+low)/2)/Math.max(3,lead-low);
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const beam=.026;
  row.stripe.parentElement?.style.setProperty('--feet',feet+'%');
  const hit=q.hurdles[p.jump],passed=ms-hit;
  const jump=p.gain&&passed<320?Math.sin(Math.PI*.5*Math.min(1,age/Math.max(90,hit-p.at)))*
   Math.cos(Math.PI*.5*Math.max(0,passed/320)):0;
  row.icon.style.top=(feet-(still?10:17)*jump)+'%';
  row.icon.style.transform='translate(-50%,-100%) rotate('+(clipped?75:jump||still?0:Math.sin(ms*.018)*7)+'deg)';
  row.stripe.hidden=!h;
  if(h){
   const margin=p.roller===h.i?h.counter:h.margin;
   row.stripe.style.top=feet+'%';
   row.stripe.style.height=h.window*beam+'%';
   row.stripe.style.setProperty('--ideal',100*h.ideal/h.window+'%');
   row.stripe.style.setProperty('--sweet',200*margin/h.window+'%');
   row.stripe.classList.toggle('hot',h.lit&&ms>=p.lock);
   row.stripe.classList.toggle('perfect',Math.abs(h.left-h.ideal)<=margin&&ms>=p.lock)
  }
  row.cones.forEach((cone,j)=>{
   const i=(h?.i??q.hurdles.length)-j,left=q.hurdles[i]-ms;
   cone.hidden=i<0||i>=q.hurdles.length||left< -330;
   if(cone.hidden)return;
   const fade=still?1:Math.min(1.14,1+left/(left>0?6800:330));
   cone.style.top=(feet+beam*left)+'%';
   cone.style.transform='translate(-50%,-50%) scale('+fade+') rotate('+(clipped?120*(1-fade):0)+'deg)';
   const cue=C.taps.cone(q,ms,i);
   cone.classList.toggle('double',cue.double);
   cone.classList.toggle('launch',cue.launch);
   cone.classList.toggle('roller',p.roller===i)
  })
 }
 // Build the challenge from the complete roster before cropping to a
 // controller or phone. An offscreen rival can still send you a roller.
 function coneThrows(all,h,q){
  let count=0;
  if(h?.shot===undefined)return count;
  for(const v of all){
   if(!(v.sent&(1<<h.shot)))continue;
   const seat=C.taps.coneRival(q,v.i,h.shot),target=all.find(r=>r.i===seat);
   if(!target)continue;
   v.to=seat;target.from=v.i;target.roller=h.shot+2;count++;
   if(q.waves>h.wave){
    const winner=C.taps.coneResult(v,target,target.roller);
    if(winner)winner.award=(winner.award||0)+1
   }
  }
  return count
 }
 function coneFrame(s,ms,p){
  const q=s.quick,me=s.me,tv=me<0,n=q.hurdles.length,h=C.taps.cone(q,ms);
  if(lastTurn!==s.turn||!root.classList.contains('tap45')||root.classList.contains('tapTV')!==tv)openSprint(s,tv);
  const all=s.people.flatMap(({char,name,left},i)=>left?[]:[{i,char,name,...(i===me?p:s.start[i])}]);
  const mid=all.findIndex(v=>v.i===me),scores=all.map(v=>v.score);
  const lead=Math.max(0,...scores),low=Math.min(lead,...scores);
  // Keep the personal timing stripe in controller mode. It shares the
  // authoritative input clock, even if a cast screen lags by a few frames.
  const alone=mid>=0&&document.body?.classList?.contains('tvController');
  const runners=alone?[all[mid]]:mid>=0&&all.length>=3?[-1,0,1].map(j=>all[(mid+j+all.length)%all.length]):all;
  if(sprint.rows.length!==runners.length||runners.some((v,j)=>sprint.rows[j].i!==v.i))lineUp(runners,me);
  const previous=(h?.i??n)-1,since=previous<0?Infinity:ms-q.hurdles[previous],double=!!h?.double;
  const throws=coneThrows(all,h,q),incoming=throws&&h.i===h.shot+2;
  const payout=throws&&q.waves>h.wave&&!h.lit&&since<890;
  // The meter is a countdown to opening, center and contact, all sampled
  // from the same clock as scoring. A pointer still works on muted displays.
  const margin=incoming&&(tv||all[mid]?.from!=null)?h.counter:h?.margin;
  const aim=h?.lit&&Math.abs(h.left-h.ideal)<=margin;
  const open=!!h?.lit&&(tv||ms>=p.lock);
  root.classList.toggle('hopGold',open);
  root.classList.toggle('hopPink',!!h?.launch);
  root.classList.toggle('hopCenter',!!aim&&open);
  root.classList.toggle('hopFinal',double);
  root.classList.toggle('hopFinish',!h);
  if(h){
   const meter=sprint.meter,span=2*h.window;
   const pct=left=>100*Math.max(0,Math.min(1,1-left/span))+'%';
   meter.style.setProperty('--approach',pct(h.left));
   meter.style.setProperty('--sweet',pct(h.ideal+margin));
   meter.style.setProperty('--late',pct(h.ideal-margin))
  }
  let call=ms<q.open?'Get ready!':!h?'Finish!':open?'Jump!':double?'Double points!':'Jump on gold!';
  // Make a shared clear or a lone perfect jump visible to the room.
  // Give the next timing cue priority as soon as its stripe lights up.
  if(tv&&h&&!h.lit&&since>=155&&since<800){
   const clears=all.filter(v=>v.cones&(1<<previous));
   const perfect=clears.filter(v=>v.jump===previous&&v.perfect);
   if(throws&&h.shot===previous){
    const sender=all.find(v=>v.to!=null);
    call=throws===1?sender.name.slice(0,10)+' → '+s.people[sender.to].name.slice(0,10)+'! +1':throws+' launches! +1 each'
   }else if(clears.length===all.length&&all.length>1)call='Everyone cleared it!';
   else if(perfect.length===1)call=perfect[0].name.slice(0,12)+' nailed it!';
   else if(perfect.length)call=perfect.length+' perfect jumps!';
   else if(clears.length)call=clears.length+' of '+all.length+' made it!'
  }
  if(h?.launch){
   const rival=tv?-1:C.taps.coneRival(q,me,h.i);
   call=rival>=0&&s.people[rival]&&!s.people[rival].left?'Jump → '+s.people[rival].name.slice(0,10)+'!':'Pink! Jump to launch!'
  }
  if(tv&&incoming)call=throws===1?'Dodge the roller!':'Dodge the rollers!';
  if(tv&&payout){
   const won=all.filter(v=>v.award);
   call=won.length===1?won[0].name.slice(0,12)+' wins +'+won[0].award+'!':won.length?won.length+' won bonuses!':'Blocked!'
  }
  if(!tv){
   const disabled=ms<q.open||!h;
   if(sprint.jump.disabled!==disabled)sprint.jump.disabled=disabled;
   // The controller cue follows the same stripe and input lock as the
   // track, including in a crowded room or on a phone with no WebGL.
   const go=!!h?.lit&&ms>=p.lock;
   sprint.jump.classList.toggle('jumpNow',go);
   const label=go?'Jump!':!h?'Finish!':p.jump===h.i&&p.gain?p.perfect?'Perfect!':'Clear!':'Jump';
   if(sprint.jump.lastChild.textContent!==label)sprint.jump.lastChild.textContent=label;
   if(go&&lastCue!==h.at){lastCue=h.at;chime([740],.02)}
  }

  if(!h&&lastCue!=='tape'){
   lastCue='tape';
   if(since<360)chime([523,659,784,1046],.047)
  }
  // Name the sender through the whole incoming beat, including when
  // the main call switches to the counter cue. With multiple rollers,
  // the seat number appears beside each challenged runner instead.
  const sender=incoming&&throws===1&&tv?all.find(v=>v.to!=null):null;
  const source=incoming?all[mid]?.from:null;
  const badge=sender?'P'+(sender.i+1)+' → P'+(sender.to+1):tv?all.length+' racing':personal(s,p);
  write('raceScore',badge);
  write('raceLine',(source!=null&&open?'From P'+(source+1):(h?h.i+1:n)+' / '+n)+(double?' ×2':''));
  runners.forEach((v,j)=>{
   const row=sprint.rows[j],age=Math.max(0,ms-v.at);
   const clipped=since<410&&!(v.cones&(1<<previous))&&age>=since;
   const fresh=v.jump>=0&&age<660&&(!h?.lit||ms<v.lock);
   const dodge=incoming&&v.from!=null,fire=fresh&&v.to!=null&&v.jump===h.shot;
   const won=payout&&v.award;
   const note=won?'+'+won:clipped?'×':fresh&&v.gain?'+'+v.gain:dodge?'←P'+(v.from+1):'';
   if(row.score.textContent!==String(v.score))row.score.textContent=v.score;
   if(row.note.textContent!==note)row.note.textContent=note;
   if(tv)tapPulse(s,ms,v.i,row.el);
   row.el.classList.toggle('spill',!!clipped);
   row.el.classList.toggle('gold',!!(won||fire||!clipped&&fresh&&v.perfect));
   row.el.classList.toggle('roller',!!dodge);
   if(!scene.cones)flatSprint(row,v,ms,q,h,lead,low,age,clipped);
   if(v.i!==me)return;
   if(dodge)call=open?'Center to counter!':'Roller from '+s.people[v.from].name.slice(0,10)+'!';
   if(won)call='Roller bonus +'+won+'!';
   else if(clipped)call='Clipped! Keep going!';
   else if(fire)call='Sent to '+s.people[v.to].name.slice(0,10)+'! +1 launch';
   else if(fresh&&v.gain&&v.jump===v.roller)call=(v.returns&(1<<v.jump))?'Perfect counter!':'Blocked! '+note;
   else if(fresh&&(!dodge||v.jump===h.i))call=v.gain?(v.perfect?'Perfect! ':'Clear! ')+note:
    v.lock<q.hurdles[v.jump]?'Early! Try again':'Too early!';
   if(v.jump>=0&&sounds!==v.at&&age<230){
    chime(v.perfect?[660,880,1320]:v.gain?[550,740]:[233,123],.031);
    sounds=v.at
   }
  });
  write('raceCall',call);
  if(scene.cones&&runners.length){
   const width=sprint.track.clientWidth,height=sprint.track.clientHeight;
   if(width&&height)scene.cones({s,q,ms,t:ms*.001,lanes:runners,width,height,me,tv,lead,low})
  }
 }
 function frame(s,ms,p){
  if(lastTurn!==s.turn)pulses.length=0;
  if(s.game===45)return coneFrame(s,ms,p);
  if(s.game===27&&s.me<0)return gallery(s,ms);
  if(lastTurn!==s.turn||!root.classList.contains('tap'+s.game)||root.classList.contains('tapTV')!==(s.me<0))mount(s);
  const g=s.game,q=s.quick,tv=s.me<0,glass=g===29,moles=g===27;
  const rank=s.start.map((v,i)=>({i,...(i===s.me?p:v)})).filter(v=>!s.people[v.i].left).sort((a,b)=>b.score-a.score);
  if(!rank.length){write('raceCall','Waiting for players');return}
  if(tv)p=rank[0];
  globalThis.PartyMidway?.quick(root,s,p,ms);
  if(glass){
   if(lastCue===''){glassBell=0;glassShatter=-Infinity}
   glassClock(q,ms,!q.finished&&(tv?rank.some(v=>!v.done):!p.done))
  }
  const match=q.bands?battleLine(s,p):q.crews?crewLine(s,p,ms):null;
  if(q.rhythm)return liveBeat(s,p,ms,rank,match);
  if(tv&&(glass||q.crews||q.bands||q.interval)&&(q.arcade||ms>=q.open||matchField)){
   if(!matchField&&!q.arcade)chime([494,740],.035);
   if(q.crews||q.bands)return showCrews(s,ms,match);
   return stadium(s,ms,rank)
  }
  if(!web&&!q.cargo){
   const icon=animals[s.people[tv?p.i:s.me].char];
   if(g===15||g===26)write('hop',icon);
   else if(!glass){
    write('tapActor',icon);
    $('tapActor').classList.toggle('cheer',p.miss<0&&ms-p.at<210)
   }
  }
  const n=q.path.length,ready=ms<s.since+950,show=ms<q.open,over=ms>=q.end;
  const age=Math.max(0,ms-p.at),locked=ms<p.lock,done=!!p.done;
  const beat=ready?-1:Math.floor((ms-s.since-950)/q.beat),watch=show&&!ready;
  const seq=watch&&beat<n?q.path[beat]:-1;
  const visible=!!q.arcade||show||over||!tv||moles;
  const active=moles&&!ready&&!over?C.taps.moleHole(q,p,ms):-1;
  const ahead=active>=0&&q.end-ms<=5000?C.taps.moleHole(q,p,ms,1):-1;
  const pause=ms-Math.max(q.open,p.at);
  const help=g===28&&!show&&!done&&!over&&(p.miss>=0||pause>=1550);
  const cracks=glass?[...(q.broken||[])]:[];
  if(glass&&p.cracks)cracks[p.pos]=(cracks[p.pos]||0)|p.cracks;
  const lit=show?(ms-s.since-950)%q.beat<q.beat-64?seq:-1:help?q.path[p.pos]:age<230&&p.miss<0?p.last:-1;
  const progress=glass?'Bridge '+q.level+'/'+q.rounds:'Pattern '+q.level+'/5';
  const gold=moles?goldState(s,ms):{};
  if(moles){
   // Show how long this hole remains valid in the shared chase. The
   // ring stops the moment the player catches up to the golden mole.
   const chasing=active>=0&&ms>=q.chase&&p.caught==null;
   board.classList.toggle('mwChase',chasing);
   if(chasing)board.style.setProperty('--dive',((1-(ms-q.chase)%500/500)*360).toFixed(1)+'deg');
   root.classList.toggle('goldRush',!!gold.live);
   root.classList.toggle('goldClaimed',!!gold.win)
  }
  const recallRow=glass&&watch?Math.min(n-1,Math.floor(n*(ms-s.since-950)/Math.max(1,q.open-s.since-950))):-1;
  const signal=q.result?drumVerdict(match):ready?'Get ready!':watch?glass?
    (tv?'Remember the gold path ↑':'Remember '+(recallRow+1)+'/'+n+' · '+lanes[q.path[recallRow]]):'Watch the drums':
    glass&&done?(p.cleanBonus?'★ Perfect crossing! +':'Across! +')+p.bonus:over?moles?'Time’s up!':'Round over':tv&&!moles?'Go! Play on your phones':
    done?'Pattern complete! +1':
    locked?(moles?'Empty hole!':glass?'Crack! Retry this row':'Try the glowing drum'):
    moles?(gold.warn||gold.shout||(gold.live?ms>=q.chase&&q.showdown&&!p.spoiled?'Gold +3 · Fastest +2!':'Grab gold! +3':gold.win?gold.label:tv?s.people[p.i].name+' is leading':'Tap the mole!')):glass?(p.miss>=0?'Avoid the cracks!':p.rescuedAt&&ms-p.rescuedAt<700?'★ Saved 0.5s!':p.recallAt===p.at&&age<430?'★ First try! +2':p.pos?'Pick the next lane ↑':'GO! Start at the bottom'):p.pos===0&&!help?'GO! Copy the order':help?'Tap drum '+(q.path[p.pos]+1)+'!':'Keep going!';
  if(!q.arcade){
  write('raceCall',signal);
  write('raceScore',tv?moles?'Points':progress:personal(s,p));
  const lead=rank[0],behind=lead.score-p.score;
  const standing=rank.length<=1?'':behind?' · '+behind+' behind':' · In the lead';
  const caption=moles?(rank.length===1?'Score points in 20 seconds':behind?behind+' behind '+s.people[lead.i].name.slice(0,10):
    !lead.score?'Most points wins':rank[1]?.score===lead.score?'Tied for the lead!':s.people[rank[1].i].name.slice(0,10)+' is '+(lead.score-rank[1].score)+' behind you'):
    progress+'  ·  '+(show?n+(glass?' steps':' taps'):tv?'Race to finish':done?'Complete':(glass?'Step ':'Tap ')+Math.min(n,p.pos+1)+' of '+n);
  if(glass&&!tv&&!show&&!over&&!done){
   write('raceLine','Step '+(p.pos+1)+'/'+n+' · Recall +'+(p.recalled||0)+' · Speed +'+C.taps.speedBonus(q,ms,p))
  }else write('raceLine',watch&&g===28?(seq>=0?'Beat '+(beat+1)+' of '+n+'  ·  Drum '+(seq+1):'Your turn next!'):caption);
  if(glass&&done&&!tv){
   const bonus='Cross +2'+(p.cleanBonus?' · Clean +2':'')+' · Recall +'+(p.memoryBonus||0)+' · Speed +'+(p.bonus-2-(p.cleanBonus||0));
   write('raceLine',rank.length>1&&age>=1650?rank.filter(a=>a.done).length+' / '+rank.length+' across'+standing:bonus)
  }
  if(g===28&&q.bands&&!watch){
   write('raceLine','Rounds · Berry '+q.wins[0]+' – '+q.wins[1]+' Blue'+(done&&!p.errors?' · Perfect!':''))
  }
  if(g===28&&!tv){
   board.classList.toggle('cleanHit',!!p.cleanHit);
   const index=show?beat:p.pos;
   for(const [i,dot] of [...$('beatSteps').children].entries()){
    dot.classList.toggle('filled',i<index);
    dot.classList.toggle('current',i===index&&!ready&&!over);
    dot.classList.toggle('wrong',!show&&i===index&&locked)
   }
   const caption=q.result?.finish?'Band averages · Win by 0.5s':show?'Wait for GO, then play it back':done?(q.level===5?'All five done!':'Next pattern coming up'):
    q.bands?'First try +2 · Retry +1':'Tap in order'+standing;
   const tip=$('raceFoot').lastChild;
   if(tip.textContent!==caption)tip.textContent=caption
  }else if(!glass||tv)write('raceFoot',tv?'':ahead>=0?'Follow the dots to the next hole!':q.gold?'Gold gives +3 once per flash':'One point per hit');
  }
  const cue=watch&&glass?'path':watch&&g===28?'note'+beat:show?'wait':over?'end':'go';
  if(!q.arcade&&lastCue!==cue){
   if(cue==='path')chime([392,523],.032);
   if(seq>=0&&g===28)chime([tones[seq]],.072);
   if(cue==='go')chime([494,740],.035);
   lastCue=cue
  }
  const sound=p.at+':'+p.pos;
  if(!q.arcade&&sound!==sounds&&p.at&&age<350&&!tv){
   if(glass&&p.miss>=0)shatter();
   else chime(p.miss>=0?[233,123]:p.cleanBonus?[587,740,988,1175]:done?[587,740,988]:g===28?[tones[p.last]]:[550+p.pos%6*57,920],.044)
  }
  if(!q.arcade)sounds=sound;
  board.hidden=!visible;$('raceRanks').hidden=!tv;
  if(tv){
   const key=rank.map(r=>[r.i,r.score,r.pos]).join('|');
   if(seen!==key){
    $('raceRanks').innerHTML=rank.map(r=>'<div><b>'+(rank.findIndex(a=>a.score===r.score)+1)+'</b><span>'+esc(s.people[r.i].name)+'</span><strong>'+r.score+'</strong>'+
      (moles||q.arcade?'':'<i style="width:'+(100*r.pos/n)+'%"></i>')+'</div>').join('');seen=key
   }
   const rows=$('raceRanks').children;
   rank.forEach((r,j)=>tapPulse(s,ms,r.i,rows[j]));
   root.classList.toggle('standings',!visible)
  }
  if(q.arcade)return arcadeFrame(s,q,p,ms,rank,match);
  if(!visible){
   // TV keeps the performers onstage without revealing the sequence.
   if(g===28&&web)scene.race({game:g,t:ms*.001,lit:-1,age,hideKeys:true,done,...performers(s,p,rank,ms)});
   return
  }
  root.classList.toggle('playing',!show&&!over&&!locked&&!done);
  root.classList.toggle('ouch',locked);
  const trail=glass&&C.taps.glassHint(q,p,ms);
  if(glass){
   // A faltering runner gets one hint. It never reveals later steps.
   if(trail&&!locked)write('raceCall','Tap '+lanes[q.path[p.pos]]+'!');
   else if(!show&&!over&&!locked&&p.pos===n-1&&!(p.recallAt===p.at&&age<430))write('raceCall','One last jump!');
   for(let i=0;i<n*3;i++){
    const row=Math.floor(i/3),lane=i%3,right=lane===q.path[row],mark=right&&(watch||over||row<p.pos);
    const hit=row===p.pos&&lane===p.miss&&locked;
    const bad=!!(cracks[row]&(1<<lane))&&!(hit&&age<174);
    const cell=cells[i],text=hit&&age<479?'':bad?'✕':row===p.pos-1&&!show?'':mark?row<p.pos?'✓':row+1:!show&&row===p.pos?'↑':'';
    cell.classList.toggle('recite',!!(watch&&right&&row===recallRow));
    cell.classList.toggle('fracture',hit&&age<174);
    cell.classList.toggle('trail',!!trail&&row===p.pos&&right);
    cell.classList.toggle('landedStep',right&&row===p.pos-1&&p.miss<0&&age<340);
    if(cell.textContent!==String(text))cell.textContent=text;
    cell.classList.toggle('bright',!!mark);cell.classList.toggle('broken',bad);cell.classList.toggle('next',!bad&&!hit&&!show&&!over&&row===p.pos)
   }
   if(!web){
    const el=cells.at(-1);el.textContent=animals[s.people[tv?p.i:s.me].char];
    el.style.gridColumn=(locked?p.miss:q.path[p.pos-1]??1)+1;el.style.gridRow=n+1-p.pos-Number(locked);
    el.classList.toggle('fall',locked)
   }
   if(!tv&&q.count===5){
    const send=$('sendLight'),take=$('takeLight');
    const left=done&&rank.some(r=>!r.done);
    const offered=p.gift!=null&&!done&&!over&&p.litRow==null;
    const showGift=offered;
    send.hidden=!left||over;
    send.disabled=!!p.sent||age<180||C.taps.lightTarget(s.start,s.people)<0;
    take.hidden=!showGift;take.disabled=locked||!!trail;
    $('raceLine').hidden=showGift;
    root.classList.toggle('hasLight',showGift);
    root.classList.toggle('lightSent',!!left&&!over);
    if(showGift)write('takeLight',take.disabled?'★ Save your light for another step':'★ Light this step · Save 0.5s');
    if(left&&!over){
     const recipient=s.people[p.helped];
     write('sendLight',s.start[p.helped]?.rescuedAt?'★ You saved '+recipient.name.slice(0,10)+'!':p.sent?recipient?'★ Sent to '+recipient.name.slice(0,10):'Sending…':send.disabled&&age>=180?'All runners have lights':'★ Send a light to a runner')
    }
    if(!locked&&!done&&!over&&p.litRow===p.pos){
     const helper=s.people[p.gift];
     write('raceCall','★ Tap '+lanes[q.path[p.pos]]+'!');
     write('raceLine','Light from '+(helper?.name||'a friend').slice(0,10)+' · No recall bonus')
    }
   }
   const keys=$('raceFoot').children;
   if(!tv)for(let i=0;i<3&&i<keys.length;i++){
    const b=keys[i];
    // Highlight the matching key only during the preview. Clear on GO.
    b.classList.toggle('mwPreview',watch&&q.path[recallRow]===i);
    const broken=!!(cracks[p.pos]&(1<<i));
    b.classList.toggle('trail',!!trail&&q.path[p.pos]===i);
    b.classList.toggle('miss',broken);
    b.disabled=show||broken||done||over||locked;
    const label=broken?'× '+lanes[i]:lanes[i];
    if(b.textContent!==label)b.textContent=label
   }
  }else cells.forEach((el,i)=>{
   const on=moles?i===active:i===lit;
   el.classList.toggle('lit',on);
   el.classList.toggle('bad',locked&&i===p.miss);
   el.classList.toggle('hit',!show&&age<220&&i===p.last&&p.miss<0);
   if(moles)el.classList.toggle('tunnelExit',i===ahead);
   if(moles&&!web)el.firstChild.textContent=on?'🐹':i===ahead?'•':'';
   if(!moles&&watch&&i===seq)el.classList.add('sing');else el.classList.remove('sing')
  });
  if(web)scene.race({game:g,t:ms*.001,active,ahead,lit,cracks,ready,gold:!!gold.live,wind:gold.wind,trail:!!trail,path:q.path,pos:p.pos,age,miss:p.miss,done,show:watch||over,beatAge:(ms-s.since-950)%q.beat,...performers(s,p,rank,ms)});
 }
 // Retain a single pair of input listeners if the graphics context resets.
 function setScene(next){close();scene=next;web=!!scene.race}
 return {frame,close,setScene}
}
window.PartyTapView=view
})();
