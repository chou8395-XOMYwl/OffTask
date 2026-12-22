// Cookie Crusher • eight quick batches on the shared 50 ms room clock.
// The floor, the openings in the descending sheet and the rules all read
// the same {x,z,r} circles. A player's feet decide whether they get hit.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{hypot,sin,cos,PI}=Math,TAU=2*PI;
 const times=[4.25,3.8,3.45,3.1,2.8,2.55,2.3,2.05];
 // Let people spread out on the first two presses, then bring the flour
 // burst to full width. Both renderers draw the actual contact radius.
 const reach=w=>Math.min(1.45,.8+.2*w.play.round);
 const unit=v=>F.clamp(v,0,1),round=t=>Math.round(t*20)/20;
 const inside=(f,p)=>F.len(f,p)<=f.r;
 const cover=(a,p)=>a.holes.find(f=>inside(f,p));
 // The press measures feet at contact. Every green pad scores 10–20,
 // independent of size, seat and arrival time. The innermost dot is
 // exactly the area worth 20. Equal landings can still share a win.
 const icingScore=(f,p)=>10+Math.round(10*unit(1-(F.len(f,p)/f.r)**2));
 const rings=[Math.sqrt(.55),.5,Math.sqrt(.05)];
 // On the last batch a gold star circles inside the open cutter, then
 // settles for the last 550 ms. Both the floor cue and the scoring check
 // use the same position, including on a delayed client.
 function sweet(a,t){
  const f=a.holes[0],u=unit((t-a.start)/(a.span-.55));
  const angle=a.recipe+PI*a.side*u*(2-u);
  return {x:f.x+f.r*.37*cos(angle),z:f.z+f.r*.37*sin(angle),r:f.r*.53}
 }
 const safe=(w,p)=>!!(p&&!p.left&&(w.play.result?p.prize:cover(w.play,p)));
 const nearest=(a,p)=>a.holes.reduce((f,g)=>F.len(g,p)<F.len(f,p)?g:f);
 function batch(w){
  const a=w.play,n=w.b.filter(p=>!p.left).length,i=a.round=(a.round||0)+1;
  const rand=k=>F.rand(a.recipe+137*i+19*k);
  a.start=w.t;a.span=times[i-1];a.end=round(w.t+a.span);a.next=round(a.end+.9);
  a.result=false;a.safe=0;
  // Let everyone learn the landing. Later batches bring rivals together,
  // with one big shared opening for the last scramble.
  const side=a.side=a.side?-a.side:rand(0)<.5?1:-1;
  const three=n>4&&i<=2;
  const one=n<=4&&(i===4||i===6);
  const pair=i===3?[[-1.86,0],[1.86,0]]:
   i===5?[[0,-1.91],[0,1.91]]:i===6?[[-2.62,0],[2.62,0]]:
   [[-2.42,-1.68*side],[2.42,1.68*side]];
  const slots=i===8?[[rand(8)*1.2-.6,side*.54]]:
   three?[[-3,1.72*side],[0,-1.72*side],[3,1.72*side]]:
   one?[[(1.91+.3*rand(4))*(i===6?1:side),1.6*side]]:pair;
  const r=i===8?1.12+.038*n:1.38+.012*n-.055*(i-1);
  a.holes=slots.map(([x,z])=>({x,z,r}));
  for(const p of w.b){
   p.pose=p.wait=p.prize=p.dizzy=p.air=p.squash=p.boost=0;
   p.star=p.puff=false;p.guardUntil=p.guideUntil=0;p.bumpFrom=0
  }
 }
 function init(w){
  w.play.recipe=w.seed%9973;
  batch(w)
 }
 function before(w){
  const a=w.play;
  if(a.result&&w.t>=a.next&&a.round<times.length)batch(w)
 }
 function action(w,i){
  const p=w?.b[i];
  if(!p)return 'Dash';
  if(w.play.result)return p.prize?'+'+p.prize:'Splat!';
  return safe(w,p)?'Bump':'Dash'
 }
 const canReach=(w,p,f)=>w.play.round<=2||w.t-p.shoveAt<.8||F.len(f,p)<=f.r+.8;
 function skill(w,p){
  if(w.play.result){p.wait=0;return}
  if(!safe(w,p)){
   // Guide the first two drops and help anyone recovering from a bump.
   // After that a neutral dash helps with the final step into green.
   // Accept an immediate recovery tap while sliding out of a hole.
   const slide=Math.max(0,(p.shoveUntil||0)-w.t);
   p.wait=.62;p.boost=.32+slide;
   const f=nearest(w.play,p);
   const assist=canReach(w,p,f),neutral=hypot(p.mx,p.mz)<=.1;
   p.guideUntil=neutral?w.t+(assist?1.4:.08)+slide:0;
   if(neutral&&!assist)F.say(w,p,'Steer!',.42);
   return
  }
  if(p.shoveUntil>w.t){p.wait=0;return}
  p.guideUntil=p.boost=0;p.wait=1.05;p.puff=true;p.burst=w.t
 }
 function guide(w,p){
  const f=nearest(w.play,p);
  // Teach on the opening drops. After that a neutral recovery dash
  // still reaches green, but steering earns the bright center.
  if(F.len(f,p)>(w.play.round<=2?.32:f.r*.93))return f
 }
 const nearby=(w,p,q)=>p!==q&&!q.left&&!q.out&&!(q.guardUntil>w.t)&&F.len(p,q)<=reach(w);
 // Resolve all flour puffs as one event. Clashing bumps block each other,
 // and simultaneous hits from several sides can never stack their force.
 function puffs(w){
  const wave=w.b.filter(p=>p.puff&&!p.left);
  if(!wave.length)return;
  for(const q of w.b){
   if(q.puff)continue;
   let x=0,z=0,from,best=Infinity;
   for(const p of wave){
    if(!nearby(w,p,q))continue;
    const d=F.len(p,q);
    x+=q.x-p.x;z+=q.z-p.z;
    if(d<best){best=d;from=p}
   }
   if(from&&hypot(x,z)>.001&&C.shove(w,from,q,{dir:[x,z],distance:1.58,guard:.82})){
    const hole=cover(w.play,q);
    q.bumpFrom=hole?icingScore(hole,q):0;
    q.guideUntil=q.boost=0
   }
  }
  for(const p of wave){
   p.puff=false;p.guardUntil=w.t+.24;
   if(wave.some(q=>q!==p&&F.len(p,q)<=reach(w)))F.say(w,p,'Block!',.32)
  }
 }
 function step(w){
  const a=w.play;
  if(a.result){
   if(Math.abs(w.t-a.end-.45)<.01)for(const p of w.b)if(!p.prize&&!p.left)p.air=.34;
   return
  }
  F.separate(w,.69);
  if(w.t<a.end){puffs(w);return}
  a.result=true;
  const star=a.round===8?sweet(a,a.end):null;
  let best=Infinity;
  if(star)for(const p of w.b){
   if(!p.left&&p.started&&inside(star,p))best=Math.min(best,F.len(p,star))
  }
  for(const p of w.b){
   if(p.left)continue;
   const hole=p.started&&cover(a,p);
   // Stop a late shove at the exact footprint used to award the point.
   delete p.shoveUntil;
   p.puff=false;p.vx=p.vz=p.wait=p.guideUntil=p.boost=0;
   if(hole){
    p.star=!!star&&inside(star,p)&&F.len(p,star)<=best+.025;
    a.safe++;p.prize=icingScore(hole,p)+(p.star?10:0);
    p.score+=p.prize;p.pose=1;p.hit=p.squash=0;
    F.say(w,p,(p.star?'★ +':'+')+p.prize,.78)
   }else{
    p.squash=.48;p.dizzy=.48;p.hit=.88;
    F.say(w,p,p.started?'Splat!':'Move!',.63)
   }
  }
 }
 function bot(w,p,i){
  const a=w.play,v=a.end-w.t;
  if(a.result||w.t-a.start<.34+.12*(i%5))return [0,0,false];
  const f=nearest(a,p),id=a.recipe+97*i+941*a.round;
  // Vary the timing of rival bumps so a player can learn to block one
  // without repeated taps automatically winning every clash.
  if(F.rand(id)<.18&&v>.43)return [0,0,false];
  const angle=2.39*i,offset=f.r*.31;
  const bump=a.round>1&&inside(f,p)&&F.rand(id+1)<.53&&v<.22+.67*F.rand(id+2)&&v>.14&&w.b.some(q=>nearby(w,p,q));
  return [1.24*(f.x+offset*cos(angle)-p.x),1.24*(f.z+offset*sin(angle)-p.z),bump]
 }
 function hint(w,i){
  const a=w.play,p=w.b[i];
  if(a.result&&!p){
   const high=Math.max(0,...w.b.map(q=>q.left?0:q.prize));
   return high?a.safe+' saved · Best +'+high:'Splat! Nobody made it!'
  }
  if(a.result){
   if(!p.started)return 'Move or tap to play!';
   if(p.star)return 'Star! +'+p.prize;
   const bumped=w.t-p.shoveAt<1.4&&p.bumpFrom>p.prize;
   if(bumped)return 'Bumped · +'+p.bumpFrom+' → +'+p.prize;
   if(p.prize)return (p.prize===20?'Center!':p.prize>=18?'Near center':'Edge')+' +'+p.prize;
   return a.round===8?'Splat!':'Splat! Back up you go!'
  }
  const hole=p&&!p.left&&cover(a,p);
  if(a.round===8&&(!p||hole))return 'Closest inside gold gets +10!';
  if(!p)return 'Edge +10 · Bright center +20';
  if(!hole){
   if(!canReach(w,p,nearest(a,p)))return 'Steer to green · Dash for speed!';
   if(p.guideUntil>w.t)return 'Dashing to safety!';
   return p.wait>.1?'Run back to green!':'Steer or tap Dash to reach green!'
  }
  if(!p.started)return 'Tap Bump or move to play!';
  const value=icingScore(hole,p),preview='Safe +'+value+' · ';
  if(!p.wait&&w.b.some(q=>nearby(w,p,q)))return preview+(a.end-w.t<.8?'Bump now!':'Bump rivals out!');
  return preview+(value===20?'Hold the center!':'Center for +20!')
 }
 function banner(w){
  const a=w.play,left=Math.max(0,a.end-(w.visualT??w.t));
  return a.round+'/8 · '+(a.round===8&&!a.result?'Star +10 · ':'')+(a.result?'WHOMP!':(left<.65?'DROP! ':'Drop in ')+left.toFixed(1)+'s')
 }
 F.add(40,{
  kind:'solo',title:'Cookie Crusher',seconds:32,action,
  inRange(w,i){
   const a=w.play,p=w.b[i];
   return !!(p&&!p.wait&&!p.dizzy&&!a.result&&a.end-w.t>.05&&safe(w,p)&&w.b.some(q=>nearby(w,p,q)))
  },
  short:'Dash into green. Aim for the bright center and bump rivals out!',
  lesson:()=>({goal:'Stand in green when the press drops!',
   how:'Steer to green. Dash for speed. Inside, tap Bump to push rivals out!',
   points:'Edge +10, center +20. Closest inside the final star gets 10 extra.'}),
  speed:(w,p)=>w.play.result?0:p.boost?7.9:4.8,
  init,before,skill,guide,safe,step,bot,hint,banner,art,fallback,hud
 });
 // Aim at ground level, never at the apparent center of a raised lip.
 // Keep the signs anchored. Fade them gently if a player runs over one.
 function hud(w,me,{ctx,project,labels}){
  const a=w.play;
  ctx.lineJoin=ctx.lineCap='round';ctx.textAlign='center';ctx.textBaseline='middle';
  if(a.round===8&&!a.result){
   const target=sweet(a,w.visualT??w.t),[x,y,u]=project(target.x,target.z,.11),r=target.r*u;
   const ry=Math.abs(project(target.x,target.z+target.r,.11)[1]-y);
   ctx.beginPath();ctx.ellipse(x,y,r,ry,0,0,TAU);
   ctx.fillStyle='#ffc21780';ctx.fill();
   ctx.strokeStyle='#75340d';ctx.lineWidth=Math.max(4,u*.092);ctx.stroke();
   ctx.strokeStyle='#ffec52';ctx.lineWidth=Math.max(2,u*.052);ctx.stroke();
   ctx.font='900 '+Math.max(12,r*1.35)+'px system-ui';
   ctx.strokeStyle='#603100';ctx.lineWidth=3;ctx.strokeText('★',x,y);
   ctx.fillStyle='#fff682';ctx.fillText('★',x,y)
  }
  // As the sheet falls, a full crowd can hide the scoring edge. Keep
  // four short brackets at foot level, projected from the real radius.
  // On impact the brackets break away as a white shock ring.
  const age=pressAge(w),impact=a.result&&age>=0&&age<.32&&!lowMotion();
  if(!a.result||impact)for(const f of a.holes){
   if(!impact&&age<-.82&&w.b.length<6)continue;
   const [cx,cy,u]=project(f.x,f.z,.045);
   const scale=impact?1+.28*(1-(1-age/.32)**2):1;
   const rx=f.r*u*scale,ry=Math.abs(project(f.x,f.z+f.r,.045)[1]-cy)*scale;
   // Drain toward each corner during the last full second. The
   // remaining white slivers still identify the scoring edge at impact.
   const span=impact?.54:.13+.10*unit(-age);
   ctx.save();ctx.globalAlpha=impact?1-age/.32:.88;
   ctx.beginPath();
   for(let j=0;j<4;j++){
    const t=(j+.5)*PI/2;
    ctx.moveTo(cx+rx*cos(t-span),cy+ry*sin(t-span));
    ctx.ellipse(cx,cy,rx,ry,0,t-span,t+span)
   }
   ctx.lineWidth=F.clamp(u*.105,3,8);ctx.strokeStyle='#043639';ctx.stroke();
   ctx.lineWidth=F.clamp(u*.052,1.7,4);ctx.strokeStyle=age>-.65?'#fffce2':'#8bffda';ctx.stroke();
   ctx.restore()
  }
  if(!a.result)for(const f of a.holes){
   const label={x:f.x,z:f.z+f.r};
   let room=1;
   for(const p of w.b)if(!p.left)room=Math.min(room,F.len(p,label));
   ctx.globalAlpha=unit((room-.36)/.59);
   const [x,y,u]=project(label.x,label.z,.08);
   const size=F.clamp(.31*u,11,24);
   // TV names sit below players' feet. Leave the green check visible
   // but yield the extra caption to any name in the same screen space.
   if((w.b.length>=8&&age>-.82&&room<1)||labels?.some(b=>Math.abs(b.x-x)<b.half+size*1.56&&Math.abs(b.y-y)<size*.65+19)){
    ctx.globalAlpha=1;continue
   }
   ctx.font='900 '+size+'px system-ui';
   ctx.lineWidth=F.clamp(.12*u,4,8);ctx.strokeStyle='#023638';ctx.strokeText('SAFE',x,y);
   ctx.fillStyle='#b0ffdc';ctx.fillText('SAFE',x,y);ctx.globalAlpha=1
  }
  for(const [i,p] of w.b.entries()){
   if(p.left||me>=0&&i!==me)continue;
   const [x,y,u]=project(p.x,p.z),ok=safe(w,p);
   const dark=ok?'#003738':'#621735',bright=ok?'#5bffb2':'#ff4354';
   const mark=me<0?F.clamp(.14*u,5,14):F.clamp(.24*u,9,17);
   if(me>=0){
    // Briefly trace the measured result, using the same radius and feet
    // as the score even while the press rebounds over a crowd.
    if(a.result&&p.started){
     const f=cover(a,p)||nearest(a,p);
     const [cx,cy]=project(f.x,f.z),rx=f.r*u;
     const ry=Math.abs(project(f.x,f.z+f.r)[1]-cy);
     ctx.save();
     ctx.beginPath();ctx.ellipse(cx,cy,rx,ry,0,0,TAU);
     ctx.moveTo(cx+rx*rings[2],cy);ctx.ellipse(cx,cy,rx*rings[2],ry*rings[2],0,0,TAU);
     ctx.moveTo(cx,cy);ctx.lineTo(x,y);
     ctx.lineWidth=5;ctx.strokeStyle='#2e183e';ctx.stroke();
     ctx.lineWidth=2;ctx.strokeStyle=ok?'#ffee65':'#ff97a6';ctx.stroke();
     ctx.beginPath();ctx.arc(x,y,Math.max(4,u*.107),0,TAU);
     ctx.fillStyle='#fff';ctx.fill();ctx.strokeStyle=dark;ctx.stroke();ctx.restore()
    }
    ctx.beginPath();ctx.ellipse(x,y-.2*u,.67*u,.61*u,0,0,TAU);
    ctx.strokeStyle=dark;ctx.lineWidth=6;ctx.stroke();
    ctx.strokeStyle=bright;ctx.lineWidth=3;ctx.stroke();
    if(!ok&&!a.result){
     const f=nearest(a,p),[gx,gy]=project(f.x,f.z,.07);
     ctx.save();ctx.translate(x,y-.2*u);ctx.rotate(Math.atan2(gy-y,gx-x));
     ctx.beginPath();ctx.moveTo(.79*u,-.14*u);ctx.lineTo(.99*u,0);ctx.lineTo(.79*u,.14*u);
     ctx.lineWidth=7;ctx.strokeStyle=dark;ctx.stroke();
     ctx.lineWidth=3.5;ctx.strokeStyle='#fffaae';ctx.stroke();ctx.restore()
    }
   }
   const mx=x+(me<0?.33:.53)*u*(p.x>4?-1:1),my=y-(me<0?.14:.56)*u;
   if(a.result&&p.star){
    ctx.font='900 '+Math.max(16,mark*3)+'px system-ui';ctx.lineWidth=3;ctx.strokeStyle='#63320c';
    ctx.strokeText('★',mx,my);ctx.fillStyle='#fff26b';ctx.fillText('★',mx,my);continue
   }
   // Flat renders, small groups and personal views still use a dot.
   if(me<0&&labels?.some(b=>b.cookieSeat===i))continue;
   ctx.fillStyle=ok?'#00865b':'#dd1841';ctx.strokeStyle=dark;ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(mx,my,mark,0,TAU);ctx.fill();ctx.stroke();
   ctx.beginPath();
   if(ok){
    ctx.moveTo(mx-.52*mark,my);ctx.lineTo(mx-.13*mark,my+.38*mark);ctx.lineTo(mx+.5*mark,my-.39*mark)
   }else{
    for(const dir of [-1,1]){
     ctx.moveTo(mx-.39*mark,my-dir*.39*mark);ctx.lineTo(mx+.39*mark,my+dir*.39*mark)
    }
   }
   ctx.strokeStyle='#fff';ctx.lineWidth=Math.max(2,.27*mark);ctx.stroke()
  }
 }
 function pressAge(w){
  // The TV interpolates motion, but a brief gap in network updates must
  // never play the rebound before the room has resolved the hit.
  const age=(w.visualT??w.t)-w.play.end;
  return w.play.result?age:Math.min(age,0)
 }
 // Keep a full second of visible descent even on the fastest batch.
 // A single clock moves the gantry, cutter walls, cast shadow and glint.
 function height(age,still){
  if(age<0)return 1-.17*unit(1+age/2)-.83*unit(1+age/1.22)**2.4;
  return (still?0:.064*Math.abs(sin(PI*unit(age/.26))))+1-(1-unit((age-.26)/.57))**3
 }
 const lowMotion=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
 const thickness=.58;
 // Lower the leading edge of the cookie around the rear axle, then
 // stamp the last few inches flat. Both renderers use this pose. A
 // stalled snapshot holds at contact until the room resolves the drop.
 function pose(w,still){
  const age=pressAge(w),h=height(age,still);
  const tilt=still?0:-.235*unit((h-.14)/.86)**1.35;
  const c=cos(tilt),s=sin(tilt),y=.073+1.68*h-3.69*s;
  return {age,h,c,s,y,tilt,near:1-h}
 }
 // Shared detail placement for both renderers. Skip cookies that would
 // protrude over a cutter on the next sheet.
 const crumbs=Array.from({length:40},(_,j)=>({
  x:(j%8-3.5)*1.21+.36*(F.rand(16+j)-.5),
  z:(Math.floor(j/8)-2)*1.39+.44*(F.rand(91+j)-.5),
  r:.092+.065*F.rand(46+j)
 }));
 const clips=(a,chip)=>a.holes.some(f=>F.len(chip,f)<f.r*1.07+.21);

 function art(root,A){
  const {T,group,mat,mesh,oval,box,cyl,arc,deck,batchParts}=A;
  const cocoa=0x61233e,cream=0xffefcd,berry=0xf4326d,brass=0xffb632,ink=0x391530;
  const still=lowMotion(),white=mat(0xfffce2,-1);
  const copper=mat(0xd3472c,1);
  deck(root,0xe84759,cocoa,0xff9c3f);
  // Strawberry icing with crosses stamped into the unsafe area.
  const tray=group(root);
  for(let j=-2;j<=2;j++){
   for(let k=-3;k<=3;k++){
    const x=k*1.42+(j%2)*.21,z=j*1.49;
    for(const sign of [-1,1])box(tray,0xb7284b,x,.008,z,.34,.014,.096).rotation.y=sign*.785;
    oval(tray,0xff984b,x+.31,.008,z-.21,.052,.007,.043)
   }
  }
  for(const k of [-1,1]){
   for(let j=-14;j<=14;j++){
    const x=j*.322,z=3.865*k;
    oval(tray,cream,x,.071,z,.218,.096,.122);
    if((j+1)%3===0)oval(tray,berry,x,.145,z,.075,.058,.078)
   }
   for(const i of [-1,1]){
    const x=k*4.897,z=i*3.69;
    mesh(tray,cyl,cocoa,x,.13,z,.245,.26,.245);
    mesh(tray,cyl,brass,x,.19,z,.20,.15,.20)
   }
  }
  // The press sits over a pair of cooling belts. Frame wide screens
  // with finished sandwich biscuits, well below the active pink tray.
  for(const side of [-1,1]){
   const x=side*6.22;
   box(tray,ink,x,-.91,0,2.26,.27,9.1);
   box(tray,0x532847,x,-.769,0,1.76,.032,8.95);
   for(const dir of [-1,1])box(tray,0xba4761,x+dir*.99,-.747,0,.14,.163,9);
   for(let j=-11;j<=11;j++)box(tray,0x804064,x,-.739,j*.389,1.74,.044,.057);
   for(let j=-2;j<=2;j++){
    const z=1.69*j+.18*side,cx=x+.077*sin(j*11);
    mesh(tray,cyl,cocoa,cx,-.63,z,.68,.156,.68);
    mesh(tray,cyl,cream,cx,-.52,z,.609,.135,.609);
    mesh(tray,cyl,0xb85631,cx,-.42,z,.683,.128,.683);
    mesh(tray,cyl,0xed9c4d,cx,-.35,z,.641,.055,.641);
    for(let k=0;k<6;k++){
     const angle=k*PI/3+j*1.13;
     oval(tray,cocoa,cx+.448*cos(angle),-.322,z+.448*sin(angle),.073,.034,.077)
    }
    oval(tray,j%2?berry:cocoa,cx,-.315,z,.128,.053,.124)
   }
  }
  batchParts(tray);
  // The machine's face rides the back axle. Its pupils disappear into
  // a delighted squint as the oven chomps.
  const press=group(root),sides=group(press);
  const rods=new T.InstancedMesh(cyl,mat(0xffda8f,1),4);
  rods.name='Press pistons';rods.frustumCulled=false;root.add(rods);
  for(const k of [-1,1]){
   box(sides,cocoa,k*4.9,.25,0,.27,.49,7.5);
   box(sides,berry,k*4.9,.53,0,.26,.12,7.5);
   for(let j=0;j<17;j++){
    box(sides,white,k*4.9,.602,(j-8)*.428,.229,.023,.142).rotation.y=.36
   }
   for(const j of [-1,1]){
    mesh(sides,cyl,copper,k*4.897,.28,j*3.69,.246,.59,.246);
    mesh(sides,cyl,brass,k*4.897,.58,j*3.69,.258,.11,.258)
   }
  }
  box(sides,cocoa,0,.24,-3.76,9.7,.48,.335);
  box(sides,berry,0,.52,-3.76,9.7,.132,.348);
  for(let j=-9;j<=9;j++)oval(sides,white,j*.472,.591,-3.76,.072,.067,.078);
  batchParts(sides);
  const head=group(press,0,.28,-3.56);
  head.rotation.x=-.98;
  oval(head,0xa15223,0,0,0,.669,.636,.203);
  oval(head,0xffb954,0,.017,.046,.631,.594,.21);
  for(let j=0;j<10;j++){
   const a=j*TAU/10;
   oval(head,0x8b3e27,.504*cos(a),.482*sin(a),.17,.055,.053,.041)
  }
  const eyes=group(head);
  for(const k of [-1,1]){
   oval(eyes,ink,k*.215,.058,.26,.063,.108,.043);
   oval(eyes,white,k*.215-.013,.098,.299,.024,.029,.012);
   oval(head,0xfc6875,k*.311,-.084,.237,.094,.048,.025)
  }
  arc(head,ink,[[-.14,-.103,.261],[0,-.176,.265],[.14,-.103,.261]],.03);
  batchParts(eyes);batchParts(head);
  // Shade the toasted crust, chips and cut faces with the arena lights.
  // Keep depth testing on and depth writes off so the raised slab
  // never masks the players and green targets underneath.
  const tint=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,depthWrite:false,opacity});
  const baked=(color,opacity)=>new T.MeshPhongMaterial({color,transparent:true,depthWrite:false,
   opacity,specular:0xffcc94,shininess:19});
  const biscuit=baked(0xf3a135,.28),shading=tint(0x260922,.26),brulee=baked(0xc55619,.82);
  // The high front lip lets light spill under the press. As it falls,
  // the soft leading edge sweeps toward the front of the tray. Only
  // animate the mask so the safe cutouts stay exactly over the pads.
  const softness=new Uint8Array(64*64*4);
  for(let j=0;j<64*64;j++){
   const d=Math.max(Math.abs(j%64-31.5),Math.abs(Math.floor(j/64)-31.5));
   softness[4*j+3]=255;softness[4*j+1]=Math.round(255*unit((31-d)/5))
  }
  const gradient=shading.alphaMap=new T.DataTexture(softness,64,64);
  gradient.minFilter=gradient.magFilter=T.LinearFilter;
  gradient.offset.set(.5,.5);gradient.needsUpdate=true;
  const sheet=mesh(press,new T.BufferGeometry(),biscuit,0,0,0);
  const shade=mesh(root,new T.BufferGeometry(),shading,0,.019,0);
  sheet.name='Caramel press';shade.name='Press shadow';
  sheet.rotation.x=shade.rotation.x=-PI/2;
  shade.renderOrder=-3;
  // Embed chocolate chips in the top face, never over a hole. Their
  // vertical parallax makes even a translucent sheet easy to follow.
  const chipGeo=new T.SphereGeometry(1,9,6),chips3D=[0x752d26,0xffefa5].map((color,j)=>{
   const bits=new T.InstancedMesh(chipGeo,baked(color,.61),40);
   bits.frustumCulled=false;bits.renderOrder=1+j;
   press.add(bits);return bits
  });
  const stamp=new T.Matrix4();
  let changed;
  function cut(a){
   const key=a.recipe+'/'+a.round+'/'+a.holes[0].r;
   if(key===changed)return;
   changed=key;
   const shape=new T.Shape();
   shape.moveTo(-4.59,-3.76);shape.lineTo(4.59,-3.76);
   shape.quadraticCurveTo(4.91,-3.76,4.91,-3.44);shape.lineTo(4.91,3.44);
   shape.quadraticCurveTo(4.91,3.76,4.59,3.76);shape.lineTo(-4.59,3.76);
   shape.quadraticCurveTo(-4.91,3.76,-4.91,3.44);shape.lineTo(-4.91,-3.44);
   shape.quadraticCurveTo(-4.91,-3.76,-4.59,-3.76);shape.closePath();
   for(const f of a.holes){
    const path=new T.Path();
    for(let j=0;j<64;j++){
     const t=j*TAU/64;
     path[j?'lineTo':'moveTo'](f.x+sin(t)*f.r,-f.z+cos(t)*f.r)
    }
    path.closePath();shape.holes.push(path)
   }
   // The shadow uses the same cut, so the safe patch cannot drift
   // with the camera, perspective, height of the press or screen size.
   sheet.geometry.dispose();shade.geometry.dispose();
   sheet.geometry=new T.ExtrudeGeometry(shape,{depth:thickness,steps:1,bevelEnabled:false});
   shade.geometry=new T.ShapeGeometry(shape);
   for(const o of chips3D)o.count=0;
   for(const crumb of crumbs){
    if(clips(a,crumb))continue;
    const {x,z,r}=crumb;
    const [chip,glint]=chips3D;
    stamp.makeScale(r,r*.39,r*.81).setPosition(x,thickness,z);
    chip.setMatrixAt(chip.count++,stamp);
    stamp.makeScale(.31*r,.135*r,.214*r).setPosition(x-.32*r,thickness+.361*r,z+.076*r);
    glint.setMatrixAt(glint.count++,stamp)
   }
   for(const o of chips3D)o.instanceMatrix.needsUpdate=true
  }
  // A sandwich cookie in profile. Keep this lip translucent on the
  // way past a player's face, especially on a crowded TV.
  const front=box(press,brulee,0,thickness/2,3.77,9.75,thickness,.088);
  front.name='Toasted front edge';front.renderOrder=1;
  const glaze=tint(0xffdb72,.74),outline=tint(0x672123,.81),filling=tint(cream,.89);
  box(press,glaze,0,thickness,3.78,9.74,.045,.127).renderOrder=2;
  box(press,filling,0,.29,3.786,9.74,.112,.116).renderOrder=2;
  box(press,outline,0,.033,3.79,9.74,.082,.122).renderOrder=2;
  const corners=group(press);
  for(const dir of [-1,1]){
   box(corners,cocoa,4.596*dir,.28,3.785,.53,.638,.129);
   box(corners,brass,4.569*dir,.29,3.813,.47,.52,.138);
   // Brass sleeves slide over the stationary peppermint columns.
   for(const z of [-3.69,3.69]){
    mesh(corners,cyl,copper,4.897*dir,-.027,z,.194,.126,.194);
    mesh(corners,cyl,brass,4.897*dir,-.085,z,.215,.057,.215)
   }
  }
  batchParts(corners);
  const cutEdge=new T.RingGeometry(1,1.069,64),circle=new T.CircleGeometry(1,64);
  const wallGeo=new T.CylinderGeometry(1,1,thickness,64,1,true);
  const metal=tint(0xffe999,.74),wallTint=baked(0x9f3a16,.64);
  wallTint.side=T.BackSide;
  // Narrow vertical glints connect the raised cut-outs to their landings.
  const lines=new T.InstancedMesh(new T.CylinderGeometry(.024,.024,1,6),tint(0xfff4bc,.53),12);
  lines.renderOrder=-1;lines.frustumCulled=false;
  lines.name='Cutter guides';root.add(lines);
  // Cylinders link the fixed floor coordinates to the actual rotated
  // underside of the slab. At rest they retract into the brass sleeves.
  const joint=new T.Object3D(),up=new T.Vector3(0,1,0),axis=new T.Vector3();
  function link(batch,x,z,c,s,y,width){
   const dy=y-z*s-.04,dz=z*(c-1);
   joint.position.set(x,.04+dy/2,z+dz/2);
   joint.quaternion.setFromUnitVectors(up,axis.set(0,dy,dz).normalize());
   joint.scale.set(width,hypot(dy,dz),width);
   joint.updateMatrix();batch.setMatrixAt(batch.count++,joint.matrix)
  }
  const check=new T.Shape();
  check.moveTo(-.53,-.02);check.lineTo(-.38,.13);check.lineTo(-.15,-.1);
  check.lineTo(.35,.4);check.lineTo(.52,.23);check.lineTo(-.15,-.44);check.closePath();
  const mark=new T.ShapeGeometry(check);
  const icing=mat(0x0ad87a,-1),well=mat(0x034043,-1),lime=mat(0x4eee85,-1),rim=mat(0x60fff9,-1);
  const targets=[0x25ed98,0x74ffaf,0xfffee1].map(v=>mat(v,-1));
  const pads=Array.from({length:3},()=>{
   const pivot=group(root);
   const lip=mesh(press,cutEdge,metal,0,thickness+.004,0);
   const wall=mesh(press,wallGeo,wallTint,0,thickness/2,0);
   wall.renderOrder=1;
   lip.rotation.x=-PI/2;lip.renderOrder=2;
   [well,rim,icing].forEach((color,j)=>{
    const r=[1.095,1.039,.94][j];
    const top=mesh(pivot,circle,color,0,.022+j*.011,0,r,r,1);
    top.rotation.x=-PI/2
   });
   for(const [k,r] of rings.entries()){
    mesh(pivot,circle,targets[k],0,.047+.003*k,0,r,r,1).rotation.x=-PI/2
   }
   batchParts(pivot);
   const pad=pivot.children[0];
   pad.name='Green landing';
   const badge=group(pivot);
   for(const j of [0,1]){
    const r=j?.52:.68;
    mesh(badge,mark,j?white:well,0,.059+j*.012,0,r,r,1).rotation.x=-PI/2
   }
   batchParts(badge);
   const clock=mesh(pivot,new T.RingGeometry(1.05,1.092,64,1,PI/2),white,0,.052,0);
   clock.name='Drop countdown';clock.rotation.x=-PI/2;
   return {pivot,lip,wall,pad,badge,clock}
  });
  // A single particle batch handles the little sugar puffs and showers
  // of crumbs from flattened players, even for a twelve-person pile-up.
  const dust=new T.InstancedMesh(new T.SphereGeometry(1,8,6),mat(0xffffff,-1),304);
  dust.name='Cookie oven lights and crumbs';dust.frustumCulled=false;root.add(dust);
  const temp=new T.Object3D(),color=new T.Color();
  function sprinkle(x,y,z,r,tint){
   temp.position.set(x,y,z);temp.scale.set(r,r*.73,r);temp.updateMatrix();
   dust.setMatrixAt(dust.count,temp.matrix);dust.setColorAt(dust.count++,color.set(tint))
  }
  return (w,t,me)=>{
   const a=w.play,{age,h,c,s,y,tilt,near}=pose(w,still);
   cut(a);
   press.position.y=y;press.rotation.x=tilt;
   const warning=unit(1+age/1.5);
   biscuit.opacity=.29+.065*near+.34*near**5;
   chips3D[0].material.opacity=.55+.40*near;
   chips3D[1].material.opacity=.68+.26*near;
   shading.opacity=.28+.18*near+.19*near**2;
   gradient.repeat.set((.91+.18*h)/9.82,(.91+.29*h)/7.52);
   gradient.offset.y=.5-.18*h;
   metal.opacity=.57+.35*near;wallTint.opacity=.49+.42*near;
   rods.count=0;
   for(const x of [-4.897,4.897])for(const z of [-3.69,3.69])link(rods,x,z,c,s,y,.111);
   rods.instanceMatrix.needsUpdate=true;
   // Allow for both phone and TV camera pitches when the front edge
   // passes a face. Preserve the silhouette even in a twelve-seat scrum.
   const edge=3.77*c+.29*s-.62*(y-3.77*s+.29*c-.74);
   let fade=1;
   for(const p of w.b)if(!p.left)fade=Math.min(fade,.30+.70*unit((Math.abs(p.z-edge)-.48)/.50));
   brulee.opacity=(.74+.21*near)*fade;
   glaze.opacity=.83*fade;outline.opacity=.84*fade;filling.opacity=.93*fade;
   head.position.y=.6-.34*h;
   head.rotation.z=still?0:sin(t*4)*.08+sin(t*33)*unit(1-Math.abs(age)*3)*.29;
   eyes.scale.y=.125+.875*unit((h-.12)*3);
   head.scale.setScalar(1+.145*near);
   const pulse=still?0:sin(t*5+warning*5);
   lines.visible=h>.06;lines.count=0;
   lines.material.opacity=.61+.18*warning;
   for(const [i,{pivot,lip,wall,pad,badge,clock}] of pads.entries()){
    const f=a.holes[i];pivot.visible=lip.visible=wall.visible=!!f;if(!f)continue;
    pivot.position.set(f.x,0,f.z);pivot.scale.set(f.r,1,f.r);
    lip.position.set(f.x,thickness+.004,f.z);lip.scale.set(f.r,f.r,1);
    wall.position.set(f.x,thickness/2,f.z);wall.scale.set(f.r,1,f.r);
    if(lines.visible)for(const side of [-1,1])for(const end of [-1,1]){
     link(lines,f.x+f.r*side*.894,f.z+f.r*end*.448,c,s,y,1)
    }
    badge.scale.setScalar(1+.064*pulse);
    const active=w.b[me]&&inside(f,w.b[me]);
    pad.setColorAt(2,(active?lime:icing).color);
    pad.instanceColor.needsUpdate=true;
    // The draining white rim always ends on the scoring tick, even as
    // the eight batches shorten. It never changes the green footprint.
    clock.geometry.setDrawRange(0,6*Math.ceil(64*unit(-age/a.span)))
   }
   if(lines.visible)lines.instanceMatrix.needsUpdate=true;
   dust.count=0;
   if(still){dust.visible=false;return}
   // Rail lights converge on the actual drop tick, then recoil out
   // with the press. Use its tilt so the lights stay bolted to the rails.
   const lit=a.result?unit(1-age/.42):unit(1+age/1.22);
   for(let j=-8;j<=8;j++){
    const d=1-Math.abs(j)/8;
    if(lit<=0||lit<d)continue;
    const dz=.428*j,py=y+.655*c-dz*s,pz=.655*s+dz*c;
    const color=a.result?0xfffee8:lit-d<.14?0xffff9e:0xff8721;
    for(const sign of [-1,1])sprinkle(4.9*sign,py,pz,.111,color)
   }
   for(const [i,p] of w.b.entries()){
    if(p.left)continue;
    const u=((w.visualT??w.t)-p.burst)/.4;
    if(u>=0&&u<1)for(let j=0;j<12;j++){
     const angle=j*TAU/12+.12*u,d=reach(w)*(1-(1-u)**3);
     sprinkle(p.x+d*cos(angle),.25+.37*sin(u*PI),p.z+d*sin(angle),(.24+j%2*.066)*(1-u),j%2?0xfffbef:0xffd4df)
    }
    if(a.result&&age>=0&&age<.67)for(let j=0;j<10;j++){
     const u=age/.67,angle=j*TAU/10+i,d=.3+.81*u;
     const y=.146+(p.prize?1.1:.65)*sin(PI*u)+.045*(j%4);
     sprinkle(p.x+cos(angle)*d,y,p.z+sin(angle)*d,.108*(1-u),p.prize?(j%2?0xffed4f:0xfffafb):(j%2?0xe76b27:0xffd5a3))
    }
   }
   dust.visible=dust.count>0;
   if(dust.visible){dust.instanceMatrix.needsUpdate=true;dust.instanceColor.needsUpdate=true}
  }
 }
 function fallback(ctx,w,project,me){
  const a=w.play,{age,h,c,s,y:lift,near}=pose(w,lowMotion());
  const [cx,cy,u]=project(0,0);
  ctx.save();ctx.translate(cx,cy);ctx.scale(u,u*.86);
  const dot=(x,y,r,color)=>{
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill()
  };
  ctx.fillStyle='#5b213d';ctx.fillRect(-5.2,-4.12,10.4,8.24);
  ctx.fillStyle='#e84759';ctx.fillRect(-5,-3.93,10,7.86);
  for(let j=-2;j<=2;j++)for(let k=-3;k<=3;k++){
   ctx.save();ctx.translate(k*1.42+(j%2)*.21,j*1.49);ctx.rotate(.785);
   ctx.fillStyle='#b7284b';ctx.fillRect(-.17,-.05,.34,.1);ctx.fillRect(-.05,-.17,.1,.34);
   ctx.restore()
  }
  // Project the same tilted local axes into the 2D camera. The
  // openings compress into ellipses while the front edge is raised.
  const depth=c+.62*s;
  const edge=(z,d=thickness)=>z*depth-.62*lift+d*(s-.62*c);
  const silhouette=(z0,scale)=>{
   ctx.beginPath();ctx.rect(-4.91,z0-3.76*scale,9.82,7.52*scale);
   for(const f of a.holes){
    ctx.moveTo(f.x+f.r,z0+f.z*scale);
    ctx.ellipse(f.x,z0+f.z*scale,f.r,f.r*scale,0,0,TAU)
   }
  };
  const boundary=3.76-2.04*h;
  const shadow=ctx.createLinearGradient(0,boundary-.62,0,boundary+.42);
  shadow.addColorStop(0,'rgba(38,9,34,'+(.28+.18*near+.19*near**2)+')');
  shadow.addColorStop(1,'rgba(38,9,34,0)');
  silhouette(0,1);ctx.fillStyle=shadow;ctx.fill('evenodd');
  for(const f of a.holes){
   dot(f.x,f.z,f.r*1.095,'#034043');dot(f.x,f.z,f.r*1.039,'#60fff9');
   dot(f.x,f.z,f.r*.94,w.b[me]&&inside(f,w.b[me])?'#4eee85':'#0ad87a');
   dot(f.x,f.z,f.r*rings[0],'#25ed98');
   dot(f.x,f.z,f.r*rings[1],'#74ffaf');
   dot(f.x,f.z,f.r*rings[2],'#fffee1');
   ctx.save();ctx.translate(f.x,f.z);ctx.scale(f.r*.57,f.r*.57);
   ctx.beginPath();ctx.moveTo(-.46,-.06);ctx.lineTo(-.15,.26);ctx.lineTo(.44,-.31);
   ctx.lineWidth=.31;ctx.strokeStyle='#034043';ctx.stroke();
   ctx.lineWidth=.19;ctx.strokeStyle='#fffce2';ctx.stroke();ctx.restore()
  }
  for(const f of a.holes){
   ctx.strokeStyle='#fffce2';ctx.lineWidth=.044*f.r;
   ctx.beginPath();ctx.arc(f.x,f.z,1.071*f.r,-PI/2,-PI/2+TAU*unit(-age/a.span));ctx.stroke();
   ctx.lineWidth=.042;ctx.strokeStyle='#ffedc3af';
   for(const side of [-1,1])for(const end of [-1,1]){
    const x=f.x+side*.894*f.r,z=f.z+end*.448*f.r;
    ctx.beginPath();ctx.moveTo(x,z);ctx.lineTo(x,edge(z,0));ctx.stroke()
   }
   ctx.beginPath();ctx.ellipse(f.x,edge(f.z),f.r,f.r*depth,0,PI,TAU);
   ctx.ellipse(f.x,edge(f.z,0),f.r,f.r*depth,0,TAU,PI,true);
   ctx.closePath();ctx.fillStyle='#993720a0';ctx.fill()
  }
  silhouette(edge(0,0),depth);
  ctx.lineWidth=.12;ctx.strokeStyle='#943914ad';ctx.stroke();
  silhouette(edge(0),depth);
  ctx.fillStyle='rgba(255,177,68,'+(.29+.065*near+.34*near**5)+')';ctx.fill('evenodd');
  ctx.lineWidth=.085;ctx.strokeStyle='rgba(255,239,170,'+(.57+.35*near)+')';ctx.stroke();
  for(const crumb of crumbs){
   if(clips(a,crumb))continue;
   const {x,z,r}=crumb;
   dot(x,edge(z),r,'#752d269a');dot(x-.032,edge(z),.029,'#ffefa5c5')
  }
  const front=edge(3.76),bottom=edge(3.76,0);
  ctx.fillStyle='#aa481bba';ctx.fillRect(-4.91,front,9.82,bottom-front);
  ctx.fillStyle='#ffefcdbf';ctx.fillRect(-4.91,front+.40*(bottom-front),9.82,.20*(bottom-front));
  for(const k of [-1,1]){
   for(const d of [-1,1]){
    const z=d*3.69;
    ctx.fillStyle='#ffda8f';ctx.fillRect(k*4.92-.085,edge(z),.17,z-edge(z))
   }
   ctx.fillStyle='#fd3366';ctx.fillRect(k*4.92-.125,edge(-3.91),.25,7.82*depth);
   for(let j=-7;j<=7;j++)dot(k*4.92,edge(j*.48),.081,'#ffefdc');
   for(const d of [-1,1])dot(k*4.92,edge(d*3.69),.19,'#ffb533')
  }
  const y=edge(-3.73);
  ctx.fillStyle='#603126';ctx.fillRect(-5,y-.16,10,.32);
  ctx.fillStyle='#ff4689';ctx.fillRect(-5,y-.09,10,.18);
  dot(0,y,.648,'#62253a');dot(0,y,.568,'#ffba58');
  for(const k of [-1,1])dot(.212*k,y-.04,.045+.044*h,'#391530');
  dot(0,y+.172,.116,'#391530');
  if(!lowMotion())for(const p of w.b){
   const u=((w.visualT??w.t)-p.burst)/.4;
   if(!p.left&&u>=0&&u<1)for(let j=0;j<12;j++){
    const d=reach(w)*(1-(1-u)**3);
    dot(p.x+d*cos(j*TAU/12),p.z+d*sin(j*TAU/12),.21*(1-u),'#fffada')
   }
  }
  ctx.restore()
 }
})();
