// Play the shared cues on each TV and on remote players' own phones.
// In a couch party without a TV, the host covers the room.
(()=>{
// Public identities only. Use seat numbers from the room, even with an
// empty lane, and keep each pair together in the pre-game lineup.
function lineup(s){
 const active=s.people.flatMap((p,i)=>p.left?[]:[i]);
 const sides=s.sidesBySeat||(s.game===8?s.people.map((_,i)=>Number(i!==s.lead)):null);
 let names=[],groups;
 if(sides){
  names=s.game===8?['Claw','Toys']:PartyCore.teams.formats[s.game]?.slice(1,3)||[];
  groups=[0,1].map(k=>active.filter(i=>sides[i]===k).map(i=>[i]))
 }else{
  const rows=(s.pairs||[]).map(pair=>pair.filter(i=>active.includes(i))).filter(r=>r.length);
  for(const i of active)if(!rows.some(r=>r.includes(i)))rows.push([i]);
  const half=Math.ceil(rows.length/2);
  groups=[rows.slice(0,half),rows.slice(half)]
 }
 const row=groups.flat().find(row=>row.includes(s.me))||[];
 const self=row.length?[s.me,...row.filter(i=>i!==s.me)]:[];
 return {names,groups,self,side:sides?.[s.me]}
}
// Describe the first input. Never invite a jump or a block during a
// lead-in, or cover the first falling note with an unrelated start flag.
function opening(s){
 const g=s.game,w=s.world;
 if(g===43||s.quick?.rhythm||g===47||g===36)return null;
 if(g===46&&w?.play)return {at:w.born+w.play.go,word:'Fight!'};
 let word=({1:'Aim!',12:'Plan!',13:'Boost!',14:'Paint!',15:'Build!',18:'Draw!',20:'Deal!',
  22:'Draw!',23:'Pick!',29:'Cross!',38:'Aim!',41:'Match!',45:'Watch!',48:'Hold both!',49:'Build!',51:'Steer!'})[g];
 if(g===21)word=s.me===s.lead?'Hide!':'Watch!';
 if(g===26)word=s.me===s.lead?'Pick!':'Watch!';
 return {at:s.quick?.open??s.since,word:word||'Go!'}
}
function create({$,muted,audio,face,esc,sheet}){
 // Original eight-bar arrangements. Each pair of bars gets a new bass
 // and a reply to the lead. Empty slots are rests for player sounds.
 const tracks=new Map();
 function theme(ids,period,hz,chords,call,reply,style){
  for(const id of ids)tracks.set(id,{period,hz,chords,call,reply,style})
 }
 theme([-1],343,164.81,[0,-5,-3,-7],
  [7,,,11,14,,16,,,,,,19,,,],[16,,,14,,,11,,9,,,,7,,,],'sky');
 theme([1,5,30,33,34,39,42,48],245,174.61,[0,-7,-5,0],
  [4,,,9,7,,,2,,4,,,,0,,,],[7,,9,,,12,,9,7,,,4,,,2,],'water');
 theme([3,4,7,8,11,27,32,35,37,40],226,196,[0,5,-5,0],
  [4,,7,,9,7,,,4,,,2,0,,,],[,,12,9,,7,,4,2,,4,,7,,,],'bounce');
 theme([0,12,13,26,36,51],191,146.83,[0,-2,-5,3],
  [0,,,7,,,10,,12,,,10,,7,,],[3,,7,,,10,,,7,,5,,3,,,0],'drive');
 theme([6,14,15,38,45,46,47,49,50],222,164.81,[0,-5,-3,-7],
  [7,,4,7,,,9,,,12,,,7,,,],[9,,,7,4,,,2,,,0,,4,,7,],'sport');
 theme([18,20,21,22,23,29],272,146.83,[0,-5,3,-2],
  [3,,,7,,,10,,,,7,,,2,,,],[,,,3,7,,,5,,3,,,0,,,],'sneak');
 theme([10,31,41],217,155.56,[0,-5,3,-2],
  [,,7,,10,,12,10,,,7,,3,,5,],[,,0,,3,,7,,,10,,7,,5,,3],'club');
 // Leave rests in the lead for the strikes, launches and station whistle.
 theme([52,56],214,174.61,[0,5,9,7],
  [7,,,4,,0,2,,4,,,9,,7,,,],[9,,12,,,11,7,,4,,2,,,0,,,],'water');
 theme([53,54],189,196,[0,5,2,7],
  [4,,7,9,,,7,,12,,,7,,9,7,,],[9,,,7,4,,,0,,4,,2,,7,,,],'bounce');
 theme([55,58],183,146.83,[0,-3,5,2],
  [0,,7,,10,,7,,,3,,7,,5,,,],[7,10,,,12,,,7,,5,,3,,,0,,],'club');
 theme([57,61],205,164.81,[0,7,5,7],
  [0,,4,,,7,9,,12,,,9,,,7,,],[7,,9,,12,,,4,,,5,4,,,2,,],'drive');
 theme([59,60],257,155.56,[0,3,-2,-5],
  [7,,,3,,5,,,10,,7,,,,3,,],[10,,,7,,,12,,8,,,5,,3,,,],'sneak');
 const active=new Set(['action','aim','run','quick','duel','race','team','draw']);
 let beat=-1,lastSecond=0,phase='',line='',lastHit=-Infinity,lastPress=-Infinity,lastGain=-Infinity;
 let buffer,master,owner;
 const triangle='triangle';
 function note(ctx,hz,at,duration,level,shape=triangle,end=hz){
  const g=ctx.createGain(),o=ctx.createOscillator();
  o.type=shape;o.frequency.setValueAtTime(hz,at);
  if(hz!==end)o.frequency.exponentialRampToValueAtTime(end,at+duration*.92);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+.007);
  g.gain.exponentialRampToValueAtTime(.0001,at+duration);
  o.connect(g);g.connect(master);o.start(at);o.stop(at+duration+.02)
 }
 function drum(ctx,at,length,level,center=1500,end=center){
  if(!ctx.createBuffer||!ctx.createBufferSource||!ctx.createBiquadFilter)return;
  if(!buffer){
   buffer=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.5),ctx.sampleRate);
   const b=buffer.getChannelData(0);
   for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1
  }
  const src=ctx.createBufferSource(),g=ctx.createGain(),f=ctx.createBiquadFilter();
  src.buffer=buffer;f.type='bandpass';f.frequency.setValueAtTime(center,at);
  if(end!==center)f.frequency.exponentialRampToValueAtTime(end,at+length);
  g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(level,at+.005);
  g.gain.exponentialRampToValueAtTime(.0001,at+length);
  src.connect(f);f.connect(g);g.connect(master);src.start(at);src.stop(at+length)
 }
 function silence(){
  // Detach scheduled tails as well as the currently sounding voice.
  master?.disconnect?.();master=null
 }
 function context(s){
  const ctx=audio();
  if(!ctx||ctx.state!=='running'||document.hidden||muted()||!s){silence();return null}
  if(ctx!==owner){
   silence();owner=ctx;buffer=null;
   lastPress=lastGain=lastHit=-Infinity
  }
  if(!master){
   master=ctx.createGain();master.gain.value=.73;master.connect(ctx.destination)
  }
  return ctx
 }
 const band=s=>s.me<0||!s.screenOn&&(s.host||s.partyMode==='remote'||s.partyMode==='hybrid');
 function soundtrack(s,ms){
  const plaza=s.phase==='lobby'||s.phase==='ballot';
  if(!band(s)||!plaza&&!active.has(s.phase))return;
  const q=s.quick,at=q?.open??s.since,end=q?.end??s.until,left=end-ms;
  if(!plaza&&q?.rhythm){
   // Two count-in clicks, then a drum and bass phrase that follows the
   // exact scoring clock. Skipped frames never replay the missed beats.
   const tick=Math.floor((ms-q.first+50)*2/q.beat)+4;
   if(tick<0||tick<=beat||tick>=4+2*q.path.length||left<0)return;
   beat=tick;
   const ctx=context(s);if(!ctx)return;
   const delay=q.first+(tick-4)*q.beat/2-ms;
   if(delay< -115)return;
   const t=ctx.currentTime+Math.max(0,delay)*.001;
   if(tick<4){
    if(tick%2===0)note(ctx,784,t,.075,.055,'sine',588);
    return
   }
   const j=(tick-4)>>1,bass=[110,110,130.81,164.81,98,98,130.81,146.83,164.81,220][j];
   if(tick%2){
    if(j<q.path.length-1)note(ctx,bass*4,t,.14,.031,'triangle');
    return
   }
   note(ctx,164,t,.19,.091,'sine',49);
   note(ctx,bass,t,.29,.07);
   note(ctx,[392,493.88,587.33,783.99][q.path[j]],t,.21,.04,'sine');
   if(j===q.path.length-1)note(ctx,988,t+.067,.24,.047);
   return
  }
  // Leave the audio channel free for call-and-response and timing tells.
  const track=tracks.get(plaza?-1:s.game);
  if(!track||!Number.isFinite(at)||ms<at||!plaza&&(!Number.isFinite(left)||left<80||s.game===29&&ms<at+450))return;
  const {period,hz,chords,call,reply,style}=track;
  // Continuous acceleration over the last five seconds. Advance straight
  // to the present after a lost frame, reconnect, or background suspension.
  const boost=plaza?0:Math.max(0,Math.min(5000,end-at)-left);
  const elapsed=ms-at+boost*.18;
  const tick=Math.floor((elapsed+30)/period);
  if(tick<=beat)return;
  beat=tick;
  const delay=tick*period-elapsed;
  if(delay< -100)return;
  const ctx=context(s);if(!ctx)return;
  const t=ctx.currentTime+Math.max(0,delay)*.001,j=tick%16,bar=(tick>>4)%4;
  const root=hz*2**(chords[bar]/12);
  const pitch=n=>root*2**(n/12);
  const melody=(bar%2?reply:call)[j];
  if(plaza){
   if(melody!=null){
    note(ctx,pitch(melody+12),t,.54,.017,'sine');
    note(ctx,pitch(melody+19),t+.095,.31,.006,'sine')
   }
   if(j===0||j===8)note(ctx,pitch(j===8?7:0),t,.79,.021,'sine');
   return
  }
  const soft=style==='water'||style==='sneak',driving=style==='drive'||style==='club';
  const urgent=boost>0;
  if(j%4===0||j%4===3&&driving){
   const offset=j%4===3?7:j===8?12:0;
   note(ctx,pitch(offset-12),t,.223,soft?.028:.037,soft?'sine':triangle)
  }
  if(j%8===0||driving&&j%4===0)note(ctx,132,t,.155,.042,'sine',52);
  if(j%8===4)drum(ctx,t,.112,.029,style==='sport'?950:1400,670);
  else if((driving||urgent)&&j%4===2)drum(ctx,t,.061,.018,3400);
  if(melody!=null){
   const h=pitch(12+melody);
   note(ctx,h,t,soft?.285:.189,soft?.016:.02,'sine',style==='water'?h*1.07:h);
   if(style==='bounce'&&j%2===0)note(ctx,h*2,t+.018,.09,.006,'sine')
  }
  // Short environmental details, once per phrase. No continuous noise
  // source, polling timer, or per-player loop.
  if(j===15){
   if(s.game===48||s.game===30)drum(ctx,t,.29,.026,690,2650);
   else if(s.game===13||s.game===51)drum(ctx,t,.36,.03,340,1620);
   else if(s.game===42||s.game===5)note(ctx,355,t,.12,.019,'sine',816)
  }
 }
 function flourish(s){
  const ctx=band(s)&&context(s);if(!ctx||s.outcome?.abandoned)return;
  const t=ctx.currentTime,final=s.phase==='done';
  // A short answer between games. Save the longer cadence and the
  // resonant three-note chord for the final podium.
  const run=final?[392,523.25,659.25,587.33,784,987.77,1046.5]:[392,523.25,659.25,784];
  const times=[0,.095,.19,.36,.46,.55,.73];
  run.forEach((h,i)=>{
   const at=t+times[i],last=i===run.length-1;
   note(ctx,h,at,last?.55:.205,.061,'sine');
   if(i===0||last)note(ctx,h/2,at,.37,.043)
  });
  if(final){
   note(ctx,329.63,t+.73,.68,.04,'sine');
   note(ctx,130.81,t+.73,.78,.064);
   drum(ctx,t+.72,.39,.038,3200,1180)
  }
 }
 // Immediate feedback runs on the controller. The TV responds to shared
 // contact and score events, never to private choices or raw button spam.
 function action(s,a){
  if(a==='fart'||!s?.world||s.me<0)return false;
  const g=s.world.g;
  if(g===44)return false;
  // The Spotlight engine plays its own layered effects.
  if(globalThis.Spot?.handles(g))return true;
  if(muted()||document.hidden)return true;
  const ctx=context(s);if(!ctx)return false;
  const t=ctx.currentTime;
  if(t-lastPress<.105)return true;
  lastPress=t;
  const tone=(hz,end,duration=.13,vol=.044,delay=0,type='sine')=>note(ctx,hz,t+delay,duration,vol,type,end);
  const air=(from,to,duration=.13,vol=.038)=>drum(ctx,t,duration,vol,from,to);
  if(a==='punch'||g===46){air(750,1950);tone(208,67)}
  else if(a==='dance'){tone(440,440);tone(659,659,.16,.034,.077)}
  else if(a==='jump'||[3,10,26,47,49].includes(g)){tone(295,716,.195);air(550,1120,.11,.021)}
  else if([0,13,51].includes(g)){tone(108,285,.24,.047,0,triangle);air(360,1920,.23)}
  else if(g===52){air(490,2500,.24);tone(380,817,.19,.026)}
  else if(g===54){air(1090,190,.15);tone(315,108,.13)}
  else if(g===55){tone(120,810,.12);tone(825,116,.19,.047,.09,triangle)}
  else if(g===56){air(325,2660,.25);tone(126,523,.27,.041)}
  else if(g===57){air(3070,190,.16,.061);tone(184,51,.19,.065)}
  else if(g===58){tone(450,1742,.082);tone(766,196,.091,.04,.043)}
  else if(g===60){tone(494,922,.12);tone(622,1270,.14,.026,.057)}
  else if(g===4){tone(832,832,.31);tone(1260,1238,.19,.018)}
  else if(g===6){air(1830,420,.18);tone(350,108,.16,.04,.026,triangle)}
  else if(g===7||g===8){air(2450,840,.075);tone(540,250,.057);tone(350,161,.051,.028,.071)}
  else if(g===11){tone(608,278);tone(278,552,.12,.03,.079)}
  else if(g===15||g===35||g===37){tone(197,528,.11);tone(510,280,.125,.029,.085)}
  else if(g===31){tone(196,73,.14,.053);tone(586,593,.135,.024,.044,triangle)}
  else if(g===32||g===40){air(2720,820,.097,.059);tone(290,135,.082);tone(422,110,.087,.032,.051)}
  else if(g===33){tone(429,273,.136,.044,0,triangle);tone(640,358,.112,.026,.025)}
  else if(g===34||g===39){tone(231,85,.165,.064);air(1200,570,.096)}
  else if(g===38){tone(855,711,.064);tone(427,395,.12,.032);air(2830,1350,.064)}
  else if([5,30,42,48].includes(g)){air(690,2180,.182);tone(315,815,.118);tone(465,925,.087,.025,.054)}
  else{tone(278,519,.12,.034);air(780,1600,.132,.025)}
  return true
 }
 function gain(s,delta){
  if(!s||s.game===44)return false;
  if(s.world&&globalThis.Spot?.handles(s.world.g)&&Spot.live())return true;
  const ctx=context(s);if(!ctx)return true;
  const g=s.world?.g??s.game,t=ctx.currentTime;
  if(t-lastGain<.155)return true;
  lastGain=t;
  const root=(tracks.get(g)?.hz??164.81)*2;
  const v=s.me>=0&&s.screenOn ? .024 : .038;
  // Keep a consistent rising interval across games. Each setting has
  // its own timbre, from glassy pops to a metal bell or biscuit snap.
  if([1,5,30,33,34,37,39,42,48,52,53,56,60].includes(g))note(ctx,root,t,.12,v,'sine',root*2);
  else if([6,32,40,46,49,50,55,57,61].includes(g)){
   note(ctx,161,t,.127,v*1.25,'sine',72);
   drum(ctx,t,.092,v,2280,690)
  }else if([4,36,38,59].includes(g))note(ctx,root*2.5,t,.29,v*.55,'sine');
  else if(g===13||g===51)note(ctx,root/2,t,.18,v,triangle,root);
  else note(ctx,root*1.25,t,.145,v,'sine');
  note(ctx,root*1.5,t+.055,.169,v,'sine');
  if((g===38&&delta>=3)||g===13||g===51){
   note(ctx,root*2,t+.11,.225,v,'sine');
   note(ctx,root*2.5,t+.176,.254,v*.75,'sine')
  }
  return true
 }
 function accent(s,prev){
  const w=s?.world,old=prev?.world;
  if(!w||!old||prev.turn!==s.turn||s.phase!=='action'||w.born!==old.born||w.g===44||globalThis.Spot?.handles(w.g)&&Spot.live())return;
  const tv=s.me<0;
  // These are confirmed shared events. A controller's own key sound
  // cannot claim a synchronized block or a successful tackle.
  const event=w.g===31?'syncAt':w.g===37?'tackleAt':null;
  const at=event?w.play?.[event]:null;
  if(at!=null&&band(s)&&at>(old.play?.[event]??-1)&&w.t-at<.55){
   const ctx=context(s);
   if(ctx&&ctx.currentTime-lastHit>.24){
    const t=lastHit=ctx.currentTime;
    if(w.g===31){
     for(const hz of [392,494,587])note(ctx,hz,t,.25,.047);
     drum(ctx,t+.086,.12,.046,2190,910)
    }else{
     drum(ctx,t,.23,.05,620,1730);
     note(ctx,294,t,.21,.043,'sine',523);
     note(ctx,392,t+.08,.19,.044,'sine',784)
    }
   }
  }
  // Team values, gold putts and directional hits have dedicated cues.
  const scored=tv&&!w.sides&&w.g!==38&&w.b.some((p,j)=>w.g===13?p.laps>old.b[j]?.laps:p.score>old.b[j]?.score);
  if(scored){gain(s,1);return}
  const bump=w.b.some((p,j)=>(tv||j===s.me)&&p.hit>.7&&!(old.b[j]?.hit>.4));
  if(!bump||w.fx?.some(f=>f.id>old.serial&&(f.kind==='bump'||f.kind==='punch')))return;
  const ctx=context(s);if(!ctx||ctx.currentTime-lastHit<.2)return;
  const t=lastHit=ctx.currentTime;
  note(ctx,225,t,.159,.056,'sine',70);
  drum(ctx,t,.115,.035,1350,530)
 }
 // The room deadline is authoritative. Paint each beat once, even on a
 // slow connection where two consecutive clock estimates straddle a tick.
 const core=globalThis.PartyCore;
 const curtain=$('startCue'),digit=$('startNumber'),flags=$('goCue');
 let digitShown=Infinity,castMask=0,launchAt=null,launching=false,word='';
 function placeCast(s){
  const rail=$('startWings'),self=$('startSelf');
  if(!rail||!self||!face||!esc)return;
  const a=lineup(s),portraits=sheet?.();
  if(portraits)curtain.style.setProperty('--faces','url('+portraits+')');
  const seat=i=>{
   const p=s.people[i],name=p.bot?'CPU':p.name;
   return '<div class="startSeat'+(i===s.me?' own':'')+'" data-player="'+i+'">'+
    face(p)+'<span><strong>P'+(i+1)+'</strong><b>'+esc(name)+'</b></span></div>'
  };
  rail.hidden=false;
  rail.innerHTML=a.groups.map((group,k)=>{
   if(!group.length)return '';
   return '<section class="lineSide'+k+(group.length>6?' packed':'')+(group.length===1&&group[0].length===1?' solo':'')+'">'+
    (a.names[k]?'<h3>'+esc(a.names[k])+'</h3>':'')+
    group.map(row=>'<div class="startRow'+(row.length>1?' partners':'')+'">'+row.map(seat).join('')+'</div>').join('')+'</section>'
  }).join('');
  self.hidden=!a.self.length;
  self.innerHTML=a.self.map(seat).join('');
  curtain.dataset.sides=String(a.names.length>0);
  curtain.dataset.viewer=s.me<0?'tv':'player'
 }
 function transition(s,prev,ms){
  if(!s)silence();
  curtain.hidden=flags.hidden=true;
  digitShown=Infinity;launchAt=null;launching=false;
  if(!s)return;
  if(s.phase==='intro'){
   const {goal,label}=core.lesson(s);
   $('startTitle').textContent=core.teams.title(s.game,s.sidesBySeat?2:1);
   const ribbon=$('startRibbon');
   if(ribbon)ribbon.textContent=s.warmup?'Practice':s.warmed?'For real!':'Get ready!';
   $('startTip').textContent=s.warmup?'No party points · '+goal:goal;
   $('startRole').textContent=label;
   digit.textContent='';
  }else if(prev?.phase==='intro'&&prev.game===s.game&&
           ['action','aim','quick','duel','team','write','draw'].includes(s.phase)){
   const launch=opening(s);
   launchAt=launch?.at??null;word=launch?.word||''
  }
  countdown(s,ms)
 }
 function countdown(s,ms){
  if(s.phase==='intro'){
   if(s.practicing?.length){
    curtain.hidden=true;digitShown=Infinity;return
   }
   const remain=s.until-ms;
   if(remain>core.countdownMs||remain<=0&&curtain.hidden)return;
   const next=Math.max(1,Math.ceil(remain/1000));
   if(next>=digitShown)return;
   const mask=s.people.reduce((bits,p,i)=>p.left?bits:bits|(1<<i),0);
   if(digitShown===Infinity||mask!==castMask){
    placeCast(s);castMask=mask
   }
   digitShown=next;
   digit.textContent=String(next);
   curtain.hidden=false;
   curtain.dataset.beat=String(next);
   if(digit.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    digit.animate([{transform:'scale(.76)'},{transform:'scale(1.12)',offset:.5},{transform:'scale(1)'}],{duration:285,easing:'ease-out'});
   const ctx=band(s)&&context(s);
   if(ctx){
    const pitch=[0,880,784,659,587,523][next];
    note(ctx,pitch,ctx.currentTime,.28,.109,'sine');
    note(ctx,pitch/2,ctx.currentTime,.195,.067)
   }
   return
  }
  if(launchAt==null)return;
  const elapsed=ms-launchAt;
  if(elapsed<0)return;
  if(elapsed>630){flags.hidden=true;launchAt=null;return}
  if(launching)return;
  launching=true;
  flags.textContent=word.toUpperCase();flags.dataset.long=String(word.length>3);flags.hidden=false;
  const ctx=band(s)&&context(s);
  if(ctx){
   const t=ctx.currentTime;
   [523,659,784,1047].forEach((pitch,i)=>note(ctx,pitch,t+.044*i,i===3?.37:.16,.085,'sine'))
  }
 }
 function frame(s,ms){
  if(master&&(!s||muted()||document.hidden||owner.state!=='running'))silence();
  const key=s?[s.phase,s.turn,s.game].join('-'):'';
  if(key!==phase){
   phase=key;beat=-1;lastSecond=0;line='';
   lastHit=lastGain=lastPress=-Infinity;
   if(!s)return;
   if(['break','done'].includes(s.phase)&&ms-s.since<1200)flourish(s)
  }
  if(!s)return;
  countdown(s,ms);
  const left=Math.ceil(((s.quick?.end??s.until)-ms)/1000);
  if(left>0&&left<=5&&(!lastSecond||left<lastSecond)&&active.has(s.phase)&&![28,43,44,47].includes(s.game)&&s.phase!=='run'){
   lastSecond=left;
   const ctx=band(s)&&context(s);
   if(ctx)note(ctx,[0,1046,880,784,659,523][left],ctx.currentTime,.12,.038,'sine')
  }
  soundtrack(s,ms)
 }
 function standings(s,rows){
  if(!rows.length||rows[0].score<=0||rows[1]?.rank===1)return;
  const current=rows[0].i+'';
  if(line&&line!==current){
   const el=$('leaders');
   if(el?.animate&&!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
    el.animate([{transform:'scale(.98)'},{transform:'scale(1.045)'},{transform:'scale(1)'}],{duration:330,composite:'add'})
  }
  line=current
 }
 return {frame,transition,accent,standings,action,gain,silence}
}
globalThis.PartyFanfare={create,lineup,opening}
})();
