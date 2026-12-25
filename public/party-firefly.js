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
 // A dash springs off the mark and glides out. It covers the same ground as
 // a flat one would, then hands the runner back at walking pace.
 const lungeTime=.29,lunge=left=>.2+1.67*left;
 // A thumb that lands in the last tenth of the recharge still counts.
 const nightReady=(w,p)=>p.wait<=.1;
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
  p.burstX=p.dx;p.burstZ=p.dz;p.boost=lungeTime;p.wait=1.12;p.swiped=false;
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
    const d=lunge(p.boost);
    p.x=clamp(p.x+p.burstX*d,-4.65,4.65);p.z=clamp(p.z+p.burstZ*d,-3.4,3.4);
    if(p.boost<.051){p.vx=p.burstX*4.72;p.vz=p.burstZ*4.72}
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
  // A robbed bot shakes it off before it swings back, so thefts have a rhythm.
  if(!bank&&victim&&p.ward<=w.t&&len(p,victim)<2.5&&!p.wait)return [...heading(p,victim),true];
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
 const colors=[0xff78a3,0x7cdfff],lane=k=>k?.62:-.62;
 const chamber=6,moon=100,crewSize=(w,k)=>max(1,w.b.filter(b=>!b.left&&b.team===k).length);
 // The two rockets race up a shaft in the middle. Each crew stands beside
 // it on a scaffold of one to three decks. The number of decks is chosen
 // for the largest boilers that fit the frame, so a tall phone stacks its
 // crew and a wide screen lines them up. Both sides share one scale.
 // `aspect` is width over height of the clear picture. It is presentation
 // only: the 3D view sets `frame.aspect`, the room always uses the default.
 const quay=-3.3,shaft=1.2,deck=2.1,frame={aspect:1.4},plans=new Map();
 function scaffold(w,aspect=frame.aspect){
  const n=max(1,...[0,1].map(k=>w.sides.filter(side=>side===k).length)),A=Math.round(aspect*20)/20,key=n+'/'+A;
  if(plans.has(key))return plans.get(key);
  let best=null;
  for(let rows=1;rows<=min(3,n);rows++)for(let k=1.8;k>=.7;k-=.05){
   if(rows*deck*k>6.36)continue;
   const cols=Math.ceil(n/rows),outer=shaft+cols*1.3*k,unit=min(1/7.25,A/(2*outer+.4)),value=k**.7*unit;
   if(!best||value>best.value+1e-6)best={value,n,rows,cols,k,ground:quay,shaft,deck,outer,top:quay+rows*deck*k}
  }
  plans.set(key,best);return best
 }
 // Bays fill from the ground up, nearest the shaft first.
 function bay(w,i,aspect){
  const s=scaffold(w,aspect),side=w.sides[i];let n=0;
  for(let j=0;j<i;j++)if(w.sides[j]===side)n++;
  return {k:s.k,row:floor(n/s.cols),x:(side?1:-1)*(shaft+(.65+1.3*(n%s.cols))*s.k),y:quay+floor(n/s.cols)*deck*s.k}
 }
 function startHeat(w,s){
  const a=w.play;
  a.seed=w.seed%7289;
  if(!w.sides)w.sides=w.b.map((p,i)=>i%2);
  a.boilers=[0,1].map(()=>({distance:0,launch:-4,shown:0,bursts:0}));
  w.b.forEach((p,i)=>{
   const k=w.sides[i];
   Object.assign(p,{team:k,started:!!s.people[i].bot,pumps:0,steam:0,shots:0,pumpAt:-2,blastAt:-2,fullAt:-2,lift:0,
    x:bay(w,i,1.4).x,z:0,dz:1,dx:0})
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
 // The 3D view draws every glow itself. Only the size of a catch needs type.
 function tally(c,project,p,n,mine){
  const full=n===limit,[x,y,u]=project(p.x,p.z,1.62),h=max(mine?19:15,u*(mine?.36:.29)),w=h*1.5;
  c.beginPath();c.roundRect?.(x-w/2,y-h/2,w,h,h/2);
  c.fillStyle=full?hex(gold):'#1d1240e6';c.fill();
  c.lineWidth=max(1.5,h*.09);c.strokeStyle=full?'#1d1240':'#f2ff7a';c.stroke();
  c.font='1000 '+h*.78+'px ui-rounded,system-ui';c.textAlign='center';c.textBaseline='middle';
  c.fillStyle=full?'#1d1240':'#f6ffa8';c.fillText(String(n),x,y+h*.04,w)
 }
 function nightHud(w,i,{ctx:c,project}){
  c.save();
  w.b.forEach((p,j)=>{if(!p.left&&p.swarm>0&&j!==i)tally(c,project,p,p.swarm,false)});
  const me=w.b[i];if(me&&!me.left&&me.swarm>0)tally(c,project,me,me.swarm,true);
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
 // Everyone rides the plunger of their own boiler. The 3D view adds the
 // stroke and the recoil; this is only where each pair of feet belongs.
 const plate=1.08;
 function station(w,p,i=w.b.indexOf(p)){
  const b=bay(w,i);
  return {x:b.x,y:b.y+plate*b.k,z:.08,yaw:b.x<0?.22:-.22,scale:.385*b.k,grouped:true}
 }
 const climb=m=>-2.3+3.7*unit(m/moon);
 const type=(c,text,x,y,size,fill,wide)=>{
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  c.font='1000 '+size+'px ui-rounded,system-ui';c.strokeStyle='#1d1240';c.lineWidth=max(2.5,size*.24);
  c.strokeText(text,x,y,wide);c.fillStyle=fill;c.fillText(text,x,y,wide)
 };
 // Boilers, gauges and metres are part of the scene. Type only names seats.
 function heatHud(w,i,{ctx:c,project}){
  c.save();
  w.b.forEach((p,j)=>{
   if(p.left)return;
   const b=bay(w,j),mine=i===j,[x,y,u]=project(b.x,.62*b.k,b.y-.07*b.k);
   const go=mine&&p.steam===chamber&&w.play.arrive==null;
   type(c,go?'BLAST!':mine?'YOU':'P'+(j+1),x,y,max(mine?11:9,u*b.k*(go?.25:mine?.2:.17)),go?hex(gold):mine?'#5bffe4':hex(white),u*b.k)
  });
  c.restore()
 }
 function heatFlat(c,w,project){
  const a=w.play,s=scaffold(w),u=project(0,0)[2];
  const box=(x0,y0,x1,y1,col)=>{const [l,t]=project(x0,0,y1),[r,b]=project(x1,0,y0);c.fillStyle=hex(col);c.fillRect(l,t,r-l,b-t)};
  for(let j=0;j<59;j++){
   const [x,y]=project(rand(j+2)*10-5,0,rand(j*11)*5-2);
   dot(c,x,y,.024*u,j%3?0xaeceff:gold)
  }
  const [mx,my]=project(0,0,2.8);
  dot(c,mx,my,.98*u,0xffefb2);
  for(let n=0;n<6;n++)dot(c,mx+.6*u*cos(5*n),my+.56*u*sin(5*n),u*(.07+.13*rand(n+4)),0xeecf97);
  box(-.05,quay,.05,1.9,0xffae57);
  for(const k of [0,1])for(let r=0;r<s.rows;r++){
   const y=quay+r*deck*s.k,x0=k?shaft:-s.outer,x1=k?s.outer:-shaft;
   box(x0,y,x1,y+deck*s.k-.1,k?0x21355f:0x55233f);box(x0,y-.14*s.k,x1,y,paint[k])
  }
  for(const [i,p] of w.b.entries()){
   if(p.left)continue;
   const b=bay(w,i),[x,y,v]=project(b.x,0,b.y+.48*b.k),r=.4*b.k*v,full=p.steam===chamber;
   box(b.x-.32*b.k,b.y+1*b.k,b.x+.32*b.k,b.y+1.08*b.k,0xffd27a);
   dot(c,x,y,r*(1+.02*p.steam),full?0xff6a2a:0xc8733c);dot(c,x,y,r*.84,ink);
   for(let m=0;m<chamber;m++){const q=PI*(.75+.3*m);dot(c,x+cos(q)*r*.6,y+sin(q)*r*.6,r*.19,p.steam>m?full?gold:colors[p.team]:0x4a4568)}
  }
  for(const k of [0,1]){
   const q=a.boilers[k],x=lane(k),power=unit(1-(clock(w)-q.launch)/.55);
   const [rx,ry]=project(x,0,climb(q.shown));
   for(const d of [-1,1])dot(c,rx+d*u*.34,ry+.44*u,.2*u,paint[k]);
   for(let n=0;n<7;n++)dot(c,rx,ry+(.62+n*(.063+.095*power))*u,.25*u*(1-n*.12),n%2?gold:0xff6923);
   c.fillStyle=hex(white);c.beginPath();c.ellipse(rx,ry,.4*u,.66*u,0,0,2*PI);c.fill();
   c.fillStyle=hex(paint[k]);c.beginPath();c.moveTo(rx-.34*u,ry-.337*u);c.lineTo(rx,ry-.9*u);c.lineTo(rx+.34*u,ry-.337*u);c.fill();
   dot(c,rx,ry-.12*u,.2*u,ink);dot(c,rx,ry-.12*u,.16*u,0x39beff);
   type(c,a.scores[k]+'m',rx,ry+.34*u,max(13,u*.31),hex(white),u*.95)
  }
 }
 F.add(60,{
  title:'Firefly Feast',kind:'solo',seconds:30,action:'Dash',
  short:'Collect fireflies. Dash into rivals to steal, then bank at any lantern!',
  lesson:()=>({goal:'Save the most fireflies!',
   how:'Run through the swarm. Dash into a rival to steal up to two. Reach any lantern to save your catch.',
   points:'One point per firefly saved. Carry up to five. Only unbanked bugs can be stolen!'}),
  init:initNight,speed:(w,p)=>p.boost?0:4.72,skill:dash,step:nightStep,bot:nightBot,
  hint:nightHint,banner:nightBanner,hud:nightHud,fallback:nightFlat,ready:nightReady,
  // Shared with the 3D view, so what is drawn is exactly what is caught.
  wing,homes,shelter,limit
 });
 F.add(61,{
  title:'Boiler Buddies',kind:'team',sides:crews,seconds:30,action:'Pump',controls:['Pump','Blast'],
  labels:(w,i)=>{const n=w.b[i]?.steam||0;return n===chamber?['Full 6/6','Blast!']:['Pump '+n+'/6','Blast']},
  short:'Tap or hold Pump, then Blast when full. First rocket to the moon wins!',
  lesson:()=>({goal:'Race your rocket to the moon!',
   how:'Tap or hold Pump to fill your six bars, then hit Blast! Fast taps fill them quicker.',
   points:'First team to 100 m wins. Full power goes furthest. If time runs out, the higher rocket wins.'}),
  init:startHeat,ready:()=>true,tapReplay:heatReplay,skill:pump,step:heatStep,bot:heatBot,speed:()=>0,scenePose:station,
  banner:heatBanner,hint:heatHint,hud:heatHud,fallback:heatFlat,
  // Shared with the 3D view: one set of bays, lanes and heights.
  scaffold,bay,lane,climb,plate,chamber,frame
 });
})();
