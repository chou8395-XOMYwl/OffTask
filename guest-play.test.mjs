import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {api} from './worker/server.mjs';
import {brainModes} from './worker/brain-content.mjs';
const db=new DatabaseSync(':memory:');
for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+f,'utf8'));
class Statement{constructor(q){this.q=q;this.v=[];}bind(...v){this.v=v;return this;}async first(){return db.prepare(this.q).get(...this.v)||null;}async all(){return{results:db.prepare(this.q).all(...this.v)};}async run(){return db.prepare(this.q).run(...this.v);}}
const env={DB:{prepare:q=>new Statement(q),async batch(ss){db.exec('BEGIN');try{const results=[];for(const s of ss)results.push(await s.run());db.exec('COMMIT');return results;}catch(e){db.exec('ROLLBACK');throw e;}}}};
async function call(path,cookie,body,origin='https://arc.example'){
 const post=body!==undefined;const r=await api(new Request('https://arc.example'+path,{method:post?'POST':'GET',headers:{...(cookie?{cookie}:{}),...(post?{'Content-Type':'application/json',origin}:{})},body:post?JSON.stringify(body):undefined}),env);
 return{status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')};
}
assert.equal((await call('/api/guest',null,{name:'A'})).status,400);
assert.equal((await call('/api/guest',null,null)).status,400);
assert.equal((await call('/api/guest',null,{name:'Guest'},'https://evil.example')).status,403);
const created=await call('/api/guest',null,{name:'Neon Guest'});assert.equal(created.status,200);assert.equal(created.data.signedIn,false);
assert.match(created.cookie,/^arc_player=[a-f0-9]{64}; Path=\/; HttpOnly; Secure; SameSite=Lax; Max-Age=31536000$/);
const a=created.cookie.split(';')[0],b=(await call('/api/guest',null,{name:'Second Guest'})).cookie.split(';')[0];assert.notEqual(a,b);
assert.equal((await call('/api/player',a)).data.name,'Neon Guest');
const round=(await call('/api/round',a,{court:'classic'})).data;
db.exec('UPDATE rounds SET started_at=started_at-46000');
assert.equal((await call('/api/score',b,{roundId:round.roundId,score:70,shots:10,makes:10})).status,404);
assert.equal((await call('/api/score',a,{roundId:round.roundId,score:70,shots:10,makes:10})).status,200);
assert.equal((await call('/api/leaderboard',a)).data.me.best,70);
const renamed=await call('/api/guest',a,{name:'New Nickname'});assert.equal(renamed.cookie,null);assert.equal(renamed.data.best,70);
assert.equal((await call('/api/leaderboard',a)).data.me.name,'New Nickname');
for(const court of ['cups','cornhole','net','disc','skee','golf-drive','golf-approach','golf-wedge','golf-putt-v2']){
 db.exec('UPDATE rounds SET started_at=started_at-2000');assert.equal((await call('/api/round',a,{court})).status,200,court);
}
const dailyIds=[];
for(const mode of ['links','night','par3','pin','updown','mini','risk'])for(const difficulty of ['normal','pro','tour'])for(const controls of ['touch','motion']){
 const body={mode,difficulty,controls,startKey:crypto.randomUUID()},r=await call('/api/daily/start',a,body);assert.equal(r.status,200,JSON.stringify(r.data));dailyIds.push(r.data.id);
 if(mode!=='risk')assert.equal((await call('/api/daily/start',a,body)).data.id,r.data.id);
 assert.equal((await call('/api/daily/resume?id='+r.data.id,b)).status,404);
}
assert.equal(new Set(dailyIds).size,dailyIds.length);
await call('/api/guest',a,{name:'Renamed Again'});
assert.equal((await call('/api/daily/start',a,{mode:'links',difficulty:'normal',controls:'touch'})).data.id,dailyIds[0]);
const group=(await call('/api/groups/create',a,{name:'Guest Clubhouse'})).data;
assert.equal((await call('/api/daily/board?group='+group.id,b)).status,403);
assert.equal((await call('/api/groups/join',b,{invite:group.invite})).status,200);
assert.equal((await call('/api/daily/board?group='+group.id,b)).status,200);
for(const mode of Object.keys(brainModes)){
 const r=await call('/api/brain/start',a,{mode,practice:false});assert.equal(r.status,200);
 assert.equal((await call('/api/brain/start',a,{mode,practice:false})).data.id,r.data.id);
 assert.equal((await call('/api/brain/run?id='+r.data.id,b)).status,404);
}
assert.equal((await call('/api/champions',a)).status,200);
db.prepare('INSERT INTO players VALUES(?,?,0,0,?)').run('google-player','ReservedName',Date.now());
db.prepare('INSERT INTO google_accounts VALUES(?,?,?,?)').run('google-uid','google-player','ReservedName',Date.now());
assert.equal((await call('/api/guest',a,{name:'reservedname'})).status,409);
assert.equal((await call('/api/player',a)).data.name,'Renamed Again');
console.log('Passed: secure guest creation, persistent nickname/score identity, all game portals, 42 daily mode/control combinations, one attempt per mode, guest renaming, ranked Brainiac, group membership, cross-player isolation, reserved Google names.');
