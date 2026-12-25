// The fairground courts share the Spotlight rig. Each keeps its own toys,
// grounded collisions and fallback. All extra poses live only in the view.
(()=>{
 const S=globalThis.Spot,F=globalThis.PartyCore?.festival;
 if(!S||!F)return;
 const {ink,TAU,clamp,ease,hash}=S,{PI,min,max,sin,cos,hypot,abs}=Math;
 const team=[0xff317e,0x199cff],water=0x49dafa,foam=0xfff7dc;
 // Sky, rim and trim, TV pitch, portrait window. A wide field is essential
 // in a passing game. The co-op race can crop to your pair on your phone.
 const courts={
  30:[0x293989,0x25acdc,0x90f8ff,0x59ef9d,54,9.9],
  31:[0x130c4f,0x5810ae,0xe63eac,0x2affea,56,9.5],
  32:[0x943d70,0xfc8199,0xffd387,0xa5ffda,52,7.7],
  33:[0x156698,0x4fdff0,0x9cf28e,0xffed74,52,9.45],
  34:[0x2748bb,0x3699f7,0xffcc8b,0xff663d,49,0],
  35:[0x270653,0x8e27b7,0xee81be,0x41ffef,48,9.6],
  36:[0x462693,0x924acf,0xee86e9,0xffcd34,51,9.4],
  38:[0x1d7189,0x209fa8,0xaeefac,0xfad658,57,0],
  39:[0x113985,0x5badfa,0xff9686,0x57f2fa,48,0],
  40:[0x8c2562,0xfd996c,0xffde94,0xff4292,62,9.45],
  41:[0x403394,0x3e8eed,0x6bdfec,0xffea5a,53,6.5],
  42:[0x5b225e,0xe64159,0xffcc66,0xffb533,55,9.1],
  43:[0x220c55,0x7035d4,0xed65bd,0xffdc46,45,0]
 };
 const pads=Array.from({length:9},(_,i)=>({x:(i%3-1)*3.52,z:Math.floor(i/3)*2.54-2.54}));
 const tone=(p,i,c)=>p.team==null?c.cast.seats[i]?.ink??ink.gold:team[p.team];
 const floor=g=>g===42?.25:g<=33?.14:g===40?.08:.065;
 function build(root,kit,c,g){
  const paint=F.games[g].art(root,c.arenaTools);
  // Each diorama has a second depth layer beyond the playable surface.
  // One rigid draw per material, plus the moving highlights and team bands.
  const wings=kit.group(root),[dark,mid,light,pop]=courts[g];
  const ball=(x,y,z,r,h,d,color)=>kit.mesh(wings,'bead',color,[x,y,z],[r,h,d]);
  const post=(x,y,z,r,h,color)=>kit.mesh(wings,'can',color,[x,y,z],[r,h,r]);
  const flare=(x,y,z,r,color)=>kit.mesh(wings,'gem',color,[x,y,z],[r,r*1.45,r],{kind:'glow'});
  for(let i=0;i<28;i++){
   const sign=i%2?1:-1,side=i>=12;
   const x=side?sign*(6.3+.54*hash(i)):sign*(.52+(i>>1)*1.62),z=side?-4.45+(i-12>>1)*1.23:-5.6-.76*hash(7+i);
   const r=.5+.37*hash(i+3),y=-1.2+.65*hash(i+19);
   const accent=i%3?pop:light;
   if(g===30||g===33||g===34||g===39){
    // Rolling surf with bright foam. Pond and shower stages grow rushes.
    ball(x,y,z,1.56,r,1.42,mid);
    for(let j=0;j<3;j++)ball(x+(j-1)*.35,y+r*.65,z,.39,.18+.06*j,.44,g===33?0x60d184:light);
    if((g===30||g===33)&&i%3){
     post(x,y+.65,z,.038,1.36,0x17645f);ball(x,y+1.26,z,.12,.28,.12,g===33?0xffb148:0x70e695)
    }else if(i%5===0)flare(x,y+r+.36,z,.15,foam)
   }else if(g===32||g===40||g===42){
    // Pink stacking macarons, sandwich cookies and bubbling chowder.
    const biscuit=g===40?0xcc7132:accent;
    if(g===42){ball(x,y,z,1.46,r,1.42,mid);ball(x,y+r*.92,z,.39,.36,.39,pop);continue}
    for(let j=0;j<3;j++)post(x,y+.21*j,z,r*(j===1?.93:1),.24,j===1?foam:biscuit);
    for(let j=0;j<4;j++)ball(x+.32*sin(j*2),y+.56,z+.31*cos(j*2),.084,.047,.081,g===40?0x592028:foam)
   }else if(g===38){
    for(let j=0;j<3;j++)ball(x+(j-1)*.37,y+.45,z,.52,.6+(j===1?.54:0),.66,j===1?0x68ca53:0x25985d);
    if(i%3===1)ball(x,y+1.44,z,.17,.15,.13,pop)
   }else if(g===35||g===43){
    if(g===35){
     ball(x,y,z,r,r,r,accent);post(x,y-.32,z,r,.45,mid)
    }else{
     post(x,y-.3,z,.022,1.5,foam);ball(x,y+.45,z,.67*r,r,.67*r,i%3?mid:light)
    }
    ball(x-.16,y+.81*r,z+.36,.075,.11,.065,foam)
   }else{
    // Marquee and cut-crystal towers. Checker lamps on the running tracks.
    const height=g===31?r*2.1:r*1.54;
    kit.mesh(wings,'box',i%3?dark:mid,[x,y,z],[1.12,height,1.07]);
    for(let j=0;j<3;j++)kit.mesh(wings,'box',g===41&&(i+j)%2?dark:accent,[x+(j-1)*.34,y+height/2,z],[.26,.11,.83],{kind:'glow'});
    if(g===36||i%3===1)flare(x,y+height/2+.33,z,.21,g===36?ink.gold:light)
   }
  }
  kit.merge(wings);
  return {paint,lights:kit.batch(root,'bead',48,{kind:'glow'}),bands:kit.batch(root,'ring',14,{kind:'glow'})}
 }
 function draw(w,c,set){
  const {g,play:a}=w,{lights,bands}=set,[,,,tint]=courts[g];
  set.paint(w,c.time,c.me);lights.begin();bands.begin();
  const t=c.t,beat=c.still?0:t;
  if(c.quality<2)for(let j=0;j<26;j++){
   const side=j%2?1:-1,phi=beat*2+j*1.67,
    x=side*(6+.28*sin(phi*.51)),z=-5.25+(j>>1)*.88,
    size=.047+.038*(1+sin(phi));
   lights.put(j%3?tint:foam,x,-.19+.26*cos(phi),z,size,size*1.4,size)
  }
  for(const [i,p] of w.b.entries()){
   if(p.left||p.out)continue;
   const color=tone(p,i,c),s=c.cast.seats[i];
   if(p.team!=null&&s){
    const r=s.size*(p.giant||1)*1.36;
    bands.put(color,p.x,floor(g),p.z,r,.54,r*.86)
   }
   if(g===40&&c.me<0){
    // A mint ring means the actual foot position fits the cutter.
    bands.put(F.games[g].safe(w,p)?ink.mint:ink.coral,p.x,.1,p.z,.42,.34,.42)
   }
   if(c.still||c.quality===3)continue;
   if((p.boost||p.shoveUntil>t||g===39&&t-p.diveAt<.3)&&hypot(p.vx,p.vz)>3.3){
    c.fx.trail(i,p.x,.31,p.z,p.shoveUntil>t?ink.coral:g===36&&i===w.lead?ink.gold:color,.19,.18)
   }
  }
  if(g===34&&!c.still)for(const [j,b] of a.balls.entries()){
   if(b.ready<t&&hypot(b.vx,b.vz)>4)c.fx.trail(12+j,b.x,.24,b.z,b.gold?ink.gold:b.power?foam:water,b.power?.21:.12,.19)
  }
  lights.end();bands.end()
 }
 // Keep the target and local rider together on a narrow phone. If a rival
 // sends the object across the court, open up instead of panning off the user.
 function objective(w,p){
  const a=w.play;
  switch(w.g){
   case 30:return a.flowers.reduce((f,q)=>F.len(p,q)<F.len(p,f)?q:f);
   case 31:return a.light;
   case 33:return pads[a.duck?.to];
   case 34:return a.balls.reduce((b,q)=>F.len(p,q)<F.len(p,b)?q:b);
   case 35:case 36:return w.b[w.lead];
   case 39:return a.balls.reduce((b,q)=>q.side===p.team&&(!b||q.end<b.end)?q:b,null);
   case 40:return a.holes.reduce((f,q)=>F.len(p,q)<F.len(p,f)?q:f);
   case 42:return a.rafts[a.cue]
  }
 }
 function camera(w,c){
  const {g,play:a}=w,p=w.b[c.me],t=c.t;
  const [,,,,tilt,span]=courts[g],wide=c.memo('frame',()=>({span}));
  const fixed=c.still||c.preview||!span,personal=!fixed&&p&&c.W/c.H<.82;
  const s={tilt:tilt+(c.tall?9:0),tight:0,lead:0,steady:g===38};
  if(fixed)return s;
  if(personal){
   const q=objective(w,p);
   const need=q?clamp(2*abs(p.x-q.x)+1.8,span,10.65):span;
   wide.span=S.damp(wide.span,need,5,c.dt);
   s.span=wide.span;s.lead=g===32?.06:0
  }
  if(g===41)return s;
  const danger=g===35&&a.stage==='windup'?clamp(1-(a.launch-t)):
   [30,31,40,42].includes(g)&&!a.result?clamp(1-(a.end-t)/1.15):
   g===36&&a.stage==='go'?clamp((t-a.begin)/2):0;
  s.tilt-=danger*(g===40?0:3);
  s.zoom=1+danger*.022;
  return s
 }
 function press(w,c){
  const i=c.me,p=w.b[i],g=w.g;
  c.memo('own',()=>({})).at=c.time;
  if(!c.still){
   c.cast.squash(i,g===35&&i!==w.lead?-.24:.26);
   if(g!==38&&g!==41&&g!==43)c.cast.lean(i,p.mx,p.mz,.22);
   if(g!==38)c.fx.ring({x:p.x,z:p.z,y:floor(g)+.04,color:ink.mint,r:.79,from:.27,life:.22,width:.2})
  }
  return false
 }
 function pose(w,p,i,o,c){
  const g=w.g,a=w.play,m=o.model,t=c.t;
  const local=i===c.me?c.time-c.memo('own',()=>({at:-9})).at:9;
  const punch=ease.arch(min(local,p.stamp==null?9:t-(p.stamp-w.born)*.001)/.29);
  const giant=p.giant||1;
  o.body.scale.multiplyScalar(giant*(g===41||g===38?.92:1));
  o.lean.position.y+=g<=33?.109:.026;
  o.body.rotation.x-=.19*max(0,cos(o.yaw));
  if(p.squash){const u=min(1,5*p.squash);o.lean.scale.set(1+.41*u,1-.74*u,1+.25*u)}
  if(c.still){if(p.air)o.lean.position.y+=.49;return}
  if(p.air){
   const duration=g===35&&i!==w.lead?.84:g===39?.52:g===34?.32:.8;
   o.lean.position.y+=.67*sin(PI*clamp(p.air/duration))
  }
  if(g===30&&p.lunge){
   const u=clamp((t-p.lunge.at)/.35),r=w.b[p.lunge.to];
   if(r){o.body.rotation.y=Math.atan2(r.x-p.x,r.z-p.z);o.body.rotation.x-=u*.42;o.lean.scale.y*=1-.28*u}
  }else if(g===31&&p.pose){
   const step=cos((t-a.drop)*PI*2.5)*(i%2?1:-1);
   o.body.rotation.y+=.56*step;o.lean.position.y+=.16*step*step+.33*ease.arch((t-p.syncAt)/.48||0);
   m.arms.forEach((arm,j)=>{const sign=j?1:-1;arm.rotation.z=.69*sign+.94*step;m.feet[j].rotation.x-=.96*max(0,sign*step)})
  }else if(g===32){
   const bite=max(punch,ease.arch((t-p.munch)/.32||0));
   o.body.rotation.x+=.53*bite;m.head.rotation.x-=.25*bite;
   m.arms.forEach((arm,j)=>arm.rotation.z+=(j?1:-1)*.64*bite)
  }else if(g===33){
   const pad=pads[a.duck?.to];
   if(pad&&punch)o.body.rotation.y=Math.atan2(pad.x-p.x,pad.z-p.z);
   m.arms.forEach((arm,j)=>arm.rotation.z+=(j?1:-1)*1.25*punch)
  }else if(g===34){
   const kick=max(punch,ease.arch((t-p.swing)/.31||0));
   o.body.rotation.y+=(p.team?-1:1)*.6*kick;
   o.body.rotation.x-=.33*kick;m.feet[p.team||0].rotation.x+=1.58*kick
  }else if(g===35){
   if(i===w.lead&&a.stage==='windup'){
    const u=clamp(1-(a.launch-t)/.75);
    o.lean.scale.y*=1+.24*sin(u*PI);m.arms.forEach((arm,j)=>arm.rotation.z+=(j?1:-1)*1.57*u)
   }else if(p.air){m.feet.forEach(foot=>foot.rotation.x-=.69);o.body.rotation.x+=.24}
  }else if(g===36){
   const swing=clamp((p.tagEnd-t)/.4||0);
   if(swing){o.body.rotation.x+=.54*sin(PI*swing);m.arms[0].rotation.y-=1.25*sin(PI*swing)}
   if(i===w.lead&&p.boost)o.lean.rotation.x+=.48
  }else if(g===38){
   const putt=max(punch,ease.arch((t-a.shots[i]?.at)/.35||0));
   o.body.rotation.y+=(p.x>0?-1:1)*.6*putt;m.arms.forEach((arm,j)=>arm.rotation.z+=(j?1:-1)*.72*putt)
  }else if(g===39){
   const f=ease.arch((t-p.diveAt)/.42||0);
   if(f){o.body.rotation.y=p.diveYaw;o.body.rotation.x+=f*1.22;o.lean.position.y+=.23*f;
    m.arms.forEach((arm,j)=>{const d=j?1:-1;arm.rotation.y+=(-d*1.46-arm.rotation.y)*f;arm.rotation.z+=(d*.81-arm.rotation.z)*f})}
  }else if(g===40){
   const f=ease.arch((t-p.burst)/.34||0);m.arms.forEach((arm,j)=>arm.rotation.z+=(j?1:-1)*1.16*f)
  }else if(g===41){
   const d=p.footfall,k=d?ease.arch((t-d.at/1000)/.3):0;
   if(k){o.lean.rotation.z+=k*d.dir*.2;m.feet[d.dir>0?1:0].rotation.x-=k}
  }else if(g===42){
   if(p.boost){o.body.rotation.x+=.38;o.lean.rotation.z+=.24*(p.dx||0)}
  }else if(g===43&&p.pick){
   m.arms.forEach((arm,j)=>arm.rotation.z+=1.37*(j?1:-1));o.body.rotation.z+=.11*sin(t*6)
  }
 }
 // All confirmed celebrations key off the room. A TV plays one reaction
 // to a point, not one for each of the six players who share the score.
 function watch(w,c){
  const {g,play:a}=w,{fx}=c;
  if(c.still||c.preview)return;
  function spray(q,color,n=9,shape='bead',y=.38){
   fx.burst({x:q.x,y,z:q.z,color,n,shape,speed:2.6,size:.088,up:3.36,life:.46})
  }
  function wave(q,color,r=1.16){
   fx.ring({x:q.x,z:q.z,y:floor(g)+.05,r,life:.33,width:.2,color})
  }
  function once(key,at){return c.edge(key,at)&&c.fresh(at,.42)&&c.once(key+':'+at)}
  if(g===30||g===31||g===40||g===42){
   if(c.edge('result',a.result)&&a.result&&c.fresh(a.end)&&c.once('drop'+a.round)){
    if(c.me<0||w.b[c.me]?.prize===0)c.cam.shake(g===40?.39:.19);
    for(const p of w.b)if(!p.left&&!p.prize){
     const color=g===30?water:g===31?ink.violet:g===40?foam:0xff9137;
     spray(p,color,7,g===40?'puff':'bead');wave(p,color,.88)
    }
   }
   for(const [i,p] of w.b.entries()){
    if(p.left)continue;
    if(g===30&&once('warning'+i,p.lunge?.at))wave(w.b[p.lunge.to],ink.coral,.85);
    if(g===31&&once('sync'+i,p.syncAt))spray(p,[ink.gold,ink.mint],6,'strip',1);
    if(g===40&&once('flour'+i,p.burst))spray(p,[foam,0xffbb72],12,'puff');
    if(g===42&&once('clash'+i,p.blockUntil==null?null:p.blockUntil-.56))wave(p,water,.82)
   }
  }else if(g===32){
   for(const [i,p] of w.b.entries())if(once('bite'+i,p.munch))spray(p,[foam,0xf76ba5],4,'puff',.77);
   if(once('tray',a.quake?.at)){
    wave(a.quake,ink.gold,2.16);spray(a.quake,[ink.gold,foam],14,'strip');
    if(c.me<0||F.len(w.b[c.me],a.quake)<2.16)c.cam.punch(.027)
   }
  }else if(g===33){
   if(once('hop',a.duck?.sent)){
    const spot=pads[a.duck.from];wave(spot,foam,1.93);spray(spot,[water,foam],14)
   }
  }else if(g===34){
   for(const [j,b] of a.balls.entries())if(once('kick'+j,b.contact)&&b.touch>=0){
    spray(b,b.power?[ink.gold,foam]:water,b.power?11:5);
    if(b.power){fx.hitStop([b.touch],.042);if(c.me<0||b.touch===c.me)c.cam.punch(.024)}
   }
   if(once('goal',a.lastGoal))fx.confetti(a.lastTeam?-4.6:4.6,0,a.goalValue===2?32:18,.4)
  }else if(g===35){
   if(c.edge('quake',a.stage)&&a.stage==='wave'&&c.fresh(a.launch)&&c.once('land'+a.num)){
    spray(a.origin,[ink.coral,foam],18,'bead');c.cast.squash(w.lead,.44);
    if(c.me<0||c.me===w.lead||F.len(w.b[c.me],a.origin)<2.5)c.cam.shake(.37)
   }
  }else if(g===36){
   if(once('tag',a.tagAt)&&a.tagger>=0){wave(w.b[w.lead],ink.coral);spray(w.b[w.lead],ink.coral)}
   if(once('horn',a.at)&&a.win===0)fx.confetti(w.b[w.lead].x,w.b[w.lead].z,21)
  }else if(g===38){
   for(const [j,cup] of a.cups.entries())if(once('sink'+j,cup.at))spray(cup,cup.gold?[ink.gold,foam]:foam,cup.gold?12:5,'shard');
   if(once('gate',a.gateAt))for(const i of a.gateHits)spray({x:a.shots[i].gate,z:-2.46},ink.mint,12)
  }else if(g===39){
   for(const [j,b] of a.balls.entries()){
    if(once('return'+j,b.start)&&b.rally>0){
     const at={x:b.fromX,z:b.fromZ};wave(at,team[1-b.side],b.r);spray(at,foam,6)
    }
   }
   if(once('dive',a.diveSave))spray(w.b[a.diver],[ink.gold,foam],14,'strip')
  }else if(g===41){
   for(const [j,d] of a.pairs.entries())if(once('step'+j,d.stride==null?null:d.stride/1000)){
    for(const i of d.seats)if(w.b[i])spray(w.b[i],d.slip?water:d.leap?ink.gold:foam,d.leap?11:4,d.slip?'bead':'shard')
   }
  }else if(g===43){
   const r=F.games[g].read(w);
   if(c.edge('pump',r.points)&&r.points>0)fx.glow({x:0,y:1.33,z:-2.95,r:2.4,alpha:.5,color:r.danger?ink.coral:ink.gold});
   if(c.edge('pop',r.pop)&&r.pop&&c.fresh(a.end)&&c.once('burst'+a.round)){
    fx.confetti(0,-2.95,36,1.66);if(c.me<0||!w.b[c.me]?.pick)c.cam.shake(.38)
   }
  }
 }
 for(const [id,[dark,mid,light,rim]] of Object.entries(courts)){
  const g=Number(id),paired=F.games[g].kind!=='solo',fixed=!courts[g][5];
  S.add(g,{
   look:{sky:[dark,mid,light],sun:[.75,.79,.24],rim,ambient:1.35,power:1.99,rimPower:1.06},
   bounds:{x:g===38?4.95:5.02,z:g===43?4.12:3.82,top:g===43?2.86:g===35?2.55:1.67},
   follow:!fixed,dust:light,front:g===40||g===38?0:.67,
   floor:()=>floor(g)-.025,shadows:g!==41&&g!==42,
   marker:g!==38,arrow(w,c){return max(0,(w.b[c.me]?.giant||1)-1)*1.28},
   holder:g===36||g===35?w=>w.lead:undefined,
   build(root,kit,c){return build(root,kit,c,g)},draw,camera,pose,watch,press,
   scored(w,p,i,gain,c){
    if(c.still)return false;
    if(paired){
     if(i!==(c.me>=0?c.me:w.b.findIndex(q=>q.team===p.team&&!q.left)))return false;
     if(g===32)return false;
     const name=F.games[g].sides[p.team];
     return {text:(c.me<0?name+' ':'')+'+'+gain,color:team[p.team]}
    }
    if(g===41&&c.me<0&&aSecond(w,p,i))return false;
    if(g===43&&p.nerve)return {text:'LAST +1',color:ink.gold};
    if(g===40)return {text:p.star?'★ +'+gain:'+'+gain,color:p.star?ink.gold:ink.mint};
    return {color:gain>1?ink.gold:ink.mint}
   }
  })
 }
 function aSecond(w,p,i){return w.play.pairs[p.pair].seats.some(k=>k>=0&&k<i&&!w.b[k]?.left)}
})();
