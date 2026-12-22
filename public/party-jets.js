// The room owns the burn clock. Preflight tinkering stays on the phone until
// takeoff, so switching fuel or swapping the cockpit can't delay a launch.
(()=>{
 const C=globalThis.PartyCore,grace=380,syncWindow=800;
 const members=(s,id)=>s.people.flatMap((p,i)=>!p.left&&s.extra.teams[i].id===id?[i]:[]);
 function start(s,teams,now){
  const second=s.leg===2,open=now+(second?3500:4800),red=open+(second?3300:4500);
  s.extra={teams,jet:{open,red},flights:{}};
  s.cards=teams.map(({id})=>({crew:members(s,id)}));
  C.phase(s,'team',now,(red-now+grace+100)/1000)
 }
 const valid=n=>Number.isInteger(n)&&n>=0&&n<3;
 function accept(s,i,v,now){
  const {open,red}=s.extra.jet;
  if(!v||!valid(v.body)||!valid(v.boost)||!Number.isSafeInteger(v.at)||
    !Number.isFinite(now)||now<open||now>=s.until||v.at<open||v.at>now+90)return false;
  // Only compensate a bounded delivery delay. Reject stale taps rather
  // than letting a client choose an arbitrary point on an earlier burn.
  const at=Math.min(now,Math.max(v.at,now-grace));
  if(at>=red)return false;
  const power=(at-open)/(red-open);
  s.extra.flights[i]={at,body:v.body,boost:v.boost,points:Math.min(6,1+Math.floor(power*6))};
  s.input[i]=true;return true
 }
 function tally(s,earned,lines){
  const {flights,teams}=s.extra;
  s.extra.builds=s.people.flatMap((p,i)=>{
   if(p.left)return [];
   const f=flights[i],id=teams[i].id,crew=members(s,id);
   const times=crew.map(j=>flights[j]?.at);
   const sync=crew.length>1&&times.every(Number.isFinite)&&Math.max(...times)-Math.min(...times)<=syncWindow;
   earned[i]=(f?.points||0)+(sync?2:0);
   lines.push(p.name+(f?' · +'+earned[i]:' · Boom!'));
   return [{i,id,points:earned[i],sync,boom:!f}]
  })
 }
 function view(s,out,now){
  const {jet,teams,flights}=s.extra;
  out.jet={...jet};
  out.people.forEach((p,j)=>{
   const f=flights[j];
   p.crew=teams[j].id;
   p.fitted=f?4:Math.max(0,Math.min(4,Math.floor(4*(now-s.since)/(jet.open-s.since))));
   p.ignition=f?.at||0;
   if(f)p.flight={...f};
   else if(s.phase==='reveal'||now>=jet.red+grace)p.boom=true
  })
 }
 // Small paper-cut silhouettes also double as the flight results on narrow screens.
 const bodies=['Toilet','Ducky','Sofa'],fuels=['Chili','Soda','Slime'];
 const ink=['#ff693e','#53dcff','#baff45'];
 function rocket(body,boost){
  const cabin=[
   '<path fill="#e5fcff" d="M17 10h20v24h43Q78 52 62 55H39Q26 54 25 36h-8Z"/><path fill="#80e8ff" d="M25 33h56v7H25ZM16 7h22v6H16Z"/><path d="M23 19h5"/>',
   '<path fill="#ffda33" d="M16 25q20 13 28 5a17 17 0 1 1 33-2q4 26-24 26T16 25Z"/><path fill="#ff9735" d="M67 24l21 3-17 7Z"/><circle fill="#2a1958" cx="62" cy="19" r="2"/><path fill="#ff9b26" d="M30 37q28-5 22 6-10 7-22-6Z"/>',
   '<rect x="20" y="11" width="60" height="38" rx="12" fill="#fe608e"/><path d="M49 13v23M33 23h2m28 0h2"/><path fill="#fc83b5" d="M16 37a8 8 0 1 1 15 0h38a8 8 0 1 1 15 0v13H16Z"/>'
  ][body];
  return '<svg aria-hidden="true" viewBox="0 0 100 96" stroke="#1b1648" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round">'+
   '<path d="M28 48L11 70l30-6h18l30 6-17-22" fill="'+ink[boost]+'"/>'+
   '<path d="M32 64l7 18 6-8 6 20 7-21 6 9 5-18" stroke="none" fill="'+ink[boost]+'"/>'+
   '<rect x="26" y="45" width="48" height="19" rx="5" fill="#769dd7"/><path d="M35 58h30" stroke="#c8f5ff"/>'+cabin+'</svg>'
 }
 // Before anyone goes, bracket a shared target ending at red.
 // As soon as a crew member fires, the bracket follows the actual
 // scoring interval, clipped to the chargeable part of the rail.
 function launchTarget(jet,crew){
  const at=crew.flatMap(p=>p.flight?[p.flight.at]:[]);
  const first=at.length?Math.min(...at):jet.red-syncWindow;
  const end=Math.min(jet.red,first+syncWindow);
  const scale=85/(jet.red-jet.open);
  return {left:(first-jet.open)*scale,width:(end-first)*scale,end,
   count:at.length,possible:!at.length||Math.max(...at)-first<=syncWindow}
 }
 function timing(s,b){
  const j=s.jet;if(!j||!(j.red>j.open))return '';
  const crew=s.builds.filter(v=>v.id===b.id&&s.people[v.i].flight);
  if(!crew.length)return '';
  const dt=j.red-j.open,offset=v=>s.people[v.i].flight.at-j.open;
  const first=Math.min(...crew.map(offset)),left=t=>100*Math.max(0,Math.min(1,t/dt));
  const dots=crew.map(v=>'<i class="'+(v.i===b.i?'pilot':'')+'" style="left:'+left(offset(v))+'%"></i>').join('');
  return '<span aria-hidden="true" class="jetTiming"><u style="left:'+left(first)+'%;width:'+(left(first+syncWindow)-left(first))+'%"></u>'+dots+'</span>'
 }
 function results(s,esc){
  const best=Math.max(0,...s.builds.map(b=>b.points));
  const sorted=s.builds.slice().sort((a,b)=>b.points-a.points);
  return '<section class="jetResults"><strong>'+(best?esc(s.people[sorted[0].i].name)+(sorted[1]?.points===best?' tied for first!':' blasted off!'):'Everybody blew up!')+'</strong>'+
   '<div class="jetRows" style="--jet-cols:'+Math.ceil(sorted.length/4)+'">'+sorted.map(b=>{
    const p=s.people[b.i],f=p.flight;
    return '<div class="jetResult'+(b.i===s.me?' mine':'')+(b.boom?' blown':'')+'">'+
     (f?rocket(f.body,f.boost):'<b>💥</b>')+'<span>'+esc(p.name)+'<small>'+(b.boom?'Boom!':b.sync?'In sync +2':'Crew '+(b.id+1))+'</small>'+timing(s,b)+'</span>'+
     '<strong>+'+b.points+'</strong></div>'
   }).join('')+'</div><small>Gold marks each pilot · Launch together within 0.8s for +2<br>'+(s.leg===1?'Next launch · Faster burn!':'Both flights complete')+'</small></section>'
 }
 const put=(el,text)=>{if(el.textContent!==text)el.textContent=text};
 function mount(s,{panel,esc,chime,fire}){
  if(s.phase==='reveal'){panel.innerHTML=results(s,esc);return}
  const tv=s.me<0,me=s.people[s.me],colors=['#ffc13d','#66f5e1','#ff94c2','#99baff','#b7f780','#f0a4fe'];
  let body=me?.flight?.body??(s.leg+Math.max(0,s.me))%3,boost=me?.flight?.boost??(Math.max(0,s.me)+s.leg*2)%3;
  const partners=tv?[]:s.people.filter(p=>p!==me&&p.crew===me.crew&&!p.left);
  const teams=new Set(s.people.filter(p=>!p.left).map(p=>p.crew));
  const crew=tv?'Crew target · Launch together on gold!':partners.length?'Crew '+(me.crew+1)+' · '+partners.map(p=>esc(p.name)).join(' + '):'Solo flight';
  panel.innerHTML='<section id="jetDeck"><div class="jetCrew">'+crew+'</div>'+
   (tv?'<div class="jetLine">'+s.people.map((p,i)=>p.left?'':'<div data-pilot="'+i+'" style="--tag:'+colors[p.crew%6]+'"><i>🚀</i><span>'+esc(p.name)+'</span><b>Crew '+(p.crew+1)+'</b></div>').join('')+'</div>':
    '<div class="jetBench"><button type="button" class="jetSwap" aria-label="Swap rocket body"></button><div class="jetHull"></div><button type="button" class="jetSwap" aria-label="Swap rocket fuel"></button></div>')+
   '<div class="jetStatus" role="status"></div><div class="jetRail"><span>Charge</span><b>Gold</b><u aria-hidden="true"></u><i></i></div>'+
   (tv?'':'<button type="button" class="jetLaunch" disabled>Launch</button>')+
   '<div class="jetNote">'+(!tv&&!partners.length?'Tap Launch on gold before red!':'Aim inside the bracket · Within 0.8s for +2')+'</div></section>';
  const el=panel.querySelector('#jetDeck'),buttons=el.querySelectorAll('.jetSwap'),launch=el.querySelector('.jetLaunch');
  const pilots=el.querySelectorAll('[data-pilot]'),status=el.querySelector('.jetStatus'),bar=el.querySelector('.jetRail i');
  const bracket=el.querySelector('.jetRail u');
  bracket.hidden=!tv&&!partners.length;
  let pending=false,previous=-1;
  function build(){
   el.querySelector('.jetHull').innerHTML=rocket(body,boost);
   buttons[0].innerHTML='<small>Swap body</small>'+bodies[body];
   buttons[1].innerHTML='<small>Swap fuel</small>'+fuels[boost];
   buttons[0].setAttribute('aria-label',bodies[body]+'. Swap rocket body');
   buttons[1].setAttribute('aria-label',fuels[boost]+'. Swap rocket fuel');
  }
  if(!tv){
   build();
   buttons[0].onclick=()=>{body=(body+1)%3;build();chime([529,695],.03)};
   buttons[1].onclick=()=>{boost=(boost+1)%3;build();chime([432,558],.03)};
   const ignite=async()=>{
    if(pending||launch.disabled)return;
    pending=true;launch.disabled=true;el.classList.add('takeoff');chime([420,650,900],.03);
    await fire(body,boost);
    pending=false
   };
   // Capture the edge of a touch before click synthesis. Retain keyboard input.
   launch.onpointerdown=e=>{if(e.button===0){e.preventDefault();ignite()}};
   launch.onclick=e=>{if(!e.detail||!globalThis.PointerEvent)ignite()}
  }
  el.frame=(r,now)=>{
   const {open,red}=r.jet,self=r.people[r.me],f=self?.flight;
   const time=f?.at??now,load=Math.max(0,Math.min(1,(time-open)/(red-open)));
   const gold=load>=5/6,boom=!f&&now>=red,buildTime=now<open;
   const cue=buildTime?0:boom?4:gold?3:load>.63?2:1;
   if(previous!==cue&&previous>=0&&!f&&!pending&&cue&&(!tv||!boom))chime([[],[469,512],[582],[879,1175],[169,96,64]][cue],.035);
   previous=cue;
   bar.style.left=(load*85)+'%';
   el.classList.toggle('jetGold',gold&&!boom);
   el.classList.toggle('jetBoom',boom&&!pending);
   if(tv){
    // The common rail cannot show six different windows. Put a call
    // on the waiting pilot's own pad and confirm both partners together.
    const windows=new Map();
    for(const d of pilots){
     const p=r.people[d.dataset.pilot],v=p.flight,icon=d.querySelector('i');
     if(!windows.has(p.crew)){
      const members=r.people.filter(m=>!m.left&&m.crew===p.crew);
      const timing=launchTarget(r.jet,members);
      const synced=members.length>1&&timing.possible&&timing.count===members.length;
      const open=timing.count>0&&timing.possible&&now<=timing.end&&now<red;
      windows.set(p.crew,{open,synced})
     }
     const signal=windows.get(p.crew),go=signal.open&&!v&&!p.left;
     d.classList.toggle('jetCall',go);
     d.classList.toggle('jetSync',signal.synced);
     put(d.querySelector('b'),signal.synced?'Sync +2':go?'Launch!':'Crew '+(p.crew+1));
     if(v&&!d.classList.contains('fired')){d.classList.add('fired');icon.innerHTML=rocket(v.body,v.boost)}
     if(p.boom)put(icon,'💥')
    }
   }else{
    el.classList.toggle('takeoff',pending||!!f);
    for(const button of buttons)button.disabled=pending||!!f||!buildTime;
    launch.disabled=pending||!!f||buildTime||boom;
    put(launch,f?'Liftoff!':pending?'Launching…':boom?'💥 Boom!':buildTime?'Engine starts in '+Math.ceil((open-now)/1000):gold?'Launch now!':'Launch');
   }
   // With multiple crews the TV keeps the common target and each
   // phone tracks its own crew. A single crew can share the live rail.
   const group=tv&&teams.size>1?[]:r.people.filter(p=>!p.left&&(tv||p.crew===self.crew));
   const target=launchTarget(r.jet,group);
   bracket.style.left=target.left+'%';
   bracket.style.width=target.width+'%';
   const inTime=target.possible&&(target.end===red?now<red:now<=target.end);
   const sync=group.length>1&&target.count===group.length&&target.possible;
   bracket.classList.toggle('missed',!sync&&!inTime);
   if(sync){put(status,'In sync! +2 crew bonus');return}
   if(group.length>1&&target.count&&inTime&&!pending){
    put(status,f?'Waiting for crew!':tv?'Launch together now!':'Crew launched! Tap now!');
    if(!tv&&!f)put(launch,'Launch! +2');
    return
   }
   put(status,f?'Liftoff! +'+f.points+' thrust':pending?'Launching…':buildTime?(tv?'Engines in '+Math.ceil((open-now)/1000):partners.length?'Aim for gold together!':'Aim for gold!'):
    boom?(tv?'Fuel gone!':'Engine blew!'):gold?'Launch now!':'Wait for gold…')
  }
 }
 C.jets={start,accept,tally,view,mount,launchTarget}
})();
