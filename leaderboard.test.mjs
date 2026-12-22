import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {api} from './worker/server.mjs';
const sql=new DatabaseSync(':memory:');sql.exec(readFileSync('drizzle/0000_arcade.sql','utf8'));sql.exec(readFileSync('drizzle/0001_court_rankings.sql','utf8'));
sql.exec(readFileSync('drizzle/0002_google_accounts.sql','utf8'));
class Statement {constructor(query){this.query=query;this.values=[];}bind(...v){this.values=v;return this;}async first(){return sql.prepare(this.query).get(...this.values)||null;}async all(){return {results:sql.prepare(this.query).all(...this.values)};}async run(){return sql.prepare(this.query).run(...this.values);}}
const env={DB:{prepare:q=>new Statement(q),async batch(statements){sql.exec('BEGIN');try{const values=[];for(const s of statements)values.push(await s.run());sql.exec('COMMIT');return values;}catch(e){sql.exec('ROLLBACK');throw e;}}}};
let fixtureCount=0;const identities=new Map();const expiry=Math.floor(Date.now()/1000)+3600;
globalThis.fetch=async(url,opts)=>{const token=JSON.parse(opts.body).idToken,uid=identities.get(token);return new Response(JSON.stringify(uid?{users:[{localId:uid,emailVerified:true}]}:{error:{message:'INVALID_ID_TOKEN'}}),{status:uid?200:400});};
async function call(path,body,cookie){
 if(path==='/api/player'&&!cookie){const n=++fixtureCount,uid='fixture-'+n;cookie='header.'+Buffer.from(JSON.stringify({sub:uid,aud:'demo-offtask',iss:'https://securetoken.google.com/demo-offtask',exp:expiry,firebase:{sign_in_provider:'google.com'}})).toString('base64url')+'.sig';identities.set(cookie,uid);sql.prepare('INSERT INTO players VALUES(?,?,0,0,?)').run(uid,n===1?'Neon A':'Neon B',Date.now());sql.prepare('INSERT INTO google_accounts VALUES(?,?,?,?)').run(uid,uid,n===1?'Neon A':'Neon B',Date.now());}
 const r=await api(new Request('https://arc.example'+path,{method:body?'POST':'GET',headers:{...(cookie?{authorization:'Bearer '+cookie}:{}),...(body?{'Content-Type':'application/json',origin:'https://arc.example'}:{})},body:body?JSON.stringify(body):undefined}),env);return {status:r.status,body:await r.json(),cookie};}

const a=await call('/api/player'),b=await call('/api/player');assert.notEqual(a.cookie,b.cookie);assert.equal(a.status,200);
const r1=await call('/api/round',{name:'Neon A'},a.cookie),r2=await call('/api/round',{name:'Neon B'},b.cookie);
assert.equal((await call('/api/score',{roundId:r1.body.roundId,score:70,shots:10,makes:10},a.cookie)).status,400);
sql.exec('UPDATE rounds SET started_at=started_at-46000');
assert.equal((await call('/api/score',{roundId:r1.body.roundId,score:70,shots:10,makes:10},b.cookie)).status,404);
assert.equal((await call('/api/score',{roundId:r1.body.roundId,score:70,shots:10,makes:10},a.cookie)).status,200);
assert.equal((await call('/api/score',{roundId:r2.body.roundId,score:90,shots:15,makes:15},b.cookie)).status,200);
const list=await call('/api/leaderboard',null,a.cookie);assert.deepEqual(list.body.entries.map(x=>x.score),[90,70]);assert.equal(list.body.me.rank,2);
await call('/api/score',{roundId:r1.body.roundId,score:100,shots:10,makes:10},a.cookie);assert.equal((await call('/api/leaderboard')).body.entries[1].score,70);
assert.equal((await call('/api/score',{roundId:'bad',score:-1,shots:0,makes:0},a.cookie)).status,400);
const r3=await call('/api/round',{name:'Neon A'},a.cookie);sql.exec('UPDATE rounds SET started_at=started_at-46000');await call('/api/score',{roundId:r3.body.roundId,score:20,shots:10,makes:10},a.cookie);assert.equal((await call('/api/player',null,a.cookie)).body.best,70);
assert.equal(sql.prepare('SELECT rounds FROM players WHERE name=?').get('Neon A').rounds,2);
assert.equal((await call('/api/leaderboard?offset=1')).body.entries[0].rank,2);
console.log('Passed: independent players, persistent best scores, shared ranking, pagination, ownership, timing, replay protection, lower-score preservation.');

