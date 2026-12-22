// Bouncy Volley. Every flight has one landing point and one room-clock deadline.
// Phones, TV and the simple canvas view use the same arc and coverage test.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{clamp,len,rand}=F;
 const {min,max,PI,sin,cos}=Math,tau=2*PI;
 const sides=['Berry','Blue'],sign=k=>k?1:-1;
 const ballCount=n=>n<4?1:n<8?2:3;
 function counts(w){
  const n=[0,0];
  for(const p of w.b)if(!p.left)n[p.team]++;
  return n
 }
 // A last-step reach can rescue one near miss. Key it to a particular
 // ball and deadline, so a dive never covers a second flight or a re-serve.
 const diving=(w,p,b)=>p.diveEnd===b.end&&w.play.balls[p.diveBall]===b;
 const canDive=(w,p,b)=>b&&b.end-w.t<=.350001&&b.end>w.t&&len(p,b)>b.r&&len(p,b)<=b.r+1.8;
 function cover(w,b){
  let best=null,d=Infinity;
  for(const p of w.b){
   if(p.left||p.team!==b.side)continue;
   const gap=len(b,p);
   if(gap<=d&&gap<=b.r+(diving(w,p,b)?.46:0)){best=p;d=gap}
  }
  return best
 }
 // Aim at open court. Separate concurrent targets and give a shorthanded
 // side more reach. The farthest legal return is still within a dash.
 function serve(w,b,delay=0){
  const q=w.play,k=b.side,n=counts(w),aid=clamp(n[1-k]/max(1,n[k])-1,0,1);
  b.r=1.11-.04*min(4,n[k]-1)+.12*aid;
  // Tighten after each exchange so both teams get the same challenge.
  if(q.golden)b.r*=1-min(.60,.20*Math.floor(b.rally/2));
  let best=-Infinity,distance=0;
  for(let j=0;j<28;j++){
   // If the random samples overlap, try the outer lanes before giving up.
   if(j===22&&best>=0)break;
   const a=++q.roll;
   const pos={x:sign(k)*(1.32+2.56*(j<22?rand(a):j%2)),z:5.16*(j<22?rand(a+83):Math.floor((j-22)/2)/2)-2.52};
   let gap=6,space=2.45,overlap=false;
   for(const p of w.b)if(!p.left&&p.team===k)gap=min(gap,len(pos,p));
   for(const other of q.balls)if(other!==b&&other.side===k){
    const d=len(pos,other);
    if(d<b.r+other.r+.085)overlap=true;
    space=min(space,d)
   }
   const score=3*space+min(2.4,gap)+.8*rand(a+137)-(overlap?15:0);
   if(score>best){best=score;b.x=pos.x;b.z=pos.z;distance=gap}
  }
  const pressure=min(.76,.08*b.rally+w.t*.019);
  // A team playing from behind sends quicker returns. Keep the same
  // travel floor so a full-court dash still reaches the farthest corner.
  b.fast=q.scores[k]>q.scores[1-k];
  // Two defenders can split a single landing. Give the solo defender
  // the wider ring and a faster dash recharge instead of a long float.
  const split=n[k]===2&&n[1-k]===1;
  const help=n[k]===1?.04:n[k]===2?.32:.10;
  const pace=1.64-pressure-(split?.09:.015*min(4,n[k]-1))+help*aid-(b.fast?.20:0);
  const travel=max(w.t<3?2.05:q.golden&&b.rally===0?1.6:pace,(distance-b.r)/6.25+.30);
  b.start=w.t+delay;
  b.end=Math.round((b.start+travel)*20)/20;
  // Space the solo defender’s two landings in the tiebreaker. Never
  // move a target already on screen or give its point away for free.
  if(n[k]===1&&aid)for(const other of q.balls){
   if(other!==b&&other.side===k)b.end=max(b.end,Math.round(other.end*20+9)/20)
  }
 }
 function init(w){
  const q=w.play,n=counts(w),used=[0,0],count=ballCount(2*min(...n));
  for(const p of w.b){
   const k=p.team,j=used[k]++;
   p.x=sign(k)*(2.26+.64*(j%2));p.dx=-sign(k);p.dz=0;
   p.z=(j-(n[k]-1)/2)*min(2.5,5.2/max(1,n[k]-1))
  }
  q.roll=w.seed;q.balls=[];q.point=-1;
  for(let j=0;j<count;j++){
   const b={side:(w.seed+j)%2,fromX:0,fromZ:(j-(count-1)/2)*2.18,rally:0};
   serve(w,b,.65*j);q.balls.push(b)
  }
 }
 // Until the first move, let the serve alternate without awarding
 // unattended drops. A defender can then stand still to cover a landing.
 const active=w=>w.b.some(p=>p.started&&!p.left);
 // Every active team must still have two defenders to cover a third
 // balloon. Keep the solo defender's original scoreless tiebreak.
 const deadlock=w=>active(w)&&w.play.balls.length<3&&(w.b.length<=3?
  !w.play.scores.some(Boolean):min(...counts(w))>=2&&w.play.scores[0]===w.play.scores[1]);
 function suddenDeath(w){
  const q=w.play;
  q.golden=true;q.closest=[null,null];q.pending=null;
  // Reset spent guides and cooldowns. A player racing to a disappearing
  // balloon should have the same chance to make the first overtime save.
  for(const p of w.b){p.wait=p.guideUntil=p.boost=0;p.landing=-1}
  q.balls=[];
  const b={side:q.roll%2,fromX:0,fromZ:0,rally:0};
  serve(w,b);
  q.balls.push(b)
 }
 // Only compare complete exchanges. A side that receives one extra
 // serve before the horn cannot use it to steal the precision point.
 function save(w,b,p){
  const q=w.play,gap=Math.round(len(b,p)*1000);
  // An overtime rally already running on update has no saved pair.
  q.closest??=[null,null];
  if(q.pending==null){q.pending=gap;return}
  for(const k of [0,1]){
   const d=k===b.side?gap:q.pending;
   q.closest[k]=min(q.closest[k]??Infinity,d)
  }
  q.pending=null
 }
 function leader(q){
  const [a,b]=q.closest||[null,null];
  return a===b?-1:a<b?0:1
 }
 function step(w){
  const q=w.play;
  if(q.finished)return;
  F.separate(w,.67);
  for(const p of w.b)p.x=sign(p.team)*max(.56,p.x*sign(p.team));
  for(const b of w.play.balls){
   if(w.t<b.end)continue;
   const p=cover(w,b);
   if(p){
    if(q.golden)save(w,b,p);
    b.rally++;p.air=.52;
    w.play.best=max(w.play.best||0,b.rally);
    const dive=diving(w,p,b);
    if(dive){q.diveSave=w.t;q.diver=w.b.indexOf(p)}
    F.say(w,p,dive?'Diving save!':'Bump!',.48);F.fx(w,p,'jump')
   }else{
    w.play.lastRally=b.rally;
    b.rally=0;
    if(active(w)){
     F.award(w,1-b.side);
     w.play.point=w.t;w.play.winner=1-b.side;
     if(q.golden){q.finished=true;return}
    }
   }
   // A departure can thin one team. Let outstanding volleys finish before
   // retiring the extra balloon so no target vanishes under a rushing player.
   const balls=w.play.balls;
   if(!w.play.finale&&b===balls.at(-1)&&balls.length>ballCount(2*min(...counts(w)))){balls.pop();continue}
   b.fromX=b.x;b.fromZ=b.z;b.side=1-b.side;
   serve(w,b,p?0:.15)
  }
  // Settle every landing on the buzzer before deciding the tie.
  // New serves after the buzzer can never change a regulation win.
  if(w.t>=30&&!q.golden){
   if(active(w)&&q.scores[0]===q.scores[1]&&min(...counts(w))>0)suddenDeath(w);
   else q.finished=true
  }
  if(w.t>=38){
   const k=q.golden?leader(q):-1;
   if(k>=0&&min(...counts(w))>0){
    F.award(w,k);q.winner=k;q.point=w.t;q.bySave=true
   }
   q.finished=true
  }
  if(w.t===20&&deadlock(w)){
   // Avoid asking one player to cover two simultaneous landings on entry.
   const first=w.play.balls[0],soon=first.end-w.t<.65;
   const b={side:soon?first.side:1-first.side,fromX:0,fromZ:first.z>0?-2:2,rally:0};
   serve(w,b);
   if(soon)b.end=max(b.end,first.end+1);
   w.play.finale=true;w.play.balls.push(b)
  }
 }
 function focus(w,p){
  let best=null,d=Infinity;
  for(const b of w.play.balls){
   if(b.side!==p.team||b.start>w.t)continue;
   const closer=cover(w,b);
   if(closer===p)return b;
   if(closer)continue;
   // Reserve teammates for the other flights instead of sending an
   // entire team after one balloon. When a player steers away their
   // guide is released, opening the landing to the next tap.
   const claimed=w.b.some(q=>q!==p&&!q.left&&q.team===p.team&&q.guideUntil>w.t&&
    w.play.balls[q.landing]===b&&q.deadline===b.end);
   if(claimed)continue;
   // Prioritize the earliest drop when two flights converge in the finale.
   const cost=len(p,b)+(w.play.finale?6:1.5)*(b.end-w.t);
   if(cost<d){d=cost;best=b}
  }
  return best
 }
 function dash(w,p){
  const target=focus(w,p),n=counts(w);
  if(!target||len(p,target)<=target.r){
   // A neutral tap on a covered landing or between serves shouldn’t
   // cost the next save. Keep deliberate free dashes for stick players.
   if(Math.hypot(p.mx,p.mz)<.1){p.wait=.10;return}
  }else if(Math.hypot(p.mx,p.mz)<.1){
   // Each side gets a full guided first save. Then Dash launches the
   // run but the defender has to steer through the end of a long save.
   const small=w.b.length<=3||n[p.team]===1;
   const chase=target.rally<2?1.03:small?.35:max(.31,.53-.06*target.rally-.02*max(0,w.t-12));
   p.guideUntil=min(target.end,w.t+chase);
   p.landing=w.play.balls.indexOf(target);p.deadline=target.end
  }
  // Neutral Dash targets the drop. Manual dives must be directed
  // toward the landing, so mashing while running away has no benefit.
  if(canDive(w,p,target)){
   const dx=target.x-p.x,dz=target.z-p.z,n=Math.hypot(p.mx,p.mz);
   if(n<.1||(p.mx*dx+p.mz*dz)>.55*n*Math.hypot(dx,dz)){
    p.diveEnd=target.end;p.diveBall=w.play.balls.indexOf(target);p.diveAt=w.t;
    p.diveYaw=Math.atan2(dx,dz)
   }
  }
  p.boost=(target&&target.rally<2&&p.guideUntil>w.t)?.44:.36;
  p.wait=n[p.team]===1&&n[1-p.team]>1?.9:1;
  F.fx(w,p,'jump')
 }
 function guide(w,p){
  // Lock a neutral dash to this flight. Arrivals and respawns on a busy
  // court must never redirect a player who already covered a landing.
  const b=w.play.balls[p.landing];
  if(b&&b.side===p.team&&b.end===p.deadline)return {x:b.x,z:b.z,stop:b.r*.53}
 }
 function bot(w,p,i){
  const b=focus(w,p);
  if(!b)return [0,0,false];
  const lag=rand(17*i+b.end*120);
  if(w.t-b.start<.22+lag*.61)return [0,0,false];
  const d=len(p,b),speed=.72/max(d,.44);
  return [(b.x-p.x)*speed,(b.z-p.z)*speed,d>b.r+1.3&&lag<.6]
 }
 const rose=0xff3366,aqua=0x1bdfea,gold=0xffd224,cream=0xfffbe5,ink=0x391953;
 const activeSide=(w,i,b)=>i<0||w.b[i]?.team===b.side;
 const stripes=[[gold,0xff8522],[0xcf7fff,0x882ef3],[0x99ee2b,0x00c264]];
 function flight(b,now){
  const age=now-b.start,f=clamp(age/(b.end-b.start),0,1);
  const x=b.fromX+(b.x-b.fromX)*f,z=b.fromZ+(b.z-b.fromZ)*f;
  // Keep high shots in the widescreen TV frame even along the back rail.
  const arch=2.42-.48*max(0,-(b.z+b.fromZ)*.5-1.25);
  const y=.64+(b.fromX===0?.98:b.rally?.47:0)*(1-f)+4*f*(1-f)*arch;
  return {age,f,x,y,z}
 }
 function art(root,A){
  const {T,deck,group,mat,box,oval,mesh,cyl,ring,batchParts}=A;
  const pool=group(root),white=mat(cream,-1);
  deck(root,0x35e4de,0x0956c3,gold);
  // Lacquered pool boards, scalloped lane dividers and rubber duck referees.
  for(const d of [-1,1]){
   for(let j=-6;j<=6;j++){
    const coat=d<0?(j%2?0xd54082:0xd23773):(j%2?0x138cca:0x137fbe);
    box(pool,mat(coat,-1),d*2.49,.013,j*.542,4.88,.018,.534)
   }
   box(pool,white,d*4.82,.03,0,.06,.014,6.78);
   box(pool,white,d*1.54,.03,0,.047,.014,6.78);
   box(pool,white,0,.031,d*3.43,9.7,.014,.062);
   for(let j=-8;j<=8;j++)oval(pool,j%2?cream:(j<0?rose:aqua),j*.47,.104,d*3.78,.22,.124,.14);
   const x=d*4.47,z=-3.65;
   oval(pool,gold,x,.32,z,.42,.27,.32,1);
   oval(pool,gold,x-.07*d,.60,z+.07,.27,.27,.261,1);
   oval(pool,0xff7823,x-.18*d,.57,z+.31,.17,.076,.125);
   oval(pool,0xffa11e,x+.25*d,.345,z+.18,.183,.122,.076);
   for(const e of [-1,1])oval(pool,ink,x-.14*d+.122*e,.729,z+.24,.038,.055,.041);
   // Posts, floating candy knots and netting straddle the dividing line.
   mesh(pool,cyl,ink,0,.12,d*3.56,.21,.24,.21);
   mesh(pool,cyl,cream,0,.58,d*3.56,.115,1.12,.115);
   for(let j=0;j<3;j++)mesh(pool,cyl,rose,0,.35+.3*j,d*3.56,.124,.15,.124);
   oval(pool,gold,0,1.26,d*3.56,.217,.22,.22,1);
   oval(pool,white,-.063,1.435,d*3.56+.088,.068,.035,.036)
  }
  for(let j=-10;j<=10;j++){
   box(pool,j%2?cream:rose,0,1,j*.33,.168,.165,.331);
   box(pool,cream,0,.57,j*.33,.029,.74,.026)
  }
  for(const y of [.2,.54,.90])box(pool,cream,0,y,0,.044,.041,6.96);
  box(pool,ink,0,.037,0,.18,.03,7.1);
  batchParts(pool);
  const panel=new T.SphereGeometry(.606,6,15,0,PI/4+.003);
  const cone=new T.CylinderGeometry(.038,.124,.169,10);
  const floor=new T.CircleGeometry(1,48),rim=new T.TorusGeometry(1,.066,6,48);
  const fill=(color,opacity)=>new T.MeshBasicMaterial({color,transparent:true,opacity,depthWrite:false});
  const lemon=fill(gold,.81),mint=fill(0x62ffac,.36),away=fill(0xc2d8fd,.48),plum=mat(ink,-1);
  const cues=F.stageCues(root,A,39,28);
  const still=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const toys=stripes.map(([light,dark])=>{
   const ball=group(root),skin=group(ball),face=group(ball);
   for(let j=0;j<8;j++)mesh(skin,panel,j%4===1?cream:j%2?dark:light,0,0,0,1,1,1,1).rotation.y=j*PI/4;
   batchParts(skin);
   mesh(face,cone,dark,0,-.646,0);
   oval(face,white,-.21,.358,.396,.13,.065,.071).rotation.z=.62;
   for(const d of [-1,1]){
    oval(face,ink,d*.172,.054,.578,.049,.082,.043);
    oval(face,rose,d*.289,-.04,.524,.066,.04,.04)
   }
   oval(face,ink,0,-.062,.592,.092,.083,.04);
   oval(face,rose,0,-.105,.622,.054,.027,.021);
   batchParts(face);
   F.foregroundProp(ball);
   const marker=group(root);
   const disk=mesh(marker,floor,lemon,0,.063,0);
   disk.rotation.x=-PI/2;
   mesh(marker,rim,plum,0,.074,0).rotation.x=PI/2;
   const glow=mesh(marker,rim,white,0,.085,0,.94,.94,.78);
   glow.rotation.x=PI/2;

   const burst=group(root);
   for(let j=0;j<10;j++){
    const a=tau*j/10;
    box(burst,j%2?white:lemon,sin(a),.23*(j%3),cos(a),.1,.09,.3).rotation.y=a
   }
   batchParts(burst);
   return {ball,skin,marker,disk,glow,burst}
  });
  return (w,t,me=-1)=>{
   const now=w.visualT??w.t;
   cues.begin();
   for(let j=0;j<toys.length;j++){
    const b=w.play.balls[j],{ball,skin,marker,disk,glow,burst}=toys[j];
    ball.visible=marker.visible=burst.visible=false;
    if(!b)continue;
    const {age,x,y,z,f}=flight(b,now),hit=b.rally>0;
    if(w.play.golden)for(let k=0;k<10;k++){
     const phase=tau*k/10+(still?0:t*1.3);
     cues.bead(k%2?cream:gold,x+.82*cos(phase),y+min(.82,3.91-y,y-.084)*sin(phase),z,.079)
    }
    // Gold celebrates an extended rally. It stays worth one point.
    const long=hit&&b.rally>=5;
    // Mint celebrates a return, coral marks a dropped point.
    if(b.fromX&&age<.45)for(const flare of burst.children)flare.material=long?lemon:hit?mat(0x75ffab,-1):mat(0xff7652,-1);
    const pop=(age+(hit?0:.15))/.42;
    if(b.fromX&&pop>=0&&pop<1){
     burst.visible=true;
     burst.position.set(b.fromX,.19+.57*sin(PI*pop),b.fromZ);
     burst.scale.setScalar(.28+(long?1.32:1.03)*pop);burst.rotation.y=pop*(long?1.3:.64)
    }
    if(age<0)continue;
    ball.visible=marker.visible=true;
    marker.position.set(b.x,.013*j,b.z);marker.scale.set(b.r,1,b.r);
    disk.material=cover(w,b)?mint:activeSide(w,me,b)?lemon:away;
    glow.scale.z=.68+.31*sin(15*t+f*4);
    const size=hit||!b.fromX?1:min(1,.12+age*6);
    const squash=1-.28*(max(0,1-age*6)+clamp(1-(b.end-now)*8,0,1));
    ball.position.set(x,y,z);ball.scale.set(size*(2-squash),size*squash,size);
    ball.rotation.set(-.93,.17*sin(t*4),.21*sin(f*tau)*sign(b.side));
    skin.rotation.y=sign(b.side)*f*PI;
    // Widen and darken the footprint at impact. This distinguishes
    // the live balloon from its future landing position on the court.
    const r=.74-.122*y;
    cues.shadow(x,.117,z,r,r*.91);
    // Trace the actual remaining descent. Multiple balloons can cross
    // paths, so match each arc to the stripe on that particular balloon.
    if(f>.17&&f<.84){
     for(let k=1;k<7;k++){
      const at=now+(b.end-now)*k/7;
      const tail=flight(b,at);
      if(Math.hypot(tail.x-x,tail.z-z,tail.y-y)<.69)continue;
      const dot=.095-.006*k;
      cues.bead(k%2?stripes[j][0]:0xfffceb,tail.x,tail.y,tail.z,dot)
     }
    }
   }
   cues.finish()
  }
 }
 function hud(w,i,{ctx,project}){
  const now=w.visualT??w.t;
  const cue=F.courtCue(ctx,project);
  for(const b of w.play.balls){
   if(w.t<b.start)continue;
   const [x,y,u]=project(b.x,b.z),r=u*b.r,covered=cover(w,b);
   const f=clamp((b.end-now)/(b.end-b.start),.003,1);
   const ours=activeSide(w,i,b),urgent=ours&&!covered&&f<.3;
   if(covered&&diving(w,covered,b)){
    cue.ring(b,b.r+.46);cue.stroke('#a1fcff',.073,'#392448',.047)
   }
   // Keep a complete landing circle even on the last sliver of the timer.
   // Both curves lie on the actual court plane, including at the back net.
   if(w.play.golden){
    cue.ring(b,b.r+.135);cue.stroke('#ffdb34',.083,'#35175e',.06)
   }
   cue.ring(b,b.r);
   cue.stroke(urgent?'#ff6636':covered?'#57ffbd':ours?'#fff6bf':'#c2d8fd',urgent?.089:.041);
   cue.ring(b,b.r,f);
   cue.stroke(covered?'#73ffba':!ours?'#c2d8fd':urgent?'#fff':'#fff070',.106,'#3b165a',.06);
   if(urgent){
    ctx.beginPath();
    for(const d of [-1,1]){
     cue.line(b.x+d*(b.r-.12),b.z-.15,true);
     cue.line(b.x+d*(b.r-.33),b.z);
     cue.line(b.x+d*(b.r-.12),b.z+.15)
    }
    cue.stroke('#fff3b8',.096,'#be2d3f',.062)
   }
   if(covered){
    ctx.beginPath();ctx.moveTo(x-r*.21,y+r*.32);ctx.lineTo(x-r*.053,y+r*.46);ctx.lineTo(x+r*.22,y+r*.17);
    ctx.strokeStyle='#005345';ctx.lineWidth=max(6,u*.215);ctx.stroke();
    ctx.strokeStyle='#acffdc';ctx.lineWidth=max(3,u*.11);ctx.stroke()
   }
  }
  const p=w.b[i],b=p&&focus(w,p);
  if(!b||len(p,b)<=b.r)return;
  const [x,y,u]=project(p.x,p.z),[tx,ty]=project(b.x,b.z);
  ctx.save();ctx.translate(x,y);ctx.rotate(Math.atan2(ty-y,tx-x));
  ctx.translate(.75*u,0);
  ctx.beginPath();ctx.moveTo(.24*u,0);ctx.lineTo(-.16*u,-.20*u);
  ctx.lineTo(-.056*u,0);ctx.lineTo(-.16*u,.20*u);ctx.closePath();
  ctx.lineWidth=max(3,.104*u);ctx.strokeStyle='#331356';ctx.stroke();
  ctx.fillStyle='#fff156';ctx.fill();ctx.restore()
 }
 function fallback(ctx,w,project,i=-1){
  const [x,y,u]=project(0,0),now=w.visualT??w.t;
  for(const d of [-1,1]){
   ctx.fillStyle=d<0?'#d23773':'#137fbe';
   ctx.fillRect(x,y-3.14*u,d*4.94*u,6.28*u)
  }
  for(let j=-10;j<=10;j++){
   ctx.fillStyle=j%2?'#fffbe5':'#ff3366';
   ctx.fillRect(x-u*.084,y+(j-.5)*u*.30,u*.168,.30*u)
  }
  for(const b of w.play.balls)if(w.t>=b.start){
   const [a,c]=project(b.x,b.z);
   ctx.fillStyle=cover(w,b)?'#62ffac5c':activeSide(w,i,b)?'#ffd224cf':'#c2d8fd7a';
   ctx.beginPath();ctx.ellipse(a,c,u*b.r,.85*u*b.r,0,0,tau);ctx.fill()
  }
  for(const b of w.play.balls){
   const pos=flight(b,now);if(pos.age<0)continue;
   const [a,c]=project(pos.x,pos.z);
   ctx.fillStyle='#391953';ctx.beginPath();ctx.ellipse(a,c,.26*u,.13*u,0,0,tau);ctx.fill();
  }
 }
 function foreground(ctx,w,project){
  for(const [j,b] of w.play.balls.entries()){
   const pos=flight(b,w.visualT??w.t);if(pos.age<0)continue;
   const [a,c,u]=project(pos.x,pos.z),h=c-.52*pos.y*u;
   ctx.fillStyle='#'+stripes[j][1].toString(16).padStart(6,'0');
   ctx.beginPath();ctx.arc(a,h,.57*u,0,tau);ctx.fill();
   ctx.strokeStyle='#fff';ctx.lineWidth=.071*u;ctx.stroke();
   ctx.fillStyle='#ffef98';ctx.beginPath();ctx.ellipse(a,h,.32*u,.56*u,0,0,tau);ctx.fill();
   ctx.fillStyle='#391953';
   for(const d of [-1,1]){ctx.beginPath();ctx.arc(a+d*.14*u,h,.055*u,0,tau);ctx.fill()}
  }
 }
 F.add(39,{
  title:'Bouncy Volley',kind:'team',sides,seconds:38,action:'Dash',
  short:'Race to gold circles to bump balloons over the net.',
  lesson(s){
   return {goal:'Keep balloons off your floor!',
    how:'Steer to gold. Tap Dash to chase or dive at the last second. Stop on green!',
    points:s?.sidesBySeat?.length===3?'Each drop gives rivals +1. Solo gets wider rings and faster Dash.':'Each drop gives the other team 1 point. The trailing team hits faster!'}
  },
  hint(w,i){
   if(i<0)return w.play.golden?'No drops? Closest to center wins!':'Cover the gold circles!';
   const p=w.b[i],b=focus(w,p);
   if(!b){
    const incoming=w.play.balls.filter(ball=>ball.side===p.team&&w.t>=ball.start);
    if(!incoming.length)return 'Get ready for the next balloon!';
    return incoming.some(ball=>!cover(w,ball))?'Teammate rushing in!':'Team covered! Watch the net'
   }
   if(diving(w,p,b))return 'Dive!';
   if(canDive(w,p,b)&&p.wait<=0)return 'Run to gold · Dash now to dive!';
   if(len(p,b)<=b.r)return w.play.golden?'Get close to the center!':'Stay here to bump!';
   if(p.guideUntil>w.t)return 'Running to gold · Steer to adjust!';
   return p.wait>0?'Keep running · Steer to gold!':b.fast?'Run or tap Dash · Fast return!':'Run or tap Dash to reach gold!'
  },
  banner(w){
   const q=w.play;
   if(q.golden){
    if(q.finished)return q.scores[0]===q.scores[1]?'Draw!':sides[q.winner]+' wins!'+(q.bySave?' · Closest save!':'');
    const k=leader(q);
    if(q.closest?.[0]==null)return '★ Golden balloon · Next point wins!';
    return 'Closest save · '+(k<0?'Tied!':sides[k])+' · '+Math.ceil(38-w.t)+'s'
   }
   if(w.t-q.point<.9)return sides[q.winner]+' +1!'+(q.lastRally>=5?' · '+q.lastRally+' returns!':'');
   if(w.t-q.diveSave<.74)return 'P'+(q.diver+1)+' · Diving save!';
   if(q.balls.some(b=>b.fast&&w.t>=b.start&&w.t-b.start<.45))return 'Fast return!';
   if(w.t>=17&&w.t<20&&deadlock(w))return 'Extra balloon in '+Math.ceil(20-w.t);
   if(q.finale&&w.t<22)return q.balls.length===3?'Three balloons!':'Two balloons!';
   if(w.t>=26&&q.scores[0]===q.scores[1])return 'Tied · Guard the gold circles!';
   const n=max(...q.balls.map(b=>b.rally));
   if(n>=5&&q.best===n)return 'Best rally! ×'+n;
   return n>=2?'Rally ×'+n+' · Faster!':q.best>=5?'Beat '+q.best+' returns!':'Keep it up!'
  },
  init,step,skill:dash,guide,bot,art,hud,fallback,foreground
 });
})();
