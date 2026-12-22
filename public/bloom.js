(()=>{
const $=id=>document.getElementById(id),field=$('field'),panel=$('panel'),veil=$('veil')
let s=Bloom.create(1,0),best=0,log=[],run,drag,fx=[],speed=1,active=false,hero=0,time=0,prev=0,bank=0,tipUntil=0
const cap=Bloom.maxLevel
const audio=window.ArcadeSound
const sound=name=>audio?.play('bloom-'+name)
const button=(txt,click,style='',root=panel)=>{const b=document.createElement('button');b.textContent=txt;b.onclick=click;b.className=style;root.append(b);return b}
function el(tag,txt='',cls='',parent=panel){const e=document.createElement(tag);e.className=cls;e.textContent=txt;parent.append(e);return e}
function show(tag,title,body='',n=0){
 demo=null;active=false;drag=null;veil.hidden=false;panel.replaceChildren();hero=n
 el('small',tag)
 if(n){const a=el('canvas');a.width=600;a.height=288}
 el('h1',title);if(body)el('p',body)
 panel.scrollTop=0
}
function exit(root=panel){el('a','‹ OffTask','',root).href='/'}
function resume(){demo=null;active=true;veil.hidden=true;bank=0;prev=performance.now()/1000}
// The preview uses the exact same queue as the simulation, including random enemies.
const enemyName=e=>e.role?['','Glider','Wisp','Shell'][e.role]:Bloom.traits[e.kind]?.name||(e.boss?'Boss':'Jelly')
const side=e=>s.routes.length===1?'':e.x<195?'Left':'Right'
const eta=e=>Math.ceil(Math.max(0,e.tick-s.t)/(30*speed))+'s'
function enemyIcon(e,parent){
 const icon=el('canvas','','',parent);icon.width=104;icon.height=112
 icon.setAttribute('aria-label',enemyName(e));Art.icon(icon,e)
}
function lineup(root){
 const bar=el('div','','lineup',root),lead=el('div','','lead',bar)
 el('b','Up next','',lead)
 if(!s.queue.length){
  el('span','Last group on the road','',bar);return
 }
 el('span',[side(s.queue[0]),eta(s.queue[0])].filter(Boolean).join(' · '),'',lead)
 for(const e of s.queue.slice(0,5)){
  const slot=el('div','','slot',bar);enemyIcon(e,slot)
  el('span',e.kind==='rage'?'King':enemyName(e),'',slot)
 }
}
function updateQueue(){
 const b=$('next')
 const key=[run?.id,s.queue.length,s.queue[0]&&eta(s.queue[0])].join('/')
 if(b.dataset.key===key)return
 b.dataset.key=key;b.replaceChildren();lineup(b);el('span','›','chev',b)
}
function schedule(back){
 show('Game paused','Incoming jellies','Times use your current speed. The first jelly in the list arrives next.')
 const list=el('div','','schedule')
 if(!s.queue.length)el('p','Only the jellies on the road remain.','',list)
 let wave=0
 for(const e of s.queue){
  if(wave!==e.w){wave=e.w;el('small','Wave '+wave,'',list)}
  const r=el('div','','entry',list);enemyIcon(e,r)
  const desc=el('div','','',r)
  el('b',enemyName(e)+' · '+e.hp+' HP','',desc)
  el('div',e.role?'Only '+Bloom.roles[e.role].name+' can hit it':Bloom.traits[e.kind]?.info||(e.boss?'Costs all three hearts':'Any damage tower'),'detail',desc)
  el('div',[side(e),eta(e)].filter(Boolean).join(' · '),'eta',r)
 }
 button(back===resume?'Resume':'Back to upgrades',back,'go')
}
$('next').onclick=()=>{if(active)schedule(resume)}
const lessons={
 sprout:['Merge your first pair','Move a buddy beside ice to thaw a friend. Drag matching numbers together. Merge two level 2 buddies to choose a new ability.'],
 boss:['The first boss','A crowned jelly costs all three hearts. Move your strongest buddy ahead of it as it turns the corner.'],
 hop:['Meet Hopper','Watch the ears flash before a sprint. Put Flurry or a strong spinner one bend ahead.'],
 heal:['Meet Nurse','The green cap heals wounded neighbors. Move a spinner beside the Nurse before the group reaches a bend.'],
 split:['Meet the Twins','The pink pair splits into two little jellies. Leave a second tower farther along the road to catch them.'],
 rage:['The Ember King','At half health the King speeds up. Keep a strong buddy near the last turn. One escape ends the round.']
}
for(let r=1;r<=6;r++){
 const spec=Bloom.roles[r]
 lessons[r]=['Meet '+spec.name,spec.info+(r<=3?' Match the badges.':'')+' Drag a level 1 sprout onto '+spec.name+' to pick an upgrade.']
}
let demo=null
function tutorial(keys,done,automatic=false){
 const memory='bloom.lessons.1.'+(localName()||'player')
 let seen=[]
 try{seen=JSON.parse(localStorage.getItem(memory)||'[]')}catch{}
 const items=keys.map(String).filter(k=>lessons[k]&&(!automatic||!seen.includes(k)))
 if(!items.length)return done()
 let i=0
 function remember(keys){
  if(!automatic)return
  seen=[...new Set([...seen,...keys])]
  try{localStorage.setItem(memory,JSON.stringify(seen))}catch{}
 }
 function render(){
  const key=items[i],[title,body]=lessons[key]
  show((automatic?'New in the garden':'How to play')+'  /  '+(i+1)+' of '+items.length,title)
  const canvas=el('canvas','','demo');canvas.width=600;canvas.height=272
  demo={canvas,key,start:time}
  el('p',body)
  button(i+1<items.length?'Next':automatic?'Got it':'Done',()=>{
   remember([key]);i++;if(i<items.length)render();else done()
  },'go')
  const row=el('div','','row')
  if(i)button('Previous',()=>{i--;render()},'',row)
  if(i+1<items.length)button(automatic?'Skip these tips':'Close',()=>{remember(items);done()},'',row)
 }
 render()
}
function localName(){try{return localStorage.getItem('arcrush.nickname')}catch{return ''}}
function upgrade(i,j,choices){
 const target=s.units[j],name=target.role?Bloom.roles[target.role].name:'Bloom bunny'
 show('Upgrade  /  Level '+(target.n+1),name,Bloom.titles(target).length?'Keep '+Bloom.titles(target).join(' + ')+' and add one ability.':'Choose an ability for this buddy. The round is paused.')
 const forecast=button('',()=>schedule(()=>upgrade(i,j,choices)),'forecast')
 lineup(forecast);el('span','›','chev',forecast)
 choices.forEach(([title,info],k)=>{
  const row=button('',()=>{move(i,j,k);resume()},'pickUpgrade')
  el('span',k?'✹':'✦','gem',row)
  const body=el('span','','',row);el('strong',title,'',body);el('span',info,'',body)
 })
 button('Cancel merge',resume)
}

function menu(){
 const level=Math.min(best+1,cap)
 show('OffTask  /  Tower Defense','Bloom Brigade','Start with two buddies. Pop jellies to reveal frozen friends around the garden. Move beside the ice to crack it, then drag matching buddies together!',best===cap?4:1)
 button(best===cap?'Replay level '+cap:(best?'Continue':'Play')+'  ·  Level '+level,()=>start(level),'go')
 const row=el('div','','row')
 button('Levels',()=>levels(),'',row)
 button('Rankings',()=>ranks(menu),'',row)
 exit(row)
 button('Towers & jellies',()=>guide(menu))
 el('p',best?'Best clear  ·  Level '+best+' of '+cap:'Your highest clear sets your rank.')
}
function card(role,level,select){
 const spec=Bloom.roles[role],row=el(select?'button':'div','','spec')
 const canvas=el('canvas','','',row);canvas.width=128;canvas.height=128;Art.portrait(canvas,role)
 const body=el('div','','',row)
 const title=el('strong',spec.name+' · '+spec.type+(select?'':' · '+(role>3?'Lv 2':level>=role*5?'Ready':'Lv '+role*5)),'',body)
 title.style.color=spec.color
 el('div',spec.info,'',body)
 if(select)row.onclick=()=>select(role)
 return row
}
function enemyCard(kind,root){
 const trait=Bloom.traits[kind],row=el('div','','enemy',root)
 const portrait=el('canvas','','',row);portrait.width=116;portrait.height=128;Art.sample(portrait,kind)
 const desc=el('div','','',row);el('b',trait.name+' ','',desc);desc.append(trait.info)
}
function guide(back,tab=0){
 if(tab===1){
  show('Level 2 onward','Helpers','Choose one each round. Feed it level 1 sprouts to upgrade its ability and range. Marked jellies still need their matching specialist.')
  for(let i=4;i<=6;i++)card(i,2)
 }else if(tab===2){
  show('Field guide','Wild jellies','Any damage tower can pop these. The badge rule applies to Gliders, Wisps and Shells.')
  for(const k in Bloom.traits)enemyCard(k,panel)
 }else{
 show('Tower guide','Meet the team','Match the badge on a jelly to its specialist. All three can also pop ordinary jellies and thaw ice.')
 for(let r=1;r<=3;r++)card(r,back===resume?s.level:Math.min(cap,best+1))
 el('p','Drag a level 1 sprout onto a specialist to boost its reach and power, up to level 3. Tap a buddy to check its ability.')
 }
 const tabs=el('div','','row')
 ;['Towers','Helpers','Jellies'].forEach((name,i)=>button(name,()=>guide(back,i),'',tabs).disabled=i===tab)
 button('Watch tutorials',()=>tutorial(tab===0?['sprout',1,2,3]:tab===1?[4,5,6]:['boss','hop','heal','split','rage'],()=>guide(back,tab)))
 button(back===resume?'Resume':'Back',back,'go')
}
function levels(page=Math.floor(Math.min(cap-1,best)/20)){
 const first=page*20+1,last=Math.min(cap,first+19)
 show('Choose a garden','Levels '+first+'–'+last,'Clear each garden to open the next. Specialists join at levels 5, 10 and 15.')
 const grid=el('div');grid.id='levels'
 for(let i=first;i<=last;i++)button(i,()=>start(i),i<=best?'done':i===best+1?'next':'',grid).disabled=i>best+1
 const row=el('div','','row')
 button('‹ Earlier',()=>levels(page-1),'',row).disabled=!page
 button('Later ›',()=>levels(page+1),'',row).disabled=last>=cap
 button('Back',menu,'go')
}
function briefing(){
 const split=s.routes.length>1
 show('Level '+s.level+'  /  '+(split?'Two entrances':'One entrance'),Bloom.mapName(s.level))
 const scout=el('div','','scout'),map=el('canvas','','',scout)
 map.width=390;map.height=570;Art.preview(map,s)
 const threats=el('div','','threats',scout)
 for(const k of s.preview)enemyCard(k,threats)
 if(split)el('div',s.level>=35?'Wave 3 switches sides every four jellies.':'Wave 2 switches sides. Watch the gold ring.','switch')
 if([5,10,15].includes(s.level)){
  const unlock=Bloom.roles[s.level/5]
  el('div','New! '+unlock.name+' joins in wave 1. '+unlock.info,'switch')
 }
 el('small','Pick a helper to start','pick')
 function choose(role){
  sound('merge')
  move(-2,role)
  notice(Bloom.roles[role].name+' joins in two seconds!')
  tutorial([role],resume,true)
 }
 for(let r=4;r<=6;r++)card(r,s.level,choose)
 const row=el('div','','row')
 button('Menu',menu,'',row)
 button('Field guide',()=>guide(briefing,2),'',row)
}
async function request(path,data){
 const r=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 const j=await r.json();if(!r.ok)throw Error(j.error||'Please try again.');return j
}
const points=n=>n+(n===1?' pt':' pts')
const board=offset=>request('leaderboard?court=bloom&offset='+offset)
async function ranks(back){
 show('Tower Defense','Top gardeners','One point per level cleared. Ties go to the first player to reach that level.')
 const mine=el('small','Loading…'),list=el('div','','board')
 let offset=0
 const more=button('More',load);button('Back',back,'go')
 async function load(){
  more.disabled=true
  try{
   const j=await board(offset)
   mine.textContent=j.me?'You  #'+j.me.rank+'  ·  '+points(j.me.best):j.entries.length?'Clear a level to join':'Be the first to clear a level!'
   for(const e of j.entries){const row=el('div','','rank',list);el('b','#'+e.rank,'',row);el('span',e.name,'',row);el('b',points(e.score),'',row)}
   offset+=j.entries.length;more.hidden=!j.hasMore
  }catch{more.textContent='Retry';mine.textContent='Rankings unavailable'}
  more.disabled=false
 }
 load()
}
function notice(msg){$('tip').textContent=msg;tipUntil=s.t+85}
function emit(type,u){
 if(type==='cast'){sound(['','pip','lumi','poppy','frost','gust'][u.role]);fx.push({...u,t:time});return}
 if(type==='switch'){notice('Next wave from the '+(u.x<195?'left':'right')+'! Follow the gold ring.');sound('start');return}
 if(type==='join')notice(Bloom.roles[u.role].name+' joined! '+Bloom.roles[u.role].info)
 sound(type==='join'?'free':type==='boost'?'merge':type)
 if(type==='tap'||type==='move')return
 if(type==='drop'&&s.drops===1)notice('A frozen buddy! Each wand hit cracks the ice.')
 if(type==='drop'&&s.drops===3)notice('New ice! Drag a buddy beside it to free your friend.')
 const msg={twins:'Twins!',heal:'+ HP',join:Bloom.roles[u.role]?.name,boost:'Power up!',drop:'New ice!',merge:'Together!',free:'Hi!',miss:'Back to 1',evolve:u.n===5?'Starberry!':'Clover Queen!',boss:'Boss!',hurt:'Ouch!'}[type]
 fx.push({x:u.x,y:u.y,t:time,color:type==='chip'||type==='drop'?'#e0ffff':type==='pop'?'#ffadd3':'#fff5a3',msg})
 if(type==='boss')notice('The boss costs all 3 hearts. Move your strongest buddy close!')
}
async function start(level){
 show('Level '+level,Bloom.mapName(level),'Waking the garden…',2)
 try{
  run=await request('bloom/start',{level});best=run.best
  s=Bloom.create(level,parseInt(run.id.slice(0,8),16),emit);fx=[];log=[];speed=1;$('speed').textContent='1×'
  sound('start');notice('Pop a jelly to reveal your first frozen buddy!')
  const lessonsForLevel=level===1?['sprout','boss']:[...([5,10,15].includes(level)?[level/5]:[]),...s.preview]
  tutorial(lessonsForLevel,level>=2?briefing:resume,true)
 }catch(e){show('Garden unavailable','Try again',e.message);button('Retry',()=>start(level),'go');button('Back',menu)}
}
function move(i,j,pick){
 if(log.length>=399&&i!==-1)return notice('Move limit reached. Let your friends finish!')
 const choices=Bloom.options(s.units[i],s.units[j])
 if(choices&&pick===undefined)return upgrade(i,j,choices)
 if(!s.move(i,j,pick))return notice(s.units[j]?.role||s.units[i]?.role?'Drag a level 1 sprout onto a specialist to boost it up to level 3.':'Use empty grass or match two buddies of the same level.')
  log.push(pick===undefined?[s.t,i,j]:[s.t,i,j,pick])
 if(choices)notice(choices[pick][0]+' · '+choices[pick][1])
 if(s.choice){
  show('Choose an evolution','A new bloom!','Clover Queen always works. Starberry has longer reach and stronger magic, with a 75% chance of falling back to level 1.',4)
  lineup(panel)
  button('Clover Queen  ·  Guaranteed',()=>{move(-1,0);resume()},'go')
  button('Risk it  ·  25% Starberry',()=>{move(-1,1);resume()})
 }
}
function pause(){
 if(!active)return
 show('Level '+s.level+'  /  '+Bloom.mapName(s.level),'Garden break','Tap Up next to see the wave schedule. Merge two level 2s or feed a sprout to a specialist or helper to choose an ability.',3)
 button('Resume',resume,'go')
 button('Towers & jellies',()=>guide(resume))
 button('Incoming',()=>schedule(resume))
 const row=el('div','','row');button('Restart',()=>start(s.level),'',row);button('Garden menu',menu,'',row)
}
async function finish(){
 active=false;drag=null;sound(s.result)
 if(s.result==='lost'){
  show('Level '+s.level,'Jellies got in!','Try moving your biggest buddy ahead of the boss. Guard the next bend as it passes.',2)
  button('Try again',()=>start(s.level),'go');button('Garden menu',menu);return
 }
 await save()
}
async function save(){
 show('Level '+s.level+' cleared','Cottage safe!','Saving your progress…',4)
 try{const j=await request('bloom/finish',{id:run.id,log});best=j.best}
 catch(e){show('Level cleared','Save pending',e.message);button('Retry save',save,'go');button('Leave without saving',menu);return}
 function won(){
  show('Best clear  /  '+points(best),s.level===cap?'Garden champion!':'Level '+s.level+' clear!',s.level===cap?'All '+cap+' gardens are safe.':('Up next  ·  '+Bloom.mapName(s.level+1)),s.level===cap?5:4)
  if([5,10,15].includes(s.level+1))card((s.level+1)/5,s.level+1)
  if(s.level<cap)button('Play level '+(s.level+1),()=>start(s.level+1),'go')
  const row=el('div','','row');button('Garden menu',menu,'',row);button('Rankings',()=>ranks(won),'',row)
 }
 won()
}
function point(e){
 const r=field.getBoundingClientRect(),scale=Math.min(r.width/390,r.height/570)
 const x=(e.clientX-r.left-r.width/2)/scale+195,y=(e.clientY-r.top-r.height/2)/scale+285
 const a=Math.round((x-39)/52),b=Math.round((y-51)/52)
 return {x,y,cell:a<0||a>6||b<0||b>9?-1:b*7+a}
}
field.onpointerdown=e=>{
 if(!active||drag)return
 const p=point(e),u=s.units[p.cell]
 if(!u)return
 if(u.hp)return notice('Move a buddy next to this ice. Each hit counts down!')
 field.setPointerCapture(e.pointerId);drag={...p,i:u.i,n:u.n,role:u.role,branch:u.branch,final:u.final,pointer:e.pointerId}
}
field.onpointermove=e=>{if(drag?.pointer===e.pointerId)Object.assign(drag,point(e))}
field.onpointerup=e=>{if(drag?.pointer===e.pointerId){const j=point(e).cell,i=drag.i;drag=null;if(i!==j&&j>=0)move(i,j)
 else if(s.units[i]&&Bloom.titles(s.units[i]).length)notice(Bloom.titles(s.units[i]).join(' + ')+' · Level '+s.units[i].n)
 else if(s.units[i]?.role)notice(Bloom.roles[s.units[i].role].info)
 else notice('Spinning wands hit ordinary jellies and crack ice.')}}
field.onlostpointercapture=field.onpointercancel=e=>{if(drag?.pointer===e.pointerId)drag=null}
$('pause').onclick=pause
$('speed').onclick=()=>{speed=3-speed;$('speed').textContent=speed+'×'}
document.addEventListener('click',e=>{if(e.target.closest('#sound'))pause()},true)
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
let lastPaint=-1
function frame(ms){
 if(ms-lastPaint<29){requestAnimationFrame(frame);return}
 lastPaint=ms
 time=ms/1000
 if(active){
  bank+=Math.min(.5,Math.max(0,time-prev))*30*speed
  while(bank>=1&&active){s.step();bank--;if(s.result)finish()}
  if(s.t>=tipUntil){
   const live=s.units.filter(u=>u&&!u.hp)
   const stranded=s.units.some(v=>v?.hp&&!live.some(u=>Math.hypot(u.x-v.x,u.y-v.y)<=Bloom.stats[u.n][0]+10))
   const marked=s.enemies.find(e=>e.role&&!live.some(u=>u.role===e.role&&Math.hypot(u.x-e.x,u.y-e.y)<=Bloom.radius(u)))
   const need=marked&&Bloom.roles[marked.role]
   $('tip').textContent=need?'Move '+need.name+' '+need.mark+' near the '+need.enemy+' '+need.mark+'!':s.enemies.some(e=>e.boss)?'Follow the boss! Move your strongest buddy ahead of it.':stranded&&Math.floor(s.t/105)%2===1?'Move a buddy beside the glowing ice to free a friend.':live.some(u=>!u.role&&u.n<4&&live.some(v=>!v.role&&v!==u&&u.n===v.n))?'Drag matching numbers together to grow stronger.':'Drag buddies to grass near bends or frozen friends.'
  }
 }
 prev=time
 fx=fx.filter(f=>time-f.t<.6)
 if(active||!field.dataset.painted||fx.length){Art.draw(field,s,drag,fx,time);field.dataset.painted='1'
 updateQueue()
 const remaining=s.next-s.kills
 $('ice').textContent=s.next?'❄ Ice in '+remaining:'❄ All found'
 $('stage').textContent='Level '+s.level;$('hearts').textContent='♥'.repeat(s.lives)+'♡'.repeat(3-s.lives);$('wave').textContent='Wave '+s.wave+' / 3'}
 if(!veil.hidden&&demo)Art.lesson(demo.canvas,demo.key,time-demo.start)
 if(!veil.hidden&&hero&&panel.querySelector("canvas"))Art.hero(panel.querySelector('canvas'),time,hero)
 requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
async function init(){
 show('Tower Defense','Bloom Brigade','Finding your garden…',1)
 try{best=(await board(0)).me?.best||0;menu()}catch{show('Tower Defense','Garden offline','Reconnect to load your progress.',1);button('Retry',init,'go');exit()}
}
if(document.documentElement.dataset.arcLocked)window.addEventListener('arc-account-ready',init,{once:true});else init()
})()
