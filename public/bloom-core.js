// Fixed 30 Hz simulation shared with the score verifier. All distances in board pixels.
globalThis.Bloom=(()=>{
const dirs=Array.from({length:360},(_,i)=>[Math.cos(i*Math.PI/180),Math.sin(i*Math.PI/180)].map(x=>Math.round(x*10000)/10000))
const stats=[null,[58,6,1,1],[66,7,2,1],[76,8,3,2],[92,9,4,5],[106,10,5,7]]
const xy=i=>({x:39+i%7*52,y:51+Math.floor(i/7)*52})
const motifs=['Clover Creek','Peach Picnic','Bluebell Bay','Honey Hollow','Moonberry Hill']
const maxLevel=100
const roles=[null,
 {name:'Pip',type:'Ranged',enemy:'Gliders',mark:'➤',color:'#126eaa',range:162,delay:18,damage:3,info:'Shoots far down the road. Only Pip can hit Gliders.'},
 {name:'Lumi',type:'Magic',enemy:'Wisps',mark:'✦',color:'#8142c5',range:116,delay:24,damage:4,info:'Links up to three targets and slows them. Only Lumi can hit Wisps.'},
 {name:'Poppy',type:'Blast',enemy:'Shells',mark:'✹',color:'#cf4935',range:94,delay:32,damage:6,info:'Bursts in a circle and recharges. Only Poppy can crack Shells.'}]
roles.push(
 {name:'Flurry',type:'Frost',color:'#16728c',range:110,delay:88,info:'Freezes a group in place. Best near bends and fast Hoppers.'},
 {name:'Gust',type:'Wind',color:'#26785c',range:128,delay:64,info:'Blows the leading jelly back up the road. Guard the cottage.'},
 {name:'Honey',type:'Boost',color:'#ab5814',range:86,info:'Adds damage to buddies inside her golden circle. Group them together.'})
const traits={
 hop:{name:'Hopper',color:'#ffad50',info:'Orange ears flash before a sprint.'},
 heal:{name:'Nurse',color:'#65dcaa',info:'Heals nearby jellies. Catch the green cap early.'},
 split:{name:'Twins',color:'#fa86ce',info:'Pop the pink pair and two tiny jellies scatter.'},
 rage:{name:'Ember King',color:'#ff6959',info:'The crowned boss rushes at half health.'}
}
const forks=['Twin Brooks','Ribbon Falls','Lily Gates','Orchard Loop','Foxglove Pass']
const forkIndex=l=>l>=8&&(l%2===0||l>=31&&l%3===0)?(Math.floor(l/2)-4)%5:-1
const mapName=l=>forkIndex(l)<0?motifs[(l-1)%5]:forks[forkIndex(l)]
// Each option is part of the move log so the server replays the same build.
const paths=[
 [['Longstem','Reach 24 pixels farther. Catch jellies across bends.'],['Briar','Deal 1 extra damage per hit. Good for bosses.']],
 [['Twinshot','Hit a second jelly in range.'],['Bullseye','Deal 3 extra damage to one target.']],
 [['Starlight','Chain through up to 5 jellies.'],['Moonbind','Slow each target for twice as long.']],
 [['Fireworks','Increase blast radius from 72 to 104 pixels.'],['Cherry bomb','Deal 5 extra damage at the center.']],
 [['Deep frost','Freeze groups for half a second longer.'],['Icicle','Deal 3 damage to every frozen target.']],
 [['Crosswind','Push back two jellies at once.'],['Gale','Double the distance of each push.']],
 [['Meadow','Extend the golden circle by 32 pixels.'],['Royal jelly','Give each nearby attacker 1 more damage.']]
]
const finalPaths=[['Far sight','Extend ability range by 36 pixels.'],['Quickstep','Cut the wait between casts by 25%.']]
const honeyFinal=[['Orchard','Extend the golden circle by 40 pixels.'],['Nectar','Nearby attackers gain 2 more damage.']]
function options(u,v){
 if(!u||!v||u===v||u.hp||v.hp||u.role)return null
 if(v.role&&u.n===1&&v.n<3)return v.n===1?paths[v.role]:v.role===6?honeyFinal:finalPaths
 return !v.role&&u.n===2&&v.n===2?paths[0]:null
}
function titles(u){
 const a=[]
 if(u.branch!=null)a.push(paths[u.role][u.branch][0])
 if(u.final!=null)a.push((u.role===6?honeyFinal:finalPaths)[u.final][0])
 return a
}
const radius=u=>u.role?roles[u.role].range+10*(u.n-1)+(u.role===6&&u.branch===0?32:0)+(u.final===0?(u.role===6?40:36):0):stats[u.n][0]+(u.branch===0?24:0)
const accepts=(role,e)=>!e.role||e.role===role
function create(level,seed,emit=()=>{}){
 // Layout, spawn rewards and evolution rolls use independent streams.
 let state=(seed^Math.imul(level,0x9e3779b9))>>>0
 function pick(n){
  state=(state+0x6d2b79f5)>>>0
  let h=Math.imul(state^(state>>>15),state|1)
  h^=h+Math.imul(h^(h>>>7),h|61)
  return Math.floor(((h^(h>>>14))>>>0)*n/4294967296)
 }
 const theme=(level-1)%5,mirror=pick(2),invert=level>1&&pick(2)
 const id=(x,y)=>7*(invert?9-y:y)+(mirror?6-x:x)
 const fork=forkIndex(level),countRoles=Math.min(3,Math.floor(level/5))
 function trace(points,flip){
  let [x,y]=points[0]
  const out=[],cell=()=>id(flip?6-x:x,y)
  for(const [u,v] of points){while(x!==u||y!==v){out.push(cell());x+=Math.sign(u-x);y+=Math.sign(v-y)}}
  out.push(cell());return out
 }
 // Alternate wide turns with narrow ones. Leave grass between parallel roads.
 function bands(span,n){
  const gaps=Array(n).fill(2)
  for(let i=2*n;i<span;i++)gaps[pick(n)]++
  return gaps
 }
 function solo(){
  const vertical=level>1&&pick(3)===0
  const width=vertical?9:6,height=vertical?6:9
  for(let trial=0;trial<60;trial++){
   const n=vertical?2+pick(2):3+pick(2)
   let x=pick(3),y=height
   const points=[[x,y]],gaps=bands(height,n)
   for(let j=0;j<=n;j++){
    x=j%2?pick(vertical?4:3):width-pick(vertical?4:3)
    points.push([x,y])
    if(j<n){y-=gaps[j];points.push([x,y])}
   }
   const route=trace(vertical?points.map(([x,y])=>[y,9-x]):points,false)
   if(route.length>=26&&route.length<=32)return route
  }
  return trace([[0,9],[6,9],[6,6],[1,6],[1,3],[6,3],[6,0],[1,0]],false)
 }
 function side(flip){
  let x=pick(2)*2,y=9
  const turns=3+pick(2),gaps=bands(9,turns),points=[[x,y]]
  for(const gap of gaps){
   x=2-x;points.push([x,y]);y-=gap;points.push([x,y])
  }
  points.push([3,0])
  return trace(points,flip)
 }
 const routes=fork<0?[solo()]:[side(false),side(true)]
 const path=[...new Set(routes.flat())]
 const units=Array(70).fill(null),enemies=[],queue=[]
 const s={helper:0,routes,countRoles,kills:0,drops:0,next:1,theme,level,units,path,enemies,queue,t:0,lives:3,wave:1,choice:null,result:'',move,step}
 let serial=0
 function spawn(i,hp=0,role=0){units[i]={i,role,ready:0,...xy(i),hp,n:1,angle:0,uid:++serial,hits:{}}}

 // Independent seeded stream keeps the placement replayable and evolution rolls separate.
 let rng=(seed^0x92ad5c8d)>>>0
 const grass=units.map((_,i)=>i).filter(i=>!path.includes(i))
 function place(target,role=0){
  const p=xy(target),dist=i=>(xy(i).x-p.x)**2+(xy(i).y-p.y)**2
  const i=grass.filter(i=>!units[i]).sort((a,b)=>dist(a)-dist(b))[0]
  spawn(i,0,role)
  if(role)emit('join',units[i])
 }
 place(routes[0][2]);place(routes[0][Math.floor(routes[0].length*.46)])
 const neighbors=units.map((_,i)=>grass.filter(j=>Math.abs(j-i)===7||(Math.abs(j-i)===1&&Math.floor(i/7)===Math.floor(j/7))))
 function reward(){
  if(++s.kills!==s.next)return
  const empty=i=>!units[i],awake=i=>units[i]&&!units[i].hp
  const open=grass.filter(i=>empty(i)&&neighbors[i].some(j=>empty(j)||awake(j)))
  // Give the first rescue a head start, then scatter pods across the garden.
  const nearby=open.filter(i=>neighbors[i].some(awake))
  // Prefer sites with a free tile for a rescue, away from automatic thaw chains.
  const remote=open.filter(i=>neighbors[i].some(empty)&&!neighbors[i].some(awake))
  const tutorial=s.drops===0||s.drops===1&&level<=3
  const pool=tutorial&&nearby.length?nearby:remote.length?remote:open
  if(!pool.length){s.next++;return}
  rng=(Math.imul(rng,1664525)+1013904223)>>>0
  const tile=pool[Math.floor(rng/4294967296*pool.length)]
  const hp=s.drops===0?1:2+Number(s.drops>=4)+Number(level>=16&&s.drops>=6)
  spawn(tile,hp);units[tile].born=s.t
  s.drops++
  s.next=s.drops>=12?null:s.drops*2
  emit('drop',units[tile])
 }
 const pace=1+Math.min(29,level-1)*.012+Math.max(0,level-30)*.003
 const scale=1+Math.min(29,level-1)*.14+Math.max(0,level-30)*.035
 const kinds=['hop']
 if(level>=4)kinds.push('heal')
 if(level>=7)kinds.push('split')
 const featured=kinds[pick(kinds.length)]
 let tick=20
 for(let w=1;w<=3;w++){
  let count=7+w+Math.min(6,Math.floor(level/3))
  for(let j=0;j<count;j++){
   const boss=w===3&&j===count-1
   const lane=routes.length===1?0:level>=35&&w===3?Math.floor(j/4)%2:(w-1)%2
   const marked=countRoles&&!boss&&w>1&&j%(level>=50?3:4)===1
   const role=marked?1+(countRoles-1+Math.floor(j/(level>=50?3:4))+w-2)%countRoles:0
   const hp=role?Math.ceil(roles[role].damage*(1+level/25+(w===3?.6:0))):
    Math.ceil(scale*(boss?24:w===1?.95/scale:w===2?2.3:6.6)*(boss&&level%5===0?1.15:1))
   let kind=''
   if(boss&&level>=9)kind='rage'
   else if(!role&&!boss&&level>1&&w>1&&j%4===2)kind=j===2?featured:kinds[pick(kinds.length)]
   if(!role&&!boss&&[2,4,7].includes(level)&&w===2&&j===2)kind=kinds.at(-1)
   queue.push({kind,tick,w,lane,role,boss,hp,max:hp,d:0,speed:Math.round(100*pace*(boss?1.23:role?1.42:1.65)),...xy(routes[lane][0])})
   tick+=Math.round((fork<0?35:44)/pace)
  }
  tick+=fork<0?120:155
 }
 s.preview=[...new Set(queue.map(e=>e.kind).filter(Boolean))]
 s.end=queue.at(-1).tick
 function move(i,j,pick){
  if(pick!==undefined&&(![0,1].includes(pick)||s.choice||!options(units[i],units[j])))return false
  if(s.result)return false
  if(i===-2){
   if(s.t||level<2||s.helper||![4,5,6].includes(j))return false
   s.helper=j;return true
  }
  if(s.choice){
   if(i!==-1||![0,1].includes(j))return false
   const u=s.choice;s.choice=null;delete u.branch
   seed=(Math.imul(1664525,seed)+1013904223)>>>0
   u.n=j?(seed%4===0?5:1):4
   emit(u.n===1?'miss':'evolve',u);return true
  }
  const u=units[i],v=units[j]
  if(u&&!u.hp&&!u.role&&u.n===1&&v?.role&&v.n<3){
   if(pick!==undefined)v[v.n===1?'branch':'final']=pick
   units[i]=null;v.n++;emit('boost',v);return true
  }
  if(!u||u.hp||i===j||j<0||j>=70||path.includes(j)||v&&(u.role||v.role||v.hp||v.n!==u.n||u.n>=4))return false
  units[i]=null;units[j]=u;Object.assign(u,xy(j),{i:j})
  if(v){if(pick!==undefined)u.branch=pick;if(u.n===3)s.choice=u;else u.n++;emit('merge',u)}else emit('move',u)
  return true
 }
 function damage(e,n){
  e.hp-=n;e.flash=s.t+3
  if(e.hp>0){emit('tap',e);return}
  enemies.splice(enemies.indexOf(e),1);emit('pop',e)
  if(e.kind==='split'){
   const hp=Math.max(1,Math.ceil(e.max*.13))
   for(let j=0;j<2;j++){
    const baby={...e,kind:'mini',tick:10000+e.tick*2+j,hp,max:hp,d:Math.max(0,e.d-j*3200),speed:Math.round(e.speed*(j?.85:1.12))}
    position(baby);enemies.push(baby)
   }
   emit('twins',e)
  }
  if(!e.boss&&e.kind!=='mini')reward()
 }
 function position(e){
  const route=routes[e.lane],f=Math.floor(e.d/5200)
  if(f>=route.length-1)return false
  const p=xy(route[f]),q=xy(route[f+1]),r=e.d%5200/5200
  e.x=p.x+(q.x-p.x)*r;e.y=p.y+(q.y-p.y)*r
  return true
 }
 function cast(u){
  if(u.role===6||u.ready>s.t)return
  const spec=roles[u.role],near=(p,q,r)=>(p.x-q.x)**2+(p.y-q.y)**2<=r*r
  const available=enemies.filter(e=>accepts(u.role,e)).sort((a,b)=>Number(!!b.role)-Number(!!a.role)||b.d-a.d)
  const first=available.find(e=>near(u,e,radius(u)))
  if(!first)return
  u.ready=s.t+Math.round(spec.delay*(u.final===1?.75:1))
  if(u.role>=4){
   const targets=available.filter(e=>near(u,e,radius(u))).slice(0,u.role===4?Infinity:u.branch===0?2:1)
   emit('cast',{branch:u.branch,x:u.x,y:u.y,role:u.role,targets:targets.map(({x,y})=>({x,y}))})
   for(const e of targets){
    if(u.role===4){
     e.frozen=s.t+Math.round((24+u.n*6+(u.branch===0?15:0))*(e.boss?.45:1))
     if(u.branch===1)damage(e,3)
    }
    else{e.d=Math.max(0,e.d-Math.round((6200+u.n*1700)*(u.branch===1?2:1)*(e.boss?.32:1)));position(e)}
   }
   return
  }
  const targets=[first]
  if(u.role===1&&u.branch===0){
   const second=available.find(e=>e!==first&&near(u,e,radius(u)))
   if(second)targets.push(second)
  }
  if(u.role===2){
   while(targets.length<(u.branch===0?5:3)){
    const next=available.find(e=>!targets.includes(e)&&near(e,targets.at(-1),84))
    if(!next)break
    targets.push(next)
   }
  }
  if(u.role===3)targets.push(...available.filter(e=>e!==first&&near(first,e,u.branch===0?104:72)))
  emit('cast',{branch:u.branch,x:u.x,y:u.y,role:u.role,targets:targets.map(({x,y})=>({x,y}))})
  for(const e of targets){
   if(u.role===2)e.slow=s.t+(u.branch===1?54:27)
   const extra=u.branch===1?(u.role===1?3:u.role===3&&e===first?5:0):0
   damage(e,(e.role?spec.damage+2*(u.n-1):u.n)+u.bonus+extra)
  }
 }
 function step(){
  if(s.result||s.choice)return
  s.t++
  for(let r=1;r<=countRoles;r++)if(s.t===45*r)place(routes[0][3*r],r)
  if(s.t===65&&s.helper)place(routes[0][6],s.helper)
  const upcoming=queue[0]
  if(upcoming&&routes.length>1&&upcoming.tick-s.t===75&&upcoming.w>s.wave)emit('switch',upcoming)
  if(queue[0]?.tick===s.t){const e=queue.shift();s.wave=e.w;enemies.push(e);if(e.boss)emit('boss',e)}
  for(let k=enemies.length-1;k>=0;k--){
   const e=enemies[k],age=s.t-e.tick
   const frozen=e.frozen>s.t
   e.dashing=!frozen&&((e.kind==='hop'&&age%96>=75)||(e.kind==='rage'&&e.hp*2<=e.max))
   if(!frozen)e.d+=Math.round(e.speed*(e.slow>s.t?.62:1)*(e.dashing?(e.boss?1.32:2.15):1))
   if(e.kind==='heal'&&!frozen&&age%65===45){
    for(const friend of enemies)if(friend!==e&&!friend.boss&&friend.hp<friend.max&&(friend.x-e.x)**2+(friend.y-e.y)**2<=10000){
     friend.hp=Math.min(friend.max,friend.hp+Math.ceil(friend.max*.16));emit('heal',friend)
    }
   }
   if(!position(e)){enemies.splice(k,1);s.lives=Math.max(0,s.lives-(e.boss?3:1));emit('hurt',e);continue}
  }
  const ice=units.filter(u=>u?.hp),honey=units.find(u=>u?.role===6)
  for(const u of units){
   if(!u||u.hp)continue
   u.bonus=honey&&u!==honey&&(u.x-honey.x)**2+(u.y-honey.y)**2<=radius(honey)**2?honey.n+Number(honey.branch===1)+2*Number(honey.final===1):0
   if(u.role)cast(u)
   const [,spin,arms,power]=stats[u.n],reach=u.role?stats[u.n][0]:radius(u)
   u.angle=(u.angle+spin)%360
   for(let m=0;m<arms;m++){
    const [dx,dy]=dirs[(u.angle+360*m/arms)%360]
    function hit(v,r){
     const x=v.x-u.x,y=v.y-u.y,d=x*dx+y*dy
     return d>0&&d<reach+r*.6&&Math.abs(x*dy-y*dx)<r
    }
    for(const v of ice)if(v.hp&&s.t-v.born>=10&&hit(v,17)&&(u.hits[v.uid]||0)<=s.t){
     u.hits[v.uid]=s.t+Math.floor(230/spin/arms)
     v.hp--;emit(v.hp?'chip':'free',v)
    }
    if(u.role)continue
    for(let k=enemies.length-1;k>=0;k--){
     const e=enemies[k],key=-e.tick
     if(!accepts(0,e)||(u.hits[key]||0)>s.t||!hit(e,e.boss?25:17))continue
     u.hits[key]=s.t+Math.floor(230/spin/arms)
     damage(e,power+u.bonus+Number(u.branch===1))
    }
   }
  }
  if(!s.lives)s.result='lost'
  else if(!queue.length&&!enemies.length)s.result='won'
 }
 return s
}
function verify(level,seed,log){
 if(!Array.isArray(log)||log.length>400)return false
 const s=create(level,seed)
 for(const row of log){
  if(!Array.isArray(row)||![3,4].includes(row.length)||!row.every(Number.isSafeInteger))return false
  const [t,i,j,pick]=row
  if(t<s.t||t>4200)return false
  while(s.t<t){if(s.choice||s.result)return false;s.step()}
  if(!s.move(i,j,pick))return false
 }
 while(!s.result&&!s.choice&&s.t<4200)s.step()
 return s.result==='won'?s.t:false
}
return {options,titles,traits,roles,radius,accepts,mapName,maxLevel,xy,create,verify,stats,motifs}
})();
