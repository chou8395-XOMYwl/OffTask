import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {brainPuzzle,practiceBrainPack,dailyBrainPack,brainModes} from './worker/brain-content.mjs';
import {evaluate24,solve24} from './worker/brain-advanced.mjs';
import {brainApi} from './worker/brain-api.mjs';
// A human-readable solution exists at every level. Early arithmetic avoids the
// fractional-intermediate tricks that make 24 disproportionately difficult.
for(let day=0;day<180;day++)for(let round=0;round<5;round++){
 const q=brainPuzzle('balance-'+day,'twentyfour',round);assert(evaluate24(q.answer,q.nums));if(round<3)assert(solve24(q.nums,true));if(round<2)assert(q.nums.every(n=>n<=9));
 const g=brainPuzzle('balance-'+day,'grid',round);assert.equal(g.count,round+3);assert(g.previewMs>=(round<3?4000:5000));
 const path=brainPuzzle('balance-'+day,'path',round);assert.equal(path.seconds,round<2?150:120);assert(path.optimal<=path.limit);
}
assert.equal(brainModes.trivia.seconds,15);
for(const mode of ['scramble','ladder']){const pack=practiceBrainPack('balance-order',mode);const lengths=pack.map(q=>mode==='scramble'?q.answer.length:q.answer.length);assert.deepEqual(lengths,[...lengths].sort((a,b)=>a-b));}
const db=new DatabaseSync(':memory:');for(const f of readdirSync('drizzle').filter(x=>x.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+f,'utf8'));
class Stmt{constructor(q){this.q=q;this.args=[];}bind(...a){this.args=a;return this;}async first(){return db.prepare(this.q).get(...this.args)||null;}async all(){return{results:db.prepare(this.q).all(...this.args)};}async run(){return db.prepare(this.q).run(...this.args);}}
const env={DB:{prepare:q=>new Stmt(q)}},p={id:'balance',username:'balance'};db.prepare('INSERT INTO players VALUES(?,?,0,0,1)').run(p.id,p.username);
let now=Date.parse('2026-12-20T17:00:00Z'),event=0;
async function call(path,body){const r=await brainApi(new Request('https://test/api/brain'+path,{method:body?'POST':'GET',body:body?JSON.stringify(body):undefined}),env,p,now);return{status:r.status,...await r.json()};}
const move=(path,run,answer)=>call(path,{id:run.id,revision:run.revision,event:'balance-event-'+(++event),answer});
let run=await call('/start',{mode:'twentyfour',practice:false});run=await move('/next',run);const deadline=run.deadline,secret=JSON.parse(db.prepare('SELECT state FROM brain_runs WHERE id=?').get(run.id).state).question;
now+=4000;run=await move('/answer',run,'1+2');assert.equal(run.phase,'active');assert.equal(run.total,0);assert.equal(run.deadline,deadline);assert.equal(run.question.attempt,'1+2');assert(!('answer' in run.question));assert(!('explanation' in run.question));assert(run.question.feedback);
now+=3000;run=await move('/answer',run,secret.answer);assert.equal(run.phase,'review');assert(run.results[0].correct);assert(run.results[0].points<1000);assert.equal(run.results.length,1);
run=await move('/next',run);now=run.deadline;run=await move('/answer',run,'1+2');assert(run.results.at(-1).expired);assert.equal(run.phase,'review');
run=await move('/next',run);run=await move('/answer',run,null);assert.equal(run.phase,'review');assert.equal(run.results.at(-1).points,0);
const pack=await dailyBrainPack(env.DB,'2026-12-20','twentyfour');assert.deepEqual(pack,await dailyBrainPack(env.DB,'2026-12-20','twentyfour'));
console.log('Brainiac balance: 900 arithmetic, memory and maze rounds; ascending word packs; 15-second trivia; editable wrong expressions with unchanged deadlines, hidden answers, one result, correct timeout/skip and immutable daily packs passed.');
