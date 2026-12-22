(function(root){
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const configs={skee:{gravity:10,z:.6,range:[5,15],vz:6},cups:{gravity:10,z:.95,range:[4,14],vz:6.5},net:{gravity:10,z:.65,range:[5,15],vz:-1},disc:{gravity:8,z:1.1,range:[5,15],vz:4.8}};
function targets(id){const rows=id==='skee'?[[0,7,2,.95],[0,9,4,.8],[0,11,6,.68],[-1.8,13,9,.55],[1.8,13,9,.55]]:id==='cups'?[[0,6,2,.78],[-.85,8,4,.78],[.85,8,4,.78],[-1.7,10,5,.78],[0,10,5,.78],[1.7,10,5,.78],[-2.55,12,6,.78],[-.85,12,6,.78],[.85,12,6,.78],[2.55,12,6,.78]]:id==='net'?[[-1.8,9,3,1.15],[2.2,11,6,.9],[0,14,9,.72]]:[[-2.6,7.5,3,.8],[2.6,10,6,.72],[0,13,9,.85]];return rows.map((a,i)=>({x:a[0],y:a[1],pts:a[2],r:a[3],z:configs[id].z,i}));}
const project=(x,y,z=0)=>{const s=400/(Math.max(0,y)+8);return {x:210+x*s,y:100+3600/(Math.max(0,y)+8)-z*s*1.2,s};};
const flightTime=(z,vz,target,g)=>(vz+Math.sqrt(vz*vz+2*g*(z-target)))/g;
function heldPosition(p){return {x:clamp((p.x-210)/50,-4,4),y:0,z:clamp((550-p.y)/60,.05,7.5)};}
function rampHeight(y){const u=clamp((y-2)/2,0,1);return .16+.7*u*u;}
function gesture(id,points){
 if(points.length<2)return null;let end=points.length-1;
 while(end>1&&Math.hypot(points[end].x-points[end-1].x,points[end].y-points[end-1].y)<2)end--;
 const last=points[end],recent=points.slice(0,end+1).filter(p=>last.t-p.t<=240);if(recent.length<2)return null;
 const a=recent[0],b=points.at(-1),up=a.y-last.y,dx=last.x-a.x,dt=Math.max(16,last.t-a.t);if(up<20||up/dt<.12)return null;
 const c=configs[id],power=clamp((up*.8+Math.min(up/dt,1.4)*24-45)/125,0,1),rawDepth=c.range[0]+power*(c.range[1]-c.range[0]);const nearest=targets(id).reduce((a,h)=>Math.abs(h.y-rawDepth)<Math.abs(a.y-rawDepth)?h:a);const depth=Math.abs(nearest.y-rawDepth)<(id==='net'&&nearest.pts===3?1.1:.7)?nearest.y:rawDepth;
 let bend=0,n=0;for(const p of recent){const u=(a.y-p.y)/up;if(u>.1&&u<.9){bend+=p.x-a.x-dx*u;n++;}}
 const spin=clamp((n?bend/n:0)/35,-1,1),origin=heldPosition(b),slope=clamp(dx/up,-1.4,1.4),heading=origin.x/8+slope*.62;
 let z=origin.z,vz=Math.max(c.vz,Math.sqrt(Math.max(0,2*c.gravity*(c.z+(id==='disc'?.45:0)-z)))+.5),t=flightTime(z,vz,c.z+(id==='disc'?.45:0),c.gravity),vy=depth/t;
 if(id==='net'){vz=z>.85?-1:Math.sqrt(20*Math.max(0,.85-z))+.5;t=flightTime(z,vz,.65,10);vy=3/t;}
 if(id==='skee'){z=.16;vz=0;const d=depth-4;vy=Math.sqrt(10*d*d/(2*(.86-.6+.7*d)));}
 return {id:0,rolling:id==='skee',p:{x:origin.x,y:0,z},v:{x:heading*vy,y:vy,z:vz},heading,spin,depth,age:0,bounced:false,done:false,trail:[]};
}
// Sweep the ball center through the target's open scoring pocket, from floor to rim.
// This catches rolls and rising rebounds without counting a flyover above the opening.
function pocketEntry(a,b,h){
 const dx=b.x-a.x,dy=b.y-a.y,ox=a.x-h.x,oy=a.y-h.y,r=h.r-.15,A=dx*dx+dy*dy,B=2*(ox*dx+oy*dy),C=ox*ox+oy*oy-r*r;
 let lo=0,hi=1;if(A<1e-12){if(C>0)return false;}else {const disc=B*B-4*A*C;if(disc<0)return false;const root=Math.sqrt(disc);lo=Math.max(lo,(-B-root)/(2*A));hi=Math.min(hi,(-B+root)/(2*A));}
 const dz=b.z-a.z,bottom=.08,top=h.z+.12;
 if(Math.abs(dz)<1e-12){if(a.z<bottom||a.z>top)return false;}else {const u=(bottom-a.z)/dz,v=(top-a.z)/dz;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));}
 return lo<=hi;
}
class Round{
 constructor(id){if(!configs[id])throw Error('Unknown mode');this.id=id;this.shots=0;this.budget=11;this.score=0;this.makes=0;this.clock=0;this.flights=[];this.landed=[];this.cleared=new Set();this.events=[];this.finished=false;this.lastX=0;this.lastDistance=null;this.racks=0;}
 targets(){return targets(this.id).filter(h=>!this.cleared.has(h.i));}
 net(){return {x:0,y:3,z:.65,r:3.8};}
 throw(points){if(this.finished||this.shots>=this.budget)return false;if(points.length)this.lastX=heldPosition(points.at(-1)).x;const f=gesture(this.id,points);if(!f)return false;this.shots++;f.id=this.shots;this.lastX=f.p.x;this.flights.push(f);this.events.push({type:'throw'});return true;}
 resolve(f,h,reason){if(f.done)return;f.done=true;if(!this.lastDistance||f.id>=this.lastDistance.id)this.lastDistance={id:f.id,meters:h?h.y:f.p.y,landed:h?h.y:f.firstLanding};if(h){this.score+=h.pts;this.makes++;if(this.id==='cups')this.cleared.add(h.i);if(this.id==='disc')this.landed.push({target:h.i,from:{...f.p},at:this.clock,stack:this.landed.filter(d=>d.target===h.i).length});this.events.push({type:'score',points:h.pts,text:'+'+h.pts+(this.id==='net'?' NET BANK':this.id==='disc'?' CHAINS!':this.id==='skee'?' RING!':' CUP!')});}else this.events.push({type:'miss',text:reason||f.feedback||'MISSED'});}
 step(dt){if(this.finished)return;this.clock+=dt;const c=configs[this.id];for(const f of this.flights){let remaining=dt;while(remaining>0&&!f.done){const step=Math.min(.008,remaining);remaining-=step;if(f.retiring){f.retiring-=step;f.p.x+=f.v.x*step;f.p.y+=f.v.y*step;if(f.retiring<=0)this.resolve(f,null);continue;}const prev={...f.p};f.age+=step;f.v.z-=c.gravity*step;f.v.x+=f.spin*(this.id==='disc'?3.2:1.2)*step;for(const k of ['x','y','z'])f.p[k]+=f.v[k]*step;const p=f.p;
  if(this.id==='skee'&&f.rolling){p.z=rampHeight(p.y);f.v.z=0;if(p.y>=4){f.rolling=false;p.z=.86;f.v.z=f.v.y*.7;this.events.push({type:'bounce',text:'RAMP LAUNCH'});}}
 if(this.id==='skee'&&Math.abs(p.x)>3.05){p.x=Math.sign(p.x)*3.05;f.v.x=-f.v.x*.72;this.events.push({type:'bounce',text:'WALL BANK'});}
 // Open pockets accept ground rolls and either direction of a bounce.
 if((this.id==='skee'&&!f.rolling||this.id==='net'&&f.bounced&&!f.missedNet)){
  const hit=this.targets().find(h=>pocketEntry(prev,p,h));if(hit)this.resolve(f,hit);
 }
 if(f.done)break;
 // A disc entering the hanging chains is caught above the basket, like disc golf.
 if(this.id==='disc'&&f.v.z<0)for(const h of this.targets()){if(p.z>h.z+.18&&p.z<h.z+.9&&Math.hypot(p.x-h.x,p.y-h.y)<h.r*.85){this.resolve(f,h);break;}}
 if(f.done)break;
 // Sphere/disc against the circular metal rim. Small substeps prevent tunneling.
 if(!f.rolling&&(this.id!=='net'||f.bounced&&!f.missedNet))for(const h of this.targets()){const dx=p.x-h.x,dy=p.y-h.y,d=Math.hypot(dx,dy);if(d<.001)continue;const radial=d-h.r,dz=p.z-h.z,dist=Math.hypot(radial,dz),contact=.18,rebound=this.id==='cups'?1.5:1.68;if(dist<contact){const nx=dx/d*radial/(dist||1),ny=dy/d*radial/(dist||1),nz=dz/(dist||1),vn=f.v.x*nx+f.v.y*ny+f.v.z*nz;if(vn<0){f.v.x-=rebound*vn*nx;f.v.y-=rebound*vn*ny;f.v.z-=rebound*vn*nz;p.x+=nx*(contact-dist+.002);p.y+=ny*(contact-dist+.002);p.z+=nz*(contact-dist+.002);this.events.push({type:'bounce',text:'RIM BOUNCE'});}}}
 if(this.id==='net'&&!f.bounced&&prev.z>=.65&&p.z<.65){const u=(prev.z-.65)/(prev.z-p.z),hit={x:prev.x+(p.x-prev.x)*u,y:prev.y+(p.y-prev.y)*u},net=this.net();if(Math.hypot(hit.x-net.x,hit.y-net.y)<net.r){f.bounced=true;p.x=hit.x;p.y=hit.y;p.z=.66;f.v.z=5.5;const t=flightTime(p.z,f.v.z,c.z,c.gravity);f.v.y=(f.depth-p.y)/t;f.v.x=f.heading*f.v.y;this.events.push({type:'bounce',text:'NET BOUNCE'});}else {f.bounced=true;f.missedNet=true;f.feedback='MISSED THE NET';}}
 if(this.id==='disc'&&prev.y<6&&p.y>=6){const u=(6-prev.y)/(p.y-prev.y),x=prev.x+(p.x-prev.x)*u,z=prev.z+(p.z-prev.z)*u;if(Math.abs(x-3.7)<.35&&z<3){p.y=5.98;f.v.y=-Math.abs(f.v.y)*.35;f.v.x+=1;f.feedback='TREE HIT';this.events.push({type:'bounce',text:'TREE HIT'});}}
 if(!f.done&&f.v.z<0&&prev.z>=c.z&&p.z<c.z&&(this.id!=='net'||f.bounced&&!f.missedNet)){const u=(prev.z-c.z)/(prev.z-p.z),x=prev.x+(p.x-prev.x)*u,y=prev.y+(p.y-prev.y)*u;const hit=this.targets().find(h=>Math.hypot(x-h.x,y-h.y)<h.r-.15);if(hit)this.resolve(f,hit);else {const nearest=this.targets().reduce((a,h)=>!a||Math.hypot(x-h.x,y-h.y)<Math.hypot(x-a.x,y-a.y)?h:a,null);if(nearest)f.feedback=Math.abs(y-nearest.y)>.65?(y<nearest.y?'SHORT · FLICK LONGER':'LONG · FLICK SHORTER'):(x<nearest.x?'LEFT OF TARGET':'RIGHT OF TARGET');}}
 if(!f.done&&this.id==='cups'&&!f.onTable&&prev.z>=.3&&p.z<.3&&f.v.z<0&&p.y>=2&&p.y<=14&&Math.abs(p.x)<4.3){p.z=.301;f.v.z=-f.v.z*.8;f.v.x*=.92;f.v.y*=.92;f.spin*=.8;f.tableBounces=(f.tableBounces||0)+1;this.events.push({type:'bounce',text:'TABLE BOUNCE'});if(f.tableBounces>3||f.v.z<1){f.v.z=0;f.onTable=true;}}
 if(!f.done&&!f.rolling){
  const surface=this.id==='cups'&&p.y>=2&&p.y<=14&&Math.abs(p.x)<4.3?.3:this.id==='skee'&&p.y>=4&&Math.abs(p.x)<3.2?.16:.15;
  if(p.z<=surface&&f.v.z<0){if(f.firstLanding===undefined){f.firstLanding=p.y;if(!this.lastDistance||f.id>=this.lastDistance.id)this.lastDistance={id:f.id,meters:p.y,landed:p.y};}p.z=surface;const impact=f.v.z<-.8;f.v.z=impact?-f.v.z*(this.id==='disc'?.18:.42):0;if(f.v.z<.75)f.v.z=0;if(impact){f.v.x*=.83;f.v.y*=.83;}f.floorTime=(f.floorTime||0)+step;}
  if(p.z<=surface+.01&&Math.abs(f.v.z)<.8){f.v.z=0;p.z=surface;f.v.x*=Math.exp(-1.6*step);f.v.y*=Math.exp(-1.6*step);f.floorTime=(f.floorTime||0)+step;if(f.floorTime>1.6&&Math.hypot(f.v.x,f.v.y)<.7)f.retiring=.65;}
 }
 if(!f.done&&(p.y>22||p.y< -2||Math.abs(p.x)>12||f.age>12))f.retiring=f.retiring||.65;

 }f.trail.push({...f.p});if(f.trail.length>12)f.trail.shift();}
 this.flights=this.flights.filter(f=>!f.done);if(this.id==='cups'&&this.cleared.size===targets(this.id).length&&!this.flights.length ){this.cleared.clear();this.racks++;const bonus=Math.max(0,11-this.racks);this.budget+=bonus;this.events.push({type:'rack',text:'RACK CLEARED · +'+bonus+' BALLS'});}
 if(this.shots===this.budget&&!this.flights.length&&this.landed.every(d=>this.clock-d.at>=.65)){this.finished=true;this.events.push({type:'end'});}}
}
const api={Round,gesture,targets,configs,project,heldPosition,rampHeight,pocketEntry};if(typeof module!=='undefined')module.exports=api;else root.PrecisionEngine=api;
})(typeof window!=='undefined'?window:this);
