import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {readFileSync,readdirSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {api} from './worker/server.mjs'
function play(level,seed,delay=24){
 const s=Bloom.create(level,seed),log=[]
 const move=(i,j)=>{
  const upgrade=Bloom.options(s.units[i],s.units[j])?[seed%2]:[]
  if(!s.move(i,j,...upgrade))throw Error(i+' to '+j)
  log.push([s.t,i,j,...upgrade])
 }
 if(level>=2)move(-2,4+seed%3)
 const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
 const tiles=s.units.map((_,i)=>({...Bloom.xy(i),i})).filter(a=>!s.path.includes(a.i))
 const road=s.path.map(Bloom.xy)
 while(!s.result){
  s.step();if(s.result)break
  if(s.choice){move(-1,0);continue}
  if(s.t%delay)continue
  const live=s.units.filter(u=>u&&!u.hp&&!u.role).sort((a,b)=>b.n-a.n)
  const frozen=s.units.filter(u=>u?.hp)
  const pair=live.find(a=>a.n<4&&live.some(b=>b!==a&&b.n===a.n))
  const urgent=s.enemies.filter(e=>e.role).sort((a,b)=>b.d-a.d)
  const open=tiles.filter(a=>!s.units[a.i])
  let helped=false
  for(const e of urgent){
   const specialist=s.units.find(u=>u?.role===e.role)
   const range=Bloom.radius(specialist)
   if(dist(specialist,e)<=range-10)continue
   const path=s.routes[e.lane],next=Bloom.xy(path[Math.min(path.length-1,Math.floor(e.d/5200)+2)])
   const goal=open.filter(a=>dist(a,e)<range).sort((a,b)=>dist(a,next)-dist(b,next))[0]
   if(goal){move(specialist.i,goal.i);helped=true;break}
  }
  if(helped)continue
  const best=live[0],reach=Bloom.stats[best.n][0]
  const enemies=s.enemies.filter(e=>!e.role)
  const boss=enemies.find(e=>e.boss)
  const score=p=>{
   const inRange=t=>dist(p,t)<reach+7
   const targets=enemies.filter(inRange)
   return road.filter(inRange).length*.25+targets.length*2+frozen.filter(inRange).length*4+(boss&&inRange(boss)?15:0)+(best===p?1:0)
  }
  const dest=open.map(p=>[p,score(p)]).sort((a,b)=>b[1]-a[1])[0][0]
  if(pair&&pair===best){move(live.find(b=>b!==pair&&b.n===pair.n).i,pair.i);continue}
  if(score(dest)>score(best)&&(!pair||s.t%(delay*2)===0)){move(best.i,dest.i);continue}
  if(pair)move(live.find(b=>b!==pair&&b.n===pair.n).i,pair.i)
 }
 return {t:s.t,log,lives:s.lives,kills:s.kills,drops:s.drops}
}

function observe(level,seed){
 const events=[]
 const s=Bloom.create(level,seed,(kind,u)=>{
  if(kind!=='drop')return
  assert(u.hp>0&&!s.path.includes(u.i))
  assert.equal(s.kills,events.length===0?1:2*events.length)
  events.push(u.i)
 })
 assert.equal(s.units.filter(Boolean).length,2)
 assert(s.units.every(u=>!u||!u.hp))
 assert(s.path.every(x=>!s.units[x]))
 assert(s.path.every((x,k)=>!k||[1,7].includes(Math.abs(s.path[k-1]-x))))
 while(!s.result)s.step()
 return events
}
assert.deepEqual(observe(1,1),observe(1,1))
assert.notDeepEqual(observe(1,1),observe(1,123456789))
for(const role of [0,1,2,3])for(const enemy of [0,1,2,3]){
 assert.equal(Bloom.accepts(role,{role:enemy}),!enemy||enemy===role)
}
for(const level of [2,8,36,55]){
 const layouts=new Set()
 for(let seed=0;seed<250;seed++){
  const g=Bloom.create(level,seed)
  assert.deepEqual(g.routes,Bloom.create(level,seed).routes)
  layouts.add(JSON.stringify(g.routes))
  for(const road of g.routes){
   assert.equal(new Set(road).size,road.length)
   assert(road.length>=17&&road.length<=32)
   assert(road.every(t=>t>=0&&t<70))
  }
  if(g.routes.length===2)assert.equal(g.routes[0].filter(i=>g.routes[1].includes(i)).length,1)
 }
 console.log(level,layouts.size,'distinct routes in 250 rolls')
 assert(layouts.size>120)
}
for(let r=4;r<=6;r++){
 const s=Bloom.create(2,321)
 assert(s.move(-2,r));assert(!s.move(-2,r))
 for(let i=0;i<65;i++)s.step()
 const u=s.units.find(u=>u?.role===r)
 assert(u)
 const buddy=s.units.find(v=>v&&!v.hp&&!v.role)
 const open=s.units.findIndex((v,i)=>!v&&!s.path.includes(i)&&Math.hypot(Bloom.xy(i).x-u.x,Bloom.xy(i).y-u.y)<80)
 if(open>=0)s.move(buddy.i,open)
 const target={d:27900,x:u.x,y:u.y,hp:500,max:500,lane:0,tick:987,speed:0,role:0}
 s.enemies.splice(0,s.enemies.length,target)
 u.ready=0
 const p=Bloom.xy(s.routes[0][5])
 const cell=s.units.findIndex((v,i)=>!v&&!s.path.includes(i)&&Math.hypot(Bloom.xy(i).x-p.x,Bloom.xy(i).y-p.y)<75)
 if(r!==6&&cell>=0)s.move(u.i,cell)
 s.step()
 if(r===4)assert(target.frozen>s.t)
 if(r===5)assert(target.d<27900)
 if(r===6)assert(buddy.bonus)
 assert(!s.move(-2,4))
}
for(let i=1;i<=Bloom.maxLevel;i++){
 const game=Bloom.create(i,100)
 const expected=Math.min(3,Math.floor(i/5))
 assert.equal(game.countRoles,expected)
 for(const route of game.routes){
  assert.equal(route.at(-1),game.routes[0].at(-1))
  assert(route.every((t,k)=>!k||Math.hypot(Bloom.xy(t).x-Bloom.xy(route[k-1]).x,Bloom.xy(t).y-Bloom.xy(route[k-1]).y)===52))
 }
 const threats=new Set(game.queue.map(e=>e.role))
 assert.equal(threats.size,1+expected)
 assert(game.queue.filter(e=>e.role).every(e=>e.tick>135))
 if(i>=35&&game.routes.length===2)assert.equal(new Set(game.queue.filter(e=>e.w===3).map(e=>e.lane)).size,2)
 for(let k=0;k<135;k++)game.step()
 for(let role=1;role<=expected;role++){
  const u=game.units.find(t=>t?.role===role)
  assert(u&&!u.hp&&threats.has(role))
  assert(!game.path.includes(u.i))
 }
 if(expected){
  const u=game.units.find(t=>t?.role===expected),range=Bloom.radius(u)
  const sprout=game.units.find(t=>t&&!t.hp&&!t.role)
  assert(!game.move(u.i,sprout.i))
  assert(game.move(sprout.i,u.i))
  assert.equal(u.n,2);assert(Bloom.radius(u)>range)
 }

 assert(!Bloom.verify(i,1,[]),'Idle clear on level '+i)
 for(const seed of [0,1,88888888]){
  const win=[24,18,21,16,27,15].reduce((r,d)=>r?.lives?r:play(i,seed,d),null)
  assert(win.lives,'No clear on '+i)
  assert.equal(win.drops,12)
  assert.equal(Bloom.verify(i,seed,win.log),win.t)
 }
}
assert(!Bloom.verify(1,0,[[0,-1,1]]))
assert(!Bloom.verify(1,0,[[0,59,10]]))
assert(!Bloom.verify(30,0,[]))
const db=new DatabaseSync(':memory:')
for(const file of readdirSync('drizzle').filter(n=>n.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+file,'utf8'))
class Stmt{
 constructor(q){this.q=db.prepare(q);this.args=[]}
 bind(...args){this.args=args;return this}
 async all(){return {results:this.q.all(...this.args)}}
 async first(){return this.q.get(...this.args)||null}
 async run(){return this.q.run(...this.args)}
}
const env={DB:{prepare:q=>new Stmt(q),batch:async list=>Promise.all(list.map(x=>x.run()))}}
const cookie='b'.repeat(64),id=createHash('sha256').update(cookie).digest('hex')
db.prepare("INSERT INTO players VALUES(?,'Bunny',0,0,1)").run(id)
async function call(path,body,status=200){
 const req=new Request('https://test/api/'+path,{method:body?'POST':'GET',headers:{cookie:'arc_player='+cookie,'content-type':'application/json'},body:JSON.stringify(body)})
 const r=await api(req,env),j=await r.json()
 assert.equal(r.status,status,JSON.stringify(j));return j
}
await call('bloom/start',{level:2},400)
for(const level of [1,2,1]){
 const run=await call('bloom/start',{level})
 const data={id:run.id,log:play(level,parseInt(run.id.slice(0,8),16)).log}
 await call('bloom/finish',data,400)
 await call('score',{roundId:run.id,score:1,makes:1,shots:1},400)
 db.exec('UPDATE rounds SET started_at=started_at-100000')
 const expected=Math.max(level,run.best)
 assert.equal((await call('bloom/finish',data)).best,expected)
 assert.equal((await call('bloom/finish',data)).best,expected)
 assert.equal((await call('leaderboard?court=bloom')).me.best,expected)
}
await call('bloom/start',{level:101},400)
db.prepare("UPDATE court_scores SET best=99 WHERE court_id='bloom'").run()
const final=await call('bloom/start',{level:100})
assert.equal(final.level,100)
assert.equal(db.prepare("SELECT rounds FROM court_scores WHERE court_id='bloom'").get().rounds,3)
const me=(await call('champions?category=world')).me
assert.equal(me.rating,200)
assert.equal(me.breakdown.defense,1000)
console.log('All 100 gardens cleared and replayed. Score validation, unlocks, retry, guest rankings and world weight passed.')
// Exercise both branches of evolution with a reproducible seed.
for(const seed of [0,1]){
 const s=Bloom.create(1,seed)
 for(const [tick,from,to,pick] of play(1,seed).log){
  while(s.t<tick)s.step()
  if(from===-1){
   const buddy=s.choice
   assert(s.move(-1,1))
   assert.equal(buddy.n,seed===1?5:1)
   break
  }
  assert(s.move(from,to,pick))
 }
}
// Keep the enemy traits observable independently of the random wave order.
{
 const s=Bloom.create(2,52)
 s.units.fill(null);s.queue.length=0;s.t=45
 const unit={tick:1,w:2,lane:0,hp:8,max:10,role:0,speed:100,d:10000,...Bloom.xy(s.path[2])}
 const nurse={...unit,kind:'heal'},runner={...unit,kind:'hop',tick:-31},king={...unit,boss:true,kind:'rage',hp:5}
 s.enemies.push(nurse,runner,king)
 s.step()
 assert.equal(runner.hp,10)
 assert(runner.dashing&&runner.d>king.d&&king.d>nurse.d)
 assert.equal(king.hp,5)
}
{
 const s=Bloom.create(5,11)
 for(let i=0;i<45;i++)s.step()
 const pip=s.units.find(u=>u?.role===1)
 s.enemies.length=0;s.queue.length=0;pip.ready=0
 s.enemies.push({kind:'split',hp:1,max:8,d:15600,speed:0,tick:1,w:2,lane:0,role:0})
 s.step()
 assert.equal(s.enemies.filter(e=>e.kind==='mini').length,2)
 assert.equal(s.enemies[0].hp,2)
 assert.notEqual(s.enemies[0].d,s.enemies[1].d)
}
for(let role=1;role<=6;role++)for(let first=0;first<2;first++)for(let last=0;last<2;last++){
 const g=Bloom.create(15,188)
 if(role>3)assert(g.move(-2,role))
 for(let k=0;k<135;k++)g.step()
 const u=g.units.find(v=>v?.role===role)
 const [a,b]=g.units.filter(v=>v&&!v.role&&!v.hp)
 assert.equal(Bloom.options(a,u).length,2)
 assert(!g.move(a.i,u.i,7))
 assert(g.move(a.i,u.i,first));assert.equal(u.branch,first)
 const firstRange=Bloom.radius(u)
 assert(g.move(b.i,u.i,last));assert.equal(u.final,last)
 assert.equal(Bloom.titles(u).length,2)
 assert.equal(u.n,3)
 assert.equal(Bloom.radius(u),firstRange+10+(last?0:role===6?40:36))
 const dest=g.units.findIndex((v,i)=>!v&&!g.path.includes(i))
 assert(!g.move(u.i,dest,0))
 assert(g.move(u.i,dest))
 assert.deepEqual(Bloom.titles(g.units[dest]),Bloom.titles(u))
}
assert.equal(Bloom.verify(1,42,[[0,-1,0,1]]),false)
console.log('All 24 helper and specialist builds, branch validation and movement passed.')
