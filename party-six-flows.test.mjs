// One New Six playlist, four phones and up to two paired displays.
// Replay delayed packets at the Worker and compare every public score.
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from './worker/server.mjs';
const C=globalThis.PartyCore,db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind(...args){return {first:async()=>q.get(...args),run:async()=>q.run(...args)}}}
}}};
let now=Date.now();
Date.now=()=>now;
const turn=s=>({phase:s.phase,turn:s.turn,warmupId:s.warmup?.id});
const board=s=>[s.phase,s.game,s.turn,s.until,s.warmup,s.series,s.start,s.world,s.people.map(p=>[p.char,p.name,p.total,p.earned])];
async function play(partyMode){
 const tv=partyMode!=='remote',hybrid=partyMode==='hybrid';
 const phones=[0,1,2,3],screens=hybrid?[4,5]:tv?[4]:[],devices=[...phones,...screens];
 const keys=devices.map(()=>crypto.randomUUID()),ids=phones.map(()=>crypto.randomUUID());
 let code,away,where=partyMode;
 async function call(i,action='poll',params={},status=200){
  const body=JSON.stringify({action,code,key:keys[i],...params});
  const r=await api(new Request('https://example.org/api/party',{method:'POST',headers:{'content-type':'application/json'},body}),env);
  const s=await r.json();
  assert.equal(r.status,status,where+' '+action+' '+s.error);
  if(status===200){
   assert.equal(s.me,i<4?i:-1,where+' seat');
   assert.equal(s.host,i===0,where+' host');
   assert.equal(s.waitingSeat,undefined)
  }
  return s
 }
 const profile=i=>({name:'P'+i,char:i,screenId:hybrid&&i>=2?2:1,directId:ids[i]});
 code=(await call(tv?4:0,'create',{tv,partyMode,...profile(0)})).code;
 if(tv)await call(0,'join',profile(0));
 if(hybrid)await call(5,'connectScreen',{pin:(await call(0,'screenPin')).pin});
 for(const i of phones.slice(1))await call(i,'join',profile(i));
 // Keep foreground leases alive even while jumping over long idle spans.
 let pulse=now;
 async function advance(time){
  assert(time>=now,where+' clock');
  while(pulse+3200<=time){
   now=pulse+=3200;
   for(const i of devices)if(i!==away)await call(i)
  }
  now=time
 }
 async function sync(time=now){
  await advance(time);
  const host=await call(0);
  for(const i of devices){
   if(i===away)continue;
   const s=i===0?host:await call(i);
   assert.deepEqual(board(s),board(host),where+' device '+i);
   assert.equal(s.screenOn,tv,where+' display '+i);
   if(!tv){
    assert.equal(s.direct.id,ids[i]);
    assert.deepEqual(s.direct.peers.map(p=>p.id),ids.filter((_,j)=>j!==i&&j!==away))
   }else if(i>=4)assert.deepEqual(s.link.peers.map(p=>p.seat),phones.filter(j=>!hybrid||profile(j).screenId===s.screenId))
  }
  return host
 }
 async function exercise(s){
  const born=s.world.born,a=s.world.play,seq=phones.map(()=>0);
  let first;
  const at=t=>sync(born+t);
  async function send(i,t,vector,button,lag=0,stage){
   await advance(born+t+lag);
   const data={...turn(s),vector,seq:++seq[i],...stage};
   if(button!=null)Object.assign(data,{button,skill:'skill',pressedAt:born+t});
   const r=await call(i,'drive',data);
   if(!first&&i===0){
    first=data;
    assert.deepEqual(board(await call(i,'drive',data)),board(r),where+' repeated input')
   }
   return r.world
  }
  if(s.game===46){
   // A guard pressed 25ms before impact arrives 225ms after contact.
   const foe=s.world.b[0].foe;
   const hook=await send(foe,700,[-1,0],0);
   assert.equal(hook.b[foe].land,825);
   await send(0,800,[0,-1],1,250);
   const defended=await at(1150);
   assert.equal(defended.world.b[0].counter,1545);
   for(let j=0;j<10;j++)await send(0,1200+j*150,[j%2?-1:1,0],j%2?0:2);
   const ring=(await at(3000)).world;
   assert(ring.b[foe].ko);
   assert.equal(ring.b[0].score,20);
   assert.equal(ring.b[foe].score,0)
  }else if(s.game===47){
   // Cross the physical contact boundary in transit. The original press
   // timestamp still wins the sweep and the other three seats are tripped.
   const end=Math.round(a.end*1000);
   await send(0,end-120,[1,0],0,220);
   const judged=(await at(end+350)).world;
   assert.deepEqual(judged.play.winners,[0]);
   assert(judged.b.slice(1).every(p=>p.tripped));
   assert.equal(judged.b[0].score,6)
  }else if(s.game===48){
   await send(0,120,[-1,0],0,90);
   await send(0,225,[0,-1],0,90);
   const jump=await send(0,1075,[0,0],0,180);
   assert.equal(jump.b[0].release,1075);
   assert.equal(jump.b[0].cm,1125);
   let p=jump.b[0],i=0;
   while(p.wallAt<0&&i<12){
    const hand=i%2?1:-1;
    p=(await send(0,1300+i++*400,[hand,0],Number(hand>0),100)).b[0]
   }
   assert.equal(p.cm,2500);
   await send(0,p.wallAt+400,[1,0],1,150);
   const turned=(await sync()).world.b[0];
   assert.equal(turned.kick,p.wallAt+400);assert.equal(turned.cm,3030)
  }else if(s.game===49){
   const build={stage:a.round,mode:'build'},race={stage:a.round,mode:'race'};
   // A seeded rotation decides whether this phone starts with the
   // bridge or spring. Exercise Cycle and land on the bridge either way.
   const start=s.world.b[0].tool;
   assert(start===0||start===1);
   const presses=start===1?3:1;
   for(let j=0;j<presses;j++){
    const cycled=await send(0,200+j*200,[0,0],0,0,build);
    assert.equal(cycled.b[0].tool,(start+j+1)%3)
   }
   const field=await send(0,800,[0,0],1,0,build);
   const pad=field.b[0].pad;
   assert.deepEqual([field.play.tiles[pad].owner,field.play.tiles[pad].k],[0,8]);
   const go=(await at(6750)).world;
   assert.equal(go.play.mode,'race');
   // A placement packet after the starting bell must not become a dash.
   const late=await send(0,6690,[0,0],1,110,build);
   assert(!late.b[0].boost);
   for(let k=0;k<4;k++)await send(0,6850+650*k,[1,0],0,0,race);
   const home=(await at(9700)).world;
   assert(home.b[0].arrived);
   assert.equal(home.b[0].score,8+(home.play.tiles[pad].used?1:0));
   assert.equal(home.play.tiles[pad].owner,0)
  }else if(s.game===50){
   const pair=s.world.b[0].pair,team=a.pairs[pair].seats;
   const docks=new Set();
   let w=s.world;
   for(let t=100;t<29000&&w.play.pairs[pair].finish==null;t+=200){
    docks.add(w.play.pairs[pair].stage);
    const tasks=team.map(i=>C.festival.games[50].cue(w,i));
    for(const [k,i] of team.entries()){
     const {vector,tap}=tasks[k];
     w=await send(i,t,vector,tap?0:undefined)
    }
   }
   assert.deepEqual([...docks],[0,1,2,3]);
   const finish=(await sync()).world;
   assert(finish.play.pairs[pair].finish>0);
   assert(finish.b[0].score>16);
   assert(team.every(i=>finish.b[i].score===finish.b[0].score))
  }else{
   assert.equal(s.game,51);
   // Move from the red corner toward the first speed strip and box.
   await send(0,0,[1,0]);
   await send(0,450,[0,0]);
   assert((await at(1500)).world.b[0].boost>0);
   const gift=(await at(2500)).world.b[0];
   assert(gift.item>0);
   const used=await send(0,2500,[0,0],1);
   assert.equal(used.b[0].item,0);
   const slide=await send(0,2750,[0,0],0);
   assert(slide.b[0].drift>slide.t&&slide.b[0].charge);
   if(!s.warmup){
    const hold=await send(0,3000,[0,0],2,150);
    assert(hold.b[0].held);
    const release=await send(0,4100,[0,0],3,150);
    assert(release.b[0].released)
   }
   const exit=(await at(4350)).world.b[0];
   assert(!exit.charge&&(s.warmup?exit.turbo===1:exit.turbo===3&&exit.boost>0));
   let kart=exit;
   if(!s.warmup)for(let t=4350;t<59000&&!kart.finishMs;t+=600){
    const wheel=Math.max(-1,Math.min(1,-kart.x*.25));
    kart=(await send(0,t,[wheel,0])).b[0]
   }
   if(!s.warmup)assert(kart.finishMs&&kart.score>=2000);
   assert(kart.score>0)
  }
  return first
 }
 const lineup=[46,47,48,49,50,51];
 let intro=await call(0,'series',{mode:'newSix'}),total=0;
 assert.deepEqual(intro.series.playlist,lineup);
 for(const [j,game] of lineup.entries()){
  where=partyMode+' '+C.games[game];
  assert.equal(intro.game,game);assert.equal(intro.phase,'intro');
  assert.equal(intro.series.round,j+1);
  const warm=await call(0,'groupPractice',turn(intro));
  const practice=await sync(warm.until);
  assert.equal(practice.phase,'action');assert(practice.warmup);
  const stale=await exercise(practice);
  const reset=await call(0,'startScoring',{id:warm.warmup.id});
  const live=await sync(reset.until);
  assert(!live.warmup&&live.world.b.every(p=>!p.score&&!p.seq));
  assert.equal(live.people[0].total,total);
  assert.deepEqual(board(await call(0,'drive',stale)),board(live),where+' practice replay');
  if(game===50)assert.deepEqual(live.world.play.pairs.map(p=>p.seats),practice.world.play.pairs.map(p=>p.seats));
  // This guest is offscreen for the entire scored exchange. Rotate the
  // peer ID on their return, including a late hide from the old tab.
  away=game===50?phones.find(i=>live.world.b[i].pair!==live.world.b[0].pair):2;
  const hide={hidden:true,visibilityStamp:now};
  await call(away,'poll',hide);
  const replay=await exercise(live);
  const back=await call(away,'join',{visibilityStamp:now});
  if(!tv){
   ids[away]=crypto.randomUUID();
   await call(away,'poll',{directId:ids[away]});
   await call(away,'poll',hide)
  }
  away=undefined;
  const shared=await sync();
  assert.deepEqual(board(shared),board(back),where+' reconnect');
  assert.deepEqual(board(await call(0,'drive',replay)),board(shared),where+' stale live input');
  let done=shared;
  while(done.phase==='action'){
   assert(done.until>now,where+' stalled');
   done=await sync(Math.min(done.until,now+3400))
  }
  assert.equal(done.phase,game===51?'done':'break',where);
  assert(done.start[0].score>0&&done.people[0].earned>0,where+' points');
  total+=done.people[0].earned;
  assert.equal(done.people[0].total,total,where+' running score');
  if(game!==51)intro=await sync(done.until)
 }
}
for(const mode of ['couch','remote','hybrid'])await play(mode);
db.close();
console.log('New Six passed all 6 shared practices, scored rounds, input timing, reconnects, scoring and final standings in TV, Remote and two-screen Hybrid mode.');
