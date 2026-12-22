(function(root){
const E=typeof module!=='undefined'?require('./precision-engine.js'):root.PrecisionEngine;
const board={half:1.5,near:7,far:12,holeX:0,holeY:10.7,holeR:.53};
const height=y=>.18+(y-board.near)*.12;
const inside=p=>Math.abs(p.x)<board.half&&p.y>=board.near&&p.y<=board.far;
class Round{
 constructor(){this.id='cornhole';this.shots=0;this.budget=11;this.holes=0;this.score=0;this.makes=0;this.clock=0;this.bags=[];this.landed=[];this.events=[];this.lastX=0;this.lastDistance=null;this.finished=false;}
 get flights(){return this.bags.filter(b=>!['rest','hole','out'].includes(b.state));}
 get resting(){return this.bags.filter(b=>b.state==='rest');}
 targets(){return [];}
 throw(points){if(this.finished||this.shots>=this.budget)return false;if(points.length)this.lastX=E.heldPosition(points.at(-1)).x;const f=E.gesture('cups',points);if(!f)return false;const z=height(f.depth)+.12,vz=Math.max(5,Math.sqrt(Math.max(0,20*(z-f.p.z)))+.5),t=(vz+Math.sqrt(vz*vz+20*(f.p.z-z)))/10;f.v={x:f.heading*f.depth/t,y:f.depth/t,z:vz};f.state='air';f.id=++this.shots;f.angle=f.spin;f.trail=[];this.bags.push(f);this.events.push({type:'throw'});return true;}
 recount(){this.score=this.holes*3+this.resting.length;this.makes=this.holes+this.resting.length;}
 hole(b){if(b.state==='hole')return;b.state='hole';this.holes++;if(!this.lastDistance||b.id>=this.lastDistance.id)this.lastDistance={id:b.id,meters:board.holeY,landed:board.holeY};this.events.push({type:'score',text:'+3 · IN THE HOLE'});if(this.holes%3===0){this.budget++;this.events.push({type:'rack',text:'THREE HOLE-INS · +1 BAG'});}this.recount();}
 step(dt){if(this.finished)return;this.clock+=dt;for(let left=dt;left>0;){const s=Math.min(.008,left);left-=s;
  for(const b of this.bags){if(['hole','out','rest'].includes(b.state))continue;const prev={...b.p};b.age+=s;b.angle+=b.spin*s*2;
   if(b.state==='slide'){
    // Gravity down the incline plus dry fabric friction. Static friction holds resting sacks.
    b.v.y-=1.18*s;const speed=Math.hypot(b.v.x,b.v.y),drop=3.8*s,k=speed?Math.max(0,1-drop/speed):0;b.v.x*=k;b.v.y*=k;
    b.p.x+=b.v.x*s;b.p.y+=b.v.y*s;b.p.z=height(b.p.y)+.1;
    if(Math.hypot(b.p.x-board.holeX,b.p.y-board.holeY)<board.holeR-.12){this.hole(b);continue;}
    if(!inside(b.p)){b.state='air';b.v.z=-.3;b.fell=true;this.events.push({type:'bounce',text:'SLID OFF THE BOARD'});}
    else if(Math.hypot(b.v.x,b.v.y)<.08){b.state='rest';b.v.x=b.v.y=0;if(!this.lastDistance||b.id>=this.lastDistance.id)this.lastDistance={id:b.id,meters:b.p.y,landed:b.firstLanding};this.events.push({type:'score',text:'+1 · ON THE BOARD'});}
   }else if(b.state==='ground'){
    b.p.x+=b.v.x*s;b.p.y+=b.v.y*s;b.v.x*=Math.exp(-2*s);b.v.y*=Math.exp(-2*s);b.groundAge+=s;b.retiring=b.groundAge>1.2?Math.max(.001,1.85-b.groundAge):0;if(b.groundAge>1.85){b.state='out';if(!this.lastDistance||b.id>=this.lastDistance.id)this.lastDistance={id:b.id,meters:b.p.y,landed:b.firstLanding};this.events.push({type:'miss',text:'OFF THE BOARD'});}
   }else{
    b.v.z-=10*s;b.v.x+=b.spin*.45*s;for(const k of ['x','y','z'])b.p[k]+=b.v[k]*s;
    const surface=height(b.p.y)+.1;
    if(inside(b.p)&&b.v.z<0&&prev.z>=height(prev.y)+.1&&b.p.z<=surface){b.p.z=surface;b.firstLanding=b.p.y;if(!this.lastDistance||b.id>=this.lastDistance.id)this.lastDistance={id:b.id,meters:b.p.y,landed:b.p.y};if(Math.hypot(b.p.x,b.p.y-board.holeY)<board.holeR-.12){this.hole(b);continue;}b.v.x*=.63;b.v.y*=.63;b.v.z=0;b.state='slide';b.impactAt=this.clock;this.events.push({type:'bounce',text:'BAG IMPACT · SLIDING'});}
    else if(b.p.z<=.1){b.p.z=.1;b.firstLanding??=b.p.y;b.v.z=0;b.v.x*=.45;b.v.y*=.45;b.state='ground';b.groundAge=0;this.events.push({type:'bounce',text:'GROUND IMPACT'});}
   }
  }
  // Soft, equal-mass bag contacts can push a resting sack into the hole or off an edge.
  for(let i=0;i<this.bags.length;i++)for(let j=i+1;j<this.bags.length;j++){const a=this.bags[i],b=this.bags[j];if(!['slide','rest'].includes(a.state)||!['slide','rest'].includes(b.state)||a.state==='rest'&&b.state==='rest')continue;let dx=b.p.x-a.p.x,dy=b.p.y-a.p.y,d=Math.hypot(dx,dy);if(d>=.46)continue;if(d<.001){dx=.001;d=.001;}const nx=dx/d,ny=dy/d,over=.46-d;a.p.x-=nx*over/2;a.p.y-=ny*over/2;b.p.x+=nx*over/2;b.p.y+=ny*over/2;const speed=(b.v.x-a.v.x)*nx+(b.v.y-a.v.y)*ny;if(speed<0){const impulse=-speed*.57;a.v.x-=impulse*nx;a.v.y-=impulse*ny;b.v.x+=impulse*nx;b.v.y+=impulse*ny;}a.state=b.state='slide';}
 }
 for(const b of this.flights){b.trail.push({...b.p});if(b.trail.length>8)b.trail.shift();}this.recount();if(this.shots>=this.budget&&!this.flights.length){this.finished=true;this.events.push({type:'end'});}
 }
}
const api={Round,board,height};if(typeof module!=='undefined')module.exports=api;else root.Cornhole=api;
})(typeof window!=='undefined'?window:this);
