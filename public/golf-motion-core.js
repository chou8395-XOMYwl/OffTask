/* Phone motion is an arcade input, not a measurement of a real club or impact. */
(function(root,factory){const M=factory();if(typeof module==='object')module.exports=M;else root.MotionGolf=M;})(globalThis,()=>{
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),norm=v=>Math.hypot(...v),dot=(a,b)=>a.reduce((n,v,i)=>n+v*b[i],0);
class SensorSwing{
 constructor(config={}){this.config=config;this.reset();}
 reset(){this.phase='idle';this.angle=0;this.peak=0;this.speed=0;this.hit=null;this.bias=[0,0,0];this.last=null;this.axis=null;this.vector=[0,0,0];this.stable=0;this.elapsed=0;this.sum=[0,0,0];this.count=0;this.reason='';}
 arm(){this.reset();this.phase='armed';}
 calibrate(){this.arm();}
 stop(reason){this.phase='idle';this.reason=reason;}
 sample(rate,time){if(!Array.isArray(rate)||rate.length!==3||!rate.every(Number.isFinite)||!Number.isFinite(time))return null;
 if(this.last===null){this.last=time;return null;}const delta=(time-this.last)/1000;this.last=time;if(delta<=0)return null;
 if(delta>.25){if(['armed','back','through','calibrating'].includes(this.phase))this.stop('Motion interrupted. Tap Ready again.');return null;}const dt=delta;
 if(!['armed','back','through','follow'].includes(this.phase))return null;
 this.elapsed+=dt;if(this.elapsed>12&&!this.hit){this.stop('Swing timed out. Ready when you are.');return null;}
 const v=norm(rate)<4?[0,0,0]:rate;this.vector=this.vector.map((x,i)=>x+v[i]*dt);
 if(!this.axis){const length=norm(this.vector);if(length<(this.config.axisThreshold??5))return null;this.axis=this.vector.map(x=>x/length);this.phase='back';}
 // Learn the natural backswing plane until reversal; do not demand a fixed wrist plane.
 if(this.phase==='back'&&dot(v,this.axis)>=0&&norm(this.vector)>5)this.axis=this.vector.map(x=>x/norm(this.vector));
 const angle=dot(this.vector,this.axis),speed=dot(v,this.axis);this.angle=angle;this.peak=Math.max(this.peak,angle);
 if(this.phase==='back'&&this.peak>=(this.config.minimum??8)&&angle<this.peak-(this.config.reversal??3)){this.phase='through';this.backTime=this.elapsed;this.downStart=this.elapsed;}
 if(this.phase==='through'){this.speed=Math.max(this.speed,-speed);if(angle<=Math.max(this.config.impactWindow??3,this.peak*(this.config.minimum===2?.08:.18))&&speed< -(this.config.minimum===2?3:15)){const cross=this.vector.map((x,i)=>x-angle*this.axis[i]),off=norm(cross),side=Math.sign(cross.reduce((a,b)=>Math.abs(a)>Math.abs(b)?a:b,0))||1;this.hit={peak:Math.min(45,this.peak),rawPeak:this.peak,speed:this.speed,off,side,tempo:this.backTime/Math.max(.08,this.elapsed-this.downStart),follow:0};this.phase='follow';return this.hit;}}
 if(this.phase==='follow')this.hit.follow=Math.max(this.hit.follow,-angle);
 return null;
 }
}
// Adapt phone rotation to the shared, replayable touch trace. The same server
// physics scores both inputs; no distance or score is accepted from the sensor.
class MotionTrace {
 constructor(cap,putter=false,now=0){this.cap=cap;this.phoneCap=putter?15:45;this.scale=cap/this.phoneCap;this.started=now;this.samples=[{t:0,a:0,r:100}];this.hit=null;this.expired=false;this.sensor=new SensorSwing(putter?{minimum:2,axisThreshold:1,reversal:.6,impactWindow:.2}:{});this.sensor.arm();}
 sample(rate,now){if(this.hit||this.expired)return [];const t=(now-this.started)/1000;if(t>6.5){this.expired=true;return [];}const h=this.sensor.sample(rate,now);if(this.sensor.phase==='idle'){this.expired=true;return [];}const angle=clamp(this.sensor.angle*this.scale,-35,this.cap),rad=Math.PI/180;
 const axis=this.sensor.axis,projection=axis?dot(this.sensor.vector,axis):0,cross=axis?this.sensor.vector.map((x,i)=>x-projection*axis[i]):[0,0,0],side=Math.sign(cross.reduce((a,b)=>Math.abs(a)>Math.abs(b)?a:b,0))||1;
 const r=100+side*clamp(Math.max(0,norm(cross)-6)/4,0,20)/.3,q={t,a:angle*rad,r};if(t<=this.samples.at(-1).t)return [];const added=[q];
 if(h){this.hit=h;const speed=Math.max(8,h.speed*this.scale)*rad,remaining=Math.max(0,q.a)/speed;for(let i=1;i<=Math.ceil((remaining+.16)*120);i++)added.push({t:t+i/120,a:Math.max(-Math.PI,q.a-speed*i/120),r});}
 this.samples.push(...added);return added;
 }
}
const targets=[90,140,65,180,110];
const shapes=[{name:"Hook",face:"Closed",curve:-.5,angle:-28},{name:"Draw",face:"Closed",curve:-.23,angle:-14},{name:"Straight",face:"Square",curve:0,angle:0},{name:"Fade",face:"Open",curve:.23,angle:14},{name:"Slice",face:"Open",curve:.5,angle:28}];
function shapeAt(value=2){const index=clamp(Number.isFinite(value)?value:2,0,4),lo=Math.floor(index),hi=Math.ceil(index),u=index-lo,percent=Math.round(Math.abs(index-2)*50),side=index<2?'Draw':'Fade';return{name:percent?`${side} ${percent}%`:'Straight',face:index<2?'Closed':index>2?'Open':'Square',curve:shapes[lo].curve*(1-u)+shapes[hi].curve*u,angle:(index-2)*14,percent};}
function strike(s,id,shape=2){const peak=clamp(s.peak,8,45),tempoPower=clamp(s.speed/(peak*4),.7,1.08),power=Math.sin(peak/45*Math.PI/2)*tempoPower;
 const offset=clamp(Math.max(0,s.off-6)/3,0,24),quality=Math.exp(-Math.pow(offset/12,2)),efficiency=.55+.45*quality,selected=shapeAt(shape),deviation=(quality>=.95?0:1-quality)*(s.side||1)*.25;
 const potential=({driver:82,iron:55,wedge:37}[id]||55)*power;
 return{velocity:potential*efficiency,clubheadMph:potential*(3600/1760)/({driver:1.5,iron:1.33,wedge:1.1}[id]||1.33),phoneRotationSpeed:s.speed,face:0,path:0,curve:clamp(selected.curve+deviation,-.6,.6),shape:selected.name,startBias:clamp(Math.max(0,s.off-6)/350,0,.12)*(s.side||1),power:clamp(power,0,1.08),quality,offset,rating:quality>=.95?'Pure':quality>.9?'Clean':quality>.65?'Off-center':'Mishit'};}
function score(f,target){const distance=Math.hypot(f.x-target,f.y);return{distance,points:Math.round(1000*Math.max(0,1-distance/45)**2)};}
return{SensorSwing,MotionTrace,strike,score,targets,shapes,shapeAt,clamp,maxBackswing:45};});
