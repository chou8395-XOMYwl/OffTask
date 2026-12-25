// The shared camera stays fixed. On a narrow phone the local view can
// track horizontally without changing the direction of movement.
(()=>{
 const settings={
  // Board games need a clear floor. Sports use the length of their court
  // and reserve extra space for the peak of a toss or a raised claw.
  9:[51,.68],
  // Courts use [small-room pitch, lift, crowded pitch]. Keep a low
  // sideline for goal-line chases, and lift the view for tile boundaries,
  // rafts and footwork. A crowded court needs more separation in depth.
  30:[50,.55,58],31:[55,.56,62],32:[52,.58,59],33:[47,.55,54],34:[39,.51,46],
  35:[53,.64,59],36:[38,.56,49],37:[49,.57,55],38:[64,.53,64],39:[42,.79,49],
  40:[55,.56,62],41:[27,.73],42:[51,.53,60],43:[28,.86],44:[60,.47],
  48:[68,.47],50:[57,.54],51:[48,.54]
 };
 // Small party pitch, full party pitch, aim height and headroom.
 // Match the lesson, the TV and the remote view. The steeper second
 // angle is for separating a crowd, never triggered mid-round.
 const courts={
  0:[43,49,.62,1.86],1:[57,57,.30,1.2],3:[46,51,.38,1.97],
  4:[47,54,.56,2.06],5:[45,50,.56,1.69],6:[42,49,.56,2.14],7:[34,43,.59,1.69],
  8:[63,63,1.45,3.59],10:[45,51,.52,1.97],13:[57,57,.50,1.69]
 };
 // World-space limits of the vertical playing surface, including
 // clearance for the top of the jump, handles and hanging platforms.
 const stages={
  46:{angle:5,low:-2.35,high:2.5},
  47:{angle:7,low:-1.25,high:3.75},
  49:{angle:4,low:-2.30,high:3.65},
  53:{angle:6,low:-2.9,high:3.68},
  61:{angle:5,low:-3.35,high:3.35}
 };
 // The big screen always contains all four rails. A portrait player's
 // window follows the lane on narrow phones and stays fixed on tablets.
 // Camera choices never enter the room simulation.
 const spotlight={
  // small room angle, full room angle, phone span, highest marker
  52:[40,49,7.65,2.24],54:[36,46,7.28,2.35],55:[40,49,7.9,2.02],
  56:[32,42,6.96,2.1],57:[47,56,7.72,2.18],58:[53,61,7.86,1.89],
  59:[60,66,10.02,1.56],60:[41,49,7.32,2.2]
 };
 function closeFrame(g,w,h,phone,preview,crowded,seats,local,flat=false,still=false){
  const aspect=w/h,tall=aspect<=1,stage=stages[g],s=spotlight[g],buttons=stage||g===59;
  const narrow=local&&phone&&!preview&&aspect<.82;
  const top=preview?.045:tall?Math.max(.177,95/h):h<=440?.234:.144;
  const bottom=preview?.053:!phone?.10:tall?.34:buttons?Math.max(.245,52/h+.16):.133;
  const space=Math.max(.36,1-top-bottom);
  const moving=narrow&&!still&&s&&g!==59;
  const span=moving?s[2]+(crowded?.26:0):narrow&&g===53?5.94:
   narrow&&g===61?Math.min(10.31,Math.max(7.32,6.21+1.38*(Math.ceil(seats/2)-1))):
   g===59?10.07:g===53?10.24:10.57;
  const deg=stage?stage.angle:flat?59:tall?Math.min(70,s[+crowded]+14):s[+crowded];
  const pitch=deg*Math.PI/180,lift=stage?(stage.low+stage.high)/2:flat?.14:.57;
  const sin=Math.sin(pitch),cos=Math.cos(pitch);
  const front=stage?lift-stage.low:flat?3.94:3.86*sin+lift*cos+.14;
  const back=stage?stage.high-lift:flat?3.96:Math.max(4.06*sin+.32*cos,3.43*sin+(s[3]-lift)*cos)+.075;
  const height=Math.max((front+back)/space,span/aspect);
  return {pitch,lift,height,center:(top+1-bottom)/2+(back-front)/(2*height),distance:24,perspective:false}
 }
 // A stable strip in the middle allows small dodges without camera jitter.
 // Tracking is continuous and bounded, so a fast dash can never leave the
 // display waiting for the camera to catch up after a slow frame.
 function follow(w,me,span){
  const p=w.b[me];
  if(!p||span>=10.54||[59,61].includes(w.g))return 0;
  const lane=w.g===53;
  const x=lane?PartyCore.festival.games[53].scenePose(w,p,me).x:p.x;
  const edge=Math.max(0,(10.54-span)/2),delta=Math.max(0,Math.abs(x)-(lane?0:.54));
  return Math.sign(x)*Math.min(edge,delta*(lane?1:edge/3.69))
 }
 // Only on the close phone camera. Keep the objective and any rivals who
 // move beyond the side rail visible, without drawing a miniature second game.
 function sideline(ctx,world,me,project,width){
  const g=world.g,a=world.play;
  const legacy=g<52&&globalThis.Spot?.handles(g);
  if(me<0||(!spotlight[g]&&!legacy)||g===59||!width||[38,41,43].includes(g))return;
  const [,,u]=project(0,0);
  ctx.save();
  const player=world.b[me],mark=(p,label,color)=>{
   if(!p)return;
   const [x,y]=project(p.x,p.z,.2),dir=x<width/2?-1:1;
   if(x>6&&x<width-6)return;
   const px=dir<0?4:width-4;
   ctx.save();ctx.translate(px,y);ctx.scale(-dir,1);
   const size=Math.max(13,Math.min(20,u*.283)),half=size*.85;
   ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(half*.64,-half);ctx.lineTo(size*(label.length*.59+.93),-half);
   ctx.lineTo(size*(label.length*.59+.93),half);ctx.lineTo(half*.64,half);ctx.closePath();
   ctx.lineJoin='round';ctx.strokeStyle='#24113e';ctx.lineWidth=3;ctx.stroke();
   ctx.fillStyle=color;ctx.fill();ctx.scale(-dir,1);ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillStyle='#27153a';ctx.font='1000 '+size+'px system-ui';
   ctx.fillText(label,-dir*size*(label.length*.295+.64),0);
   ctx.restore()
  };
  // Perspective makes the near side wider. Test the actual projected
  // position once per rival, so a close player cannot disappear unmarked.
  let left=0,right=0,nearL,nearR;
  for(const [i,p] of world.b.entries()){
   if(i===me||p.left||p.out)continue;
   const x=project(p.x,p.z,.2)[0];
   if(x<0){
    left++;
    if(!nearL||Math.abs(p.x-player.x)<Math.abs(nearL.x-player.x))nearL=p
   }else if(x>width){
    right++;
    if(!nearR||Math.abs(p.x-player.x)<Math.abs(nearR.x-player.x))nearR=p
   }
  }
  const target=legacy&&g<30?Spot.boardwalkFocus(world,me):null;
  const objective=target|| (g===54?(world.b[a.owner]||a.prize):g===52&&a.axis==='x'&&!a.result?{x:a.center,z:0}:null);
  const goalX=objective?project(objective.x,objective.z,.2)[0]:width/2;
  for(const dir of [-1,1]){
   const count=dir<0?left:right,nearest=dir<0?nearL:nearR;
   if(objective&&dir*(goalX-width/2)>=width/2-6){
    const label=g===4&&me===world.lead&&world.sides?'TAG':g===4&&player.bag?'BELL':g===8&&me!==world.lead?'DODGE':
     ({0:'LOOT',3:'STAR',4:'BAG',5:'BELL',6:objective.kind?'STAR':'HIT',7:'POSE',8:'TOY',10:objective.kind==='roomba'?'JUMP':'SOCK',13:'TURN',54:'CASE'})[g]||'SAFE';
    mark(objective,label,label==='DODGE'||label==='JUMP'?'#ff889a':label==='SAFE'?'#70faff':'#ffdf4b')
   }else if(g===60&&player.swarm>0&&dir*(project(dir*4,-1.96,.2)[0]-width/2)>=width/2-6){
    mark({x:dir*4,z:-1.96},'BANK','#ffe76b')
   }else if(count)mark(nearest,count===1?'P'+(world.b.indexOf(nearest)+1):g===55?count+' FOES':'×'+count,'#c8f6ff')
  }
  ctx.restore()
 }
 function frame(g,w,h,phone,preview,crowded,split=false,seats=crowded?12:4,localCrew=false,still=false){
  if(g>=52&&g<=61)return closeFrame(g,w,h,phone,preview,crowded,seats,localCrew,false,still);
  const aspect=w/h,tall=aspect<=1,stage=stages[g];
  const tallHud=g===8||g>=30;
  const wideScreen=aspect>=1.4&&w>=850;
  let top=wideScreen ? (tallHud ? .151 : .103) : .176;
  let bottom=phone ? .141 : .115;
  if(tall){
   top=Math.max(98/h,.134)+(tallHud ? .052 : 0);
   bottom=phone ? (g===38 ? .244 : g===44 ? .36 : .322) : .16
  }
  if(!tall&&h<=430&&g>=40)top=.236;
  if(g===44&&phone&&split){top=h<=430?.236:.17;bottom=.117}
  if(stage&&phone&&!tall&&h<=540)bottom=.31;
  // Keep the lower ring and jump marks clear of the centered button row.
  if(phone&&!tall&&[46,47].includes(g))bottom=Math.max(bottom,.25);
  // A three-person dock has a third row of jobs above the finish.
  // Reserve that space for the entire race so a handoff cannot move the floor.
  if(g===50&&!preview)top+=seats%2?.059:.018;
  if(preview){top=.035;bottom=.045}
  const block=Math.max(.36,1-top-bottom);
  if(stage){
   const {angle,low,high}=g===46&&phone&&tall?{angle:stage.angle,low:-3.75,high:3.75}:stage;
   return {pitch:angle*Math.PI/180,lift:(low+high)/2,height:Math.max((high-low)/block,10.74/aspect),
    distance:22,perspective:false,center:(top+1-bottom)/2}
  }
  const court=courts[g],[deg,lift,high]=settings[g]||[50,court?.[2]??.52];
  // Keep the changing lane directions, drag line and hit positions under
  // the relevant control. A phone in portrait can still show runners head-on.
  const locked={
   41:crowded?36:tall?32:27,43:seats>8?49:seats>4?39:28,48:68,50:crowded?59:57};
  const extra=preview?-5:tall?Math.min(crowded?15:10,Math.max(0,63-deg)):crowded?2:0;
  // A constant scale across the field keeps catches, tags and kick
  // ranges equally large at both goals and consistent with the demo.
  const pitch=(court?court[seats>6?1:0]:high!=null?(crowded?high:deg):locked[g]??(deg+extra))*Math.PI/180;
  const sin=Math.sin(pitch),cos=Math.cos(pitch);
  const reach=g===1?5:g===3?4:4.18;
  const canopy=court?.[3]??(g===38?1.78:g===40?2.28:g===43?2.15:1.69);
  // Parallel projection keeps the moving vacuum and the rotating bar
  // at the same scale on both sides. A longer lens preserves depth in
  // races and scrums without making the rear players tiny.
  const perspective=court?[0,5,7,13].includes(g):high==null&&((preview&&locked[g]==null)||g===41);
  const distance=court?38:g===41?20:preview?17:tall?34:24;
  const factor=(z,y)=>perspective?distance/(distance-z*cos-(y-lift)*sin):1;
  let front=(reach*sin+lift*cos+.36)*factor(reach,0);
  if(court){
   const foot=g===1?4.9:3.5;
   front=Math.max(front,(foot*sin+(lift+1.12)*cos+.22)*factor(foot,-1.12))
  }
  let back=(reach*sin+(canopy-lift)*cos+.09)*factor(-reach,canopy);
  // The duck can fly across the back row. Keep its head clear of the
  // countdown even at full height, including the edge of the model.
  if(g===33)back=Math.max(back,2.54*sin+(3.48-lift)*cos+.24);
  // The giant grows after a miss, and the crown and vacuum project
  // their identifying markers well above an ordinary player's head.
  const marker={32:2.8,35:3.65,36:2.54,37:2.84}[g];
  if(marker)back=Math.max(back,3.4*sin+(marker-lift)*cos+.12);
  // A high volley above the back lane must stay below the score ribbon.
  if(g===39)back=Math.max(back,2.52*sin+(3.0-lift)*cos+.66);
  const laneWidth=localCrew&&phone&&!preview&&aspect<.89?({41:5.55,48:5.55,50:5.4})[g]:0;
  const span=laneWidth||(g===3?9.25:g===1?10.48:10.7);
  const height=Math.max((front+back)/block,span*factor(reach,.42)/aspect);
  return {pitch,lift,height,distance,perspective,center:(top+1-bottom)/2+(back-front)/(height*2)}
 }
 // Let one actor show the two-step leap before everyone races for stars.
 // Real steering brings the jumper into range of the first moving blade.
 function firstLeap(C,crew,w){
  const demo={world:w,people:crew.people.map(()=>({}))};
  const marks=[[2.8,.22],[1.2,1.32],[-2.5,-1.5],[-1.6,1.2]];
  w.b.forEach((p,i)=>{[p.x,p.z]=marks[i]});
  const cues=[[0,-1],[200,0],[1900,0,'skill']];
  return through=>{
   while(cues.length&&w.born+cues[0][0]<=through){
    const [ms,x,tap]=cues.shift();
    C.tick(demo,w.born+ms);C.drive(w,0,[x,0],tap)
   }
   C.tick(w.t>=2.9?crew:demo,through)
  }
 }
 // The first shower teaches the two ways to play Dash. Face the first
 // two flowers toward the camera, then drive the actors using real taps.
 // The right pair runs in, while the left pair shows a bump and a return.
 function firstShower(C,crew,w){
  const demo={world:w,people:crew.people.map(()=>({}))};
  w.play.angle=0;
  C.festival.games[30].before(w);
  const [right,left]=w.play.flowers;
  const x=[left.x-.52,left.x+.52,.58,right.x+.12];
  w.b.forEach((p,i)=>{
   p.x=x[i];p.z=-.92;
   C.drive(w,i,[0,.55])
  });
  // Milliseconds from the start. Each cue runs at most once, even when
  // the renderer drops a frame. No forced hits or scoreboard edits.
  const cues=[...x.map((_,i)=>[350,i,0]),[850,0,0,'skill'],
   [1550,2,1,'skill'],[1900,2,0],[2700,1,0,'skill']];
  return through=>{
   while(cues.length&&w.born+cues[0][0]<=through){
    const [ms,i,mx,action]=cues.shift();
    C.tick(demo,w.born+ms);
    C.drive(w,i,[mx,0],action)
   }
   C.tick(w.play.result||w.play.round>1?crew:demo,through)
  }
 }
 // In the wide-screen lesson the giant turns the dashed aiming guide
 // across three jumpers before pressing Stomp. One jumper clears the hit.
 function firstStripe(C,crew,w){
  const demo={world:w,people:crew.people.map(()=>({}))};
  const jumpers=w.b.filter((_,i)=>i!==w.lead);
  w.b[w.lead].x=-2.6;
  jumpers.forEach((p,i)=>{p.x=2.68;p.z=(i-1)*1.22});
  const cues=[[0,w.lead,[.32,-.31]],[350,w.lead,[.42,.06]],
   [950,w.lead,[.42,.06],'skill'],[1450,w.b.indexOf(jumpers[1]),[0,0],'skill']];
  return through=>{
   while(cues.length&&w.born+cues[0][0]<=through){
    const [ms,i,v,action]=cues.shift();
    C.tick(demo,w.born+ms);
    C.drive(w,i,v,action)
   }
   C.tick(w.play.num>1||w.play.stage==='result'?crew:demo,through)
  }
 }
 // A private four-character example uses the actual level geometry, motion and
 // collision rules. No party identities, inputs or results cross this boundary.
 function rehearse(s,start){
  const C=globalThis.PartyCore,g=s.game;
  if(!C.live.includes(g)||!globalThis.matchMedia?.('(min-aspect-ratio: 6/5) and (min-width: 760px)').matches)return;
  const crew={game:g,people:[0,11,6,1].map(char=>({char,name:C.names[char]}))};
  if(s.sidesBySeat||C.festival.games[g]?.kind&&C.festival.games[g].kind!=='solo')C.teams.prepare(crew,g);
  else if(g===4||g===5)crew.people.slice(1).forEach(p=>p.bot=true);
  const w=C.world(crew,g,start);
  crew.people.forEach(p=>p.bot=true);
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tick=g===3?firstLeap(C,crew,w):g===30?firstShower(C,crew,w):g===35?firstStripe(C,crew,w):through=>C.tick(crew,through);
  const opts={preview:true,rehearsalSeats:courts[g]||[41,43,50].includes(g)?s.people?.length:undefined,phase:'intro',people:crew.people,me:-1,game:g,labels:false,world:w,arenaState:{b:w.b,f:[],edge:5}};
  // Match the room's sightline while keeping the rehearsal private.
  if(settings[g]?.[2]!=null)opts.crowded=(s.people?.length??4)>7;
  return {game:g,start,advance(ms){
   if(!still)tick(Math.min(ms,w.at+250));
   opts.now=w.at;
   return opts
  }}
 }
 // Lock the horizon to the controls. Ease only the view, never player
 // positions. Shared displays and ballots keep all three entrances framed.
 function island(w,h,subject,shared,voting,parade,still){
  const clamp=(x,limit)=>Math.max(-limit,Math.min(limit,x));
  const track=(v,n)=>Math.sign(v)*Math.max(0,Math.abs(v)-n);
  const follow=!!subject&&!shared&&!voting&&!parade&&!still;
  const aspect=w/h,angle=(follow?31:33)*Math.PI/180;
  const x=follow?clamp(track(subject.x,.84)*.36,1.33):0;
  const z=follow?clamp(track(subject.z,.74)*.33,.86):0;
  const u=parade?.locked&&!still?clamp(Math.max(0,parade.age-980)/1130,1):0;
  const pass=u*u*(3-2*u);
  const width=follow?11.74:13.36;
  const height=Math.max(follow?7.68:8.4,width/aspect);
  return {x:x+pass*(parade?.door-1||0)*3.5,z:z-3.04*pass,
   y:.59+pass*.29,pitch:angle-.17*pass,distance:(follow?16.8:19.4)-5.35*pass,
   height:height*(1-.39*pass)}
 }
 // Aim at the permanent lane rather than an actor, so strides, leaps,
 // and changes of driver never tug at the camera. Allow a narrow strip
 // beyond the outer rail to keep both crewmates in the playable center.
 function laneCenter(w,me,width){
  const seat=w.b[me],lanes=w.play?.pairs,k=seat?.pair;
  if(!seat)return 0;
  const x=w.g===48?seat.x:w.g===50?lanes?.[k]?.x:w.g===41&&lanes?
   (k-(lanes.length-1)*.5)*Math.min(3.12,9.72/lanes.length):0;
  if(!Number.isFinite(x))return 0;
  const offset=Math.min(Math.abs(x)-width*.185,5.35-width*.33);
  return Math.sign(x)*Math.max(0,offset)
 }
 globalThis.PartyDirector={frame,rehearse,island,laneCenter,closeFrame,follow,sideline}
})();
