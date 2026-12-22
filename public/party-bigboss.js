// Two asymmetric contests. The giant controls the timing of a whole-room
// hazard, while the crowned runner is the only player who can score a goal.
(()=>{
const F=globalThis.PartyCore.festival;
const {sin,cos,PI,max,ceil}=Math;
const pink=0xff1577,cream=0xfff4c5,gold=0xffb004,mint=0x3affed;
const giant=w=>w.b[w.lead];
const crew=w=>w.b.filter((p,i)=>i!==w.lead&&!p.left);
const age=(w,q)=>w.t-q.begin;

// Jelly Quake. Only the leading edge counts. Once a jumper has cleared
// a ring, touching its receding visual tail can't undo the jump.
const waveTime=4,waves=9,stompBy=2.08,safeLine=3.56;
// A tap sends out a ring. Aim with the stick for a faster stripe through
// mint instead. Lock its direction at takeoff, so everyone can move aside.
const lane=q=>q.num%2?1:-1;
const offset=(p,origin,stripe)=>(p.x-origin.x)*stripe.z-(p.z-origin.z)*stripe.x;
const sheltered=(p,q)=>q.stripe?Math.abs(offset(p,q.origin,q.stripe))>q.stripe.half:p.x*lane(q)>=safeLine;
const windup=q=>q.stripe?(q.stripe.fast?.8:1)-.012*(q.num-1):Math.min(.90,.80-.028*(q.num-1)+(q.hang?.24:0));
// Keep the widest stripe narrow enough to step clear from the middle.
const stripeHalf=q=>Math.min(2.2,1.55+.60*(q.need-1));
const rehearsal=w=>w.play.num===1&&w.play.stage==='chase'&&!w.play.tracked&&now(w)<1.2;
const inStripe=(w,rail)=>crew(w).filter(p=>Math.abs(offset(p,giant(w),rail))<=rail.half).length;
function aim(w){
 const b=giant(w),d=Math.hypot(b.mx,b.mz);
 if(!moving(w,b)||d<.32)return null;
 return {x:b.mx/d,z:b.mz/d,fast:age(w,w.play)<1,half:stripeHalf(w.play)}
}
const secLeft=(n)=>max(0,n).toFixed(1)+'s';
const moving=(w,p)=>w.at-p.press<760&&Math.hypot(p.mx,p.mz)>.15;
function awake(w,q){
 // An untouched room should not award either side free points.
 return w.b.some(p=>!p.left&&(moving(w,p)||p.stamp>=w.born+q.begin*1000))
}
function now(w){return w.visualT??w.t}

function nextWave(w,num){
 const players=crew(w),n=players.length;
 const need=max(1,ceil(n/5));
 // Add reach when the giant needs to get several players in one shot.
 const reach=4.6+.255*(num-1)+.66*(need-1)+(n===1?.4:0)+
  (n>1?F.clamp((3.5-n/need)*.35,-.52,.3):0);
 Object.assign(w.play,{num,begin:(num-1)*waveTime,need,reach,heads:n,stage:'chase',hits:0,
  radius:0,stripe:null,hang:false,active:false,tracked:false,missed:false,origin:null,launch:null,winner:-1});
 for(const p of players){p.pass=0;p.crossed=null}
 giant(w).wait=0
}
function stomp(w){
 const q=w.play,b=giant(w);
 if(q.stage!=='chase')return;
 q.stage='windup';q.origin={x:b.x,z:b.z};q.stripe=aim(w);
 // Late neutral stomps hang in the air. This changes the timing of the
 // ring itself, with both the delay and the warning visible to everyone.
 q.hang=!q.stripe&&q.num>=3&&age(w,q)>=1;
 q.launch=w.t+windup(q);
 b.vx=b.vz=0;b.air=q.launch-w.t;b.wait=max(.1,q.begin+waveTime-w.t);
 F.fx(w,b,'jump')
}
function waveStep(w){
 const q=w.play,b=giant(w);
 if(q.num<waves&&age(w,q)>=waveTime)nextWave(w,q.num+1);
 if(q.stage==='chase'){
  q.active||=awake(w,q);
  q.tracked||=moving(w,b)&&b.press>=w.born+q.begin*1000;
  if(age(w,q)<stompBy)return;
  // Give a giant who actually chased the jumpers a stomp on the buzzer.
  // An absent giant cannot score by timing out.
  if(q.tracked&&!b.left){stomp(w);return}
  q.missed=true;q.winner=q.active?1:-1;
  q.stage='result';q.origin={x:b.x,z:b.z};
  b.squash=.61;b.wait=max(0,q.begin+waveTime-w.t);
  if(q.active)F.award(w,1);
  F.say(w,b,'Too slow!',.72);
  return
 }
 if(q.stage==='windup'&&w.t>=q.launch-.001){
  q.stage='wave';b.air=0;b.squash=.24;
  F.fx(w,b,'punch')
 }
 if(q.stage!=='wave')return;
 const pos=(w.t-q.launch)/.72;
 q.radius=F.clamp(pos,0,1)*q.reach;
 for(const p of crew(w)){
  if(p.pass)continue;
  // A last-second escape gets the same grace as a jump. Never remove an
  // already resolved hit or give immunity after leaving a lane too early.
  if(sheltered(p,q)){
   if(q.stripe||F.len(p,q.origin)<=q.radius||p.crossed!=null){p.pass=1;F.say(w,p,'Safe!',.44)}
   continue
  }
  if(p.crossed==null){
   if(!q.stripe&&F.len(p,q.origin)>q.radius)continue;
   p.crossed=w.t
  }
  // Latch the first crossing. Keep two ticks of network grace for the
  // marked stripe and three for the moving edge, even at maximum range.
  if(p.air>0){
   p.pass=1;F.say(w,p,'Hop!',.42)
  }else if(w.t-p.crossed>=(q.stripe?.099:.149)){
   p.pass=-1;q.hits++;p.squash=.55;p.dizzy=.32;
   F.say(w,p,'Splat!',.48);F.push(q.origin,p,5);globalThis.PartyCore.impact(w,b,p,p.x-q.origin.x,p.z-q.origin.z)
  }
 }
 if(pos>=1&&crew(w).every(p=>p.pass||p.crossed==null)){
  q.winner=Number(q.hits<q.need);
  F.award(w,q.winner);q.stage='result';
  if(q.winner){
   b.air=.72;b.squash=.4;
   for(const p of crew(w))if(p.pass===1)F.fx(w,p,'dance')
  }else b.giant=Math.min(1.78,(b.giant||1.58)+.042);
  F.say(w,b,q.winner?'Miss!':'+1',.6)
 }
}
function quakeBot(w,p,i){
 const b=giant(w),q=w.play;
 if(i===w.lead){
  const near=crew(w).reduce((a,v)=>!a||F.len(p,v)<F.len(p,a)?v:a,null);
  if(!near)return;
  const early=F.rand(q.num*31+(w.seed||0))<.38;
  const strike=q.stage==='chase'&&age(w,q)>(early?.45:1.15)+F.rand(q.num*32)*.25;
  if(strike&&!early)return [0,0,true];
  return [near.x-p.x,near.z-p.z,strike]
 }
 const a=Math.atan2(p.z-b.z,p.x-b.x)+1.17*sin(i*8.73+w.t*2.3);
 const hop=q.stage==='wave'||q.stage==='windup';
 // Decide once per wave. A fresh random roll each step makes CPU opponents perfect.
 const jump=hop&&!p.pass&&F.rand(i*61+q.num*13+(w.seed||0))>.46&&
   q.launch-w.t+(q.stripe?0:F.len(p,q.origin)*.72/q.reach)<.33;
 return [.74*cos(a),.74*sin(a),jump]
}
function quakeHint(w,i){
 const q=w.play;
 if(q.missed)return q.active?'No stomp! Jumpers +1':'No stomp · No points';
 if(q.stage==='result')return (q.winner?'Jumpers':'Giant')+' +1 · '+q.hits+' splashed';
 if(q.stage==='chase'&&(i===w.lead||i<0)){
  const rail=aim(w);
  if(rail&&i===w.lead){
   const lined=inStripe(w,rail);
   return lined>=q.need?'Tap Stomp! '+lined+' in your stripe!':
    now(w)-q.begin>1.45?'Stomp now!':'Aim at '+q.need+' · '+lined+' lined up'
  }
  if(!rail&&rehearsal(w))return i<0?'Giant · Move stick to aim a stripe':'Move stick to aim · Tap Stomp'
 }
 if(i<0)return q.stripe?'Dodge the stripe or jump!':q.stage==='chase'?'Mint blocks rings · Jump over stripes!':'Jump over the pink ring!';
 if(i===w.lead)return q.stage==='chase'?(now(w)-q.begin>1.2?'Stomp now!':'Tap for ring · Aim for stripe'):'Splash '+q.need+' to score!';
 const p=w.b[i];
 if(p.pass)return p.pass>0?'You cleared it!':'Splat! Try the next wave';
 if(q.stripe){
  if(sheltered(p,q))return 'Clear! Stay out of the stripe';
  if(p.air)return 'Up you go!';
  // The full band warns at takeoff. This is a last call for anyone
  // still in it. Earlier strikes give the giant the quicker pattern.
  const density=q.heads/q.need;
  // With just two jumpers both often share a lane, and one hit ends
  // the wave. Signal a fast jump a little earlier for that pair.
  const adjustment=q.heads===2?.01:F.clamp((density-4)*.015,-.025,.025);
  const cue=q.stripe.fast
   ?.27-.017*(q.num-1)+adjustment-(q.need>1&&density<3.5?.025:0)
   :.58-.04*(q.num-1)+(q.heads===1||q.need===2&&density<=4?-.065:0);
  return q.launch-now(w)<=Math.max(.18,cue)?'Jump now!':'Move off the stripe or jump!';
 }
 if(sheltered(p,q))return q.stage==='chase'?'Safe! Watch for stripes':'Safe! Stay on mint';
 if(q.stage==='chase')return 'Run to mint '+(lane(q)>0?'RIGHT':'LEFT')+' or jump';
 const d=F.len(p,q.origin);
 if(d>q.reach)return 'Safe! Stay clear of the ring';
 if(p.air)return 'Up you go!';
 // The jump is long enough for an immediate tap throughout. Start with
 // extra notice and gradually shorten it over nine waves.
 const warning=(w.b.length===2?.52:.64)-.05*(q.num-1);
 return q.launch-now(w)+d*.72/q.reach<=Math.max(.28,warning)?'Jump now!':'Get ready to jump!'
}

// Crown Dash. One dash per attempt and only a short reprise between
// dashes. Credit one tag per swing, even if contact lasts several ticks.
const sprints=7,sprintTime=5,goAt=.5,horn=4.25,goal=4.04;
function startRun(w,num){
 const q=w.play,guards=crew(w),n=guards.length;
 const dir=num%2?1:-1;
 Object.assign(q,{num,begin:(num-1)*sprintTime,stage:'ready',dir,tags:0,need:ceil(n/4),
  pending:false,dodged:false,juked:false,cut:0,immune:0,win:-1,active:false,tagger:-1,tagAt:-1,
  track:num<3?null:(num%3===0?-2.28:num%3===1?2.28:0)});
 // Shorter ranges in crowded rooms leave room for a juke.
 // When several guards can cover one required tag, reduce the
 // overlap between their rings. The next additional tag resets the aid.
 q.cover=((n-1)%4)/(q.need===2?3:1);
 q.range=1.11+.35/max(1,n)-(n>=9?.065:0)-q.cover*.018;
 // Three guards can seal every lane. Open a little space for the first
 // crossing only. The tag circle and the actual check both use q.range.
 if(num===1&&n===3)q.range-=.15;
 const b=giant(w);
 b.x=-4*dir;b.z=0;b.giant=1.18;b.dx=dir;b.dz=0;
 // Start together, then spread guards downfield. A single shield
 // should not sweep every defender off an entire side of the board.
 // Keep a compact formation key in the shared state. Client motion
 // forecasts hide the private seed and must still place the next line
 // exactly where the room will put it after the sprint changes ends.
 const layout=q.layout??=(w.seed||0)%9973;
 const spread=num>=4&&(n>=5||num>4||F.rand(layout+127*num)<.5);
 const cols=spread?Math.min(n,4,max(2,ceil(n/2))):ceil(n/4);
 guards.forEach((p,j)=>{
  const k=(j+num-1)%n,col=k%cols,row=Math.floor(k/cols),rows=ceil((n-col)/cols);
  const spacing=spread?4.25/max(1,cols-1):2.35;
  p.line=p.x=(1+(col-(cols-1)*.5)*spacing+1.16*(F.rand(layout+num*37+col*29)-.5))*dir;
  p.z=(spread?4.2:5.9)*((row+.5)/rows-.5)+.72*(F.rand(layout+num*17+k*271)-.5);
  p.dx=-dir;p.dz=0;p.giant=n>=8?.82:.96
 });
 for(const p of w.b){
  p.guideUntil=p.vx=p.vz=p.wait=p.hit=p.air=p.dizzy=p.boost=p.flashUntil=p.tagEnd=p.squash=p.zip=0
 }
}
// The straight run charges into the first line of guards. When they
// spread out, launch earlier so the second line can still make a save.
function nearby(w,b){
 const q=w.play;
 let range=q.need===1?1.4:1.32;
 if(q.num>3&&q.need>1)range=q.need===2?1.8:1.45+.19*q.cover;
 return crew(w).some(p=>F.len(b,p)<=range)
}
function burst(w,b){
 const q=w.play;
 // Steering through a gap earns a slightly longer protected burst.
 const guided=b.guideUntil>w.t,cover=q.cover||0;
 const manual=q.need===3?.10-.01*cover:q.need===2?.135:.16-.011*cover;
 const extra=guided?(q.need===1&&cover>0?.045:0):manual;
 const cushion=guided?(q.need===2?.13:.023)*cover:0;
 q.pending=false;b.boost=.39+extra;
 q.immune=w.t+.5+extra+.02*crew(w).length+cushion;
 F.fx(w,b,'jump')
}
function runSkill(w,p,i){
 const q=w.play;
 if(q.stage!=='go'){p.wait=.12;return}
 if(i===w.lead){
  if(q.dodged)return;
  q.dodged=true;
  const guided=Math.hypot(p.mx,p.mz)<.10;
  if(guided)p.guideUntil=q.begin+horn;
  p.wait=q.begin+sprintTime-w.t;
  if(guided&&!nearby(w,p))q.pending=true;
  else burst(w,p)
 }else{
  p.tagEnd=w.t+.4;p.wait=1.2;
  // From a distance a neutral tap lines up an interception. A close
  // swing still has a full recovery, so spacing and timing matter.
  if(Math.hypot(p.mx,p.mz)<.10&&F.len(p,giant(w))>2){
   p.guideUntil=w.t+1.15;p.wait=.48;p.tagEnd=0;
   F.say(w,p,'Line up',.38);return
  }
  F.fx(w,p,'punch')
 }
}
function endRun(w,win){
 const q=w.play,b=giant(w);
 if(win>=0)F.award(w,win);
 q.win=win;q.stage='result';q.at=w.t;
 for(const p of w.b){
  p.vx=p.vz=p.boost=p.tagEnd=0;
  if(p.team===win){p.air=.76;F.fx(w,p,'dance')}
 }
 if(win&&q.tags>=q.need){b.squash=.62;b.hit=1}
}
// A deliberate lane reversal can bait one early swing per run. The
// crown must actually cut across the floor, without the shield active.
// No invincibility is awarded and any other guard can still land a tag.
function juke(w,b,q){
 if(q.juked||w.at-b.press>=760||Math.abs(b.mz)<.52)return;
 const dir=Math.sign(b.mz);
 if(q.cut&&dir!==q.cut&&w.t-q.cutAt<=.45&&Math.abs(b.z-q.cutZ)>.14){
  const mark=crew(w).filter(g=>g.tagEnd>w.t&&F.len(g,b)>q.range&&F.len(g,b)<q.range+.94)
   .sort((u,v)=>F.len(u,b)-F.len(v,b))[0];
  if(mark){
   mark.tagEnd=mark.guideUntil=0;
   mark.squash=.26;
   q.juked=true;q.jukeAt=w.t;q.decoyX=b.x;q.decoyZ=b.z;
   F.say(w,mark,'Fooled!',.41);F.say(w,b,'Juke!',.41);
   F.fx(w,b,'jump')
  }
 }
 if(q.cut!==dir||w.t-q.cutAt>.45){q.cut=dir;q.cutAt=w.t;q.cutZ=b.z}
}
function runStep(w){
 const q=w.play,b=giant(w);
 if(q.num<sprints&&age(w,q)>=sprintTime)startRun(w,q.num+1);
 if(q.stage==='ready'&&age(w,q)>=goAt)q.stage='go';
 if(q.stage!=='go')return;
 q.active||=awake(w,q);
 if(b.x*q.dir>=goal)return endRun(w,0);
 if(age(w,q)>=horn)return endRun(w,q.active?1:-1);
 // The teal strip charges everyone crossing it, including the pursuing guards.
 if(q.track!=null)for(const p of w.b){
  if(p.left||p.zip||Math.abs(p.x)>1.14||Math.abs(p.z-q.track)>.7)continue;
  p.zip=w.t+.59;F.say(w,p,'Zip!',.31);F.fx(w,p,'jump')
 }
 if(b.left)return;
 if(q.pending&&nearby(w,b))burst(w,b);
 if(q.immune>w.t){
  // A shielded runner can break through even a crowded goal. Only
  // the player's active dash shoves guards, not the brief mercy after a tag.
  if(b.boost)for(const p of crew(w)){
   if(p.dizzy||p.bumpSprint===q.num||F.len(p,b)>1.26)continue;
   p.bumpSprint=q.num;
   p.tagEnd=0;p.dizzy=.34;p.air=.34;
   F.push(b,p,5);globalThis.PartyCore.impact(w,b,p,p.x-b.x,p.z-b.z);F.say(w,p,'Boing!',.42)
  }
  return
 }
 juke(w,b,q);
 for(const p of crew(w)){
  if(p.tagEnd<=w.t||F.len(p,b)>q.range)continue;
  // Three tags have to fit in one crossing. Keep the first grace window
  // longer so the runner can escape the first row of guards.
  p.tagEnd=0;q.tags++;q.tagger=w.b.indexOf(p);q.tagAt=w.t;
  q.immune=w.t+(q.need<3?.32:q.tags===1?.25:.22);
  F.say(w,p,'Tag!');F.fx(w,p,'dance');
  if(q.tags>=q.need)endRun(w,1);
  else F.say(w,b,'Tagged!',.3);
  break
 }
}
function runBot(w,p,i){
 const b=giant(w),q=w.play,ready=q.stage==='go';
 if(i===w.lead){
  b.cpuRunner=true;
  const lane=5.6*(F.rand(q.num*13+(w.seed||0))-.5);
  const close=crew(w).some(v=>F.len(v,p)<1.38+F.rand(q.num*57)*1.62);
  return [q.dir,F.clamp(lane-p.z,-.95,.95),ready&&!q.dodged&&close]
 }
 // In small practices, let CPU guards cover separate lanes and react
 // at different times. A straight dash should have a chance to get past.
 if(ready&&p.nextLook>w.t)return [p.mx,p.mz,false];
 const guards=w.b.length-1,small=!b.cpuRunner&&guards<=5;
 const guided=small&&b.guideUntil>w.t;
 const delay=.7+.6*F.rand(i*561+q.num*77+(w.seed||0));
 if(ready)p.nextLook=w.t+(small?(guided?.18:.21)*delay:.09);
 const offset=2.36*(F.rand(i*182+q.num*18+(w.seed||0))-.5);
 const dx=b.x+q.dir*(.5+sin(i*2+q.num))-p.x,dz=b.z+offset*(guided?1.22:1)-p.z;
 // A big practice crowd needs multiple tags. Keep some defenders
 // downfield instead of letting one opening shield clear everyone.
 if(!b.cpuRunner&&!small&&(p.x-b.x)*q.dir>2&&F.rand(i*58+q.num*122+(w.seed||0))<.18)return [0,dz,false];
 const grab=ready&&q.immune<=w.t&&F.len(p,b)<q.range+offset*.48;
 return [dx,dz,grab]
}
function runHint(w,i){
 const q=w.play,b=giant(w),direction=q.dir===1?'RIGHT →':'← LEFT';
 if(q.stage==='result'&&q.win<0)return 'No run · No points';
 if(q.stage==='result')return q.win?(q.tags>=q.need?'Tagged! Guards +1':'Time! Guards +1'):'Goal! Runner +1';
 if(q.stage==='ready'&&i>=0&&i!==w.lead)return 'Hold your line · Tag the crown!';
 if(q.stage==='ready')return (q.track!=null?'Mint boosts speed · ':'Next goal · ')+direction;
 if(q.juked&&w.t-q.jukeAt<.45)return 'Juke! The early tag missed!';
 if(i<0)return 'Stop the crown before the gold line!';
 if(i===w.lead){
  if(!q.juked&&q.immune<=w.t&&q.cut&&crew(w).some(g=>g.tagEnd>w.t&&F.len(g,b)>q.range))return 'Reverse your turn to juke!';
  if(q.pending)return 'Running '+direction+' · Shield ready';
  if(q.dodged)return 'Race '+direction+' to the gold line';
  if(crew(w).some(p=>F.len(b,p)<3.25))return 'Dash now! · '+direction;
  return moving(w,b)?'Dash near guards · '+direction:'Steer or tap Dash · '+direction
 }
 // Call for the tap one tick before the shield expires. Contact can
 // only score after it fades and while the defender remains in reach.
 if(q.immune>w.t+.05)return 'Shield up · Get ahead of the crown';
 if(F.len(w.b[i],b)<q.range+.8&&!w.b[i].wait)return 'Tag now!';
 if(w.b[i].guideUntil>w.t)return 'Lining up · Tag inside the ring!';
 return (b.x-w.b[i].x)*q.dir>.12?'Catch up! Tap Tag up close':'Hold your line · Tap Tag up close'
}

// The glowing edge and dotted range are generated as strips on the floor.
// Clip them to the jelly tray so an expanding wave never leaves the arena.
function strip(A,root,color,y,segments,dotted=false){
 const {T,mesh,mat}=A,geo=new T.BufferGeometry();
 const vertices=new T.BufferAttribute(new Float32Array(segments*6*3),3);
 geo.setAttribute('position',vertices);
 const m=mesh(root,geo,mat(color,-1),0,y,0);m.frustumCulled=false;
 const dirs=Array.from({length:segments},(_,i)=>{
  const a=2*PI*i/segments,b=a+2*PI*(dotted?.56:1)/segments;
  return [cos(a),sin(a),cos(b),sin(b)]
 });
 return (at,r,width,sign)=>{
  m.visible=r>.01;if(!m.visible)return;
  const inner=max(0,r-width),outer=r;
  let k=0;
  function vertex(dx,dz,s){
   const x=F.clamp(at.x+dx*s,-4.99,4.99);
   vertices.setXYZ(k++,sign*x>safeLine?sign*safeLine:x,0,F.clamp(at.z+dz*s,-3.78,3.78))
  }
  for(const [x,z,u,v] of dirs){
   vertex(x,z,inner);vertex(u,v,inner);vertex(x,z,outer);
   vertex(u,v,inner);vertex(u,v,outer);vertex(x,z,outer)
  }
  vertices.needsUpdate=true
 }
}
// Intersect a band with the tray for all angles, using the exact signed
// distance from the collision check. Both renderers share this outline.
function bandOutline(center,rail,lo,hi){
 let verts=[{x:-4.97,z:-3.73},{x:4.97,z:-3.73},{x:4.97,z:3.73},{x:-4.97,z:3.73}];
 for(const side of [-1,1]){
  const next=[];
  for(let j=0;j<verts.length;j++){
   const a=verts[j],b=verts[(j+1)%verts.length],edge=side<0?lo:hi;
   const u=(offset(a,center,rail)-edge)*side,v=(offset(b,center,rail)-edge)*side;
   if(u<=0)next.push(a);
   if((u<=0)!==(v<=0)){
    const t=u/(u-v);
    next.push({x:a.x+t*(b.x-a.x),z:a.z+t*(b.z-a.z)})
   }
  }
  verts=next
 }
 return verts
}
function bandArt(root,A,y,color){
 const {T,mesh}=A,geo=new T.BufferGeometry();
 // A clipped strip has up to six vertices, hence four triangles.
 const pos=new T.BufferAttribute(new Float32Array(36),3);
 geo.setAttribute('position',pos);
 const material=new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:true,depthWrite:false});
 const surface=mesh(root,geo,material,0,y,0);
 surface.frustumCulled=false;surface.renderOrder=Math.round(y*1000);
 return (center,rail,lo,hi,opacity)=>{
  surface.visible=!!rail&&opacity>0;
  if(!surface.visible)return;
  const v=bandOutline(center,rail,lo,hi);
  let k=0;
  for(let i=1;i<v.length-1;i++)for(const p of [v[0],v[i],v[i+1]])pos.setXYZ(k++,p.x,0,p.z);
  geo.setDrawRange(0,k);pos.needsUpdate=true;material.opacity=opacity
 }
}
function jellyArt(root,A){
 const {T,deck,oval,group,batchParts,mesh}=A;
 deck(root,0x813ebd,0x4e1d92,0xff89ca);
 const jelly=group(root);
 // Berry seeds and pale glints under the surface.
 for(let i=0;i<72;i++){
  const x=9.3*(F.rand(951+i)-.5),z=7.1*(F.rand(542+i)-.5);
  oval(jelly,i%3?0x914ecc:0xb76bdf,x,.018,z,.045,.014,.095).rotation.y=i*2.17
 }
 for(let i=0;i<15;i++){
  const x=4.45*sin(5*i),z=3.24*cos(3*i);
  oval(jelly,0x7434ac,x,.014,z,.36,.012,.17);
  oval(jelly,0xa65ad9,x-.18,.02,z-.12,.16,.014,.055)
 }
 // A little audience of candy berries.
 for(const x of [-4.45,4.45])for(const z of [-3.76,3.76]){
  oval(jelly,0xff315d,x,.18,z,.28,.35,.3,1);
  for(let j=-1;j<=1;j++){
   oval(jelly,0x87ef4a,x+j*.14,.49,z,.105,.06,.18).rotation.y=j*.82;
   oval(jelly,cream,x+j*.116,.3,z+.254,.024,.043,.023)
  }
 }
 batchParts(jelly);
 const zone=group(root),mintWidth=4.97-safeLine;
 A.box(zone,A.mat(0x079a91,-1),safeLine+mintWidth/2,.043,0,mintWidth,.03,7.46);
 A.box(zone,A.mat(mint,-1),safeLine,.072,0,.10,.03,7.46);
 for(let j=-3;j<=3;j++)for(const sign of [-1,1])
  A.box(zone,A.mat(0xc9fff2,-1),4.17,.071,j+.14*sign,.46,.035,.13).rotation.y=sign*.72;
 batchParts(zone);
 const cues=F.stageCues(root,A,35,36);
 const band=bandArt(root,A,.103,pink);
 const rails=[-1,1].map(()=>bandArt(root,A,.109,cream));
 const ticker=bandArt(root,A,.115,0xffda37);
 const countdown=strip(A,root,0xffea57,.067,54);
 const dots=strip(A,root,cream,.052,42,true);
 const edge=strip(A,root,pink,.079,72),shine=strip(A,root,0xffe2f2,.091,72);
 const dazzle=strip(A,root,0xff90fb,.059,72);
 // The wave throws a row of physical droplets up behind its leading
 // edge. Clipping to the deck leaves the dotted safe boundary legible.
 const crest=new T.InstancedMesh(new T.SphereGeometry(1,8,5),A.mat(0xff65c6,1),48);
 const pose=new T.Object3D();
 crest.frustumCulled=false;root.add(crest);
 const fuse=Array.from({length:8},()=>oval(root,A.mat(0xffe156,-1),0,.11,0,.105,.062,.105));
 const warning=mesh(root,new T.CircleGeometry(1,50),new T.MeshBasicMaterial({
  color:0xff136e,transparent:true,opacity:.19,depthWrite:false
 }),0,.04,0);
 warning.rotation.x=-PI/2;
 const splash=Array.from({length:14},(_,i)=>oval(root,i%2?0xff75c5:cream,0,0,0,.088,.17,.088,1));
 return (w,t)=>{
  const q=w.play,who=q.stage==='chase'?giant(w):q.origin;
  const live=w.visualT??w.t;
  const seconds=stompBy-(live-q.begin);
  fuse.forEach((pip,j)=>{
   pip.visible=q.stage==='chase'&&seconds/stompBy>j/8;
   if(!pip.visible)return;
   const a=PI*(j/7-.5);
   pip.position.set(who.x+1.05*sin(a),.135,who.z+1.05*cos(a));
   pip.material=A.mat(seconds<.75?0xff5360:0xffef7b,-1)
  });
  const winding=q.stage==='windup'&&live<q.launch;
  const hit=q.stage==='wave'||(q.stage==='windup'&&!winding);
  const travel=hit?F.clamp((live-q.launch)/.72,0,1):0;
  const rail=q.stage==='chase'?aim(w):q.stage==='result'?null:q.stripe;
  const half=rail?.half||0,fade=hit?1-travel:1;
  const fraction=winding?F.clamp((q.launch-live)/windup(q),0,1):0;
  // A faint sightline becomes the locked stripe. The gold bar squeezes
  // to the middle just as the whole stripe hits, including over mint.
  band(who,rail,-half,half,winding?.62-.24*fraction:hit?.91*fade:.22);
  rails.forEach((draw,j)=>{
   const at=(j?1:-1)*(half-.05);
   draw(who,rail,at-.052,at+.052,(winding||hit?.98:.65)*fade)
  });
  const width=half*(hit?travel:fraction);
  ticker(who,rail,-width,width,winding?.36:hit?.92*fade:0);
  const r=rail?0:travel*q.reach;
  const sign=lane(q);
  zone.visible=q.stage!=='result';zone.scale.x=sign;
  dots(who,zone.visible&&!rail?q.reach:0,.065,sign);
  countdown(who,winding&&!rail?q.reach*fraction:0,.104,sign);
  // Draw the giant's landing patch under its feet. A moving curtain
  // of droplets falls to floor height on the same tick the ring starts.
  cues.begin();
  warning.visible=winding;
  if(winding){
   const fall=F.clamp(1-(q.launch-live)/windup(q),0,1);
   const area=.74+.45*fall*fall;
   warning.position.set(who.x,.04,who.z);
   warning.scale.setScalar(area);
   warning.material.opacity=.20+.49*fall;
   cues.shadow(who.x,.048,who.z,area*1.08);
   for(let j=0;j<12;j++){
    const a=PI*j/6,x=who.x+1.01*cos(a),z=who.z+1.01*sin(a);
    if(Math.abs(x)>4.95||Math.abs(z)>3.77)continue;
    const lift=1.38*(1-fall*fall)+(q.hang?.44*sin(PI*fall):0);
    cues.bead(sign*x>=safeLine?mint:j%2?0xff9dbf:cream,x,.15+lift,z,.065,.081+.12*fall,.065);
    cues.shadow(x,.062,z,.102+.092*fall)
   }
  }else if(hit)cues.shadow(who.x,.053,who.z,1.33-.66*travel);
  if(rail&&(winding||hit)){
   // Raise a line of jelly beads along the locked aim at impact.
   for(let j=-10;j<=10;j++){
    const d=.60*j,x=who.x+d*rail.x,z=who.z+d*rail.z;
    if(Math.abs(x)>4.94||Math.abs(z)>3.72)continue;
    const height=hit?.73*sin(PI*travel):0;
    cues.bead(j%2?cream:gold,x,.14+height,z,.085,.055+.19*height,.085)
   }
  }
  cues.finish();
  edge(who,r,.31,sign);shine(who,r,.088,sign);dazzle(who,r-.36,.08,sign);
  crest.visible=hit&&r>.51;crest.count=0;
  if(crest.visible){
   for(let j=0;j<48;j++){
    const a=2*PI*j/48,x=who.x+(r-.21)*cos(a),z=who.z+(r-.21)*sin(a);
    if(sign*x>=safeLine||Math.abs(x)>4.96||Math.abs(z)>3.76)continue;
    const h=(.14+.065*sin(6*a+26*live))*sin(PI*travel);
    pose.position.set(x,.11+h,z);pose.scale.set(.077,h+.025,.077);
    pose.updateMatrix();crest.setMatrixAt(crest.count++,pose.matrix)
   }
   crest.instanceMatrix.needsUpdate=true
  }
  splash.forEach((o,i)=>{
   const k=travel;
   o.visible=hit;
   if(hit){
    const a=2*PI*i/splash.length;
    o.position.set(who.x+1.85*k*cos(a),.09+1.32*sin(PI*k),who.z+1.85*k*sin(a));
    o.rotation.z=2*a+t*8
   }
  })
 }
}
function badge(root,A){
 const {T,group,oval,mat,mesh,cyl,ring,batchParts}=A;
 const crown=group(root),cone=new T.ConeGeometry(.16,.43,6);
 mesh(crown,cyl,0xffae00,0,.04,0,.32,.17,.32,1);
 ring(crown,0xffef8d,0,.01,0,.314,.036);
 for(let i=0;i<5;i++){
  const x=.25*sin(i*2*PI/5),z=.25*cos(i*2*PI/5);
  mesh(crown,cone,0xffc226,x,.3,z);
  oval(crown,i?0xfffbac:0xff4390,x,.5,z,.074,.073,.074,1)
 }
 oval(crown,mat(0x23efd8,-1),0,.075,.32,.075,.072,.036);
 batchParts(crown);return crown
}
function crownArt(root,A){
 const {T,group,oval,box,mesh,cyl,deck,batchParts,ring,mat}=A;
 deck(root,0x148d87,0x363289,0xffc934);
 const pitch=group(root);
 for(let j=-4;j<=4;j++){
  box(pitch,0x219e8d,j,.012,0,.5,.018,7.44);
  for(const z of [-3.61,3.61])box(pitch,cream,j,.026,z,.36,.02,.066)
 }
 box(pitch,cream,0,.025,0,.066,.014,7.26);
 ring(pitch,cream,0,.04,0,1.07,.037);
 for(const x of [-4.1,4.1])for(const z of [-3.66,3.66]){
  mesh(pitch,cyl,0x483690,x,.31,z,.085,.62,.085);
  oval(pitch,gold,x,.68,z,.15,.15,.15,1);
  box(pitch,0xff427b,x*.962,.49,z,.34,.24,.07)
 }
 batchParts(pitch);
 const fast=group(root);
 box(fast,mat(0x065673,-1),0,.052,0,2.28,.028,1.4);
 for(const sign of [-1,1]){
  box(fast,mat(mint,-1),0,.079,sign*.64,2.26,.023,.1);
  for(const j of [-1,0,1]){
   box(fast,mat(0x6ffff3,-1),j*.62,.083,.196*sign,.56,.06,.184).rotation.y=sign*.91
  }
 }
 batchParts(fast);
 const stripe=group(root);
 box(stripe,mat(0xffb500,-1),.16,.05,0,.55,.045,7.3);
 for(let j=0;j<22;j++){
  box(stripe,mat(j%2?0xffde53:cream,-1),-.048,.077,(j-10.5)*.327,.17,.03,.325);
  box(stripe,mat(j%2?cream:0xffde53,-1),.119,.077,(j-10.5)*.327,.17,.03,.325)
 }
 for(let j=-1;j<=1;j++)for(const sign of [-1,1]){
  box(stripe,0xffd548,-.59,.053,j*2.7+.16*sign,.57,.036,.14).rotation.y=sign*.69
 }
 batchParts(stripe);
 // Pips around the runner show how many tags will stop this sprint.
 const health=Array.from({length:3},()=>oval(root,mat(0xffde2a,-1),0,0,0,.118));
 const crown=badge(root,A);
 F.foregroundProp(crown);
 const cues=F.stageCues(root,A,36,16);
 const shield=mesh(root,new T.SphereGeometry(.78,18,10),new T.MeshBasicMaterial({
  color:0xfff38a,transparent:true,opacity:.38,depthWrite:false
 }),0,.34,0);
 const aura=ring(root,mat(0xfff888,-1),0,.18,0,.85,.07);
 // Give each phone one short waiting line at its guard’s starting depth.
 const line=group(root);
 for(let j=-5;j<=5;j++)box(line,mat(0xb7fff8,-1),0,.053,j*.62,.074,.02,.34);
 batchParts(line);
 const tags=Array.from({length:12},()=>ring(root,mat(mint,-1),0,.09,0,1,.06));
 return (w,t,me)=>{
  const q=w.play,p=giant(w);
  fast.visible=q.track!=null;
  if(fast.visible){fast.position.z=q.track;fast.scale.x=q.dir}
  stripe.position.x=goal*q.dir;stripe.scale.x=q.dir;
  // An alternating chase has no permanent home end. A raised gold
  // arrow carries the runner's heading right up to this sprint's goal.
  cues.begin();
  const distance=goal-p.x*q.dir;
  if(q.stage!=='result'&&distance>.98){
   const sweep=F.clamp((distance-1)/.65,0,1);
   const x=p.x+q.dir*(.94+.26*sweep);
   const y=.18+(q.stage==='ready'?.72*F.clamp((q.begin+goAt-now(w))/goAt,0,1):.04);
   for(const side of [-1,1]){
    const z=p.z+side*.155,yaw=-q.dir*side*.74;
    cues.shadow(x,.095,z,.134,.38,yaw);
    cues.bead(0xffdb2d,x,y,z,.096,.099,.309,yaw)
   }
  }
  if(q.stage!=='result'){
   // Cross the line anywhere. Rails rise only at the two ends.
   for(const side of [-1,1]){
    const x=goal*q.dir,z=side*3.46;
    cues.shadow(x,.12,z,.29);
    cues.bead(0xffb010,x,.29,z,.077,.286,.077);
    cues.bead(0xfff7c2,x,.61,z,.132)
   }
  }
  cues.finish();
  const raceTime=now(w),impact=1-F.clamp((raceTime-(q.tagAt??-1))/.43,0,1);
  const settle=q.win===0?1-F.clamp((raceTime-q.at)/.4,0,1):1;
  const tilt=.12+q.tags*.072+.28*impact;
  crown.position.set(p.x,1.45+(.07*sin(t*5)+.15*impact)*settle,p.z-.32);
  crown.rotation.y=sin(t*3)*.48*settle;
  crown.rotation.z=q.win===1?.83:tilt*sin(t*7)*settle;
  for(let i=0;i<health.length;i++){
   const dot=health[i],a=(i-(q.need-1)/2)*.414;
   dot.visible=i<q.need&&q.stage!=='result';
   if(!dot.visible)continue;
   dot.position.set(p.x+.86*sin(a),.22,p.z+.86*cos(a));
   dot.material=mat(i<q.tags?0x34467d:0xffe43b,-1)
  }
  shield.visible=aura.visible=q.immune>w.t&&q.stage==='go';
  const guard=w.b[me];
  line.visible=!!guard&&me!==w.lead&&Number.isFinite(guard.line)&&
   q.stage!=='result'&&(guard.line-p.x)*q.dir>0;
  if(line.visible)line.position.x=guard.line;
  shield.material.opacity=.10+.28*F.clamp((q.immune-now(w))/.24,0,1);
  aura.scale.setScalar(.78+.22*F.clamp((q.immune-now(w))/.24,0,1));
  shield.position.set(p.x,.47,p.z);aura.position.set(p.x,.22+.16*cos(23*t),p.z);
  tags.forEach((o,i)=>{
   const a=w.b[i],active=a?.tagEnd>w.t;
   o.visible=!!a&&i!==w.lead&&!a.left&&q.stage==='go'&&(active||me===i);
   if(!o.visible)return;
   o.position.set(a.x,.09,a.z);o.scale.setScalar(q.range);
   o.material=mat(active?0xffe349:mint,-1)
  })
 }
}
// Keep the dangerous leading edge visible across a packed line of jumpers.
// The rest of the wave stays in the 3D scene so faces remain unobstructed.
function quakeHud(w,i,{ctx,project}){
 const q=w.play;
 const cue=F.courtCue(ctx,project),t=now(w),hit=t>=q.launch;
 // This is the live room threshold (one to three). Lights remain
 // through the verdict so a tiny last-moment splash is easy to read.
 const b=giant(w);
 const sight=!b.left&&q.stage==='chase'&&(i<0||i===w.lead);
 const live=sight&&aim(w),lined=live?inStripe(w,live):0;
 // A dashed practice band teaches the stick before the first stomp. It
 // never arms a stripe. A neutral press still fires a normal ring.
 if(sight&&(live||rehearsal(w))){
  const rail=live||{x:1,z:0,half:stripeHalf(q)};
  const path=bandOutline(b,rail,-rail.half,rail.half);
  ctx.save();ctx.beginPath();
  path.forEach((p,j)=>cue.line(p.x,p.z,!j));
  ctx.closePath();
  ctx.fillStyle=live?'#ff156e16':'#ffdc6120';ctx.fill();
  ctx.setLineDash([cue.unit*.23,cue.unit*.15]);
  cue.stroke(live?'#fff6ae':'#ffe879',.052,'#76364e',.046);
  ctx.restore()
 }
 if(!b.left){
  const [x,y,u]=project(b.x,b.z,1.98),r=F.clamp(.139*u,4,13);
  for(let j=0;j<q.need;j++){
   const at=x+(j-(q.need-1)/2)*r*2.66,won=q.hits>=q.need;
   ctx.beginPath();ctx.arc(at,y,r*(won?1.15:1),0,2*PI);
   ctx.fillStyle=won?'#ffe544':j<lined?'#67ffce':j<q.hits?'#ff4774':'#421657';ctx.fill();
   cue.stroke(won?'#fff4a6':'#ffffff',.032,'#623469',.035)
  }
 }
 if(q.stage==='result'||q.stage==='chase')return;
 const rail=q.stripe;
 if(rail){
  const path=bandOutline(q.origin,rail,-rail.half,rail.half);
  ctx.beginPath();
  path.forEach((p,j)=>cue.line(p.x,p.z,!j));
  ctx.closePath();
  ctx.fillStyle=hit?'#ff427731':'#ff157715';ctx.fill();
  cue.stroke(hit?'#fff6a2':'#fff5df',hit?.099:.06,'#be155a',.102)
 }else{
  const sign=lane(q);
  ctx.save();
  if(q.hang&&!hit){
   const r=F.clamp((q.launch-t)/windup(q),0,1);
   cue.ring(q.origin,.85+1.45*r);cue.stroke('#ffe648',.088);
   cue.ring(q.origin,.85);cue.stroke('#fff9f3',.067)
  }
  cue.box(-4.97*sign,-3.73,safeLine*sign,3.73);ctx.clip();
  if(hit){
   const r=q.reach*F.clamp((t-q.launch)/.72,0,1);
   if(r>.02){
    cue.ring(q.origin,r);cue.stroke('#fff3cb',.057,'#ff145b',.132)
   }
  }else{
   ctx.setLineDash([cue.unit*.23,cue.unit*.15]);
   cue.ring(q.origin,q.reach);
   cue.stroke('#ffefdc',.047,'#9a235bc4')
  }
  ctx.restore();
  ctx.beginPath();cue.line(sign*safeLine,-3.73,true);cue.line(sign*safeLine,3.73);
  cue.stroke('#95ffe9',.059,'#005e72')
 }
 // Point up only on a jumper's own screen, using the same last-call
 // timing as the controller and hiding it the instant they leave the floor.
 if(i>=0&&i!==w.lead&&quakeHint(w,i)==='Jump now!'){
  const p=w.b[i],[x,y,u]=project(p.x,p.z+.62);
  ctx.beginPath();ctx.moveTo(x-u*.19,y);ctx.lineTo(x,y-u*.18);ctx.lineTo(x+u*.19,y);
  cue.stroke('#ffed74',.105,'#741640',.082)
 }
}
function crownHud(w,i,{ctx,project,text}){
 const q=w.play,b=giant(w);
 const who=w.b[q.tagger],age=now(w)-(q.tagAt??-1);
 if(!b.left&&who&&!who.left&&age>=0&&age<.43){
  const cue=F.courtCue(ctx,project);
  ctx.save();ctx.globalAlpha=F.clamp((.43-age)/.23,0,1);
  ctx.beginPath();cue.line(who.x,who.z,true,.47);cue.line(b.x,b.z,false,.68);
  cue.stroke('#ffdd59',.069,'#9f353d');
  cue.ring(who,.56+age);cue.stroke('#ffe566',.058);
  ctx.restore();
  if(i<0)text?.(who,'P'+(q.tagger+1)+' TAG!',who.z< -2?1.18:-1.1,'#fff377')
 }
 if(q.stage==='result'||b.left)return;
 const cue=F.courtCue(ctx,project),x=q.dir*goal,shield=q.immune>w.t;
 ctx.beginPath();cue.line(x,-3.46,true);cue.line(x,3.46);
 cue.stroke('#ffeb7f',.073,'#823544',.041);
 if(q.stage!=='go')return;
 // One contact circle centered on the runner is enough for every guard,
 // regardless of seat count. Dashes turn it into a timed shield instead.
 if(q.juked&&now(w)-q.jukeAt<.46){
  const u=F.clamp((now(w)-q.jukeAt)/.46,0,1),ghost={x:q.decoyX,z:q.decoyZ};
  ctx.save();ctx.globalAlpha=1-u;
  cue.ring(ghost,.46+u*.38);cue.stroke('#fff4b3',.092);
  ctx.beginPath();cue.line(ghost.x,ghost.z,true,.31);cue.line(b.x,b.z,false,.31);
  cue.stroke('#ffe272',.12);ctx.restore()
 }
 const guard=i>=0&&i!==w.lead?w.b[i]:null;
 const close=guard&&!guard.wait&&!guard.dizzy&&F.len(guard,b)<=q.range;
 ctx.save();
 if(shield){
  const radius=b.boost?1.26:.83;
  cue.ring(b,radius);cue.stroke('#73fff1',.069,'#075f78');
  cue.ring(b,radius,F.clamp((q.immune-now(w))/.24,0,1));
  cue.stroke('#fff',.125,'#17c4bf',.045)
 }else{
  if(!close)ctx.setLineDash([.28*cue.unit,.14*cue.unit]);
  cue.ring(b,q.range);cue.stroke(close?'#71ffcb':'#ffe572',close?.109:.069);
  ctx.setLineDash([])
 }
 ctx.restore()
}
function floorRing(ctx,project,p,r,c,thick=.11){
 const [x,y,u]=project(p.x,p.z);
 ctx.beginPath();ctx.ellipse(x,y,u*r,.86*u*r,0,0,2*PI);ctx.strokeStyle=c;ctx.lineWidth=max(2,u*thick);ctx.stroke()
}
F.add(35,{
 title:'Jelly Quake',kind:'boss',sides:['Giant','Jumpers'],seconds:waves*waveTime,
 short:'The giant fires rings or stripes. Sidestep stripes or jump!',
 action:(w,i)=>i===w.lead?'Stomp':'Jump',
 inRange(w,i){
  const rail=i===w.lead&&w.play.stage==='chase'&&aim(w);
  return !!rail&&inStripe(w,rail)>=w.play.need
 },
 lesson(s){
  const tv=s.me<0,boss=s.me===s.lead,need=ceil((s.people.length-1)/5);
  return {goal:tv?'Stomp vs jump':boss?'Splash the jumpers!':'Jump or dodge!',
   how:tv?'Jump over pink. Mint blocks rings, but stripes cut through it!':
    boss?'Aim with the stick. Tap Stomp when the dots turn green! Tap without aiming for a ring.':
    'Run to mint or jump the ring. When a stripe lights up, step out or jump!',
   points:'Splash '+need+' or more for Giant +1. Otherwise Jumpers +1. Nine waves.'}
 },
 init(w){
  const b=giant(w);b.x=b.z=0;b.giant=1.58;
  const others=crew(w);
  others.forEach((p,j)=>{
   const a=2*PI*j/others.length;
   p.x=3.45*cos(a);p.z=2.8*sin(a);p.giant=.83
  });
  nextWave(w,1)
 },
 hint:quakeHint,
 banner(w){
  const q=w.play;
  const head='Wave '+q.num+'/'+waves+' · ';
  if(q.stage==='chase')return head+(aim(w)?'Stripe in ':'Stomp in ')+secLeft(stompBy-now(w)+q.begin);
  if(q.stage==='windup'&&q.hang)return head+(q.launch-now(w)>.34?'High bounce!':'Ring lands now!');
  if(q.stage==='windup'&&q.stripe){
   // All screens share a jump call while a single press still clears the
   // whole stripe. The per-runner reminder below the board is the last call.
   if(q.launch-now(w)<=.40)return head+'Stripe! Jump now!';
   return head+(q.stripe.fast?'Fast stripe!':'Stripe!')
  }
  if(q.stage==='result')return head+(q.missed?'No stomp!':q.winner?'Jumpers +1!':'Giant +1!');
  return head+q.hits+'/'+q.need+' hits'
 },
 skill(w,p,i){
  if(i===w.lead)stomp(w);
  else {p.air=.84;p.wait=1.17;F.fx(w,p,'jump')}
 },
 speed(w,p,i){return i===w.lead?(w.play.stage==='chase'?5.85:0):4.18},
 bot:quakeBot,step:waveStep,art:jellyArt,hud:quakeHud,
 fallback(ctx,w,project){
  const q=w.play,p=q.stage==='chase'?giant(w):q.origin;
  if(q.stage==='result')return;
  const sign=lane(q),[edge,top,u]=project(sign*safeLine,-3.73);
  ctx.save();
  ctx.fillStyle='#00dbb5';ctx.fillRect(edge,top,sign*(4.97-safeLine)*u,7.46*u*.86);
  ctx.fillStyle='#153770';ctx.textAlign='center';ctx.font='900 '+u*.53+'px system-ui';
  for(let j=0;j<5;j++)ctx.fillText(sign>0?'»':'«',edge+sign*.69*u,top+(j*1.22+.97)*u);
  const rail=q.stage==='chase'?aim(w):q.stripe;
  if(rail){
   const poly=bandOutline(p,rail,-rail.half,rail.half);
   ctx.beginPath();
   poly.forEach((v,j)=>{const [x,y]=project(v.x,v.z);ctx[j?'lineTo':'moveTo'](x,y)});
   ctx.closePath();ctx.fillStyle=q.stage==='chase'?'#ff157747':q.stage==='windup'?'#ff1577a8':'#ffd733dc';
   ctx.fill();ctx.strokeStyle='#fff4c5';ctx.lineWidth=Math.max(2,u*.08);ctx.stroke();
   if(q.stage==='windup'){
    const half=rail.half*F.clamp((q.launch-now(w))/windup(q),0,1);
    ctx.beginPath();
    bandOutline(p,rail,-half,half).forEach((v,j)=>{const [x,y]=project(v.x,v.z);ctx[j?'lineTo':'moveTo'](x,y)});
    ctx.closePath();ctx.fillStyle='#ffdb416b';ctx.fill()
   }
   ctx.restore();return
  }
  ctx.beginPath();ctx.rect(edge,top,-sign*8.56*u,7.46*u*.86);ctx.clip();
  ctx.setLineDash([4,5]);floorRing(ctx,project,p,q.reach,'#fffeca',.07);ctx.setLineDash([]);
  if(q.stage==='windup')floorRing(ctx,project,p,q.reach*F.clamp((q.launch-now(w))/windup(q),0,1),'#ffea57',.104);
  if(q.stage==='wave')floorRing(ctx,project,p,q.radius,'#ff4383',.26);
  if(q.stage==='windup')floorRing(ctx,project,p,.94,'#ff589d',.21);
  ctx.restore()
 }
});
F.add(36,{
 title:'Crown Dash',kind:'boss',sides:['Runner','Guards'],seconds:sprints*sprintTime,
 short:'Race the crown to the gold line before the guards tag you.',
 action:(w,i)=>i===w.lead?'Dash':w.b?.[i]&&w.play?.stage==='go'&&
  F.len(w.b[i],giant(w))>2&&Math.hypot(w.b[i].mx,w.b[i].mz)<.1?'Line up':'Tag',
 inRange(w,i){
  const p=w.b[i],q=w.play,b=giant(w);
  if(!p||p.left||p.wait||p.dizzy||b.left||q.stage!=='go')return false;
  if(i===w.lead)return !q.dodged&&crew(w).some(g=>F.len(b,g)<3.25);
  return !(q.immune>w.t)&&F.len(p,b)<=q.range
 },
 lesson(s){
  const boss=s.me===s.lead,tv=s.me<0,need=ceil((s.people.length-1)/4);
  return {goal:tv?'Runner vs guards':boss?'Cross the gold line!':'Catch the crown!',
   how:tv?'Guards tag the runner up close. The crown gets one protected dash.':
    boss?'Tap Dash to run and bump. Reverse a turn to fake out an early tag!':
    'Tap Tag to line up. Tag again when the crown enters your ring!',
   points:'Cross for +1. Guards earn +1 for '+need+' tag'+(need>1?'s':'')+' or timeout. Seven sprints.'}
 },
 init(w){startRun(w,1)},
 hint:runHint,
 banner(w){
  const q=w.play;
  if(q.stage==='result')return 'Run '+q.num+'/'+sprints+' · '+(q.win===0?'Goal!':q.win===1?'Stopped!':'Time!');
  const time=q.stage==='go'?' · '+secLeft(horn-now(w)+q.begin):'';
  return 'Run '+q.num+'/'+sprints+time+' · '+q.tags+'/'+q.need+' tags'
 },
 skill:runSkill,
 guide(w,p,i){
  const {stage,dir}=w.play;
  if(stage!=='go')return;
  if(i===w.lead)return {x:4.65*dir,z:p.z};
  const b=giant(w);
  return {x:max(p.line*dir,b.x*dir+.4)*dir,z:b.z}
 },
 speed(w,p,i){
  if(w.play.stage!=='go')return 0;
  const zip=p.zip>w.t?1.39:1;
  if(i===w.lead){
   const guided=p.guideUntil>w.t;
   if(p.boost)return guided?7.05:7.4;
   if(w.play.pending)return 5.1;
   return (guided?3.91:3.92+.02*(w.play.cover||0))*zip
  }
  // Guards the crown ran past can catch back up after the one dash.
  // Defenders ahead of the runner keep their ordinary speed.
  const chase=w.play.dodged&&(giant(w).x-p.x)*w.play.dir>.12;
  return (3.2+.82/(w.b.length-1)+(chase?.55:0))*zip
 },
 bot:runBot,step:runStep,art:crownArt,hud:crownHud,
 foreground(ctx,w,project){
  const b=giant(w);if(b.left)return;
  const [x,y,u]=project(b.x,b.z);
  ctx.save();ctx.translate(x,y-.83*u);ctx.scale(u,u);
  ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(-.32,.14);
  ctx.lineTo(-.42,-.23);ctx.lineTo(-.16,-.059);ctx.lineTo(0,-.36);
  ctx.lineTo(.16,-.059);ctx.lineTo(.42,-.23);ctx.lineTo(.32,.14);ctx.closePath();
  ctx.fillStyle='#ffdc22';ctx.fill();ctx.strokeStyle='#46114d';ctx.lineWidth=.066;ctx.stroke();
  ctx.beginPath();ctx.arc(0,.018,.082,0,2*PI);ctx.fillStyle='#e42c76';ctx.fill();ctx.restore()
 },
 fallback(ctx,w,project,me){
  const q=w.play;
  ctx.save();
  if(q.track!=null){
   const [x,y,u]=project(0,q.track);
   ctx.fillStyle='#2affce';ctx.fillRect(x-1.14*u,y-.6*u,2.28*u,1.2*u);
   ctx.fillStyle='#0d4771';ctx.font='900 '+u*.56+'px system-ui';ctx.textAlign='center';
   ctx.fillText(q.dir>0?'»»»':'«««',x,y+.17*u)
  }
  const guard=w.b[me];
  if(guard&&me!==w.lead&&q.stage!=='result'&&(guard.line-giant(w).x)*q.dir>0){
   ctx.beginPath();ctx.lineWidth=2;ctx.strokeStyle='#bcfff9';ctx.setLineDash([5,5]);
   ctx.moveTo(...project(guard.line,-3.5).slice(0,2));ctx.lineTo(...project(guard.line,3.5).slice(0,2));ctx.stroke();
   ctx.setLineDash([])
  }
  ctx.beginPath();ctx.lineWidth=10;ctx.strokeStyle='#ffde3e';
  ctx.moveTo(...project(goal*q.dir,-3.65).slice(0,2));ctx.lineTo(...project(goal*q.dir,3.65).slice(0,2));ctx.stroke();
  w.b.forEach((p,i)=>{if(i!==w.lead&&(i===me||p.tagEnd>w.t))floorRing(ctx,project,p,q.range,'#7dfffa')});
  floorRing(ctx,project,giant(w),q.immune>w.t?.93:.72,'#ffde23');
  ctx.restore()
 }
});
})();