for(const [court,score] of [['moving',50],['firewall',80],['bank',100],['deep',120],['five',140]]){
 const r=await call('/api/round',{name:'Neon A',court},a.cookie);assert.equal(r.status,200);sql.exec('UPDATE rounds SET started_at=started_at-46000');
 const payload={roundId:r.body.roundId,score,shots:20,makes:20,court};
 assert.equal((await call('/api/score',{...payload,court:'classic'},a.cookie)).status,400);
 assert.equal((await call('/api/score',payload,a.cookie)).status,200);
 const list=await call('/api/leaderboard?court='+court,null,a.cookie);assert.equal(list.body.me.best,score);assert.equal(list.body.entries.length,1);assert.equal(list.body.me.rank,1);
 assert.equal((await call('/api/leaderboard',null,a.cookie)).body.me.best,70);
}
assert.equal((await call('/api/round',{court:'invalid'},a.cookie)).status,400);
assert.equal((await call('/api/leaderboard?court=invalid')).status,400);
const hub=await call('/api/hub',null,a.cookie);assert.equal(hub.body.courts.length,11);assert.deepEqual(hub.body.courts.map(c=>c.yourBest),[70,50,80,100,120,140,null,null,null,null,null]);
const legacy=new DatabaseSync(':memory:');legacy.exec(readFileSync('drizzle/0000_arcade.sql','utf8'));legacy.exec("INSERT INTO players VALUES('old-player','Old champion',345,8,1234)");legacy.exec("INSERT INTO rounds(id,player_id,started_at) VALUES('old-round','old-player',1000)");legacy.exec(readFileSync('drizzle/0001_court_rankings.sql','utf8'));assert.equal(legacy.prepare('SELECT best FROM all_court_scores WHERE court_id=?').get('classic').best,345);assert.equal(legacy.prepare('SELECT court_id FROM rounds').get().court_id,'classic');assert.equal(legacy.prepare('SELECT COUNT(*) n FROM court_scores').get().n,0);
console.log('Passed: six isolated rankings, round-court binding, hub summaries, invalid courts, and preservation of legacy Classic records.');

const boosted=await call('/api/round',{court:'classic'},a.cookie);sql.exec('UPDATE rounds SET started_at=started_at-46000');
assert.equal((await call('/api/score',{roundId:boosted.body.roundId,score:481,shots:10,makes:10},a.cookie)).status,400);
assert.equal((await call('/api/score',{roundId:boosted.body.roundId,score:480,shots:10,makes:10},a.cookie)).status,200);
console.log('Passed: 9pt hoop + switch + curve + gold at 3x accepted; scores above the 48-point-per-make maximum rejected.');

const decayRound=await call('/api/round',{court:'five'},a.cookie);sql.exec('UPDATE rounds SET started_at=started_at-46000');
assert.equal((await call('/api/score',{roundId:decayRound.body.roundId,score:10,shots:10,makes:10},a.cookie)).status,200);
console.log('Passed: decayed one-point makes can be posted.');

for(const court of ['cups','net','disc','skee']){
 const r=await call('/api/round',{court},a.cookie);sql.exec('UPDATE rounds SET started_at=started_at-10000');
 const result={roundId:r.body.roundId,court,score:18,shots:11,makes:3};
 assert.equal((await call('/api/score',{...result,shots:12},a.cookie)).status,400);
 assert.equal((await call('/api/score',{...result,shots:10},a.cookie)).status,400);
 assert.equal((await call('/api/score',{...result,score:100},a.cookie)).status,400);
 assert.equal((await call('/api/score',result,a.cookie)).status,200);
 assert.equal((await call('/api/leaderboard?court='+court,null,a.cookie)).body.me.best,18);
}
console.log('Passed: all three 11-shot rankings, exact shot budget, scoring bounds, and shorter untimed rounds.');

for(const [makes,shots,score] of [[10,21,51],[20,30,102]]){const r=await call('/api/round',{court:'cups'},a.cookie);sql.exec('UPDATE rounds SET started_at=started_at-10000');assert.equal((await call('/api/score',{roundId:r.body.roundId,court:'cups',makes,shots:11,score},a.cookie)).status,400);assert.equal((await call('/api/score',{roundId:r.body.roundId,court:'cups',makes,shots,score},a.cookie)).status,200);}

