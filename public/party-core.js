// Shared by the server, solo mode and the replay renderer. Motion is fixed-step.
(()=>{
 const names=['Yolk','Mochi','Biscuit','Gumbo'];
 const games=['Bumper Carts','Bubble Bump'];
 const rand=n=>{let v=Math.sin(n*124.31)*39331;return v-Math.floor(v)};
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 // The first hit determines survival. Later hits still count for normal scoring.
 const survivalModes={1:'Launch',3:'Sweep',24:'Fuse'};
 function survivors(people,bodies){
  let latest=-1,leaders=[];
  for(let i=0;i<bodies.length;i++){
   if(people[i].left||bodies[i].started===false)continue;
   const t=bodies[i].firstLoss??Infinity;
   if(t>latest){latest=t;leaders=[]}
   if(t===latest)leaders.push(i)
  }
  return leaders
 }
 function awardSurvival(s){
  if(!survivalModes[s.game])return;
  const leaders=survivors(s.people,s.start);
  for(const i of leaders){
   const p=s.start[i];
   if(p.bonus)continue;
   p.bonus=leaders.length===1?5:2;
   p.score+=p.bonus
  }
 }
 const bubbleEdge=turn=>5.05-.16*turn;
 // Keep the settled board. A shrinking rim nudges edge players inward.
 // Returning players take a free spot instead of displacing survivors.
 function nextBoard(board,turn){
  const edge=bubbleEdge(turn),placed=[];
  const result=board.map(p=>{
   if(p.out)return null;
   const scale=Math.min(1,edge/Math.max(.001,Math.hypot(p.x,p.z)));
   const q={...p,x:p.x*scale,z:p.z*scale};
   placed.push(q);return q
  });
  for(let i=0;i<result.length;i++)if(!result[i]){
   let best=-1,spot;
   for(let j=0;j<48;j++){
    const a=(turn+i)*.79+j*Math.PI/8,r=[edge-.83,2.24,1][Math.floor(j/16)];
    const v={x:r*Math.cos(a),z:r*Math.sin(a)};
    const clearance=Math.min(...placed.map(p=>dist(p,v)));
    if(clearance>best){spot=v;best=clearance}
    if(best>=1.45)break
   }
   result[i]={...board[i],...spot,out:false};placed.push(result[i])
  }
  return result
 }
 // A solo miss rebounds. Only another bubble can pop you.
 const bubbleSpeed=.154,bubbleDrag=.969;
 const bubbleRange=bubbleSpeed*(1-bubbleDrag**135)/(1-bubbleDrag);
 // Launches 3–5 put one rubber duck bumper in a free patch of water.
 // Search out from the middle so even players at the rim can reach it.
 // This is computed from the starting board on the server and every replay.
 function bubbleDuck(round,board){
  if(round<3||!board?.length)return null;
  const angle=round*2.15,cx=.42*Math.cos(angle),cz=.42*Math.sin(angle);
  let spot=null,best=-Infinity;
  for(let i=0;i<96;i++){
   const a=angle+i*2.4,r=.29*Math.sqrt(i);
   const v={x:cx+r*Math.cos(a),z:cz+r*Math.sin(a)};
   let clearance=Infinity,farthest=0;
   for(const p of board){
    const d=dist(v,p);
    clearance=Math.min(clearance,d);farthest=Math.max(farthest,d)
   }
   const merit=Math.min(clearance,1.5)-Math.max(0,farthest-bubbleRange-.8)*.2;
   if(merit>best&&clearance>=1.26){spot=v;best=merit}
   if(best>=1.5)break
  }
  return spot
 }
 function duckShot(body,duck){
  const d=dist(body,duck)||1;
  return [(duck.x-body.x)/d,(duck.z-body.z)/d]
 }
 // Help a short swipe reach the first rival near its line. Use this same
 // adjustment for the phone guide and the authoritative move, so replays
 // keep exact paths and glancing bank shots still work outside the cone.
 function bubbleAim(x,z,body,board,round=1){
  const length=Math.hypot(x,z);
  if(!body||!board||length<.08)return [x,z];
  const ux=x/length,uz=z/length;
  let range=bubbleRange+1.24,mark=null;
  const duck=bubbleDuck(round,board);
  if(duck){
   const d=dist(body,duck),dot=(duck.x-body.x)*ux+(duck.z-body.z)*uz;
   // A deliberate tap always launches along the selected line.
   if(length>=.999&&dot>=d*.999999)return duckShot(body,duck);
   if(d<range&&dot>=d*Math.cos(Math.PI/22)){mark=duck;range=d}
  }
  for(const other of board){
   if(other===body||other.out)continue;
   const dx=other.x-body.x,dz=other.z-body.z,d=Math.hypot(dx,dz);
   if(duck&&d>.01&&dx*ux+dz*uz>=d*.999999&&length>=.999)return [ux,uz];
   if(d>.01&&d<range&&dx*ux+dz*uz>=d*Math.cos(Math.PI/15)){
    mark=other;range=d
   }
  }
  // A gentle push still rolls halfway across the island. For a lined-up
  // shot leave enough speed at impact to count as a bump.
  let power=Math.min(1,Math.max(.56,length));
  if(!mark)return [ux*power,uz*power];
  power=Math.min(1,Math.max(power,(range-.14)/bubbleRange));
  return [(mark.x-body.x)/range*power,(mark.z-body.z)/range*power]
 }
 function bubbles(round,start,moves,record){
  const edge=bubbleEdge(round),frames=[],pairs=new Set(),duck=bubbleDuck(round,start);
  const b=start.map((p,i)=>{
   const [dx,dz]=moves[i]||[0,0],scale=bubbleSpeed/Math.max(1,Math.hypot(dx,dz));
   // A timeout still leaves a physical bubble on the board. The first
   // shot activates scoring, including the survival bonus, for this game.
   // Older rooms without the flag have already been in play.
   const started=p.started!==false||Math.hypot(dx,dz)>=.08;
   return {...p,started,out:false,hit:0,vx:dx*scale,vz:dz*scale,by:-1,until:0,combo:0}
  });
  const save=()=>{if(record)frames.push({b:b.map(p=>({...p})),f:[],duck:duck&&{...duck}})};
  save();
  for(let t=1;t<=135;t++){
   for(const p of b)if(!p.out){
    p.x+=p.vx;p.z+=p.vz;p.vx*=bubbleDrag;p.vz*=bubbleDrag;p.hit=Math.max(0,p.hit-.07)
   }
   for(let i=0;i<b.length;i++)for(let j=0;j<i;j++){
    const p=b[i],q=b[j];if(p.out||q.out)continue;
    const d=dist(p,q);if(d>=1.24)continue;
    const x=d?(p.x-q.x)/d:1,z=d?(p.z-q.z)/d:0,shift=(1.24-d)/2;
    p.x+=x*shift;p.z+=z*shift;q.x-=x*shift;q.z-=z*shift;
    const vp=-p.vx*x-p.vz*z,vq=q.vx*x+q.vz*z,closing=vp+vq;
    if(closing<=0)continue;
    // Small groups get fewer chain reactions, so later hits have extra kick.
    const lateKick=.00265*Math.min(4,Math.max(0,b.length-4))*(round-1);
    const kick=.018+(12-b.length)**2*round*.00028+lateKick;
    const force=closing*.84+(closing>.035 ? kick : 0);
    p.vx+=x*force;p.vz+=z*force;q.vx-=x*force;q.vz-=z*force;
    if(closing<.026)continue;
    p.hit=q.hit=1;p.bonk=q.bonk=t;
    const pair=i*16+j;
    if(!pairs.has(pair)){
     // A bank shot or a tight cluster can chain multiple distinct rivals.
     // No farming points by vibrating against the same neighbor.
     if(p.started&&vp>.012){p.combo++;p.score+=p.combo===1?1:2}
     if(q.started&&vq>.012){q.combo++;q.score+=q.combo===1?1:2}
     pairs.add(pair)
    }
    if(vp>.012){q.by=i;q.until=t+49}
    if(vq>.012){p.by=j;p.until=t+49}
   }
   if(duck)for(let i=0;i<b.length;i++){
    const p=b[i],d=dist(p,duck);
    if(p.out||d>=1.23)continue;
    const nx=d?(p.x-duck.x)/d:1,nz=d?(p.z-duck.z)/d:0;
    p.x=duck.x+nx*1.23;p.z=duck.z+nz*1.23;
    const approach=-p.vx*nx-p.vz*nz;
    if(approach<=0)continue;
    const impulse=approach*1.82+(approach>.025 ? .017 : 0);
    p.vx+=nx*impulse;p.vz+=nz*impulse;
    // Even a glancing bank shot counts once. An idle bubble shoved into
    // the bumper earns no bonus.
    if(!p.quack&&Math.hypot(...(moves[i]||[]))>=.08){
     p.score+=2;p.quack=t;duck.hit=t;p.hit=1
    }
   }
   for(const p of b){
    const r=Math.hypot(p.x,p.z);if(p.out||r<=edge)continue;
    const nx=p.x/r,nz=p.z/r,speed=p.vx*nx+p.vz*nz;
    p.x=nx*edge;p.z=nz*edge;
    // A crowded launch at the edge needs a beat to be visible.
    // For the first 200 ms the rail saves you even on a direct hit.
    if(t>11&&p.by>=0&&t<=p.until&&speed>(round===1?.025:.014)){
     if(b[p.by].started)b[p.by].score+=2;
     p.firstLoss??=(round-1)*135+t;p.out=true;p.fell=t;p.vx=p.vz=0
    }else if(speed>0){
     p.vx-=1.8*speed*nx;p.vz-=1.8*speed*nz;p.hit=.6;p.bank=t
    }
   }
   save()
  }
  return {frames,edge,fruit:[],end:b.map(({x,z,out,score,started,firstLoss})=>({x,z,out,score,started,firstLoss:firstLoss??null}))}
 }
 function simulate(game,round,start,moves,record=false){
  if(game===1)return bubbles(round,start,moves,record);
  const bodies=start.map((p,i)=>{
   let m=moves[i]||[0,0],power=Math.min(1,Math.hypot(...m)),angle=Math.atan2(m[1],m[0]);
   return {...p,vx:Math.cos(angle)*power*.24,vz:Math.sin(angle)*power*.24,hit:0};
  });
  const frames=[],fruit=game?[]:Array.from({length:13},(_,i)=>({x:((i%4)-1.5)*2.2+rand(i+round*71)-.5,z:(Math.floor(i/4)-1.45)*1.83+rand(103+i+round*11)-.5,worth:i%4===0?3:1}));
  const edge=5.05-.25*round;
  for(let tick=0;tick<135;tick++){
   if(record)frames.push({b:bodies.map(p=>({...p})),f:fruit.slice()});
   for(let i=0;i<bodies.length;i++){
    let p=bodies[i];if(p.out)continue;
    p.x+=p.vx;p.z+=p.vz;p.hit=Math.max(0,p.hit-.07);
    p.vx*=.977;p.vz*=.977;
    if(!game){
     for(let axis of ['x','z']){
      let lim=axis==='x'?4.56:3.36;
      if(Math.abs(p[axis])>lim){p[axis]=Math.sign(p[axis])*lim;p['v'+axis]*=-.9;p.hit=1}
     }
     for(let k=fruit.length-1;k>=0;k--)if(dist(p,fruit[k])<.74){p.score+=fruit[k].worth;fruit.splice(k,1)}
    }
    for(let j=0;j<i;j++){
     let q=bodies[j];if(q.out)continue;
     let d=dist(p,q);if(d>1.21)continue;
     const x=d?(p.x-q.x)/d:1,z=d?(p.z-q.z)/d:0,sep=(1.21-d)*.5;
     p.x+=sep*x;p.z+=sep*z;q.x-=sep*x;q.z-=sep*z;
     let dot=(q.vx-p.vx)*x+(q.vz-p.vz)*z;
     if(dot>0){
      const force=dot*(game?1.04:.97);
      p.vx+=force*x;p.vz+=force*z;q.vx-=force*x;q.vz-=force*z;
      if(dot>.055){p.hit=q.hit=1}
     }
    }
   }
  }
  if(record)frames.push({b:bodies.map(p=>({...p})),f:fruit.slice()});
  return {frames,fruit:frames[0]?.f||fruit,edge,end:bodies.map(({x,z,out,score})=>({x,z,out:!!out,score}))};
 }
 function spawn(i,n,turn=1){
  const a=Math.PI*2*i/n+Math.PI/2+(turn-1)*.79;
  return {x:Math.cos(a)*3.08,z:Math.sin(a)*2.8,score:0,out:false}
 }
 function setup(s,g,now){
  if(g!==1)return false;
  s.people=s.people.filter(p=>!p.bot&&!p.left);
  while(s.people.length<4){
   const char=names.findIndex((_,i)=>!s.people.some(p=>p.char===i));
   s.people.push({name:names[char],char,bot:true})
  }
  s.game=g;s.turn=1;s.phase='aim';s.until=now+9500;
  s.prompt='';s.input={};s.choices=[];s.tally=[];
  s.start=s.people.map((p,i)=>spawn(i,s.people.length));
  for(const p of s.start)p.started=false;
 }
 function eligible(s,i){return !s.people[i].bot&&!s.people[i].left&&!(s.phase==='aim'&&s.start[i].out)}
 function advance(s,now){
  if(s.phase==='lobby'||s.phase==='done')return false;
  if(s.phase==='run'||s.phase==='reveal'){
   if(now<s.until)return false;
   if(s.phase==='reveal'||s.turn>=5){s.phase='done';return true}
   s.turn++;
   if(s.game===1)s.start=nextBoard(s.start,s.turn);
   s.phase='aim';s.since=now;s.until=now+7000;s.input={};return true;
  }
  if(now<s.until&&s.people.some((p,i)=>eligible(s,i)&&!(i in s.input)))return false;
  if(s.phase==='write'){
   s.choices=Object.entries(s.input).map(([i,answer])=>({i:+i,answer}));
   for(let i=s.choices.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[s.choices[i],s.choices[j]]=[s.choices[j],s.choices[i]]}
   s.input={};s.since=now;s.phase=s.choices.length>1?'vote':'done';s.until=now+22000;return true;
  }
  if(s.phase==='vote'){
   s.tally=s.choices.map((c,k)=>Object.values(s.input).filter(i=>i===k).length);
   s.choices.forEach((c,k)=>s.start[c.i].score=s.tally[k]);
   s.phase='reveal';s.since=now;s.until=now+8500;return true;
  }
  const moves=s.people.map((p,i)=>{
   if(!p.bot&&!p.left)return s.input[i]||[0,0];
   const u=s.start[i];
   // Chase real opponents in later rounds instead of repeating a center pileup.
   // Inconsistent aim leaves humans a chance to dodge or set up a ricochet.
   const rivals=s.start.filter(v=>v!==u).sort((a,b)=>dist(a,u)-dist(b,u));
   const mark=s.game===1&&s.turn>1?rivals[Math.floor(Math.random()*Math.min(2,rivals.length))]:null;
   const a=Math.atan2((mark?.z||0)-u.z,(mark?.x||0)-u.x)+(Math.random()-.5)*(mark ? .68 : 1.25);
   const power=.38+Math.random()*.51;
   return [Math.cos(a)*power,Math.sin(a)*power];
  });
  s.last={start:s.start,moves};s.start=simulate(s.game,s.turn,s.start,moves).end;
  s.phase='run';s.since=now;s.until=now+3600;s.input={};return true
 }
 function input(s,i,value){
  if(!s.people[i]||!eligible(s,i)||i in s.input)return false;
  if(s.phase==='aim'&&Array.isArray(value)&&value.length===2&&value.every(n=>Number.isFinite(n)&&Math.abs(n)<=1))s.input[i]=
   s.game===1?bubbleAim(value[0],value[1],s.start[i],s.start,s.turn):value;
  else if(s.phase==='write'&&typeof value==='string'&&value.trim())s.input[i]=value.trim().slice(0,100);
  else if(s.phase==='vote'&&Number.isInteger(value)&&s.choices[value]&&s.choices[value].i!==i)s.input[i]=value;
  else return false;
  return true
 }
 function view(s,i,host,now){
  let reveal=s.phase==='done'||s.phase==='reveal';
  return {me:i,host,now,phase:s.phase,turn:s.turn,game:s.game,until:s.until,prompt:s.prompt,
   people:s.people.map(({name,char,bot,left,emote,stamp},k)=>({name,char,bot,left,emote,stamp,ready:k in s.input})),
   choices:s.choices?.map(({answer,i:k},j)=>({answer,mine:k===i,...reveal?{author:k,count:s.tally[j]||0}:{}})),
   start:s.start,last:s.phase==='run'?s.last:null}
 }
 globalThis.PartyCore={survivalModes,survivors,awardSurvival,bubbleRange,bubbleAim,bubbleDuck,duckShot,names,games,simulate,setup,advance,input,view,eligible};
})();
