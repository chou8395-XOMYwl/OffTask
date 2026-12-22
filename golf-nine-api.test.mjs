import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync,readdirSync} from 'node:fs';import {dailyApi} from './worker/daily-api.mjs';import D from './public/daily-core.js';import A from './public/golf-gesture.js';
const db=new DatabaseSync(':memory:');for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+f,'utf8'));
class S{constructor(q){this.q=q;this.args=[];}bind(...args){this.args=args;return this;}async first(){return db.prepare(this.q).get(...this.args)||null;}async all(){return{results:db.prepare(this.q).all(...this.args)};}async run(){return db.prepare(this.q).run(...this.args);}}
const env={DB:{prepare:q=>new S(q)}},player={id:'nine-player',username:'Player'},other={id:'other-player',username:'Other'};for(const p of [player,other])db.prepare('INSERT INTO players VALUES(?,?,0,0,?)').run(p.id,p.username,0);
async function call(path,body,p=player){const r=await dailyApi(new Request('https://offtask.example'+path,{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined}),env,p);return{status:r.status,data:await r.json()};}
const miss={club:'seven',aim:0,samples:[{t:0,a:0,r:100},{t:.2,a:0,r:100}]};assert.equal(D.simulate(D.championshipCourse('heritage').holes[0],{x:0,y:0},miss).hit,null);
for(const controls of ['touch','motion'])for(const difficulty of ['normal','pro','tour'])for(const mode of D.championships.map(c=>c.id)){
 const payload={mode,controls,difficulty,startKey:crypto.randomUUID()},started=await call('/api/courses/start',payload);assert.equal(started.status,200);let run=started.data;assert.equal(run.course.holes.length,9);assert.equal(run.course.par,35);assert.equal(run.controls,controls);assert.equal(run.difficulty,difficulty);assert.equal((await call('/api/courses/start',payload)).data.id,run.id);
 assert.equal((await call('/api/courses/start',{...payload,difficulty:difficulty==='normal'?'pro':'normal'})).status,409);
 const h=run.course.holes[0],target=h.routes[0],shot={club:'seven',aim:Math.atan2(target.y,target.x),shape:25,samples:A.guideTrace(100,'iron')},q={id:run.id,controls,revision:0,event:crypto.randomUUID(),shot},expected=D.apply(run.course,run.state,shot),saved=await call('/api/courses/shot',q);assert.equal(saved.status,200);assert.deepEqual(saved.data.state,expected.state);assert.deepEqual(saved.data.result.points,expected.result.points);run=saved.data;
 assert.equal((await call('/api/courses/shot',q)).data.revision,1);assert.equal((await call('/api/courses/shot',{...q,event:crypto.randomUUID()})).status,409);
 assert.equal((await call('/api/courses/resume?id='+run.id+'&controls='+controls,null,other)).status,404);assert.equal((await call('/api/courses/resume?id='+run.id+'&controls='+(controls==='touch'?'motion':'touch'))).status,404);
 assert.deepEqual((await call('/api/courses/resume?id='+run.id+'&controls='+controls)).data.course,run.course);
 const catalog=(await call('/api/courses?controls='+controls+'&difficulty='+difficulty)).data;assert.equal(catalog.courses.length,4);assert.equal(catalog.courses.find(c=>c.course.mode===mode).run.id,run.id);
 assert.equal((await call('/api/courses/board?mode='+mode+'&controls='+controls+'&difficulty='+difficulty)).data.entries.length,0,'unfinished excluded');
 while(!run.state.done){const r=await call('/api/courses/shot',{id:run.id,controls,revision:run.revision,event:crypto.randomUUID(),shot:miss});assert.equal(r.status,200);run=r.data;}
 assert.equal(run.state.cards.length,9);assert.equal(run.state.total,run.state.cards.reduce((n,c)=>n+c.strokes,0));assert.equal((await call('/api/courses/shot',{id:run.id,controls,revision:run.revision,event:crypto.randomUUID(),shot:miss})).status,409);
 const board=(await call('/api/courses/board?mode='+mode+'&controls='+controls+'&difficulty='+difficulty)).data;assert.equal(board.entries.length,1);assert.equal(board.entries[0].total,run.state.total);assert.equal(board.entries[0].rank,1);assert.equal(board.par,35);assert(board.allTime);
 // An improved completed score replaces the previous best, with ties sharing rank.
 const row=db.prepare('SELECT * FROM championship_runs WHERE id=?').get(run.id);const insert=(id,p,total)=>db.prepare('INSERT INTO championship_runs(id,player_id,course_id,controls,difficulty,edition,course,state,started_at,completed_at,total) VALUES(?,?,?,?,?,?,?,?,?,?,?)').run(id,p,mode,controls,difficulty,1,row.course,row.state,0,1,total);
 insert(crypto.randomUUID(),player.id,40);insert(crypto.randomUUID(),player.id,45);insert(crypto.randomUUID(),other.id,40);
 const tied=(await call('/api/courses/board?mode='+mode+'&controls='+controls+'&difficulty='+difficulty)).data;assert.equal(tied.entries.length,2);assert(tied.entries.every(e=>e.total===40&&e.rank===1));
 if(mode==='heritage'&&controls==='touch'&&difficulty==='normal'){
  for(let i=0;i<50;i++){
   const id='page-'+i;db.prepare('INSERT INTO players VALUES(?,?,0,0,?)').run(id,'Guest'+i,0);
   insert(crypto.randomUUID(),id,i===49?42:41);
  }
  const first=(await call('/api/courses/board?mode=heritage')).data;
  const last=(await call('/api/courses/board?mode=heritage&offset=50')).data;
  assert(first.hasMore);assert.equal(first.entries.length,50);assert.equal(first.entries.at(-1).rank,3);
  assert(!last.hasMore);assert.deepEqual(last.entries.map(e=>e.rank),[3,52]);
 }
 const fresh=await call('/api/courses/start',{...payload,startKey:crypto.randomUUID()});assert.equal(fresh.status,200);assert.notEqual(fresh.data.id,run.id);assert.equal(fresh.data.state.total,0);
}
assert.equal((await call('/api/courses/start',{mode:'fake',startKey:crypto.randomUUID()})).status,400);assert.equal((await call('/api/courses/start',{mode:'heritage'})).status,400);assert.equal((await call('/api/courses/board?mode=heritage&group=not-a-member')).status,403);assert.equal((await call('/api/courses?difficulty=impossible')).status,400);assert.equal((await call('/api/courses?controls=mouse')).status,400);
console.log('Nine-hole API: 24 separate boards, all nine-hole completions, real-shot agreement, idempotency, stale-write protection, ownership, snapshots, unlimited replay, unfinished exclusion, best-score aggregation and ties passed.');db.close();
