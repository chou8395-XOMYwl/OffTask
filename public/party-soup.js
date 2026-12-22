// Floor Is Soup! A pot of moving rafts. Their centers, the carry on a
// moving slice and the exact instant the floor sinks are shared by all screens.
(()=>{
 const F=globalThis.PartyCore.festival,{len,clamp}=F;
 const {PI,cos,sin,hypot,sqrt}=Math,TAU=2*PI;
 const food=['🍳 EGG','🥒 PICKLE','🍅 TOMATO','🌽 CORN'];
 const span=[3.85,3.6,3.35,3.15,2.85,2.65,2.4,2.15];
 const unit=v=>clamp(v,0,1);
 const floating=(a,p)=>len(a.rafts[a.cue],p)<=a.radius;
 // A rounded rectangular circuit uses the available phone width without
 // ever clipping a platform or overlapping its neighbor in a twelve-way scrum.
 function location(a,k,t){
  const u=unit((t-a.start)/(a.span-.64));
  const angle=a.angle+k*PI/2+a.turn*u*(2-u);
  const c=cos(angle),s=sin(angle);
  return {x:2.96*c*sqrt(1+.9*s*s),z:2.10*s*sqrt(1+1.5*c*c)}
 }
 function serve(w){
  const a=w.play,stage=a.round=(a.round||0)+1;
  const rnd=i=>F.rand(a.recipe+stage*257+i*113);
  a.start=w.t;a.result=false;a.safe=0;
  a.span=span[stage-1];a.end=+(a.start+a.span).toFixed(2);a.next=+(a.end+.95).toFixed(2);
  // Each ingredient gets two turns. Do not reward camping on last turn's food.
  if(!a.bag?.length)a.bag=[0,1,2,3];
  const choices=a.bag.filter(k=>k!==a.cue);
  a.cue=choices[Math.floor(rnd(0)*choices.length)];a.bag.splice(a.bag.indexOf(a.cue),1);
  a.angle=stage===1?PI/4:a.angle+a.turn;
  a.turn=(rnd(2)<.5?-1:1)*[0,0,.45,.55,.68,.8,.91,1.02][stage-1];
  a.radius=1.42+.022*Math.min(10,Math.max(0,w.b.length-2))-.022*(stage-1)-.042*Math.max(0,stage-4);
  a.rafts=food.map((_,k)=>location(a,k,w.t));
  for(const p of w.b){
   p.pose=0;p.flash='';p.flashUntil=0;
   p.prize=0;p.wait=0;p.hit=0;p.dizzy=0;p.boost=0;p.guardUntil=0;
   p.bonk=false;p.scooped=false;p.rescueBy=0;p.blockUntil=0;p.guideUntil=0
  }
 }
 function before(w){
  const a=w.play;
  if(a.result){
   if(w.t>=a.next&&a.round<span.length)serve(w);
   return
  }
  if(!a.turn)return;
  const next=food.map((_,k)=>location(a,k,w.t));
  for(const p of w.b){
   if(p.left||p.shoveUntil>w.t)continue;
   // Move riders in the same frame as their raft. Let go of the stick
   // once aboard and the platform carries you along as the chef stirs.
   const j=a.rafts.findIndex(q=>len(p,q)<=a.radius);
   if(j<0)continue;
   p.x+=next[j].x-a.rafts[j].x;p.z+=next[j].z-a.rafts[j].z
  }
  a.rafts=next
 }
 // A saved Dash can be buffered as the player flies off the lit food.
 // Finish the entire shove and use normal movement to get back.
 // The shared skill handler has already checked and reset the cooldown
 // before calling skill. Only the pre-tap cues need to check it again.
 const recovering=(w,p)=>!!(p&&!p.left&&!p.out&&!w.play.result&&
  p.rescueBy>0&&p.rescueBy>=w.t&&w.play.end-Math.max(w.t,p.shoveUntil||0)>.10&&
  (p.shoveUntil>w.t||!floating(w.play,p)));
 const recoveryReady=(w,p)=>!p?.wait&&recovering(w,p);
 function skill(w,p){
  const a=w.play;
  if(recovering(w,p)){
   const slide=Math.max(0,(p.shoveUntil||0)-w.t);
   p.rescueBy=0;p.wait=1.5;p.boost=.37+slide;p.guideUntil=w.t+p.boost;
   p.scooped=true;
   F.say(w,p,'Recover!',.43);
   return
  }
  if(a.result||p.shoveUntil>w.t){p.wait=.06;return}
  p.wait=1.5;p.boost=.32;p.scooped=false;p.blockUntil=0;
  // A short hop helps thumbs land the last step. On the right slice,
  // tapping without steering keeps your footing and shoulder-checks a rival.
  const near=len(a.rafts[a.cue],p)<=a.radius+.9;
  p.guideUntil=near?w.t+.24:0;
  if(!near&&hypot(p.mx,p.mz)<=.1)F.say(w,p,'Steer!',.42);
  p.guardUntil=Math.max(p.guardUntil||0,w.t+.34)
 }
 function guide(w,p){
  const a=w.play;
  if(a.result)return;
  return {...a.rafts[a.cue],stop:a.radius*.79}
 }
 function rival(w,p){
  const a=w.play,holding=floating(a,p);
  // Let newcomers find their footing before the scrum widens.
  let target,best=holding?Math.min(1.66,1.19+.075*a.round):1.16;
  for(const q of w.b){
   if(p===q||q.left||q.out||q.dizzy||q.guardUntil>w.t||q.shoveUntil>w.t)continue;
   const d=len(p,q);
   if(d>best)continue;
   if(holding?!floating(a,q):(q.x-p.x)*p.vx+(q.z-p.z)*p.vz<0)continue;
   best=d;target=q
  }
  return target
 }
 function bump(w,p,q){
  const a=w.play,f=a.rafts[a.cue],on=floating(a,q);
  // The last four servings have increasingly powerful shoulder checks.
  // Aim past the rim so a wall cannot make a landed shove feel like a tap.
  const distance=on?2.4+.1*Math.max(0,a.round-4):1.7;
  let dir;
  // Glance off the pot wall rather than leaving a victim pinned right
  // against it. Prefer the line of impact whenever a straight shove works.
  if(on){
   const angle=Math.atan2(q.z-p.z,q.x-p.x);
   for(const shift of [0,.55,-.55,1.1,-1.1,1.6,-1.6,2.1,-2.1,PI]){
    const x=cos(angle+shift),z=sin(angle+shift);
    if(hypot(clamp(q.x+distance*x,-4.65,4.65)-f.x,clamp(q.z+distance*z,-3.4,3.4)-f.z)>a.radius+.46){
     dir=[x,z];break
    }
   }
  }
  if(!F.shove(w,p,q,{distance,dir,guard:1.02}))return;
  p.scooped=true;
  q.guideUntil=0;q.boost=0;
  if(on&&q.started){
   p.bonk=true;q.rescueBy=Math.round((w.t+.55)*20)/20;F.say(w,p,'Bop!',.39)
  }
 }
 function step(w){
  const a=w.play;
  if(a.result)return;
  F.separate(w,.77);
  // Neutral shoves land on the same tick for all seats. Simultaneous
  // dashes block each other. No phantom hits after the dunk is decided.
  if(w.t<a.end-.1)for(const p of w.b){
   if(p.left||!p.boost||p.scooped||p.shoveUntil>w.t)continue;
   const q=rival(w,p);
   if(q)bump(w,p,q);
   else if(!p.blockUntil&&floating(a,p)&&w.b.some(other=>
    other!==p&&!other.left&&other.boost&&other.guardUntil>w.t&&
    floating(a,other)&&len(other,p)<=Math.min(1.66,1.19+.075*a.round))){
    p.blockUntil=w.t+.56;F.say(w,p,'Blocked!',.56)
   }
  }
  if(w.t<a.end)return;
  a.result=true;
  for(const p of w.b){
   if(p.left)continue;
   p.dizzy=.91;p.vx=p.vz=p.boost=0;p.guideUntil=0;p.wait=.9;
   delete p.shoveUntil;
   p.prize=p.started&&floating(a,p)?2+Number(p.bonk):0;
   if(p.prize){
    p.dizzy=0;p.pose=1;p.score+=p.prize;a.safe++;
    F.say(w,p,p.bonk?'Bop! +3':'+2',.84)
   }else{
    p.hit=1;
    F.say(w,p,'Splosh!',.74)
   }
  }
 }
 function bot(w,p,i){
  const a=w.play;
  if(a.result||w.t-a.start<.54+.065*i)return [0,0,false];
  if((a.round*3+i*5)%9<2&&a.end-w.t>.38)return [0,0,false];
  const f=a.rafts[a.cue],angle=i*2.4;
  const x=f.x+.65*cos(angle)-p.x,z=f.z+.65*sin(angle)-p.z;
  // Once the rafts move, one CPU per turn can contest the spot near
  // the splash. A crowded raft should not stop it from taking a swing.
  if(floating(a,p)){
   const closing=a.round>4,remaining=a.end-w.t;
   const strike=(closing?.36:.63)+.33*F.rand(a.recipe+a.round*71+i*31);
   if(a.round>2&&(i+a.round)%3===1&&remaining<=strike&&remaining>.25&&rival(w,p))return [0,0,true];
   if(hypot(x,z)<.35)return [0,0,false]
  }
  return [1.5*x,1.5*z,false]
 }
 function banner(w){
  const a=w.play;
  const left=Math.max(0,a.end-(w.visualT??w.t)).toFixed(1);
  const hot=a.round===5&&w.t-a.start<1.1;
  return a.round+'/8 · '+food[a.cue]+' · '+(a.result?'SPLASH!':hot?'Power up!':left+'s')
 }
 function hint(w,i){
  const a=w.play,p=w.b[i];
  if(a.result)return p?p.prize===3?'Safe +2 · Bump +1':p.prize?'Safe! +2':a.round<8?'Splashed! Back next turn!':'Into the soup!':a.safe+' stayed afloat!';
  if(!p)return a.round>4?'Smaller slices · Stronger bumps!':'Ride the glowing slice. Dash to bump!';
  if(p.blockUntil>w.t)return 'Blocked! Stay on the slice!';
  if(recoveryReady(w,p))return 'Tap Recover to dash back!';
  if(p.boost&&p.scooped&&w.t-p.shoveAt<.93)return 'Let go to ride back!';
  if(!floating(a,p))return w.t-p.shoveAt<.64?'Bumped! Run back!':'Steer to '+food[a.cue]+'!';
  if(!p.started)return 'Tap Dash to claim your spot!';
  if(!p.wait&&rival(w,p))return a.end-w.t>.94?'Save Dash for a late bump!':'Tap Dash to bump!';
  return a.round>4&&!p.wait?'Dash to block a bump!':a.turn?'Let go to ride!':'Stay here!'
 }
 function dip(a,t){
  if(!a.result)return 0;
  const d=t-a.end;
  return Math.min(unit(d/.20),unit((.95-d)/.26))
 }
 const lowMotion=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 // Lift the called raft clear of the broth, then ease it back in before
 // the next order. Both the rider and the mesh use the same waterline.
 const buoyancy=(a,t)=>.117*unit((t-a.start)/.26)*unit((a.next-t)/.28);
 // Keep the deck under the feet while afloat. Splash, sink past the broth,
 // then arc back up from the exact point of the miss before the next order.
 function height(w,p){
  const a=w.play,t=w.visualT??w.t,d=t-a.end;
  if(a.result){
   if(p.prize)return .17+buoyancy(a,t)+.30*sin(PI*unit(d/.88));
   return .10-1.55*dip(a,t)+.49*sin(PI*unit((d-.56)/.39))
  }
  if(floating(a,p))return .16+buoyancy(a,t);
  return a.rafts.some(q=>len(p,q)<=a.radius)?.16:.035
 }
 F.add(42,{
  title:'Floor Is Soup',kind:'solo',action:(w,i)=>recoveryReady(w,w.b[i])?'Recover':'Dash',seconds:32,
  inRange(w,i){
   const p=w.b[i];
   return recoveryReady(w,p)||!!(p&&!p.left&&!p.wait&&!p.dizzy&&!w.play.result&&
    w.play.end-w.t>.15&&w.play.end-w.t<=.94&&floating(w.play,p)&&rival(w,p))
  },
  short:'Ride the glowing food. Dash to knock rivals off or block a hit!',
  lesson:()=>({goal:'Ride the glowing food!',
   how:'Steer to the lit slice. Let go to ride. Dash to bump or block, or save it to Recover!',
   points:'Stay on +2. Bump a rival there for +1 more. Bumps get stronger after turn 4.'}),
  init(w){w.play.recipe=Math.floor(F.rand(w.seed+47)*65536);serve(w)},
  before,guide,skill,step,bot,banner,hint,height,
  speed:(w,p)=>w.play.result?0:p.boost?8.4:5.15,
  art:kitchen,fallback:flat,hud
 });
 const edge=[0xcc7331,0x027450,0xac143d,0xe26a16];
 const flesh=[0xfff4d7,0xb9ec53,0xff4b49,0xffce2a];
 // Four food cross sections. Small details sit below the foot line, so even
 // the yolk or an end kernel never swallows the local player's feet.
 function slice(node,k,A){
  const {oval,mesh,cyl,batchParts}=A;
  mesh(node,cyl,edge[k],0,.012,0,1,.204,1,1);
  mesh(node,cyl,flesh[k],0,.104,0,.948,.044,.948);
  const dot=(color,x,z,r,h,d,ang=0)=>{
   oval(node,color,x,.128,z,r,h,d,1).rotation.y=ang
  };
  if(k===0){
   for(let i=0;i<9;i++){
    const angle=TAU*i/9;
    dot(i%3===0?0xffebbe:0xfff9e6,.673*cos(angle),.673*sin(angle),.26,.022,.26)
   }
   dot(0xffa511,0,0,.53,.084,.50);dot(0xffd91c,-.03,-.024,.477,.1,.445);
   oval(node,0xfff7b7,-.23,.222,-.14,.130,.014,.054,1).rotation.y=-.47;
   for(let i=0;i<8;i++){
    const a=TAU*i/8;
    dot(i%2?0x653347:0x1fa344,.718*cos(a),.718*sin(a),.039,.028,.018,a)
   }
  }else if(k===1){
   // Rippled pickle skin, with three fans of little ivory seeds.
   for(let i=0;i<21;i++){
    const angle=TAU*i/21;
    dot(i%3?0x279a29:0x51bb2e,.907*cos(angle),.907*sin(angle),.102,.038,.101)
   }
   dot(0xddff91,0,0,.715,.028,.715);
   for(let i=0;i<3;i++){
    const a=TAU*i/3;
    for(let j=-1;j<=1;j++){
     const b=a+j*.46;
     oval(node,0xfff7be,.41*cos(b),.163,.41*sin(b),.145,.029,.072,1).rotation.y=-b
    }
   }
  }else if(k===2){
   for(let j=0;j<5;j++){
    const a=TAU*j/5;
    dot(0xd31d3a,.55*cos(a),.55*sin(a),.252,.019,.294,-a);
    for(let i=-1;i<2;i++){
     const b=a+.271*i;
     oval(node,0xffcd6a,.61*cos(b),.158,.61*sin(b),.081,.029,.047,1).rotation.y=-b
    }
    dot(0xff9781,.301*cos(a-.64),.301*sin(a-.64),.24,.023,.09,-a+.64)
   }
   dot(0xff9981,0,0,.24,.04,.24)
  }else{
   // Three rows of sweetcorn around a pale pith.
   dot(0xfff2a3,0,0,.335,.04,.335);
   for(let j=0;j<3;j++){
    const radius=.39+j*.219,count=10+j*4;
    for(let i=0;i<count;i++){
     const a=TAU*(i+.42*j)/count;
     dot([0xffd91d,0xffb724,0xffed54][(j+i*2)%3],radius*cos(a),radius*sin(a),.124,.061,.144,-a)
    }
   }
  }
  batchParts(node)
 }
 function kitchen(root,A){
  const {T,group,mat,mesh,box,oval,ring,cyl,arc,batchParts}=A;
  const still=lowMotion(),pot=group(root),contact=F.stageCues(root,A,42,36);
  const cream=mat(0xfff5c5,-1),mint=mat(0x35fffa,-1),ink=mat(0x401057,-1);
  // Rounded rectangular enamel casserole. Leave the rim low on the camera
  // side and tuck the handles in at the corners, inside the phone frustum.
  function layer(width,depth,top,h,r,color){
   const w=width/2,d=depth/2,q=new T.Shape();
   q.moveTo(-w+r,-d);q.lineTo(w-r,-d);q.quadraticCurveTo(w,-d,w,-d+r);
   q.lineTo(w,d-r);q.quadraticCurveTo(w,d,w-r,d);
   q.lineTo(-w+r,d);q.quadraticCurveTo(-w,d,-w,d-r);
   q.lineTo(-w,-d+r);q.quadraticCurveTo(-w,-d,-w+r,-d);
   const geo=new T.ExtrudeGeometry(q,{depth:h,steps:1,bevelSize:.047,bevelThickness:.047,bevelSegments:3,curveSegments:7});
   mesh(pot,geo,color,0,top-h-.047,0).rotation.x=-PI/2
  }
  layer(10.02,7.74,-.14,.65,1.2,0x3c144e);
  layer(10.22,7.94,-.01,.52,1.12,0x2851ab);
  layer(10.31,8.05,.052,.21,1,0x27adcf);
  layer(10.31,8.05,.085,.066,1,0xffebb0);
  layer(10.12,7.85,.097,.06,.93,0x673350);
  // Broth is the depth mask. Lower all solid layers under it so rafts
  // vanish cleanly without leaving a shape above the submerged ingredients.
  layer(9.91,7.64,.109,.045,.89,0xe55922);
  pot.position.y=-.145;
  for(const side of [-1,1]){
   for(const z of [-1,1]){
    const x=side*4.31;
    oval(pot,0xffd97f,x,.105,z*3.8,.119,.082,.118,1);
    oval(pot,0xfff9e8,x-.026,.168,z*3.76,.078,.025,.045)
   }
   for(const x of [-1,1]){
    const dx=side*4.92,z=x*2.32;
    arc(pot,0x19387a,[[dx,.06,z-.48],[side*5.22,.25,z-.38],[side*5.22,.25,z+.38],[dx,.06,z+.48]],.105);
    box(pot,0x27e1e1,side*5.21,.26,z,.201,.212,.69,1)
   }
  }
  // Pools of chili oil and tiny scallion curls. Keep the broth a different
  // hue from the four targets and never put scenery over a safe landing.
  for(let j=0;j<60;j++){
   const x=9.24*(F.rand(36+j)-.5),z=7.03*(F.rand(820+j)-.5);
   const r=.09+.16*F.rand(320+j);
   oval(pot,[0xff8f27,0xfe7622,0xad3625][j%3],x,.109,z,r,.009,r*.83);
   if(j%4===0){
    mesh(pot,cyl,0x67c33e,x,.126,z,.103,.024,.103);
    mesh(pot,cyl,0xf4f876,x,.141,z,.066,.009,.066)
   }else if(j%3===1){
    box(pot,0x6ca62e,x,.13,z,.061,.029,.205).rotation.y=j*1.43
   }
  }
  // Give the pot weight on a butcher-block counter. Keep the setting
  // behind the broth and leave the two hand-grips clear on narrow screens.
  for(let j=-6;j<=6;j++){
   const z=1.12*j;
   box(pot,[0x985237,0xb66a40,0xab6039][(j+6)%3],0,-.98,z,26,.19,1.119);
   box(pot,0x743547,0,-.882,z+.537,26,.009,.043);
   box(pot,0xcf8152,0,-.882,z-.52,26,.009,.036)
  }
  box(pot,0x632543,.058,-.865,.14,10.13,.031,7.97);
  // Folded check towel and a carved wooden spoon.
  box(pot,0x354470,-6.5,-.85,.2,2.53,.053,5.73);
  for(let i=-2;i<=2;i++)for(let j=-5;j<=5;j++)
   box(pot,[0x4677a1,0x669fba,0xa8c8c9][(i&1)+(j&1)],-6.5+.5*i,-.817,.2+.51*j,.5,.03,.51);
  for(let j=-1;j<=1;j+=2)box(pot,0xbce1da,-6.5,-.79,.2+2.74*j,2.5,.055,.071);
  box(pot,0x7d3b2d,-6.10,-.716,.65,.217,.155,3.3).rotation.y=.17;
  box(pot,0xe29352,-6.13,-.631,.65,.105,.026,3.27).rotation.y=.17;
  oval(pot,0xd5783a,-6.44,-.656,-1.33,.52,.177,.704);
  oval(pot,0x8c3e2a,-6.44,-.596,-1.33,.387,.153,.523);
  oval(pot,0xbb592d,-6.42,-.562,-1.29,.297,.127,.43);
  // Sliced carrots and chives on the prep side.
  for(let j=0;j<3;j++){
   const x=5.88+.55*(j%2),z=-1.56+.44*j,y=-.8+.105*j;
   mesh(pot,cyl,0xe67b22,x,y,z,.37,.13,.37);
   mesh(pot,cyl,0xffb246,x,y+.07,z,.293,.019,.293);
   mesh(pot,cyl,0xf39125,x,y+.083,z,.155,.011,.155);
   box(pot,0x598b36,x,-.78,z+2,.116,.137,1.32+.13*j).rotation.y=.67
  }
  batchParts(pot);
  const rafts=food.map((_,k)=>{
   const o=group(root);
   slice(o,k,A);
   return o
  });
  // A visible waterline, a shadow on the broth and widening surface
  // rings expose the height difference well before the other slices sink.
  const disc=new T.CircleGeometry(1,52),rippleGeo=new T.RingGeometry(.96,1,52);
  const tint=color=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false});
  const water=food.map((_,k)=>{
   const shade=mesh(root,disc,tint(0x6c1607),0,-.006,0);
   const ripple=mesh(root,rippleGeo,tint(0xfff6aa),0,.005,0);
   shade.name='Raft shadow '+k;ripple.name='Splash ring '+k;
   shade.rotation.x=ripple.rotation.x=-PI/2;shade.renderOrder=-2;
   return {shade,ripple}
  });
  // Two white wakes trail the real path of the moving safe raft.
  const wake=group(root);
  wake.name='Raft wake';
  const swash=new T.RingGeometry(.97,1,44,1,-.82,1.64);
  for(let j=0;j<2;j++){
   const arc=mesh(wake,swash,tint(0xffefa3),0,.004,0);
   arc.rotation.x=-PI/2;
   arc.material.opacity=j?.43:.84
  }
  // A high-contrast double lip and four bouncing arrows keep the target
  // readable even when everyone is covering its face.
  const focus=group(root);
  ring(focus,ink,0,.117,0,1.008,.081);
  ring(focus,mint,0,.176,0,1.003,.054);
  const pulse=ring(focus,cream,0,.203,0,.985,.028);
  const marks=group(focus);
  for(let i=0;i<4;i++){
   const a=TAU*i/4+.48;
   for(const sign of [-1,1]){
    const j=a+sign*.064;
    const m=box(marks,cream,1.139*cos(j),.158,1.139*sin(j),.208,.069,.092);
    m.rotation.y=-a-sign*.78
   }
  }
  batchParts(marks);
  // Pooled drops and steam bubbles, including simultaneous 12-person
  // splash crowns. Reuse one transform and a single instanced draw.
  const n=35,m=12*8+3*12;
  const bubbles=new T.InstancedMesh(new T.SphereGeometry(1,9,6),mat(0xffffff,1),n+m);
  // Soft translucent steam rises just beyond the two far corners.
  const steam=new T.InstancedMesh(bubbles.geometry,tint(0xffeed0),12);
  steam.name='Corner steam';steam.material.opacity=.21;steam.frustumCulled=false;
  steam.visible=!still;root.add(steam);
  const pose=new T.Object3D(),color=new T.Color();
  for(let i=0;i<n+m;i++)bubbles.setColorAt(i,color.set([0xffd461,0xff8a39,0xffb94d,0xffed98][i%4]));
  bubbles.frustumCulled=false;root.add(bubbles);
  const seeds=Array.from({length:n},(_,i)=>({
   x:9.24*(F.rand(i+144)-.5),z:6.99*(F.rand(i+820)-.5),sz:.05+.087*F.rand(i+792),rate:.64+.56*F.rand(i+76)
  }));
  function bead(i,x,y,z,r,s){
   pose.position.set(x,y,z);pose.scale.set(r,s,r);
   pose.updateMatrix();bubbles.setMatrixAt(i,pose.matrix)
  }
  return (w,t)=>{
   const a=w.play,now=w.visualT??w.t,age=now-a.end;
   if(still)t=0;
   const hurry=unit(1+age),sink=dip(a,now),lift=buoyancy(a,now);
   if(!still){
    for(let j=0;j<12;j++){
     const side=j<6?-1:1,u=(j/6+now*.49+.21*side+2)%1;
     // Boil over on the fifth serving, with a single plume on each
     // side of the pot. Reuse the steam so the crowd stays unobscured.
     const heat=a.round===5?sin(PI*unit((now-a.start)/1.08)):0;
     const r=(.19+.22*heat)*sin(PI*u);
     pose.position.set(side*(4.41+.33*u+.12*sin(u*7)),.03+(1.31+heat*1.12)*u,-3.19-.15*u);
     pose.scale.set(r,1.21*r,r);pose.updateMatrix();steam.setMatrixAt(j,pose.matrix)
    }
    steam.instanceMatrix.needsUpdate=true
   }
   let count=n;
   contact.begin();
   wake.visible=false;
   for(let k=0;k<rafts.length;k++){
    const o=rafts[k],q=location(a,k,now),on=k===a.cue;
    const rise=on&&a.result?.09*sin(PI*unit(age/.87)):0;
    const wave=still?0:.015*sin(t*4+k*1.6),y=wave+(on?lift+rise:-sink*.88);
    o.position.set(q.x,y,q.z);o.scale.set(a.radius,1,a.radius);
    o.rotation.x=on||still?0:sin(t*12+k)*hurry*.049+sink*.27;
    const {shade,ripple}=water[k];
    shade.visible=on||sink<.59;
    shade.position.set(q.x,-.006,q.z+(on?.136:.081));
    shade.scale.setScalar(a.radius*(on?1.078:1.039));
    shade.material.opacity=on?.59:.41*unit(1-sink*2);
    const splash=unit(age/.66);
    // Keep the warning for reduced motion as a steady rim without
    // the motion or spray. It must still signal which decks will sink.
    ripple.visible=!on&&(a.result?!still&&age<.66:hurry>0);
    if(ripple.visible){
     ripple.position.set(q.x,.005,q.z);
     ripple.scale.setScalar(a.radius+(still?.08:a.result?.08+.41*splash:.067+.044*sin(t*14+k)));
     ripple.material.opacity=still?.78:a.result?.95*(1-splash):hurry*.96
    }
    if(on){
     // Shadows drawn on the broth disappear below this raised target.
     // Place a compact one at the food surface for each rider and
     // tighten it during a victory hop.
     for(const p of w.b){
      if(p.left||len(p,q)>a.radius||a.result&&!p.prize)continue;
      const r=(w.b.length>7?.38:.46)*(1-.29*rise/.09);
      contact.shadow(p.x,y+.209,p.z,r,.68*r)
     }
     focus.position.copy(o.position);focus.scale.copy(o.scale);
     pulse.scale.setScalar(.99+.034*sin(t*(6+hurry*8)));
     marks.scale.setScalar(1+.044*sin(t*7));
     pulse.material=hurry>.55?cream:mint;
     if(a.turn&&now>a.start){
      const trail=location(a,k,now-.28);
      const speed=unit(len(trail,q)*2.3);
      if(speed>.025){
       wake.visible=true;wake.position.set(q.x,0,q.z);
       wake.rotation.y=Math.atan2(q.z-trail.z,trail.x-q.x);
       wake.children.forEach((arc,j)=>{
        arc.scale.setScalar(a.radius+.082+(still?.6:speed)*(.067+.136*j));
        arc.material.opacity=(j?.49:.87)*(still?.6:speed)
       })
      }
     }
    }else if(!still&&hurry>0&&age<.53){
     // Fizz only at the rims that will sink. Stay low until the dunk,
     // then break into a ring of drops even if nobody is standing here.
     for(let j=0;j<12;j++){
      const theta=TAU*j/12+.41*k,u=unit((age-.026*(j%3))/.467);
      const d=a.radius+.062+.196*u,x=q.x+d*cos(theta),z=q.z+d*sin(theta);
      if(Math.abs(x)>4.91||Math.abs(z)>3.77)continue;
      const peak=sin(PI*u);
      const r=.078*(1-u)*hurry*(1+.31*sin(t*11+j));
      bead(count++,x,.018+.074*hurry+.57*peak,z,r,r*(1.13+.61*peak))
     }
    }
   }
   for(let i=0;i<n;i++){
    const b=seeds[i],phase=(i*.475+t*b.rate)%1,r=b.sz*sin(PI*phase);
    const hidden=sink<.5&&a.rafts.some(f=>len(f,b)<a.radius+.08);
    bead(i,b.x,-.028+Math.max(0,phase-.8)*.65,b.z,hidden?0:r,hidden?0:r)
   }
   if(!still&&a.result&&age>=.05&&age<.91)for(const p of w.b){
    if(p.prize||p.left)continue;
    for(let j=0;j<8;j++){
     const u=unit((age-.05-j%3*.03)/.715);
     const dx=.23+u*.86,phi=TAU*j/8+.32;
     const r=(.06+.04*(j%2))*sin(PI*u);
     bead(count++,p.x+cos(phi)*dx,4*u*(1-u)*(.67+(j%3)*.18),p.z+sin(phi)*dx,r,r*1.62)
    }
   }
   contact.finish();
   bubbles.visible=!still;bubbles.count=count;bubbles.instanceMatrix.needsUpdate=true
  }
 }
 // Only the local player sees an approach pointer. It stops at the edge
 // rather than crossing the crowd. All screens see the matching food badge.
 function hud(w,i,{ctx:c,project}){
  const a=w.play,now=w.visualT??w.t,f=location(a,a.cue,now),p=w.b[i];
  const [x,y,u]=project(f.x,f.z,.19+buoyancy(a,now));
  // Keep one shared outline through a crowd. Leave gaps at the poles
  // for the food badge and the local player's approach arrow.
  if(!a.result&&w.b.length>4){
   const rx=a.radius*u,ry=Math.abs(project(f.x,f.z+a.radius,.19+buoyancy(a,now))[1]-y);
   c.save();c.lineCap='round';c.beginPath();
   for(let j=0;j<4;j++){
    const a=(j+.5)*PI/2;
    c.moveTo(x+rx*cos(a-.23),y+ry*sin(a-.23));
    c.ellipse(x,y,rx,ry,0,a-.23,a+.23)
   }
   c.strokeStyle='#300d50';c.lineWidth=clamp(.105*u,3,8);c.stroke();
   c.strokeStyle='#83ffff';c.lineWidth=clamp(.055*u,1.65,4);c.stroke();c.restore()
  }
  // The last second plays out at the rim, where everyone is looking.
  // Neither the arc nor the block marker modifies the scoring clock.
  if(!a.result&&a.end-now<=1&&now<a.end){
   const rx=a.radius*u,ry=Math.abs(project(f.x,f.z+a.radius,.19+buoyancy(a,now))[1]-y);
   c.save();c.lineCap='round';
   c.beginPath();c.ellipse(x,y,rx,ry,0,-PI/2,TAU*(a.end-now)-PI/2);
   c.strokeStyle='#451746';c.lineWidth=clamp(.14*u,4,10);c.stroke();
   c.strokeStyle=a.end-now<=.35?'#ff7952':'#ffeb44';c.lineWidth=clamp(.082*u,2,6);c.stroke();c.restore()
  }
  for(const player of w.b)if(!player.left&&!a.result&&player.blockUntil>now){
   const [cx,cy]=project(player.x,player.z,.42);
   const r=u*(lowMotion()?.62:.72-.28*(player.blockUntil-now));
   c.beginPath();c.arc(cx,cy,r,0,TAU);
   c.strokeStyle='#102967';c.lineWidth=Math.max(4,u*.12);c.stroke();
   c.strokeStyle='#79faff';c.lineWidth=Math.max(2,u*.066);c.stroke();
   if(!lowMotion()){
    // The shield throws little broth droplets outwards. No extra
    // collisions or changes to the dash trajectory.
    const t=unit(1-(player.blockUntil-now)/.56);
    c.save();c.globalAlpha=1-t*t;c.beginPath();
    for(let j=0;j<6;j++){
     const angle=TAU*j/6;
     for(const k of [0,.22]){
      const d=r+u*(.04+k+.48*t);
      c[k?'lineTo':'moveTo'](cx+d*cos(angle),cy+d*sin(angle)-.21*u*sin(PI*t))
     }
    }
    c.strokeStyle='#13568e';c.lineWidth=Math.max(4,u*.116);c.stroke();
    c.strokeStyle='#fff795';c.lineWidth=Math.max(2,u*.068);c.stroke();
    c.restore()
   }
  }
  if(p&&!a.result&&len(p,f)>a.radius+.28){
   const [px,py]=project(p.x,p.z,.25);
   const dx=x-px,dy=y-py,L=hypot(dx,dy);
   c.lineJoin='round';c.lineCap='round';
   for(let j=0;j<2;j++){
    const k=(.69+j*.30)*u;
    if(k>=L-.3*u)continue;
    const ex=px+dx*k/L,ey=py+dy*k/L;
    c.beginPath();
    c.moveTo(ex-(dx-dy)*u*.14/L,ey-(dy+dx)*u*.14/L);
    c.lineTo(ex,ey);
    c.lineTo(ex-(dx+dy)*u*.14/L,ey-(dy-dx)*u*.14/L);
    c.strokeStyle='#381046';c.lineWidth=Math.max(4,.142*u);c.stroke();
    c.strokeStyle='#92fffc';c.lineWidth=Math.max(2,.072*u);c.stroke()
   }
  }
  if(a.result)return;
  const z=f.z>1?-1:1;
  const [cx,cy]=project(f.x,f.z+z*(a.radius+.095),.28+buoyancy(a,now));
  const r=Math.max(11,.324*u);
  c.beginPath();c.arc(cx,cy,r,0,TAU);
  c.fillStyle='#300d50';c.fill();c.strokeStyle='#70ffff';c.lineWidth=Math.max(2,.054*u);c.stroke();
  c.font='bold '+r*1.25+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle='#fff';
  c.fillText(food[a.cue].split(' ')[0],cx,cy+.04*r)
 }
 function flat(c,w,project){
  const a=w.play,now=w.visualT??w.t,sink=dip(a,now);
  const [x,y,u]=project(0,0);
  const spot=(px,py,r,color)=>{
   c.beginPath();c.ellipse(px,py,r,.86*r,0,0,TAU);c.fillStyle=color;c.fill()
  };
  c.fillStyle='#295594';c.fillRect(x-5.17*u,y-3.44*u,10.34*u,6.88*u);
  c.fillStyle='#ffefab';c.fillRect(x-5.09*u,y-3.34*u,10.18*u,6.68*u);
  c.fillStyle='#e55922';c.fillRect(x-4.99*u,y-3.26*u,9.98*u,6.52*u);
  if(!lowMotion())for(let j=0;j<32;j++){
   const x=(F.rand(63+j)-.5)*9.44,z=(F.rand(80+j)-.5)*7.16;
   const [bx,by]=project(x,z);
   spot(bx,by,(.108+.055*sin(now*4+j))*u,j%3?'#ff9d42':'#ffe791')
  }
  c.textAlign='center';c.textBaseline='middle';
  for(let k=0;k<food.length;k++){
   const q=location(a,k,now),on=k===a.cue,[px,ground]=project(q.x,q.z);
   const py=ground-.62*u*(on?buoyancy(a,now)+.129:.082-sink*.43);
   const r=a.radius*u*(on?1:1-sink);
   if(r<u*.12)continue;
   spot(px,ground+.074*u,r+.095*u,'#6b1d1696');
   if(!on&&now>a.end-1&&now<a.end+.56){
    const warn=unit(now-a.end+1),wave=unit((now-a.end)/.56);
    const d=(a.radius+.079+.33*wave)*u;
    c.beginPath();c.ellipse(px,ground,d,.86*d,0,0,TAU);
    c.strokeStyle='#fff5a7';c.lineWidth=.06*u*warn*(1-wave);c.stroke()
   }
   spot(px,ground,r,on?'#225a64':'#713622');
   if(on){
    spot(px,py,r+.112*u,'#321550');spot(px,py,r+.07*u,'#73ffff')
   }
   spot(px,py,r,'#'+edge[k].toString(16).padStart(6,'0'));
   spot(px,py,r*.93,'#'+flesh[k].toString(16));
   c.font='bold '+r+'px system-ui';c.fillText(food[k].split(' ')[0],px,py)
  }
  if(!lowMotion()&&a.result&&sink>0)for(const p of w.b){
   if(p.left||p.prize)continue;
   const [px,py]=project(p.x,p.z);
   for(let j=0;j<8;j++){
    const theta=j*TAU/8;spot(px+.73*cos(theta)*u,py+.63*sin(theta)*u,.112*u*sink,'#ffe07a')
   }
  }
 }
})();
