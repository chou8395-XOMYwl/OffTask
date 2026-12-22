/* Pure Strike Swing Lab. Deterministic arcade model, not a biomechanical simulator. */
(function(root,factory){const E=factory();if(typeof module==='object')module.exports=E;else root.GolfSwing=E;})(typeof window==='object'?window:globalThis,()=>{
const dt=1/240,rad=Math.PI/180,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const clubs={driver:{name:'Driver',cap:175,k:1100,d:42,loft:15,scale:.087,launchMax:100,smash:1.5},iron:{name:'7 iron',cap:150,k:1300,d:46,loft:28,scale:.055,launchMax:57.18,smash:1.33,maxDistance:250},wedge:{name:'Wedge',cap:125,k:1600,d:52,loft:48,scale:.032,launchMax:39.55,smash:1.1,maxDistance:150},putter:{name:'Putter',cap:42,k:2400,d:95,loft:0,scale:.0054,launchMax:100,smash:1}};
const R=62,L=53,W=12,B={x:5,y:R+L+W},ballRadius=4;
function pose(a,r,p){const grip={x:-r*Math.sin(a),y:r*Math.cos(a)},heel={x:grip.x-L*Math.sin(p),y:grip.y+L*Math.cos(p)};
// Forearm rotation keeps the face radial to the body; wrist hinge controls shaft lag.
const face=Math.atan2(-heel.x,heel.y),n={x:Math.cos(face),y:Math.sin(face)},t={x:-n.y,y:n.x};
return{grip,heel,x:heel.x+W*t.x,y:heel.y+W*t.y,face,n,t,a,r,p};}
function gap(p){const dx=B.x-p.x,dy=B.y-p.y,u=dx*p.t.x+dy*p.t.y,v=dx*p.n.x+dy*p.n.y;return{u,v,d:Math.hypot(v,Math.max(0,Math.abs(u)-W))-ballRadius};}
function swept(old,next){const steps=Math.max(16,Math.ceil((Math.abs(next.a-old.a)*(104+L+W)+Math.abs(next.p-old.p)*(L+W)+Math.abs(next.r-old.r))/2));let prior=gap(old);for(let i=1;i<=steps;i++){let q=i/steps,p=interpolate(old,next,q),g=gap(p);if(prior.d>0&&g.d<=0&&g.v>=-.2){let lo=(i-1)/steps,hi=q;for(let j=0;j<16;j++){let mid=(lo+hi)/2;if(gap(interpolate(old,next,mid)).d>0)lo=mid;else hi=mid;}p=interpolate(old,next,hi);return{pose:p,...gap(p),fraction:hi};}prior=g;}return null;}
function interpolate(a,b,u){return pose(mix(a.a,b.a,u),mix(a.r,b.r,u),mix(a.p,b.p,u));}
// Deliberate arcade strike response. Offset changes energy and adds gear effect;
// face-to-path delivery remains a separate contribution, never a random miss.
function strikeResponse(id,offset,peak,speed,face,path){
 const c=clubs[id],power=clamp(peak/(c.cap*rad),0,1),tolerance=id==='putter'?6.8:7-1.5*power*power;
 const error=Math.max(0,Math.abs(offset)-1),quality=Math.exp(-.8*Math.pow(error/tolerance,2));
 // Calibrated arcade mph: swipe-driven head motion determines clean launch potential.
 // Iron/wedge ceilings include bounce and rollout, without clamping ball position.
 const efficiency=.18+.82*quality,potential=c.launchMax*(1-Math.exp(-Math.max(0,speed)*c.scale/c.launchMax)),velocity=potential*efficiency;
 const clubheadMph=potential*(3600/1760)/c.smash,ballMph=velocity*(3600/1760),smashFactor=c.smash*efficiency;
 const severity=Math.pow(clamp((Math.abs(offset)-2)/(W-2),0,1),1.1),side=Math.sign(offset);
 const gearCurve=-side*severity*({driver:.36,iron:.30,wedge:.18,putter:0}[id])||0;
 const startBias=side*severity*({driver:0,iron:0,wedge:0,putter:1.2}[id])*rad;
 return{quality,efficiency,velocity,clubheadMph,ballMph,smashFactor,gearCurve,startBias,deliveryCurve:face-path,curve:face-path+gearCurve};
}
// A selected shot shape changes curvature, never contact quality or launch energy.
function shapeName(percent=0){const p=clamp(Math.round(Number(percent)||0),-100,100);return p===0?'Straight':(p<0?'Draw ':'Fade ')+Math.abs(p)+'%';}
function shapeStrike(hit,id,percent=0){if(!hit)return hit;const p=id==='putter'?0:clamp(Math.round(Number(percent)||0),-100,100),n=Math.abs(p),curve=Math.sign(p)*(n<=50?n*.0046:.23+(n-50)*.0054);return{...hit,curve:clamp((hit.curve||0)+curve,-.6,.6),deliveryCurve:(hit.deliveryCurve||0)+curve,selectedShape:p,shapeLabel:shapeName(p)};}
class Swing{
 constructor(id='driver'){this.id=id;this.c=clubs[id];this.a=0;this.r=R;this.p=0;this.omega=0;this.t=0;this.peak=0;this.low=0;this.lag=0;this.phase='back';this.current=pose(0,R,0);this.hit=null;this.done=false;this.trace=[];}
 cancel(reason='Lifted before the strike'){if(!this.hit){this.done=true;this.reason=reason;}}
 step(input){if(this.done)return;this.t+=dt;let a=input.a,r=input.r;if(!Number.isFinite(a)||!Number.isFinite(r)){this.cancel('Invalid input');return;}
 a=clamp(a,-2,this.c.cap*rad);
 if(this.phase==='back'){this.peak=Math.max(this.peak,a);if(this.peak>8*rad&&a<this.peak-4*rad){this.phase='through';this.low=a;}else a=this.peak;}
 else{if(a>this.low+12*rad){this.cancel('One backswing, one sweep through');return;}this.low=Math.min(this.low,a);a=this.low;}
 const old=this.current;this.a=a;this.r=clamp(r,25,104);
 this.omega+= (this.c.k*(a-this.p)-this.c.d*this.omega)*dt;this.omega=clamp(this.omega,-30,30);this.p+=this.omega*dt;
 this.current=pose(a,this.r,this.p);this.lag=Math.max(this.lag,Math.abs(this.p-a));this.trace.push({...this.current,t:this.t});
 const vx=(this.current.x-old.x)/dt,vy=(this.current.y-old.y)/dt;this.headSpeed=Math.max(0,vx*this.current.n.x+vy*this.current.n.y);
 if(!this.hit&&this.phase==='through'&&vx>15){let hit=swept(old,this.current);if(hit){const speed=Math.max(0,vx*hit.pose.n.x+vy*hit.pose.n.y),path=Math.atan2(vy,vx),face=hit.pose.face;
 const strike=strikeResponse(this.id,hit.u,this.peak,speed,face,path);
 this.hit={...hit,t:this.t,speed,...strike,path,face,peak:this.peak,lag:this.lag};}}

 if(this.a<-1.3||this.t>6){this.done=true;if(!this.hit)this.reason='Miss — sweep the face through the ball';}return this.hit;
 }
}
function at(data,t){let i=0;while(i<data.length-2&&data[i+1].t<t)i++;const a=data[i],b=data[Math.min(i+1,data.length-1)],u=clamp((t-a.t)/Math.max(.00001,b.t-a.t),0,1);return{a:mix(a.a,b.a,u),r:mix(a.r,b.r,u)};}
function replay(data,id='driver'){const s=new Swing(id);for(let t=dt;t<=data.at(-1).t+dt/2;t+=dt)s.step(at(data,t));return s;}
function demo(deg=110,shape=0,id='driver',hz=120,tempo=.48,offset=0){let data=[],end=.65+tempo;for(let i=0;i<=Math.ceil(end*hz);i++){let t=Math.min(end,i/hz),u=clamp((t-.65)/tempo,0,1),a=t<.65?deg*rad*(1-Math.cos(Math.PI*t/.65))/2:deg*rad-(deg*rad+1.5)*Math.pow(u,1.4);let r=R+offset+shape*10*Math.sin(Math.PI*clamp((a+.4)/1.5,0,1));data.push({t,a,r});}return data;}
// A narrow award window rewards precision without turning ordinary contact into a dead ball.
function driveTolerance(speed){return 4.2-3.25*Math.pow(clamp(speed/2200,0,1),1.3);}
function driveStrike(hit){
 const tolerance=driveTolerance(hit.speed),offset=Math.abs(hit.u);
 const awardQuality=Math.exp(-.8*Math.pow(offset/tolerance,2));
 const powerWidth=7.8-1.5*clamp(hit.speed/2200,0,1);
 const quality=Math.exp(-.8*Math.pow(offset/powerWidth,2));
 const efficiency=.43+.57*quality,ratio=efficiency/hit.efficiency;
 const rating=offset<=tolerance*.08?'Flushed':awardQuality>=.97?'Pure':efficiency>=.85?'Clean':efficiency>=.65?'Off-center':'Mishit';
 return{...hit,strikeMode:'drive',quality,efficiency,tolerance,contactTolerance:powerWidth,velocity:hit.velocity*ratio,ballMph:hit.ballMph*ratio,smashFactor:clubs.driver.smash*efficiency,rating};
}
// Target games reward touch without making small face errors lose most of the carry.
function challengeStrike(hit){const efficiency=.55+.45*hit.efficiency,ratio=efficiency/hit.efficiency;return{...hit,efficiency,velocity:hit.velocity*ratio,ballMph:hit.ballMph*ratio,smashFactor:hit.smashFactor*ratio};}
function flight(hit,id,options={}){let c=clubs[id],angle=.8*hit.face+.2*hit.path+(hit.startBias||0)+(options.aim||0)*rad,v=hit.velocity,loft=(options.loft??(options.course?.mode==='drive'?18:c.loft))*rad;const lie=options.course?.lie;if(lie==='rough')v*=.86;if(lie==='sand')v*=.76;return{id,options,x:0,y:0,z:id==='putter'?0:.05,vx:v*Math.cos(loft)*Math.cos(angle),vy:v*Math.cos(loft)*Math.sin(angle),vz:id==='putter'?0:v*Math.sin(loft),curve:clamp(hit.curve,-.6,.6),t:0,carry:null,ended:false,holed:false,lipOut:false,points:[{x:0,y:0,z:0}]};}
function cupContact(f,old){const c=f.options?.course;if(!c?.cup||f.z>.08||old.z>.15||f.t-(f.lastCup||-10)<.3)return;const dx=f.x-old.x,dy=f.y-old.y,length=dx*dx+dy*dy,u=clamp(((c.target-old.x)*dx-old.y*dy)/(length||1),0,1),x=old.x+dx*u,y=old.y+dy*u,d=Math.hypot(x-c.target,y),speed=Math.hypot(f.vx,f.vy);const motion=f.options.controls==='motion',capture=motion?.085:.10,captureSpeed=motion?1.62:1.8;if(d<capture&&speed<captureSpeed){f.x=c.target;f.y=0;f.z=-.07;f.vx=f.vy=f.vz=0;f.holed=true;f.ended=true;return;}if(d<.17){const cross=Math.abs((c.target-x)*f.vy+y*f.vx)/(speed||1);if(cross<(motion?.08075:.095)&&speed<captureSpeed)return;f.lastCup=f.t;f.lipOut=true;let nx=(x-c.target)/(d||1),ny=y/(d||1);if(d<.03){f.vx*=.85;f.vy*=.85;return;}const inward=f.vx*nx+f.vy*ny;f.vx=(f.vx-1.2*Math.min(0,inward)*nx)*.72;f.vy=(f.vy-1.2*Math.min(0,inward)*ny)*.72;f.x=c.target+nx*.18;f.y=ny*.18;}}
function stepFlight(f){if(f.ended)return;const old={x:f.x,y:f.y,z:f.z},course=f.options?.course;f.t+=dt;const rolling=f.id==='putter'||f.z===0&&f.vz===0;if(rolling){let friction=f.id==='putter'?1.1:4;if(course){const terrain=globalThis.GolfModes.surface(course,f.x,f.y);if(f.id!=='putter')friction=terrain==='sand'?18:terrain==='rough'?9:(course.mode==='approach'?7:course.mode==='drive'?5:f.options.loft>=55?7:4);else f.vy+=(course.slope||0)*dt;}const v=Math.hypot(f.vx,f.vy),n=Math.max(0,v-friction*dt);f.vx*=n/(v||1);f.vy*=n/(v||1);f.z=0;f.vz=0;if(n<.03)f.ended=true;}else{const drag=.0016*Math.hypot(f.vx,f.vy,f.vz);f.vy+=(f.curve*4*Math.exp(-f.t*.18)-drag*f.vy)*dt;f.vx-=drag*f.vx*dt;f.vz+=(-10.7-drag*f.vz)*dt;}
 f.x+=f.vx*dt;f.y+=f.vy*dt;f.z+=f.vz*dt;
 if(f.z<0){if(f.carry===null)f.carry=f.x;f.z=0;let bounce=.23,retention=.72;if(course){const terrain=globalThis.GolfModes.surface(course,f.x,f.y);if(terrain==='sand'){bounce=course.mode==='wedge'?.12:.07;retention=course.mode==='wedge'?.5:.25;}else if(terrain==='rough'){bounce=.12;retention=.48;}else if(course.mode==='approach'){bounce=.09;retention=.55;}else if(course.mode==='drive'){bounce=.20;retention=.67;}else if(f.options.loft>=55){bounce=.18;retention=.52;}}f.vz*=-bounce;f.vx*=retention;f.vy*=retention;if(f.vz<1)f.vz=0;}
 cupContact(f,old);if(f.t>25)f.ended=true;if(Math.round(f.t/dt)%8===0)f.points.push({x:f.x,y:f.y,z:f.z});}
return{shapeName,shapeStrike,difficulty:typeof module==='object'?require('./golf-difficulty.js'):globalThis.GolfDifficulty,Swing,challengeStrike,driveTolerance,driveStrike,cupContact,strikeResponse,clubs,R,L,W,B,ballRadius,dt,rad,clamp,mix,pose,gap,swept,at,replay,demo,flight,stepFlight};});
