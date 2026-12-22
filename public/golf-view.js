/* Presentation only: consumes flight state without altering the swing or ball simulation. */
(function(root,factory){const V=factory();if(typeof module==='object')module.exports=V;else root.GolfView=V;})(typeof window==='object'?window:globalThis,()=>{
const R=typeof module==='object'?require('./golf-render.js'):globalThis.GolfRender;
const mix=(a,b,u)=>a+(b-a)*u,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
class FollowCamera{
 constructor(id){this.putting=id==='putter';this.back=id==='wedge'?14:25;this.initialized=false;this.x=this.putting?-6:-25;this.y=0;this.z=this.putting?1.6:8;this.horizon=145;this.focal=220;this.lastT=0;this.trail=[];this.landing=null;this.peak=0;this.previousVz=0;this.bounces=0;this.bounceT=-10;this.finishT=null;}
 update(f){let delta=Math.max(0,Math.min(.1,f.t-this.lastT));this.lastT=f.t;let alpha=this.initialized?1-Math.exp(-delta*4):1;this.initialized=true;const target=this.course?.target;if(!this.putting&&Number.isFinite(target))this.back=clamp(5+target*.14,6,25);this.x=mix(this.x,f.x-(this.putting?6:this.back),alpha);this.y=mix(this.y,f.y-clamp(f.y*.35,-10,10),alpha);this.z=mix(this.z,(this.putting?1.6:this.back*.32)+f.z*.35,alpha);this.peak=Math.max(this.peak,f.z);
 if(f.carry!==null&&!this.landing)this.landing={x:f.carry,y:f.y,z:0,t:f.t};
 if(this.previousVz<-.2&&f.vz>=0&&f.carry!==null){this.bounces++;this.bounceT=f.t;}this.previousVz=f.vz;
 if(!this.trail.length||f.t-this.trail.at(-1).t>=1/40){this.trail.push({x:f.x,y:f.y,z:f.z,t:f.t});if(this.trail.length>200)this.trail.shift();}
 if(f.ended&&this.finishT===null)this.finishT=f.t;
 }
 project(p){if(this.putting){const depth=Math.max(.6,4+p.x*.94-p.y*.34);return{x:175+(p.x*.34+p.y*.94)*350/depth,y:(this.viewHeight?this.viewHeight*.18:130)+(2-p.z)*350/depth,scale:350/depth,depth};}const depth=p.x-this.x;if(depth<.6)return null;return{x:180+(p.y-this.y)*this.focal/depth,y:this.horizon+(this.z-p.z)*this.focal/depth,scale:this.focal/depth,depth};}
}
// Original parkland artwork, shared by the flight and putting follow views.
function scenery(ctx,horizon=145,H=430){R.sky(ctx,360,H,horizon);for(let i=0;i<27;i++){const x=i*15-15,y=horizon+6+Math.sin(i*2.4)*4;tree(ctx,x,y,12+Math.sin(i)*4,i);}}
function tree(ctx,x,y,h,seed){R.tree(ctx,x,y,h,seed);}
function flowerbed(ctx,project,x,y,scale=1){for(let j=0;j<9;j++){const p=project(x+Math.sin(j*7)*scale,y+Math.cos(j*3)*scale);if(!p||p.x<-20||p.x>380||p.y>350)continue;const r=clamp(p.scale*.09,.5,2.1);ctx.fillStyle=['#ebd27d','#e6eacb','#b995df'][j%3];ctx.beginPath();ctx.ellipse(p.x,p.y-r,r,r*1.4,0,0,Math.PI*2);ctx.fill();}}
function drawPutting(ctx,c,f,options={}){
 const H=options.height||430,horizon=options.height?H*.18:130;c.viewHeight=options.height||null;
 const text=(str,x,y,size=12,color='#f0f5db')=>{ctx.font=`600 ${size}px system-ui`;ctx.fillStyle=color;ctx.textAlign='center';ctx.fillText(str,x,y);};
 const ell=(x,y,rx,ry,color)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();};
 const project=(x,y,z=0)=>c.project({x,y,z}),targetX=c.course?.target||3;
 const poly=(pts,color)=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=color;ctx.fill();};
 const line=(a,b,color,width=2)=>{ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
 scenery(ctx,horizon,H);
 ctx.fillStyle='#38613a';ctx.fillRect(0,horizon,360,H-horizon);
 for(let x=70;x>-2;x-=2){poly([project(x,-18),project(x,18),project(x-2,18),project(x-2,-18)],x%4===0?'#416f3f':'#3b683a');}
 const green=[];for(let i=0;i<80;i++){let a=i/80*Math.PI*2;green.push(project(6+7*Math.cos(a),5*Math.sin(a)));}
 poly(green,'#72a85d');ctx.save();ctx.beginPath();green.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();
 for(let x=16;x>-2;x--){poly([project(x,-8),project(x,8),project(x-1,8),project(x-1,-8)],x%2?'#77ae62':'#80b96a');}ctx.restore();
 ctx.beginPath();green.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.strokeStyle='#8ac79780';ctx.lineWidth=1.3;ctx.stroke();
 R.grass(ctx,project,0,18,6);R.texture(ctx,360,H,horizon+5);R.courseDetails(ctx,project,{length:35,width:12});
 // Small yardage ticks sit beside the ball's path, never over it.
 for(let x=1;x<=Math.max(5,Math.ceil(targetX)+1);x+=targetX>8?2:1){const a=project(x,1.15),b=project(x,1.45);line(a,b,'#b5e6ca80',1);const t=project(x,1.8);text(x*3+' FT',t.x,t.y+3,9,'#c0e6cd');}
 // Tree line behind the green, grounded in the same world.
 for(let i=-9;i<=9;i++){const x=16+Math.sin(i*1.7)*2,y=i*2.3,p=project(x,y);tree(ctx,p.x,p.y,p.scale*3.8,i+10);flowerbed(ctx,project,x-2,y,.7);}
 const target=project(targetX,0),flag=project(targetX,0,1.25);
 ctx.strokeStyle='#82f5d6';ctx.lineWidth=1;ctx.beginPath();ctx.ellipse(target.x,target.y,12,4,0,0,Math.PI*2);ctx.stroke();ell(target.x,target.y,4,1.5,'#08241f');line(target,flag,'#fff3ce',1.7);
 poly([flag,{x:flag.x+26,y:flag.y+7},{x:flag.x,y:flag.y+14}],'#ec8d8a');
 text(c.course?(targetX*3)+' FT PIN':'PRACTICE PIN',flag.x,flag.y-8,9,'#ddf5c4');
 // Selected golfer remains visible during the putting follow view.
 const foot=project(-.12,-.9);if(globalThis.GolfCharacters)globalThis.GolfCharacters.draw(ctx,{x:foot.x,y:foot.y,size:105,angle:-.3,side:true});
 for(let i=1;i<c.trail.length;i++){const a=c.trail[i-1],b=c.trail[i];if(f.t-b.t>1.1)continue;ctx.globalAlpha=.7*(1-(f.t-b.t)/1.1);line(c.project(a),c.project(b),'#fff9da',1.8);}ctx.globalAlpha=1;
 const ball=project(f.x,f.y),r=clamp(ball.scale*.047,2.2,4.5);ell(ball.x+1,ball.y+1.5,r,1.5,'#254c3377');if(!f.holed)ell(ball.x,ball.y-r*.35,r,r,'#fffef3');
 if(options.hud===false)return;
 ctx.fillStyle='#091b2aeb';ctx.beginPath();ctx.roundRect(12,12,336,30,8);ctx.fill();text(f.holed?'HOLED!':f.lipOut&&f.ended?'LIP OUT':f.ended?'PUTT AT REST':'WATCH THE ROLL',180,31,11);
 if(f.ended)return;
 const left=Math.hypot(targetX-f.x,f.y)*3;ctx.fillStyle='#091b2aee';ctx.beginPath();ctx.roundRect(12,354,336,65,12);ctx.fill();text('ROLLED',96,374,10,'#9cbfc7');text((f.x*3).toFixed(1)+' ft',96,400,22);text('TO THE PIN',264,374,10,'#a3c9cf');text(left.toFixed(1)+' ft',264,400,22,'#9df5d8');
}
function draw(ctx,c,f,id,options={}){const height=options.height||430,compact=height<240,hudTop=height-(compact?52:76),labelY=height-(compact?37:57),valueY=height-(compact?16:31);if(id==='putter'){drawPutting(ctx,c,f,options);return;}const putt=id==='putter',unit=putt?'ft':'yd',factor=putt?3:1;
 const label=(str,x,y,size=12,color='#f2f3d8',align='center')=>{ctx.font=`600 ${size}px system-ui`;ctx.fillStyle=color;ctx.textAlign=align;ctx.fillText(str,x,y);};
 const poly=(points,color)=>{ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=color;ctx.fill();};
 const ellipse=(p,rx,ry,color)=>{ctx.beginPath();ctx.ellipse(p.x,p.y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();};
 const ground=(x,y,z=0)=>c.project({x,y,z});
 scenery(ctx,c.horizon,height);ctx.fillStyle='#315f47';ctx.fillRect(0,c.horizon+22,360,height);
 const far=c.x+(putt?80:600),step=putt?1.5:12,half=c.course?.halfWidth||(putt?7:30);
 for(let x=Math.ceil(far/step)*step;x>c.x+.8;x-=step){let near=Math.max(c.x+.65,x-step),p=[ground(near,-half),ground(x,-half),ground(x,half),ground(near,half)];const fringe=[ground(near,-half-2),ground(x,-half-2),ground(x,half+2),ground(near,half+2)];if(fringe.every(Boolean))poly(fringe,'#649c6b');if(p.every(Boolean))poly(p,Math.round(x/step)%2?'#4a915c':'#438855');}
 R.grass(ctx,ground,c.x+2,c.x+180,half);
 // Scoring surfaces and sand share the physics course coordinates.
 if(c.course){const terrain=c.course;const patch=(x,y,rx,ry,color)=>{const world=[];for(let i=0;i<64;i++){const a=i*Math.PI/32;world.push([x+rx*Math.cos(a),y+ry*Math.sin(a),0]);}const clipped=R.clipNear(world,p=>p[0]-c.x,.61);if(clipped.length>=3)poly(clipped.map(p=>ground(...p)),color);};
 for(const b of terrain.bunkers){patch(b.x,b.y,b.rx,b.ry,'#b69b67');patch(b.x,b.y,b.rx*.95,b.ry*.95,'#dfc590');patch(b.x,b.y,b.rx*.78,b.ry*.78,'#f1d8a0');R.patchDetail(ctx,ground,b.x,b.y,b.rx,b.ry,'sand');}
 if(terrain.mode!=='drive'){patch(terrain.target,0,terrain.green+1.3,terrain.green+1.3,'#68a76b');patch(terrain.target,0,terrain.green,terrain.green,'#87b875');if(terrain.rings){const colors=['#60935d','#70aa67','#94bc70','#dfd98a'];for(let i=3;i>=0;i--)patch(terrain.target,0,terrain.rings[i],terrain.rings[i],colors[3-i]);}}
 if(terrain.mode==='drive')for(const side of [-1,1]){let prev=null;for(let x=c.x+2;x<c.x+500;x+=8){const p=ground(x,side*terrain.halfWidth);if(prev&&p){ctx.strokeStyle='#8bedd5';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(prev.x,prev.y);ctx.lineTo(p.x,p.y);ctx.stroke();}prev=p;}}
 }
 R.texture(ctx,360,height,c.horizon+25);R.courseDetails(ctx,ground,{length:c.course?.target||350,width:half,terrain:'woodland'});
 // Original tree-lined range, projected at fixed world positions to show forward camera motion.
 for(let x=Math.ceil((c.x+350)/15)*15;x>c.x+3;x-=15){for(const side of [-1,1]){const y=side*(half+6+Math.sin(x*.1)*3),p=ground(x,y);if(!p||p.x<-90||p.x>450)continue;tree(ctx,p.x,p.y,9*p.scale,Math.abs(Math.round(x/15))+side);}}
 // Yardage lines and a practice target are landmarks, not scoring targets.
 const interval=putt?3:50;
 for(let x=Math.ceil((c.x+250)/interval)*interval;x>Math.max(0,c.x+4);x-=interval){const a=ground(x,-half),b=ground(x,half),p=ground(x,0);if(!a||!b||!p||p.y>height-80)continue;ctx.strokeStyle='#d5ecad33';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();if(p.scale>2.5)label(Math.round(x*factor)+' '+unit,clamp(b.x-10,40,322),p.y-4,11,'#e2edc1');}
 const target=c.course?.target||(id==='driver'?250:id==='iron'?150:id==='wedge'?60:3);
 let pin=ground(target,0);if(pin&&pin.y<height-50){ellipse(pin,Math.max(2,pin.scale*(putt?.13:3)),Math.max(1,pin.scale*(putt?.03:.5)),'#c7e3a45c');const top=ground(target,0,putt?.65:5);if(top){ctx.strokeStyle='#f5e5b8';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(pin.x,pin.y);ctx.lineTo(top.x,top.y);ctx.stroke();poly([top,{x:top.x+12,y:top.y+4},{x:top.x,y:top.y+8}],'#ee9591');label((c.course?'TARGET ':'PRACTICE ')+Math.round(target*factor)+unit,clamp(top.x,80,280),top.y-8,10);}}
 if(c.landing){const p=c.project(c.landing);if(p){ctx.strokeStyle='#ffe29b';ctx.lineWidth=1.7;ctx.beginPath();ctx.ellipse(p.x,p.y,Math.max(5,p.scale*.9),Math.max(2,p.scale*.22),0,0,Math.PI*2);ctx.stroke();label('LANDED '+Math.round(f.carry*factor)+unit,clamp(p.x,70,290),p.y+18,11,'#ffe3a1');}}
 // Trail uses recorded ball positions; shadow and ball share one world-to-screen projection.
 let points=c.trail.filter(p=>f.t-p.t<2.2);for(let i=1;i<points.length;i++){const a=c.project(points[i-1]),b=c.project(points[i]);if(!a||!b)continue;ctx.globalAlpha=clamp(1-(f.t-points[i].t)/2.2,.05,1);ctx.strokeStyle='#fff9dc';ctx.lineWidth=2.2;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}ctx.globalAlpha=1;
 const shadow=ground(f.x,f.y),ball=ground(f.x,f.y,f.z);
 if(shadow){ellipse(shadow,clamp(shadow.scale*.55,2,8),clamp(shadow.scale*.12,1,2.5),'#112c2390');if(f.t-c.bounceT<.35){const r=5+(f.t-c.bounceT)*40;ctx.strokeStyle='#f5e8b880';ctx.beginPath();ctx.ellipse(shadow.x,shadow.y,r,r*.3,0,0,Math.PI*2);ctx.stroke();}}
 if(ball&&!f.holed)R.ball(ctx,ball,3.3);
 if(options.hud===false)return;
 const state=f.holed?'HOLE OUT!':f.ended?'AT REST':putt?'ROLLING':f.carry===null?'BALL IN FLIGHT':f.z>.12?'BOUNCE':'ROLLING';
 ctx.fillStyle='#092431ed';ctx.beginPath();ctx.roundRect(12,12,116,25,7);ctx.fill();label(state,70,28,10,'#f6edc7');
 if(f.ended)return;
 ctx.fillStyle='#091b2aee';ctx.beginPath();ctx.roundRect(12,hudTop,336,compact?44:65,12);ctx.fill();
 if(f.ended){label('CARRY',68,labelY,10,'#9cbfc7');label('ROLL',180,labelY,10,'#9cbfc7');label('TOTAL',292,labelY,10,'#cfe8a0');label(putt?'—':(f.carry??0).toFixed(1)+' yd',68,valueY,compact?16:19);label(((putt?f.x:Math.max(0,f.x-(f.carry??f.x)))*factor).toFixed(1)+' '+unit,180,valueY,compact?16:19);label((f.x*factor).toFixed(1)+' '+unit,292,valueY,compact?16:19,'#9df5d8');}
 else{const values=[['BALL SPEED',Math.round(Math.hypot(f.vx,f.vy,f.vz)*3600/1760),'mph'],['DISTANCE',f.x.toFixed(0),'yd'],['PEAK',(c.peak*3).toFixed(0),'ft'],[f.carry===null?'TO TARGET':'ROLL',f.carry===null?Math.hypot(target-f.x,f.y).toFixed(0):Math.max(0,f.x-f.carry).toFixed(1),'yd']];values.forEach((v,i)=>{const x=54+i*84;label(v[0],x,labelY,8,'#adc9ba');label(v[1],x,valueY,compact?16:20,i===1?'#ffe18b':'#eff7df');if(!compact)label(v[2],x,height-22,9,'#adc9ba');});}

}
return{FollowCamera,draw};});
