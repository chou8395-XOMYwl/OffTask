// Two small stages with a common room clock. The seed and all game
// state used by prediction live in play, never in renderer-local timers.
(()=>{
 const F=globalThis.PartyCore.festival;
 const {sin,cos,PI,hypot,min,max,floor}=Math;
 const {rand,clamp,len}=F;
 const ink=0x1a1845,white=0xfff9de,gold=0xffcf30,mint=0x39ffd4;

 const crews=['Berry','Blue'],paint=[0xff2e73,0x248fff];
 const hex=n=>'#'+n.toString(16).padStart(6,'0');
 const clock=w=>w.visualT??w.t;
 const unit=x=>clamp(x,0,1);
 const low=()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
 const heading=(p,g,scale=1)=>[(g.x-p.x)*scale,(g.z-p.z)*scale];
 const moving=(w,p)=>w.at-p.press<760&&hypot(p.mx,p.mz)>.1;
 function ring2(c,project,p,r,col,width=.065){
  const [x,y,u]=project(p.x,p.z,.06);
  c.beginPath();c.ellipse(x,y,r*u,r*u*.84,0,0,2*PI);
  c.lineWidth=max(2,u*width);c.strokeStyle=hex(col);c.stroke()
 }
 function dot(c,x,y,r,col){
  c.fillStyle=hex(col);c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()
 }
 function badge(c,project,p,h,label,color,size){
  const [x,y,u]=project(p.x,p.z,h),r=max(8,u*size);
  dot(c,x,y,r+max(1.2,u*.03),color);dot(c,x,y,r,ink);
  c.font='1000 '+r*1.47+'px system-ui';c.fillStyle=hex(color);
  c.textAlign='center';c.textBaseline='middle';c.fillText(label,x,y+r*.03,r*1.64)
 }
 function ground(c,project,x,z,w,h,col){
  const [a,b]=project(x-w/2,z-h/2),[u,v]=project(x+w/2,z+h/2);
  c.fillStyle=hex(col);c.fillRect(a,b,u-a,v-b)
 }
 // Twilight tide. Every lantern banks the whole catch. Until then the
 // fireflies are visible, and a well-aimed dash can steal two of them.
 const homes=[{x:-4,z:-1.96},{x:4,z:-1.96},{x:0,z:2.86}];
 const shelter=1.04,limit=5;
 function wing(w,b,t){
  const theta=2*PI*b.j/w.play.flies.length;
  const a=theta+.53*t+.086*sin(t*2+b.j);
  const r=b.j%2?.59:1;
  return {x:3.13*r*cos(a),z:-.44+1.89*r*sin(a)}
 }
 function initNight(w,s){
  const n=w.b.length,a=w.play;
  a.seed=w.seed%9973;
  a.flies=Array.from({length:min(16,max(9,n+6))},(_,j)=>({j,up:0}));
  a.flares=[-2,-2,-2];
  w.b.forEach((p,i)=>{
   const t=2*PI*(i+.5)/n;
   Object.assign(p,{x:2.62*cos(t),z:2.09*sin(t),swarm:0,started:!!s.people[i].bot,
    steals:0,delivers:0,again:0,ward:0,swiped:false})
  })
 }
 const nearest=(p,a)=>a.reduce((best,b)=>!best||len(p,b)<len(p,best)?b:best,null);
 const closestBug=(w,p)=>nearest(p,w.play.flies.filter(b=>b.up<=w.t).map(b=>wing(w,b,w.t)));
 const hunt=(w,p)=>nearest(p,w.b.filter(q=>q!==p&&!q.left&&q.ward<=w.t&&q.swarm>=2&&!q.boost));
 function dash(w,p){
  let [dx,dz]=moving(w,p)?[p.mx,p.mz]:[0,0];
  if(!dx&&!dz){
   const victim=hunt(w,p);
   const target=p.swarm>=2?nearest(p,homes):victim&&len(victim,p)<2.45?victim:closestBug(w,p);
   [dx,dz]=target?heading(p,target):[p.dx,p.dz]
  }
  const d=hypot(dx,dz)||1;
  p.dx=dx/d;p.dz=dz/d;
  p.burstX=p.dx;p.burstZ=p.dz;p.boost=.29;p.wait=1.12;p.swiped=false;
  F.fx(w,p,'jump')
 }
 function nightStep(w){
  const a=w.play,n=w.b.length,claims=[];
  // Resolve movement first, then a bank, then the closest competing
  // dash. Touching a lantern this tick always saves the shipment.
  const first=(a.seed+Math.round(w.t*20))%n;
  for(const p of w.b){
   if(p.left||!p.started||p.dizzy)continue;
   if(p.boost>0){
    p.x=clamp(p.x+p.burstX*.43,-4.65,4.65);p.z=clamp(p.z+p.burstZ*.43,-3.4,3.4)
   }
   const k=homes.findIndex(v=>len(v,p)<=shelter);
   if(p.swarm&&k>=0){
    const gain=p.swarm;
    p.score+=gain;p.delivers++;p.swarm=0;p.again=w.t+.17;p.boost=0;
    a.flares[k]=w.t;
    a.spark={at:w.t,by:w.b.indexOf(p),gain};
    F.say(w,p,'Saved +'+gain,.59);F.fx(w,p,'dance')
   }
  }
  const bugs=a.flies.map(b=>[b,wing(w,b,w.t)]);
  for(let j=0;j<n;j++){
   const p=w.b[(j+first)%n];
   if(p.left||!p.started||p.again>w.t||p.dizzy||p.swarm>=limit)continue;
   if(!moving(w,p)&&!p.boost)continue;
   if(p.boost&&!p.swiped)for(const q of w.b){
    if(q===p||q.left||!q.swarm||q.ward>w.t||q.boost)continue;
    const d=len(p,q);if(d<.98)claims.push({p,q,d})
   }
   for(const [b,pos] of bugs){
    if(b.up>w.t)continue;
    const d=len(p,pos);
    if(d<=(p.boost?.80:.59))claims.push({p,b,d})
   }
  }
  for(const {p,b,q} of claims.sort((x,y)=>x.d-y.d)){
   if(p.swarm>=limit||p.dizzy)continue;
   if(q){
    if(p.swiped||!q.swarm||q.ward>w.t)continue;
    const taken=min(2,q.swarm,limit-p.swarm);
    p.swiped=true;p.swarm+=taken;q.swarm-=taken;
    q.ward=w.t+.92;q.dizzy=.15;p.steals+=taken;
    q.vx=p.burstX*4.9;q.vz=p.burstZ*4.9;q.hit=1;
    a.robbery={at:w.t,by:w.b.indexOf(p),victim:w.b.indexOf(q),taken};
    F.fx(w,q,'bump');F.say(w,p,'Snatched '+taken+'!',.55);F.say(w,q,'Stolen!',.51)
   }else if(b.up<=w.t){
    p.swarm++;p.grab=w.t;b.up=w.t+(n>6?.59:1.02);
    if(p.swarm===limit)F.say(w,p,'Full!',.45)
   }
  }
  F.separate(w,.52)
 }
 function nightBot(w,p,i){
  const a=w.play;
  if(p.again>w.t||(w.t+.39*i)%2.81<.64)return [0,0,false];
  const victim=hunt(w,p),nearestHome=nearest(p,homes);
  const bank=p.swarm>=(2+i%3)||p.swarm&&(w.t>28||len(p,nearestHome)<1.65);
  if(!bank&&victim&&len(p,victim)<2.5&&!p.wait)return [...heading(p,victim),true];
  const target=bank?nearestHome:closestBug(w,p);
  if(!target)return [0,0,false];
  return [...heading(p,target),!p.wait&&len(p,target)>2.8&&rand(a.seed+i*23+p.delivers)>.35]
 }
 function nightHint(w,i){
  const p=w.b[i];
  if(!p)return 'Dash to steal · Save at any lantern!';
  return p.swarm?p.swarm+'/5 · Reach any lantern!':'Collect fireflies or dash into a rival!'
 }
 function nightBanner(w){
  const a=w.play,t=clock(w);
  if(a.robbery&&t-a.robbery.at<.8)return 'P'+(a.robbery.by+1)+' stole '+a.robbery.taken+' from P'+(a.robbery.victim+1)+'!';
  if(t>25)return 'Get to a lantern!';
  if(a.spark&&t-a.spark.at<.58)return 'P'+(a.spark.by+1)+' saved '+a.spark.gain+'!';
  return 'Catch a swarm · Race to any lantern'
 }
 // Boiler Buddies. Everyone controls a separate pressure chamber.
 // Contributions add to a single lift distance per team, normalized by
 // crew size. Resolve both finishes on the same tick before calling it.
 const colors=[0xff78a3,0x7cdfff],tower=k=>k?2.54:-2.54;
 const chamber=6,moon=100,crewSize=(w,k)=>max(1,w.b.filter(b=>!b.left&&b.team===k).length);
 function startHeat(w,s){
  const a=w.play;
  a.seed=w.seed%7289;
  if(!w.sides)w.sides=w.b.map((p,i)=>i%2);
  a.boilers=[0,1].map(()=>({distance:0,launch:-4,shown:0,bursts:0}));
  const seats=[0,0];
  w.b.forEach((p,i)=>{
   const k=w.sides[i],n=seats[k]++,count=w.sides.filter(side=>side===k).length;
   Object.assign(p,{team:k,started:!!s.people[i].bot,pumps:0,steam:0,shots:0,pumpAt:-2,blastAt:-2,fullAt:-2,lift:0,
    x:tower(k)+(n-(count-1)*.5)*min(1.38,4.42/count),z:0,dz:1,dx:0})
  })
 }
 // Each burner owns its contribution. An out-of-order press can change
 // that burner's last blast. Recompute the team total once after replay,
 // keeping every other seat (including prior lift from departed pilots).
 function syncRocket(w,p){
  const a=w.play,k=p.team,q=a.boilers[k];
  let lift=0,shots=0,launch=-2,full=-2;
  for(const b of w.b)if(b.team===k){
   lift+=b.lift;shots+=b.shots;
   launch=max(launch,b.blastAt);full=max(full,b.fullAt)
  }
  q.distance=min(moon,lift);q.bursts=shots;q.launch=launch;q.maxAt=full;
  const delta=floor(q.distance+1e-6)-a.scores[k];
  if(delta)F.award(w,k,delta)
 }
 const heatReplay={
  active:w=>!w.play.finished&&(w.play.arrive==null||w.t-w.play.arrive<=.25),
  fields:['steam','pumps','shots','pumpAt','blastAt','fullAt','lift'],
  restore(w,p){p.replaying=true},
  after(w,p){
   delete p.replaying;
   syncRocket(w,p);
   if(max(...w.play.scores)<moon)delete w.play.arrive
  }
 };
 function pump(w,p,i,pressed,delivery,button){
  // Presses may arrive together on one 50 ms room tick. Use the same
  // clock on the phone, in the worker and when replaying delayed taps.
  const at=Math.round(Number.isFinite(pressed)?pressed:w.t*1000);
  const a=w.play,blast=Math.round(p.blastAt*1000);
  p.wait=clamp(p.blastAt+.045-w.t,0,.045);
  if(at<0||at-blast<45||a.arrive!=null&&at>Math.round(a.arrive*1000))return;
  if(!button){
   if(p.steam===chamber||at-Math.round(p.pumpAt*1000)<65)return;
   p.steam++;p.pumps++;p.pumpAt=at/1000;p.squash=.135;
   if(!p.replaying&&p.steam===chamber)F.fx(w,p,'jump');
   return
  }
  if(!p.steam||at<Math.round(p.pumpAt*1000))return;
  // Waiting until the final pip doubles the effective lift per stroke.
  p.lift+=[0,.5,1,1.6,2.4,3.5,6.25][p.steam]/crewSize(w,p.team);
  p.shots++;p.blastAt=at/1000;p.wait=clamp(p.blastAt+.045-w.t,0,.045);p.air=.29;
  if(p.steam===chamber){p.fullAt=p.blastAt;if(!p.replaying)F.fx(w,p,'dance')}
  p.steam=0;
  if(!p.replaying)syncRocket(w,p)
 }
 function heatStep(w){
  const a=w.play;
  for(const q of a.boilers)q.shown+=(q.distance-q.shown)*.26;
  if(a.arrive==null&&max(...a.scores)>=moon)a.arrive=w.t;
  if(a.arrive!=null&&w.t-a.arrive>1.25)a.finished=true;
  for(const p of w.b){p.dx=0;p.dz=1}
 }
 function heatBot(w,p,i){
  const t=w.t;
  const interval=.152+.13*rand(w.play.seed+i*47+p.pumps*3);
  return [p.steam===chamber?1:-1,0,!p.wait&&t-p.pumpAt>interval&&t-p.blastAt>.22,p.steam===chamber?1:0]
 }
 function heatHint(w,i){
  const p=w.b[i];
  if(w.play.arrive!=null)return 'Touchdown!';
  if(!p)return 'Tap or hold Pump · Blast at six!';
  if(p.steam===chamber)return 'Full pressure · Blast!';
  if(!p.steam)return crews[p.team]+' · Tap or hold Pump!';
  return crews[p.team]+' · Pump '+p.steam+'/6 · Blast at six!'
 }
 function heatBanner(w){
  const a=w.play;
  if(a.arrive!=null)return a.scores[0]===a.scores[1]?'Photo finish · Tie!':crews[Number(a.scores[1]>a.scores[0])]+' reached the moon!';
  if(w.t>25)return 'Final countdown · Blast!';
  const maxed=a.boilers.filter(q=>clock(w)-q.maxAt<.58);
  if(maxed.length===1)return crews[a.boilers.indexOf(maxed[0])]+' · Full blast!';
  return 'First to 100 m wins!'
 }
 // A twilight lily pond, with hammered brass lanterns and paper wings.
 // Only the glow, wings and carrying lights move. Fused bug bodies
 // share one geometry. All of the twinkles use a single instance batch.
 function nightArt(root,A){
  const {T,group,deck,box,oval,cyl,mesh,mat,batchParts,ring,fuse}=A;
  deck(root,0x101e49,0x241645,0x1cbeb4);
  const set=group(root),trim=0xc67638,leaf=0x1c8579,brass=0xffb14b;
  const litMat=k=>mat(k,-1);
  const padGeo=new T.CylinderGeometry(.45,.47,.04,16,1,false,.29,5.75);
  for(let j=0;j<32;j++){
   const x=4.67*sin(j*PI/16),z=3.58*cos(j*PI/16);
   const r=.45+.52*rand(j+57);
   mesh(set,padGeo,j%3?leaf:0x2cae93,x,.045,z,r,1,r).rotation.y=j;
   if(j%3===0){
    for(let n=0;n<5;n++){
     const t=n*PI*.4;
     oval(set,n%2?0xff89be:0xffc5e9,x+.12*sin(t),.16,z+.12*cos(t),.089,.06,.146).rotation.y=t
    }
    oval(set,litMat(gold),x,.22,z,.072,.064,.072)
   }
  }
  for(let j=0;j<52;j++){
   const x=8.8*rand(j+773)-4.4,z=6.8*rand(j+27)-3.4;
   box(set,j%3?0x315782:0x438aa7,x,.014,z,.10+.27*rand(j+63),.016,.023)
  }
  const posts=homes.map(({x,z})=>{
   mesh(set,cyl,ink,x,.064,z,.80,.118,.80);
   mesh(set,cyl,trim,x,.147,z,.65,.10,.65);
   mesh(set,cyl,0x522342,x,.245,z,.52,.115,.52);
   for(const s of [-1,1])box(set,brass,x+.392*s,.68,z,.067,.85,.086);
   mesh(set,cyl,0x462656,x,1.13,z,.49,.126,.49);
   mesh(set,new T.CylinderGeometry(.19,.60,.28,8),0xe65c43,x,1.29,z);
   oval(set,brass,x,1.47,z,.138,.103,.138);
   const lamp=oval(root,litMat(gold),x,.697,z,.427,.46,.427);
   const halo=ring(root,litMat(gold),x,.143,z,.874,.057);
   const flare=ring(root,litMat(white),x,.148,z,.92,.073);
   return {lamp,halo,flare}
  });
  batchParts(set);
  const insects=Array.from({length:16},(_,j)=>{
   const g=group(root),b=group(g);
   oval(b,ink,0,.085,.146,.175,.14,.15);
   for(const d of [-1,1]){
    oval(b,white,d*.064,.185,.205,.026,.035,.032);
    oval(b,ink,d*.089,.236,.143,.017,.083,.017).rotation.z=-.6*d;
    oval(b,white,d*.132,.298,.143,.023)
   }
   fuse(b,'pondInsect186');
   const bulb=oval(g,litMat(mint),0,.03,-.07,.204,.19,.21);
   const wings=[-1,1].map(d=>oval(g,0xbff3ff,d*.21,.14,-.01,.209,.036,.108));
   return {g,bulb,wings}
  });
  const cues=F.stageCues(root,A,60,190);
  return (w,t)=>{
   const a=w.play,now=clock(w),beat=cues.reduced?0:t;
   cues.begin();
   posts.forEach(({lamp,halo,flare},j)=>{
    const p=homes[j],age=now-a.flares[j];
    lamp.material=litMat(gold);
    halo.material=litMat(gold);
    halo.scale.setScalar(1+.05*sin(beat*6));
    flare.visible=age>=0&&age<.5;
    if(flare.visible){
     flare.scale.setScalar(1+age*1.5);
     for(let n=0;n<10;n++){
      const f=age*2,h=n*PI/5,r=.53+.64*f;
      cues.bead(n%2?gold:white,p.x+cos(h)*r,.52+sin(f*PI)*1.19,p.z+sin(h)*r,.076*(1-f*.7))
     }
    }
   });
   insects.forEach(({g,bulb,wings},j)=>{
    const b=a.flies[j];
    g.visible=!!b&&b.up<=now;
    if(!g.visible)return;
    const pos=wing(w,b,now),swell=unit((now-b.up)*4);
    g.scale.setScalar(.58+.42*swell);
    g.position.set(pos.x,.51+.083*sin(beat*4+j),pos.z);
    bulb.material=litMat(mint);
    for(const [k,arm] of wings.entries())arm.rotation.z=(k?1:-1)*(.36+.52*sin(beat*23+j));
    cues.shadow(pos.x,.08,pos.z,.37,.26);
    for(let n=1;n<=3;n++){
     const tail=wing(w,b,now-n*.082);
     cues.bead(mint,tail.x,.38-.05*n,tail.z,.072-n*.012)
    }
   });
   for(const p of w.b)if(!p.left){
    for(let j=0;j<p.swarm;j++){
     const ang=beat*3.5+2*PI*j/p.swarm;
     const x=p.x+.56*cos(ang),z=p.z+.56*sin(ang);
     cues.bead(mint,x,.56+.21*sin(ang*2),z,.114);
     cues.bead(white,x,.62+.21*sin(ang*2),z,.06)
    }
    if(p.boost)for(let j=1;j<=4;j++)cues.bead(white,p.x-p.burstX*j*.24,.21,p.z-p.burstZ*j*.24,.086,.036,.076)
   }
   for(const h of homes)for(let j=0;j<5;j++)cues.bead(0xffbd5c,h.x+.061*sin(beat*4+j),.084,h.z+(h.z>0?-1:1)*(.64+j*.125),.31-.041*j,.018,.024);
   cues.finish()
  }
 }
 function gleam(c,x,y,u,col){
  const alpha=Number.isFinite(c.globalAlpha)?c.globalAlpha:1;
  for(const j of [1,.77,.54,.31]){
   c.globalAlpha=alpha*(.055+(1-j)*.175);dot(c,x,y,u*j,col)
  }
  c.globalAlpha=alpha
 }
 function nightHud(w,i,{ctx:c,project}){
  c.save();
  const a=w.play,t=clock(w),beat=low()?0:t;
  for(const [j,p] of homes.entries()){
   const [x,y,u]=project(p.x,p.z,.68);
   gleam(c,x,y,u*(1.16+.07*sin(beat*4+j)),gold);
   if(t-a.flares[j]<.58){
    const k=unit((t-a.flares[j])/.58);
    ring2(c,project,p,.94+k*.69,white,(1-k)*.12)
   }
  }
  for(const b of a.flies)if(b.up<=t){
   const pos=wing(w,b,t),[x,y,u]=project(pos.x,pos.z,.51);
   gleam(c,x,y,u*(.45+.08*sin(beat*5+b.j)),mint)
  }
  w.b.forEach((p,j)=>{
   if(p.left)return;
   if(p.ward>t)ring2(c,project,p,.53,mint,.06);
   if(p.swarm>0)badge(c,project,{x:p.x+(p.x>3.95?-.48:.48),z:p.z+.08},1.13,String(p.swarm),p.swarm===limit?gold:mint,j===i?.267:.212)
  });
  c.restore()
 }
 function nightFlat(c,w,project){
  const t=clock(w),beat=low()?0:t;
  ground(c,project,0,0,10.24,7.94,0x111c4e);
  for(let n=0;n<60;n++){
   const x=rand(n*3)*9.7-4.85,z=rand(n+102)*7.46-3.73;
   ground(c,project,x+.09*sin(beat*3+n),z,.12+rand(n)*.31,.034,n%3?0x214270:0x325a89)
  }
  for(let j=0;j<36;j++){
   const [x,y,u]=project(4.68*cos(j*PI/18),3.48*sin(j*PI/18));
   dot(c,x,y,u*(.21+.19*rand(j)),j%3?0x257e87:0x1b566a);
   if(j%3===0){
    for(let n=0;n<5;n++)dot(c,x+u*.115*cos(n*PI*.4),y+u*.115*sin(n*PI*.4),.097*u,0xff87b7);
    dot(c,x,y,.074*u,white)
   }
  }
  homes.forEach(p=>{
   const [x,y,u]=project(p.x,p.z);
   ring2(c,project,p,shelter,gold);
   dot(c,x,y,.54*u,ink);dot(c,x,y-.26*u,.46*u,gold);dot(c,x,y-.26*u,.31*u,white);
   c.fillStyle='#ff585d';c.beginPath();c.moveTo(x-u*.66,y-u*.56);
   c.lineTo(x,y-u*.94);c.lineTo(x+u*.66,y-u*.56);c.fill();
   for(let j=1;j<=3;j++)ground(c,project,p.x+.07*cos(j+beat*2),p.z+.33+j*.14,.58-.12*j,.051,0xe4954a)
  });
  for(const b of w.play.flies)if(b.up<=t){
   const pos=wing(w,b,t),[x,y,u]=project(pos.x,pos.z,.5);
   for(const d of [-1,1])dot(c,x+d*u*.19,y-u*(.11+.075*sin(beat*21+b.j)),.13*u,white);
   dot(c,x,y,.19*u,mint);dot(c,x,y,.11*u,white)
  }
  for(const p of w.b)if(!p.left)for(let j=0;j<p.swarm;j++){
   const a=j*2*PI/p.swarm+beat*4;
   const [x,y,u]=project(p.x+cos(a)*.58,p.z+sin(a)*.58);
   dot(c,x,y,.1*u,mint);dot(c,x,y,.051*u,white)
  }
 }
 // An open, side-on launchpad. The saved seat positions are never
 // affected by leg springs, flame motion or the scrolling stars.
 function station(w,p){
  const t=clock(w),lift=sin(PI*unit((t-p.blastAt)/.48));
  const scale=min(.42,1.87/max(1,w.b.filter(b=>b.team===p.team).length));
  return {x:p.x,y:-2.86+(low()?0:lift*.19),z:.25,yaw:0,scale,grouped:true}
 }
 function pumpPose(w,p,i,avatar,m,still){
  if(still)return;
  const t=clock(w),s=sin(PI*unit((t-p.pumpAt)/.185)),f=sin(PI*unit((t-p.blastAt)/.55));
  avatar.scale.y*=1-.19*s+.15*f;
  avatar.rotation.x+=.31*s-.19*f;
  m.arms.forEach((arm,j)=>arm.rotation.z=(j?1:-1)*(.43+1.56*f+.62*s))
 }
 function rocketY(q){return -1.23+3.42*unit(q.shown/moon)}
 const pulse=(q,t)=>unit(1-(t-q.launch)/.55);
 function heatArt(root,A){
  const {T,mesh,group,box,oval,mat,cyl,ring,batchParts,fuse}=A;
  const set=group(root),copper=0xde804c,steel=0x65749c,brass=0xffae57;
  const hot=k=>mat(k,-1);
  // Stars, moon, and launchpads float on the full-bleed sky.
  for(let j=0;j<14;j++){
   const size=.26+.28*rand(j+29),x=j*.8-5;
   box(set,hot(j%2?0x262860:0x1e204e),x,-1.8,-1.88,.79,1.3+size,.08)
  }
  for(let j=0;j<79;j++){
   const x=rand(j*3+1)*10.34-5.17,y=rand(j+3)*5.65-2.65,r=.012+.027*rand(j);
   oval(set,hot(j%5?0x9accff:gold),x,y,-1.67,r,r,.009);
   if(j%5===0){
    box(set,hot(white),x,y,-1.62,.137,.015,.02);
    box(set,hot(white),x,y,-1.62,.015,.137,.02)
   }
  }
  oval(set,hot(0x535795),.17,1.86,-1.57,1.03,1.03,.09);
  oval(set,hot(0xffefb2),0,1.99,-1.39,.94,.94,.12);
  for(const [x,y,r] of [[-.47,2.1,.24],[.22,2.56,.13],[.48,1.86,.14],[-.12,1.35,.16],[-.62,1.72,.10]]){
   oval(set,hot(0xeac990),x,y,-1.24,r,r*.9,.07);
   oval(set,hot(0xf8dda0),x-.036,y-.048,-1.16,r*.94,r*.67,.031)
  }
  for(const k of [0,1]){
   const x=tower(k),dir=k?1:-1;
   for(let j=0;j<13;j++){
    const edge=x+dir*1.97;
    box(set,hot(j%3===0?colors[k]:steel),edge,-1.38+j*.3,-.73,j%3===0?.42:.18,.049,.035)
   }
   box(set,0x313162,x,-2.73,0,4.98,1.04,.35);
   box(set,paint[k],x,-2.99,.30,4.91,.36,.51);
   box(set,hot(colors[k]),x,-2.815,.37,4.9,.068,.68);
   box(set,0x28284e,x,-2.1,-.36,4.92,.15,.23);
   for(const side of [-1,1]){
    const u=x+side*1.89;
    mesh(set,cyl,copper,u,-2.03,-.41,.122,.92,.122);
    for(let j=0;j<3;j++)mesh(set,cyl,brass,u,-2.13+j*.20,-.41,.147,.06,.147);
    oval(set,hot(colors[k]),u,-1.55,-.41,.155)
   }
   for(let j=-9;j<=9;j++){
    box(set,hot(j%2?white:paint[k]),x+j*.236,2.17,-.58,.228,.112,.025);
    box(set,hot(j%2?paint[k]:white),x+j*.236,2.28,-.58,.228,.112,.025)
   }
  }
  batchParts(set);
  const rockets=paint.map((color,k)=>{
   const body=group(root,tower(k),0,.24),ship=group(body);
   oval(ship,white,0,.013,0,.438,.664,.408);
   mesh(ship,new T.ConeGeometry(.37,.515,24),color,0,.57,0);
   oval(ship,hot(gold),0,.823,0,.082);
   mesh(ship,cyl,steel,0,-.526,0,.311,.21,.311);
   mesh(ship,cyl,brass,0,-.597,0,.345,.096,.345);
   for(const d of [-1,1]){
    oval(ship,color,.421*d,-.31,0,.173,.347,.13).rotation.z=.51*d;
    oval(ship,hot(colors[k]),.47*d,-.29,.11,.051,.16,.035).rotation.z=.51*d
   }
   oval(ship,ink,0,.083,.412,.27,.27,.06);
   ring(ship,brass,0,.083,.46,.238,.052,false);
   oval(ship,hot(0x39beff),0,.08,.46,.193,.193,.041);
   oval(ship,hot(white),-.066,.152,.509,.08,.046,.021);
   fuse(ship,'boilerMoon188_'+k);
   const exhaust=[0xff6923,gold,white].map((color,j)=>mesh(body,new T.ConeGeometry(.3-.07*j,1,16),hot(color),0,-.88,.022+j*.09));
   return {body,exhaust}
  });
  const cues=F.stageCues(root,A,61,135);
  return (w,t)=>{
   const a=w.play,now=clock(w),beat=cues.reduced?0:t;
   cues.begin();
   rockets.forEach(({body,exhaust},k)=>{
    const q=a.boilers[k],x=tower(k),power=pulse(q,now),y=rocketY(q);
    body.position.y=y+.022*sin(beat*4+k);
    body.rotation.z=.047*power*sin(beat*29);
    for(const [j,fire] of exhaust.entries()){
     const h=(.15+power*(q.maxAt===q.launch?1.09:.76))*(1-.22*j)*(.927+.12*sin(beat*34));
     fire.rotation.z=PI;fire.position.y=-.614-h*.5;fire.scale.y=h
    }
    if(power)for(let n=0;n<16;n++){
     const v=(now-q.launch)*1.5+n/16;
     const u=v%1;
     cues.bead(n%2?white:colors[k],x+.37*cos(n*4)*u,y-.71-u*2,-.45,.023+.126*u*power,.036+.052*u,.051)
    }
    for(let j=0;j<13;j++){
     const u=(j/13+q.shown/28)%1;
     cues.bead(colors[k],x+(j%2?1:-1)*(1.01+.49*rand(81+j)),2.91-u*4.73,-.63,.013,.052+.102*power,.015)
    }
    if(a.arrive!=null&&a.scores[k]===moon){
     for(let j=0;j<25;j++){
      const v=unit((now-a.arrive)/1.2),ang=j*2*PI/25;
      cues.bead(j%3?gold:colors[k],x+sin(ang)*v*2,y+cos(ang)*v*2-v,.41,.077,.077,.07)
     }
    }
   });
   cues.finish()
  }
 }
 function heatHud(w,i,{ctx:c,project}){
  c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  const a=w.play,t=clock(w);
  for(const k of [0,1]){
   const q=a.boilers[k],dir=k?1:-1;
   const [x,y,u]=project(tower(k)-dir*1.12,.11,rocketY(q));
   c.font='1000 '+max(11,u*.325)+'px system-ui';
   c.strokeStyle=hex(ink);c.lineWidth=max(3,u*.10);
   c.fillStyle=hex(t-q.maxAt<.49?gold:white);
   const text=a.scores[k]+'m';
   c.strokeText(text,x,y,1.28*u);c.fillText(text,x,y,1.28*u)
  }
  w.b.forEach((p,j)=>{
   if(p.left)return;
   const [x,y,u]=project(p.x,.36,-3.01);
   const mine=i===j;
   c.font='900 '+max(9,u*.225)+'px system-ui';c.strokeStyle=hex(ink);c.lineWidth=max(2,u*.065);
   c.fillStyle=hex(mine?gold:white);
   const tag=mine?'YOU':'P'+(j+1);
   c.strokeText(tag,x,y,.68*u);c.fillText(tag,x,y,.68*u);
   const px=project(p.x,.32,-1.864)[1],r=max(1.6,u*.044);
   c.fillStyle=hex(ink);c.fillRect(x-6.42*r,px-r*1.64,12.84*r,r*3.28);
   for(let m=0;m<6;m++)dot(c,x+(m-2.5)*r*2,px,r*.78,p.steam>m?p.steam===chamber?gold:colors[p.team]:0x767998)
  });
  c.restore()
 }
 function heatFlat(c,w,project){
  const a=w.play,now=clock(w);
  const u=project(0,0)[2];
  for(let j=0;j<59;j++){
   const [x,y]=project(rand(j+2)*10-5,0,rand(j*11)*5-2);
   dot(c,x,y,.024*u,j%3?0xaeceff:gold)
  }
  const [mx,my]=project(0,0,1.98);
  dot(c,mx+.1*u,my+.1*u,.97*u,0x666697);dot(c,mx,my,.93*u,0xffefb2);
  for(let n=0;n<6;n++)dot(c,mx+.54*u*cos(5*n),my+.524*u*sin(5*n),u*(.07+.13*rand(n+4)),0xeecf97);
  for(const k of [0,1]){
   const q=a.boilers[k],x=tower(k),power=pulse(q,now);
   const [bx,by]=project(x,0,-2.82),[cx,cy]=project(x,0,2.16);
   c.fillStyle=hex(paint[k]);c.fillRect(bx-2.45*u,by,4.90*u,.36*u);
   for(let j=-9;j<=9;j++){
    c.fillStyle=hex(j%2?white:paint[k]);c.fillRect(cx+(j-.5)*.235*u,cy-.106*u,.238*u,.12*u)
   }
   const [rx,ry]=project(x,0,rocketY(q));
   for(const d of [-1,1])dot(c,rx+d*u*.37,ry+.4*u,.226*u,paint[k]);
   for(let n=0;n<7;n++)dot(c,rx,ry+(.60+n*(.063+.095*power))*u,.268*u*(1-n*.12),n%2?gold:0xff6923);
   c.fillStyle=hex(white);c.beginPath();c.ellipse(rx,ry,.414*u,.65*u,0,0,2*PI);c.fill();
   c.fillStyle=hex(paint[k]);c.beginPath();c.moveTo(rx-.36*u,ry-.337*u);c.lineTo(rx,ry-.9*u);c.lineTo(rx+.36*u,ry-.337*u);c.fill();
   dot(c,rx,ry,.26*u,ink);dot(c,rx,ry,.215*u,0x39beff);dot(c,rx-.06*u,ry-.07*u,.059*u,white);
  }
 }
 F.add(60,{
  title:'Firefly Feast',kind:'solo',seconds:30,action:'Dash',
  short:'Collect fireflies. Dash into rivals to steal, then bank at any lantern!',
  lesson:()=>({goal:'Save the most fireflies!',
   how:'Run through the swarm. Dash into a rival to steal up to two. Reach any lantern to save your catch.',
   points:'One point per firefly saved. Carry up to five. Only unbanked bugs can be stolen!'}),
  init:initNight,speed:(w,p)=>p.boost?0:4.72,skill:dash,step:nightStep,bot:nightBot,
  hint:nightHint,banner:nightBanner,art:nightArt,hud:nightHud,fallback:nightFlat
 });
 F.add(61,{
  title:'Boiler Buddies',kind:'team',sides:crews,seconds:30,action:'Pump',controls:['Pump','Blast'],
  labels:(w,i)=>{const n=w.b[i]?.steam||0;return n===chamber?['Full 6/6','Blast!']:['Pump '+n+'/6','Blast']},
  short:'Tap or hold Pump, then Blast when full. First rocket to the moon wins!',
  lesson:()=>({goal:'Race your rocket to the moon!',
   how:'Tap or hold Pump to fill your six bars, then hit Blast! Fast taps fill them quicker.',
   points:'First team to 100 m wins. Full power goes furthest. If time runs out, the higher rocket wins.'}),
  init:startHeat,ready:()=>true,tapReplay:heatReplay,skill:pump,step:heatStep,bot:heatBot,speed:()=>0,scenePose:station,pose:pumpPose,
  banner:heatBanner,hint:heatHint,art:heatArt,hud:heatHud,fallback:heatFlat
 });
})();
