/* Course overview and synchronized golfer. Presentation only; all positions come from the simulation. */
(function(root,factory){const V=factory();if(typeof module==='object')module.exports=V;else root.GolfCourseView=V;})(typeof window==='object'?window:globalThis,()=>{
const R=typeof module==='object'?require('./golf-render.js'):globalThis.GolfRender;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function layout(course,club,flight){const target=course?.target||({driver:250,iron:150,wedge:60,putter:3}[club]),putt=club==='putter',far=Math.max(target+(putt?4:course?.green||30),flight?.x*1.15||0,putt?6:40),half=putt?5:course?.halfWidth||Math.max(20,(course?.green||20)*1.35);return{target,putt,far,half,project(x,y,z=0){const d=Math.max(-.1,x/far),scale=1/(1+d*1.8);return{x:180+18*d+y*(150/half)*scale,y:183-170*d/(.65+d)-z*Math.min(12,150/half)*scale,scale};}};}
function draw(ctx,course,club,swing,flight,aim=0,preview=null){const L=layout(course,club,flight),P=L.project,putt=L.putt;
const line=(a,b,color,w=1)=>{ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();};
const poly=(ps,color)=>{ctx.beginPath();ps.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.fillStyle=color;ctx.fill();};
const ellipse=(x,y,rx,ry,color)=>{ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx),Math.max(.1,ry),0,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();};
const label=(t,x,y,size=10,color='#e9fff0',align='left')=>{ctx.font=`600 ${size}px system-ui`;ctx.textAlign=align;ctx.fillStyle=color;ctx.fillText(t,x,y);};
const patch=(x,y,rx,ry,color,stroke)=>{const ps=[];for(let i=0;i<64;i++){const a=i*Math.PI/32;ps.push(P(x+rx*Math.cos(a),y+ry*Math.sin(a)));}poly(ps,color);if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke();}};
ctx.clearRect(0,0,360,210);R.sky(ctx,360,210,85);
ctx.fillStyle='#285333';ctx.fillRect(0,115,360,95);
for(let i=24;i>0;i--){const x=L.far*i/20,near=L.far*(i-1)/20;poly([P(near,-L.half),P(x,-L.half),P(x,L.half),P(near,L.half)],i%2?'#2b7451':'#317e57');}
R.grass(ctx,P,0,L.far,L.half);
const green=putt?Math.min(L.target+2,5):course?.green||18;
if(course?.mode!=='drive'){patch(L.target,0,green,putt?4:green,'#58a66e','#9ad9a088');if(course?.rings){for(let i=3;i>=0;i--)patch(L.target,0,course.rings[i],course.rings[i],['#ebd883','#9ec478','#5fa891','#42877c'][i],'#e5f7ba77');}}
for(const b of course?.bunkers||[])patch(b.x,b.y,b.rx,b.ry,'#d4bf8d','#f3dfa7');
if(putt){for(let i=0;i<=12;i++){const x=i*L.far/12;line(P(x,-4),P(x,4),'#d0f7c22a');}for(let y=-4;y<=4;y++)line(P(0,y),P(L.far,y),'#d0f7c22a');if(course?.slope){for(let i=1;i<4;i++){const p=P(L.target*i/4,1.8),sgn=Math.sign(course.slope);line({x:p.x-8*sgn,y:p.y},{x:p.x+8*sgn,y:p.y},'#d9f9b9',1.5);line({x:p.x+8*sgn,y:p.y},{x:p.x+3*sgn,y:p.y-3},'#d9f9b9',1.5);}}}
if(course?.mode==='drive')for(const y of [-L.half,L.half])line(P(0,y),P(L.far,y),'#79f4df',1.5);
R.texture(ctx,360,210,100);R.courseDetails(ctx,P,{length:L.far,width:L.half});
// Receding tree rows frame the playable fairway without hiding target hazards.
for(let i=8;i>=0;i--){const t=i/8,z=1-t*.83,y=139-t*48;for(const side of [-1,1])R.tree(ctx,180+side*(182-t*110),y+7*z,58*z,i+(side>0?1:0));}
const pin=P(L.target,0);ellipse(pin.x,pin.y,putt?3:2,1.4,'#092a22');line(pin,{x:pin.x,y:pin.y-31},'#f9f4d6',1.5);poly([{x:pin.x,y:pin.y-31},{x:pin.x+18,y:pin.y-25},{x:pin.x,y:pin.y-20}],'#ff9abd');
// Shared cosmetic rig tracks the same live swing angle as the touch view.
const tee=P(0,0);
if(!flight){const distance=Math.min(L.target,L.far*.95),end=P(distance*Math.cos(aim*Math.PI/180),Math.sin(aim*Math.PI/180)*distance);ctx.setLineDash([5,4]);line(tee,end,'#ffe49a',2);ctx.setLineDash([]);ctx.strokeStyle='#ffe49a';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(end.x,end.y,4,0,Math.PI*2);ctx.stroke();label('AIM',clamp(end.x,18,342),end.y+16,10,'#ffe49a','center');}
if(preview)globalThis.GolfControls?.drawPreviewPath?.(ctx,preview,p=>P(p.x,p.y,p.z||0));
if(globalThis.GolfCharacters)globalThis.GolfCharacters.draw(ctx,{x:tee.x-46*90/154,y:tee.y+4*90/154,size:90,angle:swing?.a??swing?.current?.a??0,side:true});
if(flight){const points=flight.points||[];for(let i=1;i<points.length;i++)line(P(points[i-1].x,points[i-1].y,points[i-1].z),P(points[i].x,points[i].y,points[i].z),'#c3fff399',1.3);const p=P(flight.x,flight.y,flight.z),shadow=P(flight.x,flight.y);ellipse(shadow.x,shadow.y,3,1,'#17392d88');if(!flight.holed)ellipse(p.x,p.y,2.8,2.8,'#fffef3');}else ellipse(tee.x,tee.y,2.8,2.8,'#fffef3');
ctx.fillStyle='#132b3dbb';ctx.fillRect(9,10,112,23);label(({driver:'Driver',iron:'7 iron',wedge:'Wedge',putter:'Putter'})[club]+' · '+(course?.lie||'tee'),17,26,12,'#f0f3e4');
const aimLabel=aim?Number(Math.abs(aim).toFixed(1))+'° '+(aim<0?'left':'right'):'Aim at the pin';ctx.fillStyle='#132b3dbb';ctx.fillRect(226,10,125,23);label(aimLabel,342,26,12,'#f2dc8c','right');
}
return{layout,draw};});
