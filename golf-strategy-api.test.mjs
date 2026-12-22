import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {dailyApi} from './worker/daily-api.mjs';
import D from './public/daily-core.js';
import A from './public/golf-gesture.js';
const db=new DatabaseSync(':memory:');for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+f,'utf8'));
class S{constructor(q){this.q=q;}bind(...args){this.args=args;return this;}async first(){return db.prepare(this.q).get(...this.args)||null;}async all(){return{results:db.prepare(this.q).all(...this.args)};}async run(){return db.prepare(this.q).run(...this.args);}}
const env={DB:{prepare:q=>new S(q)}},player={id:'world-player',username:'World player'};db.prepare('INSERT INTO players VALUES(?,?,0,0,?)').run(player.id,player.username,0);
const realNow=Date.now;let clock=Date.parse('2026-12-11T18:00:00Z');Date.now=()=>clock;
async function call(path,body){const res=await dailyApi(new Request('https://arc.example'+path,{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined}),env,player);return{status:res.status,data:await res.json()};}
try{
 const old=(await call('/api/daily/start',{mode:'links',controls:'touch'})).data;assert.equal(old.course.version,2);
 clock=Date.parse('2026-12-12T18:00:00Z');
 for(const controls of ['touch','motion'])for(const mode of ['links','par3']){
  const run=(await call('/api/daily/start',{mode,controls})).data;assert.equal(run.course.version,4);const h=run.course.holes[0],shot={club:'seven',aim:Math.atan2(h.cup.y,h.cup.x),shape:-60,samples:A.guideTrace(90,'iron')},payload={id:run.id,controls,revision:0,event:crypto.randomUUID(),shot};
  const expected=D.apply(run.course,run.state,shot),saved=await call('/api/daily/shot',payload);assert.equal(saved.status,200);assert.deepEqual(saved.data.result.points,expected.result.points);assert.equal(saved.data.result.hit.selectedShape,-60);assert.equal(saved.data.revision,1);assert.equal((await call('/api/daily/shot',payload)).data.revision,1,'retry remains idempotent');
  assert.equal((await call('/api/daily/shot',{...payload,event:crypto.randomUUID(),revision:1,shot:{...shot,shape:101}})).status,400);
 }
 for(const date of ['2026-12-13','2026-12-19','2027-02-06']){
  clock=Date.parse(date+'T18:00:00Z');
  for(const controls of ['touch','motion'])for(const mode of ['links','par3'])for(const difficulty of ['normal','tour']){
   const run=(await call('/api/daily/start',{mode,controls,difficulty})).data;assert.equal(run.course.version,5);assert.deepEqual(run.course.holes,D.course(date,mode).holes);
   const h=run.course.holes[0],target=h.routes[0],shot={club:'seven',aim:Math.atan2(target.y,target.x),shape:35,samples:A.guideTrace(100,'iron')},payload={id:run.id,controls,revision:0,event:crypto.randomUUID(),shot};
   const expected=D.apply(run.course,run.state,shot),saved=await call('/api/daily/shot',payload);assert.equal(saved.status,200);assert.deepEqual(saved.data.state,expected.state);assert.deepEqual(saved.data.result.points,expected.result.points);assert.equal((await call('/api/daily/shot',payload)).data.revision,1);
   const resume=(await call('/api/daily/resume?id='+run.id+'&controls='+controls)).data;assert.deepEqual(resume.course,run.course);assert.equal((await call('/api/daily/board?day='+date+'&mode='+mode+'&controls='+controls+'&difficulty='+difficulty)).data.par,run.course.par);
  }
 }
 clock=Date.parse('2026-12-12T18:00:00Z');
 const resumed=(await call('/api/daily/resume?id='+old.id)).data;assert.deepEqual(resumed.course,old.course,'prior-day rounds keep exact geometry and par');assert.equal(resumed.revision,0);
 assert.equal((await call('/api/daily/shot',{id:old.id,controls:'touch',revision:0,event:crypto.randomUUID(),shot:{club:'seven',aim:0,shape:60,samples:A.guideTrace(90,'iron')}})).status,400,'legacy Touch scoring unchanged');
 assert.equal((await call('/api/daily/board?day=2026-12-11&mode=links')).data.par,old.course.par);
 console.log('Strategic API: ranked date transition, preserved old rounds/boards, Touch and Motion curve replay, invalid shape rejection and idempotent scoring passed.');
}finally{Date.now=realNow;db.close();}
