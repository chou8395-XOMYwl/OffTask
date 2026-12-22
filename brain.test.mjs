import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {brainModes,brainDay,brainPuzzle,brainJudge} from './worker/brain-content.mjs';
import {brainApi} from './worker/brain-api.mjs';
import {calculateChampions,championWindow,championsResponse} from './worker/champions.mjs';
import {api} from './worker/server.mjs';
const db=new DatabaseSync(':memory:');for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+f,'utf8'));
class Stmt{constructor(q){this.q=q;this.v=[];}bind(...v){this.v=v;return this;}async all(){return {results:db.prepare(this.q).all(...this.v)};}async first(){return db.prepare(this.q).get(...this.v)||null;}async run(){return db.prepare(this.q).run(...this.v);}}
const env={DB:{prepare:q=>new Stmt(q)}};for(const id of ['alice','bob'])db.prepare('INSERT INTO players VALUES(?,?,0,0,1)').run(id,id);
let now=Date.parse('2026-12-10T15:00:00Z'),eventId=0;const player=id=>({id,username:id});
const call=async(path,body,id='alice')=>{const r=await brainApi(new Request('https://test/api/brain'+path,{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined}),env,id?player(id):null,now);return {status:r.status,...await r.json()};};
const move=(path,run,extra={})=>call(path,{id:run.id,revision:run.revision,event:'event-'+String(++eventId).padStart(8,'0'),...extra});
assert.equal((await call('',null,null)).status,401);assert.equal((await call('/start',{mode:'invalid',practice:false})).status,400);
assert.equal(brainDay(Date.parse('2026-12-10T04:59:59Z')),'2026-12-09');assert.equal(brainDay(Date.parse('2026-12-10T05:00:00Z')),'2026-12-10');
// Generator audit across many dates: valid letters, unique trivia, valid clued ladders.
for(let d=0;d<90;d++){const seed=new Date(Date.parse('2026-12-01')+d*86400000).toISOString().slice(0,10),prompts=new Set();for(const mode of ['scramble','ladder','grid','sequence','logic','trivia'])for(let i=0;i<5;i++){const q=brainPuzzle(seed,mode,i);assert.deepEqual(q,brainPuzzle(seed,mode,i));assert.equal(brainJudge(q,q.answer,0).points,1000);assert.equal(brainJudge(q,q.answer,q.seconds*1000).points,0);assert(brainJudge(q,q.answer,1000).points<brainJudge(q,q.answer,100).points);if(mode==='ladder'){const path=[q.start,...q.answer,q.target];assert.equal(q.clues.length,q.answer.length);for(let n=1;n<path.length;n++)assert.equal([...path[n]].filter((c,j)=>c!==path[n-1][j]).length,1,path.join(' -> '));}if(mode==='scramble')assert.equal([...q.letters].sort().join(''),[...q.answer].sort().join(''));if(mode==='trivia'){assert.equal(new Set(q.options).size,4);assert(!prompts.has(q.prompt));prompts.add(q.prompt);}if(mode==='grid')assert.equal(new Set(q.pattern).size,q.count);}}
for(const mode of ['scramble','ladder','grid','sequence','logic','trivia']){
 let run=await call('/start',{mode,practice:false});assert.equal(run.phase,'ready');assert.equal((await call('/start',{mode,practice:false})).id,run.id);assert.equal((await call('/run?id='+run.id,null,'bob')).status,404);
 for(let i=0;i<5;i++){
 run=await move('/next',run);assert.equal(run.phase,'active');assert(!Object.hasOwn(run.question,'answer'));assert(!Object.hasOwn(run.question,'explanation'));
 const stored=db.prepare('SELECT * FROM brain_runs WHERE id=?').get(run.id),q=JSON.parse(stored.state).question,revision=run.revision;
 if(q.previewMs){const early=await move('/answer',run,{answer:q.answer});assert.equal(early.status,409);now=run.answerAt;const hidden=await call('/run?id='+run.id);assert(!Object.hasOwn(hidden.question,'pattern'));}
 now=Math.max(now,run.answerAt)+1000;
 const event='stable-event-'+(++eventId),payload={id:run.id,revision,event,answer:q.answer};run=await call('/answer',payload);const replay=await call('/answer',payload);assert.equal(replay.total,run.total);assert.equal(replay.revision,run.revision);assert.equal((await call('/answer',{...payload,event:event+'other'})).status,409);assert.equal(run.phase,i===4?'complete':'review');assert.equal(run.results.length,i+1);
 }
 assert.equal((await call('/start',{mode,practice:false})).phase,'complete');const leaders=await call('/leaderboard?mode='+mode);assert.equal(leaders.entries[0].score,run.total);assert.equal(leaders.me.rank,1);assert(!JSON.stringify(leaders).includes('player_id'));
 const practice=await call('/start',{mode,practice:true});assert.equal(practice.ranked,false);assert.notEqual(practice.id,run.id);assert.notEqual(db.prepare('SELECT seed FROM brain_runs WHERE id=?').get(practice.id).seed,run.day);
}
// Server clock is authoritative; supplied points / time cannot change a late score.
let bob=await call('/start',{mode:'trivia',practice:false},'bob');bob=await call('/next',{id:bob.id,revision:bob.revision,event:'bob-next-000'},'bob');const secret=JSON.parse(db.prepare('SELECT state FROM brain_runs WHERE id=?').get(bob.id).state).question;now=bob.deadline+1;bob=await call('/answer',{id:bob.id,revision:bob.revision,event:'bob-answer-000',answer:secret.answer,total:999999,elapsed:0},'bob');assert.equal(bob.total,0);assert.equal(bob.results[0].expired,true);
const grid=brainPuzzle('2026-12-10','grid',0);assert.equal(brainJudge(grid,[grid.answer[0]],1000).points,167);assert.equal(brainJudge(grid,[],1000).points,0);
const seq=brainPuzzle('2026-12-10','sequence',0);assert.equal(brainJudge(seq,seq.answer.slice(0,2),1000).points,250);assert.equal(brainJudge(seq,[...seq.answer,9],1000).points,0);
const raw=db.prepare('SELECT r.*,p.name FROM brain_runs r JOIN players p ON p.id=r.player_id').all();const ratings=calculateChampions([],[],{since:'2026-12-04',today:'2026-12-10'},raw);assert.equal(ratings.length,1);assert.equal(ratings[0].categories.brain,500);assert.equal(ratings[0].categories.world,100);assert.equal(ratings[0].played.world,6);
now+=86400000;assert.equal((await call('/start',{mode:'trivia',practice:false})).phase,'ready');
// Keep the ranking fixture on its original day; the next-day run must not collide.
const realNow=Date.now;Date.now=()=>Date.parse('2026-12-10T15:00:00Z');
try{const today=championWindow().today;db.prepare('UPDATE brain_runs SET day=? WHERE completed_at IS NOT NULL').run(today);const combined=await championsResponse(new Request('https://test/api/champions?category=brain'),env,player('alice'));const result=await combined.json();assert.equal(result.entries[0].total,12);assert.equal(result.entries[0].rating,500);}finally{Date.now=realNow;}
// Outer route enforces Google and request origin; local QA header is inert in production.
const denied=await api(new Request('https://test/api/brain',{headers:{'x-daily-preview':'alice'}}),env);assert.equal(denied.status,401);
const csrf=await api(new Request('https://test/api/brain/start',{method:'POST',headers:{origin:'https://evil.test','Content-Type':'application/json'},body:'{}'}),env);assert.equal(csrf.status,403);
console.log('Brainiac passed: 2,700 generated puzzles; all six complete rounds; server timers; redacted answers/previews; one daily attempt; ownership; safe retries; practice isolation; ties/rankings; four-category rating; auth and CSRF.');
