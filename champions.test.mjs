import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {calculateChampions,championWindow,championsResponse} from './worker/champions.mjs';
import {api} from './worker/server.mjs';
const window={since:'2026-12-04',today:'2026-12-10'};
const score=(id,court_id,best)=>({player_id:id,name:id,court_id,best});
const daily=(id,mode,total,day='2026-12-10',difficulty='normal')=>({player_id:id,name:id,mode,total,day,difficulty,completed_at:1});
let rows=calculateChampions([score('a','classic',100),score('a','golf-drive-speed',9999),score('b','classic',50),score('b','moving',100)],[],window);
const a=rows.find(p=>p.id==='a'),b=rows.find(p=>p.id==='b');assert.equal(a.categories.hoops,1000/6);assert.equal(b.categories.hoops,250);assert.equal(a.categories.world,a.categories.hoops/5);assert.equal(a.categories.golf,0);assert.equal(b.played.hoops,2);
rows=calculateChampions([score('a','golf-drive',100),score('b','golf-drive-pro',50),score('a','risk',200),score('a','risk',100)],[],window);assert.equal(rows[0].categories.normal,2000/15);assert.equal(rows[0].categories.pro,0);assert.ok(Math.abs(rows[0].categories.golf-2000/45)<1e-9);assert.equal(rows[1].categories.pro,1000/15);
rows=calculateChampions([], [daily('a','links',10),daily('b','links',20),daily('b','links',10,'2026-12-09'),daily('a','links',1,'2026-12-03'),daily('a','links',1,'2026-12-11'),{...daily('a','night',1),completed_at:null}],window);assert.equal(rows.find(p=>p.id==='a').categories.normal,500/15);assert.equal(rows.find(p=>p.id==='b').categories.normal,750/15);
rows=calculateChampions([], [daily('a','pin',0),daily('b','pin',300000)],window);assert.equal(rows[0].categories.normal,1000/15);assert.equal(rows[1].categories.normal,0);
assert.equal(championWindow(Date.parse('2026-12-10T04:59:00Z')).today,'2026-12-09');assert.equal(championWindow(Date.parse('2026-12-10T05:00:00Z')).today,'2026-12-10');
// Real schema and SQL integration, including risk bests and no unfinished rounds.
const db=new DatabaseSync(':memory:');for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+f,'utf8'));
class Stmt{constructor(q){this.q=q;this.v=[];}bind(...v){this.v=v;return this;}async all(){return {results:db.prepare(this.q).all(...this.v)};}async first(){return db.prepare(this.q).get(...this.v)||null;}}
const env={DB:{prepare:q=>new Stmt(q)}};
for(let i=0;i<12;i++)db.prepare('INSERT INTO players VALUES(?,?,100,1,1)').run('p'+i,'Player '+i);
const call=async(q='',me=null)=>{const r=await championsResponse(new Request('https://test/api/champions'+q),env,me);return {status:r.status,...await r.json()};};
let result=await call('?category=hoops',{id:'p11'});assert.equal(result.entries.length,10);assert(result.hasMore);assert(result.entries.every(p=>p.rank===1));assert.equal(result.me.rank,1);assert.equal(result.me.name,'Player 11');assert(!JSON.stringify(result).includes('player_id'));assert.equal((await call('?category=hoops&offset=10')).entries.length,2);assert.equal((await call('?category=bogus')).status,400);assert.equal((await call('?category=golf&difficulty=bogus')).status,400);
const day=championWindow().today;
db.prepare("INSERT INTO risk_runs(id,player_id,day,state,started_at,completed_at,total,difficulty) VALUES('r','p0',?,'{}',1,2,50,'tour')").run(day);
db.prepare("INSERT INTO risk_runs(id,player_id,day,state,started_at,total,difficulty) VALUES('r2','p0',?,'{}',1,999,'tour')").run(day);
db.prepare("INSERT INTO daily_runs(id,player_id,day,mode,state,started_at,completed_at,total,difficulty) VALUES('d','p0',?,'links','{}',1,2,10,'normal')").run(day);
result=await call('?category=golf&difficulty=tour');assert.equal(result.entries.length,1);assert.equal(result.entries[0].played,1);assert.equal(result.entries[0].rating,66.7);result=await call('?category=golf&difficulty=normal');assert.equal(result.entries[0].played,1);assert.equal((await call('?category=golf&difficulty=pro')).entries.length,0);
const publicRead=await api(new Request('https://test/api/champions'),env);assert.equal(publicRead.status,200);assert.equal((await publicRead.json()).entries.length,10);
console.log('Champion rankings: equal weights, breadth, metric exclusion, difficulty isolation, rolling dates, closest-pin misses, ties, pagination, real SQL and public read passed.');

