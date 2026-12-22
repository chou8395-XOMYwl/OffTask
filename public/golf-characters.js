/* Cosmetic golfers share the same articulated rig and never alter shot physics. */
(function(root,factory){const C=factory();if(typeof module==='object')module.exports=C;else root.GolfCharacters=C;})(globalThis,()=>{
const models=[
{id:'classic',name:'Ace',kind:'human',body:'#f2f5e9',legs:'#263d50',skin:'#d9aa7c',accent:'#62d8d2'},
{id:'panda',name:'Panda',kind:'panda',body:'#f5f1e4',legs:'#26303c',skin:'#fff8e8',accent:'#72dbab'},
{id:'knight',name:'Knight',kind:'knight',body:'#bdcbd9',legs:'#5e748e',skin:'#a7b9cb',accent:'#ef6999'},
{id:'cat',name:'Cat',kind:'cat',body:'#e9a85f',legs:'#9a6442',skin:'#f2bd75',accent:'#8ee4dc'},
{id:'dragon',name:'Dragon',kind:'dragon',body:'#75ba9b',legs:'#386d65',skin:'#86d8aa',accent:'#bf91f0'},
{id:'princess',name:'Princess',kind:'princess',body:'#cda4ef',legs:'#8c66b6',skin:'#dca77d',accent:'#f8d873'},
{id:'robot',name:'Robot',kind:'robot',body:'#9eacbd',legs:'#4f647d',skin:'#a6bdcd',accent:'#73f8e2'},
{id:'fox',name:'Fox',kind:'fox',body:'#d77d43',legs:'#573f39',skin:'#ec9c55',accent:'#f5e4c8'},
{id:'astronaut',name:'Astronaut',kind:'astronaut',body:'#e3edf2',legs:'#abbfce',skin:'#344967',accent:'#f5a267'},
{id:'wizard',name:'Wizard',kind:'wizard',body:'#6e6ab5',legs:'#45426f',skin:'#b97b59',accent:'#f3d57d'},
{id:'penguin',name:'Penguin',kind:'penguin',body:'#253d53',legs:'#e4a556',skin:'#24394e',accent:'#f5bf69'},
{id:'ninja',name:'Ninja',kind:'ninja',body:'#34324e',legs:'#25243a',skin:'#b98568',accent:'#f08bad'}];
let chosen='classic';try{const saved=localStorage.getItem('arc-golf-character');if(models.some(m=>m.id===saved))chosen=saved;}catch{}
const current=()=>models.find(m=>m.id===chosen)||models[0];
function select(id){if(!models.some(m=>m.id===id))return false;chosen=id;try{localStorage.setItem('arc-golf-character',id);}catch{}return true;}
function draw(ctx,{id=chosen,x=180,y=328,size=154,angle=0,hands=null,clubhead=null,side=false,club=true}={}){
 if(side){drawCourse(ctx,{id,x,y,size,angle,club});return;}
 const m=models.find(v=>v.id===id)||models[0],k=m.kind;ctx.save();ctx.translate(x,y);ctx.scale(size/154*(side?.78:1),size/154);ctx.translate(-180,-328);
 const oval=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();},poly=(p,c)=>{ctx.fillStyle=c;ctx.beginPath();p.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();},line=(a,b,c,w)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();},rect=(x,y,w,h,r,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();};
 const tip=clubhead||{x:180-140*Math.sin(angle),y:185+140*Math.cos(angle)},grip=hands||{x:180+(tip.x-180)*.34,y:245+(tip.y-245)*.43};
 // Distinct silhouettes: wings, tails, cape, skirt and suit equipment.
 if(k==='dragon'){poly([[160,229],[126,201],[127,249],[148,239],[157,260]],m.accent);poly([[200,229],[234,201],[233,249],[212,239],[203,260]],m.accent);line({x:199,y:274},{x:230,y:301},m.legs,12);poly([[230,301],[234,285],[244,302]],m.accent);}
 if(k==='cat'||k==='fox'){line({x:199,y:272},{x:228,y:289},m.skin,14);line({x:228,y:289},{x:236,y:264},k==='fox'?'#f7e9ce':m.skin,13);}
 if(k==='knight'||k==='wizard')poly([[154,218],[145,307],[211,307],[206,218]],k==='knight'?'#944967':'#454377');
 if(k==='astronaut')rect(145,221,70,58,12,'#8da1b2');
 line({x:167,y:276},{x:156,y:325},m.legs,k==='penguin'?16:13);line({x:193,y:276},{x:207,y:325},m.legs,k==='penguin'?16:13);
 oval(150,328,14,4,k==='penguin'?m.accent:'#eff2e5');oval(212,328,14,4,k==='penguin'?m.accent:'#eff2e5');
 if(['princess','wizard'].includes(k))poly([[156,216],[203,216],[217,312],[144,312]],m.body);
 else if(['panda','penguin'].includes(k)){oval(180,251,32,41,m.body);oval(180,256,23,29,k==='panda'?'#fff8e8':'#f4f2dd');}
 else{poly([[151,216],[170,212],[191,212],[210,216],[198,278],[162,278]],m.body);poly([[162,222],[180,230],[197,222],[191,269],[171,269]],k==='knight'?'#e0e6ed':m.body);}
 if(k==='robot'){rect(165,235,30,25,4,'#324458');oval(180,247,7,7,m.accent);}
 if(k==='knight'){line({x:180,y:225},{x:180,y:273},'#7e93a6',2);line({x:164,y:248},{x:196,y:248},'#7e93a6',2);}
 if(k==='astronaut'){rect(166,235,28,22,4,'#648299');oval(175,244,3,3,m.accent);line({x:184,y:243},{x:190,y:243},'#75efe1',2);}
 if(k==='princess'){poly([[176,223],[184,223],[180,232]],m.accent);poly([[160,274],[200,274],[209,310],[153,310]],'#bd8ce7');}
 if(k==='wizard'){for(const [x,y]of[[166,243],[190,278],[162,296]])poly([[x,y-5],[x+2,y-1],[x+6,y],[x+2,y+2],[x,y+6],[x-2,y+2],[x-6,y],[x-2,y-1]],m.accent);}
 line({x:180,y:201},{x:180,y:216},m.skin,10);
 if(['cat','fox','dragon'].includes(k)){poly([[163,185],[158,163],[175,177]],m.skin);poly([[186,177],[203,163],[197,187]],m.skin);}
 if(k==='panda'){oval(164,176,8,8,m.legs);oval(196,176,8,8,m.legs);}
 if(k==='princess')oval(180,192,22,26,'#6b4849');
 if(k==='robot')rect(159,171,42,38,9,m.skin);else oval(180,191,k==='panda'?22:k==='dragon'?21:17,k==='penguin'?23:20,m.skin);
 if(k==='panda'){oval(170,190,6,8,m.legs);oval(190,190,6,8,m.legs);oval(170,189,2,2,'#fff');oval(190,189,2,2,'#fff');oval(180,201,4,3,m.legs);}
 else if(k==='knight'){rect(160,173,40,35,8,m.skin);rect(162,186,36,8,3,'#283e51');line({x:180,y:186},{x:180,y:207},'#e5edf0',3);poly([[177,173],[178,157],[190,150],[193,160],[185,174]],m.accent);}
 else if(k==='astronaut'){oval(180,190,24,25,'#e3edf2');oval(180,189,19,19,'#29455b');oval(174,181,7,4,'#74c7d6');}
 else if(k==='ninja'){rect(160,173,40,36,14,m.body);rect(163,184,34,9,3,m.skin);line({x:162,y:179},{x:198,y:179},m.accent,5);poly([[197,178],[219,185],[204,190]],m.accent);}
 else if(k==='robot'){rect(164,180,32,16,4,'#233c50');oval(172,187,3,3,m.accent);oval(189,187,3,3,m.accent);line({x:180,y:171},{x:180,y:163},'#b8cad3',2);oval(180,160,4,4,m.accent);}
 else if(k==='penguin'){oval(173,193,10,15,'#f4f2dd');oval(187,193,10,15,'#f4f2dd');poly([[174,199],[186,199],[180,206]],m.accent);}
 else if(k==='dragon'){oval(180,203,17,9,'#b3e3aa');poly([[161,174],[164,159],[173,173]],'#f8da8b');poly([[187,173],[196,159],[199,175]],'#f8da8b');oval(174,201,2,2,'#386d65');oval(186,201,2,2,'#386d65');}
 else if(k==='cat'||k==='fox'){oval(180,202,12,8,'#f7e6cb');poly([[176,198],[184,198],[180,202]],'#8a4e58');for(const side of[-1,1])for(const dy of[-3,3])line({x:180+side*11,y:201},{x:180+side*27,y:201+dy},'#563b3a',1);}
 if(!['panda','robot','astronaut','knight'].includes(k)){oval(173,190,2,3,'#172835');oval(187,190,2,3,'#172835');}
 if(k==='human'){oval(180,177,19,9,'#203749');oval(186,183,20,4,'#203749');}
 if(k==='princess'){poly([[164,177],[160,162],[172,168],[180,156],[188,168],[200,162],[196,177]],m.accent);oval(180,168,3,4,'#ee8ba7');}
 if(k==='wizard'){poly([[155,180],[178,141],[198,180]],m.body);oval(178,180,26,4,m.accent);poly([[180,199],[194,205],[180,224],[167,205]],'#ecede6');}
 if(k==='penguin'||k==='cat'||k==='fox')line({x:162,y:215},{x:199,y:215},k==='penguin'?'#e58595':m.accent,6);
 const left={x:161+(grip.x-180)*.45,y:250+(grip.y-269)*.3},right={x:200+(grip.x-180)*.45,y:250+(grip.y-269)*.3},arm=['panda','penguin'].includes(k)?m.legs:m.body;
 line({x:157,y:228},left,arm,10);line(left,grip,['human','princess','wizard'].includes(k)?m.skin:arm,7);line({x:203,y:228},right,arm,10);line(right,grip,['human','princess','wizard'].includes(k)?m.skin:arm,7);
 if(club){line(grip,tip,'#e2eee6',2.5);oval(tip.x,tip.y,6,3,m.accent);}oval(grip.x,grip.y,5,5,'#f4f4e9');ctx.restore();
}
function drawCourse(ctx,{id=chosen,x=180,y=328,size=154,angle=0,club=true}={}){
 const m=models.find(v=>v.id===id)||models[0],k=m.kind,back=Math.max(0,Math.min(1,angle/2.7)),through=Math.max(0,Math.min(1,-angle/1.5));
 ctx.save();ctx.translate(x,y);ctx.scale(size/154,size/154);
 const ell=(x,y,rx,ry,c)=>{ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();};
 const line=(x,y,xx,yy,c,w)=>{ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(xx,yy);ctx.stroke();};
 const poly=(points,c)=>{ctx.fillStyle=c;ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fill();};
 ell(0,1,35,5,'#072d2455');
 // Feet lie across the target line, hips turn through, shoulders lean toward the ball.
 line(-6,-65,-20,-34,m.legs,13);line(-20,-34,-24,-4,m.legs,12);
 line(5,-65,14,-32,m.legs,13);line(14,-32,24-through*15,-4,m.legs,12);
 ell(-25,-2,13,4,'#edf1e5');ell(25-through*15,-2,12,4,'#edf1e5');
 if(k==='dragon'){poly([[-9,-112],[-42,-129],[-29,-85],[-9,-82]],m.accent);line(-9,-67,-42,-35,m.legs,8);}
 if(k==='cat'||k==='fox')line(-11,-65,-37,-48,m.skin,10);
 if(['knight','wizard','princess'].includes(k))poly([[-21,-119],[-30,-56],[10,-61],[8,-112]],m.body);
 poly([[-20,-117],[1,-125],[25,-105],[6,-62],[-15,-65]],m.body);
 line(10,-127,12,-115,m.skin,8);
 // Rear/profile head: a narrow visible cheek looks down at the ball, never at the camera.
 ell(8,-138,16,19,m.skin);ell(1,-143,13,17,['human','princess','wizard'].includes(k)?'#263342':m.body);
 if(['cat','fox','dragon'].includes(k)){poly([[-7,-150],[-12,-170],[5,-155]],m.skin);poly([[11,-154],[18,-169],[22,-148]],m.skin);}
 if(k==='panda'){ell(-4,-157,7,7,m.legs);ell(18,-154,6,6,m.legs);ell(20,-138,4,7,m.legs);}
 if(k==='ninja'){ell(8,-140,17,19,m.body);line(-7,-151,23,-147,m.accent,5);poly([[-8,-150],[-30,-140],[-14,-138]],m.accent);}
 if(k==='knight'){ell(8,-138,17,20,m.skin);line(20,-149,24,-133,'#2b4251',4);poly([[2,-157],[3,-175],[16,-174],[12,-157]],m.accent);}
 if(k==='astronaut'){ell(8,-140,21,23,m.body);ell(21,-139,6,16,'#294b60');}
 if(k==='robot'){ell(8,-139,17,20,m.skin);line(22,-149,25,-133,m.accent,4);line(2,-159,0,-168,m.skin,3);}
 if(k==='human'){ell(5,-153,18,8,'#203749');line(7,-148,29,-145,'#203749',5);}
 if(k==='wizard')poly([[-13,-153],[0,-184],[26,-150]],m.body);
 if(k==='princess')poly([[-6,-157],[-10,-171],[0,-164],[7,-176],[13,-163],[22,-167],[21,-153]],m.accent);
 if(k==='penguin')poly([[20,-138],[31,-133],[20,-127]],m.accent);
 const hx=22-back*35-through*35,hy=-78-back*54-through*65,arm=['human','princess','wizard'].includes(k)?m.skin:m.body;
 line(-7,-109,9-back*35,-91-back*22,arm,8);line(9-back*35,-91-back*22,hx,hy,arm,7);
 line(18,-105,29-back*28,-90-back*27,arm,8);line(29-back*28,-90-back*27,hx,hy,arm,7);ell(hx,hy,4,5,'#f4f5e9');
 if(club){const tx=46-back*91-through*52,ty=-4-back*168-through*165;line(hx,hy,tx,ty,'#dceae6',2);line(tx-2,ty,tx+7,ty-2,m.accent,4);}
 ctx.restore();
}
function mount(){const host=document.getElementById('golf-character-picker');if(!host)return;host.innerHTML='<div class="golfer-choice"><canvas width="170" height="190" aria-hidden="true"></canvas><div><span class="hub-kicker">YOUR GOLFER</span><h2 id="chosen-golfer"></h2><p>12 characters. Same swing. Your style.</p><button id="choose-golfer" type="button">Choose character</button></div></div><dialog id="golfer-dialog"><div class="golfer-dialog-head"><h2>Choose your golfer</h2><button id="close-golfer" type="button">Close</button></div><p>Cosmetic only · same clubs, physics and scoring.</p><div class="golfer-grid"></div></dialog>';
 const dialog=host.querySelector('dialog'),update=()=>{host.querySelector('#chosen-golfer').textContent=current().name;const cv=host.querySelector('canvas'),ctx=cv.getContext('2d');ctx.clearRect(0,0,cv.width,cv.height);draw(ctx,{x:85,y:167,size:133,club:false});host.querySelectorAll('[data-golfer]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.golfer===chosen)));};
 for(const m of models){const b=document.createElement('button');b.type='button';b.dataset.golfer=m.id;b.setAttribute('aria-label',m.name);const cv=document.createElement('canvas');cv.width=150;cv.height=180;cv.setAttribute('aria-hidden','true');draw(cv.getContext('2d'),{id:m.id,x:75,y:159,size:120,club:false});const name=document.createElement('span');name.textContent=m.name;b.append(cv,name);b.onclick=()=>{select(m.id);update();dialog.close();};host.querySelector('.golfer-grid').append(b);}
 host.querySelector('#choose-golfer').onclick=()=>dialog.showModal();host.querySelector('#close-golfer').onclick=()=>dialog.close();update();}
if(typeof document!=='undefined')document.addEventListener('DOMContentLoaded',mount);
return{models,current,select,draw,drawCourse};});