for(const [holes,makes,shots,score] of [[0,4,11,4],[3,5,12,11],[6,8,13,20],[16,16,16,48]]){const r=await call('/api/round',{court:'cornhole'},a.cookie);sql.exec('UPDATE rounds SET started_at=started_at-10000');const result={roundId:r.body.roundId,court:'cornhole',holes,makes,shots,score};assert.equal((await call('/api/score',{...result,holes:holes+1},a.cookie)).status,400);assert.equal((await call('/api/score',{...result,shots:shots+1},a.cookie)).status,400);assert.equal((await call('/api/score',result,a.cookie)).status,200);}assert.equal((await call('/api/leaderboard?court=cornhole',null,a.cookie)).body.me.best,48);

// Golf uses server-computed scorecards, separate game IDs, and the existing player identity.
const miss={x:0,y:0,holed:false,miss:true};
for(const [mode,shots,expected] of [
 ['drive',[{x:301.27,y:0,holed:false,miss:false},{x:500,y:51,holed:false,miss:false},miss],3012],
 ['approach',[90,120,150,180,210].map(x=>({x,y:0,holed:false,miss:false})),5000],
 ['wedge',[20,35,50,25,80].map(x=>({x,y:0,holed:true,miss:false})),12500],
 ['putt',[{x:2,y:0,holed:true,miss:false},miss,miss,miss,miss],1500]
]){
 const court=mode==='putt'?'golf-putt-v2':'golf-'+mode,r=await call('/api/round',{court,name:'Golf QA'},a.cookie);assert.equal(r.status,200);sql.exec('UPDATE rounds SET started_at=started_at-30000');const payload={roundId:r.body.roundId,court,shots};
 assert.equal((await call('/api/golf-score',payload,b.cookie)).status,404);
 assert.equal((await call('/api/golf-score',{...payload,shots:[]},a.cookie)).status,400);
 assert.equal((await call('/api/score',{roundId:r.body.roundId,score:3,shots:3,makes:3},a.cookie)).status,400);
 const posted=await call('/api/golf-score',{...payload,score:999999},a.cookie);assert.equal(posted.status,200);assert.equal(posted.body.best,expected);
 assert.equal((await call('/api/golf-score',payload,a.cookie)).body.best,expected);
 const board=await call('/api/leaderboard?court='+court,null,a.cookie);assert.equal(board.body.me.best,expected);assert.equal(board.body.entries.length,1);
 assert.equal(sql.prepare('SELECT rounds FROM court_scores WHERE court_id=?').get(court).rounds,1);
}
const badGolf=await call('/api/round',{court:'golf-wedge'},a.cookie);sql.exec('UPDATE rounds SET started_at=started_at-30000');assert.equal((await call('/api/golf-score',{roundId:badGolf.body.roundId,court:'golf-wedge',shots:Array(5).fill({x:0,y:0,holed:true,miss:false})},a.cookie)).status,400);
console.log('Passed: four public golf rankings, server-computed score totals, game binding, ownership, invalid cards, forged hole-outs, and duplicate-upload protection.');

