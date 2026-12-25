// Sabotage Summit. Aim a piece on a vertical grid, then run one shared
// side-view course. Both renderers use the same ledges and landing heights.
(()=>{
 const C=globalThis.PartyCore,F=C.festival,{clamp,rand}=F;
 const {sin,cos,PI,hypot,abs,max,min,round}=Math;
 const names=['Spring','Hammer','Lift','Fan','Belt','Ice','Cannon','Goo','Bridge'];
 const tips=['Bounce ahead','Bonk rivals','Raise a bridge','Blow rivals aside','Speed ahead','Slide forward','Launch ahead','Slow rivals','Make a safe landing'];
 // Help the group learn the climb before anyone can set a trap.
 const sets=[[0,8,2],[3,4,5],[6,7,1]];
 const dx=1.1,dz=1.08,goal=3.86,columns=7,rows=6,seconds=48;
 const grid=Array.from({length:rows*columns},(_,j)=>({x:(j%columns-3)*dx,z:(Math.floor(j/columns)-2.5)*dz}));
 const trap=k=>k===1||k===3||k===7;
 const at=t=>round(t*100)/100;
 const row=z=>clamp(round(z/dz+2.5),0,5);
 const col=x=>round(x/dx)+3;
 const index=(x,z)=>{const j=col(x);return j>=0&&j<columns?j+columns*row(z):-1};
 const lift=(piece,t,j)=>piece?.k===2?.14+.13*sin(4*t+j):0;
 const kind=(a,p)=>a.tiles[p.pad]?.k??sets[a.round-1][p.tool];
 const unit=x=>clamp(x,0,1);
 const base=[-4.4,-2.2,0,2.2,4.4];
 const ledges=a=>a.ledges||base;
 function shelf(a,x){
  const spans=ledges(a);
  let k=0;
  while(k<4&&x>(spans[k]+spans[k+1])/2)k++;
  return k
 }
 // The six socket rows stay fixed as the terraces move. Only the
 // builder uses z as a cursor axis. Racing has no hidden lanes.
 const ridges=[
  [-.65,.3,-.32,.17,.74],
  [-.78,-.17,.58,-.23,.55],
  [-.65,.42,-.56,.46,.76]
 ];
 const ledgeY=(a,k)=>ridges[a.round-1][k];
 const span=k=>k===0||k===4?.70:.65;
 const surfaces=w=>ledges(w.play).map((x,k)=>({x,y:ledgeY(w.play,k),width:2*span(k)}));
 const padY=(w,j)=>-grid[j].z*.53+lift(w.play.tiles[j],w.t,j);
 const socket=(a,p)=>p.left?-1:p.pad>=0?p.pad:nearest(a,p);
 const adjacent=(j,k)=>j>=0&&k>=0&&abs(j-k)===columns;
 function scenePose(w,p,i,me){
  const a=w.play;
  if(a.mode==='build'){
   const j=p.pad>=0?p.pad:nearest(a,p);
   const spot=grid[j]||p;
   const y=j>=0?padY(w,j)+.09:-spot.z*.53;
   // Cursors can share a socket until the first placement. Keep the
   // phone's owner on the aim point, then fan out the other builders.
   if(i===me)return {x:spot.x,y,z:.74,scale:.36};
   let count=1,slot=0,owner=false;
   if(j>=0&&p.pad<0)for(let n=0;n<w.b.length;n++){
    const q=w.b[n];
    if(n===i||q.left||q.pad>=0||nearest(a,q)!==j)continue;
    if(n===me)owner=true;
    else {count++;if(n<i)slot++}
   }
   if(count===1&&!owner){
    // Put the seat beside its builder on adjacent shelves. A full-height
    // character and an overhead badge would cover the next platform.
    if(j>=0&&w.b.some(q=>q!==p&&adjacent(j,socket(a,q))))
     return {x:spot.x-(me<0?.213:0),y:y-.052,z:.42,scale:.145,grouped:me<0};
    return {x:spot.x,y,z:.37,scale:.28}
   }
   const cols=owner?2:Math.min(count,4),row=Math.floor(slot/cols);
   const shift=owner?(slot%2?.34:-.34):(slot%cols-(Math.min(cols,count-row*cols)-1)/2)*(.88/cols);
   const scale=owner?.127:count===2?.196:count===3?.143:.108;
   return {x:spot.x+shift,y:y+row*(owner?.078:.139),z:.37-row*.048,scale,grouped:me<0}
  }
  // On a busy course the flag has to stay visible to the last runner.
  // The finish tower doubles as a three-tier grandstand. Award ties
  // still use the referee's clock, never the order of these seats.
  if(p.arrived&&w.b.length>3){
   let slot=0;
   for(let j=0;j<w.b.length;j++){
    const q=w.b[j];
    if(q.arrived&&!q.left&&(q.cross<p.cross||q.cross===p.cross&&j<i))slot++
   }
   return {x:ledges(a)[4]+((slot%4)-1.5)*.331,y:ledgeY(a,4)-1.17-.5*Math.floor(slot/4),
    z:.48,scale:.162,grouped:me<0}
  }
  // Put overlapping racers in short rows on screen only. Keep every
  // player's hitbox, horizontal launch point and finish time identical.
  const y=p.stageY??0,staged=p.arrived||p.x<=-4.34&&p.jump==null;
  let n=0,rank=0;
  for(let j=0;j<w.b.length;j++){
   const q=w.b[j];
   if(q.left||q.drop||q.arrived&&w.b.length>3||abs(q.x-p.x)>.30||abs(q.stageY-y)>.21)continue;
   n++;if(i!==me&&(j===me||me!==j&&j<i))rank++
  }
  const cols=min(4,max(n,1)),row=Math.floor(rank/cols),count=min(cols,n-row*cols);
  const scale=(p.stageScale??.88)*(n>6?.38:n>3?.46:n>1?.51:.63);
  const dx=n<2?0:(rank%cols-(count-1)*.5)*(staged?.33:.2);
  return {x:clamp(p.x+dx,-4.88,4.88),y:y+row*(staged?.29:.18),
   z:i===me?.82:.52-.1*row-.012*(rank%cols),scale,
   grouped:me<0&&staged&&n>2}
 }
 // Test a vertical sweep against only the nearest of the seven columns.
 // Solids are one-way, so builders cannot trap a player under a ceiling.
 function pieceAt(w,x,top,bottom,routeOnly=false){
  const c=col(x);
  if(c<0||c>=columns||abs(x-grid[c].x)>.5)return -1;
  for(let j=c;j<grid.length;j+=columns){
   const tile=w.play.tiles[j];
   if(!tile||routeOnly&&trap(tile.k))continue;
   const y=padY(w,j);
   if(y<=top&&y>=bottom)return j
  }
  return -1
 }
 function nearest(a,p){
  const here=index(p.x,p.z);
  if(here>=0&&!a.tiles[here])return here;
  let best=-1,d=Infinity;
  for(let j=0;j<grid.length;j++){
   if(a.tiles[j])continue;
   const g=grid[j],cost=(p.x-g.x)**2+(p.z-g.z)**2;
   if(cost<d){d=cost;best=j}
  }
  return best
 }
 function build(w){
  const a=w.play;
  if(a.round)for(const p of w.b)p.away=!p.touched&&p.pad<0&&p.raceInput==null;
  a.round++;a.mode='build';a.start=w.t;a.end=at(w.t+6);a.first=null;a.arrived=0;
  const dir=rand(a.seed+8241)<.5?1:-1,flip=a.round===2?-dir:dir;
  a.ledges=[-4.4,-2.2+.34*flip,0,2.2+.34*(a.round===3?-dir:flip),4.4];
  a.settled=false;a.graceEnd=null;a.buildClose=null;a.highlight=null;
  for(const tile of a.tiles)if(tile){tile.victims=0;tile.used=false}
  // Spread the builders over unused sockets. A contested placement is
  // redirected to the closest open socket and never replaces a locked pad.
  const open=grid.flatMap((_,j)=>a.tiles[j]?[]:[j]);
  // A fixed stride through the six rows puts four or twelve players
  // in the same two columns. Begin with one seeded socket and repeatedly
  // choose the open one furthest from the other cursors in screen space.
  const gap=open.map(()=>Infinity),shift=(a.seed+13*a.round)%open.length;
  // Start the cursors near useful landings, with room above and
  // below for players who want to force a drop onto a second route.
  const utility=open.map(j=>{
   const x=grid[j].x,k=shelf(a,x),diff=padY(w,j)-ledgeY(a,k);
   if(abs(x-a.ledges[k])<.5&&diff>-.12&&diff<.54)return 2.55;
   return diff>-.4&&diff<1.18?1:.24
  });
  // The first two cursors must start on opposite halves even when
  // the center socket is a useful landing.
  let choice=shift;
  if(a.round===1){
   for(let i=0;i<open.length;i++)if(abs(grid[open[i]].x)<2.1)utility[i]*=.28
  }
  for(let i=1;i<open.length;i++){
   const j=(i+shift)%open.length;
   if(utility[j]>utility[choice])choice=j
  }
  // Rotate the whole offer (socket and tool together), not the seat or
  // the owner. Nobody gets the first pick for all three builds. The room
  // seed fixes the opener even when a phone rejoins in the middle.
  const n=w.b.length,turn=(Math.floor(rand(a.seed+17743)*n)+a.round-1)%n;
  for(let i=0;i<n;i++){
   const p=w.b[(i+n-turn)%n],j=open[choice],spot=grid[j];
   gap[choice]=0;
   for(let n=0;n<open.length;n++){
    const q=grid[open[n]];
    gap[n]=min(gap[n],(q.x-spot.x)**2+(.62*(q.z-spot.z))**2);
    if(gap[n]*utility[n]>gap[choice]*utility[choice])choice=n
   }
   Object.assign(p,grid[j],{dx:0,dz:1,mx:0,mz:0,vx:0,vz:0,wait:0,boost:0,dizzy:0,hit:0,pose:0,
    guideUntil:0,stageY:.46,stageScale:.74,stageRoll:0,stagePitch:0,flashUntil:0,tag:'',
    tool:a.round===1?i%2:(i+a.round-1)%3,pad:-1,touched:false,trapPoints:0,builtPoints:0,arrived:false,jump:null,drop:0})
  }
 }
 function init(w){
  Object.assign(w.play,{tiles:Array(grid.length).fill(null),round:0,seed:w.seed});
  build(w)
 }
 function place(w,p,i){
  const a=w.play,j=nearest(a,p);
  if(j<0)return;
  p.pad=j;p.x=grid[j].x;p.z=grid[j].z;p.vx=p.vz=0;
  const k=kind(a,p);
  a.tiles[j]={owner:i,k,victims:0,born:w.t};
  F.say(w,p,names[k]+'!',.58)
 }
 function lineUp(w){
  const a=w.play;
  // Only players who touched their controller get a deadline placement.
  // No inactive seat can earn points from an automatically supplied trap.
  w.b.forEach((p,i)=>{if(!p.left&&p.pad<0&&p.touched)place(w,p,i)});
  a.mode='ready';a.end=at(w.t+.75);
  for(const p of w.b){
   Object.assign(p,{x:-4.4,z:0,dx:1,dz:0,vx:0,vz:0,mx:0,mz:0,flashUntil:0,tag:'',
    stageY:ledgeY(a,0),stageScale:.88,stagePitch:0,wait:0,respawnX:-4.4,
    dashAt:0,dodgedAt:null,grace:0,slow:0,slide:0,voidAt:null,landed:0,lastPad:-1,mid:false,
    lag:0,cross:null,raceInput:null,brace:0,checkpoint:0,brake:0,stomp:false,dropTarget:-1})
  }
 }
 function before(w){
  const a=w.play;
  if(a.finished)return;
  if(a.mode==='race'){
   for(const p of w.b){
    // A slightly diagonal touch still gives a full side jump. Vertical
    // thumb motion must not steer into another depth or cancel a guide.
    // A saved race may have started on the old horizontal plane.
    if(p.checkpoint==null){
     p.checkpoint=shelf(a,p.respawnX??-4.4);
     if(p.jump!=null)p.toY=ledgeY(a,min(4,p.checkpoint+1));
     else if(!p.drop)p.stageY=ledgeY(a,shelf(a,p.x))
    }
    p.mz=p.vz=p.z=p.dz=0;
    p.mx=abs(p.mx)<.18?0:Math.sign(p.mx);
    if(p.mx)p.dx=p.mx
   }
  }
  if(a.mode==='build'){
   const othersAway=a.round>1&&w.b.some(p=>p.pad>=0&&!p.left)&&
    w.b.every(p=>p.left||p.pad>=0||p.away&&!p.touched&&abs(p.mx)+abs(p.mz)<.1);
   if(othersAway)a.buildClose??=min(a.end,max(at(a.start+3.5),at(w.t+1.5)));
   else a.buildClose=null;
   if(w.t>=(a.buildClose??a.end)||w.t>=a.start+2.5&&w.b.every(p=>p.left||p.pad>=0))lineUp(w)
  }
  else if(a.mode==='ready'&&w.t>=a.end){a.mode='race';a.go=w.t;a.end=at(w.t+8.5)}
  else if(a.mode==='result'&&w.t>=a.end){
   if(a.round===3)a.finished=true;
   else build(w)
  }
 }
 function launch(w,p,power=0){
  const a=w.play,xs=ledges(a);
  // A running jump targets the next shelf. Springs and cannons skip
  // another shelf. Each arc starts at the actual height of the feet.
  const target=xs.findIndex(x=>x>p.x+.72);
  const next=target<0?4:min(4,target+(power?1:0));
  const duration=[.55,.68,.62][power];
  p.jump=w.t;p.queueLag=null;p.duration=duration;p.high=[1.22,1.38,1.45][power];
  p.flightSpeed=clamp((xs[next]-p.x+.025)/duration,1.6,8.4);
  p.fromY=p.stageY;p.toY=ledgeY(a,next);p.voidAt=null;p.brace=0;p.stomp=false;p.dropTarget=-1;
  p.guideUntil=at(w.t+duration+.01);
  p.wait=.1;
  if(power)F.say(w,p,power===1?'Boing!':'Blast!',.44)
 }
 function shortcut(w,p){
  const elapsed=w.t-p.jump;
  if(p.stomp||elapsed<.14||elapsed>=p.duration-.055)return -1;
  const j=pieceAt(w,p.x,p.stageY+.05,-2,true);
  return j!==p.lastPad?j:-1
 }
 // One press in the last two ticks of a clean descent can chain the
 // next jump. A targeted drop always takes priority over this buffer.
 const chaining=(w,p)=>!p.stomp&&w.t-p.jump>=p.duration-.10-1e-6;
 function skill(w,p,i,pressed,delivery,button=0){
  const a=w.play;
  p.wait=.1;
  if(a.mode==='build'){
   p.touched=true;
   if(p.pad>=0){
    if(button===1){a.tiles[p.pad]=null;p.pad=-1;F.say(w,p,'Move it!',.35)}
    return
   }
   if(button===1)place(w,p,i);
   else{p.tool=(p.tool+1)%3;F.say(w,p,names[kind(a,p)],.42)}
   return
  }
  if(a.mode!=='race'||p.arrived||w.t<p.brake)return;
  p.raceInput=w.t;
  const stamp=Number.isFinite(pressed)?pressed/1000:w.t;
  const lag=clamp(w.t-stamp,0,.25);
  // Accept a jump dated before the drop, even if the mesh has just
  // started to fall. A press made inside the pit cannot rewind it.
  if(p.drop){
   if(button!==0||w.t-stamp>.25+1e-6||stamp>p.voidAt+1e-6||p.landed>=p.drop)return;
   p.x=p.lip??p.x;p.drop=0;p.stageY=p.fallY??p.stageY;p.stageRoll=0;p.stageScale=.88;
   p.flashUntil=0;p.lag=lag;launch(w,p);return
  }
  if(button===1){
   if(w.t<p.dashAt)return;
   p.lag=lag;p.boost=.26;p.dashAt=at(w.t+1.35);p.slow=p.brace=0;
   p.guideUntil=max(p.guideUntil,w.t+.27);
   F.say(w,p,'Zoom!',.32);
   return
  }
  if(p.jump===null){
   p.lag=lag;launch(w,p);return
  }
  // A second tap over a piece drops onto the shortcut. A blind double
  // tap makes for a heavy landing instead. Ignore accidental duplicates.
  const elapsed=w.t-p.jump;
  if(chaining(w,p)&&shortcut(w,p)<0){p.queueLag??=lag;return}
  if(elapsed>=.14&&elapsed<p.duration-.055&&!p.stomp){
   p.dropTarget=shortcut(w,p);p.stomp=true;
   if(p.dropTarget>=0){p.duration=elapsed+.05;F.say(w,p,'Drop!',.33)}
   else F.say(w,p,'One tap!',.47)
  }
 }
 function speed(w,p){
  const a=w.play;
  if(a.mode==='build')return p.pad>=0?0:4.35;
  if(a.mode!=='race'||p.arrived||p.drop)return 0;
  if(w.t<p.brake)return 0;
  return p.jump!==null?(p.flightSpeed??3.32)+(p.boost?1.02:0):p.boost?6.65:p.slide>w.t?5.25:p.slow>w.t?1.42:3.1
 }
 function guide(w,p){return {x:4.65,z:p.z,stop:.025}}
 function rewardTrap(w,p,i,tile){
  const owner=w.b[tile.owner],bit=1<<i;
  if(tile.owner===i||!owner||owner.left||owner.builtPoints>=4||tile.victims&bit)return;
  const bonus=min(2,4-owner.builtPoints);
  w.play.highlight={owner:tile.owner,runner:i,at:w.t,bonus,trap:true};
  tile.victims|=bit;owner.trapPoints++;owner.builtPoints+=bonus;owner.score+=bonus;F.say(w,owner,'Trap +'+bonus+'!',.55)
 }
 function contact(w,p,i,j,tile){
  if(!tile||p.grace>w.t)return;
  const k=tile.k,owner=w.b[tile.owner];
  if(owner)owner.builtPoints??=0;
  if(trap(k)){
   if(tile.owner===i)return;
   if(p.boost){
    // A clean dodge recharges the next dash when the burst ends.
    if(p.dashAt>w.t+.30){
     p.dodgedAt=w.t;p.dashAt=at(w.t+.30);
     F.say(w,p,'Dodge!',.50)
    }
    return
   }
   rewardTrap(w,p,i,tile);
   p.grace=at(w.t+.75);p.hit=1;
   if(k===1){p.dizzy=.32;p.vx=-2.4;F.say(w,p,'Bonk!',.4)}
   if(k===3){p.vx=-4.5;p.dizzy=.15;F.say(w,p,'Whoosh!',.38)}
   if(k===7){p.slow=at(w.t+.72);F.say(w,p,'Sticky!',.45)}
   return
  }
  if(!tile.used&&owner&&!owner.left&&owner.builtPoints<4){
   w.play.highlight={owner:tile.owner,runner:i,at:w.t,bonus:1,trap:false};
   tile.used=true;owner.builtPoints++;owner.score++;
   F.say(w,owner,'Route +1!',.55)
  }
  if(k===0||k===6)launch(w,p,k===0?1:2);
  if(k===2){p.slide=at(w.t+.42);p.guideUntil=p.slide}
  if(k===4||k===5){
   p.slide=at(w.t+(k===4?.35:.5));p.guideUntil=p.slide;
   p.vx=5;F.say(w,p,k===4?'Boost!':'Slide!',.35)
  }
 }
 function finish(w,p){
  const a=w.play;
  p.arrived=true;p.pose=1;p.vx=p.vz=0;p.guideUntil=0;p.stageY=ledgeY(a,4);
  p.x=4.39;p.z=0;
  // Use the lag from the last actual launch or dash, never add up
  // credits across jumps. The server has already bounded the time stamp.
  p.cross=at(max(a.go,w.t-(p.lag||0)));
  a.first=min(a.first??Infinity,p.cross);a.arrived++;p.score+=4;
  F.say(w,p,'Home +4!',.86)
 }
 function podium(w,all){
  const a=w.play;
  // Delay only the bonus. The clock stays live for a later packet
  // that crossed first. Never widen the actual 100ms tie threshold.
  if(a.settled||a.first==null||!all&&w.t+1e-6<a.first+.35)return;
  a.settled=true;
  for(const p of w.b)if(p.cross!=null&&p.cross-a.first<=.10+1e-6){
   p.score+=3;F.say(w,p,'First +7!',.85)
  }
 }
 function runner(w,p,i){
  const a=w.play;
  if(p.arrived){p.x=4.39;p.vx=p.vz=0;return}
  const y=p.stageY,xs=ledges(a),k=shelf(a,p.x),ledge=xs[k],level=ledgeY(a,k);
  let top=y+.17,bottom=y-.19,j=-1,queued=null;
  if(p.drop){
   // A lower socket can catch a falling runner before the checkpoint.
   const age=unit((w.t-p.drop)/.50);
   p.stageY=(p.fallY??0)-4*age*age;
   top=y+.025;bottom=p.stageY;
   const deck=abs(p.x-ledge)<=span(k)&&level>=bottom&&level<=top;
   j=pieceAt(w,p.x,top,deck?level:bottom);
   if(!deck&&j<0){
    p.stageScale=.88*(1-unit((age-.52)/.48));p.stageRoll=PI*age;
    if(age>=1){
     p.drop=p.brace=0;p.voidAt=null;p.stageY=ledgeY(a,p.checkpoint??0);p.stageRoll=0;p.stageScale=.88;
     p.x=p.respawnX;p.z=p.vx=p.vz=0;p.grace=w.t+.58;p.lastPad=-1
    }
    return
   }
   if(j<0)p.stageY=level;
   p.drop=0;p.stageRoll=0;p.stageScale=.88;p.flashUntil=0;
   p.landed=w.t;p.brace=0
  }else if(p.jump!==null){
   const u=unit((w.t-p.jump)/p.duration);
   p.stageY=p.fromY*(1-u)+(p.toY??0)*u+4*p.high*u*(1-u);p.stagePitch=-.27*sin(PI*u);
   if(u<1-1e-6){
    if(p.stageY>=y)return;
    j=pieceAt(w,p.x,y+.025,p.stageY);
    if(j<0)return
   }
   top=max(y+.03,p.stageY+.16);bottom=p.stageY-.16;
   queued=p.queueLag;p.queueLag=null;
   p.jump=null;p.landed=w.t;p.stagePitch=0;
   if(p.stomp&&p.dropTarget>=0){
    j=p.dropTarget;p.x=grid[j].x;
    p.vx=p.vz=0
   }else if(p.stomp){
    p.guideUntil=0;p.brake=at(w.t+.42);p.vx=p.vz=0;
    F.say(w,p,'Land first!',.42)
   }
   p.stomp=false
  }
  const x=p.x;
  const onDeck=abs(x-ledge)<=span(k)&&level>=bottom&&level<=top;
  if(j<0)j=pieceAt(w,x,top,onDeck?max(bottom,level-.12):bottom);
  const tile=a.tiles[j];
  // Catch a runner at the lip for one beat. This keeps the Jump
  // prompt visible long enough to react, including on a shared TV.
  const edge=p.lastPad>=0&&grid[p.lastPad];
  if(!tile&&!onDeck&&!p.boost&&p.vx>0&&edge&&x-edge.x>.48&&x-edge.x<.87&&abs(p.stageY-padY(w,p.lastPad))<.2){
   // A short conveyor or a lift shouldn't fling the player into a pit
   // before a single Jump cue can be read. Keep the moving top in sync.
   p.brace||=w.t;
   if(w.t-p.brace<.4){
    p.x=edge.x+.44;p.vx=0;p.stageY=padY(w,p.lastPad);
    return
   }
  }else if(!tile&&!p.boost&&x-ledge>.49&&x-ledge<.94&&abs(p.stageY-level)<.2&&p.vx>=0){
   p.brace||=w.t;
   if(w.t-p.brace<.38){
    p.x=ledge+.51;p.vx=0;
    return
   }
  }else p.brace=0;
  if(!tile&&!onDeck){
   if(p.boost)return;
   if(p.voidAt==null){
    p.voidAt=w.t;p.lip=x;p.fallY=p.stageY
   }
   if(w.t-p.voidAt>=.1-1e-6){
    p.drop=w.t;p.vx=p.vz=p.guideUntil=p.slide=0;p.stagePitch=0;F.say(w,p,'Miss!',.42)
   }
   return
  }
  p.voidAt=null;p.stageY=tile?padY(w,j):level;
  if(!p.mid&&x>=-.5){p.mid=true;p.score++;F.say(w,p,'Halfway +1',.4)}
  if(x>=goal){finish(w,p);return}
  // The climb is split into checkpoints. A trap may slow or shove a
  // runner, but a miss can never strand them on an occupied socket.
  if(onDeck&&abs(x-ledge)<.5&&ledge>p.respawnX){
   p.respawnX=ledge;p.checkpoint=k
  }
  if(j!==p.lastPad)contact(w,p,i,j,tile);
  p.lastPad=j;
  if(queued!=null&&p.jump===null&&!trap(tile?.k)){
   p.lag=queued;launch(w,p)
  }
 }
 function step(w){
  const a=w.play;
  if(a.mode==='build'){
   for(const p of w.b){
    if(p.left)continue;
    if(p.pad>=0){p.x=grid[p.pad].x;p.z=grid[p.pad].z}
    else{
     p.x=clamp(p.x,-3.3,3.3);p.z=clamp(p.z,-2.7,2.7);
     if(hypot(p.mx,p.mz)>.1)p.touched=true
    }
   }
   return
  }
  if(a.mode!=='race')return;
  for(let i=0;i<w.b.length;i++)if(!w.b[i].left)runner(w,w.b[i],i);
  let waiting=false,playing=false;
  for(const p of w.b)if(!p.left&&!p.arrived){
   waiting=true;
   if(w.at-p.press<760&&abs(p.mx)>.1)p.raceInput=w.t;
   if(p.jump!=null||w.t-(p.raceInput??a.go)<2.25)playing=true
  }
  if(a.arrived&&waiting&&!playing)a.graceEnd??=min(a.end,at(w.t+2.5));
  else a.graceEnd=null;
  const all=w.t>=a.end||!waiting||a.graceEnd!=null&&w.t>=a.graceEnd;
  podium(w,all);
  if(all){
   a.mode='result';a.end=at(w.t+.75);
   for(const p of w.b){p.vx=p.vz=0;p.guideUntil=0}
  }
 }
 function bot(w,p,i){
  const a=w.play;
  if(a.mode==='build'&&p.pad<0){
   const ready=w.t-a.start>1.5+rand(a.seed+i*139+a.round*5)*2.12;
   return [0,0,ready,1]
  }
  if(a.mode!=='race'||p.arrived||p.drop||p.dizzy)return;
  const style=rand(a.seed+171*i+a.round*91);
  if(w.t-a.go<.3+.78*style)return;
  const xs=ledges(a),edge=p.x-xs[shelf(a,p.x)];
  const jump=p.jump===null&&(p.lastPad>=0||edge>=-.13+.78*style)&&w.t>=p.brake;
  return [1,0,jump,0]
 }
 function banner(w){
  const a=w.play,left=max(0,Math.ceil((a.mode==='build'?a.buildClose??a.end:a.end)-(w.visualT??w.t)));
  const prefix=a.round+'/3 · ';
  if(a.mode==='build')return prefix+'Build · '+left+'s';
  if(a.mode==='ready')return prefix+'Gold means Jump!';
  if(a.mode==='race'&&a.graceEnd!=null)return 'Move to keep racing · '+max(0,Math.ceil(a.graceEnd-w.t))+'s';
  if(a.mode==='race'&&a.highlight&&w.t-a.highlight.at<.86){
   const h=a.highlight;
   return 'P'+(h.owner+1)+(h.trap?' trapped P'+(h.runner+1):' built a shortcut')+' · +'+h.bonus
  }
  if(a.mode==='race')return prefix+'One jump per gap → '+left+'s';
  return prefix+a.arrived+' finished!'
 }
 function hint(w,i){
  const a=w.play,p=w.b[i];
  if(a.mode==='build'){
   if(!p)return a.round===1?'Build a safe route together!':'Build a shortcut or block a landing!';
   const k=kind(a,p),j=p.pad<0?nearest(a,p):-1;
   if(j>=0&&w.b.some((q,n)=>n!==i&&!q.left&&q.pad<0&&nearest(a,q)===j))
    return names[k]+' · Shared spot! Place it first!';
   return names[k]+' · '+(p.pad>=0?'Placed!':tips[k])
  }
  if(a.mode==='ready')return 'Race right! Jump the gaps.';
  if(a.mode==='result'||p?.arrived)return a.round===3?(p?.arrived?'Summit reached!':'Time’s up!'):'Your pieces stay for the next race!';
  if(!p)return 'Jump once on gold. Dash through red traps!';
  if(p.drop)return 'Back to your last ledge!';
  if(p.dodgedAt!=null&&w.t-p.dodgedAt<.6)return 'Dodged! Faster recharge!';
  if(w.t>=p.dashAt&&p.jump==null&&a.tiles.some((tile,j)=>tile&&trap(tile.k)&&tile.owner!==i&&
     grid[j].x>p.x+.36&&grid[j].x<p.x+1.27&&abs(padY(w,j)-p.stageY)<.18))return 'Red trap! Dash through it!';
  if(p.brake>w.t)return 'Wait to land before jumping!';
  if(p.jump!==null){
   if(shortcut(w,p)>=0)return 'Tap Drop to use the pad!';
   if(chaining(w,p))return p.queueLag!=null?'Jump ready!':'Tap to jump on landing!';
   return 'Steer to land. Wait for gold!'
  }
  if(nearEdge(w,p))return 'Jump once on gold!';
  return 'Steer right. Dash past traps!'
 }
 function nearEdge(w,p){
  if(p.jump!==null||p.drop||p.arrived||w.t<p.brake)return false;
  const ledge=ledges(w.play)[shelf(w.play,p.x)];
  return (p.lastPad>=0||p.x-ledge>-.39)&&p.x<goal
 }
 function labels(w,i){
  const a=w.play,p=w.b[i];
  if(a.mode==='build')return p?.pad>=0?['Placed','Undo']:['Cycle','Place'];
  if(p?.arrived||a.mode==='result')return ['Done','Done'];
  let tap='Jump';
  if(p&&a.mode==='race'){
   if(p.jump===null)tap=nearEdge(w,p)?'Jump!':'Jump';
   else if(shortcut(w,p)>=0)tap='Drop!';
   else tap=chaining(w,p)?p.queueLag!=null?'Ready':'Jump!':'Wait'
  }
  return [tap,p&&p.dashAt>w.t?max(.1,p.dashAt-w.t).toFixed(1)+'s':'Dash']
 }
 F.add(49,{
  title:'Sabotage Summit',kind:'solo',action:'Jump',seconds,stick:true,controls:['Cycle','Place'],labels,
  short:'Build a shortcut or trap. Jump once on gold. Race to the flag!',
  lesson:()=>({goal:'Build a route to the flag!',
   how:'Aim with the stick and place a piece. Jump right on gold. Drop onto pads or Dash through traps!',
   points:'Halfway +1. Finish +4. First +3 extra. Used shortcut +1 or trap hit +2, up to +4 per race.'}),
  init,skill,speed,guide,step,before,bot,banner,hint,art,fallback,hud,surfaces,padY,scenePose,pose
 });
 // A linked landing compresses the feet and shoulders while leaving
 // the collision plane untouched. A Drop has its own tucked silhouette.
 function pose(w,p,i,avatar,rig,low){
  if(low||w.play.mode!=='race'||p.drop||p.arrived)return;
  const t=w.visualT??w.t;
  if(p.jump!=null){
   const arc=sin(PI*unit((t-p.jump)/(p.duration||.55))),power=p.stomp?1:arc;
   for(let j=0;j<2;j++){
    const foot=rig.feet[j],side=j?1:-1;
    foot.position.y+=.23*power;foot.position.z+=.30*power;
    foot.rotation.x-=.83*power;
    rig.arms[j].rotation.z+=side*(p.stomp?.55:1.2)*power
   }
   avatar.scale.y*=1+(p.stomp?-.11:.083*arc)
  }else{
   const spring=p.landed?sin(PI*unit((t-p.landed)/.176)):0;
   const load=p.brace?unit((t-p.brace)/.11):0;
   avatar.scale.y*=1-.16*spring-.085*load;
   avatar.scale.x*=1+.14*spring+.056*load
  }
 }
 // The draw calls stay constant as the party builds. The panorama is a
 // single static mesh. Only the platforms, machines and cable cars move.
 const ink=0x271839,night=0x42305f,milk=0xfff7d9,gold=0xffcd32,aqua=0x34efcb,hot=0xff3156;
 const paint=[aqua,hot,0x53d9ff,hot,0x478eff,0x95edff,0xb58dff,0xfd3d87,0x44cbaa];
 const css=n=>'#'+n.toString(16).padStart(6,'0');
 const skyZ=-2.8,rail=x=>2.08-.186*x+.009*x*x;
 // Convex pieces, in painter's order. Use the same shapes in
 // both renderers, including on displays without hardware acceleration.
 function valley(shape){
  const tri=(c,x,y,a,b,d,e)=>shape(c,[x,y,a,b,d,e]);
  function disc(c,x,y,r,h=r,n=22){
   const pts=[];
   for(let j=0;j<n;j++){
    const a=2*PI*j/n;
    pts.push(x+r*cos(a),y+h*sin(a))
   }
   shape(c,pts)
  }
  function stroke(c,x0,y0,x1,y1,w){
   const len=hypot(x1-x0,y1-y0)||1,u=w*(y1-y0)/len,v=w*(x1-x0)/len;
   shape(c,[x0-u,y0+v,x1-u,y1+v,x1+u,y1-v,x0+u,y0-v])
  }
  // The sun, cream flecks and the golden rim on the cloud banks.
  for(const [r,c] of [[1.09,0xffd98b],[.89,0xffe79c],[.75,0xffefae],[.675,0xfff6c6]]){
   disc(c,1.76,1.48,r,r,54)
  }
  for(let i=0;i<53;i++){
   const x=rand(i+21)*20-10,y=3.08+5*rand(i+84),r=.009+.015*rand(i+78);
   if(i%6===0)stroke(0xffdfb9,x,y-.075,x,y+.075,.012);
   disc(0xffdfb9,x,y,i%6===0?.064:r,r,7)
  }
  function cloud(x,y,r,c){
   for(const [u,v,w,h] of [[-.48,.05,.29,.107],[-.16,.13,.33,.23],[.25,.11,.31,.17],[.52,.027,.31,.11],[0,0,1,.076]])
    disc(c,x+u*r,y+v*r,w*r,h*r);
   if(y>1.75){
    stroke(0xffd9a6,x-.7*r,y-.11*r,x+.18*r,y-.11*r,.013);
    stroke(0xffdcaa,x+.28*r,y-.11*r,x+.55*r,y-.11*r,.013)
   }
  }
  for(const a of [[-7.2,1.65,1.73],[-4.9,2.11,1.6],[-1.54,3.04,1.16],[3.67,2.56,1.37],[7.5,3.64,2.43]])
   cloud(...a,0xffc3a6);
  for(const a of [[-2.47,1.33,1.37],[.55,.94,1.37],[3.02,1.15,1.36],[5.55,1.71,1.15]])
   cloud(...a,0xffe0a6);
  // Two overlapping mountain ranges. The ridges face the same sunset,
  // so all their lit faces and snow cornices point toward the sun.
  function peak(x,y,r,h,shade,lit,snow){
   const k=x>1.76?-1:1;
   tri(shade,x-k*r,y-h,x,y,x+k*r,y-h);
   tri(lit,x,y,x-k*.12*r,y-.45*h,x+k*r,y-h);
   tri(lit,x-k*.12*r,y-.45*h,x+k*.11*r,y-h,x+k*r,y-h);
   if(!snow)return;
   const a=.153+.126*rand(x*17);
   tri(snow,x,y,x-a*r,y-a*h,x+.26*r,y-.26*h);
   tri(snow,x-(a-.07)*r,y-(a-.07)*h,x+.04*r,y-.16*h,x-.07*r,y-(a+.084)*h);
   tri(snow,x+.08*r,y-.14*h,x+.19*r,y-.4*h,x+.22*r,y-.24*h);
   tri(0xf4b9b2,x,y,x-a*r*k,y-a*h,x-.12*r*k,y-.14*h)
  }
  for(let l=-9;l<=9;l++)peak(1.91*l+.52,.37+rand(75+l)*.99,3.35,4.42,0xe69099,0xffb294,0xffdbac);
  const summits=[[-9,1,4],[-6.1,1.96,3.9],[-4,.73,2.43],[-2.63,1.01,1.97],[-.94,.12,2],[.45,.48,2],
   [2.5,.37,2.67],[4.09,1.57,2.21],[5.66,1.06,3.3],[8.3,2.27,4],[12,.21,4]];
  for(const [x,y,r] of summits)peak(x,y,r,3.8,0xb478a3,0xeb909b,0xffdbbf);
  // The pine silhouettes leave the actual playable platforms high contrast.
  const ridge=x=>-2.2+.26*min(6,abs(x))+.21*sin(x*2.47)+.16*cos(x*1.07);
  function pine(x,y,h,c){
   for(let j=0;j<3;j++){
    const v=y+h*(.49-.28*j),r=h*(.146+.05*j);
    tri(c,x-r,v,x,v+.52*h,x+r,v)
   }
  }
  shape(0x76568f,[-18,-2.58,18,-2.58,18,-17,-18,-17]);
  for(let i=-36;i<36;i++){
   const x=i*.44,u=x+.457,y=ridge(x);
   shape(0x76568f,[x,y,u,ridge(u),u,-2.6,x,-2.6]);
   pine(x,y,.23+rand(132+i)*.54,0x76568f)
  }
  for(const s of [-1,1]){
   peak(s*6.6,.64,2.72,4.23,0x624581,0x9961a1,0);
   peak(s*9,1.08,3.04,4.37,0x59418a,0xa66ba2,0)
  }
  for(let i=-12;i<12;i++){
   const x=i*.76,y=-3.35+.32*min(7,abs(x))+.37*sin(i*13);
   tri(0x4d397e,x-2,-6,x,y,x+2,-6);
   pine(x,y-.08,.31+rand(51+i)*.65,0x4d397e)
  }
  shape(0x4d397e,[-18,-4.38,18,-4.38,18,-18,-18,-18]);
  for(let j=-6;j<=6;j++){
   const x=j*1.3,y=-6.48+1.4*cos(j*5.2);
   tri(0x342459,x-5,-14,x,y,x+5,-14);
   pine(x,y-.08,.98+rand(77+j)*.69,0x342459)
  }
  shape(0x342459,[-18,-9,18,-9,18,-18,-18,-18]);
  for(let j=-16;j<16;j++){
   const x=j*.58;
   stroke(0x885883,x,rail(x),x+.59,rail(x+.59),.011)
  }
  for(const [x,y,r] of [[-.61,2.4,.14],[-.22,2.62,.098],[.06,2.36,.08],[3.36,2.07,.114]])
   for(const s of [-1,1])tri(0x864e79,x,y,x+s*r,y+.54*r,x,y+.18*r)
 }
 function stage(w,me,t,{block,light,oval}){
  const a=w.play,slabs=surfaces(w),build=a.mode==='build';
  function bar(c,x0,y0,x1,y1,z,h){
   light(c,(x0+x1)*.5,(y0+y1)*.5,z,hypot(x1-x0,y1-y0),h,.016,Math.atan2(y1-y0,x1-x0))
  }
  // A cable runs behind the playable plane. The cabins have no landing
  // outlines and stay tinted with the same haze as the distant peaks.
  for(let j=0;j<4;j++){
   const x=-9+(t*.19+j*4.5+1.36)%18,y=rail(x),z=-1.82,color=j%2?0xd16a73:0x77629a;
   light(0x7d5881,x,y-.058,z,.034,.20,.04);
   light(0x795783,x,y+.044,z,.152,.062,.05,-.18+.018*x);
   for(const s of [-1,1])oval(0x744877,x+.076*s,y+.03-.014*s,z+.04,.042,.042);
   light(0x895780,x,y-.473,z,.36,.087,.038);
   light(color,x,y-.32,z,.465,.32,.12);
   for(const s of [-1,1])oval(color,x+s*.214,y-.32,z,.049,.145);
   light(0xffdbab,x,y-.422,z+.08,.461,.035,.02);
   for(let k=-1;k<2;k++)light(0xffdbc8,x+k*.139,y-.259,z+.08,.113,.126,.026);
   light(0x805277,x,y-.16,z+.07,.506,.062,.04)
  }
  // Two cliff stations and three hanging steel catwalks. The cream
  // lip is exactly the contact plane used to resolve the next landing.
  slabs.forEach(({x,y,width},i)=>{
   const end=i===0||i===4,side=i===0?-1:1;
   const color=end?gold:aqua,shade=end?0xe86c26:0x12778e;
   if(end){
    const xx=x+side*2.52;
    light(0x473466,xx,y-9.15,-.55,6.11,17.95,.12);
    for(let k=0;k<12;k++){
     const xx=x+side*(k*.512-.22);
     light(k%2?0x62437b:0x573871,xx,y-3.76-k*.17,-.461,.46,7.15,.04);
     light(0x8a4e79,xx-side*.176,y-2.047-k*.052,-.413,.066,3.7,.05)
    }
    for(const s of [-1,1]){
     light(ink,x+s*.482,y-2.32,-.32,.12,4.5,.17);
     light(0x93689b,x+s*.482,y-2.32,-.212,.044,4.5,.04);
     for(let j=0;j<4;j++)bar(night,x+s*.46,y-.34-j*.94,x-s*.46,y-1.28-j*.94,-.29,.115)
    }
    for(let j=0;j<4;j++)light(0x342245,x,y-1.22-j*.94,-.193,1.09,.1,.055);
    const post=x+side*.5;
    light(ink,post,y+.585,-.221,.079,1.18,.081);
    light(milk,post-.012,y+.585,-.166,.022,1.18,.02);
    oval(gold,post,y+1.21,-.203,.079,.079);
    // The checkered flag and fluttering windsock are distinct at phone size.
    if(i===4){
     if(!build&&a.arrived&&w.b.length>3){
      for(let row=0;row<Math.ceil(a.arrived/4);row++){
       const base=y-1.17-row*.5;
       light(night,x,base+.186,.061,1.358,.462,.075);
       light(ink,x,base-.04,.16,1.402,.113,.17);
       light(gold,x,base-.024,.257,1.341,.036,.036);
       for(const side of [-1,1])oval(milk,x+side*.658,base-.029,.29,.043,.046)
      }
     }
     // A single burst from the flag, even on a twelve-way tie.
     if(a.first!=null&&!build&&t>a.first&&t<a.first+.84){
      for(let j=0;j<18;j++){
       const u=unit((t-a.first-.027*(j%5))/.705);
       if(!u||u>=1)continue;
       const r=.045*(1-u*u);
       const h=j%3===0?hot:j%3===1?gold:aqua;
       light(h,x+.16+u*((j%7)-3)*.22,y+.94+.58*sin(PI*u)-.91*u*u,
        -.116,2.4*r,1.17*r,.026,j+u*8)
      }
     }
     for(let k=0;k<5;k++)for(let l=0;l<3;l++){
      const wave=.053*sin(t*4+.91*k)*(k/4);
      light((k+l)%2?ink:milk,post-.069-k*.133,y+1.06-l*.132+wave,-.18,.136,.14,.03)
     }
    }else for(let k=0;k<4;k++){
     light(k%2?milk:hot,post+.09+.174*k,y+1.06+.041*k*sin(t*3+k*.62),-.185,.18,.293-.042*k,.056)
    }
   }else{
    for(const s of [-1,1]){
     bar(ink,x+s*.49,y-.21,x+s*.21,y-.478,-.21,.104);
     light(ink,x+s*.31,y-.39,-.139,.264,.151,.11);
     light(color,x+s*.31,y-.467,-.12,.202,.048,.06);
     oval(0xffd978,x+s*.31,y-.52,-.132,.079,.085+.035*sin(i*11+t*12))
    }
   }
   const launch=a.mode==='race'&&w.b.some((p,j)=>!p.left&&(me<0||j===me)&&nearEdge(w,p)&&shelf(a,p.x)===i);
   light(ink,x,y-.137,-.217,width+.053,.316,.321);
   block(shade,x,y-.15,-.065,width,.192,.076);
   light(ink,x,y-.155,-.01,width-.214,.10,.025);
   for(let k=-2;k<=2;k++)light(launch?gold:color,x+k*.187,y-.155,.008,.101,.098,.018,-.48);
   for(const sign of [-1,1])oval(milk,x+sign*(width*.5-.063),y-.155,.009,.03,.03);
   light(launch?gold:color,x,y-.043,-.076,width,.095,.298);
   light(launch?0xfffbd0:milk,x,y+.002,-.068,width,.027,.316)
  });
  // Keep all moving pieces inside a single socket, even with all six
  // rows filled. Red machines have an exposed top. Blue and green ones
  // keep their parts below the rim so the safe landing stays obvious.
  function machine(j,k,ghost=false){
   const x=grid[j].x,y=padY(w,j),danger=trap(k),hue=paint[k];
   const edge=ghost?gold:danger?hot:aqua;
   light(ink,x,y-.116,.048,.96,.276,.105);
   block(ghost?night:hue,x,y-.133,.108,.904,.153,.036);
   light(edge,x,y-.023,.111,.895,.063,.045);
   light(milk,x,y+.004,.127,.831,.019,.032);
   if(k===0){
    // Twin coils compressed between the launch surface and its feet.
    light(ink,x,y-.142,.14,.846,.164,.032);
    for(const s of [-1,1]){
     for(let l=0;l<3;l++)light(aqua,x+s*.268,y-.09-.052*l,.169,.184,.04,.02,(l%2?-1:1)*.29);
     light(milk,x+s*.064,y-.125,.169,.162,.054,.02,-s*.64)
    }
    light(gold,x,y-.237,.171,.79,.042,.03)
   }else if(k===1){
    const angle=t*4+j;
    for(const s of [-1,1]){
     const u=x+.27*cos(angle)*s,v=y+.091+.193*sin(angle)*s;
     bar(gold,x,y+.091,u,v,.165,.064);
     light(ink,u,v,.193,.188,.248,.051,angle);
     light(hot,u,v,.229,.116,.196,.037,angle)
    }
    oval(ink,x,y+.091,.236,.105,.105);oval(milk,x,y+.091,.267,.049,.049)
   }else if(k===2){
    for(const s of [-1,1]){
     light(ink,x+.315*s,y-.137,.142,.083,.139,.019);
     light(milk,x+s*.094,y-.13,.155,.232,.071,.017,-s*.59);
     light(0x5bbbfd,x+.315*s,y-.282,.08,.075,.105,.019)
    }
   }else if(k===3){
    oval(ink,x,y+.094,.169,.241,.241);
    for(let l=0;l<4;l++){
     const theta=t*8+l*PI*.5;
     light(milk,x+.118*cos(theta),y+.094+.118*sin(theta),.22,.158,.078,.025,theta+.46)
    }
    oval(hot,x,y+.094,.259,.074,.074);
    for(const s of [-1,1])light(milk,x-.311,y+.086+s*.044,.188,.13,.05,.021,s*.64)
   }else if(k===4){
    for(const s of [-1,1]){
     oval(ink,x+s*.346,y-.129,.145,.086,.086);
     oval(milk,x+s*.346,y-.129,.164,.044,.044);
     for(let l=-1;l<2;l++)light(milk,x+l*.178,y-.129+s*.046,.158,.14,.051,.02,-s*.66)
    }
   }else if(k===5){
    for(let j=0;j<3;j++){
     const width=.085+.011*j;
     light(milk,x+.305*(j-1),y-.122,.152,width,.18,.02,-.614);
     light(0x2786fa,x+.305*(j-1)+.102,y-.122,.152,.032,.155,.02,-.614)
    }
   }else if(k===6){
    block(ink,x+.086,y+.066,.188,.495,.201,.064,.49);
    light(gold,x+.288,y+.171,.239,.118,.267,.022,.49);
    oval(ink,x-.132,y+.016,.249,.163,.163);
    oval(hot,x-.132,y+.016,.279,.097,.097)
   }else if(k===8){
    // A rigid truss with a flat deck. Unlike a lift it never moves
    // or carries a player sideways after landing.
    for(let l=0;l<4;l++)light(milk,x+(l-1.5)*.202,y-.135,.156,.243,.046,.028,l%2?.59:-.59);
    light(ink,x,y-.224,.151,.87,.043,.024);
    for(const s of [-1,1])oval(aqua,x+.397*s,y-.222,.174,.043,.043)
   }else{
    for(let l=-1;l<2;l++){
     const r=l?.136:.166+.032*cos(t*7);
     oval(ink,x+l*.218,y+.066,.158,r+.032,r+.032);
     oval(hue,x+l*.218,y+.066,.186,r,r);
     oval(0xffb47b,x+l*.218-.044,y+.066+r*.51,.214,.045,.029)
    }
   }
  }
  // Show the normal jumping line in the build phase. The local
  // builder also sees where their spring or cannon will actually land.
  if(build){
   for(let j=0;j<4;j++){
    const L=slabs[j],R=slabs[j+1];
    for(let m=1;m<10;m++){
     const u=m/10;
     oval(m%2?milk:gold,L.x+(R.x-L.x)*u,L.y*(1-u)+R.y*u+4*1.22*u*(1-u),-.1,.037,.037)
    }
   }
   const p=w.b[me];
   if(p){
    const j=p.pad>=0?p.pad:nearest(a,p),k=kind(a,p);
    if(j>=0&&(k===0||k===6)){
     const x=grid[j].x,y=padY(w,j);
     const next=slabs.findIndex(v=>v.x>x+.72);
     const end=slabs[next<0?4:min(4,next+1)];
     for(let h=1;h<=13;h++){
      const u=h/13,px=x+(end.x-x)*u,py=y*(1-u)+end.y*u+4*(k===0?1.38:1.45)*u*(1-u);
      oval(ink,px,py,.303,.073,.073);
      oval(aqua,px,py,.323,.047,.047)
     }
     oval(ink,end.x,end.y+.07,.313,.34,.113);
     oval(aqua,end.x,end.y+.07,.337,.28,.069)
    }
   }
  }
  const ghosts=new Map();
  const mine=build&&w.b[me]?.pad<0&&!w.b[me].left?nearest(a,w.b[me]):-1;
  if(build)for(let i=0;i<w.b.length;i++){
   const p=w.b[i];if(p.left||p.pad>=0)continue;
   const j=nearest(a,p);
   if(j>=0&&(!ghosts.has(j)||me===i))ghosts.set(j,kind(a,p))
  }
  for(let j=0;j<grid.length;j++){
   const tile=a.tiles[j];
   if(tile)machine(j,tile.k);
   else if(ghosts.has(j))machine(j,ghosts.get(j),true);
   else if(build){
    const x=grid[j].x,y=padY(w,j);
    for(const s of [-1,1]){
     light(night,x+s*.394,y,.135,.166,.067,.031);
     light(milk,x+s*.394,y,.159,.115,.031,.018)
    }
   }
  }
  for(let i=0;i<w.b.length;i++){
   const p=w.b[i];if(p.left)continue;
   if(build){
    const j=p.pad>=0?p.pad:nearest(a,p);
    if(j<0||j===mine&&i!==me)continue;
    const x=grid[j].x,y=padY(w,j),color=p.pad>=0?aqua:i===me?milk:gold;
    if(j===mine){
     // Make the selected draft a single two-tone frame, even if
     // another cursor moves onto it later in the rendering order.
     for(const side of [-1,1]){
      light(ink,x+.49*side,y-.108,.322,.114,.431,.032);
      light(ink,x,y-.108+.162*side,.322,1.056,.114,.032);
      light(milk,x+.49*side,y-.108,.352,.061,.381,.026);
      light(milk,x,y-.108+.162*side,.352,.984,.057,.026)
     }
     continue
    }
    for(const s of [-1,1]){
     light(ink,x+.49*s,y-.095,.265,.093,.382,.03);
     light(color,x+.49*s,y-.095,.292,.065,.342,.03);
     for(const e of [-1,1])light(color,x+.431*s,y-.095+e*.148,.293,.155,.055,.031)
    }
   }else if(!p.drop){
    const {x,y,scale}=scenePose(w,p,i,me);
    const height=p.jump!=null?0:scale*.42;
    if(height>0)oval(0x3a2356,x,y-.008,.125,height,.032);
    if(p.arrived&&w.b.length>3){
     const first=a.settled&&p.cross!=null&&p.cross-a.first<=.100001;
     light(i===me?milk:first?gold:aqua,x,y-.043,.363,.229,.049,.028);
     continue
    }
    if(p.landed&&t>p.landed&&t<p.landed+.21&&p.jump==null){
     const u=(t-p.landed)/.21;
     for(const side of [-1,1]){
      const r=(1-u)*scale*.31;
      oval(milk,x+side*scale*(.35+.59*u),y+.031+.061*sin(PI*u),.24,r,r*.69)
     }
    }
    if(p.dodgedAt!=null&&t>p.dodgedAt&&t-p.dodgedAt<.32){
     const f=unit((t-p.dodgedAt)/.32);
     for(let j=0;j<6;j++){
      const a=j*PI/3+f,r=scale*(.54+.55*f);
      light(j%2?aqua:milk,x+r*cos(a),y+.48*scale+r*sin(a),.29,.12*(1-f),.038,.037,a)
     }
    }
    if(p.boost)for(let h=0;h<5;h++)
     oval(h%2?gold:milk,x-.124*h,y+scale*.44+.065*cos(h*8),.176,.083-h*.012,.032)
   }
  }
 }
 function art(root,{T,mat}){
  const quiet=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const vertices=[],colors=[],color=new T.Color(),node=new T.Object3D();
  valley((hex,points)=>{
   color.setHex(hex);
   for(let j=2;j+2<points.length;j+=2)for(const i of [0,j,j+2]){
    vertices.push(points[i],points[i+1],skyZ);
    colors.push(color.r,color.g,color.b)
   }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  const panorama=new T.Mesh(geo,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,depthWrite:false}));
  panorama.name='summit.valley';panorama.renderOrder=-2;root.add(panorama);
  const parts=[],palette=new Map();
  function batch(name,geometry,cap,shine){
   const m=new T.InstancedMesh(geometry,mat(0xffffff,shine),cap);
   m.name=name;m.frustumCulled=false;m.instanceMatrix.setUsage(T.DynamicDrawUsage);
   root.add(m);parts.push(m);
   return (c,x,y,z,width,height,depth=.034,roll=0)=>{
    node.position.set(x,y,z);node.scale.set(width,height,depth);
    if(node.rotation.z!==roll)node.rotation.z=roll;
    if(!palette.has(c))palette.set(c,new T.Color(c));
    node.updateMatrix();m.setMatrixAt(m.count,node.matrix);m.setColorAt(m.count++,palette.get(c))
   }
  }
  const cube=new T.BoxGeometry(1,1,1);
  const shapes={light:batch('summit.deck',cube,1360,-1),block:batch('summit.pad',cube,112,0),
   oval:batch('summit.detail',new T.SphereGeometry(1,12,7),520,-1)};
  return (w,time,me)=>{
   for(const m of parts)m.count=0;
   stage(w,me,quiet?0:w.visualT??w.t,shapes);
   for(const m of parts){
    m.visible=m.count>0;m.instanceMatrix.needsUpdate=true;
    if(m.instanceColor)m.instanceColor.needsUpdate=true
   }
  }
 }
 // Record the skyline once. Projecting at an actor's true height keeps
 // collision cues identical on phones and TVs that render in canvas.
 let panoramaCache;
 function background(c,x,y,u){
  const canvas=c.canvas,doc=canvas?.ownerDocument;
  const draw=ctx=>{
   ctx.save();ctx.translate(x,y);ctx.scale(u,-u);
   valley((color,points)=>{
    ctx.beginPath();ctx.moveTo(points[0],points[1]);
    for(let j=2;j<points.length;j+=2)ctx.lineTo(points[j],points[j+1]);
    ctx.fillStyle=css(color);ctx.fill()
   });
   ctx.restore()
  };
  // Only allocate a backing store if it fits a mobile-sized budget.
  if(!doc||canvas.width*canvas.height>2200000)return draw(c);
  const key=[canvas.width,canvas.height,x,y,u].join(':');
  if(panoramaCache?.key!==key){
   const layer=doc.createElement('canvas');
   layer.width=canvas.width;layer.height=canvas.height;
   const ctx=layer.getContext('2d');
   if(!ctx)return draw(c);
   draw(ctx);panoramaCache={key,layer}
  }
  c.drawImage(panoramaCache.layer,0,0)
 }
 function fallback(c,w,project,me){
  const quiet=!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  c.save();
  const [px,py,u]=project(0,skyZ,0);
  background(c,px,py,u);
  function block(color,x,y,z,width,height,depth,roll=0){
   const [a,b]=project(x,z,y),l=width*u,h=max(1,height*u);
   c.fillStyle=css(color);
   if(roll){
    c.save();c.translate(a,b);c.rotate(-roll);c.fillRect(-l/2,-h/2,l,h);c.restore()
   }else c.fillRect(a-l/2,b-h/2,l,h)
  }
  function oval(color,x,y,z,r,h){
   const [a,b]=project(x,z,y);
   c.fillStyle=css(color);c.beginPath();c.ellipse(a,b,r*u,h*u,0,0,PI*2);c.fill()
  }
  stage(w,me,quiet?0:w.visualT??w.t,{block,light:block,oval});
  c.restore()
 }
 function hud(w,me,{ctx:c,project}){
  const a=w.play;
  if(a.mode!=='race'&&a.mode!=='build')return;
  c.save();c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  const seen=new Set();
  if(me<0&&a.mode==='race'&&a.arrived>2){
   const [x,y,u]=project(4.4,.22,ledgeY(a,4)-.54);
   const label=a.arrived+' home';
   c.font='900 '+max(11,min(23,u*.25))+'px system-ui';
   c.lineWidth=4;c.strokeStyle=css(ink);c.fillStyle=css(gold);
   c.strokeText(label,x,y,u*1.33);c.fillText(label,x,y,u*1.33)
  }
  const cursors=a.mode==='build'&&me<0?w.b.map(p=>socket(a,p)):null;
  for(let i=0;i<w.b.length;i++){
   const p=w.b[i];
   if(p.left||me>=0&&i!==me)continue;
   if(a.mode==='race'){
    // Show exactly which route a Drop will catch. It is possible for
    // two builders to have placed pads at the same horizontal position.
    if(p.jump!=null){
     const drop=shortcut(w,p);
     if(drop>=0&&!seen.has('drop'+drop)){
      seen.add('drop'+drop);
      const [x,y,u]=project(grid[drop].x,.22,padY(w,drop)-.18);
      c.font='900 '+max(11,min(22,u*.225))+'px system-ui';
      c.lineWidth=4;c.strokeStyle=css(ink);c.fillStyle=css(aqua);
      c.strokeText('DROP ↓',x,y,u*.96);c.fillText('DROP ↓',x,y,u*.96)
     }
    }
    if(!nearEdge(w,p))continue;
    const k=shelf(a,p.x),tile=p.lastPad>=0,key=tile?5+p.lastPad:k;
    if(seen.has(key))continue;
    seen.add(key);
    const [x,y,u]=tile?project(grid[p.lastPad].x,.21,padY(w,p.lastPad)-.174):
     project(ledges(a)[k],.21,ledgeY(a,k)-.182);
    c.font='900 '+max(11,min(22,u*.237))+'px system-ui';
    c.lineWidth=4;c.strokeStyle=css(ink);c.fillStyle=css(gold);
    c.strokeText('JUMP',x,y,u*1.04);c.fillText('JUMP',x,y,u*1.04)
   }else{
    const j=cursors?cursors[i]:p.pad>=0?p.pad:nearest(a,p);
    if(j<0||seen.has(j))continue;
    // A contested TV socket shows one roster instead of stacked name
    // tags. Keep labels out of the neighboring builder's space.
    const peers=cursors?.flatMap((pad,n)=>pad===j?['P'+(n+1)]:[]);
    const clash=peers?.length>1;
    if(cursors&&!clash){
     if(cursors.some(k=>adjacent(j,k))){
      const [x,y,u]=project(grid[j].x+.231,.43,padY(w,j)+.192);
      c.font='1000 '+max(11,min(20,u*.225))+'px system-ui';
      c.lineWidth=4;c.strokeStyle=css(ink);c.fillStyle=css(p.pad>=0?aqua:milk);
      c.strokeText(peers[0],x,y,u*.48);c.fillText(peers[0],x,y,u*.48);
     }
     if(cursors.includes(j+columns)||cursors.includes(j+2*columns))continue
    }
    seen.add(j);
    const [x,y,u]=project(grid[j].x,.24,padY(w,j)-(clash?.113:.381));
    const label=clash?(peers.length===2?peers.join(' '):peers.length+' here'):names[kind(a,p)]+(p.pad>=0?' ✓':'');
    c.font='900 '+max(11,min(20,u*.217))+'px system-ui';
    c.lineWidth=4;c.strokeStyle=css(ink);c.fillStyle=css(p.pad>=0?aqua:gold);
    c.strokeText(label,x,y,u*1.03);c.fillText(label,x,y,u*1.03)
   }
  }
  c.restore()
 }
})();
