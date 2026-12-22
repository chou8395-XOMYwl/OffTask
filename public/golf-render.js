/* Near-plane clipping shared by golf cameras. Keep visible polygon portions. */
(function(root,factory){const R=factory();if(typeof module==='object')module.exports=R;else root.GolfRender=R;})(globalThis,()=>{
function clipNear(points,depth,near=1){if(!points.length)return[];const out=[];let a=points.at(-1),da=depth(a);for(const b of points){const db=depth(b),insideA=da>=near,insideB=db>=near;if(insideA!==insideB){const t=(near-da)/(db-da);out.push(a.map((v,i)=>v+(b[i]-v)*t));}if(insideB)out.push(b);a=b;da=db;}return out;}

// Resolution-independent course artwork. Deterministic detail stays fixed as the camera moves.
function sky(ctx,w,H,horizon,night=false,terrain='parkland'){
 const g=ctx.createLinearGradient(0,0,0,horizon+35);g.addColorStop(0,night?'#091a35':'#38658c');g.addColorStop(.55,night?'#2b425e':'#90b6bf');g.addColorStop(1,night?'#7a879b':'#f2d4a0');ctx.fillStyle=g;ctx.fillRect(0,0,w,H);
 const oval=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();};
 const sun=Math.min(w*.035,horizon*.13);for(let i=4;i>0;i--)oval(w*.79,horizon*.3,sun+i*4,sun+i*4,night?'#cce8ff04':'#fff2be08');oval(w*.79,horizon*.3,sun,sun,night?'#e1ebec':'#fff5c9');
 // Layered, irregular cloud banks instead of oversized flat ellipses.
 for(let i=0;i<4;i++){const x=(i*.31-.04)*w,y=horizon*(.20+(i%3)*.16),cw=w*(.12+(i%2)*.05);ctx.beginPath();ctx.moveTo(x-cw*.2,y+2);for(let j=0;j<=32;j++){const k=j/32,top=Math.sin(k*Math.PI)*(1+.23*Math.sin(k*19+i));ctx.lineTo(x+cw*k*2,y-top*Math.max(3,horizon*.047));}ctx.quadraticCurveTo(x+cw,y+5,x-cw*.2,y+2);ctx.closePath();const cloud=ctx.createLinearGradient(0,y-12,0,y+4);cloud.addColorStop(0,night?'#c2d7ed1c':'#f6f8ebbb');cloud.addColorStop(1,night?'#c2d7ed06':'#dae9e426');ctx.fillStyle=cloud;ctx.fill();}
 if(night){ctx.fillStyle='#d5ecff99';for(let i=0;i<35;i++)ctx.fillRect((i*137%997)/997*w,(i*71%193)/193*horizon*.7,1,1);}
 for(let layer=0;layer<4;layer++){const ridge=x=>{const u=x/w;return horizon+layer*6-8-Math.sin(u*9+layer*2)*horizon*(terrain==='highland'?.20:.085)-Math.sin(u*23+layer)*horizon*.035-Math.sin(u*49+layer)*horizon*.009;};ctx.beginPath();ctx.moveTo(0,horizon+30);for(let x=0;x<=w+4;x+=4)ctx.lineTo(x,ridge(x));ctx.lineTo(w,horizon+45);ctx.lineTo(0,horizon+45);ctx.closePath();const shade=ctx.createLinearGradient(0,horizon-50,0,horizon+40);shade.addColorStop(0,(night?['#61778c','#405f70','#2c535b','#244c49']:['#9cbdba','#6f9c91','#427e68','#235d48'])[layer]);shade.addColorStop(1,night?'#133e41':'#215a44');ctx.fillStyle=shade;ctx.fill();}
}
function tree(ctx,x,y,h,seed=0,night=false,radius=null){
 h=radius===null?Math.min(h,180):h;const w=radius??h*.38;ctx.fillStyle='#072d2433';ctx.beginPath();ctx.ellipse(x+w*.35,y,w*.85,h*.06,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=night?'#47514a':'#796e50';ctx.fillRect(x-w*.06,y-h*.7,w*.12,h*.7);ctx.fillStyle='#b5aa7260';ctx.fillRect(x-w*.06,y-h*.45,w*.035,h*.45);
 if(Math.abs(seed)%4===0){for(let n=0;n<5;n++){const top=y-h+n*h*.13,wide=w*(.36+n*.13);ctx.beginPath();ctx.moveTo(x,top);for(let j=0;j<5;j++)ctx.lineTo(x+wide*(.3+j*.18),top+h*(.08+j*.065));ctx.lineTo(x-wide,top+h*.34);ctx.closePath();ctx.fillStyle=night?['#2b5d58','#25574f','#205247','#1a493e','#163f35'][n]:['#4f8a67','#3d805b','#2e754e','#236844','#1b5c3c'][n];ctx.fill();ctx.strokeStyle=night?'#88c2a525':'#b4df9235';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(x,top);ctx.lineTo(x-wide*.67,top+h*.28);ctx.stroke();}return;}
 const shade=ctx.createLinearGradient(x-w,y-h,x+w,y);shade.addColorStop(0,night?'#4c8270':'#83b66c');shade.addColorStop(.40,night?'#2d6553':'#4b9258');shade.addColorStop(1,night?'#10392f':'#174a32');
 // A continuous foliage silhouette, with smaller leaf clusters on its lit side.
 ctx.beginPath();for(let n=0;n<=40;n++){const a=n/40*Math.PI*2,r=1+.08*Math.sin(a*9+seed)+.06*Math.sin(a*15);const xx=x+Math.cos(a)*w*r,yy=y-h*.61+Math.sin(a)*h*.35*r;n?ctx.lineTo(xx,yy):ctx.moveTo(xx,yy);}ctx.closePath();ctx.fillStyle=shade;ctx.fill();
 for(let n=0;n<20;n++){const a=n*2.399+seed,rr=Math.sqrt((n+.5)/20),xx=x+Math.cos(a)*w*rr*.85,yy=y-h*.63+Math.sin(a)*h*.28*rr;ctx.beginPath();ctx.ellipse(xx,yy,w*(.14+(n%3)*.025),h*.067,0,0,Math.PI*2);ctx.fillStyle=n%3===0?(night?'#9bd3a518':'#d5ef9e24'):(night?'#062d3720':'#0b4b3220');ctx.fill();}
}
// Course furniture is deliberately outside the playable corridor.
function landmark(ctx,p,size,kind='clubhouse',night=false){
 if(!p||size<2||size>500)return;ctx.save();ctx.translate(p.x,p.y);ctx.scale(size/100,size/100);
 const poly=(pts,c)=>{ctx.fillStyle=c;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();};
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
 ctx.fillStyle='#092f3240';ctx.beginPath();ctx.ellipse(12,3,74,8,0,0,7);ctx.fill();
 if(kind==='lighthouse'){
  poly([[-15,0],[-10,-92],[11,-92],[18,0]],night?'#c2d2d2':'#f0e4c7');poly([[7,0],[7,-92],[11,-92],[18,0]],'#9ba9a4');rect(-12,-62,25,12,'#aa5e50');rect(-14,-96,29,13,'#334a55');rect(-11,-94,22,8,'#ffe6a0');poly([[-21,-97],[0,-111],[21,-97]],'#364954');rect(-4,-23,9,23,'#405563');
 }else if(kind==='windmill'){
  poly([[-20,0],[-12,-70],[12,-70],[22,0]],'#d3bd91');poly([[-19,-70],[0,-92],[20,-70]],'#564d40');ctx.strokeStyle='#f3e9cd';ctx.lineWidth=5;for(let i=0;i<4;i++){const a=i*Math.PI/2+.45;ctx.beginPath();ctx.moveTo(0,-63);ctx.lineTo(Math.cos(a)*49,-63+Math.sin(a)*49);ctx.stroke();}rect(-4,-20,9,20,'#3d5147');
 }else{
  rect(-58,-43,104,43,night?'#b6cbc1':'#eddec1');poly([[46,0],[64,-7],[64,-44],[46,-43]],'#a8a88e');poly([[-67,-43],[-10,-70],[61,-44],[46,-38],[-58,-38]],'#4a665a');
  rect(-29,-63,39,22,'#e4d5b6');poly([[-36,-63],[-11,-79],[18,-63]],'#3d5b51');rect(-12,-20,13,20,'#3a5149');
  for(let row=0;row<2;row++)for(let i=0;i<5;i++){if(row===1&&i===2)continue;rect(-48+i*19,-34+row*19,8,10,night?'#ffdb8b':'#4a7c83');rect(-44+i*19,-34+row*19,1,10,'#d8cba9');}
  rect(27,-68,6,15,'#b5ac96');rect(-66,-3,134,3,'#e6d5ac');
 }
 ctx.restore();
}
function palm(ctx,x,y,h,seed=0){
 ctx.save();ctx.translate(x,y);const lean=h*.12*Math.sin(seed);ctx.strokeStyle='#85744f';ctx.lineWidth=Math.max(1.5,h*.055);ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(lean*.2,-h*.5,lean,-h*.8);ctx.stroke();
 for(let i=0;i<7;i++){const a=i*Math.PI*2/7+.3,dx=Math.cos(a)*h*.43,dy=Math.sin(a)*h*.17;ctx.strokeStyle=i%2?'#69995a':'#315f3d';ctx.lineWidth=Math.max(1,h*.035);ctx.beginPath();ctx.moveTo(lean,-h*.8);ctx.quadraticCurveTo(lean+dx*.6,-h*.8+dy-h*.12,lean+dx,-h*.8+dy+h*.12);ctx.stroke();}ctx.restore();
}
function shoreline(ctx,project,o,height=()=>0,night=false){
 if(o.type!=='water')return;
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2,x=o.x+Math.cos(a)*o.rx*.97,y=o.y+Math.sin(a)*o.ry*.97,p=project(x,y,height(x,y)+.07);if(!p||p.x< -10||p.x>1800||p.y>1800)continue;const scale=p.s||p.scale||1,h=Math.max(2,Math.min(18,scale*.7));ctx.strokeStyle=night?'#9cc3a680':'#9aac63';ctx.lineWidth=.8;for(let k=-1;k<=1;k++){ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.quadraticCurveTo(p.x+k*h*.2,p.y-h*.7,p.x+k*h*.4,p.y-h);ctx.stroke();}}
}
function courseDetails(ctx,project,{length=350,width=30,terrain='woodland',landmark:kind='clubhouse',center=()=>0,height=()=>0,night=false,hazards=[]}={}){
 // A path, trees and distant architecture provide fixed scale and camera parallax.
 let previous=null;for(let x=length+40;x>=0;x-=5){let y=center(x)-width-7;for(const o of hazards){if(o.y>=center(o.x))continue;const reach=o.rx+14,dx=Math.abs(x-o.x);if(dx<reach){const outer=o.y-Math.sqrt(1-(dx/reach)**2)*(o.ry+8);y=Math.min(y,outer);}}const p=project(x,y,height(x,y)+.03);if(p&&previous){ctx.strokeStyle=night?'#65838b':'#b3b395';ctx.lineWidth=Math.min(20,Math.max(.5,(p.s||p.scale||1)*2));ctx.beginPath();ctx.moveTo(previous.x,previous.y);ctx.lineTo(p.x,p.y);ctx.stroke();}previous=p;}
 const bx=length+32,by=center(bx)-width-24,p=project(bx,by,height(bx,by));if(p)landmark(ctx,p,Math.min(175,(p.s||p.scale||1)*17),kind,night);
 if(terrain==='coastal')for(let i=0;i<9;i++){const x=length*.22+i*length*.11,y=center(x)+(i%2?1:-1)*(width+15),p=project(x,y,height(x,y));if(p&&p.x>-100&&p.x<1500)palm(ctx,p.x,p.y,Math.min(150,(p.s||p.scale||1)*(6+i%3)),i);}
}
function grass(ctx,project,start,end,half,center=()=>0,height=()=>0,night=false){
 ctx.lineWidth=.65;for(let i=0;i<390;i++){const x=Math.floor(start/4)*4+(i%65)*Math.max(2,(end-start)/65),seed=Math.floor(x*13)+Math.floor(i/65)*79,y=center(x)+Math.sin(seed*7.13)*(half-1),z=height(x,y)+.035,a=project(x,y,z),b=project(x+.12,y+.045,z+.025);if(!a||!b||a.y<0||a.y>1600||a.x< -5||a.x>1600)continue;ctx.strokeStyle=i%3===0?(night?'#bcf4ca19':'#d0f1a62e'):(night?'#051f3425':'#124b2b26');ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
}
function patchDetail(ctx,project,x,y,rx,ry,kind,height=()=>0){
 // Every mark is inside the real elliptical hazard, never across a bank or a green.
 const water=kind==='water';for(let i=0;i<(water?28:100);i++){const a=i*2.399,rr=Math.sqrt((i+.5)/(water?28:100))*.84,xx=x+Math.cos(a)*rx*rr,yy=y+Math.sin(a)*ry*rr,z=height(xx,yy)+.065,p=project(xx,yy,z);if(!p)continue;const q=project(xx+Math.min(rx*.05,.5),yy,z);if(!q)continue;ctx.strokeStyle=water?(i%3?'#c7ffff55':'#082e5538'):(i%3?'#87642f30':'#fff5d780');ctx.lineWidth=water?1:.8;ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(q.x,q.y);ctx.stroke();}
}
let grain;
function texture(ctx,w,H,top){
 if(typeof document==='undefined'||!ctx.createPattern)return;
 if(!grain){const tile=document.createElement('canvas');tile.width=tile.height=128;const g=tile.getContext('2d');if(!g)return;let seed=1839;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<2000;i++){g.fillStyle=i%2?'#d7f2c0':'#072f35';g.globalAlpha=.035;g.fillRect(Math.floor(random()*128),Math.floor(random()*128),1,1);}grain=tile;}
 const pattern=ctx.createPattern(grain,'repeat');if(!pattern)return;ctx.save();ctx.fillStyle=pattern;ctx.fillRect(0,top,w,H-top);ctx.restore();
}
function ball(ctx,p,r=4){ctx.fillStyle='#082c4050';ctx.beginPath();ctx.arc(p.x+.6,p.y+1,r+.8,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f5fff9';ctx.beginPath();ctx.arc(p.x,p.y,r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#a9c8c5';ctx.beginPath();ctx.arc(p.x+r*.28,p.y+r*.33,r*.28,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(p.x-r*.27,p.y-r*.3,r*.35,0,Math.PI*2);ctx.fill();}
return{clipNear,sky,tree,grass,patchDetail,texture,ball,landmark,palm,shoreline,courseDetails};});