// Each metric records its best shot independently, shares player identity, and survives retries.
const strike=(u,speed,smash)=>({u,clubheadMph:speed,ballMph:speed*smash,smashFactor:smash});
const card=(mode,measurements)=>Array.from({length:GolfModes.modes[mode].count},(_,i)=>({x:mode==='drive'?200+i:GolfModes.course(mode,i).target,y:0,holed:false,miss:false,strike:measurements[i%measurements.length]}));
async function metricRound(mode,shots,who=a.cookie){sql.exec('UPDATE rounds SET started_at=started_at-30000');const r=await call('/api/round',{court:GolfModes.board(mode)},who);assert.equal(r.status,200);sql.exec('UPDATE rounds SET started_at=started_at-30000');const body={roundId:r.body.roundId,court:GolfModes.board(mode),shots};return {body,result:await call('/api/golf-score',body,who)};}
const driveMetrics=await metricRound('drive',card('drive',[strike(5,120,1.3),strike(.003,90,1.5),strike(1,100,1.4)]));assert.equal(driveMetrics.result.status,200);
for(const [board,score] of [['golf-drive-speed',120000],['golf-drive-smash',15000],['golf-drive-pure',1999750]]){const list=await call('/api/leaderboard?court='+board,null,a.cookie);assert.equal(list.body.me.best,score);assert.equal(list.body.me.rank,1);}
await call('/api/golf-score',driveMetrics.body,a.cookie);assert.equal(sql.prepare('SELECT rounds FROM court_scores WHERE court_id=?').get('golf-drive-speed').rounds,1);
await metricRound('drive',card('drive',[strike(2,80,1.2)]));assert.equal((await call('/api/leaderboard?court=golf-drive-speed',null,a.cookie)).body.me.best,120000);
await metricRound('drive',card('drive',[strike(.001,110,1.45)]),b.cookie);assert.equal((await call('/api/leaderboard?court=golf-drive-pure',null,a.cookie)).body.me.rank,2);assert.equal((await call('/api/leaderboard?court=golf-drive-speed',null,a.cookie)).body.me.rank,1);
for(const mode of ['approach','wedge']){const r=await metricRound(mode,card(mode,[strike(.012,50,1)]));assert.equal(r.result.status,200);assert.equal((await call('/api/leaderboard?court=golf-'+mode+'-pure',null,a.cookie)).body.me.best,1999000);}
for(const invalid of [strike(17,100,1.4),strike(0,1000,1.4),strike(0,100,2),{...strike(0,100,1.4),ballMph:100}]){const r=await metricRound('drive',card('drive',[invalid]));assert.equal(r.result.status,400);}
const misses=card('drive',[strike(0,100,1.5)]).map(s=>({...s,miss:true}));assert.equal((await metricRound('drive',misses)).result.status,400);
assert.equal((await call('/api/round',{court:'golf-drive-speed'},a.cookie)).status,400);
assert.equal(GolfModes.formatRanking('drive','pure',2000000),'0.0000% off-center');assert.equal(GolfModes.formatRanking('drive','smash',15000),'1.5000');
console.log('Passed: five metric rankings, independent shot records, cross-player purity sorting, mode isolation, retry safety, best preservation, and invalid telemetry rejection.');
for(const difficulty of ['pro','tour'])for(const mode of Object.keys(GolfModes.modes)){
 const court=GolfModes.board(mode,difficulty);sql.exec('UPDATE rounds SET started_at=started_at-30000');const r=await call('/api/round',{court},a.cookie);assert.equal(r.status,200);sql.exec('UPDATE rounds SET started_at=started_at-30000');const shots=card(mode,[strike(1,50,1)]),payload={roundId:r.body.roundId,court,shots};assert.equal((await call('/api/golf-score',{...payload,court:GolfModes.board(mode)},a.cookie)).status,400);
 assert.equal((await call('/api/golf-score',payload,a.cookie)).status,200);for(const ranking of GolfModes.rankings(mode,difficulty)){const board=await call('/api/leaderboard?court='+ranking.board,null,a.cookie);assert.equal(board.status,200);assert.equal(board.body.entries.length,1);}
}
console.log('Passed: all Pro/Tour golf score and metric leaderboards, difficulty-bound rounds, and cross-mode upload rejection.');
for(const difficulty of ['normal','pro','tour'])for(const mode of Object.keys(GolfModes.modes)){
 const touch=GolfModes.board(mode,difficulty,'touch'),court=GolfModes.board(mode,difficulty,'motion'),before=(await call('/api/leaderboard?court='+touch,null,a.cookie)).body.me.best;
 const r=await call('/api/round',{court},a.cookie);assert.equal(r.status,200);sql.exec('UPDATE rounds SET started_at=started_at-30000');const payload={roundId:r.body.roundId,court,shots:card(mode,[strike(1,50,1)])};
 assert.equal((await call('/api/golf-score',{...payload,court:touch},a.cookie)).status,400);assert.equal((await call('/api/golf-score',payload,a.cookie)).status,200);
 for(const ranking of GolfModes.rankings(mode,difficulty,'motion')){const board=await call('/api/leaderboard?court='+ranking.board,null,a.cookie);assert.equal(board.status,200);assert.equal(board.body.entries.length,1);}
 assert.equal((await call('/api/leaderboard?court='+touch,null,a.cookie)).body.me.best,before);
}
console.log('Passed: all Motion mini-game score and metric boards, authenticated round posting, control binding and preservation of Touch scores.');
