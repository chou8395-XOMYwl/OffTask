import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {partyApi} from './worker/party-api.mjs';
import './public/party-motion.js';
const db=new DatabaseSync(':memory:');
db.exec(readFileSync('drizzle/0010_party.sql','utf8'));
const env={DB:{prepare(sql){
 const q=db.prepare(sql);
 return {bind(...p){return {first:async()=>q.get(...p),run:async()=>q.run(...p)}}}
}}};
const keys=Array.from({length:5},()=>crypto.randomUUID());
let code,clock=100000;
Date.now=()=>clock;
async function call(i,action='poll',extra={}){
 const body=JSON.stringify({action,key:keys[i+1],code,...extra});
 const res=await partyApi(new Request('https://example.org/api/party',{method:'POST',body}),env);
 const view=await res.json();
 assert.equal(res.status,200,view.error);
 assert.equal(view.me,i);
 return view
}
async function start(game){
 code=(await call(-1,'create',{tv:true})).code;
 for(let i=0;i<4;i++)await call(i,'join',{char:i});
 const intro=await call(0,'start',{game});
 clock=intro.until;
 const s=await call(-1);
 assert.equal(s.phase,'action');
 return s.world.born
}
function positionPlayers(place){
 const room=JSON.parse(db.prepare('SELECT state FROM party_rooms WHERE code=?').get(code).state);
 place(room.world);
 db.prepare('UPDATE party_rooms SET state=? WHERE code=?').run(JSON.stringify(room),code)
}
const drive=(i,seq,tap=true)=>call(i,'drive',{phase:'action',vector:[0,0],skill:tap?'skill':'',seq});

// The room handles joystick releases and skill taps separately. A tap that
// arrives after a newer release must still count once, just like solo play.
for(const game of [30,31,39]){
 const born=await start(game);
 positionPlayers(w=>{
  if(game===39)return;
  const a=w.play,k=a.types?.indexOf(a.cue);
  const spot=game===30?a.flowers[0]:{x:(k%3-1)*3.4,z:(Math.floor(k/3)-1)*2.6};
  Object.assign(w.b[0],{x:spot.x,z:spot.z});
  for(let i=1;i<4;i++)Object.assign(w.b[i],{x:spot.x>0?-3:3,z:(i-2)*1.5})
 });
 clock=born+200;
 const idle=await drive(0,2,false);
 assert.ok(!idle.world.b[0].started);
 const tap=await drive(0,1);
 assert.equal(tap.world.b[0].started,true);
 assert.equal(tap.world.b[0].seq,2);
 assert.equal(tap.world.b[0].actionSeq.skill,1);
 assert.deepEqual((await drive(0,1)).world,tap.world);
 assert.deepEqual((await call(-1)).world,tap.world);
 if(game!==39){
  clock=born+Math.round(tap.world.play.end*1000);
  const result=await call(-1);
  assert.ok(result.world.b[0].score>=2);
  assert.equal(result.world.b[1].score,0)
 }
}

// Both phones see the same contested shelter as the TV, even if the
// displaced player rejoins in the middle of the arc.
for(const late of [false,true]){
 const born=await start(30);
 await drive(1,1);
 const end=born+Math.round((await call(-1)).world.play.end*1000);
 clock=end-(late?350:1400);
 await call(-1);
 positionPlayers(w=>{
  const f=w.play.flowers[0],r=Math.hypot(f.x,f.z);
  Object.assign(w.b[0],{x:f.x,z:f.z});
  Object.assign(w.b[1],{x:f.x*(1-.97/r),z:f.z*(1-.97/r),vx:0,vz:0});
  for(const i of [2,3])Object.assign(w.b[i],{x:-f.x,z:-f.z+i-2.5})
 });
 await drive(0,1);
 clock+=50;
 const tv=await call(-1),victim=await call(1,'join'),p=tv.world.b[1];
 assert.deepEqual(victim.world,tv.world);
 assert.deepEqual((await call(0)).world,tv.world);
 assert.equal(p.shoveBy,0);
 assert.ok(p.shoveAt<=tv.world.t&&p.shoveUntil>tv.world.t&&p.guardUntil>p.shoveUntil);
 assert.equal(tv.world.fx.filter(e=>e.kind==='bump'&&e.from===0&&e.by===1).length,1);
 const motion=PartyCore.motion();
 motion.accept(victim,clock,0,false,true);
 clock+=200;
 const predicted=motion.frame(clock)[1],actual=(await call(-1)).world.b[1];
 assert.ok(Math.hypot(predicted.x-actual.x,predicted.z-actual.z)<1e-7);
 assert.deepEqual(victim.world,tv.world,'prediction mutated the room snapshot');
 if(!late)await drive(1,2);
 clock=end;
 const result=await call(-1);
 assert.deepEqual((await call(1)).world,result.world);
 assert.deepEqual((await call(0)).world,result.world);
 assert.ok(result.world.b[0].score>=2);
 if(late)assert.equal(result.world.b[1].score,1);
 else assert.ok(result.world.b[1].score>=2)
}
db.close();
console.log('Verified neutral taps, late and recovered bumps, prediction, rejoin and TV agreement.');
