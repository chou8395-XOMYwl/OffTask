import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {readFileSync} from 'node:fs';import {dailyApi} from './worker/daily-api.mjs';import D from './public/daily-core.js';import A from './public/golf-gesture.js';
const sql=new DatabaseSync(':memory:');for(const f of ['0000_arcade.sql','0001_court_rankings.sql','0002_google_accounts.sql','0003_daily_golf.sql','0004_risk_golf.sql','0005_golf_difficulties.sql'])sql.exec(readFileSync('drizzle/'+f,'utf8'));
class S{constructor(q){this.q=q;this.v=[];}bind(...v){this.v=v;return this;}async first(){return sql.prepare(this.q).get(...this.v)||null;}async all(){return{results:sql.prepare(this.q).all(...this.v)};}async run(){return sql.prepare(this.q).run(...this.v);}}
const env={DB:{prepare:q=>new S(q),async batch(ss){sql.exec('BEGIN');try{for(const s of ss)await s.run();sql.exec('COMMIT');}catch(e){sql.exec('ROLLBACK');throw e;}}}};const a={id:'a',username:'Alice'},b={id:'b',username:'Bob'},c={id:'c',username:'Charlie'};for(const p of[a,b,c])sql.prepare('INSERT INTO players VALUES(?,?,0,0,?)').run(p.id,p.username,Date.now());
async function call(path,p=a,body){const r=await dailyApi(new Request('https://arc.example'+path,{method:body?'POST':'GET',headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined}),env,p);return{status:r.status,data:await r.json()};}
assert.equal((await call('/api/daily',null)).status,401);
const list=await call('/api/daily');assert.equal(list.data.courses.length,7);assert.equal(list.data.courses[0].course.holes.length,3);
const r=(await call('/api/daily/start',a,{mode:'links'})).data;assert.equal((await call('/api/daily/start',a,{mode:'links'})).data.id,r.id);assert.equal((await call('/api/daily/resume?id='+r.id,b)).status,404);
const payload={id:r.id,revision:0,event:'shot1',shot:{club:'seven',aim:0,samples:A.guideTrace(80,'iron')}};
assert.equal((await call('/api/daily/shot',b,payload)).status,404);const posted=await call('/api/daily/shot',a,payload);assert.equal(posted.status,200);assert.equal(posted.data.revision,1);const replay=await call('/api/daily/shot',a,payload);assert.equal(replay.data.revision,1);assert.deepEqual(replay.data.state,posted.data.state);assert.equal((await call('/api/daily/shot',a,{...payload,event:'stale'})).status,409);
assert.equal((await call('/api/daily/shot',a,{...payload,revision:1,event:'forged',shot:{club:'driver',aim:0,samples:[]},score:0})).status,400);
const group=(await call('/api/groups/create',a,{name:'The Fourball'})).data;assert.equal((await call('/api/daily/board?group='+group.id,b)).status,403);assert.equal((await call('/api/groups/join',b,{invite:group.invite})).status,200);assert.equal((await call('/api/groups/join',b,{invite:group.invite})).status,200);assert.equal((await call('/api/groups',b)).data.groups[0].members,2);assert.equal((await call('/api/groups',c)).data.groups.length,0);assert.equal((await call('/api/groups/rotate',b,{id:group.id})).status,403);
const rotated=(await call('/api/groups/rotate',a,{id:group.id})).data;assert.equal((await call('/api/groups/join',c,{invite:group.invite})).status,404);assert.equal((await call('/api/groups/join',c,{invite:rotated.invite})).status,200);
const rb=(await call('/api/daily/start',b,{mode:'links'})).data,rc=(await call('/api/daily/start',c,{mode:'links'})).data;
for(const [run,total]of[[r,10],[rb,10],[rc,14]])sql.prepare('UPDATE daily_runs SET total=?,completed_at=?,state=? WHERE id=?').run(total,Date.now(),JSON.stringify({...D.initial(),done:true,total}),run.id);
const board=(await call('/api/daily/board?group='+group.id,a)).data;assert.deepEqual(board.entries.map(x=>x.rank),[1,1,3]);assert.equal(board.entries.find(x=>x.name==='Alice').me,true);assert.equal((await call('/api/daily/shot',a,{...payload,revision:1,event:'after-end'})).status,409);
assert.equal((await call('/api/groups/leave',a,{id:group.id})).status,400);assert.equal((await call('/api/groups/leave',b,{id:group.id})).status,200);assert.equal((await call('/api/daily/board?group='+group.id,b)).status,403);
assert.equal((await call('/api/daily/board?mode=night',a)).data.entries.length,0);
console.log('Passed: player identity requirement, one ranked daily attempt, resume ownership, server-simulated shots, idempotent retry, stale revision rejection, forged score rejection, group privacy, invite join/rotation, membership exit, tied ranks and separate course boards.');
// An interrupted prior-day round remains discoverable after the daily reset.
const yesterday=D.day(Date.now()-86400000);sql.prepare('INSERT INTO daily_runs(id,player_id,day,mode,state,started_at) VALUES(?,?,?,?,?,?)').run('yesterday',a.id,yesterday,'night',JSON.stringify(D.initial()),Date.now()-86400000);
assert.equal((await call('/api/daily',a)).data.unfinished[0].id,'yesterday');
// Finish a real generated course through the API and verify it appears on both boards.
let live=(await call('/api/daily/start',a,{mode:'night'})).data;
while(!live.state.done){const h=live.course.holes[live.state.hole],ball=live.state.ball,dist=Math.hypot(h.cup.x-ball.x,h.cup.y-ball.y),aim=Math.atan2(h.cup.y-ball.y,h.cup.x-ball.x);let best=null;for(const club of D.bag.filter(c=>dist<14?c.id==='putter':c.id!=='putter'))for(let deg=2;deg<=(club.base==='putter'?42:club.base==='wedge'?110:club.base==='iron'?145:175);deg+=dist<14?.5:5)for(const off of(dist<14?[-.08,-.04,0,.04,.08]:[0])){const shot={club:club.id,aim:aim+off,samples:A.guideTrace(deg,club.base)},result=D.simulate(h,ball,shot),left=Math.hypot(h.cup.x-result.ball.x,h.cup.y-result.ball.y);if(!result.penalty&&(!best||left<best.left))best={shot,result,left};}assert.ok(best);const response=await call('/api/daily/shot',a,{id:live.id,revision:live.revision,event:crypto.randomUUID(),shot:best.shot});assert.equal(response.status,200);live=response.data;assert.ok(live.state.total<24);}
assert.ok(live.state.cards.every(c=>!c.pickedUp));assert.equal((await call('/api/daily/board?mode=night',a)).data.entries[0].total,live.state.total);assert.equal((await call('/api/daily/board?mode=night&group='+group.id,a)).data.entries[0].total,live.state.total);
const {api}=await import('./worker/server.mjs');assert.equal((await api(new Request('https://arc.example/api/daily',{headers:{'x-daily-preview':'alice'}}),env)).status,401);
console.log('Passed: prior-day resume, complete generated course through authenticated API, public/group score publication, and production rejection of local QA headers.');
// All new events use authenticated server simulation, independent boards, and private group filtering.
for(const mode of ['par3','pin','updown']){
 let event=(await call('/api/daily/start',a,{mode})).data;const id=event.id;
 assert.equal((await call('/api/daily/start',a,{mode})).data.id,id);
 let n=0;while(!event.state.done&&n++<30){const h=event.course.holes[event.state.hole],ball=event.state.ball,club=D.suggest(h,ball),guide=D.recommend(h,ball,club);const post={id,revision:event.revision,event:mode+n,shot:{club,aim:Math.atan2(h.cup.y-ball.y,h.cup.x-ball.x),samples:A.guideTrace(guide.degrees,D.bag.find(x=>x.id===club).base)}};const response=await call('/api/daily/shot',a,post);assert.equal(response.status,200);event=response.data;if(mode==='pin'){assert.equal(event.state.hole,n);assert.ok(Number.isFinite(event.result.distanceFt));}}
 assert.ok(event.state.done,mode+' saved complete');
 const publicBoard=(await call('/api/daily/board?mode='+mode,a)).data;
 assert.equal(publicBoard.entries.length,1);assert.equal(publicBoard.entries[0].total,event.state.total);
 const groupBoard=(await call('/api/daily/board?mode='+mode+'&group='+group.id,a)).data;
 assert.equal(groupBoard.entries[0].total,event.state.total);
 assert.equal((await call('/api/daily/board?mode='+mode+'&group='+group.id,b)).status,403);
 assert.equal((await call('/api/daily/start',a,{mode})).data.state.done,true);
}
console.log('Passed: all three new events complete through server API, public/group boards agree, member privacy, and no ranked replay overwrite.');
// Repeatable islands keep best scores; daily mini remains first-attempt ranked and putter-only.
let risk=(await call('/api/daily/start',a,{mode:'risk',startKey:crypto.randomUUID()})).data;
assert.equal((await call('/api/daily/resume?id='+risk.id,b)).status,404);
for(let n=0;n<5;n++){const shot={club:'wood',aim:Math.atan2(-30,65),samples:A.guideTrace(33.75,'driver')};const post={id:risk.id,revision:risk.revision,event:'risk'+n,shot,total:999999};const response=await call('/api/daily/shot',a,post);assert.equal(response.status,200);risk=response.data;assert.equal(risk.state.cards.length,n+1);assert.equal((await call('/api/daily/shot',a,post)).data.revision,risk.revision);}
assert.ok(risk.state.done);assert.ok(risk.state.total<=4000);const best=risk.state.total;
const again=(await call('/api/daily/start',a,{mode:'risk',startKey:crypto.randomUUID()})).data;assert.notEqual(again.id,risk.id);assert.equal(again.state.total,0);
assert.equal((await call('/api/daily/board?mode=risk',a)).data.entries[0].total,best);
assert.equal((await call('/api/daily/board?mode=risk&group='+group.id,b)).status,403);
const mini=(await call('/api/daily/start',a,{mode:'mini'})).data;assert.equal((await call('/api/daily/start',a,{mode:'mini'})).data.id,mini.id);
assert.equal((await call('/api/daily/shot',a,{id:mini.id,revision:0,event:'bad-club',shot:{club:'driver',aim:0,samples:A.guideTrace(80,'driver')}})).status,400);
assert.equal((await call('/api/daily/shot',a,{id:mini.id,revision:0,event:'putt',shot:{club:'putter',aim:0,samples:A.guideTrace(15,'putter')}})).status,200);
console.log('Passed: five-shot server scoring, replay idempotency, unlimited new ranked island rounds, best-score board, group privacy and mini-golf club enforcement.');
// Every event gets separate ranked attempts and standings for Normal, Pro and Tour.
for(const mode of ['links','night','par3','pin','updown','mini','risk']){
 const ids=[];for(const difficulty of ['normal','pro','tour']){const r=(await call('/api/daily/start',c,{mode,difficulty,startKey:crypto.randomUUID()})).data;ids.push(r.id);assert.equal(r.difficulty,difficulty);assert.equal(r.course.difficulty,difficulty);
 if(mode!=='risk')assert.equal((await call('/api/daily/start',c,{mode,difficulty})).data.id,r.id);
 const table=mode==='risk'?'risk_runs':'daily_runs';const total=100+ids.length;sql.prepare('UPDATE '+table+' SET total=?,completed_at=?,state=? WHERE id=?').run(total,Date.now(),JSON.stringify({...D.initial(),done:true,total}),r.id);
 const ranked=(await call('/api/daily/board?mode='+mode+'&difficulty='+difficulty,c)).data;assert.equal(ranked.entries.find(x=>x.me).total,total);assert.equal(ranked.difficulty,difficulty);
 const grouped=(await call('/api/daily/board?mode='+mode+'&difficulty='+difficulty+'&group='+group.id,c)).data;assert.equal(grouped.entries.find(x=>x.me).total,total);
 }assert.equal(new Set(ids).size,3);
}
let locked=(await call('/api/daily/start',b,{mode:'risk',difficulty:'tour',startKey:crypto.randomUUID()})).data;
const q={club:'seven',aim:0,samples:A.guideTrace(90,'iron').map(p=>({...p,r:p.r+10}))};const expected=D.apply(locked.course,locked.state,q);const actual=await call('/api/daily/shot',b,{id:locked.id,revision:0,event:'difficulty-lock',difficulty:'normal',shot:{...q,difficulty:'normal'}});assert.equal(actual.status,200);assert.equal(actual.data.difficulty,'tour');assert.equal(actual.data.result.hit.ballMph,expected.result.hit.ballMph);
assert.equal((await call('/api/daily/start',a,{mode:'links',difficulty:'easy'})).status,400);
console.log('Passed: separate daily attempts and public/group rankings for every difficulty, persisted difficulty locks physics despite forged client overrides.');
