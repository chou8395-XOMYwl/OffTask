// Fixed 50 ms steps. One simulation for local play, shared rooms and last-mile prediction.
(()=>{
const C=globalThis.PartyCore,TAU=2*Math.PI,{sin,cos,hypot,abs,min,max}=Math;
const clamp=(v,l,h)=>min(h,max(l,v)),len=(a,b)=>hypot(a.x-b.x,a.z-b.z),rand=n=>(sin(n*93.27)*73625%1+1)%1;
const pt=(x,z)=>({x,z}),gate=k=>pt((k-1)*3.5,-2.62);
const corners=[pt(3.8,-2.55),pt(3.8,2.55),pt(-3.8,2.55),pt(-3.8,-2.55)];
// Rendering, bots and steering all use the same ordered gate centers.
const tracks=[
 {name:'Peanut Park',gates:[[3.8,-2.5],[2,0],[3.8,2.5],[-3.8,2.5],[-2,0],[-3.8,-2.5]]},
 {name:'Jelly Bend',gates:[[3.7,-2.5],[3.8,2.45],[1.35,2.5],[0,-.18],[-1.5,2.5],[-3.85,2.35],[-3.75,-2.5]]},
 {name:'Pretzel Run',gates:[[3.7,-2.45],[3.7,.3],[.65,.18],[.55,2.6],[-3.7,2.5],[-3.7,-2.45]]},
 {name:'Bubble Eight',gates:[[3.78,-2.5],[-1.45,.98],[-3.8,2.58],[3.8,2.58],[-1.45,-.98],[-3.8,-2.5]]},
 {name:'Cactus Loop',gates:[[3.7,-2.5],[3.84,1.24],[1.22,.05],[1.28,2.66],[-1.44,2.63],[-1.46,.2],[-3.82,1.44],[-3.78,-2.5]]}
].map(t=>({...t,gates:t.gates.map(([x,z])=>pt(x,z))}));
const raceGates=w=>tracks[w.track]?.gates||corners;
// Rank unfinished karts by thousandths of a lap. A finisher always ranks
// ahead of the pack, then by elapsed centiseconds across the painted stripe.
// The board shows laps and times. Boosts, contacts and checkpoints award nothing.
const kartRace={
 laps:4, stripeX:-2.72, limit:30000, grace:4500,
 finishKey(ms){return this.laps*1000+Math.max(0,Math.round((this.limit-ms)/10))},
 finished(key){return key>=this.laps*1000},
 time(key){return ((this.limit-(key-this.laps*1000)*10)/1000).toFixed(2)+'s'},
 live(key){return this.finished(key)?this.time(key):'L'+(Math.floor(key/1000)+1)+'/'+this.laps},
 result(key){return this.finished(key)?this.time(key):key?Math.floor(key/(this.laps*10))+'%':'DNS'}
};
function onRoad(p,gates){
 for(let i=0;i<gates.length;i++){
  const a=gates[i],b=gates[(i+1)%gates.length],dx=b.x-a.x,dz=b.z-a.z;
  const t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/(dx*dx+dz*dz),0,1);
  if((p.x-a.x-t*dx)**2+(p.z-a.z-t*dz)**2<=1.05**2)return true
 }
 return false
}
const angle=p=>((Math.atan2(p.z,p.x)+TAU)%TAU)/TAU;
const target=(p,q)=>{let d=max(.01,len(p,q));return [(q.x-p.x)/d,(q.z-p.z)/d]};
const nearest=(p,arr)=>arr.reduce((b,a)=>!b||len(a,p)<len(b,p)?a:b,null);
const held=(p,now)=>now-p.press<760;
function prop(w,kind,x,z,label='',size=1){const a={kind,x,z,label,size};w.items.push(a);return a}
// Search the open floor on first placement and on every pickup. If the room
// is crowded, keep the best clearance found instead of the last random roll.
function freeSpot(w,item,market=false){
 let best=-1,x=0,z=0;
 const bodyGap=market?.9:1.23,itemGap=market?.97:1.06;
 for(let j=0;j<40;j++){
  respawn(w,item);
  if(market&&item.z<brawlRadius.checkout+.85)continue;
  const nearestCart=min(...w.b.map(p=>len(p,item)));
  if(market&&nearestCart<=.77)continue;
  const gap=min(nearestCart/bodyGap,...w.items.map(a=>a===item?Infinity:len(a,item)/itemGap));
  if(gap>=1)return;
  if(gap>best){best=gap;x=item.x;z=item.z}
 }
 // A crowded market can reject every random location. Forty-five
 // evenly spaced alternatives keep even twelve starting carts clear.
 if(market&&best<0){
  for(let i=-4;i<=4;i++)for(let j=0;j<5;j++){
   const q=pt(i,j*1.1-1.5);
   if(w.b.some(p=>len(p,q)<=.77))continue;
   const gap=min(...w.items.map(a=>a===item?Infinity:len(a,q)));
   if(gap>best){best=gap;x=q.x;z=q.z}
  }
 }
 item.x=x;item.z=z
}
function prizes(w,k,n){
 for(let i=0;i<n;i++)freeSpot(w,prop(w,k,0,0))
}
function scatter(w,k,n){
 for(let i=0;i<n;i++){
  let f=w.seed+20*w.items.length;
  prop(w,k,(rand(f)-.5)*8.55,(rand(f+1)-.5)*6.43)
 }
}
function respawn(w,v){
 const n=w.seed+ ++w.drops;Object.assign(v,{x:(rand(n)-.5)*8.33,z:(rand(n+11)-.5)*6.42});
}
function player(i,n,plaza=false){
 const a=TAU*i/n+Math.PI/2;
 // Start the first four together, then use the space above and below
 // them. New arrivals shouldn't cover anybody's face with a nameplate.
 const row=Math.floor(i/4);
 return {x:plaza?(i%4-1.5)*(row?2.44:1.55):cos(a)*2.95,z:plaza?[.54,-1.5,2.65][row]:sin(a)*2.8,score:0,vx:0,vz:0,mx:0,mz:0,dx:0,dz:1,press:0,hit:0,air:0,wait:0,bag:0,gate:-1,pace:1,tag:'',out:false}
}
const live=[0,3,4,5,6,7,8,9,10,13];
// Motion caused by another player cannot count as a first move.
// Keep missing flags eligible for rooms already underway.
const trackInput=new Set([0,3,4,5,6,7,8,9,10]);
const canCollect=p=>!p.left&&p.started!==false;
const curses=['Ice skates','Moon boots','Backwards','Big head'];
const buttons={
 0:'Boost',3:'Jump',4:'Ding!',5:'Sprint',6:'Whack',7:'Pose',8:'Grab',9:'Chomp',10:'Jump',11:'Reverse',
 13:'Boost',15:'Stretch',21:'Blend',24:'Tap!',25:'Turn',26:'Jump'
};
const brawlRadius={tag:1.02,burst:1.32,monster:.94,ding:2,steady:1.8,cart:1.08,checkout:-2.45,hammer:1.68};
// One predictable patrol across the middle leaves both pickup and delivery
// lanes safe. Use the same curve for the warning trail on phone and TV.
const monsterAt=t=>pt(1.42*sin(t*1.38),2.84*cos(t*1.07));
// A manager has to cover more runners as the lobby grows. At nine
// seats a tag becomes worth three, so the extra time ramps up again.
const managerExtra=n=>.05*max(0,n-(n>8?9:6));
function teamUp(w,{people,lead,sides}){
 const seats=w.b.map((_,i)=>i),players=seats.filter(i=>!people[i].bot&&!people[i].left);
 if(players.length<2)return;
 if(w.g===4){
  w.lead=players.includes(lead)?lead:players[Math.floor(Math.random()*players.length)];
  w.tagValue=seats.length>8?3:seats.length>2?2:1;
  w.tagReach=seats.length===3?.1:min(.15,.045*max(0,seats.length-4));
  w.sides=seats.map(i=>Number(i!==w.lead));
  let j=0;
  w.b.forEach((p,i)=>{
   if(i===w.lead){p.x=.65;p.z=0;return}
   p.x=-2.88+j%2;p.z=6.1*((j+.5)/(seats.length-1)-.5);j++
  })
 }else{
  // Split the humans first, then use the computer seats to fill out both teams.
  const order=players.concat(seats.filter(i=>!players.includes(i)));
  w.sides=Array.isArray(sides)&&sides.length===seats.length&&sides.every(v=>v===0||v===1)?sides.slice():seats.map(i=>order.indexOf(i)%2)
 }
 w.b.forEach((p,i)=>p.team=w.sides[i])
}
function world(s,g,now){
 let n=s.people.length;
 let w={g,at:now,born:now,t:0,seed:Math.floor(Math.random()*1e5),drops:0,items:[],fx:[],gone:[],b:s.people.map((_,i)=>player(i,n,g<0)),lead:0,mode:0,serial:0,notice:'',last:0};
 if(trackInput.has(g))w.b.forEach((p,i)=>p.started=!!s.people[i].bot);
 if(g===8){
  // Claw uses its own score panel but respects the same boss rotation as
  // the team games. A practice rematch lets the player try being a toy.
  const seats=w.b.map((_,i)=>i).filter(i=>!s.people[i].bot&&!s.people[i].left);
  const fresh=seats.filter(i=>!s.people[i].led);
  if(!fresh.length)for(const j of seats)delete s.people[j].led;
  const pool=fresh.length?fresh:seats;
  w.lead=pool[Math.floor(Math.random()*pool.length)]??0;
  if(s.practice&&n>1){w.lead=s.clawToy?1:0;s.clawToy=!s.clawToy}
  s.people[w.lead].led=true
 }
 s.world=w;
 if(C.festival?.games[g]){C.festival.start(s,w);return w}
 switch(g){
 case 0:
  // Keep every starting bumper below the top rail.
  for(const p of w.b){
   p.x*=1.15;p.z=.63+p.z*.79;
   // Park the carts at a three-quarter angle until the first steering input.
   p.dx=-p.x*.17;p.dz=Math.sqrt(1-p.dx*p.dx)
  }
  // Keep space between prizes in full rooms. Leave an actual steering
  // choice between grabbing a coin, filling a cart and bumping a rival.
  for(let i=0;i<max(8,Math.ceil(n*.85));i++)freeSpot(w,prop(w,i%4===2?'coin':'apple',0,0),true);
  break;
 case 3:
  w.sweep=0;
  // Leave an equal gap on both sides of the parked arm, including
  // at four and twelve seats. Keep the first player near the front.
  w.b.forEach((p,i)=>{
   const a=TAU*(i+Math.floor(n/4)+.5)/n;
   p.x=cos(a)*2.95;p.z=sin(a)*2.8
  });
  // Start with a clear, evenly spaced ring. No seat spawns on a star.
  for(let j=0,count=max(3,Math.ceil(n/2));j<count;j++){
   const a=TAU*(j+rand(w.seed))/count;
   prop(w,'star',1.85*cos(a),1.85*sin(a),'',1.3)
  }
  break;
 case 4:
  teamUp(w,s);
  for(let i=0;i<3;i++){
   const label='';
   prop(w,'bell',4.17,(i-1)*2.65,label);prop(w,'bag',-4.1,(i-1)*2.65,label)
  }
  if(!w.sides)Object.assign(prop(w,'cartwheel',0,0,'',1.28),monsterAt(0));
  break;
 case 5:teamUp(w,s);setupCups(w);break;
 case 6:prizes(w,'star',max(6,n));break;
 case 7:
  prop(w,'camera',0,0,'',.9);
  w.shot=0;w.mirror=w.seed%4;w.photoPath=photoPath(w.seed);framePhoto(w);
  break;
 case 8:startClaw(w);break;
 case 10:
  w.nextLock=3;
  prop(w,'roomba',0,0,'',1.86);prizes(w,'sock',max(6,Math.ceil(n*.75)));break;
 case 9:startRain(w);break;
 case 11:w.mode=1;w.b.forEach((p,i)=>{p.x=i===w.lead?1:-4;p.z=5.4*((i+.5)/n-.5)});prop(w,'box',-3.2,0,'PUSH',1.65);prop(w,'bell',4.2,0,'DOCK');break;
 case 13:
  w.track=w.seed%tracks.length;
  w.b.forEach((p,i)=>{
   const slot=(i+w.seed)%n,row=Math.floor(slot/3);
   Object.assign(p,{x:-4.12+row*.86,z:-2.52+(slot%3-1)*.82,next:0,theta:0,boost:0,laps:0,dx:1,dz:0,started:false});
   // A back row has farther to drive. Scale only the run to the first gate.
   const end=raceGates(w)[0];
   p.runIn=len(p,end)-1.03;
   p.launch=p.runIn/(end.x+4.12-.86*Math.floor((n-1)/3)-1.03)
  });break;
 case 15:
  w.bridge=[0,0];w.b.forEach((p,i)=>{p.team=i%2;p.x=-4.4;p.z=i%2?1.8:-1.8});break;
 case 21:
  scatter(w,'penguin',14);scatter(w,'star',5);w.b.forEach((p,i)=>{p.identity=i;p.pretend=0});break;
 case 24:w.carrier=w.seed%n;w.taps=0;w.pops=0;w.burst=6;w.fuse=6;w.b.forEach(p=>p.score=10);break;
 case 25:
  w.b.forEach((p,i)=>{p.x=3.5*cos(i*TAU/n);p.z=2.78*sin(i*TAU/n);p.dir=1;p.dest=(i+Math.ceil(n/2))%n});
  w.carrier=0;w.next=2.4;prop(w,'parcel',0,0);break;
 case 26:w.b.forEach((p,i)=>{p.x=-4.4;p.z=5.85*((i+.5)/n-.5);p.curse=(w.seed+i)%4});for(let x of [-2,0,2])prop(w,'cone',x,0,'',1.35);break;
 }
 return w
}
function fx(w,p,kind,dx=p.dx,dz=p.dz){
 w.fx.push({id:++w.serial,by:w.b.indexOf(p),x:p.x,z:p.z,dx,dz,kind,at:w.at});
 if(w.fx.length>20)w.fx.shift()
}
function push(p,q,force){
 const d=target(p,q);q.vx+=force*d[0];q.vz+=force*d[1];q.hit=1
}
// A short, fixed-distance shove survives the different friction settings
// of each arena. It moves feet, never awards points or subtracts cargo.
// All state is flat so prediction, rejoining and the TV use the same arc.
function impact(w,p,q,x,z){
 const i=w.b.indexOf(p);
 p.bumpDealtAt=q.shoveAt=w.t;q.shoveBy=i;
 fx(w,q,'bump',x,z);
 w.fx.at(-1).from=i
}
function shove(w,p,q,{distance=1.55,guard=.85,dir}={}){
 if(!p||!q||p===q||p.left||p.out||q.out||q.left||q.air>0||q.dizzy>0||
    q.guardUntil>w.t||q.brace>w.t||q.safe>w.t||q.shoveUntil>w.t)return false;
 if(p.team!=null&&p.team===q.team)return false;
 let [x,z]=dir||[q.x-p.x,q.z-p.z];
 let d=hypot(x,z);
 if(d<.001){
  x=p.dx||0;z=p.dz||0;d=hypot(x,z);
  if(d<.001){x=w.b.indexOf(q)>w.b.indexOf(p)?1:-1;z=0;d=1}
 }
 x/=d;z/=d;
 q.shoveX=x*distance;q.shoveZ=z*distance;
 q.shoveUntil=w.t+.25;q.guardUntil=w.t+max(.55,guard);
 q.vx=q.shoveX*7.2;q.vz=q.shoveZ*7.2;q.hit=1;
 if(w.play)q.squash=max(q.squash||0,.12);
 impact(w,p,q,x,z);
 return true
}
// Quadratic ease-out in five 50 ms steps. A fresh stick or action can be
// buffered throughout the hit. Normal steering resumes after a quarter second.
function shoveMotion(w,p){
 if(p.shoveUntil==null)return false;
 const n=Math.round((w.t-p.shoveAt)*20);
 if(n>5){
  delete p.shoveUntil;delete p.shoveX;delete p.shoveZ;
  p.vx=p.vz=0;return false
 }
 if(n>0){
  const rate=(11-2*n)*.8;
  p.vx=p.shoveX*rate;p.vz=p.shoveZ*rate;
  p.x+=p.vx*.05;p.z+=p.vz*.05
 }
 return true
}
// These timers are independent, so a running jump can turn into a midair punch.
const plazaDelays=Object.freeze({jump:700,dance:500,punch:500,fart:1650});
// A punch reaches about two floor units. Only its own slide can cross the
// rim. Running, jumping, bumping into a crowd and farting stay on the mat.
function plazaFall(p){
 const x=abs(p.x)>4.75?Math.sign(p.x):0,z=abs(p.z)>3.5?Math.sign(p.z):0;
 if(!x&&!z)return false;
 p.x=clamp(p.x,-4.75,4.75);p.z=clamp(p.z,-3.5,3.5);
 p.vx=x*5;p.vz=z*5;
 p.air=p.hit=p.dizzy=p.mx=p.mz=0;
 p.launched=false;p.fall=1.2;
 return true
}
function returnToPlaza(w,p){
 // Prefer open space near center, away from voting doors. Resolve each
 // arrival in seat order, so simultaneous returns reserve different spots.
 const others=w.b.filter(q=>q!==p&&!q.left&&!q.fall);
 let best=-Infinity,spot;
 for(let i=-2;i<=2;i++)for(let j=-1;j<=1;j++){
  const a=pt(i*1.3,.6+j*1.35);
  const gap=min(2,...others.map(q=>len(q,a)))-hypot(a.x,a.z-.6)*.09;
  if(gap>best){best=gap;spot=a}
 }
 // Keep seat, input sequence, score and any vote cast before the hit.
 Object.assign(p,spot,{vx:0,vz:0,dx:0,dz:1,shield:1.8})
}
function placeStar(w,star,offset){
 let best=-1,spot;
 // Vary the route each time. A memorized loop should not feed just one seat.
 // Give someone stuck in the pack a nearby chance after a dry spell.
 // They still have to reach it before everyone else.
 const waiting=w.b.filter(p=>held(p,w.at)&&hypot(p.mx,p.mz)>.1&&w.t-(p.lastStar||0)>2.75);
 const phase=rand(w.seed+ ++w.drops),runner=waiting.sort((a,b)=>(a.lastStar||0)-(b.lastStar||0))[0];
 for(let j=0;j<20;j++){
  const a=TAU*(offset/12+j/20+phase),r=runner?[1.8,2.55,3.12][j%3]:j%2?1.8:2.55;
  const v=pt(r*cos(a),r*sin(a));
  const gap=min(...w.items.filter(b=>b!==star).map(b=>len(b,v)*.66),...w.b.map(b=>len(b,v)));
  const value=runner&&gap>.86?4+min(1.25,gap)-len(v,runner):gap;
  if(value>best){best=value;spot=v}
  if(!runner&&gap>1.08)break
 }
 Object.assign(star,spot)
}
// Seven snaps. Leave time to find the first ring, then speed up for the finale.
const photos=[[4.5,0,-1.75],[9,2.85,1.8],[13.5,-2.85,-1.8],[17.5,-.6,1.8],
 [21,2.85,-1.5],[24,-2.85,1.7],[27,1.7,-1.8]];
// Keep the seven shutter times, but draw a new, reachable route each game.
// Publish only the chosen indices so local prediction agrees across a flash.
function photoPath(seed){
 const path=[0];
 const middle=[1,2,3,4,5];
 while(middle.length){
  // Stops 4 and 6 overlap. Never leave 4 for the penultimate photo.
  const j=middle.length===2&&middle.includes(4)?middle.indexOf(4):
   Math.floor(rand(seed+path.length*53)*middle.length);
  path.push(...middle.splice(j,1))
 }
 return [...path,6]
}
function framePhoto(w){
 const [,x,z]=photos[w.photoPath?.[w.shot]??w.shot],camera=w.items[0];
 w.flash=photos[w.shot][0];
 camera.x=w.mirror&1?-x:x;
 camera.z=w.mirror&2?-z:z
}
function feedback(p,w,tag){
 p.flash=tag;p.flashUntil=w.t+.75
}
// Two quiet seconds, then a clockwise sweep that gradually speeds up.
function pizzaAngle(t){const u=clamp((t-2)/28,0,1);return 5*TAU*u*(.725+.275*u)}
// The ring on the floor and the scoring check use the same radius.
const clawTiming={aim:5000,drop:800,result:1450};
// Call out the same bell on a paired controller, a personal view and the TV.
// Left is 1–3, right is 4–6, top to bottom.
const bellNumber=i=>i<3?i+4:i-2;
// Each lane has a second, nonnumeric cue. Keep its shape identical on
// the hand-held pad, the TV's drink badge and the service bell.
const bellShape=i=>['●','▲','◆'][i%3];
const bellTint=i=>['#ffe458','#75ffe1','#ffacd7'][i%3];
function cupRoute(w,p){
 const q=w.items[p.table];
 if(!q)return '';
 const heading=Math.round(Math.atan2(q.z-p.z,q.x-p.x)*8/TAU);
 return 'Bell '+bellNumber(p.table)+' '+['→','↘','↓','↙','←','↖','↑','↗'][(heading+8)%8]
}
function leapCue(w,p){
 if(p.lastLeapAt>w.t-1.4)return false;
 const delta=(Math.atan2(p.z,p.x)-w.sweep+TAU*6)%TAU;
 return hypot(p.x,p.z)>.45&&delta<pizzaAngle(w.t+.60)-w.sweep
}
function setupCups(w){
 w.items=[];
 for(const side of [1,-1])for(const z of [-2.5,0,2.5])prop(w,'bell',side*3.96,z,'',1.14);
 // Mirror the two crews so they meet on every crossing. Teammates
 // start in adjacent lanes with one clearly marked destination each.
 const order=[0,0],sizes=[0,0];
 for(const side of w.sides||[])sizes[side]++;
 w.b.forEach((p,i)=>{
  const lane=w.sides?order[p.team]++:i,count=w.sides?sizes[p.team]:w.b.length;
  const right=w.sides&&p.team!==w.sides[0],sign=right?-1:1;
  const z=count===1?-2.5:6.2*((lane+.5)/count-.5);
  Object.assign(p,{x:sign*(-3.95+lane%2*.8),z,lane,bag:1,tilt:0,table:(right?3:0)+lane%3,served:0})
 })
}
// A smaller ring for a crowded cabinet. Two misses give the claw more
// breathing room, and a pair of catches gives the toys more room to escape.
function clawSize(w,misses=0,catches=0){
 const help=clamp(misses-catches,-2,2)*.17;
 return 1.55-.022*max(0,w.b.length-4)+help
}
function startClaw(w){
 w.items=[];
 w.claw={phase:'aim',round:1,end:clawTiming.aim,catches:0,misses:0,
         radius:clawSize(w)};
 let seat=0;
 for(const [i,p] of w.b.entries()){
  const a=TAU*seat/max(1,w.b.length-1)+Math.PI/2;
  Object.assign(p,{x:i===w.lead?0:3.45*cos(a),z:i===w.lead?0:2.7*sin(a),vx:0,vz:0,wait:0,score:0,tag:''});
  if(i!==w.lead)seat++
 }
}
// Recommend a shot with room to spare, then resolve against the full red ring.
function clawTarget(w,centered=false){
 const claw=w.b[w.lead];
 let best=-1,range=w.claw.radius*(centered ? .75 : 1);
 for(const [i,p] of w.b.entries()){
  if(i===w.lead||p.left)continue;
  const d=len(claw,p);
  if(d<=range){best=i;range=d}
 }
 return best
}
function closeClaw(w){
 if(w.claw.phase!=='aim')return;
 w.claw={...w.claw,phase:'drop',end:w.at-w.born+clawTiming.drop};
 const claw=w.b[w.lead];claw.vx=claw.vz=0
}
function advanceClaw(w,people){
 const c=w.claw,elapsed=w.at-w.born;
 // A struggling claw gets a single fake dip. No new input and no
 // extra time. Only the ordinary red drop can slow or catch a toy.
 if(c.phase==='aim'&&c.misses>=2&&!c.faked&&c.end-elapsed>950&&
    c.follow&&clawTarget(w)>=0){
  w.claw={...c,faked:true,feintAt:w.t};
  return
 }
 if(elapsed<c.end)return;
 if(c.phase==='aim')return closeClaw(w);
 if(c.phase==='drop'){
  // No free toy wins before a single human has touched the controls.
  // Once play starts, a toy may legitimately stay still outside the ring.
  const skipped=!w.b.some((p,i)=>!p.left&&!people[i].bot&&p.started!==false);
  const caught=skipped?-1:clawTarget(w);
  const catches=c.catches+Number(caught>=0),misses=c.misses+Number(!skipped&&caught<0);
  w.claw={...c,phase:'result',end:elapsed+clawTiming.result,catches,misses,caught,skipped,
   fromX:w.b[w.lead].x,fromZ:w.b[w.lead].z};
  w.b.forEach((p,i)=>p.score=i===w.lead?catches:misses);
  if(caught>=0)w.b[caught].vx=w.b[caught].vz=0;
 }else if(c.phase==='result'){
  w.b[w.lead].x=w.b[w.lead].z=0;
  w.claw=c.round===5?{...c,phase:'done'}:
   {phase:'aim',round:c.round+1,end:elapsed+clawTiming.aim,radius:clawSize(w,c.misses,c.catches),catches:c.catches,misses:c.misses,faked:!!c.faked};
  for(const p of w.b)p.wait=p.boost=0
 }
}
function clawBot(w,p,i){
 const c=w.claw,boss=w.b[w.lead],elapsed=w.at-w.born;
 if(i===w.lead){
  const q=nearest(p,w.b.filter(a=>a!==p&&!a.left));
  if(q){
   [p.mx,p.mz]=target(p,q);
   if(c.phase==='aim'&&len(p,q)<.88&&elapsed%200===0)use(w,i,'skill')
  }
 }else{
  // Turn along the cabinet walls instead of running into a corner forever.
  const a=Math.atan2(p.z-boss.z,p.x-boss.x),side=i%2?1:-1;
  let best=-Infinity;
  for(let k=0;k<12;k++){
   const angle=a+side*TAU*k/12,dx=cos(angle),dz=sin(angle);
   const spot=pt(clamp(p.x+dx*1.65,-4.5,4.5),clamp(p.z+dz*1.65,-3.3,3.3));
   const value=min(4,len(spot,boss))+.55*len(spot,p)+.65*cos(angle-w.t*.9-i*3)-.18*hypot(spot.x,spot.z);
   if(value>best){best=value;p.mx=.77*dx;p.mz=.77*dz}
  }
  if(c.phase==='drop'&&c.end-elapsed===400&&len(p,boss)<c.radius&&rand(w.seed+i*13+c.round*31)<.45)use(w,i,'skill')
 }
 p.press=w.at
}
// A new claw player can steer briefly, then let go to track the closest
// toy. A small correction during the drop catches a late dash. Steering
// still wins and an early dash outruns the correction.
function followToy(w,p){
 const toy=nearest(p,w.b.filter(q=>q!==p&&!q.out&&!q.left));
 if(!toy)return [0,0];
 const distance=len(p,toy),pace=w.claw.phase==='drop'?
  clamp(distance*1.7,0,.64):clamp((distance-.46)*1.5,0,.84);
 const [x,z]=target(p,toy);
 return [x*pace,z*pace]
}
function dashDirection(w,p){
 const d=hypot(p.mx,p.mz),boss=w.b[w.lead];
 // Preserve deliberate steering in open space. At a wall, slide along it
 // instead of spending the toy's one escape on a dash into the glass.
 const manual=d>.12&&held(p,w.at);
 if(manual){
  const x=p.mx/d,z=p.mz/d;
  const end=pt(clamp(p.x+2.4*x,-4.75,4.75),clamp(p.z+2.4*z,-3.5,3.5));
  if(len(end,p)>=1.5)return [x,z]
 }
 // Prefer an open route away from the claw. Keep the player's intended
 // side when either direction along a wall would carry them to safety.
 const a=Math.atan2(p.z-boss.z,p.x-boss.x);
 let best=-1,escape;
 for(let j=0;j<12;j++){
  const x=cos(a+TAU*j/12),z=sin(a+TAU*j/12);
  const q=pt(clamp(p.x+2.4*x,-4.75,4.75),clamp(p.z+2.4*z,-3.5,3.5));
  if(len(q,p)<1.5)continue;
  const value=len(q,boss)+.03*len(q,p)+(manual?1.65*(p.mx*x+p.mz*z):0);
  if(value>best){best=value;escape=[x,z]}
 }
 return escape
}
// In a group, two quick tags sound a hotel-wide alarm. The first
// answering Ding protects every bag in transit, even in another lane.
// The manager can space out tags to recharge a wider visible ring.
const bellBeat=1.25;
function bellCharge(w){
 const boss=w.b[w.lead];
 if(w.alarmUntil>w.t)return 2;
 return Number(boss?.firstSteal!=null&&w.t-boss.firstSteal<=bellBeat)
}
function bellReach(w){
 const boss=w.b[w.lead],n=w.b.length;
 const normal=(boss.boost?brawlRadius.burst:brawlRadius.tag)+(w.tagReach||0);
 if(n<=4)return normal;
 // The 3-point tier at nine seats needs fewer steals. Cap the fully
 // charged ring inside Ding range so the counter always has an opening.
 const extra=.125*(n-(n>8?8:4));
 return normal+extra*clamp((w.t-(boss.lastSteal||0)-.45)/.65,0,1)
}
function ringBell(w,p){
 const boss=w.b[w.lead];
 if(!w.sides){
  p.guard=max(p.guard||0,.82);
  for(const q of w.b)if(q!==p&&len(q,p)<1.8)shove(w,p,q,{distance:1.46});
  p.wait=1.6
 }else if(p===boss){
  p.boost=.52+managerExtra(w.b.length);
  p.wait=w.b.length===2?2.7:max(1.1,1.75-.15*max(0,w.b.length-4));
  // Burst without steering chases the closest exposed bag carrier.
  p.autoBurst=hypot(p.mx,p.mz)<.1?w.t+(w.b.length>4?1.05:.52):0
 }else{
  p.guard=max(p.guard||0,w.b.length===2?1.04:.68);p.wait=1.85;
  // A runner without a bag can escort a friend through the manager's reach.
  // A second Ding cannot extend the protection or keep the manager stun-locked.
  for(const q of w.b)if(q!==p&&q!==boss&&!q.left&&q.bag&&len(q,p)<brawlRadius.ding&&!q.guard&&!(q.escorted>w.t)){
   q.guard=.64;q.escorted=w.t+1.95;rally(w,p,.4);feedback(q,w,'Shield!');fx(w,q,'jump')
  }
  if(w.alarmUntil>w.t){
   w.alarmUntil=0;
   w.teamBell={at:w.t,by:w.b.indexOf(p)};
   for(const q of w.b)if(q!==boss&&!q.left&&q.bag)q.guard=max(q.guard||0,bellBeat);
  }
  if(len(p,boss)<=brawlRadius.ding&&shove(w,p,boss,{distance:1.6,guard:.92})){
   boss.brace=boss.guardUntil;
   // Ring the nearest service bell in the rescuer's lane. Fix the
   // choice before either player moves away from the impact.
   w.saveBell={at:w.t,by:w.b.indexOf(p),lane:clamp(1+Math.round(p.z/2.65),0,2)};
   feedback(boss,w,'Ding!');feedback(p,w,'Block!')
  }
 }
}
// A server can scoop up one teammate's order during a recent bump.
// They must be heading towards the same side. The original player can
// still finish it first. A relay never creates a second copy of a drink.
function cupMate(w,p,pressed=false){
 if(!w.sides||p.left||(!pressed&&p.wait)||p.shoveUntil>w.t||p.relayUntil>w.t)return;
 const q=nearest(p,w.b.filter(q=>q!==p&&q.team===p.team&&q.started&&!q.left&&
  q.shoveAt!=null&&w.t-q.shoveAt<1.05&&q.shoveAt!==q.rescuedHit&&
  (q.table<3?q.x:-q.x)>-1.1&&
  !(q.relayUntil>w.t)&&(p.table<3)===(q.table<3)));
 if(q&&len(q,p)<=1.94)return q
}
function serveDrink(w,p){
 p.score+=3;p.served++;p.boost=p.wait=0;
 p.table=(p.table<3?3:0)+((p.lane??w.b.indexOf(p))+p.served)%3;
 feedback(p,w,'Served +3')
}
function serveOrder(w,p){
 const q=w.b[p.relaySeat];
 serveDrink(w,p);
 if(q&&!q.left&&p.relayUntil>=w.t&&q.served===p.relayOrder){
  serveDrink(w,q);
  w.relay={at:w.t,from:p.relaySeat,by:w.b.indexOf(p)};
  q.tag='Saved +3';feedback(q,w,q.tag);feedback(p,w,'Relay +3');
  fx(w,p,'dance');fx(w,q,'dance')
 }
 p.relayUntil=0
}
function sprint(w,p){
 // Always useful, even for a player who can only use one thumb.
 const mate=cupMate(w,p,true);
 p.boost=.68;p.wait=1.6;p.tagged=false;
 feedback(p,w,mate?'Relay!':'Sprint!');fx(w,p,'jump');
 if(mate){
  mate.rescuedHit=mate.shoveAt;
  p.relaySeat=w.b.indexOf(mate);p.relayOrder=mate.served;p.relayUntil=w.t+1.55;
  feedback(mate,w,'Handed off!');fx(w,mate,'jump')
 }
}
// One opponent per sprint. Two sprinters and teammates can pass through
// one another. A glancing blow sends the other server off the racing line
// for a moment but never costs them their drink.
function sprintContact(w){
 for(const p of w.b){
  if(!p.boost||p.tagged||p.left||p.out||p.shoveUntil>w.t)continue;
  const speed=hypot(p.vx,p.vz);if(speed<2)continue;
  let victim,reach=1.02;
  for(const q of w.b){
   if(q===p||q.boost||q.out||q.left||q.guardUntil>w.t||p.team!=null&&q.team===p.team)continue;
   const d=len(p,q);
   if(d>reach||(q.x-p.x)*p.vx+(q.z-p.z)*p.vz<-.14*speed)continue;
   victim=q;reach=d
  }
  if(!victim)continue;
  const x=p.vx/speed,z=p.vz/speed;
  const side=Math.sign((victim.z-p.z)*x-(victim.x-p.x)*z)||((victim.z>0?-1:1)*Math.sign(x)||1);
  if(shove(w,p,victim,{distance:1.23,guard:1.22,dir:[x-.6*z*side,z+.6*x*side]})){p.tagged=true;rally(w,p,.34)}
 }
}
// Pull a roughly correct heading into the target. Leave deliberate dodges
// and reversals in the player's hands, including on phone prediction.
function guide(p,x,z,goal,strength){
 const power=hypot(x,z);
 if(!goal||power<.1)return [x,z];
 const [a,b]=target(p,goal);
 if(a*x+b*z<.22*power)return [x,z];
 const k=clamp(strength+(.7-.22*len(p,goal)),strength,.82);
 return [x+(power*a-x)*k,z+(power*b-z)*k]
}
// One mallet per player from the start. The visible ring is the hit test.
// Waiting a beat after a hit leaves time to dodge even in a crowd of twelve.
function swingHammer(w,p){
 const targets=w.b.filter(a=>a!==p&&!a.left&&!a.out&&len(p,a)<=brawlRadius.hammer&&!(a.brace>w.t));
 p.swingAt=w.t;p.struck=targets.length;p.loot=0;p.wait=targets.length?.95:.52;
 // Let the moving mallet connect during its short downswing. The
 // ring never grows, and an actual contact closes the swing immediately.
 p.swingUntil=targets.length?0:w.t+.155;
 if(!targets.length)return;
 const close=nearest(p,targets);
 if(len(p,close)>.01)[p.dx,p.dz]=target(p,close);
 for(const a of targets){
  // A swing scores once even in a crowd. Nobody loses collected stars.
  const [x,z]=len(p,a)>.01?target(p,a):[p.dx||0,p.dz||1];
  a.vx=x*13.5;a.vz=z*13.5;a.hit=1;a.air=.55;a.dizzy=.23;
  a.wait=max(a.wait,a.air);a.bonkAt=w.t;a.brace=w.t+1.75;
  feedback(a,w,'Shield!');a.tag=a.flash;
  fx(w,a,'punch',x,z);impact(w,p,a,x,z)
 }
 p.score++;
 feedback(p,w,'Whack +1');p.tag=p.flash
}
// Spend a short recovery on a good play. No point multipliers, and no
// extension of invulnerability or motion. The public stamp identifies a
// single earned recharge even when the next poll skips the contact frame.
function rally(w,p,seconds){
 if(p.left||p.out||!(p.wait>.1)||w.t-p.rallyAt<.62)return;
 p.wait=max(0,p.wait-seconds);p.rallyAt=w.t
}
function bufferKey(w,p){
 if(w.g===8)return w.claw.round+':'+w.claw.phase;
 if(w.g===7)return w.shot;
 if(w.g===5)return p.served;
 if(w.g===4)return Number(!!p.bag);
 if(w.g===13)return p.next;
 return w.g
}
const canBuffer=(w,p)=>[0,3,4,5,6,7,8,10,13].includes(w.g)&&p.wait>0&&p.wait<=.100001&&!p.dizzy&&!p.left&&!p.out&&p.finishMs==null&&!p.queuedTap;
function use(w,i,k,pressed,button){
 const p=w.b[i],g=w.g;if(!p)return;
 if(g<0){
  if(p.left||p.fall||p.shield>1.5||typeof k!=='string'||!Object.hasOwn(plazaDelays,k)||w.at-p.moves?.[k]<plazaDelays[k])return;
  p.moves={...p.moves,[k]:w.at};p.action=k;p.stamp=w.at;
  if(k==='jump')p.air=.7;
  const fart=k==='fart',r=fart?2.3:1.57;
  if(fart||k==='punch'){
   // A returning player can get straight back into the fight, but loses
   // protection as soon as they attack.
   p.shield=0;
   const foes=w.b.filter(q=>q!==p&&!q.left&&!q.air&&!q.fall&&!q.shield&&!q.launched&&len(p,q)<r);
   const hit=nearest(p,foes);
   if(hit&&!fart){
    // Two tap votes can put players at exactly the same door in one tick.
    // In that case swing in the attacker's facing direction.
    if(len(p,hit)>.01)[p.dx,p.dz]=target(p,hit);
    else{
     const d=hypot(p.dx,p.dz);
     if(d){p.dx/=d;p.dz/=d}else p.dz=1
    }
   }
   for(const q of foes){
    const [x,z]=len(p,q)>.01?target(p,q):[p.dx,p.dz];
    if(fart)push(p,q,9);
    else if(x*p.dx+z*p.dz>.15){
     q.vx=x*18;q.vz=z*18;q.hit=1;q.launched=true
    }else continue;
    // A stale stick from before the hit can't turn a launch into a vote.
    q.dizzy=.56;q.mx=q.mz=0
   }
  }
  const distance=hypot(p.dx,p.dz)||1;
  fx(w,p,k,p.dx/distance,p.dz/distance);
  return
 }
 if(w.play){
  // The multiplayer worker acknowledges the stick and the button separately.
  // A neutral Dash or Boogie is a move even without a stick packet.
  if(k==='skill')p.started=true;
  return C.festival.skill(w,i,pressed,undefined,button)
 }
 if(p.wait>(g===13?.05:0)||(g===5||g===9)&&p.dizzy||p.left){
  if(k==='skill'&&canBuffer(w,p))p.queuedTap={at:w.at,x:p.mx,z:p.mz,key:bufferKey(w,p)};
  return
 }
 delete p.queuedTap;
 // A toy can be safely outside the ring for every drop. Let a first
 // neutral tap wake it without spending the dodge it needs on red.
 const wake=g===8&&w.claw?.phase==='aim'&&i!==w.lead&&!p.started&&
  hypot(p.mx,p.mz)<.1&&len(p,w.b[w.lead])>w.claw.radius;
 if(g===8&&i!==w.lead&&!p.started&&k==='skill')p.awakeAt=w.t;
 if(k==='skill'&&trackInput.has(g))p.started=true;
 const captain=i===w.lead;
 p.wait=1;p.stamp=w.at;
 if(g===0){
  p.boost=.48;p.wait=1.45;p.tagged=false;p.autoCart=false;
  // A single tap can launch a cart to its next pickup.
  if(hypot(p.mx,p.mz)<.1){
   const aim=nearest(p,w.items.filter(a=>!(a.readyAt>w.t)));
   if(aim){[p.mx,p.mz]=target(p,aim);p.autoCart=true}
   p.dx=p.mx;p.dz=p.mz
  }
 }
 if(g===3){
  // Reward the actual take-off cue, once per sweep. Holding a rapid
  // jump cycle still clears the bar but cannot chain precision bonuses.
  p.cleanLeap=leapCue(w,p);
  p.lastLeapAt=w.t;p.air=.78;p.wait=.98
 }
 if(g===4)ringBell(w,p);
 if(g===5)sprint(w,p);
 if(g===6)swingHammer(w,p);
 if(g===7){
  p.pose=1.24;p.wait=1.4;
  // A late pose photobombs a crowd. Brief footing protects against a cascade.
  for(const q of w.b)if(q!==p&&len(q,p)<1.45&&!(q.brace>w.t)){
   if(shove(w,p,q,{distance:q.pose?.81:1.48,guard:.9}))q.brace=q.guardUntil
  }
 }
 if(g===8&&w.claw){
  p.wait=0;
  if(captain)closeClaw(w);
  else if(wake){feedback(p,w,'Ready!');fx(w,p,'dance')}
  else if(w.claw.phase!=='result'){
   [p.burstX,p.burstZ]=dashDirection(w,p);p.boost=.32;p.wait=2;
   // A last-moment dodge from inside red carries the toy one extra
   // simulation step. It still has to be clear of the jaws at contact.
   if(w.claw.phase==='drop'&&len(p,w.b[w.lead])<=w.claw.radius&&w.claw.end-(w.at-w.born)<=350){
    p.boost+=.05;feedback(p,w,'Slip!')
   }
  }
 }
 if(g===9){p.chompUntil=w.t+.72;p.bite=true;p.wait=1.2}
 if(g===10){p.air=.78;p.wait=1.02}
 if(g===11){
  if(captain){w.mode=0;w.reverseUntil=w.t+2.25;p.wait=4}
  else if(len(p,w.items[0])<1.6){w.items[0].x+=.45*min(1,3/(w.b.length-1));p.score++}
 }
 if(g===13){
  if(p.finishMs!=null)return;
  p.boost=p.started?.55:.85;p.wait=2.5;p.tagged=false;p.started=true;
  // A late tap redeems only the last unclaimed gold gate. Never arm a
  // second one even when the next gate is nearby on a tight corner.
  if(p.lateUntil>=w.at){
   p.timedGate=-1;
   rewardBoost(w,p)
  }else{
   p.timedGate=boostZone(w,p)?p.next:-1;
   if(p.timedGate>=0)p.boost=.85
  }
  p.lateUntil=-1;
 }
 if(g===15){
  if(w.b.some(q=>q.team===p.team&&q.bridge)){p.wait=0;return}
  p.bridge=2.15;p.wait=2.9
 }
 if(g===21){p.pretend=1.7;p.wait=2}
 if(g===24&&w.carrier!==i){p.vx+=p.dx*5;p.vz+=p.dz*5;p.wait=1.45}
 if(g===24&&w.carrier===i){
  p.wait=.09;
  if(++w.taps>=4){w.taps=0;w.carrier=w.b.indexOf(nearest(p,w.b.filter(q=>q!==p)));p.score++;fx(w,p,'jump')}
 }
 if(g===25){p.dir=-p.dir;p.wait=.19}
 if(g===26){p.air=p.curse===1?1.02:.63;p.wait=.89}
}
function drive(w,i,v,action,pressed,button){
 const p=w?.b[i];if(!p||!Array.isArray(v)||v.length!==2||!v.every(Number.isFinite))return false;
 // Latch the first intentional input, including move and release within
 // one step. Neutral network heartbeats never count as participation.
 if((trackInput.has(w.g)||w.g===13||w.play)&&hypot(...v)>.1){
  if(w.g===8&&i!==w.lead&&!p.started)p.awakeAt=w.t;
  p.started=true
 }
 let m=max(1,hypot(...v));p.mx=v[0]/m;p.mz=v[1]/m;p.press=w.at;
 if(w.g===0&&hypot(...v)>.1)p.autoCart=false;
 if(w.g===4&&hypot(...v)>.1)p.autoBurst=0;
 if(![38,41,43,44,46,47,48,53,59,61].includes(w.g)&&hypot(...v)>.05){
  p.dx=p.mx;p.dz=p.mz;
  // Forecasting copies the room shallowly. Never arm follow on the saved turn.
  if(w.g===8&&i===w.lead&&w.claw?.phase==='aim'&&!w.claw.follow)w.claw={...w.claw,follow:true}
 }
 if(action&&(w.g<0||action==='skill'))use(w,i,action,pressed,button);
 return true
}
function bot(w,p,i){
 let aim=nearest(p,w.items),g=w.g;
 if(g<0){
  const phase=w.t*.91+i*2.1;
  p.mx=.42*Math.cos(phase)-p.x*.11;p.mz=.32*Math.sin(phase*1.5)+(.85-p.z)*.19;
  p.press=w.at;
  if((w.at-w.born+i*1350)%5600===0)use(w,i,['jump','dance','fart'][Math.floor(w.t/5.6+i)%3]);
  return
 }
 if(g===0||g===6){
  const cart=g===0;
  const rival=nearest(p,w.b.filter(a=>a!==p&&!a.out&&!(a.brace>w.t)&&(cart?a.bag:a.score)));
  // Small groups have more open floor. Hunt farther so two carts on
  // opposite shopping routes still meet.
  const chase=cart?max(2.28,5.7-.62*w.b.length):max(2.14,3.7-.4*w.b.length);
  if(rival&&len(p,rival)<chase&&p.wait<(w.b.length<5?.65:.23))aim=rival;
  if(!aim)return;
  const [x,z]=target(p,aim);
  p.mx=x*.57;p.mz=z*.57;p.dx=x;p.dz=z;p.press=w.at;
  if(!p.wait&&!p.dizzy&&(w.at-w.born+i*50)%300===0){
   if(cart&&(aim===rival||len(p,aim)>2.6))use(w,i,'skill');
   if(!cart&&rival&&len(p,rival)<=brawlRadius.hammer)use(w,i,'skill')
  }
  return
 }
 if(g===3){
  const stars=w.items.filter(a=>!(a.readyAt>w.t));
  aim=stars.length?stars[(i+Math.floor(w.t/4))%stars.length]:pt(p.x,p.z)
 }
 if(g===4&&w.sides){
  const boss=w.b[w.lead];
  if(p===boss){
   aim=nearest(p,w.b.filter(q=>q.bag&&!q.guard))||pt(0,0);
   if(aim.bag&&len(p,aim)>1.5)use(w,i,'skill')
  }else{
   aim=w.items[(p.bag?0:1)+2*(p.bag?p.room:i%3)];
   if(p.bag&&len(p,boss)<1.65&&sin(w.t+i)>.1)use(w,i,'skill')
  }
  const [dx,dz]=target(p,aim);p.mx=.78*dx;p.mz=.78*dz;p.press=w.at;return
 }
 if(g===4){
  aim=w.items[(p.bag?0:1)+2*(p.bag?p.room:i%3)];
  if(p.bag&&!p.guard&&len(p,w.items[6])<1.66&&sin(w.t+i)>.18)use(w,i,'skill')
 }
 if(g===5){
  aim=w.items[p.table];
  // Stagger practice sprints so a whole lane doesn't dash in lockstep.
  const phase=TAU*rand(w.seed+17*i+5*p.served);
  if(len(p,aim)>3&&!p.wait&&sin(w.t*1.8+phase)>.35)use(w,i,'skill');
  const [dx,dz]=target(p,aim);p.mx=.73*dx;p.mz=.73*dz;p.press=w.at;return
 }
 if(g===7){
  const a=w.items[0],f=w.flash*5+i+(w.mirror||0)*13;
  aim=pt(a.x+1.15*sin(f),a.z+1.34*cos(f*1.4));
  if(w.flash-w.t<.6&&rand(f)>.49&&!p.pose)use(w,i,'skill')
 }
 if(g===8)return clawBot(w,p,i);
 if(g===9){
  const stars=w.items.filter(a=>a.kind==='meteor'),closest=meteorTarget(w,p);
  aim=closest&&i%3===1?stars[(i+w.shower)%stars.length]:closest;
  const [dx,dz]=aim&&len(p,aim)>.38?target(p,aim):[0,0];
  p.mx=dx*.67;p.mz=dz*.67;p.press=w.at;
  if(aim&&w.meteorAt-w.t<.45&&rand(i+13*w.shower)<.4)use(w,i,'skill');
  return
 }
 if(g===10){
  const danger=vacuumWarning(w,p);
  aim=nearest(p,w.items.filter(a=>a.kind==='sock'))||w.items[0];
  if(danger&&sin(w.t*1.2+i)>-.12)use(w,i,'skill');
  const [dx,dz]=target(p,aim);p.mx=dx*.62;p.mz=dz*.62;p.press=w.at;return
 }
 if(g===11)aim=pt(w.items[0].x-.67,w.items[0].z);
 if(g===13){
  if(p.finishMs!=null)return;
  aim=raceGates(w)[p.next]
 }
 if(g===15||g===26)aim=pt(g===26&&p.curse===2?-5:5,p.z);
 if(g===21)aim=nearest(p,w.items.slice(-5));
 if(g===24){
  const holder=w.b[w.carrier];
  aim=p===holder?nearest(p,w.b.filter(q=>q!==p)):pt(p.x*2-holder.x+sin(i+w.t),p.z*2-holder.z+cos(i+w.t))
 }
 if(aim)[p.mx,p.mz]=target(p,aim);else{p.mx=cos(w.t+i);p.mz=sin(w.t+i)}
 p.press=w.at;
 if(g===7)return;
 if(g===3||g===13){
  // One quicker kart rewards timing boosts. The others stay within reach.
  const racer=g===13&&i===1;
  const pace=g===3?.59:racer?.94+.05*rand(w.seed):.76+.04*(i%4);
  p.mx*=pace;p.mz*=pace;
  if(g===13){
   // The lead CPU takes a quick start and reads most gold cues. Like a
   // player it must use the normal input, cooldown and visible boost zone.
   if(!p.started||boostZone(w,p)&&(racer?rand(w.seed+17*p.laps+p.next)>.15:
     (w.at-w.born+i*150)%3900<550))use(w,i,'skill')
  }
  if(g===3&&w.t>2&&sin(Math.atan2(p.z,p.x)-w.sweep)>.18&&cos(Math.atan2(p.z,p.x)-w.sweep)>.87&&i%3)use(w,i,'skill');
  return
 }
 if([4,5,21].includes(g)){p.mx*=.69;p.mz*=.69}
 if(g===15){
  const mate=nearest(p,w.b.filter(q=>q.team===p.team&&q!==p&&!q.bridge));
  if(mate&&!w.b.some(q=>q.team===p.team&&q.bridge)&&Math.abs(mate.x-p.x)<4.15&&mate.x<3.4&&(p.x>mate.x+.6||Math.abs(mate.x-p.x)<.38))use(w,i,'skill');
  return
 }
 if((w.at-w.born+i*50)%450===0||g===24&&w.carrier===i&&w.at%3===0)use(w,i,'skill')
}
// Resolve each pair once. A boost can displace the other cart without
// transferring points or cargo to another player.
function cartContact(w,p,q){
 if(p.left||q.left||p.out||q.out)return;
 const d=len(p,q);
 if(d>brawlRadius.cart)return;
 const [x,z]=d>.001?[(q.x-p.x)/d,(q.z-p.z)/d]:[1,0];
 const pushOut=(brawlRadius.cart-d)*.5;
 p.x-=x*pushOut;p.z-=z*pushOut;q.x+=x*pushOut;q.z+=z*pushOut;
 const vp=p.vx*x+p.vz*z,vq=-q.vx*x-q.vz*z,closing=vp+vq;
 if(closing<=0)return;
 const boostP=p.boost&&vp>.65&&!p.tagged&&!(q.brace>w.t),boostQ=q.boost&&vq>.65&&!q.tagged&&!(p.brace>w.t);
 const fast=boostP||boostQ;
 const hard=closing>1.45||fast;
 // Spring-loaded bumpers. More recoil for a direct boost, less for a scrape.
 const impulse=hard?min(16,closing*.91+(fast?4.45:2.55)):closing*.56;
 p.vx-=x*impulse;p.vz-=z*impulse;q.vx+=x*impulse;q.vz+=z*impulse;
 if(!hard)return;
 p.hit=q.hit=1;p.bumpAt=q.bumpAt=w.t;
 p.bumpX=-x;p.bumpZ=-z;q.bumpX=x;q.bumpZ=z;
 fx(w,q,'punch',x,z);
 if(!fast||boostP&&boostQ)return;
 const driver=boostP?p:q,other=boostP?q:p;
 // A boost wins space on the floor. Neither cart loses points or cargo.
 driver.tagged=true;other.brace=w.t+1.05;impact(w,driver,other,other.bumpX,other.bumpZ)
}
function tallyTag(w,p){
 if(w.t-p.bankedAt<.58)return 'Bonus +3';
 return p.bag?'Cart '+p.bag:''
}
function cashout(w,p){
 if(p.boost)rally(w,p,.62);
 p.bankedAt=w.t;p.bankValue=3;p.score+=3;p.bag=0;
 feedback(p,w,'Cart bonus +3!');fx(w,p,'dance')
}
function carts(w){
 // Support an in-flight room created before the two-item market.
 if(w.items.some(a=>a.kind==='bell'||a.kind==='banana'))w.items=w.items.filter(a=>a.kind==='coin'||a.kind==='apple');
 const shoppers=w.b.filter(canCollect);
 for(const a of w.items){
  if(a.readyAt>w.t)continue;
  const p=nearest(a,shoppers);
  if(!p||len(a,p)>.75)continue;
  const points=a.kind==='coin'?3:1;
  // Every prize takes one slot. The third immediately pays a separate
  // bonus wherever it was collected, without interrupting steering.
  p.score+=points;p.bag++;
  if(p.bag>=3)cashout(w,p);
  else feedback(p,w,(a.kind==='coin'?'Coin +3':'Apple +1')+' · '+p.bag+'/3');
  // Restock after the first cart has rolled past. A lucky repeat
  // spawn directly in its path should not grant two instant pickups.
  freeSpot(w,a,true);a.readyAt=w.t+.16
 }
 // The top rail still rebounds a cart. Honor an older room that had
 // already filled its basket before automatic cashout was introduced.
 for(const p of w.b)if(p.z<=brawlRadius.checkout){
  if(canCollect(p)&&p.bag>=3)cashout(w,p);
  p.z=brawlRadius.checkout+.03;p.vz=7.5;p.vx*=.4;
  p.boost=0;p.returnUntil=w.t+.22;p.brace=max(p.brace||0,w.t+.35);
  p.dx=0;p.dz=1
 }
 for(let i=0;i<w.b.length;i++)for(let j=0;j<i;j++)cartContact(w,w.b[j],w.b[i]);
 for(const p of w.b){
  p.x=clamp(p.x,-4.65,4.65);p.z=clamp(p.z,-3.45,3.45);
  const speed=hypot(p.vx,p.vz);
  if(speed>13){p.vx*=13/speed;p.vz*=13/speed}
  p.tag=tallyTag(w,p)
 }
}
// Only racers still on the course can give or receive a bump.
function bumpRivals(w){
 if(w.t<.8)return;
 for(const p of w.b){
  if(!p.boost||p.tagged||p.dizzy||p.left||p.out||p.finishMs!=null)continue;
  // Assisted drivers can nudge traffic too. Use the kart's actual heading.
  if(hypot(p.vx,p.vz)<.2)continue;
  let victim,best=1.02;
  for(const q of w.b){
   if(p===q||q.left||q.out||q.brace>w.t||q.boost||!q.started||q.finishMs!=null)continue;
   const d=len(p,q);
   if(d<=best&&(q.x-p.x)*p.vx+(q.z-p.z)*p.vz>=0){victim=q;best=d}
  }
  if(!victim)continue;
  p.tagged=true;victim.brace=w.t+1.5;victim.hit=1;
  victim.slow=.45;feedback(p,w,'Bump!');feedback(victim,w,'Bonk!');
  victim.tag=victim.flash;p.tag=p.flash;impact(w,p,victim,...target(p,victim))
 }
}
// Good timing recharges Boost earlier, leaving room for another deliberate
// tap. No need to steer or learn a second button to race competitively.
function rewardBoost(w,p){
 p.wait=max(0,p.wait-.95);p.turbo=1.22;feedback(p,w,'Turbo!');fx(w,p,'jump')
}
function boostZone(w,p){
 return p.finishMs==null&&!p.skipGate&&len(p,raceGates(w)[p.next])<=3.85
}
function driveKart(w,p,x,z,dt){
 if(!p.started)return;
 if(p.finishMs!=null){
  // Coast past the line out of contact, leaving the stripe clear.
  p.x=min(4.4,p.x+dt*p.vx);p.vx*=.942;p.vz=0;return
 }
 // Riding in the wake earns an earlier overtaking burst. Apply it
 // to the same 50 ms step on predictive phones and on the room clock.
 if(p.draft&&!p.slow&&p.wait>0)p.wait=max(0,p.wait-dt*.35);
 const gates=raceGates(w),end=gates[p.next],grass=!onRoad(p,gates);
 const oldX=p.x;
 // Never flash a bonus just as a driver exits a gate. If the ability
 // recharges too late, the next gate gets the cue instead.
 if(p.wait>.05)p.skipGate=len(p,end)<3.5;
 if(hypot(x,z)<.1)[x,z]=target(p,end);
 const power=hypot(x,z);
 if(power>.1){
  const [ax,az]=target(p,end);
  if(x*ax+z*az>.47*power){
   const pull=clamp((3.45-len(p,end))*.23,.08,.54);
   x+=(ax*power-x)*pull;z+=(az*power-z)*pull
  }
 }
 // Keep the synchronized launch, then leave time to read the next gate.
 const start=!p.laps&&!p.next&&!p.toStripe;
 // Safe Boost works anywhere. A timed press gets a stronger initial
 // burst, then the sustained turbo and recharge when it clears the bend.
 const speed=p.boost?(start?7.9:p.timedGate>=0||p.turbo?7.25:6.7):start?4.8:p.turbo?5.15:3.6;
 const pace=speed*(grass?.69:1)*(p.launch||1)*(p.slow?.55:1+(p.catchup||0)+(p.draft?.1:0));
 const keep=power>0?.32:.1;
 p.vx=keep*p.vx+(1-keep)*pace*x;p.vz=keep*p.vz+(1-keep)*pace*z;
 if(hypot(p.vx,p.vz)>.1)p.theta=Math.atan2(p.vz,p.vx);
 p.x=clamp(p.x+dt*p.vx,-4.65,4.65);p.z=clamp(p.z+dt*p.vz,-3.47,3.47);
 if(p.toStripe&&p.x>=kartRace.stripeX&&p.z<=-1.38){
  p.toStripe=false;p.laps++;
  if(p.laps===kartRace.laps){
   // Interpolate the crossing within a 50 ms tick so close finishes count.
   const part=p.x>oldX?clamp((kartRace.stripeX-oldX)/(p.x-oldX),0,1):1;
   p.finishMs=Math.round((w.at-w.born-50*(1-part))/10)*10;
   p.score=kartRace.finishKey(p.finishMs);p.vx=5;p.vz=0;p.theta=0;
   w.raceEnd=min(w.raceEnd??Infinity,w.born+p.finishMs+kartRace.grace);
   p.boost=p.wait=p.turbo=0;p.draft=false;
   fx(w,p,'dance');return
  }
  feedback(p,w,p.laps===kartRace.laps-1?'Final lap!':'Lap '+(p.laps+1))
 }
 if(!p.toStripe&&len(p,end)<=1.03){
  const bonus=p.boost>0&&p.timedGate===p.next;
  const carry=p.boost>0||p.draft;
  p.lateUntil=p.started&&!bonus&&p.wait<=.05&&!p.skipGate?w.at+250:-1;
  p.skipGate=false;p.timedGate=-1;p.launch=1;p.next=(p.next+1)%gates.length;
  if(!p.next)p.toStripe=true;
  if(bonus)rewardBoost(w,p);
  else if(carry){p.turbo=max(.55,p.turbo||0);fx(w,p,'jump')}
 }
 // A lap ends on the checkered stripe *after* the last corner, never
 // merely by crossing the infield. Track the approach between corners.
 const span=p.next?len(gates[p.next-1],gates[p.next]):
   !p.laps&&p.runIn?p.runIn:gates[0].x-kartRace.stripeX-1.03;
 const portion=p.toStripe?1-(kartRace.stripeX-p.x)/2.1:
   1-(len(p,gates[p.next])-1.03)/span;
 const segment=p.toStripe?gates.length:p.next;
 p.score=p.laps*1000+Math.floor(1000*(segment+clamp(portion,0,.999))/(gates.length+1));
 p.tag=p.flashUntil>w.t?p.flash:p.draft?'Draft!':''
}
// A shower has two beats. Pink rocks land first, leaving a beat to get back
// to gold. The slots are public, so a phone crossing into a new shower sees
// the same landing sites as the room even before its next reply.
const showers=[4.05,7.95,11.6,15.05,18.35,21.5,24.45,27.3,30];
const catchRange=1.04,chompRange=1.79,rockRange=.92;
function startRain(w){
 w.skySeed??=w.seed%997;
 const beat=w.shower||0,n=w.b.length;
 // In a duel, mix head-to-head catches with separate routes.
 const count=n===2&&beat>=2&&beat%2===0?1:max(2,Math.ceil(n*.65));
 w.shower=beat+1;w.skyStart=w.t;w.skyNext=showers[beat];
 w.meteorAt=w.skyNext-.55;w.rocksAt=w.skyNext-1.35;
 w.meteorDone=w.rocksDone=false;
 const seed=w.skySeed+beat*61,slots=[];
 for(let i=0;i<12;i++)slots.push({
  x:(i%4-1.5)*2.43+.38*(rand(seed+i+12)-.5),
  z:(Math.floor(i/4)-1)*2.52+.38*(rand(seed+i+24)-.5),
  order:rand(seed+i)
 });
 slots.sort((a,b)=>a.order-b.order);
 w.items=[];
 for(const p of slots.slice(0,count))prop(w,'meteor',p.x,p.z);
 // Aim near a gold circle, never on top of it. Keep the symbols apart
 // even in a packed room so the safe side of a catch is always visible.
 for(let j=0;j<Math.ceil(n/3);j++){
  const a=slots[j];let best=-1,spot;
  for(let k=0;k<12;k++){
   const h=TAU*(k/12+rand(seed+36+j)),q=pt(a.x+1.49*cos(h),a.z+1.49*sin(h));
   if(abs(q.x)>4.35||abs(q.z)>3.04)continue;
   const clearance=min(...w.items.map(b=>len(q,b)));
   if(clearance>best){best=clearance;spot=q}
   if(best>1.42)break
  }
  if(best>1.12)prop(w,'rock',spot.x,spot.z)
 }
}
function meteorTarget(w,p){
 return w.meteorDone||!p?null:nearest(p,w.items.filter(a=>a.kind==='meteor'))
}
function meteorBanner(w){
 const left=Math.max(0,w.meteorAt-(w.visualT??w.t));
 return 'Shower '+(w.shower||1)+'/'+showers.length+' · '+(left>.05?'Catch in '+left.toFixed(1)+'s':'Catch!')
}
function meteorHint(w,i){
 const p=w.b[i],goal=meteorTarget(w,p);
 if(!p)return 'Catch gold · Dodge pink rocks';
 if(w.meteorDone)return p.caughtAt>=w.meteorAt?'Caught! +2':w.shower===showers.length?'Last star!':'Next shower!';
 if(!w.rocksDone&&w.items.some(a=>a.kind==='rock'&&len(a,p)<rockRange+.2))return 'Move off the pink X!';
 if(p.dizzy)return 'Bonk! Back to gold!';
 if(!goal||len(p,goal)>chompRange)return 'Run to a gold circle!';
 if(w.meteorAt-w.t<.72&&!p.wait)return 'Chomp now!';
 if(len(p,goal)<=catchRange||p.chompUntil>=w.meteorAt)return 'Stay here!';
 return 'Move closer to gold!'
}
function rainStep(w){
 const t=w.t;
 // One pulse per Chomp. Resolve after everyone's inputs so two players
 // biting together hold their ground, regardless of seating order.
 for(const p of w.b)if(p.bite){
  delete p.bite;
  if(p.left||p.dizzy)continue;
  for(const q of w.b)if(q!==p&&!(q.chompUntil>t)){
   if(len(p,q)<=chompRange)shove(w,p,q,{distance:1.4,guard:.94})
  }
 }
 if(!w.rocksDone&&t>=w.rocksAt){
  w.rocksDone=true;
  for(const p of w.b)if(!p.left&&w.items.some(a=>a.kind==='rock'&&len(p,a)<=rockRange)){
   p.safe=t+1.85;p.hit=1;p.dizzy=.32;
   p.chompUntil=0;p.wait=0;feedback(p,w,'Bonk!');fx(w,p,'punch')
  }
 }
 if(w.meteorDone||t<w.meteorAt)return;
 w.meteorDone=true;
 const claims=[];
 for(const a of w.items)if(a.kind==='meteor')for(const [i,p] of w.b.entries()){
  if(!canCollect(p)||p.dizzy)continue;
  const d=len(a,p);
  if(d<=(p.chompUntil>=t?chompRange:catchRange))claims.push({a,p,d,tie:(i+w.shower)%w.b.length})
 }
 // Closest wins contested catches. A long bite can reach a second
 // choice if someone else got to the nearest one first.
 claims.sort((u,v)=>u.d-v.d||u.tie-v.tie);
 for(const {a,p} of claims)if(!a.caught&&p.caughtAt!==t){
  a.caught=true;p.caughtAt=t;p.score+=2;p.tag='+2';feedback(p,w,'+2');fx(w,p,'dance')
 }
}
// Launch loose socks from a fixed impact point. Both screens and the
// room agree on the landing time, even while the vacuum keeps charging.
function looseSock(w,from,angle,dropped=false){
 const x=clamp(from.x+1.8*cos(angle),-4.4,4.4);
 const z=clamp(from.z+1.8*sin(angle),-3.2,3.2);
 const sock=prop(w,'sock',x,z,'',1.12);
 sock.fromX=from.x;sock.fromZ=from.z;sock.spillAt=w.t;
 if(dropped){sock.dropped=true;sock.owner=w.b.indexOf(from)}
 sock.readyAt=w.t+(dropped?.38:.28);
 sock.expires=w.t+(dropped?3.5:2.65)
}
function dropSocks(w,p){
 // One sock per point lost. Even an empty-handed player gets the
 // brief shield, so a single charge cannot empty a whole collection.
 const lost=min(2,p.score);
 p.safe=w.t+1.85;p.hit=1;p.dizzy=.28;p.score-=lost;
 feedback(p,w,lost?'−'+lost+(lost===1?' sock!':' socks!'):'Shield!');
 fx(w,p,'punch');
 if(!lost)return;
 p.spilledAt=w.t;delete p.snaggedAt;
 // Fan inward at walls. Near the center, scatter on opposite sides
 // of the vacuum's path so either side can race to recover a sock.
 const edge=abs(p.x)>2.6||abs(p.z)>1.4;
 const dir=edge?Math.atan2(-p.z,-p.x):Math.atan2(w.items[0].dz,w.items[0].dx);
 const spread=edge?.64:Math.PI/2;
 if(lost===2)looseSock(w,p,dir-spread,true);
 looseSock(w,p,dir+spread,true)
}
function bounceVacuum(w,bot){
 const jumpers=w.b.filter(p=>canCollect(p)&&p.air>0&&len(p,bot)<=1.12&&p.lastBonk!==p.stamp);
 if(!jumpers.length)return;
 for(const p of jumpers){
  p.lastBonk=p.stamp;p.score+=3;p.safe=w.t+1.15;
  feedback(p,w,'Bonk +3');p.tag=p.flash;fx(w,p,'jump')
 }
 // Jumpers a tick apart still earn their own points. Limit the spill
 // itself so twelve guests cannot fill the entire room with laundry.
 if(w.bonkUntil>w.t)return;
 w.bonkUntil=w.t+1.24;
 // A bonus spill can be picked up by anyone, then vanishes. It never
 // increases the steady number of socks on the carpet.
 const dir=Math.atan2(-bot.z,-bot.x);
 for(const turn of [-1.12,0,1.12])looseSock(w,bot,dir+turn)
}
// Announce a straight line, freeze the target and then charge. A moving
// vacuum never teleports to a newly chosen route when the countdown ends.
function vacuumStep(w,bot){
 const t=w.t;
 if(!w.lock&&t>=(w.nextLock??3)){
  const targets=w.b.filter(q=>!q.left&&!q.out&&len(bot,q)>=2.3);
  const other=targets.filter(q=>q!==w.b[w.lastTarget]);
  const victim=(other.length?other:targets).sort((a,b)=>b.score-a.score||len(bot,b)-len(bot,a))[0];
  if(!victim){w.nextLock=t+.45;return}
  const [dx,dz]=target(bot,victim),fromX=bot.x,fromZ=bot.z;
  const x=clamp(victim.x+.85*dx,-4.15,4.15),z=clamp(victim.z+.85*dz,-3.1,3.1);
  const launch=t+(t<20?1.05:.85),end=launch+hypot(x-fromX,z-fromZ)/(t<20?7.5:8.5);
  w.lock={x,z,fromX,fromZ,start:t,launch,end};w.lastTarget=w.b.indexOf(victim)
 }
 if(w.lock){
  const q=w.lock;
  [bot.dx,bot.dz]=target({x:q.fromX,z:q.fromZ},q);
  const f=clamp((t-q.launch)/(q.end-q.launch),0,1);
  bot.x=q.fromX+(q.x-q.fromX)*f;bot.z=q.fromZ+(q.z-q.fromZ)*f;
  if(f>=1){w.lock=null;w.nextLock=t+(t<18?2.65:1.7)}
  return
 }
 patrol(bot,t)
}
function patrol(bot,t){
 // Steering toward the patrol route avoids lethal jumps at a path switch.
 const spot=pt(4.1*sin(t*1.21),2.9*sin(t*.83)),speed=min(len(bot,spot),.245);
 [bot.dx,bot.dz]=target(bot,spot);bot.x+=bot.dx*speed;bot.z+=bot.dz*speed
}
function vacuumWarning(w,p){
 const bot=w.items[0];
 if(len(p,bot)<=1.12)return true;
 if(w.lock){
  // Don't warn about a parked vacuum that will charge away from this seat.
  const q=w.lock,dx=q.x-q.fromX,dz=q.z-q.fromZ;
  const fraction=clamp(((p.x-q.fromX)*dx+(p.z-q.fromZ)*dz)/(dx*dx+dz*dz||1),0,1);
  const eta=q.launch+(q.end-q.launch)*fraction-w.t;
  return eta>0&&eta<=.67&&hypot(q.fromX+dx*fraction-p.x,q.fromZ+dz*fraction-p.z)<=1.1
 }
 // Project the same curved patrol as the simulation. Stop at the
 // next retarget, when the vacuum will pause and show its route.
 const next=pt(bot.x,bot.z);
 for(let j=1;j<=12;j++){
  const t=w.t+.05*j;
  if(t>=(w.nextLock??3))break;
  patrol(next,t);
  if(len(next,p)<=1.08)return true
 }
 return false
}
// Only a hazard cleared during this jump can arm a landing bonus.
// Keeping the stamp ties the cue and the reward to the same press.
const landingRadius=1.43;
function chargedLanding(w,p){
 return p.stamp!=null&&(w.g===3?p.jumpPaid===p.stamp:w.g===10&&p.lastBonk===p.stamp)
}
function landing(w,p){
 // Jumping at the same time dodges the landing. Multiple landings
 // in one scrum cannot pin a grounded character against the rim.
 let bumped=false;
 for(const q of w.b){
  if(q===p||q.air||q.landAt===w.t||q.safe>w.t||q.brace>w.t||len(p,q)>landingRadius)continue;
  if(shove(w,p,q,{distance:w.g===3?1.18:1.38,guard:1.05})){
   q.brace=q.guardUntil;bumped=true
  }
 }
 // One point for connecting the jump and the bump, even in a full crowd.
 if(bumped&&chargedLanding(w,p)){
  rally(w,p,.28);p.score++;p.comboAt=w.t;
  feedback(p,w,'Bump +1');p.tag=p.flash
 }
}
function raceTraffic(w,previous){
 const active=w.b.filter(p=>p.started&&!p.left&&p.finishMs==null);
 const front=max(0,...active.map(p=>p.score));
 // Announce one close pass at a time. Require the two cars to actually
 // exchange places, so a departure, grid jitter or lap wrap cannot win it.
 if(previous&&active.length>1&&!(w.t-w.pass?.at<1.1)){
  const order=active.slice().sort((a,b)=>b.score-a.score);
  for(let j=1;j<order.length;j++){
   const p=order[j-1],q=order[j],by=w.b.indexOf(p),over=w.b.indexOf(q);
   if(previous[by]>0&&previous[by]<previous[over]&&p.score>q.score&&
      len(p,q)<1.65&&p.score>previous[by]&&p.laps===q.laps){
    if(p.draft&&!p.slow)rally(w,p,.5);
    w.pass={at:w.t,by,over,place:j+w.b.filter(r=>r.finishMs!=null&&!r.left).length};
    break
   }
  }
 }
 for(const p of active){
  const speed=hypot(p.vx,p.vz);
  p.catchup=clamp((front-p.score)*.00024,0,.09);
  p.draft=speed>1&&active.some(q=>{
   if(p===q||p.vx*q.vx+p.vz*q.vz<speed)return false;
   const x=q.x-p.x,z=q.z-p.z,ahead=(x*p.vx+z*p.vz)/speed;
   return ahead>.36&&ahead<2.25&&abs(x*p.vz-z*p.vx)<.82*speed
  })
 }
 bumpRivals(w)
}
function bellTag(w){
 const boss=w.b[w.lead];
 if(boss.catchWait||boss.left||boss.shoveUntil>w.t)return;
 const radius=bellReach(w);
 // On the first trip, give each porter one reaction beat as the manager
 // enters Ding range. Running out and back cannot restart the clock.
 const exposed=w.b.filter(p=>p.bag&&!p.guard&&!p.left);
 for(const p of exposed){
  if(!p.score&&!p.retry&&!p.wait&&p.dingUntil==null&&len(boss,p)<=brawlRadius.ding){
   p.dingUntil=w.t+.45
  }
 }
 const q=nearest(boss,exposed.filter(p=>!(p.dingUntil>w.t)));
 if(!q||len(boss,q)>radius)return;
 if(boss.boost)shove(w,boss,q,{distance:.88,guard:1.2});
 q.bag=0;q.stolenAt=w.t;q.guard=1.65;q.wait=0;q.hit=1;q.retry=true;
 boss.score+=w.tagValue;
 if(w.b.length>=4){
  if(boss.firstSteal!=null&&w.t-boss.firstSteal<=bellBeat){
   w.alarmUntil=w.t+bellBeat;boss.firstSteal=null
  }else boss.firstSteal=w.t;
  boss.lastSteal=w.t
 }
 // One assisted chase per tap. Steering can still chain tags in a crowd.
 boss.autoBurst=0;
 // Give smaller crews longer to get past a tag, especially in a duel.
 const count=w.b.length;
 // Give the manager one or two ticks back in the tightest tag windows.
 const recovery=(count===7||count===10) ? .10 : count===11 ? .05 : 0;
 boss.catchWait=(count>8?1.55:1)*min(1.65,.2+2/(count-1))-managerExtra(count)-recovery;
 feedback(q,w,'Bag stolen!');feedback(boss,w,'Tag +'+w.tagValue);
 q.tag=q.flash;boss.tag=boss.flash;fx(w,q,'punch')
}
// Forgive near misses after a few seconds without a pickup. A player
// must actively steer and still get closer than anyone else.
function pickupReach(w,p,base){
 if(!held(p,w.at)||hypot(p.mx,p.mz)<.10)return base;
 const dry=w.t-(p.lastPickup||p.lastStar||0);
 return base+.07+clamp((dry-2)*.09,0,.23)
}
function step(w,people){
 const g=w.g,b=w.b,N=b.length,dt=.05;
 w.at+=50;let t=w.t=(w.at-w.born)/1000;
 if(w.at>w.raceEnd)return;
 w.fx=w.fx.filter(f=>w.at-f.at<1100);
 if(w.play)return C.festival.step(w,people);
 for(let i=0;i<N;i++)if(people[i].left)b[i].left=true;
 const oldRace=g===13&&t>=1.5&&!(t-w.pass?.at<1.1)?b.map(p=>p.score):null;
 let focus=w.items[0],boss=b[w.lead];
 if(g===5&&b[0]?.table==null)setupCups(w);
 if(g===8&&!w.claw)startClaw(w);
 if(g===3){
  if(w.sweep==null){w.items=w.items.filter(a=>a.kind==='star');w.gone=[];delete w.warning}
  w.sweep=pizzaAngle(t)
 }
 if(g===4&&!w.sides)w.items[6]={...w.items[6],...monsterAt(t)};
 if(g===7&&w.shot==null){focus.x=3.1*sin(w.flash*17);focus.z=2.1*cos(w.flash*31)}
 if(g===9&&(!w.shower||t>=w.skyNext&&w.shower<showers.length))startRain(w);
 if(g===10&&focus.kind==='roomba')vacuumStep(w,focus);
 if(g===11){
  w.mode=w.reverseUntil>t?0:1;
  focus.x=clamp(focus.x+(w.mode?0:-.064)-(len(boss,focus)<1.38?.035:0),-3.6,4.3);
  focus.z=clamp(focus.z+.016*sin(t*1.6),-2.7,2.7);
 }
 if(g===21)w.items.slice(0,14).forEach((q,j)=>{q.x=4*sin(t*.39+j*6);q.z=3*cos(t*.55+j*2.1)});
 if(g===26)w.items.forEach((v,i)=>v.z=sin(t*2+i*1.5)*3.4);
 for(let i=0;i<N;i++){
  const p=b[i],captain=i===w.lead;
  if(g<0){
   if(p.fall){
    p.x+=dt*p.vx;p.z+=dt*p.vz;p.vx*=.75;p.vz*=.75;
    p.fall=max(0,p.fall-dt);
    if(!p.fall)returnToPlaza(w,p);
    continue
   }
   if(p.shield)p.shield=max(0,p.shield-dt);
   if(p.launched&&p.dizzy<=dt)p.launched=false
  }
  const jumping=p.air>0;
  for(const k of ['turbo','hit','air','wait','dizzy','steady','sticky','pose','trap','hide','suck','boost','bridge','pretend','catchWait','guard','slow'])if(p[k]>0)p[k]=max(0,p[k]-dt*(k==='hit'?3:1));
  if(p.left&&[0,3,4,5,6,7,8,9,10,13].includes(g))continue;
  // Catch a tap in the final two room ticks. Never fire a stored skill
  // on a different order, photo, grab or gate, or after steering reverses.
  if(p.queuedTap){
   const a=p.queuedTap;
   if(p.wait<=1e-6||w.at-a.at>=100||p.out||p.dizzy||p.mx*a.x+p.mz*a.z<-.05||a.key!==bufferKey(w,p)){
    delete p.queuedTap;
    if(p.wait<=1e-6&&w.at-a.at<=100&&!p.dizzy&&!p.out&&p.finishMs==null&&p.mx*a.x+p.mz*a.z>=-.05&&a.key===bufferKey(w,p)){
     const x=p.mx,z=p.mz;p.wait=0;p.mx=a.x;p.mz=a.z;use(w,i,'skill');p.mx=x;p.mz=z
    }
   }
  }
  if(people[i].bot&&trackInput.has(g))p.started=true;
  if(people[i].bot||people[i].left)bot(w,p,i);
  if(p.out)continue;
  if((g===3||g===10)&&jumping&&!p.air)p.landAt=t;
  let f=held(p,w.at)&&!p.dizzy&&!p.trap?1:0;
  let x=p.mx*f,z=p.mz*f,speed=3.85,fr=.7;
  p.tag='';
  // Direct stops and quick reversals in the plaza. Hits still send players sliding.
  if(g<0&&!p.dizzy&&!p.hit){speed=6.75;fr=(x||z) ? .12 : 0}
  if(g===0){
   speed=p.boost?8:4.85;fr=p.hit?.77:.39;
   // A neutral phone heartbeat must not cut a one-tap boost short.
   if(p.autoCart&&p.boost&&hypot(x,z)<.1){x=p.dx;z=p.dz}
   if(p.returnUntil>t){x*=.35;z=1;speed=6.6;fr=.28}
  }
  if(g===3){fr=p.hit?.65:p.air?.24:.48;speed=p.air&&p.cleanLeap?4.76:4.2}
  if(g===4){
   speed=4.6;fr=.4;
   if(w.sides&&captain){
    // Follow the carrier through turns. A stick movement takes over immediately.
    if(p.autoBurst>t||p.boost||N>=4&&t-(p.lastSteal||0)>bellBeat){
     const q=nearest(p,w.b.filter(v=>v.bag&&!v.guard&&!v.left));
     if(q)[x,z]=p.autoBurst>t?target(p,q):guide(p,x,z,q,N>4?.64:N===4?.53:.36)
    }
    const chase=N===2?3.4:4.1+.12*min(8,N-2);
    speed=p.boost?(N===2?7:8):chase
   }else{
    const goal=nearest(p,w.items.filter(a=>a.kind===(p.bag?'bell':'bag')));
    [x,z]=guide(p,x,z,goal,.14);
    if(p.retry)speed=5.35
   }
  }
  if(g===5){
   const bell=w.items[p.table];
   p.tilt=0;p.dizzy=0;p.bag=1;
   if(p.boost&&hypot(x,z)<.1)[x,z]=target(p,bell);
   else [x,z]=guide(p,x,z,bell,p.boost?.65:.32);
   speed=p.boost?7.4:4.55;fr=.31
  }
  if(g===6){
   // A successful sweep lets you chase the scattered stars. Let go
   // for a precise stop or lean into the follow-through.
   const chase=p.struck>0&&t-p.swingAt<.43&&!p.air&&!p.dizzy;
   speed=chase?5.34:4.45;fr=p.air?.77:chase?.26:.39
  }
  if(g===7){
   speed=4.25;fr=p.hit?.64:.35;
   // Let an approximate heading enter the photo. Once in the ring
   // release the assist, leaving the center and photobombs to the player.
   if(len(p,focus)>1.75)[x,z]=guide(p,x,z,focus,.2)
  }
  if(g===8){
   const c=w.claw;
   if(captain&&c.phase==='result'){
    const u=clamp((c.end-(w.at-w.born))/400,0,1),f=u*u*(3-2*u);
    p.x=c.fromX*f;p.z=c.fromZ*f
   }
   if((captain&&c.phase==='result')||c.caught===i){p.vx=p.vz=0;continue}
   if(captain&&c.follow&&hypot(x,z)<.1)[x,z]=followToy(w,p);
   // Give a steering claw just over two units of correction during its
   // descent. An early, well-aimed dash can still outrun that correction.
   speed=captain?(c.phase==='drop'?2.85:5.2):3.65;fr=captain&&c.phase==='drop'?.1:.21;
   if(!captain&&c.phase==='drop'&&len(p,boss)<=c.radius){speed=.52;fr=.08}
   if(!captain&&p.boost){x=p.burstX;z=p.burstZ;speed=7.85-.08*clamp(N-4,0,5);fr=0}
  }
  if(g===9){
   speed=4.65;fr=.26;
   const goal=meteorTarget(w,p);
   if(goal&&len(goal,p)<2.2)[x,z]=guide(p,x,z,goal,.12)
  }
  if(g===10){
   speed=p.air&&chargedLanding(w,p)?5.23:4.45;fr=p.air?.23:.37;
   if(t>1.5&&!p.air&&!(p.safe>t)&&len(focus,p)<.94)dropSocks(w,p)
  }
  if(g===11&&captain)p.tag='BOSS';
  if(g===11&&!captain){x+=(w.mode?1:-1)*.32;z+=.18*sin(t*2+p.x);
   if(len(p,focus)<1.3&&p.x<focus.x){focus.x+=.035*min(1,3/(N-1));focus.z-=.032*Math.sign(p.z-focus.z)}
  }
  if(g===13){driveKart(w,p,x,z,dt);continue}
  if(g===15){
   const prevX=p.x,prevZ=p.z;
   let nextX=clamp(p.x+x*.19,-4.5,4.5),lane=p.team?1.8:-1.8;
   const islands=[-4.4,-1.5,1.5,4.4];
   if(p.bridge&&b.some(q=>q!==p&&q.team===p.team&&q.x>p.x+.9))p.tag='BRIDGE';
   const ally=b.some(q=>q.team===p.team&&q!==p&&q.bridge&&abs(q.x-nextX)<3.06);
   if(!p.bridge&&(islands.some(a=>abs(a-nextX)<.99)||ally))p.x=nextX;
   p.z=clamp(p.z+z*.14,lane-.68,lane+.68);p.score=max(p.score,Math.round((p.x+4.5)*2));
   p.vx=(p.x-prevX)/dt;p.vz=(p.z-prevZ)/dt;
   if(p.x>=3.43&&!p.finished)p.finished=t;
   if(p.finished)p.score=18+Math.ceil((30-p.finished)/3);
   continue
  }
  if(g===21){speed=p.pretend?1.6:2.65;if(p.pretend){x=sin(t+i);z=cos(t+i)}}
  if(g===25){p.tag=(p.dir>0?'↻ ':'↺ ')+(p.dest+1);continue}
  if(g===26){if(p.curse===0)fr=.95;if(p.curse===2){x=-x;z=-z}
   if(!p.air&&!p.hit&&w.items.some(q=>len(p,q)<(p.curse===3?1.12:.74))){p.vx=-8;p.hit=1;p.dizzy=.33}
  }
  if(!shoveMotion(w,p)){
   p.vx=p.vx*fr+x*speed*(1-fr);p.vz=p.vz*fr+z*speed*(1-fr);
   p.x+=p.vx*dt;p.z+=p.vz*dt
  }
  if(g<0&&p.launched&&plazaFall(p))continue;
  if(g===3){
   const r=hypot(p.x,p.z);
   if(r>3.48){p.x*=3.48/r;p.z*=3.48/r}
   const along=p.x*cos(w.sweep)+p.z*sin(w.sweep),across=p.z*cos(w.sweep)-p.x*sin(w.sweep);
   // A clean leap pays once per revolution. The hub is too narrow
   // to jump over a blade, so camping there cannot farm the bonus.
   const sweep=min(4,Math.floor(w.sweep/TAU));
   if(t>2&&along>.45&&abs(across)<.35&&p.air&&canCollect(p)&&p.leap!==sweep&&p.jumpPaid!==p.stamp&&!(p.safe>t)){
    p.leap=sweep;p.jumpPaid=p.stamp;p.score+=p.cleanLeap?3:1;
    feedback(p,w,p.cleanLeap?'Perfect +3':'Leap +1');fx(w,p,'jump')
   }
   if(t>2&&along>.25&&abs(across)<.35&&!p.air&&!(p.safe>t)){
    p.firstLoss??=w.at-w.born;p.safe=t+1.65;p.hit=1;p.dizzy=.26;
    feedback(p,w,'Shield!')
   }
   p.tag=p.flashUntil>t?p.flash:p.safe>t?'Shield':''
  }
  if(g===4&&w.sides&&captain)p.tag=p.boost?'Burst!':'Boss';
  else if(g===4){
   if(!w.sides&&p.bag&&!p.guard&&len(p,w.items[6])<=brawlRadius.monster){
    p.bag=0;p.retry=true;p.wait=0;p.hit=1;p.stolenAt=t;
    feedback(p,w,'Bag stolen!');fx(w,p,'punch')
   }
   for(let j=0;j<3;j++){
    if(!p.bag&&len(p,w.items[2*j+1])<1.06){
     p.room=j;p.bag=1;
     if(!w.sides&&p.retry){
      p.guard=1.68;p.retry=false;feedback(p,w,'Shield!')
     }
     if(w.sides){
      const protection=N===2?1.8:1.1;
      p.guard=max(p.guard||0,p.retry?protection:.3);p.retry=false
     }
    }
    if(p.bag&&len(p,w.items[2*j])<1.24){
     const points=w.sides?1:3;
     p.score+=points;p.bag=0;feedback(p,w,'Delivered +'+points)
    }
   }
   p.tag=p.bag?'Bag':'';
  }
  if(g===5){
   if(p.bag&&len(p,w.items[p.table])<=1.24){
    serveOrder(w,p)
   }
   p.tag=p.boost?'Sprint!':'';
  }
  if(g===7&&p.pose)p.tag='★';
  if([4,5,6,7,9,10].includes(g)&&p.flashUntil>t)p.tag=p.flash;
  if(g===21)for(const a of w.items.slice(-5))if(len(a,p)<.59){p.score++;respawn(w,a)}
  if(g===24&&w.carrier===i)p.tag='💥 '+(4-w.taps);
  if(g===26&&p.x>4.36){p.score+=4;p.x=-4.4;fx(w,p,'dance')}
  if(![0,3,13,15,21,25].includes(g))for(let j=0;j<i;j++){
   const q=b[j];
   if(g===4&&w.sides){
    if(captain||j===w.lead)continue;
    if(p.bag!==q.bag)continue // An incoming porter can pass a returning teammate.
   }
   // Opposing servers can cross a narrow lane without trapping one another.
   if(g===5&&(w.sides&&p.team!==q.team||(p.table<3)!==(q.table<3)))continue;
   if(g===8&&(captain||j===w.lead||j===w.claw.caught))continue;
   if(g<0&&(p.launched||q.launched||q.fall))continue;
   if(q.left||p.left||p.air||q.air||q.out||q.trap||p.safe>t||q.safe>t||p.shoveUntil>t||q.shoveUntil>t)continue;
   // Make each pose take up space in a crowded photo. At twelve seats
   // the whole group can no longer park in the center for every shot.
   const reach=g===7?1.05:.81;
   const d=len(p,q);if(d>reach)continue;
   const [u,v]=d?target(q,p):[1,0],over=(reach-d)*.5;
   p.x+=over*u;p.z+=over*v;q.x-=over*u;q.z-=over*v;
   const speed=(q.vx-p.vx)*u+(q.vz-p.vz)*v;
   if(speed>1.6){q.vx-=speed*u;q.vz-=speed*v;p.vx+=speed*u;p.vz+=speed*v}
   // The earlier seat has already moved, so keep it on the mat after a shove.
   q.x=clamp(q.x,-4.75,4.75);q.z=clamp(q.z,-3.5,3.5)
  }
  p.x=clamp(p.x,-4.75,4.75);p.z=clamp(p.z,-3.5,3.5);
  if(g<0&&!p.launched&&!p.fall&&f&&hypot(x,z)>.1){
   for(let j=0;j<(w.gateCount??0);j++)if(len(p,gate(j))<1.07&&p.gate!==j){p.gate=j;fx(w,p,'jump')}
  }
 }
 // Resolve landing waves and sprints only after every seat has moved.
 // Simultaneous jumpers can never hit each other on the way down.
 if(g===3||g===10)for(const p of b)if(p.landAt===t&&!p.left)landing(w,p);
 if(g===9)rainStep(w);
 if(g===10)bounceVacuum(w,focus);
 if(g===5)sprintContact(w);
 if(g===6)for(const p of b)if(!p.left&&!p.air&&p.swingUntil>=t&&
   b.some(q=>q!==p&&!q.left&&!q.out&&!(q.brace>t)&&len(q,p)<=brawlRadius.hammer)){
  const start=p.swingAt;
  swingHammer(w,p);p.swingAt=start;p.wait-=t-start
 }
 if(g===4&&w.sides)bellTag(w);
 if(g===8)advanceClaw(w,people);
 if(g===13)raceTraffic(w,oldRace);
 if(g===0)carts(w);
 if(g===6||g===10){
  const eligible=b.filter(p=>canCollect(p)&&!p.dizzy&&(g!==6||!p.air));
  for(const a of w.items){
   if(g===6)a.kind='star';
   if(a.kind!=='sock'&&a.kind!=='star'||a.readyAt>t||a.expires<=t)continue;
   const p=nearest(a,eligible);
   if(!p||len(a,p)>pickupReach(w,p,.71))continue;
   p.lastPickup=t;p.score++;
   // Only mark the first rival on each spill, even if two socks land on
   // the same tick. Older spills must not mask a second vacuum hit.
   let stole=false;
   if(g===10&&a.dropped&&b[a.owner]&&b[a.owner]!==p){
    const owner=b[a.owner];
    if(owner.spilledAt===a.spillAt&&owner.snaggedAt==null){
     owner.snaggedAt=t;stole=true;
     p.snagAt=t;p.snagFrom=a.owner
    }
   }
   feedback(p,w,stole?'Snag +1':'+1');p.tag=p.flash;
   if(a.expires)a.expires=t;
   else freeSpot(w,a)
  }
  if(g===10)w.items=w.items.filter(a=>!(a.expires<=t))
 }
 // Resolve crowded pickups by distance after everyone moves, independent of seat order.
 const collectors=g===3&&b.filter(canCollect);
 if(g===3)for(const star of w.items){
  if(star.readyAt>t)continue;
  const p=nearest(star,collectors);
  if(p&&len(p,star)<pickupReach(w,p,.68)){
   p.score+=3;p.lastStar=t;feedback(p,w,'+3');p.tag=p.flash;
   // Leave at least one star visible even when the group grabs an entire wave.
   star.readyAt=t+(w.items.some(a=>a!==star&&!(a.readyAt>t))?.4:0);
   placeStar(w,star,Math.floor(angle(p)*12)+5)
  }
 }
 // Separate overlapping rivals gently, without adding speed or blocking the track.
 if(g===3||g===13){
  for(let i=0;i<N;i++)for(let j=0;j<i;j++){
   const p=b[i],q=b[j],d=len(p,q);
   if(d>.76||p.air||q.air||p.left||q.left)continue;
   if(g===13&&(!p.started||!q.started||p.finishMs!=null||q.finishMs!=null))continue;
   const [x,z]=d>.005?target(q,p):[cos(i+j),sin(i+j)],gap=(.76-d)*.21;
   for(const [a,k] of [[p,gap],[q,-gap]]){
    a.x=clamp(a.x+x*k,-4.65,4.65);a.z=clamp(a.z+z*k,-3.47,3.47);
    const r=hypot(a.x,a.z);if(g===3&&r>3.48){a.x*=3.48/r;a.z*=3.48/r}
   }
  }
 }
 if(g===7&&t>=w.flash){
  const closest=Math.min(...b.filter(canCollect).map(p=>len(p,focus)));
  const winners=[],gains=[];b.forEach((p,i)=>{
   const distance=len(p,focus),inside=canCollect(p)&&distance<=1.75,center=distance===closest;
   const gain=inside?4+Number(!!p.pose)+Number(center):0;
   gains.push(gain);
   if(inside){p.score+=gain;winners.push(i);if(center&&p.pose&&w.at-p.stamp<=400)rally(w,p,1.4)}
   feedback(p,w,gain?(center?'Center +':'Photo +')+gain:'Missed!')
  });
  // Preserve the actual center winner before the camera moves.
  const center=winners.find(i=>len(b[i],focus)===closest)??-1;
  w.photo={at:w.at,winners,gains,center,x:focus.x,z:focus.z,shot:w.shot+1,places:b.map(p=>[p.x,p.z,!!p.pose])};
  // Save just one public print. Each pose and each extra friend in
  // frame makes the souvenir better. This never changes game scores.
  const stars=winners.length+winners.filter(i=>b[i].pose).length;
  if(stars>(w.highlight?.stars||0))w.highlight={...w.photo,stars};
  if(w.shot==null)w.flash+=4;
  else if(++w.shot<photos.length)framePhoto(w);
  else w.flash=photos.at(-1)[0]+4
 }
 if(g===11){
  focus.x=clamp(focus.x,-4,4);focus.z=clamp(focus.z,-2.7,2.7);
  if(focus.x>=3.6){for(let p of b)if(p!==boss)p.score+=5;focus.x=-3.2;focus.z=0}
  if(Math.round(t*20)%20===0)boss.score++
 }
 if(g===24&&t>=w.burst&&(w.pops||0)<5){
  const h=b[w.carrier];h.score-=5;h.firstLoss??=w.at-w.born;
  fx(w,h,'fart');w.pops=(w.pops||0)+1;w.taps=0;
  if(w.pops<5){w.carrier=(w.carrier+1)%N;w.burst=6*(w.pops+1)}
 }
 if(g===25){
  const p=b[w.carrier],next=(w.carrier+p.dir+N)%N,q=b[next],u=clamp((t-w.next+1.2)/1.2,0,1);
  focus.x=p.x+(q.x-p.x)*u;focus.z=p.z+(q.z-p.z)*u;
  if(t>=w.next){w.carrier=next;w.next=t+2;for(const a of b)if(a.dest===next){a.score+=4;a.dest=(a.dest+1+Math.floor(rand(w.seed+t)*max(1,N-2)))%N;if(a.dest===b.indexOf(a))a.dest=(a.dest+1)%N}}
 }

 if(g===7)w.notice=w.shot===photos.length?'That’s a wrap!':'Flash in '+Math.ceil(w.flash-t);
 if(g===24&&w.burst!=null){w.notice='Hot package · P'+(w.carrier+1);w.fuse=Math.ceil(w.burst-t)}
 if(g===11)w.notice=(len(boss,focus)<1.38?'Blocked':w.mode?'Belts →':'Belts ← '+(w.reverseUntil-t).toFixed(1)+'s');
 if(g===15)for(let j=0;j<2;j++){let team=b.filter(p=>p.team===j);for(let p of team)p.teamScore=team.reduce((v,a)=>v+a.score,0)/team.length}
}
function tick(s,now){
 let w=s.world;if(!w)return;
 // A room that polls late still owes every sweep and fuse, including the last one.
 if(now-w.at>2000&&!w.play&&w.g!==3&&w.g!==7&&w.g!==8&&w.g!==9&&w.g!==10&&w.g!==13&&w.g!==24)w.at=now-2000;
 while(w.at+50<=now&&!w.play?.finished&&w.claw?.phase!=='done')step(w,s.people);
}
// Only public, directional actions latch the vector at contact. Secret
// decisions, button lanes, paint, racing pedals and putt keep their protocol.
const directional=g=>[0,3,4,5,6,7,8,10,13,30,31,32,33,34,35,36,39,40,42,52,54,55,56,57,58,60].includes(g);
Object.assign(C,{directional,canBuffer,arenaFx:fx,shove,shoveMotion,impact,landingRadius,chargedLanding,vacuumWarning,meteorHint,meteorTarget,meteorBanner,catchRange,chompRange,rockRange,brawlRadius,bellReach,bellCharge,monsterAt,clawTiming,clawTarget,bellShape,bellTint,cupMate,live,world,buttons,drive,tick,gate,player,pizzaAngle,leapCue,bellNumber,cupRoute,corners,raceGates,tracks,kartRace,onRoad,boostZone,curses,plazaDelays,use});
})();
