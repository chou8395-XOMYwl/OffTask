// Bumper Blitz. The server owns the roller choice, the reaction window and
// the wave verdict. The TV learns the runners' moves only at impact.
(()=>{
 const C=globalThis.PartyCore, waves=8;
 const runners=s=>s.people.flatMap((p,i)=>i===s.lead||p.left||p.bot?[]:[i]);
 // One trip per four chances across the entire match. Preserve completed
 // waves if someone leaves and adjust only the remaining opportunities.
 function target(s){
  if(s.duel?.target)return s.duel.target;
  const x=s.extra,remaining=waves-(x?.history?.length||0);
  return Math.max(1,Math.ceil(((x?.chances||0)+remaining*runners(s).length)/4))
 }
 function next(s,now){
  s.leg++;
  s.extra.stage='pick';
  delete s.extra.kind;
  // Give the boss one timing decision per throw. The first two waves
  // teach the colors. Later throws use a short, visible gold window.
  const x=s.extra;
  x.charged=false;x.fast=[];x.reactions={};
  x.gold=s.leg<3?null:now+750+Math.floor(Math.random()*490);
  C.phase(s,'duel',now,s.leg===1?2.6:1.85)
 }
 function start(s,now){
  s.legs=waves;s.leg=0;s.extra={history:[],chances:0,totalTrips:0};
  for(const p of s.start)p.started=false;
  next(s,now)
 }
 function accept(s,i,key,now){
  const stage=s.extra?.stage;
  if(s.phase!=='duel'||s.game!==26||!s.people[i]||s.people[i].left||s.people[i].bot||
     (key!==0&&key!==1)||!Number.isFinite(now)||now<s.since||now>=s.until||i in s.input)return false;
  if(stage==='pick'?i!==s.lead:stage!=='dodge'||i===s.lead)return false;
  const x=s.extra;
  if(stage==='pick'){
   // The grace period at the trailing edge absorbs the trip to the room.
   x.charged=!!x.gold&&now>=x.gold&&now<x.gold+485;
  }else{
   (x.reactions??={})[i]=now-s.since;
   if(key===x.kind&&now-s.since<=(s.until-s.since)*.6)(x.fast??=[]).push(i)
  }
  s.input[i]=key;s.start[i].started=true;
  return true
 }
 function update(s,now,complete){
  const x=s.extra,lead=s.lead,group=runners(s);
  if(!group.length||!s.people[lead]||s.people[lead].left){s.outcome={abandoned:true};complete(s,now);return true}
  if(x.stage==='pick'){
   // Leave a breath between rollers even if the boss taps immediately.
   if(now<s.until&&(now<s.since+650||!(lead in s.input)))return false;
   x.thrown=lead in s.input;
   x.kind=!x.thrown?Math.floor(Math.random()*2):s.input[lead];
   x.stage='dodge';
   // React to the last two waves. Give everyone on a struggling team the
   // same extra time, and make a perfect run harder to keep up.
   const recent=x.history.slice(-2);
   const adjust=recent.length<2||recent.includes(null)?0:recent.every(Boolean)?180:recent.every(v=>!v)?-145:0;
   // The cue has to survive two network hops and be legible to a
   // newcomer. Leave a full second even on a charged final throw.
   const windowMs=[2100,1850,1630,1540,1450,1350,1280,1200][s.leg-1];
   const charge=x.charged?140:0;
   // The opening rolls establish a common pace, including network
   // delay. On gold a quick crew gets a sharper final stretch. Give
   // slower tables extra time, even if the boss misses the gold window.
   const pace=x.pace??0;
   const shift=s.leg>=4&&pace?Math.max(x.charged?-270:0,Math.min(300,Math.round((pace-1170)*1.65))):0;
   // Spread charged waves across distinct deadlines. A single 20 ms
   // difference at the final threshold must not cost half the match.
   const floor=[2100,1850,1345,1320,1240,1160,1090,1050][s.leg-1];
   C.phase(s,'duel',now,Math.max(floor,windowMs+adjust-charge+shift)/1000);
   return true
  }
  if(now<s.until)return false;
  if(x.stage==='dodge'){
   if(s.leg<=2&&x.thrown){
    const samples=x.samples??=[];
    for(const i of group)samples.push(x.reactions?.[i]??s.until-s.since);
    samples.sort((a,b)=>a-b);
    x.pace=samples[Math.floor(samples.length*.70)]
   }
   const moves=s.people.map((p,i)=>group.includes(i)?s.input[i]??-1:null);
   // Two fast, correct inputs can carry a teammate who ran out of time.
   // A wrong choice still trips. Never count a departed player's dodge.
   const fast=group.filter(i=>x.fast?.includes(i));
   const late=group.filter(i=>moves[i]===-1);
   const saved=x.thrown&&fast.length>=2&&late.length?late[(s.leg-1)%late.length]:-1;
   // Unanswered automatic rolls are a wash. If runners are playing
   // but the boss is absent, the team gets a free pass on that roller.
   const idle=!x.thrown&&!group.some(i=>i in s.input);
   const trips=x.thrown?group.filter(i=>moves[i]!==x.kind&&i!==saved).length:0;
   x.chances=(x.chances||0)+(idle?0:group.length);
   x.totalTrips=(x.totalTrips||0)+trips;
   // Recent misses still tune the reaction window. They never decide a
   // whole wave's score or discard trips above a per-wave threshold.
   x.history.push(!x.thrown?null:4*trips>=group.length);
   const need=target(s),filled=x.totalTrips>=need;
   // The side board and final standings use the same units. Each hit
   // scores three, each escape one. The full-meter bonus breaks 25% ties.
   s.start[lead].score=3*x.totalTrips+Number(filled);
   for(const i of group)s.start[i].score=x.chances-x.totalTrips;
   const final=s.leg===waves;
   const bossWon=final&&x.chances?filled:null;
   x.verdict={trips,auto:!x.thrown,idle,bossWon,moves,saved,fast};
   x.stage='result';
   C.phase(s,'duel',now,s.leg===waves?2.0:1.45);
   return true
  }
  if(s.leg===waves)complete(s,now);
  else next(s,now);
  return true
 }
 function view(s,i){
  const {stage,kind,history,verdict,gold,charged}=s.extra;
  return {stage,waveCount:waves,history:[...history],kind:stage==='pick'?null:kind,
   mine:s.input[i]??null,totalTrips:s.extra.totalTrips||0,target:target(s),gold:stage==='pick'?gold:null,
   charged:stage!=='pick'&&!!charged,...stage==='result'?verdict:{}}
 }
 function create({root,esc,face,chime,press}){
  let roster='',lastCue='',r,serverTime,pending=false,expire=0,actors=[],grid,controls,buttons,crew=[];
  const text=(el,word)=>{if(el.textContent!==word)el.textContent=word};
  const get=name=>root.querySelector('.db'+name);
  const current=()=>r.duel.mine??(pending!==false?pending:null);
  const canMove=()=>r.me>=0&&current()===null&&
   r.duel.stage===(r.me===r.lead?'pick':'dodge')&&serverTime<r.until;
  function move(e){
   const button=e.target.closest('[data-roller]');
   if(!button||!canMove()||e.button>0||e.isPrimary===false)return;
   e.preventDefault();
   launch(+button.dataset.roller)
  }
  function launch(index){
   if(!canMove())return;
   globalThis.PartyMidway?.touch(buttons.find(b=>Number(b.dataset.roller)===index));
   pending=index;
   expire=serverTime+500;
   chime(pending?[490,390]:[390,550],.044);
   press(pending)
  }
  function mount(team){
   const tv=r.me<0,boss=r.me===r.lead,solo=!boss&&!tv,lead=r.people[r.lead];
   const seats=solo?[r.me]:team;
   // Panic Button and Bumper Blitz share a physical controller layout.
   // Keep the existing wire values (high = 1) independent of DOM order.
   const action=boss?['Roll low','Roll high']:['↑ Jump','↓ Duck'];
   const friends=solo?team.filter(i=>i!==r.me):[];
   const strip=friends.length?'<div class="dbTeam" aria-label="Teammates">'+friends.map(i=>
    '<span aria-label="'+esc(r.people[i].name)+'">'+face(r.people[i])+'</span>').join('')+'</div>':'';
   const mark=high=>'<svg class="dbMark" aria-hidden="true" viewBox="0 0 48 40" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round">'+
    (high?'<path d="M4 5h40 M6 34q1-10 10-10h8l8 9m-16-9-6 11 M4 12h21 M18 29h6"/><circle cx="36" cy="21" r="5"/>':
     '<path d="M3 33C12 2 32 2 44 32l-11-5m11 5 1-12 M16 34h15"/><circle cx="23" cy="23" r="4"/>')+'</svg>';
   const track=i=>'<div data-runner="'+i+'" class="dbLane'+(i===r.me?' dbSelf':'')+'">'+
    mark(0)+mark(1)+'<div class="dbShadow"></div><div class="dbRunner">'+face(r.people[i])+'</div>'+
    '<div class="dbCandy"><i></i></div><div class="dbImpact"></div>'+
    '<span class="dbName">'+(i===r.me?'You':esc(r.people[i].name))+'</span></div>';
   root.innerHTML='<section class="dbShow'+(tv?' dbTV':'')+'">'+
    '<div class="dbStatus"><span class="dbWave"></span><div class="dbMeter" aria-hidden="true">'+
    '<i></i></div><span class="dbGoal"></span></div>'+
    '<div class="dbCall" role="status"></div>'+
    '<div class="dbStage"><div class="dbSky"></div>'+strip+'<div class="dbLanes">'+seats.map(track).join('')+'</div>'+
    '<div class="dbCharge" aria-hidden="true" hidden><span></span><i></i></div>'+
    '<div class="dbStand">'+face(lead)+'<span>'+(boss?'You':lead.left?'Auto':esc(lead.name))+'</span></div></div>'+
    '<div class="dbTip"></div>'+
    (tv?'':'<div class="dbControls">'+[1,0].map(i=>'<button type="button" data-roller="'+i+'">'+
     '<b>'+action[i]+'</b>'+mark(i)+'<small>'+(boss?i?'They duck':'They jump':i?'Blue · high':'Pink · low')+'</small></button>').join('')+'</div>')+
    '</section>';
   grid=get('Lanes');
   actors=seats.map((i,j)=>({i,el:grid.children[j]}));
   crew=friends.map((i,j)=>({i,el:get('Team').children[j]}));
   controls=get('Controls');buttons=controls?[...controls.children]:[];
   if(controls){
    // A runner can flick on the arena without reaching for the buttons.
    // Require a deliberate vertical stroke, begun during this exact wave.
    if(solo){
     let start;
     grid.onpointerdown=e=>{
      if(!canMove()||e.isPrimary===false||e.button>0)return;
      start={id:e.pointerId,x:e.clientX,y:e.clientY,turn:r.turn};
      grid.setPointerCapture?.(e.pointerId)
     };
     grid.onpointermove=e=>{
      if(!start||start.id!==e.pointerId||start.turn!==r.turn||!canMove())return;
      const dy=e.clientY-start.y;
      if(Math.abs(dy)<Math.max(18,Math.min(34,.095*grid.clientHeight))||Math.abs(dy)<1.2*Math.abs(e.clientX-start.x))return;
      start=null;launch(Number(dy>0))
     };
     grid.onpointercancel=grid.onlostpointercapture=grid.onpointerup=()=>{start=null}
    }
    controls.onpointerdown=move;
    controls.onclick=e=>{if(!e.detail||!window.PointerEvent)move(e)}
   }
  }
  let size='';
  function layout(){
   const w=grid.clientWidth,h=grid.clientHeight,n=actors.length,key=w+'x'+h+':'+n;
   if(size===key||!w||!h||!n)return;
   size=key;
   // Pick the largest readable lane on both a portrait phone and a wide TV.
   let cols=1,best=0;
   for(let k=1;k<=n;k++){
    const unit=Math.min(w/k/1.25,h/Math.ceil(n/k));
    if(unit>best){best=unit;cols=k}
   }
   const rows=Math.ceil(n/cols);
   const height=h/rows,width=w/cols;
   actors.forEach(({el},j)=>{
    const row=Math.floor(j/cols),items=Math.min(n-row*cols,cols);
    Object.assign(el.style,{top:row*height+'px',left:(w-items*width)/2+j%cols*width+'px',
     height:height+'px',width:width+'px'})
   })
  }
  function frame(state,ms){
   r=state;serverTime=ms;
   const x=r.duel,team=runners(r),boss=r.me===r.lead,tv=r.me<0;
   const key=team.join(',')+'/'+r.me+'/'+r.lead+'/'+r.people[r.lead].left;
   if(roster!==key){roster=key;size='';mount(team)}
   const picking=x.stage==='pick',done=x.stage==='result',flying=x.stage==='dodge';
   const call=get('Call'),stage=get('Stage');
   if(lastCue!==r.turn){
    lastCue=r.turn;pending=false;
    if(flying&&x.charged)chime([650,815,1110],.045);
    else if(flying)chime(x.kind?[587,392]:[392,587],.045);
    else if(done&&!x.idle){
     const happy=x.bossWon!=null?x.bossWon===boss:boss?x.trips>0:x.auto||x.moves[r.me]===x.kind||x.saved===r.me;
     chime(tv||happy?[490,617,740]:[320,215],.04)
    }
   }
   layout();
   if(pending!==false&&x.mine==null&&ms>=expire)pending=false;
   const mine=current();
   const picked=mine!=null,high=x.kind===1;
   const progress=Math.max(0,Math.min(1,(ms-r.since)/(r.until-r.since)));
   const flight=picking?0:flying?progress:1+Math.min(1,(ms-r.since)/420);
   const bar=get('Charge'),timed=picking&&!!x.gold;
   const gold=timed&&ms>=x.gold&&ms<x.gold+385;
   // Only the thrower has to read the power meter. Runners see just
   // the roller and its matching action as soon as the throw begins.
   bar.hidden=!timed||(!boss&&!tv);
   if(!bar.hidden){
    bar.style.setProperty('--goldStart',100*(x.gold-r.since)/(r.until-r.since)+'%');
    bar.style.setProperty('--goldWidth',100*385/(r.until-r.since)+'%');
    bar.style.setProperty('--marker',100*progress+'%');
   }
   stage.classList.toggle('dbPower',gold&&(boss||tv));
   stage.classList.toggle('dbFast',x.charged);
   stage.classList.toggle('dbSaved',done&&x.saved>=0);
   stage.style.setProperty('--travel',(94-58*flight)+'%');
   stage.classList.toggle('dbHigh',high);
   stage.classList.toggle('dbIdle',picking);
   stage.classList.toggle('dbDone',done);
   stage.classList.toggle('dbLaunch',flying);
   stage.classList.toggle('mwImpact',flying&&progress>.73);
   text(get('Wave'),'Wave '+r.leg+'/'+x.waveCount);
   const total=x.totalTrips||0,remaining=Math.max(0,x.target-total);
   text(get('Goal'),'Trips '+total+' / '+x.target);
   const meter=get('Meter');
   meter.style.setProperty('--fill',Math.min(100,100*total/x.target)+'%');
   meter.classList.toggle('dbFilled',!remaining);
   const last=r.leg===x.waveCount;
   const verdict=last&&x.bossWon!=null?(x.bossWon?'Boss wins!':'Runners win!'):
    x.idle?'No moves · No points':x.auto?'Free pass!':x.trips?x.trips+(x.trips===1?' trip!':' trips!'):'All clear!';
   const action=high?'↓ Duck!':'↑ Jump!';
   const locked=mine?'Ducking!':'Jumping!';
   const roller=high?'High roller!':'Low roller!';
   const signal=picking?(boss?picked?'Locked in!':gold?'Launch now!':'Pick a roller!':'Watch the boss!'):
    done?verdict:boss?roller:!tv&&picked?locked:action;
   text(call,signal);
   const personal=done&&!boss&&!tv?(x.moves[r.me]===x.kind?'Clear! ':x.moves[r.me]===-1?'Too late! ':'Bonk! '):'';
   const summary=remaining?'Boss needs '+remaining+' more':'Boss meter full!';
   const rescue=done&&x.saved>=0;
   const tutorial=boss?'Trip the runners to fill the meter!':
    r.leg>1&&team.length>=3?'Two fast dodges save a late teammate!':
    tv?'Blue means duck. Pink means jump.':'Tap the lit button or swipe up / down!';
   const windup=boss?'Tap on gold for a faster roll!':tutorial;
   const save=rescue?(x.saved===r.me?'Team saved you!':
    (x.fast.includes(r.me)?'You helped save ':'Team saved ')+r.people[x.saved].name+'!'):'';
   text(get('Tip'),done?x.auto?(x.idle?'No throw or dodge':'No boss throw · Runners safe!'):rescue?save:personal+summary:picking?
    (timed?windup:tutorial):
    boss||tv?summary:picked?'Move locked':high?'Blue roller · Duck under it!':'Pink roller · Jump over it!');
   actors.forEach(({i,el})=>{
    const move=done?x.moves[i]:!picking&&i===r.me?mine:null;
    const saved=done&&x.saved===i;
    const hit=done&&!x.auto&&move!==x.kind&&!saved;
    el.classList.toggle('dbLifeline',saved);
    el.classList.toggle('dbHelper',done&&x.saved>=0&&x.fast.includes(i));
    el.classList.toggle('dbUp',move===0);
    el.classList.toggle('dbBrace',move===0&&flying&&i===r.me&&ms<r.until-295);
    el.classList.toggle('dbDown',move===1);
    el.classList.toggle('dbBonk',hit);
    el.classList.toggle('dbClear',done&&!hit);
    el.classList.toggle('dbReady',flying&&(r.people[i].ready||move!=null))
   });
   // Other phones only see who has tapped. Reveal hits and rescues on
   // impact, at the same instant as the shared TV lanes.
   for(const {i,el} of crew){
    el.classList.toggle('dbIn',flying&&!!r.people[i].ready);
    el.classList.toggle('dbPal',done&&(x.saved===i||rescue&&x.fast.includes(i)));
    el.classList.toggle('dbSafe',done&&(x.auto||x.moves[i]===x.kind||x.saved===i));
    el.classList.toggle('dbOut',done&&!x.auto&&x.moves[i]!==x.kind&&x.saved!==i)
   }
   for(const button of buttons){
    const i=Number(button.dataset.roller);
    const disabled=!canMove();
    if(button.disabled!==disabled)button.disabled=disabled;
    button.classList.toggle('dbChosen',done?i===x.kind:mine===i);
    const hot=!picked&&(boss?gold:flying&&i===x.kind);
    button.classList.toggle('dbHot',hot);
    button.classList.toggle('dbCue',!boss&&flying&&!picked);
    if(!boss)text(button.querySelector('small'),hot?'Tap now!':i?'Blue · high':'Pink · low')
   }
  }
  return {frame}
 }
 C.dodge={start,accept,update,view,create,target}
})();
