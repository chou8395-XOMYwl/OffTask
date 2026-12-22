const Art=(()=>{
const ink='#50334a',cream='#fff7db',pi=Math.PI,tw=pi*2
let c,t,background,key
function group(x,y,k,angle,fn){c.save();c.translate(x,y);c.scale(k,k);c.rotate(angle);fn();c.restore()}
function paint(fill,edge,w){if(fill){c.fillStyle=fill;c.fill()}if(edge){c.lineWidth=w||1.8;c.strokeStyle=edge;c.stroke()}}
function oval(x,y,w,h,col,edge,l){c.beginPath();c.ellipse(x,y,w,h,0,0,tw);paint(col,edge,l)}
function box(x,y,w,h,r,col,edge,l){c.beginPath();c.roundRect(x,y,w,h,r);paint(col,edge,l)}
function line(points,col,w,fill){c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);paint(fill,col,w)}
function word(v,x,y,size,col=cream,border=ink){c.textAlign='center';c.textBaseline='middle';c.font='900 '+size+'px system-ui';c.strokeStyle=border;c.lineWidth=3.4;c.strokeText(v,x,y);c.fillStyle=col;c.fillText(v,x,y)}
function star(x,y,k,col){group(x,y,k,0,()=>line([0,-6,1.6,-1.6,5,0,1.6,1.6,0,6,-1.6,1.6,-5,0,-1.6,-1.6,0,-6],null,0,col))}
function flower(x,y,k,col){group(x,y,k,t*.15,()=>{for(let i=0;i<5;i++){c.rotate(tw/5);oval(0,-4,3,4,col)}oval(0,0,3,3,'#ffc747')})}
const coats=['','#fff5df','#ffb38a','#f9a8c9','#84e1bc','#b9a0ff']
function friend(n,x,y,k=1,phase=0){
 const col=coats[n],bob=Math.sin(t*4+phase)
 group(x,y+bob*1.1*k,k,.045*bob,()=>{
  if(n>=3)for(let i of [-1,1])group(i*13,4,1,i*.84,()=>{oval(0,0,6,11,n===5?'#7a69d6':'#5ccc8e',ink);oval(0,-3,2,5,'#ffffff7a')})
  for(let i of [-1,1]){
   oval(8*i,12,5,3.5,col,ink)
   group(i*10,-9,1,i*(.42+.08*bob),()=>{
    if(n===2||n===5)line([-7,4,0,-12,7,4,-7,4],ink,2,col)
    else oval(0,-1,5.2,n===3?11:7.5,col,ink)
    oval(0,-2,2.6,n===3?7:4,'#ff97a2')
   })
  }
  oval(0,1,16,14,col,ink)
  oval(0,6,12,8,'#fff9e5')
  for(let i of [-1,1]){
   oval(i*10,5,3.3,1.85,'#ff94a3')
   if((t+phase)%3.6<.14)line([i*6-2,1,i*6+2,1],ink,1.7)
   else {oval(i*6,1,2.4,3.1,ink);oval(i*6-.65,-.2,.97,1.1,'white')}
   oval(i*9,11,3.6,2.9,col,ink,1.1)
  }
  c.beginPath();c.moveTo(-3,5);c.quadraticCurveTo(-1.5,8,0,5);c.quadraticCurveTo(1.5,8,3,5);paint(null,ink,1.35)
  if(n>=4){
   line([-9,-12,-10,-20,-5,-17,0,-23,5,-17,10,-20,9,-12,-9,-12],ink,1.5,'#ffd356')
   oval(0,-16,2,2,'#fb657d')
  }else if(n===3)flower(8,-11,.82,'#fff5ea')
  else for(let i of [-1,1])group(3.5*i,-15,1,i*.97,()=>{oval(0,0,3.3,6,i>0?'#9add63':'#59c982',ink,1.45);oval(-1,-1,1,3,'#e3fda0')})
 })
}
function token(role,x,y,k=1){
 const r=Bloom.roles[role]
 group(x,y,k,0,()=>{
  oval(0,0,10,10,r.color,'#fffbea',1.8)
  if(role===1)line([-6,-5,7,0,-6,5,-3,0,-6,-5],null,0,cream)
  if(role===2)star(0,0,1.35,cream)
  if(role===4){for(let i=0;i<3;i++){c.rotate(pi/3);line([0,-7,0,7],cream,1.7)}}
  if(role===5){line([-6,-3,3,-3,5,-5],cream,2);line([-5,1,6,1,3,5],cream,2)}
  if(role===6){line([-5,0,5,0],cream,3);line([0,-5,0,5],cream,3)}
  if(role===3){for(let i=0;i<4;i++){c.rotate(pi/4);line([0,-6,0,6],cream,2.2)}}
 })
}
function specialist(role,x,y,k=1){
 if(!role)return
 group(x,y,k,0,()=>{
  if(role===6)for(const i of [-1,1])group(i*16,-5,1,i*.55,()=>oval(0,0,6,10,'#c2f6ff',ink))
  friend([0,2,5,3,1,4,2][role],0,0,1,role)
  if(role===1){
   line([-15,-9,-3,-23,15,-9,-15,-9],ink,1.6,'#5bcded')
   line([-16,-9,16,-9],ink,3)
   star(2,-14,.65,cream)
  }else if(role===2){
   line([-16,-10,0,-27,7,-24,14,-10,-16,-10],ink,1.6,'#8c58de')
   box(-17,-12,34,5,2,'#cbafff',ink,1.5);star(3,-19,.7,'#ffe694')
  }else if(role===4){
   oval(0,-13,14,9,'#79cefa',ink);oval(0,-23,4,4,'white',ink)
   box(-16,-14,32,7,3,'#e2ffff',ink);star(0,-14,.9,'#2295cf')
   for(const i of [-1,1])oval(15*i,-6,4,6,'#6bd0f7',ink)
  }else if(role===5){
   line([-17,-10,-14,-20,2,-22,16,-13,9,-9,-17,-10],ink,1.7,'#64cc79')
   group(5,-19,1,.7,()=>oval(0,0,4,10,'#e4ffae',ink))
   line([-14,-11,13,-14],'#286f59',3)
  }else if(role===6){
   oval(0,-12,13,8,'#ffd450',ink)
   for(const i of [-1,1]){
    line([5*i,-8,5*i,-17,10*i,-24],ink,3)
    oval(10*i,-23,3,3,'#ffd450',ink)
   }
  }else{
   oval(0,-12,13,7,'#fc7758',ink);oval(0,-20,4,4,'#ffdd61',ink)
   oval(-5,-14,4,1.5,'#fff1b4')
  }
  token(role,-13,10)
 })
}
function foe(e,s){
 const {x,y,boss}=e,wig=Math.sin(e.d*.002)
 group(x,y+wig*2,boss?1.32:e.kind==="mini"?.59:.88,wig*.09,()=>{
  const col=e.flash>s.t?'white':e.kind==='mini'?'#ff9acf':Bloom.traits[e.kind]?.color||['','#ba9bff','#65c1e9','#fa8799'][e.w]
  for(let i of [-1,1]){oval(i*8,11+i*wig*2,5,3,ink);group(i*12,-6,1,i*.6,()=>oval(0,0,4,8,col,ink))}
  box(-15,-13,30,27,12,col,ink,2)
  oval(-6,-8,4,2,'#ffffff8a')
  for(let i of [-1,1]){oval(i*6,2,3,3.7,cream);oval(i*5,2,1.6,2.6,ink);line([i*3,-1,i*9,-4],ink,2)}
  oval(0,8,3,2,ink)
  if(e.kind==='hop')for(const i of [-1,1])group(i*8,-14,1,i*.24,()=>{
   oval(0,-2,4,9,(s.t-e.tick)%96>=59?'#fffcc0':col,ink);oval(0,-2,2,5,'#ff8998')
  })
  if(e.kind==='heal'){
   box(-11,-19,22,11,4,'white',ink);line([-4,-14,4,-14],'#fd536f',3);line([0,-18,0,-10],'#fd536f',3)
  }
  if(e.kind==='split')for(const i of [-1,1]){
   oval(i*9,-12,7,6,'#ffd1eb',ink)
   for(const j of [-2,2])oval(i*9+j,-12,1,2,ink)
  }
  if(boss)line([-12,-11,-15,-21,-7,-17,0,-24,7,-17,15,-21,12,-11,-12,-11],ink,2,'#ffc842')
 })
 if(e.role){
  if(e.role===1)for(const side of [-1,1])group(x+side*14,y-4,1,side*wig*.5,()=>oval(0,0,7,4,'white','#126eaa'))
  if(e.role===2)star(x,y-11,1.15,'#f7d8ff')
  if(e.role===3)box(x-14,y-14,28,7,3,'#ffb55f',ink,1.5)
  token(e.role,x-13,y+8,.95)
 }
 if(e.dashing)for(const i of [-1,1])line([x+i*15,y-6,x+i*19,y,x+i*15,y+6],'#fff4a2',3)
 if(e.frozen>s.t)box(x-17,y-17,34,34,9,'#8de9ff89','#fff',2)
 if(e.slow>s.t)oval(x,y+13,15,4,null,'#9453df',2)
 word(e.hp,x,y-(boss?36:e.kind==="mini"?12:e.kind?26:19),boss?16:13)
}
function wand(u){
 const r=u.role?Bloom.stats[u.n][0]:Bloom.radius(u),arms=Bloom.stats[u.n][2]
 for(let j=0;j<arms;j++)group(u.x,u.y,1,u.angle*pi/180+j*tw/arms,()=>{
  c.beginPath();c.arc(0,0,r,-.58,0);c.lineTo(0,0);paint('#fffab245')
  line([0,0,r-5,0],ink,6);line([0,0,r-5,0],'#ffdc82',3)
  if(u.n<=2){oval(r-6,0,9,5,'#42c486',ink);line([r-12,0,r-3,0],'#d9ff86',2)}
  else if(u.n===3)flower(r-5,0,1.12,u.branch===1?'#ff666e':'#fff1fb')
  else{oval(r-4,0,8,8,u.n===4?'#ff9574':'#8962dc',ink);star(r-4,0,1.2,'#fffdb4')}
 })
}
const palettes=[['#a1d778','#83bf6a','#609f5a','#ffdfa1'],['#ffcca7','#f1aa98','#d98980','#ffedbc'],['#9be2dd','#72c9c4','#52aead','#fff0c6'],['#f2d976','#e5be60','#c69a54','#ffedbe'],['#b4a3dd','#968ac9','#7767ac','#ffd6c2']]
function ground(s,drag){
 const [base,tile,shade,road]=palettes[s.theme]
 box(0,0,390,570,26,shade)
 box(0,0,390,565,26,base)
 for(let i=0;i<70;i++){
  if(s.path.includes(i))continue
  const {x,y}=Bloom.xy(i),u=s.units[i],valid=drag&&i!==drag.i&&(!u||!drag.role&&!u.hp&&(u.role?drag.n===1&&u.n<3:u.n===drag.n&&u.n<4))
  box(x-23,y-21,46,46,11,shade)
  box(x-23,y-23,46,45,11,valid?'#fff9ab':tile,valid?'white':'#ffffff47',valid?2:1)
  if(!u){
   line([x-4,y+1,x+4,y+1],'#ffffff60',3);line([x,y-3,x,y+5],'#ffffff60',3)
   if(i%3===0)flower(x+14,y-13,.48,'#fff5b9')
  }
 }
 for(const route of s.routes){
 const coords=route.flatMap(i=>{const {x,y}=Bloom.xy(i);return [x,y]})
 line(coords,shade,52);line(coords,'#dfaa72',48);line(coords,road,44)
 for(let i=1;i<route.length;i++){
  const {x,y}=Bloom.xy(route[i]),prev=Bloom.xy(route[i-1])
  oval(x+12,y+10,3,2,'#bd734138');oval(x-10,y-9,2,2,'#bd734138')
  if(i%3===1)group(x,y,1,Math.atan2(y-prev.y,x-prev.x),()=>line([-4,-6,3,0,-4,6],'#d481456e',4))
 }
 }
 for(let i=0;i<28;i++){
  const x=16+i*31%357,y=i%2?552:11
  oval(x,y,11,7,shade);oval(x,y-3,8,6,tile)
  if(i%3)flower(x,y-4,.75,i%2?'#fff4e8':'#ff91ab')
 }
 const home=Bloom.xy(s.routes[0].at(-1))
 group(home.x,home.y,1,0,()=>{
  box(-17,-6,34,25,6,cream,ink);box(-7,1,14,18,6,'#ab664e',ink)
  box(-24,-23,48,23,11,'#fa7776',ink)
  oval(0,-14,5,5,cream);oval(15,-11,3,3,cream);oval(-15,-11,3,3,cream)
 })
 for(const route of s.routes){const start=Bloom.xy(route[0]);oval(start.x,start.y,21,21,shade,ink);oval(start.x,start.y+3,17,16,'#523c58')}
}
function draw(canvas,s,drag,fx,time){
 c=canvas.getContext('2d');t=time;c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,390,570);c.lineJoin=c.lineCap='round'
 const version=s.routes.join('/')+'-'+s.units.map(u=>u?.n||0).join('')
 if(drag)ground(s,drag)
 else{
  if(key!==version){
   const ctx=c
   background??=document.createElement('canvas')
   background.width=780;background.height=1140
   c=background.getContext('2d');c.scale(2,2);c.lineJoin=c.lineCap='round'
   ground(s,null);key=version;c=ctx
  }
  c.drawImage(background,0,0,390,570)
 }
 if(s.routes.length>1&&s.queue.length){
  const next=s.queue[0],p=Bloom.xy(s.routes[next.lane][0])
  oval(p.x,p.y,22+2*Math.sin(t*8),22+2*Math.sin(t*8),null,'#fff68e',3)
  if(next.tick>s.t+12)word('NEXT',p.x,p.y,12)
 }
 for(const u of s.units)if(u?.role===6){
  const r=Bloom.radius(u)
  oval(u.x,u.y,r,r,'#ffe03832','#ffe275',2.2)
  for(let i=0;i<6;i++)star(u.x+Math.cos(t+i*1.047)*r,u.y+Math.sin(t+i*1.047)*r,.83,'#fff5b9')
 }
 for(const u of s.units)if(u&&!u.hp)wand(u)
 for(const f of fx)if(f.targets){
  const age=(t-f.t)/.38
  if(age<0||age>1)continue
  const col=Bloom.roles[f.role].color,p=f.targets[0]
  c.globalAlpha=1-age
  const path=[f.x,f.y,...(f.role===2?f.targets:[p]).flatMap(q=>[q.x,q.y])]
  line(path,col,5);line(path,cream,2)
  if(f.role===1&&f.targets.length>1){
   const q=f.targets[1];line([f.x,f.y,q.x,q.y],col,5);line([f.x,f.y,q.x,q.y],cream,2)
  }
  if(f.role===4){
   for(const q of f.targets){oval(q.x,q.y,17+age*14,17+age*14,'#dfffffa1','white',2);token(4,q.x,q.y)}
  }else if(f.role===5){
   for(let i=-1;i<=1;i++)oval(p.x+i*11,p.y,10+age*12,10+age*12,null,'#f3ffdf',3)
  }else if(f.role===3){const blast=f.branch===0?104:72;oval(p.x,p.y,blast*age,blast*age,'#ffd46e85',col,4);star(p.x,p.y,4,'#fff3ac')}
  else if(f.role===2){for(const q of f.targets)star(q.x,q.y,2,'white')}
  else token(1,f.x+(p.x-f.x)*age,f.y+(p.y-f.y)*age,.76)
  c.globalAlpha=1
 }
 for(const e of s.enemies)foe(e,s)
 for(const u of s.units)if(u){
  const {x,y,hp,n}=u
  oval(x,y+14,18,5,'#43355538')
  if(hp){
   const age=s.t-u.born
   if(age<45){
    c.globalAlpha=1-age/45
    oval(x,y,24+age*.35,24+age*.35,'#dbfcff65','white',3)
    c.globalAlpha=1
   }
   box(x-22,y-22,44,45,12,null,'#ecffff',2+Math.sin(t*5))
   box(x-20,y-20,40,41,10,'#92eafa','#4d8ca1',2)
   friend(1,x,y,.81,u.i)
   box(x-19,y-19,38,38,9,'#97e7ff87','white',1.7)
   line([x-14,y+5,x+5,y-14],'#ffffff82',5);star(x-15,y-14,1,'white');star(x+17,y-16,1+.5*Math.sin(t*6),'#fffdbe')
   word(hp,x,y+13,14)
  }else{
   if(u.bonus)oval(x,y,20,20,null,"#ffe24f",4)
   if(u.role)specialist(u.role,x,y);else friend(n,x,y,n>=4?1.19:1,u.i)
   if(u.branch!=null){
    star(x-13,y-16,1.24,u.branch?'#ff7777':'#adfaff')
    if(u.final!=null)star(x+14,y-16,1.24,u.final?'#ff7777':'#adfaff')
   }
   oval(x+13,y+13,9,9,n>=4?'#894699':'#346454',cream,1.6);word(n,x+13,y+13,12,cream,'transparent')
  }
 }
 if(drag){oval(drag.x,drag.y,Bloom.radius(drag),Bloom.radius(drag),'#ffffff24','#fff7ab');if(drag.role)specialist(drag.role,drag.x,drag.y-8,1.28);else friend(drag.n,drag.x,drag.y-10,1.35)}
 for(const f of fx){if(f.targets)continue;const age=t-f.t;if(age<0||age>.6)continue;c.globalAlpha=1-age/.6
  for(let i=0;i<7;i++)star(f.x+Math.cos(i*2.4)*age*66,f.y+Math.sin(i*2.4)*age*62-22*age,.85,f.color)
  if(f.msg)word(f.msg,Math.max(64,Math.min(326,f.x)),Math.max(23,f.y-23-age*33),16)
  c.globalAlpha=1
 }
}
function icon(canvas,e){
 c=canvas.getContext('2d');t=0;c.setTransform(2,0,0,2,0,0);c.lineCap=c.lineJoin='round'
 c.clearRect(0,0,52,56)
 foe({...e,x:26,y:34,hp:'',d:0},{t:0})
}
function lesson(canvas,key,seconds){
 c=canvas.getContext('2d');t=seconds;c.setTransform(2,0,0,2,0,0);c.lineCap=c.lineJoin='round'
 const phase=(seconds%3.6)/3.6,step=Math.min(1,phase*1.6),cast=phase>.48
 const role=Number(key)||0,now=Math.floor(phase*96)
 box(0,0,300,136,18,'#96d47b')
 for(let i=0;i<5;i++)box(8+i*58,71,52,54,10,'#75ba66','#ceee95')
 function jelly(x,kind='',opts={}){
  foe({x,y:40,d:t*2200,tick:0,kind,w:2,hp:'',...opts},{t:now})
 }
 if(key==='sprout'){
  const x=34+116*step
  if(phase<.63){friend(1,150,71,1.45);friend(1,x,71-14*Math.sin(step*pi),1.4)
   oval(x+12,90,9,9,'#ffffff90','white',2)
   for(let i=0;i<3;i++)star(75+i*20,70,1,'#fff7ad')
  }else{friend(2,150,68,2);for(let i=0;i<8;i++)star(150+52*Math.cos(i*pi/4),68+48*Math.sin(i*pi/4),1.4,cream)}
  word(phase<.63?'Drag matches together':'Level 2!',150,19,16);return
 }
 box(0,15,300,49,12,'#ffdfa1','#dda473',2)
 if(role){
  const x=215-82*Math.min(phase,.48)
  if(role===6){
   oval(139,88,82,82,'#ffdf5444','#ffe377',3)
   specialist(6,139,94,1.38);friend(2,204,95,1.25)
   star(216,72,1.6,'#fff5a2');jelly(270-phase*164)
   if(cast)line([204,88,270-phase*164,40],'#fff17a',4)
   word('+ Damage',60,97,15);return
  }
  specialist(role,110,99,1.35)
  const col=Bloom.roles[role].color
  const target=role===5&&cast?x+72*Math.min(1,(phase-.48)*5):x
  const xs=[target]
  if([2,3,4].includes(role))xs.push(x-55,x+55)
  if(cast){
   for(const q of xs)line([110,93,q,40],col,4)
   if(role===3){const r=62*Math.min(1,(phase-.48)*5);oval(x,40,r,r,'#ff83667a',cream,3)}
   if(role===5)line([x+13,40,target,40],cream,4)
  }
  for(const q of xs)jelly(q,'',{role:role<=3&&q===x?role:0,frozen:cast&&role===4?100:0})
  word(role<=3?'Match badges':role===4?'Freeze groups':'Push back',219,99,15);return
 }
 const sprint=phase>.58
 if(key==='split'&&cast){
  jelly(154-phase*108,'mini');jelly(176+phase*78,'mini');star(154,42,2,'#fff')
 }else if(key==='heal'){
  jelly(239-100*phase,'heal');jelly(173-100*phase,'',{hp:cast?8:4})
  if(cast)word('+4',187-phase*100,19,14,'#a3ffa3')
 }else{
  const boss=['rage','boss'].includes(key)
  jelly(256-phase*115-(sprint&&key!=='boss'?(phase-.58)*218:0),key,{boss,dashing:sprint&&key!=='boss',tick:5})
 }
 word(({split:'Catch both little ones',heal:'Stop the healer first',hop:'Watch for the sprint',rage:'Faster at half health',boss:'Protect all three hearts'})[key],150,98,17)
}
function preview(canvas,s){
 c=canvas.getContext('2d');t=1;c.setTransform(1,0,0,1,0,0);c.lineCap=c.lineJoin='round'
 ground(s,null)
 for(const u of s.units)if(u)friend(1,u.x,u.y,1.2,u.i)
 const p=Bloom.xy(s.routes[0][0]);oval(p.x,p.y,24,24,null,'#fff184',6)
}
function sample(canvas,kind){
 c=canvas.getContext('2d');t=1;c.setTransform(2,0,0,2,0,0);c.lineCap=c.lineJoin='round'
 foe({kind,d:0,x:29,y:37,boss:kind==='rage',hp:''},{t:0})
}
function portrait(canvas,role){
 c=canvas.getContext('2d');t=1;c.setTransform(2,0,0,2,0,0);c.lineCap=c.lineJoin='round'
 specialist(role,32,38,1.32)
}
function hero(canvas,time,n){
 c=canvas.getContext('2d');t=time;c.setTransform(2,0,0,2,0,0);c.clearRect(0,0,300,144);c.lineCap=c.lineJoin='round'
 oval(150,106,121,29,'#cbe889');oval(148,111,105,20,'#a5d27b')
 for(let i=0;i<14;i++)flower(41+i*17,98+Math.sin(i*8)*17,.87,i%2?'#ff8aa1':'white')
 for(let i=0;i<6;i++)star(43+i*42,28+16*Math.sin(i*5),1.25+.32*Math.sin(t*4+i),'#ffb52c')
 friend(2,76,81,1.94,1);friend(3,225,82,1.92,3);friend(n,150,76,2.82,2)
 flower(62,119,1.2,'white');flower(205,123,1.4,'#ff94b2')
}
return {draw,hero,portrait,preview,sample,icon,lesson}
})()
