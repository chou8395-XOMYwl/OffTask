(function(root){
'use strict';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const rimTime=(7.2+Math.sqrt(7.2**2-20*(2.75-.62)))/10;
function heldPosition(p){return {x:(p.x-210)/80,y:0,z:1.7+(310-p.y)/152};}
function flightTime(f){return (f.vz+Math.sqrt(f.vz*f.vz+20*((f.originZ??.62)-2.75)))/10;}
function fromGesture(points,range=[4.7,11]){
 if(points.length<2)return null;
 let end=points.length-1;
 while(end>1&&Math.hypot(points[end].x-points[end-1].x,points[end].y-points[end-1].y)<2)end--;
 const last=points[end];
 // Use the last 240ms: holding the ball before flicking never weakens a shot.
 const recent=points.slice(0,end+1).filter(p=>last.t-p.t<=240);
 if(recent.length<2)return null;
 const first=recent[0],dt=Math.max(16,last.t-first.t),dx=last.x-first.x,up=first.y-last.y;
 if(up<20||up/dt<.12)return null;
 // Short quick flicks stay near; longer, faster flicks reach the back.
 const effort=up*.8+Math.min(up/dt,1.4)*24;
 const power=clamp((effort-45)/125,0,1);
 const release=heldPosition(points[points.length-1]);
 const originX=release.x,originZ=release.z;
 const vz=Math.max(7.2,Math.sqrt(Math.max(0,20*(2.75-originZ)))+.3);
 const travelTime=flightTime({vz,originZ});
 let bend=0,weight=0;
 for(const p of recent){const u=(first.y-p.y)/up;if(u>.1&&u<.9){bend+=p.x-(first.x+dx*u);weight++;}}
 const spin=clamp((weight?bend/weight:0)/35,-1,1);
 const vy=(range[0]+power*(range[1]-range[0]))/travelTime;
 // Match the screen-space flick lane as perspective scale decreases with depth.
 // Without this outward velocity, every off-center shot visually converges on center.
 const vx=originX*vy/5+clamp(dx/up,-1.4,1.4)*vy*.62-spin*1.1;
 return {vx,vy,vz,spin,power,originX,originZ};
}
function position(f,t){if(f.rebound)return {...f.rebound.p};return {x:(f.originX||0)+f.vx*t+f.spin*1.75*t*t,y:f.vy*t,z:(f.originZ??.62)+f.vz*t-5*t*t};}
function assistDepth(shot,hoops){
 const time=flightTime(shot),distance=shot.vy*time;
 const nearest=hoops.reduce((a,b)=>Math.abs(b.y-distance)<Math.abs(a.y-distance)?b:a);
 if(Math.abs(nearest.y-distance)<=1.35){
  const vy=nearest.y/time;
  return {...shot,vy,vx:(shot.vx+shot.spin*1.1)*vy/shot.vy-shot.spin*1.1};
 }
 return shot;
}
function wallContact(prev,p,v,wall,radius=.18){
 const dx=wall.b.x-wall.a.x,dy=wall.b.y-wall.a.y,len=Math.hypot(dx,dy);
 let nx=-dy/len,ny=dx/len;
 // Orient the normal into the court, toward its center line.
 if(nx*(-wall.a.x)<0){nx=-nx;ny=-ny;}
 const distance=q=>(q.x-wall.a.x)*nx+(q.y-wall.a.y)*ny;
 const before=distance(prev),after=distance(p),incoming=v.x*nx+v.y*ny;
 if(incoming>=0||before<radius-.01||after>radius)return null;
 const u=(before-radius)/(before-after),hit={x:prev.x+(p.x-prev.x)*u,y:prev.y+(p.y-prev.y)*u,z:prev.z+(p.z-prev.z)*u};
 const along=((hit.x-wall.a.x)*dx+(hit.y-wall.a.y)*dy)/len;
 if(along<0||along>len||hit.z<radius||hit.z>wall.height+radius)return null;
 return {p:{x:hit.x+nx*.005,y:hit.y+ny*.005,z:hit.z},v:{x:(v.x-1.82*incoming*nx)*.96,y:(v.y-1.82*incoming*ny)*.96,z:v.z*.98}};
}
function boardGeometry(h){return {y:h.y+h.r+.20,halfWidth:h.pts<=4?1.12:.9,bottom:h.z-.06,top:h.z+1.48};}
function backboardContact(prev,p,velocity,h,radius=.18){
 const b=boardGeometry(h),front=velocity.y>0,plane=b.y+(front?-radius:radius);
 if(Math.abs(velocity.y)<.001||(front?!(prev.y<=plane&&p.y>=plane):!(prev.y>=plane&&p.y<=plane)))return null;
 const u=(plane-prev.y)/(p.y-prev.y),hit={x:prev.x+(p.x-prev.x)*u,y:plane+(front?-.004:.004),z:prev.z+(p.z-prev.z)*u};
 if(Math.abs(hit.x-h.x)>b.halfWidth+radius||hit.z<b.bottom-radius||hit.z>b.top+radius)return null;
 const v={x:velocity.x*.68,y:-velocity.y*.45,z:velocity.z*.78};
 // The side boards have a soft arcade sweet spot, never a correction during free flight.
 if(front&&h.pts<=4&&Math.abs(hit.x-h.x)<.82&&hit.z>h.z+.18){
  const fall=(v.z+Math.sqrt(v.z*v.z+20*(hit.z-h.z)))/10;
  if(fall>.09){v.x=v.x*.25+clamp((h.x-hit.x)/fall,-6,6)*.75;v.y=v.y*.25+clamp((h.y-hit.y)/fall,-12,0)*.75;}
 }
 const speed=Math.hypot(v.x,v.y,v.z),max=Math.hypot(velocity.x,velocity.y,velocity.z)*.88;
 if(speed>max)for(const axis of ['x','y','z'])v[axis]*=max/speed;
 return {p:hit,v};
}
function rimContact(p,velocity,h,radius=.18){
 const dx=p.x-h.x,dy=p.y-h.y,radial=Math.hypot(dx,dy);
 if(radial<.001)return null;
 const nearest={x:h.x+dx/radial*h.r,y:h.y+dy/radial*h.r,z:h.z};
 const delta={x:p.x-nearest.x,y:p.y-nearest.y,z:p.z-nearest.z};
 const distance=Math.hypot(delta.x,delta.y,delta.z),size=radius+.045;
 if(distance>=size)return null;
 const n=distance>.0001?{x:delta.x/distance,y:delta.y/distance,z:delta.z/distance}:{x:0,y:0,z:1};
 const incoming=velocity.x*n.x+velocity.y*n.y+velocity.z*n.z;
 if(incoming>=0)return null;
 return {p:{x:nearest.x+n.x*(size+.005),y:nearest.y+n.y*(size+.005),z:nearest.z+n.z*(size+.005)},v:{x:(velocity.x-1.65*incoming*n.x)*.88,y:(velocity.y-1.65*incoming*n.y)*.88,z:(velocity.z-1.65*incoming*n.z)*.88}};
}
const api={wallContact,boardGeometry,backboardContact,rimContact,fromGesture,assistDepth,position,rimTime,heldPosition,flightTime};if(typeof module!=='undefined')module.exports=api;else root.ArcadePhysics=api;
})(typeof window!=='undefined'?window:this);