// Control types are normalized separately, then the stronger rating counts once.
rows=calculateChampions([score('a','golf-drive',100),score('b','golf-drive',50),score('b','golf-drive-motion',500),score('a','golf-drive-motion',250)],[],window);
assert.equal(rows.find(p=>p.id==='a').categories.normal,1000/15);assert.equal(rows.find(p=>p.id==='b').categories.normal,1000/15);assert.equal(rows[0].played.normal,1);
rows=calculateChampions([], [daily('a','links',10),{...daily('b','links',20),controls:'motion'},{...daily('a','links',40),controls:'motion'}],window);
assert.equal(rows.find(p=>p.id==='a').categories.normal,1000/15);assert.equal(rows.find(p=>p.id==='b').categories.normal,1000/15);assert.equal(rows[0].played.normal,1);
console.log('Motion overall rankings: independent control normalization, best rating per event, no double-counted coverage.');

// Each portal has its own crown; combined/world ratings still count an event once.
const input=[score('a','golf-drive',100),score('b','golf-drive',50),score('b','golf-drive-motion',500),score('a','golf-drive-motion',250),score('a','golf-drive-speed-motion',99999)];
for(const controls of ['touch','motion']){const split=calculateChampions(input,[],window,[],controls);assert.equal(split.find(p=>p.id==='a').categories.normal,(controls==='touch'?1000:500)/15);assert.equal(split.find(p=>p.id==='b').categories.normal,(controls==='motion'?1000:500)/15);assert.equal(split[0].played.normal,1);}
const perControlDays=[daily('a','links',10,'2026-12-09'),{...daily('b','links',20),controls:'motion'}];
assert.equal(calculateChampions([],perControlDays,window,[],'touch')[0].categories.normal,1000/15);
assert.equal(calculateChampions([],perControlDays,window,[],'motion')[0].categories.normal,1000/15);
assert.equal(calculateChampions(input,[],window)[0].played.golf,1);
db.prepare("INSERT INTO motion_risk_runs(id,player_id,day,state,started_at,completed_at,total,difficulty) VALUES('mr','p1',?,'{}',1,2,100,'tour')").run(day);
db.prepare("INSERT INTO motion_daily_runs(id,player_id,day,mode,state,started_at,completed_at,total,difficulty) VALUES('md','p1',?,'links','{}',1,2,5,'normal')").run(day);
for(const [controls,name] of [['touch','Player 0'],['motion','Player 1']])for(const difficulty of ['normal','tour']){const r=await call('?category=golf&controls='+controls+'&difficulty='+difficulty);assert.equal(r.status,200);assert.equal(r.controls,controls);assert.equal(r.entries.length,1);assert.equal(r.entries[0].name,name);assert.equal(r.entries[0].played,1);assert.equal(r.entries[0].rating,66.7);}
assert.equal((await call('?category=golf&controls=motion&difficulty=pro')).entries.length,0);
assert.equal((await call('?category=golf&controls=all')).entries.length,2);
assert.equal((await call('?category=golf&controls=bad')).status,400);
assert.equal((await call('?category=world&controls=motion')).status,400);
assert.deepEqual((await call('?category=world')).entries,(await call('?category=world&controls=all')).entries);
console.log('Golf portal crowns: Touch/Motion isolation, separate daily date pools, all difficulty filters, metric exclusion, real SQL boards and unchanged combined/world weighting passed.');

const recordNine=db.prepare("INSERT INTO championship_runs(id,player_id,course_id,controls,difficulty,edition,course,state,started_at,completed_at,total) VALUES(?,?,'tidal',?,'pro',?,'{}','{}',1,?,?)");
for(const row of [['a','p1','touch',1,2,36],['b','p1','touch',1,3,42],['c','p2','touch',1,3,30],['d','p1','motion',1,4,40],['e','p2','motion',1,null,9],['f','p1','touch',2,5,10]])recordNine.run(...row);
const proBoard=async controls=>(await call('?category=golf&difficulty=pro&controls='+controls,{id:'p1'}));
assert.equal((await proBoard('touch')).me.rating,55.6);
assert.equal((await proBoard('motion')).entries.length,1);
const proCombined=await proBoard('all');
assert.equal(proCombined.me.rating,66.7);
assert.equal(proCombined.me.played,1);
assert.equal(proCombined.me.total,15);
assert.equal(proCombined.entries[1].rank,1);
assert.equal((await call('?category=golf',{id:'p2'})).me.total,45);
const worldNine=(await call('',{id:'p2'})).me;
assert.equal(worldNine.total,69);
assert.equal(worldNine.played,2);
assert.equal(worldNine.breakdown.golf,22.2);
console.log('Nine-hole ratings use completed personal bests, shared ties, independent control leaders and one combined entry.');
