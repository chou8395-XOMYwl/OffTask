// Two real-time, shared toy courts. All hits and pickups run on the room clock.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{clamp,len,rand}=F;
 const {min,max,abs,hypot,sin,cos,PI}=Math,tau=2*PI;
 const berry=0xfc2273,blue=0x057ee8,gold=0xffdc32,milk=0xfff6e4;
 const live=w=>w.b.filter(p=>!p.left),end=4.72,mouth=1.63;
 const sideNames=['Berry','Blue'];
 function soccerSetup(w){
  const n=w.b.length,count=n<5?1:n<9?2:3;
  const size=[0,1].map(k=>w.b.filter(p=>p.team===k).length);
  const used=[0,0];
  for(const p of w.b){
   const k=p.team,dir=k?-1:1,j=used[k]++;
   p.x=-dir*(1.96+.58*(j%2));p.z=(j-(size[k]-1)/2)*min(2.55,5.5/max(1,size[k]-1));
   p.dx=dir;p.dz=0;p.wind=0
  }
  w.play.balls=Array.from({length:count},(_,j)=>{
   const lane=(j-(count-1)/2)*2.18;
   return {lane,x:0,z:lane,vx:0,vz:0,roll:0,ready:.45,contact:-1,touch:-1,serve:0}
  });
  w.play.lastGoal=-5;w.play.lastTeam=-1;
  reach(w)
 }
 // A team down a player can cover more space with each kick.
 function reach(w){
  const size=[0,0];
  for(const p of w.b)if(!p.left)size[p.team]++;
  for(const p of w.b){
   p.aid=clamp(max(...size)/max(1,size[p.team])-1,0,1);
   // The first two defenders share multiple balls. Keep some extra
   // reach but avoid letting them sweep both lanes with one tap.
   const bonus=min(.55,p.aid*(size[p.team]===2?.8:.72));
   p.reach=1.56*(1+bonus)
  }
 }
 function closest(w,p){
  let best=null,r=p.reach;
  for(const b of w.play.balls){
   const d=len(b,p);
   if(b.ready<=w.t&&d<=r){best=b;r=d}
  }
  return best
 }
 // Let a one-thumb player join the scramble. Lock onto one rolling ball
 // per neutral Kick. Running into it still fires the normal automatic shot.
 function chase(w,p){
  let nearest=Infinity,ball;
  for(const b of w.play.balls){
   const cost=len(p,b)+max(0,b.ready-w.t)*4.8;
   if(cost<nearest){ball=b;nearest=cost}
  }
  if(!ball)return;
  p.pursuit=w.play.balls.indexOf(ball);p.serve=ball.serve;
  p.guideUntil=w.t+1.5
 }
 function guidedBall(w,p){
  const b=w.play.balls[p.pursuit];
  if(w.t<p.guideUntil&&b&&b.serve===p.serve)return b
 }
 // Stay on your own side of the ball and meet it in the same lane.
 // A late save from behind still shoots toward the opposing net.
 const linedUp=(p,b)=>(p.team?-1:1)*(b.x-p.x)>=0&&abs(b.z-p.z)<.75;
 const kickReady=(w,p,b)=>b&&!(p.wait>0||p.dizzy>0||p.out||p.left)&&w.t-b.contact>(b.immunity||.2);
 const kickOpen=(w,b)=>b.ready<=w.t&&w.b.some(p=>kickReady(w,p,b)&&b===closest(w,p));
 function powerReady(w,i){
  const p=w.b[i],b=p&&closest(w,p);
  return !!kickReady(w,p,b)&&linedUp(p,b)
 }
 function strike(w,p,b,strong){
  p.guideUntil=0;
  const side=p.team?-1:1,dx=end*side-b.x;
  const miss=clamp(p.mz*.8+(b.z-p.z)*.38,-1,1);
  // Always shoot toward the opposite goal, even if a defender faces home.
  const dz=strong?miss-b.z:(b.z-p.z)*.65-b.z;
  // Long rallies in a crowd used to bounce between the same pair
  // forever. Let each return build speed until the ball breaks free.
  b.returns=(b.returns||0)+1;
  const rush=clamp((b.returns-3)*.1,0,.55);
  const power=strong&&linedUp(p,b);
  // Record impact on the court rather than on the rolling ball. The
  // same contact must survive an immediate goal or a rival's return.
  if(power)b.burst={at:w.t,x:b.x,z:b.z,seat:w.b.indexOf(p),team:p.team};
  b.power=power;
  const vx=side*max(.15,abs(dx)),v=(power?9.4:strong?8.2:5.22)*(1+rush)/hypot(vx,dz);
  // Outnumbered two to one, a defender needs a little separation
  // before the next opponent can strike the same ball.
  b.vx=v*vx;b.vz=v*dz;b.contact=w.t;b.touch=w.b.indexOf(p);
  b.immunity=.2+.055*p.aid+(p.aid===1?.06:0)+.18*rush;
  if(strong){
   // Only a real power shot clears space. A whiff can never shove a rival
   // away from play, and a teammate remains free to chase the rebound.
   for(const q of w.b){
    if(q.team===p.team||len(q,b)>1.45)continue;
    F.shove(w,p,q,{dir:[q.x-b.x,q.z-b.z],distance:power?1.53:1.27,guard:1.12})
   }
   p.wind=0;p.wait=.88-.15*p.aid;p.air=.29;
   if(power)F.say(w,p,'Power kick!',.47);
   F.fx(w,p,'punch')
  }
 }
 function swing(w,p){
  const ball=closest(w,p);
  // Keep two ticks of contact grace, or three at a 2-to-1 disadvantage.
  p.swing=w.t;p.wind=w.t+(p.aid===1?.17:.12);p.wait=.54;
  if(ball&&w.t-ball.contact>(ball.immunity||.2))strike(w,p,ball,true);
  else if(!ball&&(w.at-p.press>=760||hypot(p.mx,p.mz)<.1))chase(w,p)
 }
 function soccerStep(w){
  reach(w);F.separate(w,.64);
  const q=w.play,now=w.t;
  // A double-value beachball joins the current rally for the last ten seconds.
  // The old balls stay live even if the new one arrives during a shot.
  if(now>=20&&!q.finale){
   q.finale=true;
   const lane=rand(w.seed+373)>.5?2.95:-2.95;
   q.balls.push({gold:true,lane,x:0,z:lane,vx:0,vz:0,roll:0,ready:20.53,contact:-1,touch:-1,serve:0})
  }
  for(const b of q.balls){
   if(now<b.ready)continue;
   b.x+=b.vx*.05;b.z+=b.vz*.05;
   b.roll+=b.vx*.094;
   b.vx*=.985;b.vz*=.985;
   if(abs(b.z)>=3.39){
    b.z=clamp(b.z,-3.39,3.39);b.vz*=-.81
   }
   if(abs(b.x)>=end){
    if(abs(b.z)<=mouth){
     const k=Number(b.x<0);
     q.goalValue=b.gold?2:1;
     F.award(w,k,q.goalValue);q.lastGoal=now;q.lastTeam=k;
     if(b.touch>=0){
      const scorer=w.b[b.touch];
      if(scorer.team===k){F.say(w,scorer,'Goal! +'+q.goalValue);F.fx(w,scorer,'dance')}
     }
     b.serve++;b.returns=0;b.ready=now+1.26;b.contact=-1;b.touch=-1;
     b.x=b.vz=b.vx=0;b.z=b.lane;continue
    }
    b.x=clamp(b.x,-end,end);b.vx*=-.9
   }
   if(now-b.contact<=(b.immunity||.2))continue;
   // A short wind-up window catches a ball arriving between phone updates.
   let pick=null,dist=Infinity,power=false;
   for(const p of w.b){
    if(p.left)continue;
    const d=len(p,b),strong=p.wind>=now;
    if(d>(strong?p.reach*.73:1.03))continue;
    if(!strong&&(now-b.contact<.36||hypot(p.vx,p.vz)<.42||hypot(b.vx,b.vz)>5.65))continue;
    if(strong&&!power||strong===power&&d<dist){pick=p;dist=d;power=strong}
   }
   if(pick)strike(w,pick,b,power)
  }
 }
 const colors=[0xff3477,0x39edfb,0xffde0a,0x8bff34];
 const candyTeams=['Vacuum','Snack Pack'],burstReach=1.55,tackleReach=1.04;
 function drop(w,c){
  // Try several points, keeping the one with most clearance if crowded.
  let best=-1;
  for(let i=0;i<14;i++){
   const id=++w.play.roll;
   const pos={x:8.65*(rand(id)-.5),z:6.22*(rand(id+57)-.5)};
   let nearest=5;
   for(const a of w.play.drops)if(a!==c&&a.eaten==null)nearest=min(nearest,len(a,pos));
   for(const p of w.b)if(!p.left)nearest=min(nearest,len(p,pos)/(p.team?1:1.45));
   if(nearest>best){best=nearest;c.x=pos.x;c.z=pos.z}
   if(best>.72)break
  }
  c.eaten=null;c.start=w.t;c.by=-1
 }
 function refill(w){
  const q=w.play;
  q.tally=[0,0];q.charge=0;q.done=false;q.round++;q.jackpot=false;q.bonusTeam=-1;
  for(const p of w.b){p.guideUntil=0;p.snack=-1}
  q.drops=[];
  for(let j=0;j<8+Math.ceil(w.b.length*.45);j++){
   const c={};drop(w,c);q.drops.push(c)
  }
 }
 function candySetup(w){
  Object.assign(w.play,{roll:w.seed,round:0,slurp:-2});
  let k=0;
  for(const [i,p] of w.b.entries()){
   if(i===w.lead){p.x=0;p.z=0;p.giant=1.35;continue}
   const a=(k+++.25)*tau/(w.b.length-1);
   p.x=3.34*cos(a);p.z=2.5*sin(a)
  }
  refill(w);vacuumSize(w)
 }
 const restTime=w=>max(0,w.t-w.play.slurp-1.05);
 const readyCharge=w=>w.play.slurp>=(w.play.round-1)*6?clamp(restTime(w)/.25,0,1):0;
 function suctionRadius(n,charge,aimed){
  // Large crews can tackle the vacuum from several sides. A rested
  // Slurp reaches a little farther without enlarging its shove radius.
  const range=(n<=1?1.22:n<4?1.70:n<7?1.60:1.52)*Math.sqrt(max(1,n));
  const cap=3.9+.075*clamp(n-7,0,2);
  // Guided Slurps travel toward the next sweet. Until the court is
  // full, that extra movement needs a narrower intake than steering.
  if(!aimed&&n>=6&&n<10)return min(cap,range)*(.97+.05*charge);
  return min(cap,range)*(n>=2?1+(n>=7?.14:.075)*charge:1)
 }
 // Allow a player to release the stick to tap Slurp without losing
 // the aim they set up in the preceding second.
 const aimedSweep=w=>w.t-w.play.lastSteer<=1;
 function previewRadius(w){
  const p=w.b[w.lead];
  return suctionRadius(live(w).length-1,readyCharge(w),aimedSweep(w)||hypot(p.mx,p.mz)>=.1)
 }
 function vacuumSize(w){
  const n=live(w).length-1;
  w.play.radius=suctionRadius(n,w.play.charge||0,w.play.wide);
  // Waiting briefly after the cooldown grants a longer pulse, even while steering.
  w.play.pulse=(n>1?.60:.49)+clamp(.055*n,0,.19)*(w.play.charge||0);
  // In a crowd, automatic pursuit covers much of the court. Holding
  // the stick trades that assist for a longer sweep. Latch the choice
  // at the start of the pulse so changing direction cannot extend it.
  if(n>=6)w.play.pulse+=w.play.aimed?(n>=10?.04:0):-.165;
  w.play.lip=.55+.075*min(n,8)
 }
 function gulp(w,p,i){
  if(w.play.done){p.wait=.08;return}
  const neutral=hypot(p.mx,p.mz)<.1;
  if(i===w.lead){
   const q=w.play;
   // A short sweep recharges between presses. A wider suction ring
   // needs a smaller nudge. Steering always overrides the guide.
   q.charge=readyCharge(w);q.aimed=!neutral;q.wide=q.aimed||aimedSweep(w);
   if(neutral){
    const rest=restTime(w);
    const nudge=clamp(.64-.15*q.radius,.1,.45);
    p.guideUntil=w.t+min(.98,nudge+2.8*rest)
   }
   q.slurp=w.t;p.wait=.98;F.fx(w,p,'dance');
   // A small burst at the mouth of the vacuum makes room. It never
   // grows to cover the entire suction circle in a twelve-seat game.
   for(const other of w.b){
    if(other.team===p.team||len(other,p)>burstReach)continue;
    F.shove(w,p,other,{distance:1.42,guard:1.26})
   }
  }else{
   p.boost=.45;p.wait=1.1;p.tackled=false;F.fx(w,p,'jump');
   if(neutral){
    // Keep chasing after a pickup, even when a teammate gets there
    // first. Only the initial burst can tackle the vacuum.
    const crowded=live(w).length>=5;
    if(crowded)p.wait=.95;
    p.snack=nearestSweet(w,p);
    // Keep the first dash generous. Chain-tapping still gives the full
    // burst, but cuts the hands-free chase short between refills.
    const rushed=w.t-p.lastDash<1.22;
    p.guideUntil=w.t+(rushed?(crowded?.64:.82):crowded?1.1:.93);
    p.lastDash=w.t
   }
  }
 }
 function nearestSweet(w,p){
  let dist=Infinity,target=-1;
  for(const [j,c] of w.play.drops.entries()){
   if(c.eaten!=null)continue;
   // Spread assisted runners out. The sweet is still available to
   // anyone, and manual steering always takes priority.
   const claimed=p.team&&w.b.some(v=>v!==p&&v.snack===j&&v.guideUntil>w.t&&v.team&&!v.left);
   const d=len(p,c)*(c.gold?.64:1)+(claimed?3:0);
   if(d<dist){target=j;dist=d}
  }
  return target
 }
 // Dash into the vacuum between bursts. A crowd cannot pin it down or
 // cancel a Slurp that's already underway. Count one hit per dash.
 function vulnerable(w){
  const p=w.b[w.lead];
  return !w.play.done&&!p.left&&!(p.guardUntil>w.t)&&w.t-w.play.slurp>w.play.pulse
 }
 function tackle(w){
  const boss=w.b[w.lead];
  if(!vulnerable(w))return;
  let attacker=null,r=tackleReach;
  for(const p of w.b){
   if(p.left||p.team===boss.team||!p.boost||p.tackled||p.shoveUntil>w.t)continue;
   const d=len(p,boss);
   if(d<=r){attacker=p;r=d}
  }
  if(attacker&&F.shove(w,attacker,boss,{distance:.96,guard:1.4})){
   attacker.tackled=true;w.play.tackleAt=w.t;
   F.say(w,attacker,'Stuffed!',.47)
  }
 }
 function candyStep(w){
  const q=w.play;
  if(q.done){
   if(w.t>=q.round*6&&q.round<5)refill(w);
   return
  }
  if(w.t>=q.round*6-.95){
   q.done=true;
   const [a,b]=q.tally;
   q.winner=a===b?-1:Number(b>a);
   if(a+b>0){
    if(a>=b)F.award(w,0);
    if(b>=a)F.award(w,1)
   }
   for(const p of live(w)){
    if(q.winner<0||p.team===q.winner)p.air=.74;
    else p.squash=.55;
    p.wait=0;p.boost=0
   }
   return
  }
  // One giant golden sweet per shower. It drops well clear of the vacuum
  // so the crowd can race to it, and it vanishes after the first bite.
  if(!q.jackpot&&w.t>=q.round*6-3.85){
   const bonus={gold:true};
   drop(w,bonus);q.drops.push(bonus);q.jackpot=true
  }
  const boss=w.b[w.lead];
  if(w.at-boss.press<760&&hypot(boss.mx,boss.mz)>=.1)q.lastSteer=w.t;
  vacuumSize(w);
  tackle(w);
  const age=w.t-q.slurp,suck=age>=0&&age<=q.pulse;
  const radius=suck?q.radius:min(q.lip,.42+max(0,hypot(w.b[w.lead].vx,w.b[w.lead].vz)*.15));
  for(const c of q.drops){
   if(c.eaten!=null){
    if(!c.gold&&w.t-c.eaten>=.55)drop(w,c);
    continue
   }
   if(w.t-c.start<(c.gold?.47:.18))continue;
   let best=Infinity,who=-1;
   for(const [i,p] of w.b.entries()){
    // Don’t gift a round to an idle player if a sprinkler lands on them.
    if(p.left||!p.started)continue;
    const d=len(c,p);
    const range=p.team?(c.gold?.93:.625)+(p.boost?.12:0):radius;
    if(d<range&&d<best){best=d;who=i}
   }
   if(who<0)continue;
   c.by=who;c.eaten=w.t;
   const p=w.b[who];
   if(c.gold){
    q.bonusTeam=p.team;q.bonusAt=w.t;
    F.say(w,p,'Gold +3!',.58);F.fx(w,p,'dance')
   }
   p.nibbled=c.gold?3:1;
   q.tally[p.team]+=p.nibbled;p.nibble=w.t
  }
 }
 function court(root,A){
  const {T,deck,group,oval,mesh,box,mat,cyl,ring,batchParts}=A;
  deck(root,0x23c6cd,0x0564ae,0xffd752);
  const paint=group(root),white=mat(0xfffce4,-1);
  for(let i=-5;i<=5;i++){
   if(i%2===0)box(paint,mat(0x3bced1,-1),i,.012,0,.96,.012,7.52);
  }
  box(paint,white,0,.028,0,.055,.01,7.44);
  ring(paint,white,0,.041,0,1.18,.04);
  const posts=[];
  for(const d of [-1,1]){
   const tint=d<0?berry:blue;
   box(paint,white,0,.032,d*3.68,9.62,.018,.046);
   box(paint,white,3.97*d,.035,0,.047,.014,4.17);
   box(paint,mat(tint,-1),4.83*d,.045,0,.45,.025,mouth*2);
   for(let i=-6;i<=6;i++)box(paint,white,d*5.03,.17,i*.26,.038,.32,.028);
   for(const h of [.17,.32])box(paint,white,d*5.03,h,0,.035,.032,3.1);
   for(const s of [-1,1]){
    box(paint,white,4.43*d,.03,2.06*s,.94,.02,.044);
    mesh(paint,cyl,tint,4.83*d,.37,s*mouth,.115,.72,.115);
    mesh(paint,cyl,milk,4.83*d,.42,s*mouth,.12,.17,.12);
    oval(paint,gold,d*4.83,.79,s*mouth,.155,.15,.155,1);
    // Striped life preservers at the corners.
    const x=d*4.56,z=s*3.26;
    ring(paint,0xff613d,x,.16,z,.34,.115);
    for(const m of [-1,1]){
     box(paint,milk,x+m*.34,.172,z,.229,.2,.128);
     box(paint,milk,x,.172,z+m*.34,.128,.2,.229)
    }
    for(let j=0;j<3;j++){
     const x=d*(2.35+j*.49);
     box(paint,white,x,.04,s*.135,.36,.02,.084).rotation.y=s*d*.79
    }
    for(let j=0;j<8;j++){
     const x=d*(.61+j*.44);
     oval(paint,j%2?milk:gold,x,.065,s*3.85,.124,.11,.12)
    }
   }
   const flare=ring(root,mat(gold,-1),d*4.58,.11,0,1,.09);
   posts.push(flare)
  }
  batchParts(paint);
  const confetti=Array.from({length:14},(_,j)=>box(root,mat([berry,gold,blue,milk][j%4],-1),0,0,0,.16,.078,.062));
  const cues=F.stageCues(root,A,34,32);
  // A smooth spin uses a single striped hull per beachball. Material
  // selection happens once when the bonus ball joins the pitch.
  const hull=new T.SphereGeometry(.485,5,12,0,PI/4+.002);
  const shell=new T.SphereGeometry(.525,24,16);
  const keyline=new T.MeshBasicMaterial({color:0x291542,side:T.BackSide});
  const balls=Array.from({length:4},(_,j)=>{
   const base=group(root),ball=group(base),skin=group(ball);
   for(let k=0;k<8;k++){
    const tint=k%2?0xfffef9:[0xff4943,0xffd524,0x1976e7,0xfc258b][((k/2)+j)%4];
    mesh(skin,hull,tint,0,0,0,1,1,1,1).rotation.y=k*PI/4
   }
   batchParts(skin);
   const wedges=skin.children[0],paint=wedges.instanceColor.clone();
   const golden=paint.clone();
   for(let k=0;k<8;k++)new T.Color(k%2?0xffb20a:0xffea23).toArray(golden.array,3*k);
   skin.rotation.x=.72;
   for(const s of [-1,1])oval(skin,0xffffe6,0,.476*s,0,.122,.021,.122);
   // Keep the spinning panels crisply outlined even in front of a white
   // jersey. The shell shares the ball's transform, including on re-serves.
   mesh(ball,shell,keyline,0,0,0);
   F.foregroundProp(ball);
   const circle=ring(base,mat(gold,-1),0,.11,0,.68,.047);
   const halo=ring(base,mat(0xfff461,-1),0,.115,0,.57,.044);
   const smear=group(base);
   for(const k of [-1,0,1])oval(smear,white,k*.217,.32,-.57+.1*Math.abs(k),.052,.045,.41-.12*Math.abs(k));
   batchParts(smear);
   return {base,ball,circle,halo,smear,wedges,paint,golden,serve:-1,born:-1,last:-1}
  });
  const pulses=Array.from({length:12},()=>ring(root,mat(0xfffc7a,-1),0,.09,0,1,.042));
  return (w,t,me)=>{
   const q=w.play,focus=me<0?null:closest(w,w.b[me]);
   const pursuit=me>=0&&guidedBall(w,w.b[me]);
   const age=w.t-q.lastGoal;
   posts.forEach((flare,k)=>{
    flare.visible=k!==q.lastTeam&&age<.68;
    if(flare.visible)flare.scale.set(.45+age,.8+age*1.5,.8+age*1.5)
   });
   confetti.forEach((o,j)=>{
    const f=age/.84;
    o.visible=f>=0&&f<1;
    if(!o.visible)return;
    const dir=q.lastTeam?-1:1;
    o.position.set(dir*(4.62-f*(1.2+rand(j*61)*1.35)),.2+sin(PI*f)*(1.2+rand(j*102)),(1.2+f*3)*sin(j*4.3));
    o.rotation.set(t*4+j,t*6-j,t*12+j)
   });
   cues.begin();
   balls.forEach((o,j)=>{
    const b=q.balls[j];
    if(!b){o.base.visible=false;return}
    // Continue the last trajectory on screen between room frames. A new
    // serve teleports directly to center rather than flying across the net.
    if(o.at!==w.at){o.at=w.at;o.clock=t}
    const ahead=clamp(t-o.clock,0,.125),dt=clamp(t-o.last,0,.1);
    const smooth=o.born===w.born&&b.serve===o.serve?1-Math.exp(-dt*22):1;
    o.last=t;o.serve=b.serve;o.born=w.born;
    if(o.gold!==!!b.gold){
     o.gold=!!b.gold;
     o.halo.visible=o.gold;
     o.wedges.instanceColor.copy(o.gold?o.golden:o.paint);
     o.wedges.instanceColor.needsUpdate=true
    }
    // The incoming serve casts a shadow at the exact point where it
    // becomes playable. Keep height independent of the ball's size.
    const arrive=clamp((w.t+ahead-b.ready+.45)/.45,0,1);
    const scale=o.gold?1.21:1;
    o.base.visible=arrive>0;o.base.scale.setScalar(scale);
    const p=o.base.position;
    p.x+=(clamp(b.x+b.vx*ahead,-end,end)-p.x)*smooth;
    p.z+=(clamp(b.z+b.vz*ahead,-3.4,3.4)-p.z)*smooth;
    const rush=clamp((hypot(b.vx,b.vz)-3.5)/4.7,0,1);
    o.smear.visible=rush>.08;
    if(o.smear.visible){o.smear.rotation.y=Math.atan2(b.vx,b.vz);o.smear.scale.z=.7+rush*.65}
    o.ball.rotation.z=-(b.roll+b.vx*ahead*1.88);
    o.ball.rotation.y=.26*sin(t*2.4+j);
    const age=w.t+ahead-b.contact;
    const squeeze=b.power&&!cues.reduced&&age<.23?.265*sin(PI*clamp(age/.23,0,1)):0;
    o.ball.scale.set(1+squeeze,1-squeeze,1);
    const kick=(b.power?.49:.31)*sin(PI*clamp((w.t+ahead-b.contact)/.62,0,1));
    const cast=scale*(.29+.32*arrive-.36*kick);
    if(o.base.visible){
     cues.shadow(p.x,.065,p.z,cast*1.2,cast*1.04);
     if(arrive===1)cues.shadow(p.x,.066,p.z,cast*.72,cast*.65)
    }
    const drop=cues.reduced?.55:clamp(4.17+b.lane,1.19,1.83);
    o.ball.position.y=.59+.06*sin(t*5+j)+kick+drop*(1-arrive*arrive)/scale;
    // Forecast the first 300 ms of an uncontested kick.
    // Stop at the rail or goal line, never draw through a rebound.
    if(rush>.05){
     let x=b.x,z=b.z,vx=b.vx,vz=b.vz;
     for(let k=1;k<=6;k++){
      x+=vx*.05;z+=vz*.05;vx*=.985;vz*=.985;
      if(abs(x)>=end||abs(z)>=3.39)break;
      if(hypot(x-p.x,z-p.z)<scale*.57)continue;
      const r=.139-.009*k;
      cues.bead(b.gold?gold:milk,x,.108,z,r,.04,r)
     }
    }
    // On TV light the footprint when a player can actually strike.
    // Personal views highlight only the current player's own opportunity.
    const open=me<0?kickOpen(w,b):b===focus&&kickReady(w,w.b[me],b);
    o.circle.visible=open||b===focus||b===pursuit;
    o.circle.material=open?mat(0x86ffc9,-1):white;
    o.circle.scale.setScalar(1+.1*sin(14*t))
   });
   cues.finish();
   pulses.forEach((pulse,j)=>{
    const p=w.b[j],age=w.t-(p?.swing??-1);
    pulse.visible=!!p&&!p.left&&age>=0&&age<.31;
    if(pulse.visible){pulse.position.set(p.x,.14,p.z);pulse.scale.setScalar((.26+age*2.4)*p.reach)}
   })
  }
 }
 function candyShop(root,A){
  const {T,deck,group,oval,mesh,box,mat,cyl,ring,batchParts}=A;
  deck(root,0x9165df,0x4f2399,0xff6eac);
  const icing=group(root);
  for(let j=-5;j<=5;j++)for(let k=-4;k<=4;k++){
   if(abs(j)>4&&abs(k)>3)continue;
   box(icing,mat(j%2?0xb284ec:0xb19cef,-1),j*.91,.019,k*.872,.159,.018,.044).rotation.y=rand(j*17+k)*tau
  }
  for(const d of [-1,1]){
   for(let j=-9;j<=9;j++)oval(icing,j%2?milk:berry,j*.51,.08,d*3.88,.25,.126,.136);
   for(let j=-6;j<=6;j++)oval(icing,j%2?milk:berry,d*5.01,.08,j*.49,.14,.13,.244);
   // Two candy-striped dispensers with little gold cranks and glass globes.
   const x=d*4.69,z=-3.44;
   mesh(icing,cyl,berry,x,.38,z,.44,.72,.44,1);
   mesh(icing,cyl,milk,x,.66,z,.48,.1,.48);
   oval(icing,gold,x,.48,z+.43,.136,.122,.05,1);
   box(icing,0x40165d,x,.238,z+.44,.29,.14,.048);
   for(let k=0;k<6;k++)oval(icing,colors[k%4],x+.27*sin(k*1.05),.923+.11*(k%2),z+.247*cos(k*1.05),.164,.164,.164,1);
   oval(icing,berry,x,1.39,z,.32,.11,.32,1);
   oval(icing,gold,x,1.53,z,.1);
   oval(root,new T.MeshPhongMaterial({color:0xd1faff,opacity:.32,transparent:true,depthWrite:false,shininess:45}),x,1.05,z,.48);
  }
  batchParts(icing);
  const vac=group(root),body=group(vac);
  mesh(body,cyl,0x4c225b,0,.145,0,.846,.20,.846);
  mesh(body,cyl,berry,0,.25,0,.87,.18,.87,1);
  ring(body,0xff8ac7,0,.36,0,.77,.105);
  for(let i=0;i<11;i++){
   const a=tau*i/11;
   box(body,gold,.8*sin(a),.382,.8*cos(a),.1,.08,.15).rotation.y=a
  }
  batchParts(body);
  // Suction mouth and chattering teeth.
  oval(vac,0x470d4a,0,.24,.838,.42,.161,.115);
  for(const k of [-1,1])box(vac,milk,k*.081,.32,.925,.13,.105,.054);
  const waves=[0,1,2].map(i=>ring(root,mat(i===1?gold:milk,-1),0,.11,0,1,.026));
  const cues=F.stageCues(root,A,37,40);
  const ballGeo=new T.SphereGeometry(1,14,9);
  const balls=Array.from({length:15},(_,i)=>{
   const ball=group(root);
   const orb=mesh(ball,ballGeo,colors[i%4],0,0,0,.212,.212,.212,1);
   oval(ball,mat(0xffffff,-1),-.073,.181,.092,.059,.025,.043);
   return {ball,orb}
  });
  const crown=ring(root,mat(0xfff883,-1),0,.13,0,.64,.064);
  let at=-1,clock=0;
  return (w,t,me=-1)=>{
   if(w.at!==at){clock=t;at=w.at}
   const q=w.play,p=w.b[w.lead],now=w.t+clamp(t-clock,0,.16);
   vac.visible=!p.left;
   vac.position.set(p.x,.035*sin(t*12),p.z);body.rotation.y=t*2;
   const age=now-q.slurp;
   // The vacuum breathes in as its suction rings converge.
   const draw=age>=0&&age<q.pulse?sin(PI*age/q.pulse):0;
   vac.scale.set(1+.11*draw,1+.48*draw,1+.11*draw);
   for(const [j,r] of waves.entries()){
    const stage=(age-j*.075)/(q.pulse-.12);
    r.visible=!p.left&&stage>=0&&stage<1;
    if(r.visible){r.position.set(p.x,.096,p.z);r.scale.setScalar(.54+(q.radius-.54)*(1-stage))}
   }
   crown.visible=false;
   cues.begin();
   // A visible intake tells runners how far the vacuum's next Slurp
   // can reach. Use the same recharge as gulp().
   if(me!==w.lead&&!q.done&&!p.left&&p.wait<=.05&&w.b.length>1){
    const r=previewRadius(w);
    for(let k=0;k<16;k++){
     const a=k*PI/8,x=p.x+r*cos(a),z=p.z+r*sin(a);
     if(abs(x)<4.87&&abs(z)<3.65)cues.bead(0xffea74,x,.117,z,.054,.042,.10,-a)
    }
   }
   balls.forEach(({ball,orb},j)=>{
    const c=q.drops[j];
    if(!c){ball.visible=false;return}
    const victim=c.by>=0?w.b[c.by]:null;
    const f=victim?clamp((now-c.eaten)/.32,0,1):0;
    const born=clamp((now-c.start)/(c.gold?.47:.18),0,1);
    orb.material=mat(c.gold?0xffc70c:colors[j%4],1);
    if(c.gold&&!victim){
     crown.visible=true;crown.position.set(c.x,.133,c.z);crown.scale.setScalar(1+.14*sin(t*9))
    }
    const x=c.x+((victim?.x??c.x)-c.x)*f,z=c.z+((victim?.z??c.z)-c.z)*f;
    ball.visible=f<1;
    const cast=(c.gold?1.71:1)*(.52+.48*born)*(1-f);
    cues.shadow(x,.063,z,.37*cast,.33*cast);
    // Compress onto the floor when pickups become legal. The golden
    // candy has a substantially longer warning than ordinary sweets.
    const landing=clamp((now-c.start-(c.gold?.47:.18))/.23,0,1);
    const bounce=cues.reduced?0:.18*sin(PI*landing);
    ball.position.set(x,.27+(c.gold?.12:0)+.65*sin(f*PI)+(cues.reduced?.65:1.55)*(1-born*born)+bounce+.038*sin(5*t+j),z);
    // Shrink the last few frames of the swallow instead of hiding the
    // player's face under a crowd of simultaneous pickups.
    ball.scale.setScalar((1-f)*(.67+.33*born)*(c.gold?1.86:1))
   });
   cues.finish()
  }
 }
 function fallbackDot(ctx,project,p,r,color,highlight){
  const [x,y,u]=project(p.x,p.z);
  ctx.beginPath();ctx.arc(x,y,r*u,0,tau);ctx.fillStyle=color;ctx.fill();
  ctx.lineWidth=max(1,r*u*.15);ctx.strokeStyle=highlight?'#fffb36':'#fff';ctx.stroke()
 }
 function targetBot(w,p,i){
  // Bots in practice mode react at staggered intervals and don't always hit.
  const j=Math.round(w.t*20)+i*7;
  if(j%5)return [p.mx,p.mz,false];
  const court=w.g===34,q=w.play;
  let best,nearest=Infinity;
  for(const v of court?q.balls:q.drops){
   if(v.eaten!=null||court&&v.ready>w.t+.3)continue;
   const dist=len(p,v)*(v.gold?.61:1);
   if(dist<nearest){nearest=dist;best=v}
  }
  if(!best)return [0,0,false];
  const speed=.83/max(nearest,.16);
  if(!court&&i===w.lead&&w.b.length>=8){
   // A big-room vacuum has the reach to cover several lanes. Stay
   // nearer the center and break formation to race for the gold.
   const scale=best.gold?1:clamp(.61-.085*(w.b.length-8),.28,.61);
   return [best.x*scale-p.x,best.z*scale-p.z,w.t-q.slurp>=1.25]
  }
  const fire=court?nearest<p.reach+.1&&rand(j*1.26)>.38:rand(j*1.89)>(i===w.lead?.12:.42);
  return [(best.x-p.x)*speed,(best.z-p.z)*speed,fire]
 }
 // A pair of chevrons marks the launch side. Each phone gets one ball,
 // using the same priority as a tap. On TV only light actual power shots.
 function powerGuide(w,i,ctx,cue){
  const actor=w.b[i],focus=actor&&(closest(w,actor)||guidedBall(w,actor));
  for(const b of w.play.balls){
   if(b.ready>w.t||actor&&b!==focus)continue;
   for(const team of [0,1]){
    if(actor&&team!==actor.team)continue;
    const aligned=p=>kickReady(w,p,b)&&linedUp(p,b)&&b===closest(w,p);
    const lit=actor?aligned(actor):w.b.some(p=>p.team===team&&aligned(p));
    if(!lit&&!actor)continue;
    const d=team?-1:1;
    // Never lead a defender through the back of their own goal.
    if(d*b.x<1.37-end)continue;
    ctx.beginPath();
    for(const distance of [.91,1.23]){
     const x=b.x-d*distance;
     cue.line(x-d*.14,b.z-.21,true);
     cue.line(x+d*.08,b.z);cue.line(x-d*.14,b.z+.21)
    }
    cue.stroke(lit?'#89ffcd':'#fff9cd',lit?.113:.069,team?'#054ac6':'#ba0756',.075)
   }
  }
 }
 function beachHud(w,i,ctx,project){
  const cue=F.courtCue(ctx,project);
  powerGuide(w,i,ctx,cue);
  // A projected arrowhead at the end of the six simulation steps stays
  // visible through a crowd. Cut it off at the first wall or goal line.
  const shots=[false,false];
  for(const b of w.play.balls){
   const speed=hypot(b.vx,b.vz);
   const impact=b.burst,age=((w.visualT??w.t)-impact?.at)/.33;
   if(age>=0&&age<1){
    const skip=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    const r=skip?.91:.41+.95*age;
    ctx.save();ctx.globalAlpha=1-age;
    ctx.beginPath();
    for(let j=0;j<9;j++){
     const dx=cos(j*tau/9),dz=sin(j*tau/9),outer=r+.31*(1-age);
     cue.line(impact.x+r*dx,impact.z+r*dz,true,.33);
     cue.line(impact.x+outer*dx,impact.z+outer*dz,false,.33)
    }
    cue.stroke('#fff397',.091,impact.team?'#054ac6':'#ba0756',.073);
    ctx.restore()
   }
   if(b.gold&&(w.t>=b.ready||!b.serve)&&ctx.fillText){
    const [x,y,u]=project(b.x,b.z,1.21);
    ctx.save();ctx.font='1000 '+clamp(.39*u,11,25)+'px system-ui';
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.strokeStyle='#562048';ctx.lineWidth=clamp(u*.11,3,7);
    ctx.strokeText?.('×2',x,y);ctx.fillStyle='#fff282';ctx.fillText('×2',x,y);ctx.restore()
   }
   if(w.t<b.ready||speed<3.74)continue;
   const dx=b.vx/speed,dz=b.vz/speed;
   const rail=dz?(Math.sign(dz)*3.39-b.z)/dz:Infinity;
   const goal=dx?(Math.sign(dx)*end-b.x)/dx:Infinity;
   const reach=min(rail,goal,speed*.05*(1-.985**6)/.015);
   if(goal<=reach&&abs(b.z+goal*dz)<=mouth)shots[+(dx<0)]=true;
   if(reach<.95)continue;
   const x=b.x+dx*reach,z=b.z+dz*reach;
   ctx.beginPath();
   cue.line(x-.22*dx+.15*dz,z-.22*dz-.15*dx,true);
   cue.line(x,z);cue.line(x-.22*dx-.15*dz,z-.22*dz+.15*dx);
   cue.stroke(b.gold?'#ffe32e':'#fffaf3',.091,'#351b63',.061)
  }
  // The scoring plane and mouth match the simulation. Light the target
  // end for each phone and both live nets on the TV.
  for(let team=0;team<2;team++){
   const x=(team?-1:1)*end;
   const goal=w.t-w.play.lastGoal<.7&&team===w.play.lastTeam;
   const age=(w.visualT??w.t)-20;
   const opening=w.play.finale&&age>=0&&age<.9;
   const pulse=opening?sin(Math.PI*age/.45)**2:0;
   if(opening){
    ctx.beginPath();cue.line(x,-mouth,true);cue.line(x,-mouth,false,1.04);
    cue.line(x,mouth,false,1.04);cue.line(x,mouth);
    cue.stroke('#ffe852',.064+.077*pulse,'#af431e',.04)
   }
   const hot=goal||shots[team]||opening,own=i<0||team===w.sides[i];
   if(!own&&!hot)continue;
   ctx.beginPath();cue.line(x,-mouth,true);cue.line(x,mouth);
   cue.stroke(hot?'#fff178':'#fff',hot?.138:.055,hot?'#bc5630':team?'#134fbe':'#ac1657',.072)
  }
 }
 function vacuumHud(w,i,ctx,project){
  const q=w.play,p=w.b[w.lead];
  if(p.left)return;
  const cue=F.courtCue(ctx,project),age=w.t-q.slurp;
  const active=age>=0&&age<=q.pulse,preview=!active&&p.wait<=.05;
  // Show both cooldown phases without replacing the true suction radius.
  if(age>=0&&age<1.3&&q.slurp>=(q.round-1)*6){
   const [x,y,u]=project(p.x,p.z,1.73),h=clamp(.87*u,15,56);
   const charge=clamp(age/1.3,0,1);
   ctx.beginPath();ctx.moveTo(x-h*.5,y);ctx.lineTo(x+h*.5,y);cue.stroke('#4d2467',.134);
   ctx.beginPath();ctx.moveTo(x-h*.5,y);ctx.lineTo(x+h*(charge-.5),y);
   cue.stroke(active?'#ff6490':age<.98?'#7afde7':'#ffd537',.074,'#231456',0)
  }
  ctx.save();
  cue.box(-4.96,-3.76,4.96,3.76);ctx.clip();
  // Only candy within this radius can be inhaled. Use the actual latched
  // width during a pulse, then a broken line for the next available sweep.
  if(active||preview){
   const r=active?q.radius:previewRadius(w);
   if(!active)ctx.setLineDash([cue.unit*.19,cue.unit*.16]);
   cue.ring(p,r);
   cue.stroke(active?'#fff9c4':'#ffdb53',active?.076:.048,'#4b155e',.053);
   ctx.setLineDash([])
  }
  // Keep the tackle cue distinct from the much wider intake. The vacuum
  // sees its own knockback range, runners see where a dash will connect.
  if(i===w.lead){
   if(preview||age<.14){
    cue.ring(p,burstReach);cue.stroke('#ff95ae',.056,'#66215c')
   }
  }else if(vulnerable(w)){
   cue.ring(p,tackleReach);cue.stroke('#80ffdf',.08,'#13506b')
  }
  ctx.restore()
 }
 F.add(34,{
  title:'Beachball Blitz',kind:'team',sides:sideNames,seconds:30,
  action:(w,i)=>powerReady(w,i)?'Power!':'Kick',inRange:powerReady,
  short:'Tap Kick to chase. Line up behind the ball and kick when close!',
  lesson(s){
   return {goal:s.me<0?'Score in the opposite net':s.sidesBySeat[s.me]?'Shoot left into pink!':'Shoot right into blue!',
    how:'Tap Kick to chase. Get behind the ball and tap Power on green to shoot harder and bump rivals!',
    points:'Each goal scores +1. The big gold ball scores +2 in the final 10s!'}
  },
  hint(w,i){
   if(i<0)return 'Berry shoots right · Blue shoots left';
   const p=w.b[i],b=closest(w,p);
   if(kickReady(w,p,b)){
    const crowded=w.b.some(q=>q.team!==p.team&&!q.left&&!q.air&&!(q.guardUntil>w.t)&&len(q,b)<=1.45);
    if(linedUp(p,b))return crowded?'Tap Power to bump and shoot!':'Tap Power for a stronger kick!';
    return crowded?'Kick to bump!':'Kick now or get behind for Power!'
   }
   if(guidedBall(w,p))return 'Chasing! Get behind for Power!';
   if(p.wait>0||b)return 'Get behind the ball for Power!';
   return p.team?'Shoot left · Tap Kick to chase':'Shoot right · Tap Kick to chase'
  },
  banner(w){
   if(w.t-w.play.lastGoal<1.08)return sideNames[w.play.lastTeam]+' goal! +'+(w.play.goalValue||1);
   const hit=w.play.balls.find(b=>w.t-b.burst?.at<.48);
   if(hit)return 'P'+(hit.burst.seat+1)+' · Power kick!';
   if(w.play.balls.some(b=>b.returns>3))return 'Fast rally!';
   if(w.play.finale)return 'Gold ball ×2!';
   if(w.t>=17)return 'Gold ball in '+Math.ceil(20-w.t);
   return w.play.balls.length===1?'Attack the far net!':w.play.balls.length+' balls in play'
  },
  init:soccerSetup,step:soccerStep,skill:swing,bot:targetBot,art:court,
  guide:guidedBall,
  hud(w,i,{text,ctx,project}){
   beachHud(w,i,ctx,project);
   // The goal is painted in the opposing color. A short pair of
   // moving chevrons in YOUR color points the way at every restart.
   const now=w.visualT??w.t,elapsed=w.play.lastGoal<0?now:now-w.play.lastGoal;
   if(elapsed<1.8)for(let side=0;side<2;side++){
    if(i>=0&&w.sides[i]!==side)continue;
    const d=side?-1:1;
    const [x,y,u]=project(d*(3.48+.19*sin(8*elapsed)),0);
    ctx.save();ctx.globalAlpha=clamp((1.8-elapsed)/.35,0,1);
    ctx.lineCap='round';ctx.lineJoin='round';
    ctx.beginPath();
    for(const j of [-.17,.17]){
     ctx.moveTo(x+u*d*(j-.18),y-u*.34);
     ctx.lineTo(x+u*d*(j+.13),y);
     ctx.lineTo(x+u*d*(j-.18),y+u*.34)
    }
    ctx.lineWidth=max(5,u*.209);ctx.strokeStyle='#fff';ctx.stroke();
    ctx.lineWidth=max(3,u*.122);ctx.strokeStyle=side?'#046cfa':'#fa1176';ctx.stroke();ctx.restore()
   }
   if(i>=0)text({x:w.sides[i]?-4.37:4.37,z:0},'GOAL',-2.27,'#fffc90')
  },
  fallback(ctx,w,project,i){
   for(const d of [-1,1]){
    const [x,y,u]=project(end*d,0);
    ctx.fillStyle=d<0?'#ff357e':'#18ceff';ctx.fillRect(x-u*.23,y-mouth*u*.86,u*.46,mouth*u*1.72)
   }
   for(const b of w.play.balls)if(b.ready<=w.t){
    const [x,y,u]=project(b.x,b.z);
    ctx.beginPath();ctx.ellipse(x,y,.56*u,.4*u,0,0,tau);
    ctx.fillStyle='#23174f66';ctx.fill()
   }
  },
  foreground(ctx,w,project,i){
   const focus=i<0?null:closest(w,w.b[i]);
   for(const b of w.play.balls)if(b.ready<=w.t){
    const open=i<0?kickOpen(w,b):b===focus&&kickReady(w,w.b[i],b);
    const [x,y,u]=project(b.x,b.z),r=u*(b.gold?.61:.47);
    ctx.save();ctx.translate(x,y-u*.27);ctx.rotate(b.roll);
    for(let j=0;j<8;j++){
     ctx.beginPath();ctx.moveTo(0,0);ctx.arc(0,0,r,j*PI/4,(j+1)*PI/4);ctx.closePath();
     ctx.fillStyle=b.gold?(j%2?'#ffaf15':'#ffef32'):j%2?'#fff':['#ff4431','#ffcc24','#1976e7','#fc258b'][j/2];
     ctx.fill()
    }
    ctx.beginPath();ctx.arc(0,0,r,0,tau);ctx.lineWidth=.129*u;ctx.strokeStyle='#281643';ctx.stroke();
    if(open){ctx.lineWidth=.064*u;ctx.strokeStyle='#73ffe8';ctx.stroke()}
    ctx.beginPath();ctx.arc(0,0,r*.26,0,tau);ctx.fillStyle='#fff';ctx.fill();ctx.restore()
   }
  }
 });
 F.add(37,{
  title:'Gumball Guzzle',kind:'boss',sides:candyTeams,seconds:30,
  action:(w,i)=>i===w.lead?'Slurp':'Dash',
  guide(w,p){
   if(w.play.done)return;
   const j=nearestSweet(w,p);
   if(p.team)p.snack=j;
   return w.play.drops[j]
  },
  short:'Grab candy. Slurp pushes rivals away. Dash into the vacuum!',
  lesson(s){
   return {goal:'Grab the most gumballs!',
    how:s.me<0?'Slurp bumps the Snack Pack. Dash into the vacuum to push it back!':
     s.me===s.lead?(s.sidesBySeat?.length>=7?'Slurp to bump. Steer as you tap for a longer sweep. Wait for Charged!':'Tap Slurp to gulp candy and bump rivals. Wait a beat to recharge!'):
     'Tap Dash to chase candy. Bump the vacuum between Slurps!',
    points:'Gold is worth 3 sweets. Win a shower for +1. Ties give both +1. Five showers.'}
  },
  hint(w,i){
   const q=w.play;
   if(q.done)return q.winner>=0?candyTeams[q.winner]+' +1!':q.tally[0]?'Tie! Both +1':'No candy this time';
   if(q.bonusTeam>=0&&w.t-q.bonusAt<.75)return candyTeams[q.bonusTeam]+' got gold!';
   if(q.jackpot&&q.bonusTeam===-1)return 'Grab the gold! ×3';
   if(i<0)return readyCharge(w)>=.99?'Charged!':vulnerable(w)?'Dash now!':'Slurp clears space';
   const p=w.b[i],boss=w.b[w.lead];
   if(i!==w.lead){
    if(!p.wait&&vulnerable(w)&&len(p,boss)<2.5)return 'Dash now! Bump the vacuum';
    return p.guideUntil>w.t?'Follow the ring · Steer to turn':'Run over candy or tap Dash!'
   }
   if(readyCharge(w)>=.99)return 'Slurp now! Charged';
   if(!p.wait&&w.b.some(a=>a.team!==p.team&&!a.left&&!a.air&&!(a.guardUntil>w.t)&&len(p,a)<=burstReach))return 'Tap Slurp to bump!';
   return p.wait<=.05?'Tap Slurp to chase candy!':p.guideUntil>w.t?'Gliding · Steer to turn':'Steer toward a cluster!'
  },
  banner(w){
   const q=w.play,sec=max(0,q.round*6-.95-(w.visualT??w.t));
   return q.round+'/5 · '+q.tally[0]+' vs '+q.tally[1]+' · '+(q.done?'Time!':sec.toFixed(1)+'s')
  },
  hud(w,i,{ctx,project,text}){
   if(w.play.done)return;
   if(ctx&&project)vacuumHud(w,i,ctx,project);
   if(i<0){
    const boss=w.b[w.lead],full=readyCharge(w)>=.99;
    // Hold this cue by the vacuum, clear of the shared shower timer.
    if(full||vulnerable(w))text?.(boss,full?'Charged!':'Dash now!',boss.z< -2?1.37:-1.34,full?'#fff588':'#8bffdb');
    return
   }
   const p=w.b[i];
   if(p.guideUntil>w.t&&!p.left){
    // Follow the actual assigned sweet, including a new assignment if
    // someone eats it. On a manual turn the guide disappears immediately.
    const c=w.play.drops[p.team?p.snack:nearestSweet(w,p)];
    if(c&&c.eaten==null){
     const [x,y,u]=project(c.x,c.z),r=u*(c.gold?.58:.39);
     ctx.beginPath();ctx.ellipse(x,y,r,r*.8,0,0,tau);
     ctx.lineWidth=max(4,u*.123);ctx.strokeStyle='#451454';ctx.stroke();
     ctx.lineWidth=max(2,u*.063);ctx.strokeStyle='#95fff9';ctx.stroke()
    }
   }
   if(w.t-p.nibble<.21&&!p.tag)text(p,'+'+(p.nibbled||1),-1.24,'#fff896')
  },
  init:candySetup,step:candyStep,skill:gulp,bot:targetBot,art:candyShop,
  speed:(w,p)=>p.team?(p.boost?8:4.8):5.05,
  fallback(ctx,w,project){
   const p=w.b[w.lead],q=w.play,[x,y,u]=project(p.x,p.z);
   ctx.beginPath();ctx.arc(x,y,(w.t-q.slurp<=q.pulse?q.radius:.85)*u,0,tau);
   ctx.strokeStyle='#ffe873';ctx.lineWidth=.07*u;ctx.stroke();
   for(const [j,c] of q.drops.entries())if(c.eaten==null)fallbackDot(ctx,project,c,c.gold?.415:.22,c.gold?'#ffbe11':'#'+colors[j%4].toString(16),!!c.gold)
  }
 });
})();
