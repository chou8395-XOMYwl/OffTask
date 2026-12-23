// Silent miniature examples for the ready and Help screens. No timers or game state changes.
(()=>{
 const ink='#391854',gold='#ffeb55',aqua='#66fff5',pink='#ff5499',white='#fff';
 const group=(x,y,html,k=1)=>`<g transform="translate(${x} ${y}) scale(${k})">${html}</g>`;
 const move=(motion,html,vars='')=>`<g class="pd-${motion}" style="${vars}">${html}</g>`;
 const path=(d,fill='none',stroke='none',w=3)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`;
 const oval=(x,y,w,h,c,edge='none',sw=3)=>`<ellipse cx="${x}" cy="${y}" rx="${w}" ry="${h}" fill="${c}" stroke="${edge}" stroke-width="${sw}"/>`;
 const box=(x,y,w,h,c,r=7,stroke='none',sw=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" rx="${r}" stroke="${stroke}" stroke-width="${sw}"/>`;
 const words=(x,y,s,size=18,col=white)=>`<text x="${x}" y="${y}" font-size="${size}" fill="${col}">${s}</text>`;
 const row=(a,fn)=>a.map(fn).join('');
 const star=path('M0 -15 5 -5 16 -4 8 4 10 15 0 9 -10 15 -8 4 -16 -4 -5 -5Z',gold,'#ff9b32');
 const spark=path('M0 -8 2 -2 8 0 2 2 0 8 -2 2 -8 0 -2 -2Z','#fffdbb');
 const glow=move('spark',spark);
 const arrow=path('M-9 -6 0 0 -9 6 M1 -6 10 0 1 6','none',gold,4);
 const lane=(x,end)=>`<path d="M${x} 62H${end}" stroke="#fff8" stroke-width="4" stroke-dasharray="3 10"/>`+group(end,62,arrow,.85);
 const score=(x,y,n)=>group(x,y,move('score',words(0,0,n,22,gold)));
 const shadow=oval(0,21,24,5,'#21054073');
 const cheeks=oval(-12,5,4,2,'#ff96a2')+oval(12,5,4,2,'#ff96a2');
 const eyes=row([-7,7],x=>oval(x,0,2.4,3.8,ink)+oval(x-.5,-1.5,.96,.96,white));
 // Yolk, Nori and a very surprised mole.
 function buddy(k=0){
  const mole=k===2,bird=k===1,base=mole?'#ae643c':bird?'#24528c':'#ffb724',top=mole?'#dc8855':bird?'#448cce':'#ffe462';
  return shadow+oval(-9,17,7,5,'#ff8f29')+oval(9,17,7,5,'#ff8f29')+
   (mole?oval(-14,-14,7,7,base)+oval(14,-14,7,7,base):bird?'':path('M-1 -17 Q-11 -28 -6 -27 T1 -21 Q5 -29 10 -25 L4 -17',top))+
   oval(0,0,21,20,base)+oval(-1,-3,19.5,16.8,top)+oval(-9,-13,5,2,'#fff7')+
   (bird?oval(0,5,16,13,white):mole?oval(0,9,11,8,'#ffe9bc'):'')+
   cheeks+eyes+(mole?box(-4,8,8,5,white,1)+oval(0,5,6,4,'#ff5597'):oval(0,5,6,3,'#ff7626'))+
   row([-18,18],x=>oval(x,9,5,7,base))
 }
 const hero=buddy(),pal=buddy(1);
 const cue=(name,x,y,w,label,c=gold,k=17)=>group(x,y,move(name,
  box(-w/2,-12,w,24,ink,11,c,2)+words(0,6,label,k,c)));
 const streak=path('M-20 -3H3M-12 4H-3','none',aqua,3);
 // Same impact language across the phone lessons. Each example shows the
 // existing action, a tiny squash and a rival visibly outside the target.
 const toss=(x,y,dx,actor=pal,k=.75,lag=0,dy=0)=>group(x,y,
  move('toss',group(0,0,actor,k),'--throw:'+dx+'px;--land:'+dy+'px;--delay:'+lag+'s'));
 const burst=(x,y,lag=0)=>group(x,y,move('burst',
  path('M-13 6L-6 0L-13 -8L-3 -6L1 -16L5 -6L14 -9L9 0L14 9L3 6L-3 13L-6 5Z',gold,white,2)+
  group(-16,-12,spark,.65)+group(15,12,spark,.7),'--delay:'+lag+'s'));
 const racer=(x,y,dist,actor)=>group(x,y,move('rush',actor,'--dist:'+dist+'px'));
 // A bellhop cap, horns and fangs identify the luggage thief.
 const manager=path('M-18 -13L-24 -30L-8 -19 M18 -13L24 -30L8 -19',gold,ink,2)+
  box(-15,-27,30,12,'#fb354d',5,gold)+box(-16,-18,32,5,ink,3,gold)+group(0,-22,star,.23)+
  path('M-9 6h6l-3 7z M3 6h6l-3 7z',white,ink,1);
 const hand=path('M-4 21 -10 13Q-13 7 -8 8L-4 11V0Q-1 -6 2 0V6Q14 5 15 11L13 21Z','#fff8e3',ink,2.5);
 const tap=(x,y)=>group(x,y,move('tap',oval(0,0,11,11,'#ffffff4d',white,2)+hand));
 const tile=(x,y,c,value)=>group(x,y,box(-21,-17,42,41,ink,10)+box(-21,-21,42,40,c,10,white)+box(-16,-18,32,6,'#ffffff4d',4)+words(0,7,value,22));
 const bell=oval(0,0,29,22,'#fff22947',gold)+path('M-19 6 Q-18 -14 0 -14Q18 -14 19 6Z','#ffae0f',gold)+box(-22,5,44,7,'#ff962e',3)+box(-7,-19,14,6,gold,3)+oval(-7,-6,4,3,white);
 const apple=path('M0 -9 C-22 -22 -17 16 -5 13 Q0 11 5 13 C17 16 22 -22 0 -9Z','#ff345f','#ffc0b6',2)+path('M0 -10 Q-14 -22 2 -20 Q9 -20 0 -10','#78f966')+oval(-7,-4,3,4,'#ffe4da');
 const cart=path('M-32 -3H-23L-18 14H20L27 0H-22','#fa4488','#fff1df',3)+row([-12,15],x=>oval(x,19,6,6,ink,white,2));
 // The third pickup automatically pays the bonus.
 // The boosted cart clears space without taking its rival’s fruit.
 function carts(){
  const coin=oval(0,0,13,13,'#ffa806',gold,3)+oval(0,0,9,9,gold)+box(-2,-7,4,14,'#ff9811',2);
  const driver=hero+cart;
  return words(89,19,'3 items = +3',19,gold)+
   path('M25 66H154','none','#fff9',3)+path('M183 0V94','none','#ffffff66',2)+
   group(65,64,move('grocery',group(0,0,apple,.72)))+
   group(108,64,move('grocery',coin,'--lag:.65s'))+
   group(152,64,move('grocery',group(0,0,apple,.72),'--lag:1.33s'))+
   move('values',words(65,42,'+1',16)+words(108,42,'+3',16,gold)+words(152,42,'+1',16))+
   group(25,68,move('cashier',group(0,0,driver,.72)))+
   group(72,58,move('banked',words(0,0,'Bonus +3',19,gold)))+
   box(213,6,77,25,pink,12,white)+words(251,25,'Boost',18)+
   group(281,23,move('press',hand))+
   group(206,69,move('ram',group(0,0,driver,.65)))+
   group(282,69,move('rammed',group(0,0,pal+group(12,0,apple,.74)+cart,.65)))+
   group(225,48,move('profit',words(0,0,'Boing!',16,gold)))
 }
 function deliver(g){
  const bag=g===4;
  const object=bag?group(18,4,box(-6,-18,12,9,ink,3,white)+box(-17,-13,34,29,'#fd536f',6,white)+words(0,7,'★',17)):
   group(20,2,path('M-11 -13H11L7 15H-7Z','#ec468f',white)+path('M-12 -11H12M3 -12L8 -21H14','none',white)+oval(0,-1,5,5,'#ffcb61'));
  return lane(55,215)+group(262,58,bell)+group(231,40,glow)+
   (bag?words(262,23,'Any bell',18,gold):
    words(256,22,'Bell 4',18,gold)+words(262,62,'4',20)+
    group(56,57,move('rush',words(0,30,'4',16,gold),'--dist:183px')))+
   box(17,5,95,25,pink,12,white)+words(64,24,bag?'Ding!':'Sprint',17)+group(105,20,move('hitTap',hand))+
   toss(179,55,37,bag?pal+manager+group(0,9,object,.68):pal,.74,0,-30)+
   racer(40,58,183,group(0,0,hero+object,.88))+burst(162,58)+score(149,25,'+3')
 }
 function meteor(){
  const stone=oval(0,0,14,13,pink,white)+oval(-5,-4,5,4,'#a42466')+oval(6,6,3,3,'#a42466');
  return oval(149,71,50,14,'#ffec492c',gold,4)+oval(261,71,34,11,'#ed1d5666',pink,3)+
   path('M247 66L275 76M247 76L275 66','none',pink,5)+
   toss(188,56,32,pal,.58,.1)+burst(173,59,.1)+group(32,55,move('charge',hero,'--dist:98px'))+
   group(165,47,move('meteor',star))+group(261,52,move('meteor',stone))+
   group(151,61,move('chomp',oval(0,0,61,22,'#fff35450',white,4)))+
   words(64,20,'Chomp!',19,gold)+words(257,20,'Dodge!',17)+score(184,22,'+2')
 }
 function jump(g){
  const cone=path('M-13 4L-3 -23H3L13 4Z','#ff7120',white)+box(-17,3,34,6,'#ff9d1a',3)+box(-7,-12,14,5,white,1);
  const vacuum='<path d="M-73 0H70" stroke="#ff4d72" stroke-width="6" stroke-dasharray="7 7"/>'+oval(0,0,24,10,ink)+oval(0,-6,24,11,'#6877b8',aqua)+oval(0,-9,7,4,'#fa4768');
  const bar=box(-25,-3,50,10,'#ff235e',6,'#ffbbb7',2)+box(-21,-2,41,2,'#fff8');
  const sock=path('M-4 -12H11V1Q8 15 -9 13Q-20 9 -11 2L-4 0Z',pink,white)+box(-7,-17,20,7,white,3);
  const risk=g===3?bar:g===10?vacuum:cone;
  const landing=g!==26;
  const sweeps=g===3?words(246,18,'5 sweeps',16)+
   row([0,1,2,3,4],i=>group(215+i*15,28,move('tick',oval(0,0,4,4,gold,white,1),'--lag:'+i*.47+'s'))):'';
  return sweeps+lane(42,210)+group(140,73,risk)+words(65,23,'Jump!',20,gold)+
   (landing?group(199,55,move('pickup',g===10?sock:star,'--when:.45s'))+
    group(220,74,move('landWave',oval(0,0,44,11,'#ffec482e',gold,4)))+
    toss(255,55,42,pal,.77,.15)+burst(239,63,.15):'')+
   group(30,56,move('jump',group(0,0,hero,.86)))+score(g===3?148:204,23,g===3?'+3':'+1')+(g===10?score(135,38,'+3'):'')
 }
 function bump(){
  const wrap=(p,c)=>oval(0,0,29,29,c,white)+group(0,0,p,.82)+oval(-12,-20,7,3,white);
  return lane(74,122)+words(69,19,'Release',16)+
   words(225,19,'Last intact +5',16,gold)+
   group(43,55,move('shoot',wrap(hero,'#fa3787')))+
   group(184,55,move('bump',wrap(pal,'#2bafe7')))+score(134,22,'+1')
 }
 function mallets(){
  const mallet=box(-3,-29,6,36,'#ffbf56',3,ink)+box(-16,-36,32,18,pink,4,white)+
   row([-17,10],x=>box(x,-38,7,22,gold,3,ink,1.5));
  const ring=oval(0,8,66,24,'#fff0231f',gold,3);
  return group(74,61,move('grocery',star))+
   group(67,24,move('starGain',words(0,0,'+1',21,gold)))+
   group(171,57,move('knocked',group(0,0,pal+group(21,8,mallet,.82),.83)))+
   group(29,58,move('chase',ring+group(0,0,hero,.83)+group(17,6,move('swing',mallet))))+
   box(119,5,86,24,pink,12,white)+words(162,23,'Whack',17)+
   group(197,21,move('press',hand))+
   group(163,57,move('impact',star))+
   group(90,28,move('profit',words(0,0,'+1',21,gold)))+
   group(268,26,move('profit',words(0,0,'Shield!',16,aqua)))
 }
 function claw(s){
  const toy=s.me>=0&&s.me!==s.lead;
  return move('zone',oval(155,71,43,14,'#ffef493d',gold,4))+
   group(155,58,move(toy?'dodge':'lift',hero),.8)+
   group(155,14,move('claw',path('M0 -50V0M-6 1Q-37 17 -17 31 M6 1Q37 17 17 31','none','#b1faff',5)+box(-15,-8,30,18,pink,9,white)+eyes))+
   (toy?words(59,26,'Wake up',17)+words(57,62,'Red? Dash!',16,gold):
    words(54,25,'Steer',17,aqua)+words(54,60,'Grab!',22,gold))+(toy?group(213,58,arrow):score(239,55,'+1'))
 }
 function circuit(){
  return path('M0 65H145Q180 65 200 41T251 26H320','none','#65ffbc',47)+
   path('M0 65H145Q180 65 200 41T251 26H320','none','#43579f',40)+
   '<path d="M0 65H145Q180 65 200 41T251 26H320" stroke="#fff" stroke-width="2" stroke-dasharray="8 9" fill="none"/>'+
   group(119,64,arrow)+
   group(112,63,move('leader',group(-25,0,streak)+group(0,0,box(-16,-6,32,17,'#fc9532',5,white)+oval(-8,-8,8,8,ink,white,2),.84)))+oval(252,26,26,21,'#ffdf1e55',gold,5)+
   group(43,59,move('drive',hero+box(-26,6,52,14,pink,5,white)+oval(-15,20,6,6,ink)+oval(15,20,6,6,ink)),.8)+
   words(90,22,'Draft to refill',16,aqua)+words(242,75,'Gold = Turbo!',17,gold)
 }
 function photo(){
  return lane(54,119)+oval(176,67,49,19,'#ffdd3433',gold,4)+
   path('M118 34V21H138M214 21H234V34M118 68V81H138M214 81H234V68','none',white,4)+
   toss(206,57,73)+group(32,55,move('charge',move('pose',hero),'--dist:144px'))+
   words(59,22,'Pose!',18,gold)+burst(192,51)+group(222,35,move('score',spark))+score(267,25,'+6')
 }
 const pencil=group(0,0,'<g transform="rotate(35)">'+box(-5,-21,10,34,'#ffbc14',2,white)+path('M-5 12H5L0 22Z',white)+box(-5,-22,10,7,pink,2)+'</g>');
 const check=path('M-9 0 -3 7 10 -7','none',gold,5);
 function write(g,editorWeight){
  const action=g===16?'Pitch':g===19?'Reply':'Write',pay=g===16;
  return group(55,34,box(-29,-20,53,41,white)+path('M-18 -8H8 M-18 2H-2','none','#7861bd',4)+move('wiggle',group(15,1,pencil)))+
   group(104,36,arrow)+group(161,32,box(-30,-22,60,19,'#765dd0')+box(-30,2,60,19,pink,7,white)+group(0,11,check))+tap(176,40)+
   group(215,36,arrow)+group(267,36,move('victory',hero+group(-22,-15,spark)+group(28,-9,spark)))+
   words(53,81,action)+words(159,81,pay?'Fund one':g===17?'Editor':'Vote')+words(267,81,pay?'$$$':g===17&&editorWeight===2?'+2':'+1',20,gold)
 }
 function social(g,s){
  if(g===18)return group(49,36,move('wiggle',pencil))+group(95,37,arrow)+group(151,38,move('wiggle',path('M-19 6Q-28 -13 -5 -20L2 -30L8 -19Q28 -18 17 10Q10 18 -19 6','none',white)+
    path('M-8 9L-12 22H-4M8 13L10 21H17','none','#ce93ff',5)+
    path('M-11 5Q0 17 11 5','none','#ffb75b',4)+box(-3,-29,17,11,aqua,4)+eyes))+group(207,37,arrow)+group(266,35,move('victory',star))+
   words(47,81,'Draw')+words(138,81,'Pick')+words(249,81,'Boost + jump',16,gold);
  const count=(s.people||[]).filter(p=>!p.left).length;
  if(g===22)return row([62,160,258],(x,i)=>group(x,41,box(-35,-30,70,61,white,11,i===1?gold:ink,4)+(i===1?
   path('M-16 -7H16V15H-16ZM-16 2H16M0 -7V-20','none',ink)+oval(0,-20,3,5,'#ffa91f'):
   path('M-17 -3Q-16 -19 0 -16T17 -3H-17ZM-18 3H18M-16 9H16L13 15H-13Z','none',ink))) )+tap(173,53)+words(160,87,'Spot the odd one!',16,gold);
  return write(g,s.editorWeight??(count<5?1:2))
 }
 function tapGame(g,crew=false){
  if(g===11)return group(56,37,box(-28,-23,56,46,'#ee8b38',8,'#ffe294')+box(-6,-22,12,44,'#ffeeaa',2)+star)+tap(70,43)+
   group(159,36,move('wiggle',path('M-9 -13L-15 -25H15L9 -13Q41 26 0 24Q-41 26 -9 -13Z','#9633fd',white)+box(-13,-12,26,4,gold)+eyes+cheeks))+
   group(262,39,move('wiggle',oval(0,0,23,23,'#291630','#ff6255',4)+path('M0 -23Q5 -36 19 -26','none',white)+group(19,-26,spark)+words(0,9,'!',26,'#ff644d')))+
   words(56,84,'Grab!',18,gold)+words(159,84,'Loot!',18)+words(262,84,'Avoid!',18,'#ff9a98');
  if(g===14)return teamDemo({game:14,me:0,sidesBySeat:[0,1]});
  if(g===15)return group(55,37,box(-44,-21,88,42,'#07b698',15,white,3)+words(0,7,'Build!',18))+
   words(55,85,'Tap fast!',17,gold)+
   box(106,69,39,14,'#ffab54',4,'#fff5bd')+
   row([0,1,2,3,4,5],i=>group(145+i*26,69,move('unroll',box(0,0,23,14,crew&&i>=3?gold:'#ffab54',4,'#fff5bd'),
    '--lag:'+(crew&&i>=3?1.3+(i-3)*.09:i*.24)+'s')))+
   group(126,46,move('cross',group(0,0,hero,.76)))+words(210,18,crew?'Together on gold!':'1 tap = 1 plank',16,gold)+
   (crew?group(55,36,move('goldBeat',box(-45,-22,90,44,gold,15,white,3)+words(0,6,'Both!',17)))+burst(237,66):'')+group(62,46,move(crew?'buildTap':'smash',hand));
  if(g===21)return row([51,124,197,267],(x,i)=>group(x,44,i===2?move('wiggle',pal+words(24,-12,'♪',26,gold)):pal))+tap(201,52);
  if(g===27)return row([63,160,257],x=>oval(x,60,35,15,ink,'#fea254',4))+group(160,40,move('mole',buddy(2)+group(0,-21,star,.72)))+tap(166,44)+
   row([78,92,106,120],x=>oval(x,41,4,4,gold))+score(220,33,'+3')+words(160,86,'Race for the gold mole!',17,gold);
  if(g===28){
   return row(['#fa8d12','#ff4184','#218edc','#22bc82'],(c,i)=>group(28+i*46,65,
    box(-19,-6,38,22,c,6,white)+oval(0,-6,18,9,ink,i===1?gold:white,3)))+
    group(74,59,move('dropBeat',oval(0,0,12,12,pink,gold,2)+words(0,6,'♪',17)))+
    tap(83,68)+words(248,30,'Hit the ring!',17,gold)+group(223,62,star)+words(267,69,'×2',23)
  }
  if(g===29){
   const grid=play=>row([1,0,2],(lane,j)=>row([0,1,2],i=>group(i*36-36,26-j*26,box(-15,-10,30,20,'#3473d7',5,'#8dffff')+(i===lane&&!play?box(-15,-10,30,20,gold,5,white):''))));
   return group(66,47,grid(false))+group(160,47,arrow)+words(159,27,'GO!',18,gold)+group(253,47,grid(true)+
    move('late',group(36,-25,glow)+box(20,-36,32,22,'#ffeb5577',5,gold))+move('glass',group(0,25,hero,.55)))+
    words(159,81,'Help!',16,aqua)
  }
  return ''
 }
 // Group games teach the role assigned to this phone. The TV shows the shared goal.
 function teamDemo(s){
  const g=s.game,boss=s.me===s.lead&&s.me>=0,blue=s.sidesBySeat[s.me]===1;
  const cyan='#109ce5',berry='#f42e80',own=blue?cyan:berry,rival=blue?berry:cyan;
  if(g===4){
   const bag=group(17,6,box(-5,-16,10,10,ink,3,white)+box(-14,-12,28,24,'#885de4',5,white)+box(-4,-11,8,22,gold,2));
   if(boss)return words(85,23,'Tag the bag!',19,gold)+lane(76,141)+group(55,59,move('shoot',hero+manager))+
    group(170,57,move('bump',pal+bag))+group(153,48,move('score',star));
   const alarm=s.sidesBySeat.length>=4;
   return lane(48,219)+group(268,22,bell,.54)+group(268,47,bell,.54)+group(268,72,bell,.54)+
    (alarm?group(24,18,move('alarmOne',group(-16,-6,bag,.95)))+
     group(56,18,move('alarmTwo',group(-16,-6,bag,.95)))+cue('ringBeat',145,18,137,'Team Ding!',gold)+
     group(199,22,move('hitTap',hand)):words(62,23,'Ding!',19,gold)+group(97,18,move('hitTap',hand)))+
    toss(175,56,32,hero+manager,.74,0,alarm?14:-29)+racer(39,57,184,group(0,0,pal+bag,.86))+burst(161,56)+score(alarm?227:142,24,'+1')
  }
  if(g===5)return deliver(g);
  if(g===14){
   const mark=side=>side?'◆':'♥';
   const square=side=>tile(0,0,side?cyan:berry,mark(side));
   return group(51,41,box(-25,-25,50,50,gold,11,white)+square(!blue))+tap(56,48)+group(95,39,arrow)+
    group(146,41,move('victory',square(blue)))+
    row([0,1,2,3,4,5,6,7,8],j=>group(227+j%3*24,18+Math.floor(j/3)*22,square(j===0||j===2||j===7?!blue:blue),.46))+
    words(51,83,'Tap',17)+words(146,83,'Paint!',17,gold)+words(251,88,'Win!',16)
  }
  if(g===11)return tapGame(11);
  if(g===15)return tapGame(15,true);
  if(g===21){
   return row([54,122,191,260],(x,i)=>group(x,38,move(i===2?'twice':'once',pal+box(-17,7,34,7,[pink,aqua,gold,'#70f982'][i],4))))+
    (boss?tap(195,42):group(195,44,move('seek',hand)))+
    group(60,14,move('pose',oval(-5,0,12,7,'#ff7d3f',gold,2)+path('M4 0L13 -6V6Z',gold)+oval(-10,-1,2,2,ink)))+
    words(160,84,boss?'Tap a bird to hide!':'Double wiggle · Ignore fish!',17,gold)
  }
  if(g===26){
   const roller=c=>box(-33,-8,66,16,c,8,white)+row([-18,-3,12],x=>path('M'+x+' -6l6 12','none','#fffa',5));
   return path('M160 13V81','none','#ffffff55',2)+
    (boss?box(102,5,116,8,ink,5)+box(138,5,36,8,gold,4)+group(112,9,move('run',oval(0,0,6,6,aqua,white,1),'--dist:93px')):'')+
    group(80,48,move('duck',group(0,0,hero,.68)))+
    group(240,48,move('hop',group(0,0,pal,.68)))+
    row([cyan,berry],(c,i)=>'<svg x="'+i*160+'" width="160" height="70" overflow="hidden">'+group(80,i?55:32,move('roll',roller(c)))+'</svg>')+
    words(80,84,boss?'Roll high':'Blue · Duck',17,aqua)+words(240,84,boss?'Roll low':'Pink · Jump',17,gold)
  }
 }
 // Tiny action loops for the shared arenas. Each plays from the phone's side.
 const flip=html=>'<g transform="translate(320 0) scale(-1 1)">'+html+'</g>';
 const track=(start,end,y)=>'<path d="M'+start+' '+y+'H'+end+'" stroke="#fff9" stroke-width="3" stroke-dasharray="4 9"/>';
 const pop=(x,y,str,color=gold)=>group(x,y,move('prize',words(0,0,str,20,color)));
 const puff=(x,y)=>group(x,y,move('prize',row([-1,1],k=>group(20*k,-10,spark,.7))));
 function shelter(){
  const rain=path('M0 -8C-13 9 11 11 0 -8','#82ff7b','#d1ff96',1.6)+oval(-1,0,1,2,white);
  const wave=box(-12,-27,25,54,'#1852da',10,aqua,3)+
   row([-15,0,15],y=>group(0,y,path('M-4 -5L4 0L-4 5','none',white,4)));
  const flower=path('M0 53Q-12 25 0 4','none','#74ec56',5)+path('M-5 30Q-28 32 -24 18Q-11 17 -5 30','#a2ff59')+
   row([0,45,90,135,180,225,270,315],(angle,i)=>'<g transform="rotate('+angle+')">'+oval(0,-11,7,10,i%2?pink:white,white,1)+'</g>')+
   oval(0,0,11,11,gold,'#ffa515',2)+group(0,-2,eyes,.57)+path('M-3 3Q0 7 3 3','none',ink,2);
  return track(29,109,64)+group(92,64,arrow,.84)+group(290,61,move('surf',wave))+
   oval(169,71,56,15,'#ec9625',ink,5)+oval(169,68,56,15,'#ffbc26',gold,4)+
   group(169,21,flower,.85)+
   box(16,7,84,27,pink,12,white)+words(58,27,'Dash',19)+
   group(57,21,move('defend',box(-41,-14,84,27,'#1167aa',12,aqua)+words(0,6,'Block!',17)))+
   group(92,23,move('dashTwice',hand))+group(193,57,move('guardTell',oval(0,0,23,23,'none',pink,4)))+
   toss(192,56,87,pal,.87)+group(35,56,move('charge',group(0,0,hero,.88),'--dist:115px'))+
   burst(173,53)+group(228,47,move('out',arrow))+
   row([25,53,80,247,280,301],(x,i)=>group(x,25,move('rain',rain,'--lag:'+(i%3)*.086+'s')))+
   pop(128,26,'+2')
 }
 function boogie(){
  const pads=row([0,1,2],i=>group(60+99*i,67,
   box(-43,-12,86,30,ink,9)+box(-43,-17,86,30,i===1?'#ffb52c':'#503281',9,i===1?white:ink,i===1?4:2)+
   (i===1?oval(0,-4,32,10,'none',white,2)+row([-11,0,11],x=>oval(x,9,3,3,ink)):'')
  ));
  return pads+move('spot',path('M142 0H176L199 59H118Z','#ffe55c55')+oval(158,59,40,10,'#fff07d77',gold,2))+toss(182,42,77)+group(34,42,move('charge',move('pose',group(0,0,hero,.74)),'--dist:104px'))+
   words(82,18,'Find the light!',17,aqua)+words(231,18,'Boogie on gold!',17,gold)+burst(162,47)+
   group(187,34,move('prize',words(0,0,'♪',23,gold)))+score(263,53,'+3')
 }
 function feast(own){
  const cake=special=>path('M-15 0H15L11 17H-11Z',special?'#fa8b0d':'#a441a8',white,2)+
   path('M-6 4L-5 12M0 4V12M6 4L5 12','none','#fff9',2)+
   path('M-17 0Q-18 -9 -11 -9Q-9 -15 -3 -14Q0 -16 0 -20Q10 -19 11 -10Q19 -8 17 1Q10 5 0 2Q-11 6 -17 0',special?gold:'#ff99c0',white,2)+
   (special?group(0,-9,star,.49):oval(0,-18,4,4,'#ff3161'))+oval(-8,-6,4,2,white);
  return words(62,24,'Bite!',19,gold)+track(40,247,68)+toss(271,56,28,pal,.73,.45)+burst(251,55,.45)+
   row([124,250],(x,i)=>group(x,59,oval(0,16,22,6,own)+move(i?'goldCake':'cupcake',cake(i))))+
   group(35,57,move('chomp',group(0,0,hero,.83)))+
   group(124,25,move('crumb',words(0,0,'+1',20)))+pop(250,25,'+3')
 }
 function relay(){
  const lily=path('M0 0L21 -5C27 -4 31 -3 31 0A31 9 0 1 1 13 -8Z','#54e585','#b0ffc6',2);
  const duck=oval(0,0,14,8,gold,white,2)+oval(6,-7,8,8,gold,white,2)+oval(9,-9,2,2,ink)+
   oval(16,-5,5,2,'#ffae20')+oval(-4,0,7,3,'#fff8');
  return track(47,182,69)+group(42,69,lily)+group(184,68,lily,1.57)+
   oval(184,68,53,16,'none',gold,3)+group(94,68,arrow,.7)+
   toss(206,52,71,pal,.74,-.30)+group(163,53,hero,.77)+burst(183,54,-.30)+
   group(52,57,move('fly',duck))+
   group(258,22,move('early',words(0,0,'Honk · Chase!',16,gold)))+
   group(258,22,move('late',words(0,0,'Tap Catch!',16,gold)))+pop(116,60,'+1')
 }
 function beach(blue){
  const target=blue?pink:'#16dafe';
  const ball=oval(0,0,16,16,white,ink,2)+path('M-15 -5Q-8 -8 0 -6Q-6 -14 -5 -15Q5 -16 9 -13L0 -6Q10 1 14 6Q11 12 5 14L0 -6Q-5 1 -15 5Z','#ff615d')+
   path('M-13 -8Q-6 -15 -6 -13L0 -6Q-5 -10 -13 -8M0 -6L12 -10Q16 -5 15 2Q12 -4 0 -6M0 -6Q-5 5 -8 13Q-2 16 1 15Z','#138deb')+oval(0,-6,4,3,gold);
  const scene=track(91,270,60)+group(198,60,arrow)+box(246,25,46,56,target+'66',8,target,4)+
   row([255,266,277,288],x=>path('M'+x+' 29V77','none','#fffb',1.5))+
   row([39,53,67],y=>path('M248 '+y+'h42','none','#fffb',1.5))+
   toss(153,61,50,pal,.73,-.48,7)+burst(135,60,-.48)+
   group(94,71,move('greenShot',oval(0,0,34,10,'#05bb66',aqua,3)))+
   group(38,55,move('kick',hero))+group(123,58,move('ball',ball))+puff(263,58);
  return (blue?flip(scene):scene)+words(blue?242:78,21,'Kick',18)+words(blue?176:144,21,'Power!',18,'#77ffb5')+pop(blue?55:265,21,'Goal!')
 }
 function quake(boss,tv){
  const jelly=path('M-16 0L-13 -12Q-12 -17 0 -17T13 -12L16 0Z',pink,white,2)+oval(-4,-12,5,2,white);
  if(boss||tv)return path('M0 45H320V77H0Z','#ff15774d',gold,2)+
   group(50,63,move('stomp',group(0,-10,hero+group(1,-19,jelly,.78),.93)))+
   group(242,58,move('leap',group(0,0,pal,.78)))+
   group(132,61,move('early',arrow))+group(171,61,move('early',arrow))+
   move('late',path('M0 57H320V65H0Z',pink,white,2))+
   words(164,21,tv?'Pink stripe? Jump!':'Aim · Tap Stomp!',17,gold);
  return path('M0 63H320V81H0Z','#ff15777d','#ffdb49',2)+
   oval(74,75,36,10,'#ff8cf577',pink)+group(74,74,move('wave',oval(0,0,200,25,'#ff95e433',pink,5)))+
   group(74,74,move('stomp',group(0,-25,hero+group(1,-19,jelly,.78),1.09)))+
   group(234,62,move('leap',group(0,0,pal,.75)))+
   words(178,19,'Jump on pink!',17,gold)
 }
 function crown(boss,tv){
  const hat=path('M-12 -18L-16 -31L-5 -25L0 -35L5 -25L16 -31L12 -18Z',gold,'#fd812b',2)+oval(0,-24,3,3,pink);
  const runner=group(0,0,hero+hat,.94);
  const tag=!boss&&!tv;
  return track(36,266,69)+box(259,15,15,66,gold,4,white)+
   row([19,36,53,70],y=>box(261,y,6,7,ink,0)+box(267,y+5,6,7,ink,0))+
   group(195,69,arrow,.7)+group(158,57,tag?move('tag',pal):pal)+
   group(35,60,move(tag?'caught':'escape',tag?runner:move('shine',oval(0,0,26,27,'#fff57855',gold))+move('juke',runner)))+
   (tag?puff(105,61):puff(257,58))+words(140,21,tag?'Close in to Tag!':tv?'Dash vs Tag!':'Juke then Dash!',18,gold)
 }
 function putt(){
  const cup=bonus=>{
   const rim=bonus?gold:white;
   return oval(0,0,21,7,ink,rim,3)+path('M-17 -3V-31','none',rim,3)+
    path('M-17 -31H21L16 -21L21 -11H-17Z',bonus?'#ff9816':'#ff557e',rim,2)+words(0,-15,bonus?'+3':'+1',17,rim)
  };
  // The example hand drags the tip, lets go, then taps the Putt button.
  const guide=row([1,2,3,4,5,6,7,8,9,10],k=>group(160,70-3.4*k,
   move('sight',k===10?oval(0,0,8,5,'#ffeb5555',gold,2):oval(0,0,2,2,white),'--dx:'+10*k+'px')));
  return move('cupFirst',group(60,36,cup(false))+group(260,36,cup(true)))+
   move('cupNext',group(60,36,cup(true))+group(260,36,cup(false)))+group(160,36,cup(false))+
   group(120,69,hero,.82)+group(135,72,move('putter',path('M0 0L13 4','none',white,3)+box(11,-3,6,12,ink,2,white)))+
   group(110,27,move('gate',box(-17,-13,34,26,'#018977',5,aqua)+words(0,6,'+4',16)))+
   guide+group(160,36,move('aimHand',hand))+
   group(160,70,move('putt',oval(0,0,6,6,white,ink,2)+oval(2,2,2,2,'#bfedff')))+
   box(226,61,68,26,pink,13,white)+words(260,80,'Putt',18)+group(282,76,move('press',hand))+
   group(193,56,move('golfPrize',words(0,0,'+3!',23,gold)+group(29,-8,spark,.8)))
 }
 function volley(blue){
  const balloon=path('M0 11L-3 17H3Z','#ff9639')+oval(0,0,14,14,'#ff9836',white,2)+
   oval(0,0,9,14,'#fff7c8')+oval(0,0,5,14,'#ffdf3a')+oval(-6,-8,3,2,white)+group(0,0,eyes+cheeks,.79)+
   path('M-2 4Q0 7 2 4','none',ink,1.6);
  const rim=oval(0,0,25,9,'#ffe43688',gold,4);
  const net=box(152,36,16,47,'#fffaff55',5,white)+
   row([44,53,62,71],y=>path('M153 '+y+'h14','none',white,1.5))+
   box(148,33,24,8,white,3)+path('M151 40L156 34H161L156 40ZM161 40L166 34H171L166 40Z','#ff4966');
  const scene=box(5,49,153,40,(blue?'#1bceff':pink)+'aa',8,white)+
   box(162,49,153,40,(blue?pink:'#1bceff')+'aa',8,white)+net+
   track(32,106,73)+group(69,73,arrow,.7)+group(108,76,move('receive',rim))+
   group(108,76,move('covered',oval(0,0,25,9,'#35e3a8',aqua,4)))+
   group(221,76,move('dropZone',rim))+group(285,61,blue?hero:pal,.7)+
   group(30,61,move('toRing',group(0,0,blue?pal:hero,.73)))+
   group(108,78,move('covered',path('M-6 -1L-2 3L6 -5','none',ink,4)))+
   group(108,18,move('volleyX',move('volleyY',balloon)));
  return (blue?flip(scene):scene)+words(blue?275:45,23,'Steer',17)+group(blue?275:45,42,move('lateSave',words(0,0,'Dash!',17,gold)))+
   group(blue?214:106,29,move('volleyPoint',words(0,0,'+1',22,gold)))
 }
 // Teach the motion with the same colors and signals as the arena.
 function cookiePress(){
  const plate=box(-42,-12,84,21,'#d65136',8,'#ffbf60',3)+box(-36,6,72,12,'#ffcb68',4,white)+box(-11,-45,22,37,'#ffd891',4);
  const check=path('M-7 1L-2 6 8 -6','none',white,5);
  return box(17,59,286,22,'#c2204d',8,'#ff788f',3)+
   oval(135,68,48,17,'#00b951','#afff90',4)+oval(135,68,35,12,'#25ed98')+
   oval(135,68,24,9,'#74ffaf')+oval(135,68,11,4,'#fffee1')+group(167,70,check,.88)+
   group(135,48,move('cookieDash',hero))+group(251,48,move('cookieRival',pal))+
   group(251,6,move('cookieDrop',plate))+move('cookieSave',words(137,21,'+20',21,gold))+
   move('cookieFirst',words(55,20,'Dash',16)+group(85,49,arrow))+
   move('cookieNext',words(175,20,'Bump',16)+group(174,46,arrow))
 }
 function coneHop(){
  const cone=path('M-13 4L-3 -23H3L13 4Z','#f31298',white)+box(-17,3,34,6,pink,3)+box(-7,-12,14,5,aqua,1);
  const band=x=>box(x-21,55,42,20,gold,4,white)+box(x-2,54,4,22,'#ff9f28',2);
  return box(10,56,131,19,'#1287be',6,'#87edff')+band(86)+
   box(179,56,131,19,'#9e1969',6,'#ff98d8')+band(234)+group(159,65,arrow)+
   group(86,61,move('coneTravel',cone),.8)+group(42,48,move('coneRise',hero),.78)+
   group(234,55,move('coneRoll','<g transform="rotate(90)">'+cone+'</g>'),.76)+
   group(278,48,move('coneDodge',pal),.78)+
   group(117,22,move('coneCue',box(-40,-16,80,31,gold,15,white,3)+words(0,6,'Jump',19)))+
   group(145,33,move('coneFinger',hand))+move('coneBonus',words(40,87,'+2',17,gold))+
   cue('returnBeat',210,21,86,'Block!',aqua)+words(160,88,'Pink sends a roller',16)
 }
 function shoeRace(){
  const shoe=c=>box(-12,0,58,19,c,7,white)+box(-27,-6,20,24,c,5,white)+box(-26,13,71,7,'#fff6b4',3);
  return path('M13 78 H307','none','#9cfbff88')+
   group(56,42,move('stride',group(0,0,hero,.84)+group(-2,15,shoe('#13b2ef'),.82)))+
   group(126,42,move('stride',group(0,0,pal,.84)+group(-2,15,shoe('#ff4684'),.82)))+
   group(213,44,move('stepA',box(-24,-25,48,50,'#10a7e4',10,white,3)+words(0,9,'←',30)))+
   group(270,44,move('stepB',box(-24,-25,48,50,'#ef458a',10,white,3)+words(0,9,'→',30)))
 }
 function rafts(){
  return box(12,65,295,19,'#f86232',12,'#ffd37b')+
   row([38,70,126,212,276],(x,i)=>oval(x,73-i%3,5,3,'#ffcf60'))+
   group(67,60,move('sink',oval(0,4,42,14,'#ed4853','#ffd075',3)+path('M-7 0 L0 -6 8 0','#52e28c')))+
   group(193,62,oval(0,3,62,18,'#ffea57','#fffaba',4)+oval(0,0,54,15,white)+oval(0,-3,22,10,'#ff9b0e'))+
   group(115,52,arrow)+toss(222,44,68,pal,.77,.09,14)+burst(210,51,.09)+
   group(58,34,move('ride',group(0,0,hero,.83)))+words(164,18,'Dash!',18,gold)+score(268,28,'+3')
 }
 function balloons(){
  const face=move('fuse',oval(0,0,29,32,'#fb375c',white))+oval(-13,-19,7,4,'#fff8')+
   path('M0 31L-5 37H5Z',pink,white,2)+eyes+oval(0,9,4,5,ink);
  return group(57,41,move('inflate',face))+
   group(166,14,move('amberCue',words(0,4,'Short fuse!',16,'#ffbb54')))+
   group(99,45,arrow)+box(117,23,99,40,'#107be6',20,white,3)+words(166,50,'Bank',18)+
   group(192,56,move('bankTap',hand))+group(261,58,hero,.86)+
   group(260,23,move('saved',words(0,0,'Safe!',19,gold)))+
   group(58,43,move('balloonPop',group(0,0,star,1.78)+words(0,6,'POP!',15)))
 }
 function brush(){
  const wave='M24 55 Q58 3 92 55 T160 55 T228 55 T296 55';
  return path(wave,'none','#fff1976b',23)+path(wave,'none',gold,4)+
   move('inkTrail',path(wave,'none',aqua,8))+
   group(24,55,move('inkTip',oval(0,0,11,11,pink,white,3)+group(0,-19,hero,.63)))+
   group(265,45,words(0,-11,'↑',21)+words(0,22,'↓',21))
 }
 function ropeRiot(){
  // The same level span passes in front of all three players, then behind them.
  const cable=move('ropeSweep','<path d="M26 29L47 53H273L294 29" fill="none" stroke="'+gold+'" stroke-width="4" vector-effect="non-scaling-stroke"/>');
  return path('M19 54H301','none','#916ce9',8)+
   row([26,294],x=>box(x-5,17,10,38,pink,4,ink)+oval(x,17,5,5,gold,white,2))+
   move('ropeBack',cable)+
   row([pal,hero,buddy(2)],(actor,i)=>group(80+80*i,38,
    oval(0,16,20,4,ink)+move('clearRope',group(0,0,actor.replace(shadow,''),.72))))+
   move('ropeFront',cable)+row([26,294],x=>oval(x,29,6,6,ink,white,2)+oval(x,29,3,3,aqua))+
   box(68,57,184,11,ink,6)+box(71,60,178,5,gold,3)+box(136,60,48,5,'#55ffc0',1)+
   group(160,62,star,.5)+move('ropeCursor',path('M155 70L160 63L165 70Z',white,ink,1.5))+
   words(160,86,'Jump on gold · Aim for ★',18,gold)
 }
 function summit(){
  const deck=(x,y,w)=>group(x,y,
   path('M0 2H'+w+'l-6 13H7Z','#683671',ink,2)+box(0,0,w,7,'#13808f',3,aqua)+box(w-16,-2,16,4,gold,2));
  return oval(216,19,15,15,'#fff3ae','#fff4c559',7)+
   path('M0 59L51 18L108 67L151 14L194 56L232 23L299 66H0Z','#854f9666')+
   path('M0 66L20 47L45 61L78 40L116 65L175 25L211 60L272 24L320 56V94H0Z','#743b8e80')+
   deck(12,57,56)+deck(149,40,45)+deck(234,46,74)+
   group(105,49,move('layTile',path('M-14 13L12 9L-12 5L14 1','none',ink,3)+
    box(-20,0,40,7,pink,3,white)+box(-20,-2,40,4,gold,2)))+
   group(213,43,arrow,.75)+path('M281 45V8H308L300 17L308 26H281',gold,ink,2)+
   group(44,43,move('summitJump',group(0,0,hero,.63)))+
   cue('placeBeat',54,78,87,'Place',white)+cue('boundBeat',157,78,97,'Jump!')+cue('flagBeat',264,78,90,'Finish',aqua)
 }
 // A single exchange: three alternating hits, a timed block, then the counter.
 function boxing(){
  const glove=(c,side)=>box(-6,1,12,15,c,3,white)+oval(0,-4,14,13,c,white)+
   oval(-4,-12,5,2,'#fff9')+words(0,2,side,15);
  const guard=path('M0 -21L16 -15L14 6Q10 15 0 21Q-10 15 -14 6L-16 -15Z','#0799b9',aqua,3)+check;
  return box(18,9,284,53,'#622c98',12,'#ffe5fb')+
   row([21,36,51],y=>path('M20 '+y+'H300','none','#ff9fcc',2))+
   row([14,293],x=>box(x,6,13,59,'#d53776',6,white))+
   group(96,37,hero,.97)+group(224,36,move('recoil',pal))+
   group(205,45,move('rivalJab',glove('#178dff','')),.87)+
   group(119,24,move('jabL',group(0,0,glove('#ef286b','L'),.84)))+
   group(120,49,move('jabR',group(0,0,glove('#f94747','R'),.84)))+
   group(138,35,move('guard',guard))+
   group(198,29,move('combo',words(0,0,'+2',20,gold)))+
   group(236,25,move('counter',words(0,0,'+4!',22,gold)))+
   cue('comboBeat',54,78,84,'L · R · L')+cue('guardBeat',148,78,77,'Block',aqua)+cue('hitBeat',253,78,103,'Hit back!')
 }
 function swim(){
  const pad=(x,c,label,motion)=>group(x,51,move(motion,box(-17,-13,34,26,c,8,white)+words(0,6,label,17)));
  return box(9,7,302,50,'#125197',11,aqua)+
   row([31,78],x=>pad(x,x===31?'#1475e4':pink,x===31?'L':'R','thumbPad')+
    group(x,42,move('thumbs',box(-9,-17,18,28,'#ffbc70',10,ink)+oval(0,1,5,6,'#ffe5ae'))))+
   track(111,294,28)+group(297,28,box(-4,-19,9,42,gold,3,white))+
   group(121,21,move('swimmer',group(-18,0,streak)+group(0,0,hero,.57)))+
   pad(143,'#146be4','L','swimA')+pad(188,pink,'R','swimB')+
   group(289,34,move('wallFlash',star),.88)+
   cue('diveBeat',56,79,103,'Hold both',white,16)+cue('pullBeat',168,79,106,'Lift · L R L',aqua,16)+cue('turnBeat',270,79,72,'Kick!')
 }
 function bridge(){
  const deck=x=>box(x,49,68,14,'#158086',4,aqua);
  const plank=box(-17,-5,34,11,'#ff5594',4,white)+row([-10,7],x=>box(x,-4,4,9,gold,2));
  return deck(12)+deck(240)+track(81,236,55)+
   group(35,31,hero,.72)+group(78,33,move('runner',group(0,0,pal,.69)))+
   group(60,33,arrow,.48)+group(263,30,move('spark',star),.8)+
   group(139,55,move('bridgeA',plank+group(-37,0,plank)))+
   group(214,55,move('bridgeB',plank+group(-37,0,plank)))+
   cue('slideBeat',84,79,145,'Slide twice',aqua)+cue('runBeat',242,79,132,'Run across!')
 }
 // Three short beats per lesson. The first shows a target, the second lights
 // the control, the third shows what the move changes in the arena.
 const beats=(setup,action,result)=>cue('lessonStart',57,78,104,setup,white,16)+
  cue('lessonInput',160,78,90,action,aqua,17)+cue('lessonEnd',263,78,104,result,gold,16);
 const bolt=path('M-2 -14L-12 2H-2L-7 14L12 -4H3L9 -14Z',gold,'#fffbd0',2);
 const ring=(x,y,r,h,c)=>oval(x,y,r,h,c+'47',c,2.5);
 function cloudburst(){
  const cloud=c=>path('M-32 6Q-42 -7 -25 -8Q-22 -24 0 -16Q19 -29 26 -10Q44 -5 34 7Q20 16 2 11Q-21 16 -32 6Z',c,white,2);
  const kite=(p,c)=>path('M-27 3L0 -10L27 3L0 16Z',c,white,2)+
   path('M-24 3H25M0 -5V14','none','#ffffff99',1.5)+group(0,-4,p,.64);
  const gust=path('M-20 -6H10Q21 -6 17 -13T10 -11M-14 1H22M-20 8H6Q14 8 9 14','none',white,3);
  return box(88,5,109,56,'#167fd5',12,aqua)+row([92,187],x=>box(x,11,7,44,gold,3))+
   group(36,43,cloud('#491684'))+group(112,53,cloud('#b5e7ff'),.48)+
   group(250,45,move('storm',ring(2,4,47,12,pink)+cloud('#491684')))+
   track(38,225,34)+group(78,32,arrow,.68)+
   group(42,32,move('kiteGlide',kite(hero,'#ff6766')))+
   group(163,32,move('blown',kite(pal,'#02c2d5')))+
   group(147,32,move('air',gust))+
   group(260,24,move('lightning',group(0,0,bolt,1.4)+group(-30,-14,spark)+group(25,15,spark)))+
   group(76,19,move('reward',words(0,0,'+2',19,gold)))+
   beats('Find blue','Gust!','Survive')
 }
 // The input strip stays legible while the action plays above it. None of
 // these illustrations depends on a player's room or on a running game.
 const specks=row([[16,14],[76,41],[95,9],[197,16],[274,52],[306,14]],([x,y],i)=>group(x,y,i%2?glow:spark,i%2?.52:.36));
 const flash=path('M0 -17L4 -8L14 -12L10 -3L19 1L8 5L13 15L2 10L-5 17L-7 7L-18 6L-11 -3L-16 -13L-5 -9Z',gold,white,2);
 const glint=(x,y,t='0s')=>group(x,y,move('glint',flash+group(-19,-13,spark,.72)+group(22,9,spark,.62),'--lag:'+t));
 const award=(x,y,n)=>group(x,y,move('reward',words(0,0,n,19,gold)));
 function orchard(){
  const rocket=(x,actor,c,lead)=>group(x,0,
   path('M-26 0V60M26 0V60','none','#fff4',1.5)+
   group(0,54,move(lead?'springUp':'shortHop',
    path('M-12 7L10 4L-12 0L10 -4','none',ink,3)+
    group(0,-7,apple,.84)+
    oval(0,-12,21,6,c,white,2)+
    (lead?group(0,-12,move('landing',ring(0,0,24,7,gold))):'')
   ))+
   group(0,28,move(lead?'bounce':'shortHop',group(0,0,actor.replace(shadow,''),.59))));
  return box(5,3,310,58,'#138db9',10,'#7af7ff')+
   group(0,0,move('updraft',row([47,96,162,270],x=>oval(x,23+x%17,23,4,'#fff6')+oval(x-4,20+x%17,11,7,'#fff6'))))+
   rocket(85,pal,'#d048cb',false)+rocket(161,hero,'#ef3567',true)+
   group(35,38,apple,.93)+group(35,33,glow,.61)+
   row([15,31,47],y=>path('M269 '+(y+7)+'l10 -8 10 8','none',white,4))+
   group(127,45,move('touchGold',group(0,0,hand,.77)))+
   glint(160,42)+award(213,24,'+5m')+words(278,54,'60m',17,gold)+
   beats('Wait for gold','Bounce!','Climb!')
 }
 function stampede(){
  const horns=path('M-14 -10Q-19 -8 -25 -19Q-28 -5 -14 -3 M14 -10Q19 -8 25 -19Q28 -5 14 -3','#ffefc3',ink,2);
  const ram=horns+oval(0,-3,17,16,'#d8773e',ink,2)+eyes+
   oval(0,9,13,8,'#ffbd88',ink,2)+oval(-5,9,2,2,ink)+oval(5,9,2,2,ink)+
   path('M-12 -8L-6 -6M12 -8L6 -6','none',ink,2.6);
  const bag=box(-6,-18,12,12,ink,3,gold,2)+box(-19,-12,38,27,'#ff981d',5,gold,3)+
   row([-13,10],x=>box(x,-11,3,25,gold,1))+group(0,1,star,.61);
  return box(6,5,308,54,'#64345a',9,'#e29470')+
   row([14,51],y=>path('M15 '+y+'H305','none','#feae7888',3))+
   move('herdWarning',path('M83 4H139L179 59H123Z','#ff3258a8')+
    path('M83 4L123 59M139 4L179 59','none','#ff879c',2))+
   track(31,285,44)+group(86,41,arrow,.8)+
   group(100,20,move('herdA',group(0,0,ram,.82)))+
   group(140,47,move('herdB',group(0,0,ram,.68)))+
   group(209,43,move('robbed',group(0,0,pal,.69)))+
   group(38,43,move('dive',group(-16,0,streak)+group(0,0,hero,.70)))+
   group(211,15,move('suitcase',group(0,0,bag,.82)+group(-22,-2,glow,.80)))+
   glint(207,31,'.39s')+award(279,19,'+1/s')+
   beats('Aim at bag','Dive!','Steal it')
 }
 function magnets(){
  const rail=x=>group(x,5,box(-7,0,14,55,'#902780',4,'#ffd9f1')+
   (x>160?move('charged',box(-6,0,12,55,'#ff9412',3,gold)+row([13,40],y=>group(0,y,bolt,.60))):''));
  const magnet=path('M14 -9H-3A9 9 0 0 0 -3 9H14','none',ink,13)+
   path('M14 -9H-3A9 9 0 0 0 -3 9H14','none','#ff406c',9)+
   row([-14,4],y=>box(7,y,8,10,white,1));
  return box(17,5,286,55,'#321d76',6,'#9064ee')+
   row([42,57],y=>path('M23 '+y+'H294','none','#694097',1.5))+
   rail(19)+rail(299)+track(92,282,36)+
   group(62,34,move('pulses',group(0,0,hero,.76)+group(22,4,magnet,.73)))+
   group(75,35,move('field',ring(0,0,54,25,aqua)+oval(0,0,37,17,'none',white,3)))+
   group(201,36,arrow,.78)+group(231,36,arrow,.78)+
   group(146,33,move('slingshot',group(0,0,pal,.8)))+
   group(278,33,move('zap',flash+group(-22,-6,spark)+group(6,14,spark)))+
   award(251,22,'+2')+beats('Get close','Pulse!','Gold rail')
 }
 function tides(){
  const board=(c,p)=>path('M0 -17Q17 -5 11 17Q0 11 -11 17Q-17 -5 0 -17Z',c,white,2)+
   path('M0 -13V14','none',gold,4)+group(0,-4,p,.58);
  const sail=(x,d)=>group(x,0,path('M0 -18V18','none',white,3)+
   path('M0 -17L'+(d*23)+' -3H0Z','#fa3158',white,2)+oval(0,17,9,4,gold,white,2));
  const gates=path('M-46 14H46L72 30H-72Z','#00bdad',aqua,2)+
   row([-22,0,22],x=>group(x,21,path('M-7 3L0 -3L7 3','none',white,3)))+sail(-43,-1)+sail(43,1);
  return box(4,3,312,58,'#166da8',10,'#5ed4ff')+
   path('M8 20Q70 24 142 5M270 23Q297 22 312 19M10 51L57 40M245 57L311 47','none','#7ee9ff88',2)+
   group(159,18,move('sails',gates))+group(83,43,arrow,.67)+
   group(237,33,move('splashed',board('#6862de',pal)))+
   group(44,42,move('carve',move('spray',path('M-8 10L-21 18M-3 15V23M8 10L19 18','none',aqua,3))+board(pink,hero)))+
   group(189,42,move('breaker',oval(0,0,41,10,'none',white,4)+
    path('M-35 -6l-17 -18m34 11l-8 -27m57 33l18 -22m-37 14l4 -17','none',aqua,5)))+
   beats('Find teal','Surge!','Splash!')
 }
 function garden(){
  const blossom=i=>row([0,60,120,180,240,300],d=>'<g transform="rotate('+d+')">'+
   oval(0,-10,5.7,9,[pink,'#ff9c2a','#ae55ff'][i],white,1.5)+'</g>')+oval(0,0,7,7,gold,ink,2);
  return box(6,3,308,57,'#287c6a',11,'#65fb92')+
   row([24,49,75,118,190,230,282,299],x=>path('M'+x+' 57l-5 -8m5 8l5 -12','none','#65de8d',2))+
   path('M87 35H230','none',ink,9)+path('M87 35H230','none',gold,4)+
   row([86,151,216],(x,i)=>group(x,35,
    oval(0,11,24,7,'#18495d')+move('flower',blossom(i),'--lag:'+i*.31+'s')+
    glint(0,0,i*.31+'s')))+
   group(36,40,move('gardener',group(0,0,hero,.72)))+
   group(247,35,move('blasted',group(0,0,pal,.72)))+award(252,17,'+1')+
   beats('Get close','Pop!','Blast rivals')
 }
 function thread(){
  const patch=c=>box(-18,-9,36,18,c,4,white,1)+
   '<rect x="-15" y="-6" width="30" height="12" rx="2" fill="none" stroke="#fff9" stroke-width="1.3" stroke-dasharray="3 3"/>';
  return box(5,3,310,57,'#25174a',8,'#a974ff')+
   row([41,80,119,158,197,236,275],(x,i)=>row([22,43],(y,j)=>group(x,y,patch((i+j)%3?'#175bcb':'#a336aa'))))+
   move('patch',row([41,80,119,158,197,236,275],x=>row([22,43],y=>group(x,y,patch('#ed7c22')))))+
   move('stitch',path('M30 32H277','none',gold,4))+
   group(41,34,move('sew',group(-15,0,streak)+group(0,0,hero,.77)))+
   award(166,37,'Yours!')+beats('Dye tiles','Zip!','Steal tiles')
 }
 function freight(){
  const wheels=row([-13,9],x=>oval(x,9,6,6,ink,white,2));
  const ghost=path('M-14 9V-3C-14 -22 14 -22 14 -3V9L7 4L0 10L-7 4Z','#cffde9',aqua,2)+eyes;
  const train=box(-19,-8,38,16,'#8357ff',6,white)+box(12,-17,7,11,ink,2,white)+
   group(-6,-6,ghost,.81)+wheels+oval(18,-2,4,4,gold);
  return specks+row([57,160,263],(x,i)=>group(x,0,
    path('M-8 2V51M8 2V51','none','#c7b6f2',2)+
    row([6,16,26,36],y=>box(-13,y,26,3,'#ffecdc',2))+
    box(-37,43,74,18,['#ce174f','#723adc','#127bc5'][i],6,'#faf4ff',1.6)+
    (i===1?move('platform',box(-37,43,74,18,'#6332ae',6,gold,3)):'')+
    words(0,57,['Left','Middle','Right'][i],15)))+
   path('M57 4C57 30 160 9 160 40','none',ink,10)+
   move('switch',path('M57 4C57 30 160 9 160 40','none',gold,5)+
    path('M151 30L160 40L169 30','none',gold,4))+
   group(57,16,move('ghost',group(0,0,train,.8)))+
   group(193,48,move('chooseTrack',group(0,0,hand,.7)))+
   group(207,25,move('reward',check))+award(236,27,'+3')+beats('Track train','Tap stop','Hop on!')
 }
 function fireflies(){
  const lamp=box(-6,-23,12,12,ink,4,gold)+box(-16,-14,32,33,'#ff9734',9,gold)+
   box(-14,13,28,5,ink,2)+oval(0,-1,9,10,'#fff2a7')+group(0,-1,spark);
  const bug=oval(0,0,11,11,'#ffea5866')+
   row([-1,1],d=>oval(d*6,-6,5,3,'#c9f8ff',white,1))+oval(0,0,6,6,gold,white,1.5);
  const pair=group(0,-9,bug,.84)+group(-15,5,bug,.82);
  return box(6,3,308,57,'#1c2756',10,'#a89eff')+specks+
   row([45,169,225,284],x=>oval(x,54,20,3,'#74e6e552'))+
   group(273,31,move('lantern',oval(0,0,31,26,'#ffbd413d'))+lamp)+track(34,260,40)+
   group(139,42,move('snatched',group(0,0,pal,.69)))+
   group(36,40,move('delivery',group(-18,0,streak)+group(0,0,hero,.69)))+
   group(108,23,move('firefly',pair))+
   glint(133,32,'.17s')+award(280,27,'+2')+beats('Chase','Dash!','Bank bugs')
 }
 function boiler(blue){
  const color=blue?'#109ce5':pink;
  const plunger=box(-4,-11,8,19,white,3,ink)+box(-17,-15,34,9,color,4,white);
  const rocket=c=>path('M-9 9L-13 14Q-16 -5 0 -22Q16 -5 13 14L9 9Z',white,c,2)+
   oval(0,-4,6,6,c,ink,2)+path('M-6 9L0 19L6 9Z','#ffa021',gold,2);
  return specks+group(35,32,hero,.78)+group(72,37,move('plunger',plunger)+box(-18,4,36,12,color,4,white))+
   box(110,16,94,32,ink,8,white)+
   row([0,1,2,3,4,5],j=>group(117+14*j,21,move('pumpLevel',box(0,0,10,22,j===5?gold:aqua,3),'--fill:pdPressure'+j)))+
   group(229,14,oval(0,0,12,12,'#fff7cd')+oval(5,-4,10,10,'#443782'))+
   group(240,40,move('launch',rocket(color)))+group(283,40,rocket(blue?pink:'#109ce5'),.77)+
   group(239,51,move('boilerHeat',group(0,0,flash,.7)))+group(157,39,move('fullGauge',words(0,0,'Full!',19,gold)))+
   beats('Pump ×6','Blast!','100 m')
 }
 function festivalDemo(s){
  const tv=s.me<0,boss=!tv&&s.me===s.lead,blue=s.sidesBySeat?.[s.me]===1,own=blue?'#1bceff':'#f73492';
  switch(s.game){
   case 30:return shelter();
   case 31:return boogie();
   case 32:return feast(own);
   case 33:return relay();
   case 34:return beach(blue);
   case 35:return quake(boss,tv);
   case 36:return crown(boss,tv);
   case 38:return putt();
   case 39:return volley(blue);
   case 40:return cookiePress();
   case 41:return shoeRace();
   case 42:return rafts();
   case 43:return balloons();
   case 44:return brush();
   case 45:return coneHop();
   case 46:return boxing();
   case 47:return ropeRiot();
   case 48:return swim();
   case 49:return summit();
   case 50:return bridge();
   case 51:return path('M23 63L129 12H191L297 63Z','#39325e',white)+
    path('M241 38L287 57H246L214 38Z','#49ef85',white,1)+row([0,1,2],j=>path('M'+(112+15*j)+' '+(53-13*j)+'l10 -8 2 9','none',gold,4))+
    group(160,48,move('ride',box(-27,-4,12,17,ink,3)+box(15,-4,12,17,ink,3)+
     oval(0,-12,13,13,gold,ink,3)+box(-19,-5,38,15,pink,4,white)+box(-21,-9,42,5,white,2)+
     path('M-13 13L-21 19M13 13L7 19','none',aqua,4)))+
    group(206,28,move('wiggle',box(-15,-15,30,30,pink,6,white)+words(0,7,'?',21)))+
    words(59,85,'Steer')+words(160,85,'Hold Drift',16)+words(263,85,'Item!',18,gold)
   case 52:return cloudburst();
   case 53:return orchard();
   case 54:return stampede();
   case 55:return magnets();
   case 56:return tides();
   case 57:return garden();
   case 58:return thread();
   case 59:return freight();
   case 60:return fireflies();
   case 61:return boiler(blue);
  }
 }
 window.PartyDemo=s=>{
  const g=s.game;
  const scene=festivalDemo(s)||(s.sidesBySeat&&teamDemo(s))||(g===0?carts():[4,5].includes(g)?deliver(g):g===9?meteor():[3,10,26].includes(g)?jump(g):
   g===1?bump():g===6?mallets():g===7?photo():g===8?claw(s):g===13?circuit():
   [2,16,17,18,19,22].includes(g)?social(g,s):tapGame(g));
  if(!scene)return '';
  const tint=[47,52,58,59,60].includes(g)?'showtime':g===49?'summit':
   [27,13,34,36,38,40,44,50,53,57].includes(g)?'mint':[1,29,15,30,33,39,41,48,56].includes(g)?'blue':
   [7,19,28,32,42,46,51,54,61].includes(g)?'berry':'';
  return `<svg class="partyDemo ${tint}" viewBox="0 0 320 94" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round" text-anchor="middle">`+
   group(15,16,glow,.7)+group(307,65,glow,.6)+group(300,17,spark,.5)+scene+'</svg>'
 }
})();
